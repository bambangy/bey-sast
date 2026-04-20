import { createSarifDocument } from './schema.js';
import { normalizeRun } from './normalize.js';

export function mergeRuns(runs) {
  const normalizedRuns = runs.map(run => {
    const engineName = run?.tool?.driver?.name || 'unknown';
    return normalizeRun(run, engineName);
  });
  return createSarifDocument(normalizedRuns);
}
