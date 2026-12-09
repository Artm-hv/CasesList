import Redis from 'ioredis';
import crypto from 'crypto';

let redisInstance = null;

export function getRedis() {
  const url =
    process.env.REDIS_URL ||
    process.env.KV_URL ||
    process.env.STORAGE_REDIS_URL ||
    process.env.UPSTASH_REDIS_URL;
  if (!url) return null;
  if (!redisInstance) {
    redisInstance = new Redis(url, {
      maxRetriesPerRequest: 3,
      enableReadyCheck: false
    });
  }
  return redisInstance;
}

export function setCors(res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Authorization, X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );
}

export function handleOptions(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return true;
  }
  return false;
}

export function normalizeUsername(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

export function isValidUsername(username) {
  return /^[a-z0-9_.-]{3,32}$/.test(username);
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function generateToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 90; // 90 days

export function extractBearerToken(req) {
  const auth = req.headers?.authorization || req.headers?.Authorization || '';
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

export async function authenticateSession(req, redisClient = null) {
  const redis = redisClient || getRedis();
  if (!redis) return { error: 'Redis is not configured', status: 503 };

  const token = extractBearerToken(req);
  if (!token) return { error: 'Unauthorized', status: 401 };

  const username = await redis.get(`session:${token}`);
  if (!username) return { error: 'Session expired or invalid', status: 401 };

  // Refresh sliding TTL
  await redis.expire(`session:${token}`, SESSION_TTL_SECONDS);
  return { username, token };
}

export async function authenticateWidget(req, redisClient = null) {
  const redis = redisClient || getRedis();
  if (!redis) return { error: 'Redis is not configured', status: 503 };

  const bearer = extractBearerToken(req);
  if (bearer) {
    const username = await redis.get(`session:${bearer}`);
    if (username) return { username, via: 'session' };
  }

  const queryToken = req.query?.token || req.body?.token;
  if (queryToken && typeof queryToken === 'string') {
    const username = await redis.get(`widget_token:${queryToken.trim()}`);
    if (username) return { username, via: 'widget' };
  }

  return { error: 'Invalid or missing widget token', status: 401 };
}

export const SYNC_STORES = [
  'tasks',
  'habits',
  'categories',
  'transactions',
  'finCategories',
  'budgets',
  'savingsGoals',
  'calEntries',
  'calCustomFoods',
  'calWater',
  'calActivities',
  'calBodyLogs',
  'calProfile'
];

/**
 * Merge two collections of objects with `id` key.
 * When both contain the same `id`, prefers the one with newer `updatedAt` (or incoming if equal/missing).
 */
export function mergeCollection(serverArr = [], clientArr = []) {
  const map = new Map();
  for (const item of Array.isArray(serverArr) ? serverArr : []) {
    if (item && item.id !== undefined) {
      map.set(String(item.id), item);
    }
  }
  for (const item of Array.isArray(clientArr) ? clientArr : []) {
    if (!item || item.id === undefined) continue;
    const key = String(item.id);
    const existing = map.get(key);
    if (!existing) {
      map.set(key, item);
    } else {
      const serverTs = Number(existing.updatedAt || existing.completionDate || existing.completedAt || existing.createdAt || 0);
      const clientTs = Number(item.updatedAt || item.completionDate || item.completedAt || item.createdAt || 0);
      if (clientTs > serverTs) {
        map.set(key, item);
      }
    }
  }
  return Array.from(map.values());
}

export function mergeSyncData(serverData = {}, clientData = {}) {
  const merged = {};
  for (const store of SYNC_STORES) {
    merged[store] = mergeCollection(serverData?.[store], clientData?.[store]);
  }
  merged.settings = {
    ...(serverData?.settings || {}),
    ...(clientData?.settings || {})
  };
  return merged;
}

export function sanitizeSyncData(rawData = {}) {
  const clean = {};
  for (const store of SYNC_STORES) {
    clean[store] = Array.isArray(rawData?.[store]) ? rawData[store] : [];
  }
  clean.settings = rawData?.settings && typeof rawData.settings === 'object' ? rawData.settings : {};
  return clean;
}

/**
 * Build compact widget payload for today + overdue tasks.
 * Accepts optional tzOffsetMinutes (JS Date.getTimezoneOffset() style, e.g., -120 for UTC+2).
 */
export function buildWidgetPayload(syncData, nowDate = new Date(), tzOffsetMinutes = null) {
  const tasks = Array.isArray(syncData?.tasks) ? syncData.tasks : [];
  const categories = Array.isArray(syncData?.categories) ? syncData.categories : [];
  const catMap = new Map(categories.map((c) => [c.id, c]));

  // Compute local date string YYYY-MM-DD based on tzOffsetMinutes if provided
  let localNow = nowDate;
  if (typeof tzOffsetMinutes === 'number' && !Number.isNaN(tzOffsetMinutes)) {
    const utcMs = nowDate.getTime() + nowDate.getTimezoneOffset() * 60000;
    localNow = new Date(utcMs - tzOffsetMinutes * 60000);
  }
  const yyyy = localNow.getFullYear();
  const mm = String(localNow.getMonth() + 1).padStart(2, '0');
  const dd = String(localNow.getDate()).padStart(2, '0');
  const todayStr = `${yyyy}-${mm}-${dd}`;

  const priorityRank = { high: 0, medium: 1, low: 2 };

  const activeItems = [];
  let completedToday = 0;
  let dueTodayTotal = 0;

  for (const task of tasks) {
    if (!task) continue;
    const dueStr = typeof task.dueDate === 'string' && task.dueDate.length >= 10
      ? task.dueDate.slice(0, 10)
      : null;

    const isDueToday = dueStr === todayStr;
    const isOverdue = Boolean(dueStr && dueStr < todayStr && !task.completed);

    if (task.completed) {
      // Count completed if due today or completed today
      let completedDateStr = null;
      const compTs = task.completionDate || task.completedAt;
      if (compTs) {
        const cDate = new Date(compTs);
        if (!Number.isNaN(cDate.getTime())) {
          let cLocal = cDate;
          if (typeof tzOffsetMinutes === 'number' && !Number.isNaN(tzOffsetMinutes)) {
            const cUtc = cDate.getTime() + cDate.getTimezoneOffset() * 60000;
            cLocal = new Date(cUtc - tzOffsetMinutes * 60000);
          }
          completedDateStr = `${cLocal.getFullYear()}-${String(cLocal.getMonth() + 1).padStart(2, '0')}-${String(cLocal.getDate()).padStart(2, '0')}`;
        }
      }
      if (isDueToday || completedDateStr === todayStr) {
        completedToday++;
        dueTodayTotal++;
      }
      continue;
    }

    if (isDueToday) {
      dueTodayTotal++;
    }

    if (isOverdue || isDueToday) {
      const catId = task.categoryId || task.category || '';
      const cat = catMap.get(catId);
      activeItems.push({
        id: task.id,
        title: task.title || 'Без назви',
        dueDate: task.dueDate || null,
        allDay: Boolean(task.allDay),
        priority: task.priority || 'medium',
        categoryId: catId,
        categoryName: cat?.name || '',
        categoryEmoji: cat?.emoji || '📌',
        categoryColor: cat?.color || '#b388ff',
        isOverdue
      });
    }
  }

  activeItems.sort((a, b) => {
    if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
    const pa = priorityRank[a.priority] ?? 1;
    const pb = priorityRank[b.priority] ?? 1;
    if (pa !== pb) return pa - pb;
    return String(a.dueDate || '').localeCompare(String(b.dueDate || ''));
  });

  const overdueCount = activeItems.filter((t) => t.isOverdue).length;
  const progressPct = dueTodayTotal > 0 ? Math.round((completedToday / dueTodayTotal) * 100) : 0;

  return {
    date: todayStr,
    progressPct,
    completedToday,
    totalToday: dueTodayTotal,
    overdueCount,
    tasks: activeItems
  };
}
