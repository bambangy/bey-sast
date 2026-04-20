import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import os from 'os';

const execFileAsync = promisify(execFile);

const TOOL_NAME = 'Horusec';
const TOOL_INFO_URI = 'https://horusec.io';

/**
 * Map Horusec severity to SARIF level.
 * @param {string} severity - Horusec severity string
 * @returns {string} SARIF level
 */
function mapSeverity(severity) {
  switch ((severity || '').toUpperCase()) {
    case 'CRITICAL':
    case 'HIGH':
      return 'error';
    case 'MEDIUM':
      return 'warning';
    case 'LOW':
      return 'note';
    case 'INFO':
    case 'UNKNOWN':
    default:
      return 'none';
  }
}

/**
 * Build a failed SARIF run object for when the engine cannot execute.
 * @param {string} message - Error description
 * @returns {object} SARIF run
 */
function failedRun(message) {
  return {
    tool: {
      driver: {
        name: TOOL_NAME,
        informationUri: TOOL_INFO_URI,
        rules: [],
      },
    },
    results: [],
    invocations: [
      {
        executionSuccessful: false,
        toolExecutionNotifications: [
          {
            level: 'error',
            message: { text: message },
          },
        ],
      },
    ],
  };
}

/**
 * Parse Horusec JSON output into SARIF run.
 * @param {object} horusecOutput - Parsed Horusec JSON
 * @param {string[]} changedFiles - List of changed files for PR filtering, or null
 * @returns {object} SARIF run
 */
function parseHorusecOutput(horusecOutput, changedFiles) {
  const rulesMap = new Map();
  const results = [];

  const vulnerabilities =
    horusecOutput.analysisVulnerabilities || [];

  for (const av of vulnerabilities) {
    const vuln = av.vulnerabilities || av;

    // Normalize file path - Horusec may use absolute paths
    let filePath = (vuln.file || '').replace(/\\/g, '/');
    // Strip leading ./ or /
    filePath = filePath.replace(/^\.\//, '').replace(/^\//, '');

    // PR mode: skip files not in changedFiles
    if (changedFiles !== null) {
      const normalizedChanged = changedFiles.map((f) =>
        f.replace(/\\/g, '/').replace(/^\.\//, '')
      );
      if (!normalizedChanged.includes(filePath)) {
        continue;
      }
    }

    const ruleId = vuln.securityTool
      ? `${vuln.securityTool}/${vuln.code || vuln.details || 'unknown'}`
      : vuln.code || vuln.vulnHash || 'horusec/unknown';

    const severity = mapSeverity(vuln.severity);
    const line = parseInt(vuln.line, 10) || 1;
    const column = parseInt(vuln.column, 10) || 1;

    // Register rule if not already seen
    if (!rulesMap.has(ruleId)) {
      rulesMap.set(ruleId, {
        id: ruleId,
        name: vuln.code || vuln.details || ruleId,
        shortDescription: {
          text: vuln.details || vuln.code || 'Security vulnerability detected by Horusec',
        },
        helpUri: vuln.referenceUrl || TOOL_INFO_URI,
        properties: {
          tags: ['security'],
          severity,
          category: 'security',
        },
      });
    }

    results.push({
      ruleId,
      level: severity,
      message: {
        text: vuln.details || vuln.code || 'Security vulnerability detected',
      },
      locations: [
        {
          physicalLocation: {
            artifactLocation: {
              uri: filePath,
              uriBaseId: '%SRCROOT%',
            },
            region: {
              startLine: line,
              startColumn: column,
            },
          },
        },
      ],
      properties: {
        category: 'security',
        engine: 'horusec',
        codeSmellType: vuln.type || vuln.code || 'security-vulnerability',
      },
    });
  }

  return {
    tool: {
      driver: {
        name: TOOL_NAME,
        informationUri: TOOL_INFO_URI,
        rules: Array.from(rulesMap.values()),
      },
    },
    results,
    invocations: [
      {
        executionSuccessful: true,
      },
    ],
  };
}

/**
 * Run Horusec security scanner on the given repository.
 *
 * @param {string}        repoPath      Absolute path to repo in /workspace
 * @param {string[]|null} changedFiles   PR mode: list of changed files. null for full scan
 * @param {object}        options        Engine-specific options from config
 * @returns {Promise<object>}            Valid SARIF 2.1.0 run object
 */
export async function run(repoPath, changedFiles, options = {}) {
  const tmpDir = os.tmpdir();
  const outputFile = path.join(
    tmpDir,
    `horusec-output-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`
  );

  try {
    const args = [
      'start',
      '-p', repoPath,
      '-o', 'json',
      '-O', outputFile,
      '--disable-docker', 'true',
      '--enable-git-history', 'false',
      '--information-severity', 'true',
      '--ignore', '**/wwwroot/**,**/node_modules/**,**/bin/**,**/obj/**,**/dist/**,**/build/**,**/vendor/**',
    ];

    // Add custom config path if provided
    if (options.configPath) {
      args.push('-c', options.configPath);
    }

    // Horusec exits with non-zero if vulnerabilities are found, which is expected
    let stdout = '';
    let stderr = '';
    try {
      const result = await execFileAsync('horusec', args, {
        cwd: repoPath,
        timeout: options.timeout || 600000, // 10 minutes default
        maxBuffer: 50 * 1024 * 1024, // 50MB
      });
      stdout = result.stdout;
      stderr = result.stderr;
    } catch (execError) {
      // Horusec exits non-zero when vulnerabilities are found
      // Only treat as real error if the output file wasn't created
      stdout = execError.stdout || '';
      stderr = execError.stderr || '';

      if (!fs.existsSync(outputFile)) {
        // Check if horusec is even installed
        if (
          execError.code === 'ENOENT' ||
          (stderr && stderr.includes('not found'))
        ) {
          return failedRun(
            'Horusec is not installed or not found in PATH'
          );
        }
        return failedRun(
          `Horusec execution failed: ${stderr || execError.message}`
        );
      }
    }

    // Read and parse output
    if (!fs.existsSync(outputFile)) {
      return failedRun('Horusec did not produce output file');
    }

    const outputContent = fs.readFileSync(outputFile, 'utf-8');
    let horusecData;
    try {
      horusecData = JSON.parse(outputContent);
    } catch {
      return failedRun('Failed to parse Horusec JSON output');
    }

    return parseHorusecOutput(horusecData, changedFiles);
  } catch (err) {
    return failedRun(`Horusec engine error: ${err.message}`);
  } finally {
    // Clean up temp file
    try {
      if (fs.existsSync(outputFile)) {
        fs.unlinkSync(outputFile);
      }
    } catch {
      // Ignore cleanup errors
    }
  }
}
