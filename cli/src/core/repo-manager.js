import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { getOutputDir, getWorkspaceDir } from './config.js';

const REGISTRY_FILE = '.sast-registry.json';
const ENCRYPTION_KEY = 'bey-sast-registry-key-v1'; // Simple obfuscation for PATs

function getRegistryPath() {
  return path.join(getOutputDir(), REGISTRY_FILE);
}

function encrypt(text) {
  const key = crypto.createHash('sha256').update(ENCRYPTION_KEY).digest();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  let encrypted = cipher.update(text, 'utf-8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decrypt(text) {
  const key = crypto.createHash('sha256').update(ENCRYPTION_KEY).digest();
  const [ivHex, encrypted] = text.split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
  let decrypted = decipher.update(encrypted, 'hex', 'utf-8');
  decrypted += decipher.final('utf-8');
  return decrypted;
}

export function loadRegistry() {
  const registryPath = getRegistryPath();
  if (!fs.existsSync(registryPath)) {
    return { repos: [] };
  }
  try {
    return JSON.parse(fs.readFileSync(registryPath, 'utf-8'));
  } catch {
    return { repos: [] };
  }
}

function saveRegistry(registry) {
  const outputDir = getOutputDir();
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  fs.writeFileSync(getRegistryPath(), JSON.stringify(registry, null, 2));
}

export function addRepo({ name, url, provider, auth, pat, sshKeyPath, sshPassphrase }) {
  const registry = loadRegistry();

  if (registry.repos.find(r => r.name === name)) {
    throw new Error(`Repository '${name}' already exists.`);
  }

  const repo = {
    name,
    url,
    provider,
    auth,
    addedAt: new Date().toISOString(),
    lastPull: null,
    lastScan: null,
  };

  if (auth === 'pat' && pat) {
    repo.pat = encrypt(pat);
  }
  if (auth === 'ssh') {
    repo.sshKeyPath = sshKeyPath || '~/.ssh/id_rsa';
  }

  registry.repos.push(repo);
  saveRegistry(registry);
  return repo;
}

export function listRepos() {
  return loadRegistry().repos;
}

export function getRepo(name) {
  const registry = loadRegistry();
  return registry.repos.find(r => r.name === name) || null;
}

export function removeRepo(name, purge = false) {
  const registry = loadRegistry();
  const idx = registry.repos.findIndex(r => r.name === name);
  if (idx === -1) {
    throw new Error(`Repository '${name}' not found.`);
  }

  registry.repos.splice(idx, 1);
  saveRegistry(registry);

  if (purge) {
    const workspacePath = path.join(getWorkspaceDir(), name);
    if (fs.existsSync(workspacePath)) {
      fs.rmSync(workspacePath, { recursive: true, force: true });
    }
    const outputPath = path.join(getOutputDir(), name);
    if (fs.existsSync(outputPath)) {
      fs.rmSync(outputPath, { recursive: true, force: true });
    }
  }
}

export function updateRepoField(name, field, value) {
  const registry = loadRegistry();
  const repo = registry.repos.find(r => r.name === name);
  if (!repo) {
    throw new Error(`Repository '${name}' not found.`);
  }
  repo[field] = value;
  saveRegistry(registry);
  return repo;
}

export function getRepoPat(repo) {
  if (repo.pat) {
    return decrypt(repo.pat);
  }
  return null;
}
