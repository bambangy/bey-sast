import { ESLint } from 'eslint';
import path from 'path';
import { glob } from 'glob';

const TOOL_NAME = 'ESLint';

function failedRun(message) {
  return {
    tool: { driver: { name: TOOL_NAME, rules: [] } },
    results: [],
    invocations: [{ executionSuccessful: false, toolExecutionNotifications: [{ level: 'error', message: { text: message } }] }],
  };
}

function mapSeverity(severity) {
  // ESLint severity: 1 = warning, 2 = error
  return severity === 2 ? 'error' : 'warning';
}

export async function run(repoPath, changedFiles, options = {}) {
  try {
    const extensions = ['.js', '.jsx', '.ts', '.tsx'];

    let filesToLint;
    if (changedFiles) {
      filesToLint = changedFiles
        .filter(f => extensions.some(ext => f.endsWith(ext)))
        .map(f => path.join(repoPath, f));
    } else {
      const patterns = extensions.map(ext => `**/*${ext}`);
      filesToLint = [];
      for (const pattern of patterns) {
        const matches = await glob(pattern, {
          cwd: repoPath,
          absolute: true,
          ignore: ['**/node_modules/**', '**/bin/**', '**/obj/**', '**/.git/**', '**/vendor/**', '**/wwwroot/**', '**/dist/**', '**/build/**'],
        });
        filesToLint.push(...matches);
      }
    }

    if (filesToLint.length === 0) {
      return {
        tool: { driver: { name: TOOL_NAME, rules: [] } },
        results: [],
        invocations: [{ executionSuccessful: true }],
      };
    }

    const eslint = new ESLint({
      cwd: repoPath,
      overrideConfigFile: true,
      overrideConfig: {
        plugins: {},
        rules: {
          'no-eval': 'error',
          'no-implied-eval': 'error',
          'no-new-func': 'error',
          'no-script-url': 'error',
          'no-prototype-builtins': 'warning',
          'no-unused-vars': 'warning',
          'no-undef': 'error',
          'no-var': 'warning',
          'eqeqeq': 'warning',
          'no-throw-literal': 'warning',
          'no-shadow': 'warning',
          'no-redeclare': 'error',
        },
      },
      errorOnUnmatchedPattern: false,
    });

    let lintResults;
    try {
      lintResults = await eslint.lintFiles(filesToLint);
    } catch (lintErr) {
      // If ESLint fails on config issues, try with minimal config
      const fallbackEslint = new ESLint({
        cwd: repoPath,
        overrideConfigFile: true,
        overrideConfig: {},
        errorOnUnmatchedPattern: false,
      });
      lintResults = await fallbackEslint.lintFiles(filesToLint);
    }

    const rulesMap = new Map();
    const results = [];

    for (const fileResult of lintResults) {
      const relativePath = path.relative(repoPath, fileResult.filePath).replace(/\\/g, '/');

      for (const msg of fileResult.messages) {
        const ruleId = msg.ruleId || 'eslint/parse-error';
        const level = mapSeverity(msg.severity);

        if (!rulesMap.has(ruleId)) {
          rulesMap.set(ruleId, {
            id: ruleId,
            name: ruleId,
            shortDescription: { text: msg.message || ruleId },
            helpUri: `https://eslint.org/docs/rules/${ruleId}`,
            properties: {
              tags: ruleId.includes('security') ? ['security'] : ['quality'],
              severity: level,
              category: ruleId.includes('security') ? 'security' : 'quality',
            },
          });
        }

        results.push({
          ruleId,
          level,
          message: { text: msg.message || '' },
          locations: [{
            physicalLocation: {
              artifactLocation: { uri: relativePath, uriBaseId: '%SRCROOT%' },
              region: { startLine: msg.line || 1, startColumn: msg.column || 1 },
            },
          }],
          properties: {
            category: ruleId.includes('security') ? 'security' : 'quality',
            engine: 'eslint',
            codeSmellType: ruleId,
          },
        });
      }
    }

    return {
      tool: { driver: { name: TOOL_NAME, rules: Array.from(rulesMap.values()) } },
      results,
      invocations: [{ executionSuccessful: true }],
    };
  } catch (err) {
    return failedRun(`ESLint engine error: ${err.message}`);
  }
}
