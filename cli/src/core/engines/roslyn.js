import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { glob } from 'glob';

const execFileAsync = promisify(execFile);
const TOOL_NAME = 'Roslyn';

function failedRun(message) {
  return {
    tool: { driver: { name: TOOL_NAME, rules: [] } },
    results: [],
    invocations: [{ executionSuccessful: false, toolExecutionNotifications: [{ level: 'error', message: { text: message } }] }],
  };
}

function parseMSBuildLine(line) {
  // MSBuild format: path(line,col): severity code: message
  const match = line.match(/^(.+?)\((\d+),(\d+)\):\s*(error|warning)\s+(\w+)\s*:\s*(.+)$/);
  if (!match) return null;
  return {
    file: match[1].trim(),
    line: parseInt(match[2]),
    column: parseInt(match[3]),
    severity: match[4],
    code: match[5],
    message: match[6].trim(),
  };
}

export async function run(repoPath, changedFiles, options = {}) {
  try {
    // Find .csproj or .sln files
    const slnFiles = await glob('**/*.sln', { cwd: repoPath, ignore: ['**/node_modules/**', '**/bin/**', '**/obj/**'] });
    const csprojFiles = await glob('**/*.csproj', { cwd: repoPath, ignore: ['**/node_modules/**', '**/bin/**', '**/obj/**'] });

    const buildTarget = slnFiles.length > 0
      ? path.join(repoPath, slnFiles[0])
      : csprojFiles.length > 0
        ? path.join(repoPath, csprojFiles[0])
        : null;

    if (!buildTarget) {
      return {
        tool: { driver: { name: TOOL_NAME, rules: [] } },
        results: [],
        invocations: [{ executionSuccessful: true }],
      };
    }

    const args = [
      'build', buildTarget,
      '--no-restore',
      '/p:TreatWarningsAsErrors=false',
      '/p:RunAnalyzers=true',
      '/p:EnforceCodeStyleInBuild=true',
      '-consoleloggerparameters:NoSummary',
      '-v:normal',
    ];

    let stdout = '';
    let stderr = '';
    try {
      const result = await execFileAsync('dotnet', args, {
        cwd: repoPath,
        timeout: options.timeout || 600000,
        maxBuffer: 50 * 1024 * 1024,
      });
      stdout = result.stdout;
      stderr = result.stderr;
    } catch (execError) {
      if (execError.code === 'ENOENT') {
        return failedRun('dotnet SDK is not installed or not found in PATH');
      }
      // Build errors are expected — we parse the output
      stdout = execError.stdout || '';
      stderr = execError.stderr || '';
    }

    const output = stdout + '\n' + stderr;
    const lines = output.split('\n');

    const rulesMap = new Map();
    const results = [];

    for (const line of lines) {
      const parsed = parseMSBuildLine(line);
      if (!parsed) continue;

      let relativePath = path.relative(repoPath, parsed.file).replace(/\\/g, '/');
      if (relativePath.startsWith('..')) continue; // Skip files outside repo

      // PR mode filtering
      if (changedFiles) {
        const normalizedChanged = changedFiles.map(f => f.replace(/\\/g, '/'));
        if (!normalizedChanged.includes(relativePath)) continue;
      }

      const level = parsed.severity === 'error' ? 'error' : 'warning';
      const ruleId = `roslyn/${parsed.code}`;

      if (!rulesMap.has(ruleId)) {
        const isSecurityRule = parsed.code.startsWith('CA2') || parsed.code.startsWith('CA3') || parsed.code.startsWith('CA5');
        rulesMap.set(ruleId, {
          id: ruleId,
          name: parsed.code,
          shortDescription: { text: parsed.message },
          helpUri: `https://learn.microsoft.com/en-us/dotnet/fundamentals/code-analysis/quality-rules/${parsed.code.toLowerCase()}`,
          properties: {
            tags: isSecurityRule ? ['security'] : ['quality'],
            severity: level,
            category: isSecurityRule ? 'security' : 'quality',
          },
        });
      }

      results.push({
        ruleId,
        level,
        message: { text: parsed.message },
        locations: [{
          physicalLocation: {
            artifactLocation: { uri: relativePath, uriBaseId: '%SRCROOT%' },
            region: { startLine: parsed.line, startColumn: parsed.column },
          },
        }],
        properties: {
          category: rulesMap.get(ruleId).properties.category,
          engine: 'roslyn',
          codeSmellType: parsed.code,
        },
      });
    }

    return {
      tool: { driver: { name: TOOL_NAME, rules: Array.from(rulesMap.values()) } },
      results,
      invocations: [{ executionSuccessful: true }],
    };
  } catch (err) {
    return failedRun(`Roslyn engine error: ${err.message}`);
  }
}
