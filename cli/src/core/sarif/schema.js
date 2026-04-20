/**
 * SARIF 2.1.0 schema utilities — document creation and validation.
 */

const SARIF_SCHEMA_URL =
  'https://raw.githubusercontent.com/oasis-tcs/sarif-spec/master/Schemata/sarif-schema-2.1.0.json';

const SARIF_VERSION = '2.1.0';

/**
 * Wrap an array of SARIF run objects into a complete SARIF 2.1.0 document.
 *
 * @param {object[]} runs  Array of SARIF run objects (one per engine).
 * @returns {object}       Complete SARIF 2.1.0 document.
 */
export function createSarifDocument(runs = []) {
  return {
    $schema: SARIF_SCHEMA_URL,
    version: SARIF_VERSION,
    runs,
  };
}

/**
 * Validate basic structural requirements of a SARIF document.
 *
 * This is NOT a full JSON-schema validation — it checks the fields that
 * the platform relies on so we catch problems early.
 *
 * @param {object} doc  Candidate SARIF document.
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateSarif(doc) {
  const errors = [];

  if (!doc || typeof doc !== 'object') {
    errors.push('Document must be a non-null object.');
    return { valid: false, errors };
  }

  // version
  if (doc.version !== SARIF_VERSION) {
    errors.push(
      `Expected version "${SARIF_VERSION}", got "${doc.version}".`,
    );
  }

  // runs array
  if (!Array.isArray(doc.runs)) {
    errors.push('"runs" must be an array.');
    return { valid: false, errors };
  }

  if (doc.runs.length === 0) {
    errors.push('"runs" array must contain at least one run.');
  }

  doc.runs.forEach((run, i) => {
    const prefix = `runs[${i}]`;

    if (!run || typeof run !== 'object') {
      errors.push(`${prefix} must be a non-null object.`);
      return;
    }

    // tool.driver
    if (!run.tool || typeof run.tool !== 'object') {
      errors.push(`${prefix}.tool must be a non-null object.`);
    } else if (!run.tool.driver || typeof run.tool.driver !== 'object') {
      errors.push(`${prefix}.tool.driver must be a non-null object.`);
    } else {
      if (
        typeof run.tool.driver.name !== 'string' ||
        run.tool.driver.name.length === 0
      ) {
        errors.push(
          `${prefix}.tool.driver.name must be a non-empty string.`,
        );
      }
    }

    // results (optional per spec, but we require it)
    if (run.results !== undefined && !Array.isArray(run.results)) {
      errors.push(`${prefix}.results must be an array when present.`);
    }

    // invocations
    if (
      run.invocations !== undefined &&
      !Array.isArray(run.invocations)
    ) {
      errors.push(
        `${prefix}.invocations must be an array when present.`,
      );
    }
  });

  return { valid: errors.length === 0, errors };
}
