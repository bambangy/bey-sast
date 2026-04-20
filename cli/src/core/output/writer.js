import fs from 'fs';
import path from 'path';

export function writeOutput(outputDir, relativePath, sarifDoc) {
  const fullPath = path.join(outputDir, relativePath);
  const dir = path.dirname(fullPath);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(fullPath, JSON.stringify(sarifDoc, null, 2));
  return fullPath;
}
