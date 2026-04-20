import { Router } from 'express';
import { addRepo, listRepos, getRepo, removeRepo } from '../../core/repo-manager.js';
import { cloneOrPull } from '../../core/git.js';

const router = Router();

// GET /api/repos
router.get('/', (req, res) => {
  const repos = listRepos().map(r => ({
    name: r.name,
    url: r.url,
    provider: r.provider,
    auth: r.auth,
    addedAt: r.addedAt,
    lastPull: r.lastPull,
    lastScan: r.lastScan,
  }));
  res.json(repos);
});

// POST /api/repos
router.post('/', (req, res) => {
  try {
    const { name, url, provider, auth, pat, sshKeyPath, sshPassphrase } = req.body;
    if (!name || !url || !provider) {
      return res.status(400).json({
        error: { code: 'BAD_REQUEST', message: 'name, url, and provider are required.' }
      });
    }
    const repo = addRepo({ name, url, provider, auth: auth || 'pat', pat, sshKeyPath, sshPassphrase });
    res.status(201).json({ name: repo.name, url: repo.url, provider: repo.provider, auth: repo.auth });
  } catch (err) {
    const status = err.message.includes('already exists') ? 409 : 400;
    res.status(status).json({ error: { code: status === 409 ? 'CONFLICT' : 'BAD_REQUEST', message: err.message } });
  }
});

// DELETE /api/repos/:name
router.delete('/:name', (req, res) => {
  try {
    const purge = req.query.purge === 'true';
    removeRepo(req.params.name, purge);
    res.json({ message: `Repository '${req.params.name}' removed.` });
  } catch (err) {
    res.status(404).json({ error: { code: 'REPO_NOT_FOUND', message: err.message } });
  }
});

// POST /api/repos/:name/pull
router.post('/:name/pull', async (req, res) => {
  const repo = getRepo(req.params.name);
  if (!repo) {
    return res.status(404).json({ error: { code: 'REPO_NOT_FOUND', message: `Repository '${req.params.name}' is not registered.` } });
  }

  const { ref, type, source, target } = req.body;

  // Set up SSE
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const sendEvent = (data) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  const pingInterval = setInterval(() => res.write(': ping\n\n'), 30000);

  try {
    const pullRef = type === 'pr' ? `${source}:${target}` : ref;
    sendEvent({ type: 'progress', message: `Pulling ${req.params.name}...` });
    const repoPath = await cloneOrPull(req.params.name, pullRef, type || 'branch');
    sendEvent({ type: 'complete', message: 'Pull complete', path: repoPath });
  } catch (err) {
    sendEvent({ type: 'error', message: err.message });
  } finally {
    clearInterval(pingInterval);
    res.end();
  }
});

export default router;
