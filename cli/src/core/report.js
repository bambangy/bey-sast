import fs from 'fs';
import path from 'path';
import { getOutputDir } from './config.js';
import { loadManifest, findScanById, deleteScanFromManifest } from './output/manifest.js';

export function listReports({ name, ref, limit = 20 } = {}) {
  const outputDir = getOutputDir();
  const manifest = loadManifest(outputDir);
  const reports = [];

  for (const repo of manifest.repos) {
    if (name && repo.name !== name) continue;

    for (const refEntry of repo.refs) {
      if (ref && refEntry.ref !== ref) continue;

      for (const scan of refEntry.scans) {
        reports.push({
          id: scan.id,
          repo: repo.name,
          ref: refEntry.ref,
          type: refEntry.type,
          timestamp: scan.timestamp,
          durationMs: scan.durationMs,
          engines: scan.engines,
          summary: scan.summary,
          file: scan.file,
        });
      }
    }
  }

  // Sort by timestamp descending
  reports.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return reports.slice(0, limit);
}

export function getReport(scanId) {
  const outputDir = getOutputDir();
  const found = findScanById(outputDir, scanId);
  if (!found) return null;

  const sarifPath = path.join(outputDir, found.scan.file);
  if (!fs.existsSync(sarifPath)) return null;

  const sarif = JSON.parse(fs.readFileSync(sarifPath, 'utf-8'));
  return {
    ...found,
    sarif,
  };
}

export function getReportFile(scanId) {
  const outputDir = getOutputDir();
  const found = findScanById(outputDir, scanId);
  if (!found) return null;

  const filePath = path.join(outputDir, found.scan.file);
  if (!fs.existsSync(filePath)) return null;

  return { filePath, scan: found.scan, repo: found.repo, ref: found.ref };
}

export function deleteReport(scanId) {
  const outputDir = getOutputDir();
  return deleteScanFromManifest(outputDir, scanId);
}
