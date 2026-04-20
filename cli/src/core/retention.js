import { loadManifest, deleteScanFromManifest } from './output/manifest.js';
import { loadConfig } from './config.js';

/**
 * Enforce scan retention policy: keep only the N most recent scans per ref.
 * @param {string} outputDir - Output directory path
 * @returns {{ deleted: number, scanIds: string[] }}
 */
export function enforceRetention(outputDir) {
  const config = loadConfig();
  const maxPerRef = parseInt(config.SCAN_RETENTION) || 10;

  if (maxPerRef <= 0) return { deleted: 0, scanIds: [] };

  const manifest = loadManifest(outputDir);
  const toDelete = [];

  for (const repo of manifest.repos) {
    for (const ref of repo.refs) {
      if (ref.scans.length <= maxPerRef) continue;

      // Sort scans by timestamp descending (newest first)
      const sorted = [...ref.scans].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      // Mark excess scans for deletion (oldest ones)
      for (let i = maxPerRef; i < sorted.length; i++) {
        toDelete.push(sorted[i].id);
      }
    }
  }

  // Delete each excess scan (deleteScanFromManifest reloads manifest each time)
  const deletedIds = [];
  for (const scanId of toDelete) {
    const ok = deleteScanFromManifest(outputDir, scanId);
    if (ok) deletedIds.push(scanId);
  }

  return { deleted: deletedIds.length, scanIds: deletedIds };
}
