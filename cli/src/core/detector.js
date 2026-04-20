import path from 'path';
import { glob } from 'glob';

const LANGUAGE_MAP = {
  '.cs': 'csharp',
  '.js': 'javascript',
  '.jsx': 'javascript',
  '.ts': 'typescript',
  '.tsx': 'typescript',
  '.cshtml': 'razor',
  '.py': 'python',
  '.java': 'java',
  '.go': 'go',
  '.rb': 'ruby',
  '.php': 'php',
};

export async function detectLanguages(repoPath) {
  const files = await glob('**/*', {
    cwd: repoPath,
    nodir: true,
    ignore: ['**/node_modules/**', '**/bin/**', '**/obj/**', '**/.git/**', '**/vendor/**', '**/wwwroot/**', '**/dist/**', '**/build/**'],
  });

  const languages = new Set();
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (LANGUAGE_MAP[ext]) {
      languages.add(LANGUAGE_MAP[ext]);
    }
  }

  return Array.from(languages);
}

export function getEnginesForLanguages(languages) {
  const engines = new Set(['horusec']); // Always run horusec

  for (const lang of languages) {
    switch (lang) {
      case 'javascript':
      case 'typescript':
      case 'razor':
        engines.add('eslint');
        break;
      case 'csharp':
        engines.add('roslyn');
        break;
    }
  }

  // lizard supports most languages
  engines.add('lizard');

  return Array.from(engines);
}
