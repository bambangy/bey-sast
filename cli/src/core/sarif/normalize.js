/**
 * SARIF run normalizer — ensures every run object returned by an engine
 * conforms to the structure the rest of the platform expects.
 */

/** Valid SARIF 2.1.0 result levels. */
const VALID_LEVELS = new Set(['error', 'warning', 'note', 'none']);

/**
 * Map common engine / informal severity strings to a valid SARIF level.
 */
const LEVEL_MAP = {
  critical: 'error',
  high: 'error',
  medium: 'warning',
  low: 'note',
  info: 'none',
  information: 'none',
  informational: 'none',
  hint: 'note',
  suggestion: 'note',
  // pass-through valid values
  error: 'error',
  warning: 'warning',
  note: 'note',
  none: 'none',
};

/**
 * Normalize a severity value to a valid SARIF level.
 *
 * @param {string|undefined} level  Raw level / severity string.
 * @returns {string}                One of: error, warning, note, none.
 */
function normalizeLevel(level) {
  if (!level || typeof level !== 'string') return 'warning';
  const mapped = LEVEL_MAP[level.toLowerCase().trim()];
  return mapped || 'warning';
}

/**
 * Ensure a physicalLocation object has the minimum required shape.
 */
function normalizePhysicalLocation(loc) {
  if (!loc || typeof loc !== 'object') {
    return {
      artifactLocation: { uri: 'unknown', uriBaseId: '%SRCROOT%' },
      region: { startLine: 1, startColumn: 1 },
    };
  }

  // artifactLocation
  if (!loc.artifactLocation || typeof loc.artifactLocation !== 'object') {
    loc.artifactLocation = { uri: 'unknown', uriBaseId: '%SRCROOT%' };
  } else {
    if (typeof loc.artifactLocation.uri !== 'string') {
      loc.artifactLocation.uri = 'unknown';
    }
    if (!loc.artifactLocation.uriBaseId) {
      loc.artifactLocation.uriBaseId = '%SRCROOT%';
    }
  }

  // region
  if (!loc.region || typeof loc.region !== 'object') {
    loc.region = { startLine: 1, startColumn: 1 };
  } else {
    if (typeof loc.region.startLine !== 'number') {
      loc.region.startLine = 1;
    }
    if (typeof loc.region.startColumn !== 'number') {
      loc.region.startColumn = 1;
    }
  }

  return loc;
}

/**
 * Normalize a single SARIF result object.
 *
 * @param {object} result      Raw result from engine.
 * @param {string} engineName  Name of the engine that produced the result.
 * @returns {object}           Normalized result.
 */
function normalizeResult(result, engineName) {
  if (!result || typeof result !== 'object') {
    result = {};
  }

  // ruleId
  if (typeof result.ruleId !== 'string' || result.ruleId.length === 0) {
    result.ruleId = 'unknown-rule';
  }

  // level
  result.level = normalizeLevel(result.level);

  // message
  if (!result.message || typeof result.message !== 'object') {
    result.message = { text: '' };
  }
  if (typeof result.message.text !== 'string') {
    result.message.text = '';
  }

  // locations
  if (!Array.isArray(result.locations) || result.locations.length === 0) {
    result.locations = [
      {
        physicalLocation: normalizePhysicalLocation(null),
      },
    ];
  } else {
    result.locations = result.locations.map((loc) => {
      if (!loc || typeof loc !== 'object') {
        return { physicalLocation: normalizePhysicalLocation(null) };
      }
      loc.physicalLocation = normalizePhysicalLocation(
        loc.physicalLocation,
      );
      return loc;
    });
  }

  // properties
  if (!result.properties || typeof result.properties !== 'object') {
    result.properties = {};
  }
  if (!result.properties.category) {
    result.properties.category = 'general';
  }
  if (!result.properties.engine) {
    result.properties.engine = engineName;
  }

  return result;
}

/**
 * Normalize a SARIF run object so it has all fields the platform expects.
 *
 * @param {object} run         Raw run object from an engine module.
 * @param {string} engineName  Canonical engine name (horusec, eslint, etc.).
 * @returns {object}           Normalized SARIF run.
 */
export function normalizeRun(run, engineName) {
  if (!run || typeof run !== 'object') {
    run = {};
  }

  // tool.driver
  if (!run.tool || typeof run.tool !== 'object') {
    run.tool = {};
  }
  if (!run.tool.driver || typeof run.tool.driver !== 'object') {
    run.tool.driver = {};
  }
  run.tool.driver.name = run.tool.driver.name || engineName;

  // rules array
  if (!Array.isArray(run.tool.driver.rules)) {
    run.tool.driver.rules = [];
  }

  // results array
  if (!Array.isArray(run.results)) {
    run.results = [];
  }
  run.results = run.results.map((r) => normalizeResult(r, engineName));

  // invocations array
  if (!Array.isArray(run.invocations)) {
    run.invocations = [
      {
        executionSuccessful: true,
        startTimeUtc: new Date().toISOString(),
      },
    ];
  }
  run.invocations.forEach((inv) => {
    if (typeof inv.executionSuccessful !== 'boolean') {
      inv.executionSuccessful = true;
    }
  });

  return run;
}
