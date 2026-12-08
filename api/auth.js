import {
  getRedis,
  handleOptions,
  normalizeUsername,
  isValidUsername,
  hashPassword,
  verifyPassword,
  generateToken,
  SESSION_TTL_SECONDS,
  authenticateSession
} from './_redis.js';

export default async function handler(req, res) {
  if (handleOptions(req, res)) return;

  const redis = getRedis();
  if (!redis) {
    return res.status(503).json({ error: 'База даних Redis не налаштована на сервері' });
  }

  try {
    // GET /api/auth -> validate current session
    if (req.method === 'GET') {
      const auth = await authenticateSession(req, redis);
      if (auth.error) {
        return res.status(auth.status).json({ error: auth.error });
      }
      const userRaw = await redis.get(`user:${auth.username}`);
      const user = userRaw ? JSON.parse(userRaw) : null;
      if (!user) {
        return res.status(401).json({ error: 'Акаунт не знайдено' });
      }
      return res.status(200).json({
        success: true,
        username: auth.username,
        widgetToken: user.widgetToken
      });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { action, username: rawUsername, password } = req.body || {};

    if (action === 'register') {
      const username = normalizeUsername(rawUsername);
      if (!isValidUsername(username)) {
        return res.status(400).json({
          error: 'Логін має містити 3–32 символи (латинські літери, цифри, _ . -)'
        });
      }
      if (typeof password !== 'string' || password.length < 6) {
        return res.status(400).json({
          error: 'Пароль має містити щонайменше 6 символів'
        });
      }

      const existing = await redis.get(`user:${username}`);
      if (existing) {
        return res.status(409).json({ error: 'Такий логін вже зайнятий' });
      }

      const widgetToken = generateToken(24);
      const sessionToken = generateToken(32);

      const userObj = {
        username,
        passwordHash: hashPassword(password),
        widgetToken,
        createdAt: Date.now()
      };

      await redis.set(`user:${username}`, JSON.stringify(userObj));
      await redis.set(`widget_token:${widgetToken}`, username);
      await redis.set(`session:${sessionToken}`, username, 'EX', SESSION_TTL_SECONDS);

      return res.status(201).json({
        success: true,
        username,
        token: sessionToken,
        widgetToken
      });
    }

    if (action === 'login') {
      const username = normalizeUsername(rawUsername);
      if (!username || typeof password !== 'string') {
        return res.status(400).json({ error: 'Введіть логін та пароль' });
      }

      const userRaw = await redis.get(`user:${username}`);
      if (!userRaw) {
        return res.status(401).json({ error: 'Невірний логін або пароль' });
      }

      const user = JSON.parse(userRaw);
      if (!verifyPassword(password, user.passwordHash)) {
        return res.status(401).json({ error: 'Невірний логін або пароль' });
      }

      // Ensure widgetToken exists
      if (!user.widgetToken) {
        user.widgetToken = generateToken(24);
        await redis.set(`user:${username}`, JSON.stringify(user));
        await redis.set(`widget_token:${user.widgetToken}`, username);
      }

      const sessionToken = generateToken(32);
      await redis.set(`session:${sessionToken}`, username, 'EX', SESSION_TTL_SECONDS);

      return res.status(200).json({
        success: true,
        username,
        token: sessionToken,
        widgetToken: user.widgetToken
      });
    }

    if (action === 'logout') {
      const auth = await authenticateSession(req, redis);
      if (!auth.error && auth.token) {
        await redis.del(`session:${auth.token}`);
      }
      return res.status(200).json({ success: true });
    }

    if (action === 'rotate_widget_token') {
      const auth = await authenticateSession(req, redis);
      if (auth.error) {
        return res.status(auth.status).json({ error: auth.error });
      }

      const userRaw = await redis.get(`user:${auth.username}`);
      if (!userRaw) {
        return res.status(404).json({ error: 'Акаунт не знайдено' });
      }

      const user = JSON.parse(userRaw);
      if (user.widgetToken) {
        await redis.del(`widget_token:${user.widgetToken}`);
      }

      const newWidgetToken = generateToken(24);
      user.widgetToken = newWidgetToken;
      await redis.set(`user:${auth.username}`, JSON.stringify(user));
      await redis.set(`widget_token:${newWidgetToken}`, auth.username);

      return res.status(200).json({
        success: true,
        widgetToken: newWidgetToken
      });
    }

    return res.status(400).json({ error: 'Невідома дія' });
  } catch (error) {
    console.error('Error in auth API:', error);
    return res.status(500).json({ error: 'Внутрішня помилка сервера' });
  }
}
