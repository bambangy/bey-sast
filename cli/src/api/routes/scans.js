import { Router } from 'express';
import { Scanner } from '../../core/scanner.js';
import { cloneOrPull } from '../../core/git.js';
import { getRepo, updateRepoField } from '../../core/repo-manager.js';
import { loadManifest } from '../../core/output/manifest.js';
import { getOutputDir } from '../../core/config.js';

const router = Router();

// Active scans: scanId → { scanner, status, result, events[] }
const activeScans = new Map();

// GET /api/scans — list scan history
router.get('/', (req, res, next) => {
  try {
    const outputDir = getOutputDir();
    const manifest = loadManifest(outputDir);
    const scans = [];

    for (const repo of manifest.repos) {
      for (const ref of repo.refs) {
        for (const scan of ref.scans) {
          scans.push({
            scanId: scan.id,
            repo: repo.name,
            ref: ref.ref,
            type: ref.type,
            timestamp: scan.timestamp,
            durationMs: scan.durationMs,
            engines: scan.engines,
            summary: scan.summary,
            file: scan.file,
          });
        }
      }
    }

    scans.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const limit = parseInt(req.query.limit) || 50;
    const name = req.query.name;
    const ref = req.query.ref;
    let filtered = scans;
    if (name) filtered = filtered.filter(s => s.repo === name);
    if (ref) filtered = filtered.filter(s => s.ref === ref);
    res.json(filtered.slice(0, limit));
  } catch (err) {
    next(err);
  }
});

// POST /api/scans — trigger a new scan
router.post('/', async (req, res) => {
  const { name, mode, ref, source, target, pull, engines, threshold } = req.body;

  if (!name || !mode) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'name and mode are required.' } });
  }

  const repo = getRepo(name);
  if (!repo) {
    return res.status(404).json({ error: { code: 'REPO_NOT_FOUND', message: `Repository '${name}' is not registered.` } });
  }

  // Pull BEFORE starting scan (same as CLI does)
  try {
    if (pull) {
      const pullRef = mode === 'pr' ? `${source}:${target}` : ref;
      await cloneOrPull(name, pullRef, mode);
    }
  } catch (err) {
    return res.status(500).json({ error: { code: 'PULL_FAILED', message: `Pull failed: ${err.message}` } });
  }

  const scanner = new Scanner();
  const scanState = { scanner, status: 'started', result: null, events: [], startedAt: new Date().toISOString() };

  // Capture events for later retrieval and SSE streaming
  scanner.on('start', (data) => { scanState.events.push({ type: 'start', ...data }); });
  scanner.on('engine', (data) => { scanState.events.push({ type: 'engine', ...data }); });
  scanner.on('progress', (data) => { scanState.events.push({ type: 'progress', ...data }); });
  scanner.on('result', (data) => { scanState.events.push({ type: 'result', ...data }); });
  scanner.on('error', (data) => { scanState.events.push({ type: 'error', ...data }); });
  scanner.on('complete', (data) => {
    scanState.events.push({ type: 'complete', ...data });
    scanState.status = 'complete';
    scanState.result = data;
  });

  // Start scan async — scanner.scan() emits 'start' synchronously at the beginning
  let scanId;
  const scanPromise = (async () => {
    try {
      const result = await scanner.scan({ name, mode, ref, source, target, engines, threshold });
      updateRepoField(name, 'lastScan', new Date().toISOString());
      return result;
    } catch (err) {
      scanState.status = 'failed';
      scanState.events.push({ type: 'error', message: err.message });
      throw err;
    }
  })();

  // Wait for scanId from the 'start' event (emitted early in scanner.scan)
  await new Promise((resolve) => {
    scanner.once('start', (data) => {
      scanId = data.scanId;
      activeScans.set(scanId, scanState);
      resolve();
    });
    scanner.once('error', () => resolve());
    scanPromise.catch(() => resolve());
  });

  if (!scanId) {
    return res.status(500).json({ error: { code: 'SCAN_FAILED', message: 'Failed to start scan.' } });
  }

  res.status(202).json({
    scanId,
    status: 'started',
    streamUrl: `/api/scans/${scanId}/stream`,
  });

  // Clean up after 1 hour
  setTimeout(() => activeScans.delete(scanId), 3600000);
});

// GET /api/scans/:id — get scan status
router.get('/:id', (req, res) => {
  const scanId = req.params.id;
  const scanState = activeScans.get(scanId);

  if (scanState && scanState.result) {
    return res.json({
      scanId,
      status: scanState.status,
      ...scanState.result,
      startedAt: scanState.startedAt,
    });
  }

  if (scanState) {
    return res.json({ scanId, status: scanState.status, startedAt: scanState.startedAt });
  }

  // Check manifest for completed scans
  const outputDir = getOutputDir();
  const manifest = loadManifest(outputDir);
  for (const repo of manifest.repos) {
    for (const ref of repo.refs) {
      for (const scan of ref.scans) {
        if (scan.id === scanId) {
          return res.json({
            scanId, status: 'complete', repo: repo.name, ref: ref.ref, mode: ref.type,
            ...scan,
          });
        }
      }
    }
  }

  res.status(404).json({ error: { code: 'SCAN_NOT_FOUND', message: `Scan '${scanId}' not found.` } });
});

// GET /api/scans/:id/stream — SSE stream
router.get('/:id/stream', (req, res) => {
  const scanId = req.params.id;
  const scanState = activeScans.get(scanId);

  if (!scanState) {
    return res.status(404).json({ error: { code: 'SCAN_NOT_FOUND', message: `Scan '${scanId}' not found.` } });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  // Send already-captured events
  for (const event of scanState.events) {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  }

  if (scanState.status === 'complete' || scanState.status === 'failed') {
    res.end();
    return;
  }

  // Stream new events
  const onEvent = (type) => (data) => {
    res.write(`data: ${JSON.stringify({ type, ...data })}\n\n`);
    if (type === 'complete' || type === 'error') {
      clearInterval(pingInterval);
      res.end();
    }
  };

  const listeners = {};
  for (const eventName of ['start', 'engine', 'progress', 'result', 'error', 'complete']) {
    listeners[eventName] = onEvent(eventName);
    scanState.scanner.on(eventName, listeners[eventName]);
  }

  const pingInterval = setInterval(() => res.write(': ping\n\n'), 30000);

  req.on('close', () => {
    clearInterval(pingInterval);
    for (const [event, fn] of Object.entries(listeners)) {
      scanState.scanner.removeListener(event, fn);
    }
  });
});

export default router;
