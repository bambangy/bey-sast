import { Router } from 'express';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);
const router = Router();
const startTime = Date.now();

async function getVersion(cmd, args) {
  try {
    const { stdout } = await execFileAsync(cmd, args, { timeout: 5000 });
    return { installed: true, version: stdout.trim().split('\n')[0] };
  } catch {
    return { installed: false, version: null };
  }
}

// GET /api/health
router.get('/', async (req, res) => {
  const [horusec, eslint, lizard, roslyn] = await Promise.all([
    getVersion('horusec', ['version']),
    getVersion('npx', ['eslint', '--version']),
    getVersion('lizard', ['--version']),
    getVersion('dotnet', ['--version']),
  ]);

  res.json({
    status: 'ok',
    version: '1.0.0',
    engines: {
      horusec,
      eslint,
      lizard,
      roslyn: { installed: roslyn.installed, version: roslyn.version },
    },
    uptime: Math.floor((Date.now() - startTime) / 1000),
  });
});

export default router;
