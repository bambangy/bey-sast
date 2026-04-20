import fs from 'fs';
import path from 'path';

const OUTPUT_DIR = process.env.SAST_OUTPUT_DIR || '/output';
const CONFIG_FILE = path.join(OUTPUT_DIR, '.sast-config.json');

const DEFAULTS = {
  CLAUDE_API_KEY: process.env.CLAUDE_API_KEY || '',
  SAST_OUTPUT_DIR: OUTPUT_DIR,
  SAST_WORKSPACE_DIR: process.env.SAST_WORKSPACE_DIR || '/workspace',
  DEFAULT_ENGINES: 'horusec,eslint,lizard,roslyn',
  MAX_CONCURRENT_ENGINES: 4,
  SCAN_RETENTION: 10,
  API_KEY: process.env.API_KEY || '',
};

const SECRET_KEYS = ['CLAUDE_API_KEY', 'API_KEY'];

function ensureDir() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
}

export function loadConfig() {
  ensureDir();
  if (!fs.existsSync(CONFIG_FILE)) {
    return { ...DEFAULTS };
  }
  try {
    const data = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
    return { ...DEFAULTS, ...data };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveConfig(config) {
  ensureDir();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

export function setConfigKey(key, value) {
  const config = loadConfig();
  config[key] = value;
  saveConfig(config);
  return config;
}

export function getConfigMasked() {
  const config = loadConfig();
  const masked = {};
  for (const [key, value] of Object.entries(config)) {
    if (SECRET_KEYS.includes(key) && value) {
      masked[key] = value.slice(0, 8) + '••••••••' + value.slice(-4);
    } else {
      masked[key] = value;
    }
  }
  return masked;
}

export function getOutputDir() {
  return loadConfig().SAST_OUTPUT_DIR || OUTPUT_DIR;
}

export function getWorkspaceDir() {
  return loadConfig().SAST_WORKSPACE_DIR || '/workspace';
}
