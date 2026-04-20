import { Router } from 'express';
import { getConfigMasked, setConfigKey, loadConfig } from '../../core/config.js';

const router = Router();

// GET /api/config
router.get('/', (req, res) => {
  res.json(getConfigMasked());
});

// PUT /api/config
router.put('/', (req, res) => {
  const updates = req.body;
  if (!updates || typeof updates !== 'object') {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Request body must be an object.' } });
  }

  for (const [key, value] of Object.entries(updates)) {
    setConfigKey(key, value);
  }

  res.json(getConfigMasked());
});

export default router;
