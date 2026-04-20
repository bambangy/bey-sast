import { EventEmitter } from 'events';
import path from 'path';
import crypto from 'crypto';
import { loadConfig } from './config.js';
import { getDiff, getRepoPath2 } from './git.js';
import { mergeRuns } from './sarif/merge.js';
import { tagWithOwasp } from './sarif/owasp-tagger.js';
import { writeOutput } from './output/writer.js';
import { updateManifest } from './output/manifest.js';
import { evaluateThreshold } from './threshold.js';
import { enforceRetention } from './retention.js';

const ENGINE_MODULES = {
  horusec: () => import('./engines/horusec.js'),
  eslint: () => import('./engines/eslint.js'),
  lizard: () => import('./engines/lizard.js'),
  roslyn: () => import('./engines/roslyn.js'),
};

export class Scanner extends EventEmitter {
  constructor() {
    super();
  }

  async scan({ name, mode, ref, source, target, engines, threshold, outputDir }) {
    const scanId = crypto.randomBytes(4).toString('hex');
    const config = loadConfig();
    const repoPath = getRepoPath2(name);

    const engineList = engines || config.DEFAULT_ENGINES.split(',').map(e => e.trim());
    const maxConcurrent = parseInt(config.MAX_CONCURRENT_ENGINES) || 4;

    let refLabel;
    if (mode === 'pr') {
      refLabel = `PR-${source}_${target}`.replace(/\//g, '-');
    } else {
      refLabel = ref;
    }

    this.emit('start', { scanId, repo: name, ref: refLabel, mode, engines: engineList });

    // Determine changed files for PR mode
    let changedFiles = null;
    if (mode === 'pr') {
      try {
        changedFiles = await getDiff(name, source, target);
        this.emit('progress', { engine: 'git', message: `${changedFiles.length} changed files detected` });
      } catch (err) {
        this.emit('error', { message: `Failed to get diff: ${err.message}` });
        return { scanId, exitCode: 2 };
      }
    }

    // Initialize engine statuses
    for (const engine of engineList) {
      this.emit('engine', { engine, status: 'waiting' });
    }

    // Run engines with concurrency control
    const results = {};
    const runs = [];
    let engineErrors = 0;

    const runEngine = async (engineName) => {
      this.emit('engine', { engine: engineName, status: 'running' });

      try {
        const mod = await ENGINE_MODULES[engineName]();
        const run = await mod.run(repoPath, changedFiles, config);
        runs.push(run);

        const counts = countFindings(run);
        results[engineName] = { status: 'done', counts };
        this.emit('engine', { engine: engineName, status: 'done' });
        this.emit('result', { engine: engineName, counts });
      } catch (err) {
        engineErrors++;
        results[engineName] = { status: 'failed', counts: { error: 0, warning: 0, note: 0 } };
        this.emit('engine', { engine: engineName, status: 'failed' });
        this.emit('progress', { engine: engineName, message: `Failed: ${err.message}` });
      }
    };

    // Execute with concurrency limit
    const queue = [...engineList];
    const executing = new Set();

    while (queue.length > 0 || executing.size > 0) {
      while (queue.length > 0 && executing.size < maxConcurrent) {
        const engineName = queue.shift();
        const promise = runEngine(engineName).then(() => {
          executing.delete(promise);
        });
        executing.add(promise);
      }
      if (executing.size > 0) {
        await Promise.race(executing);
      }
    }

    // All engines failed
    if (engineErrors === engineList.length) {
      this.emit('error', { message: 'All engines failed' });
      this.emit('complete', { scanId, summary: { error: 0, warning: 0, note: 0, total: 0 }, outputFile: null, exitCode: 2 });
      return { scanId, exitCode: 2 };
    }

    // Merge SARIF runs
    const sarifDoc = mergeRuns(runs);

    // Tag with OWASP
    tagWithOwasp(sarifDoc);

    // Calculate summary
    const summary = { error: 0, warning: 0, note: 0, total: 0 };
    for (const engine of Object.values(results)) {
      if (engine.counts) {
        summary.error += engine.counts.error;
        summary.warning += engine.counts.warning;
        summary.note += engine.counts.note;
      }
    }
    summary.total = summary.error + summary.warning + summary.note;

    // Write output
    const outDir = outputDir || loadConfig().SAST_OUTPUT_DIR || '/output';
    const sanitizedRef = refLabel.replace(/[^a-z0-9_-]/gi, '-').toLowerCase();
    const sanitizedName = name.replace(/[^a-z0-9_-]/gi, '-').toLowerCase();
    const fileName = `${sanitizedName}_${sanitizedRef}_${scanId}.sarif`;
    const subDir = path.join(sanitizedName, sanitizedRef);
    const outputFile = path.join(subDir, fileName);

    writeOutput(outDir, outputFile, sarifDoc);

    // Update manifest and enforce retention
    const startTime = new Date();
    updateManifest(outDir, {
      repoName: name,
      ref: refLabel,
      type: mode,
      scanId,
      file: outputFile,
      timestamp: startTime.toISOString(),
      durationMs: Date.now() - startTime.getTime(),
      engines: engineList,
      summary,
    });

    // Enforce retention policy — auto-delete old scans
    try {
      const retention = enforceRetention(outDir);
      if (retention.deleted > 0) {
        this.emit('progress', { engine: 'retention', message: `Cleaned up ${retention.deleted} old scan(s)` });
      }
    } catch (err) {
      // Retention cleanup is best-effort, don't fail the scan
    }

    // Evaluate threshold
    let exitCode = 0;
    let thresholdBreached = false;
    if (threshold) {
      const result = evaluateThreshold(summary, threshold);
      exitCode = result.breached ? 1 : 0;
      thresholdBreached = result.breached;
    }

    this.emit('complete', { scanId, summary, outputFile, exitCode, thresholdBreached, engines: results });

    return { scanId, summary, outputFile, exitCode, thresholdBreached, engines: results, ref: refLabel, mode, repo: name, startedAt: startTime.toISOString() };
  }
}

function countFindings(run) {
  const counts = { error: 0, warning: 0, note: 0 };
  if (!run.results) return counts;
  for (const result of run.results) {
    const level = result.level || 'none';
    if (level === 'error') counts.error++;
    else if (level === 'warning') counts.warning++;
    else if (level === 'note') counts.note++;
  }
  return counts;
}

export default Scanner;
