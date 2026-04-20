import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';

const execFileAsync = promisify(execFile);
const TOOL_NAME = 'lizard';

function failedRun(message) {
  return {
    tool: { driver: { name: TOOL_NAME, rules: [] } },
    results: [],
    invocations: [{ executionSuccessful: false, toolExecutionNotifications: [{ level: 'error', message: { text: message } }] }],
  };
}

function ccnLevel(ccn) {
  if (ccn > 20) return 'error';
  if (ccn > 10) return 'warning';
  return 'note';
}

function parseCsvLine(line) {
  // lizard CSV format: NLOC, CCN, token, PARAM, length, location, file, function, start, end
  // Actual format: NLOC,CCN,token,PARAM,length,location,file-path,function-name,long-name,start-line,end-line
  const parts = line.split(',');
  if (parts.length < 7) return null;

  return {
    nloc: parseInt(parts[0]) || 0,
    ccn: parseInt(parts[1]) || 0,
    tokens: parseInt(parts[2]) || 0,
    params: parseInt(parts[3]) || 0,
    length: parseInt(parts[4]) || 0,
    file: (parts[6] || '').trim().replace(/"/g, ''),
    func: (parts[7] || '').trim().replace(/"/g, ''),
    startLine: parseInt(parts[9]) || 1,
    endLine: parseInt(parts[10]) || 1,
  };
}

export async function run(repoPath, changedFiles, options = {}) {
  try {
    const args = ['--csv', repoPath];

    // Add language filters
    args.push('-l', 'javascript', '-l', 'csharp', '-l', 'typescript');

    // Add exclusion patterns
    args.push('-x', '*/node_modules/*', '-x', '*/bin/*', '-x', '*/obj/*', '-x', '*/.git/*', '-x', '*/wwwroot/*', '-x', '*/dist/*', '-x', '*/build/*');

    let stdout;
    try {
      const result = await execFileAsync('lizard', args, {
        cwd: repoPath,
        timeout: options.timeout || 300000,
        maxBuffer: 50 * 1024 * 1024,
      });
      stdout = result.stdout;
    } catch (execError) {
      if (execError.code === 'ENOENT') {
        return failedRun('lizard is not installed or not found in PATH');
      }
      // lizard may exit non-zero if thresholds exceeded but still produce output
      stdout = execError.stdout || '';
      if (!stdout) {
        return failedRun(`lizard execution failed: ${execError.message}`);
      }
    }

    const lines = stdout.split('\n').filter(l => l.trim());
    const rulesMap = new Map();
    const results = [];

    // Skip header lines - find where data starts (after the header row)
    let dataStarted = false;

    for (const line of lines) {
      // Skip header and separator lines
      if (line.startsWith('NLOC') || line.startsWith('---') || line.startsWith('!!') || line.startsWith('Total') || line.startsWith('=')) {
        dataStarted = true;
        continue;
      }
      if (!dataStarted && !line.match(/^\d/)) continue;

      const parsed = parseCsvLine(line);
      if (!parsed || !parsed.file) continue;

      let relativePath = path.relative(repoPath, parsed.file).replace(/\\/g, '/');
      if (relativePath.startsWith('..')) {
        relativePath = parsed.file.replace(/\\/g, '/');
      }

      // PR mode filtering
      if (changedFiles) {
        const normalizedChanged = changedFiles.map(f => f.replace(/\\/g, '/'));
        if (!normalizedChanged.includes(relativePath)) continue;
      }

      const level = ccnLevel(parsed.ccn);
      if (level === 'note' && parsed.ccn <= 5) continue; // Skip very simple functions

      const ruleId = parsed.ccn > 20 ? 'lizard/high-complexity' : parsed.ccn > 10 ? 'lizard/moderate-complexity' : 'lizard/low-complexity';

      if (!rulesMap.has(ruleId)) {
        rulesMap.set(ruleId, {
          id: ruleId,
          name: ruleId.split('/')[1],
          shortDescription: { text: `Cyclomatic complexity threshold exceeded` },
          helpUri: 'https://github.com/terryyin/lizard',
          properties: { tags: ['complexity'], severity: level, category: 'complexity' },
        });
      }

      results.push({
        ruleId,
        level,
        message: { text: `Function '${parsed.func}' has cyclomatic complexity of ${parsed.ccn} (length: ${parsed.length}, params: ${parsed.params})` },
        locations: [{
          physicalLocation: {
            artifactLocation: { uri: relativePath, uriBaseId: '%SRCROOT%' },
            region: { startLine: parsed.startLine, startColumn: 1 },
          },
        }],
        properties: {
          category: 'complexity',
          engine: 'lizard',
          codeSmellType: 'high-complexity',
          ccn: parsed.ccn,
          functionLength: parsed.length,
          functionName: parsed.func,
        },
      });
    }

    return {
      tool: { driver: { name: TOOL_NAME, rules: Array.from(rulesMap.values()) } },
      results,
      invocations: [{ executionSuccessful: true }],
    };
  } catch (err) {
    return failedRun(`lizard engine error: ${err.message}`);
  }
}
