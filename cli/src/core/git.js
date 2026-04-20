import path from 'path';
import fs from 'fs';
import simpleGit from 'simple-git';
import { getWorkspaceDir } from './config.js';
import { getRepo, getRepoPat, updateRepoField } from './repo-manager.js';

function getRepoPath(name) {
  return path.join(getWorkspaceDir(), name);
}

function buildAuthUrl(url, pat) {
  if (!pat) return url;
  try {
    const parsed = new URL(url);
    parsed.username = pat;
    parsed.password = '';
    return parsed.toString();
  } catch {
    return url;
  }
}

export async function cloneOrPull(name, ref, type = 'branch') {
  const repo = getRepo(name);
  if (!repo) {
    throw new Error(`Repository '${name}' not found in registry.`);
  }

  const repoPath = getRepoPath(name);
  const pat = getRepoPat(repo);
  const authUrl = buildAuthUrl(repo.url, pat);

  const gitOptions = {};
  if (repo.auth === 'ssh' && repo.sshKeyPath) {
    gitOptions.config = [`core.sshCommand=ssh -i ${repo.sshKeyPath} -o StrictHostKeyChecking=no`];
  }

  if (!fs.existsSync(path.join(repoPath, '.git'))) {
    // Clone
    fs.mkdirSync(repoPath, { recursive: true });
    const git = simpleGit(gitOptions);
    await git.clone(authUrl, repoPath, ['--filter=blob:none']);
  }

  const git = simpleGit(repoPath, gitOptions);

  // Configure auth for fetches
  if (pat) {
    await git.remote(['set-url', 'origin', authUrl]);
  }

  await git.fetch(['--all']);

  if (type === 'pr') {
    // ref is "source:target" — checkout both branches
    const [source, target] = ref.split(':');
    await git.checkout(target).catch(() => git.checkoutBranch(target, `origin/${target}`));
    await git.checkout(source).catch(() => git.checkoutBranch(source, `origin/${source}`));
  } else {
    // branch or tag
    await git.checkout(ref).catch(() => git.checkoutBranch(ref, `origin/${ref}`));
  }

  updateRepoField(name, 'lastPull', new Date().toISOString());
  return repoPath;
}

export async function getDiff(name, source, target) {
  const repoPath = getRepoPath(name);
  const git = simpleGit(repoPath);

  const diff = await git.diff(['--name-only', `${target}...${source}`]);
  return diff.split('\n').filter(f => f.trim().length > 0);
}

export function getRepoPath2(name) {
  return getRepoPath(name);
}
