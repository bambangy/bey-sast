import fs from 'fs';
import path from 'path';

function getManifestPath(outputDir) {
  return path.join(outputDir, 'index.json');
}

export function loadManifest(outputDir) {
  const manifestPath = getManifestPath(outputDir);
  if (!fs.existsSync(manifestPath)) {
    return { generated: new Date().toISOString(), repos: [] };
  }
  try {
    return JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  } catch {
    return { generated: new Date().toISOString(), repos: [] };
  }
}

export function saveManifest(outputDir, manifest) {
  manifest.generated = new Date().toISOString();
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  fs.writeFileSync(getManifestPath(outputDir), JSON.stringify(manifest, null, 2));
}

export function updateManifest(outputDir, { repoName, ref, type, scanId, file, timestamp, durationMs, engines, summary }) {
  const manifest = loadManifest(outputDir);

  let repo = manifest.repos.find(r => r.name === repoName);
  if (!repo) {
    repo = { name: repoName, refs: [] };
    manifest.repos.push(repo);
  }

  let refEntry = repo.refs.find(r => r.ref === ref);
  if (!refEntry) {
    refEntry = { ref, type, scans: [] };
    repo.refs.push(refEntry);
  }

  refEntry.scans.push({
    id: scanId,
    file,
    timestamp,
    durationMs,
    engines,
    summary,
  });

  saveManifest(outputDir, manifest);
  return manifest;
}

export function findScanById(outputDir, scanId) {
  const manifest = loadManifest(outputDir);
  for (const repo of manifest.repos) {
    for (const ref of repo.refs) {
      for (const scan of ref.scans) {
        if (scan.id === scanId) {
          return { repo: repo.name, ref: ref.ref, type: ref.type, scan };
        }
      }
    }
  }
  return null;
}

export function deleteScanFromManifest(outputDir, scanId) {
  const manifest = loadManifest(outputDir);
  for (const repo of manifest.repos) {
    for (const ref of repo.refs) {
      const idx = ref.scans.findIndex(s => s.id === scanId);
      if (idx !== -1) {
        const scan = ref.scans[idx];
        ref.scans.splice(idx, 1);

        // Delete the SARIF file
        const filePath = path.join(outputDir, scan.file);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }

        // Clean up empty refs
        if (ref.scans.length === 0) {
          const refIdx = repo.refs.indexOf(ref);
          repo.refs.splice(refIdx, 1);
        }

        saveManifest(outputDir, manifest);
        return true;
      }
    }
  }
  return false;
}
