import {
  getRedis,
  handleOptions,
  authenticateSession,
  mergeSyncData,
  sanitizeSyncData
} from './_redis.js';

export default async function handler(req, res) {
  if (handleOptions(req, res)) return;

  const redis = getRedis();
  if (!redis) {
    return res.status(503).json({ error: 'База даних Redis не налаштована на сервері' });
  }

  try {
    const auth = await authenticateSession(req, redis);
    if (auth.error) {
      return res.status(auth.status).json({ error: auth.error });
    }

    const syncKey = `sync:${auth.username}`;

    // GET /api/sync -> download latest cloud snapshot
    if (req.method === 'GET') {
      const raw = await redis.get(syncKey);
      if (!raw) {
        return res.status(200).json({
          success: true,
          version: 0,
          updatedAt: null,
          data: null
        });
      }

      const snapshot = JSON.parse(raw);
      return res.status(200).json({
        success: true,
        version: snapshot.version || 1,
        updatedAt: snapshot.updatedAt || null,
        data: snapshot.data || null
      });
    }

    // POST /api/sync -> upload or merge snapshot
    if (req.method === 'POST') {
      const { data: incomingData, baseVersion = 0, mode = 'replace' } = req.body || {};
      if (!incomingData || typeof incomingData !== 'object') {
        return res.status(400).json({ error: 'Некоректні дані синхронізації' });
      }

      const cleanIncoming = sanitizeSyncData(incomingData);
      const existingRaw = await redis.get(syncKey);
      const existing = existingRaw ? JSON.parse(existingRaw) : null;
      const serverVersion = existing?.version || 0;

      let finalData = cleanIncoming;
      let merged = false;

      if (existing?.data && (mode === 'merge' || (baseVersion > 0 && baseVersion < serverVersion))) {
        finalData = mergeSyncData(existing.data, cleanIncoming);
        merged = true;
      }

      const nextVersion = serverVersion + 1;
      const updatedAt = Date.now();
      const nextSnapshot = {
        version: nextVersion,
        updatedAt,
        data: finalData
      };

      await redis.set(syncKey, JSON.stringify(nextSnapshot));

      return res.status(200).json({
        success: true,
        version: nextVersion,
        updatedAt,
        merged,
        data: merged ? finalData : undefined
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Error in sync API:', error);
    return res.status(500).json({ error: 'Внутрішня помилка сервера' });
  }
}
