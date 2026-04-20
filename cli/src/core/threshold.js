export function evaluateThreshold(summary, threshold) {
  const reasons = [];
  let breached = false;

  if (threshold.maxErrors !== undefined && summary.error > threshold.maxErrors) {
    reasons.push(`Errors ${summary.error} > max ${threshold.maxErrors}`);
    breached = true;
  }

  if (threshold.maxWarnings !== undefined && summary.warning > threshold.maxWarnings) {
    reasons.push(`Warnings ${summary.warning} > max ${threshold.maxWarnings}`);
    breached = true;
  }

  if (threshold.maxTotal !== undefined && summary.total > threshold.maxTotal) {
    reasons.push(`Total ${summary.total} > max ${threshold.maxTotal}`);
    breached = true;
  }

  return { breached, reasons };
}
