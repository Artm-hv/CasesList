import {
  getRedis,
  handleOptions,
  authenticateWidget,
  buildWidgetPayload
} from './_redis.js';

export default async function handler(req, res) {
  if (handleOptions(req, res)) return;

  const redis = getRedis();
  if (!redis) {
    return res.status(503).json({ error: 'База даних Redis не налаштована на сервері' });
  }

  try {
    const auth = await authenticateWidget(req, redis);
    if (auth.error) {
      return res.status(auth.status).json({ error: auth.error });
    }

    const syncKey = `sync:${auth.username}`;
    const raw = await redis.get(syncKey);
    const snapshot = raw
      ? JSON.parse(raw)
      : { version: 0, updatedAt: null, data: { tasks: [], categories: [] } };

    const tzParam = req.query?.tz ?? req.body?.tz;
    const tzOffset = tzParam !== undefined && tzParam !== '' ? Number(tzParam) : null;

    if (req.method === 'GET') {
      const payload = buildWidgetPayload(snapshot.data || {}, new Date(), tzOffset);
      return res.status(200).json({
        success: true,
        version: snapshot.version || 0,
        updatedAt: snapshot.updatedAt || null,
        ...payload
      });
    }

    if (req.method === 'POST') {
      const { action, taskId, title, category, priority } = req.body || {};
      const data = snapshot.data || {
        tasks: [],
        habits: [],
        categories: [],
        transactions: [],
        finCategories: [],
        budgets: [],
        savingsGoals: [],
        settings: {}
      };
      if (!Array.isArray(data.tasks)) data.tasks = [];

      if (action === 'toggle') {
        const task = data.tasks.find((t) => String(t.id) === String(taskId));
        if (!task) {
          return res.status(404).json({ error: 'Завдання не знайдено' });
        }
        task.completed = !task.completed;
        task.completionDate = task.completed ? Date.now() : null;
        task.updatedAt = Date.now();
      } else if (action === 'add') {
        const cleanTitle = typeof title === 'string' ? title.trim() : '';
        if (!cleanTitle) {
          return res.status(400).json({ error: 'Введіть назву завдання' });
        }

        // Compute today YYYY-MM-DD using client tz if given
        let localNow = new Date();
        if (typeof tzOffset === 'number' && !Number.isNaN(tzOffset)) {
          const utcMs = localNow.getTime() + localNow.getTimezoneOffset() * 60000;
          localNow = new Date(utcMs - tzOffset * 60000);
        }
        const todayStr = `${localNow.getFullYear()}-${String(localNow.getMonth() + 1).padStart(2, '0')}-${String(localNow.getDate()).padStart(2, '0')}`;

        const newTask = {
          id: Date.now().toString(),
          title: cleanTitle,
          description: '',
          categoryId: category || (data.categories?.[0]?.id || 'personal'),
          priority: priority || 'medium',
          dueDate: todayStr,
          allDay: true,
          recurrence: 'none',
          subtasks: [],
          notifications: [],
          notified: false,
          completed: false,
          completionDate: null,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          order: Date.now()
        };
        data.tasks.unshift(newTask);
      } else {
        return res.status(400).json({ error: 'Невідома дія віджета' });
      }

      const nextVersion = (snapshot.version || 0) + 1;
      const updatedAt = Date.now();
      await redis.set(
        syncKey,
        JSON.stringify({ version: nextVersion, updatedAt, data })
      );

      const payload = buildWidgetPayload(data, new Date(), tzOffset);
      return res.status(200).json({
        success: true,
        version: nextVersion,
        updatedAt,
        ...payload
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Error in widget API:', error);
    return res.status(500).json({ error: 'Внутрішня помилка сервера' });
  }
}
