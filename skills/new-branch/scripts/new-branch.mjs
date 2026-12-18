#!/usr/bin/env node
// Create a fresh task branch in one or more git repos and push it.
// Name: <base>-<user>-<slug>-<YY-MM-DD>
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const CONFIG = join(homedir(), '.agents', 'new-branch.json');
const DIRTY_MODES = ['stash', 'carry', 'worktree'];

const USAGE = `Usage:
  new-branch.mjs repos  [--base <branch>] [--root <dir>]
  new-branch.mjs plan   --base <branch> --slug <slug> --repos <a,b> [options]
  new-branch.mjs create --base <branch> --slug <slug> --repos <a,b> [options]
  new-branch.mjs set-user <tag>

Options:
  --user <tag>        default: "user" in ${CONFIG}
  --date <date>       YY-MM-DD or YYYY-MM-DD, default today
  --repos <list>      comma separated names or paths; "." is the root repo
  --dirty <list>      repo=${DIRTY_MODES.join('|')} for repos with uncommitted changes
  --remote <name>     default origin
  --root <dir>        default: superproject or repo containing the current dir`;

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

function git(dir, ...args) {
  try {
    return execFileSync('git', ['-C', dir, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    }).trimEnd();
  } catch (error) {
    throw new Error((error.stderr || error.message).trim());
  }
}

function tryGit(dir, ...args) {
  try {
    return git(dir, ...args);
  } catch {
    return null;
  }
}

const readConfig = () => (existsSync(CONFIG) ? JSON.parse(readFileSync(CONFIG, 'utf8')) : {});

function findRoot(explicit) {
  if (explicit) return resolve(explicit);
  const cwd = process.cwd();
  const root =
    tryGit(cwd, 'rev-parse', '--show-superproject-working-tree') ||
    tryGit(cwd, 'rev-parse', '--show-toplevel');
  return resolve(root || cwd);
}

function discoverRepos(root) {
  const paths = [];
  if (existsSync(join(root, '.git'))) paths.push('.');
  const modules = join(root, '.gitmodules');
  if (existsSync(modules)) {
    const out = tryGit(root, 'config', '--file', modules, '--get-regexp', '\\.path$') || '';
    for (const line of out.split('\n').filter(Boolean)) paths.push(line.slice(line.indexOf(' ') + 1));
  } else if (!paths.length) {
    // Plain folder holding several repos: look two levels down.
    const walk = (rel, depth) => {
      for (const entry of readdirSync(join(root, rel), { withFileTypes: true })) {
        if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name === 'node_modules') continue;
        const child = rel ? `${rel}/${entry.name}` : entry.name;
        if (existsSync(join(root, child, '.git'))) paths.push(child);
        else if (depth > 1) walk(child, depth - 1);
      }
    };
    walk('', 2);
  }
  return paths.map((path) => ({
    name: path === '.' ? '.' : basename(path),
    path,
    dir: resolve(root, path),
  }));
}

function selectRepos(root, list) {
  const known = discoverRepos(root);
  if (!list) {
    if (known.length === 1) return known;
    fail(`--repos is required. Found: ${known.map((r) => r.path).join(', ') || 'no repos'}`);
  }
  const selected = list.split(',').map((s) => s.trim().replace(/\\/g, '/')).filter(Boolean).map((wanted) => {
    const matches = known.filter((r) => r.path === wanted || r.name === wanted);
    const exact = matches.find((r) => r.path === wanted);
    if (exact) return exact;
    if (matches.length === 1) return matches[0];
    fail(`unknown or ambiguous repo "${wanted}". Found: ${known.map((r) => r.path).join(', ')}`);
  });
  return [...new Set(selected)];
}

// An uninitialised submodule has no .git, and git would silently act on the parent.
const isRepo = (dir) => existsSync(join(dir, '.git'));

const changes = (dir) =>
  git(dir, 'status', '--porcelain', '--ignore-submodules=all').split('\n').filter(Boolean);

function remoteHeads(dir, remote, ...branches) {
  const out = git(dir, 'ls-remote', '--heads', remote, ...branches.map((b) => `refs/heads/${b}`));
  return new Set(out.split('\n').filter(Boolean).map((l) => l.split('\t')[1].replace('refs/heads/', '')));
}

function todayStamp(input) {
  if (input) {
    const m = /^(?:20)?(\d{2})-(\d{2})-(\d{2})$/.exec(input);
    if (!m || +m[2] < 1 || +m[2] > 12 || +m[3] < 1 || +m[3] > 31) fail(`bad --date "${input}", use YY-MM-DD`);
    return `${m[1]}-${m[2]}-${m[3]}`;
  }
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(now.getFullYear() % 100)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function parseDirty(list, repos) {
  const modes = new Map();
  for (const item of (list || '').split(',').filter(Boolean)) {
    const [name, mode] = item.split('=');
    const repo = repos.find((r) => r.path === name || r.name === name);
    if (!repo) fail(`--dirty names a repo that is not selected: "${name}"`);
    if (!DIRTY_MODES.includes(mode)) fail(`--dirty mode must be one of ${DIRTY_MODES.join(', ')}`);
    modes.set(repo.path, mode);
  }
  return modes;
}

function inspect(repo, { root, base, branch, remote, dirtyModes }) {
  const result = { repo: repo.path, blockers: [] };
  if (!isRepo(repo.dir)) {
    result.blockers.push('not an initialised git repo');
    return result;
  }
  try {
    result.currentBranch = git(repo.dir, 'branch', '--show-current') || '(detached)';
    const dirty = changes(repo.dir);
    result.dirtyMode = dirtyModes.get(repo.path);
    if (dirty.length) {
      result.uncommitted = dirty;
      if (!result.dirtyMode) result.blockers.push('uncommitted changes: choose a --dirty mode or drop this repo');
    }
    if (result.dirtyMode === 'worktree') {
      const leaf = repo.path === '.' ? 'root' : repo.name;
      result.worktree = join(dirname(root), `${basename(root)}-worktrees`, branch, leaf);
      if (existsSync(result.worktree)) result.blockers.push(`worktree path exists: ${result.worktree}`);
    }
    if (tryGit(repo.dir, 'rev-parse', '--verify', '--quiet', `refs/heads/${branch}`) !== null) {
      result.blockers.push(`local branch ${branch} already exists`);
    }
    const heads = remoteHeads(repo.dir, remote, base, branch);
    if (!heads.has(base)) result.blockers.push(`${remote}/${base} does not exist`);
    if (heads.has(branch)) result.blockers.push(`${remote}/${branch} already exists`);
  } catch (error) {
    result.blockers.push(error.message);
  }
  return result;
}

function createBranch(repo, info, { base, branch, remote }) {
  const result = { repo: repo.path, previousBranch: info.currentBranch, created: false, pushed: false };
  try {
    git(repo.dir, 'fetch', '--no-tags', remote, `+refs/heads/${base}:refs/remotes/${remote}/${base}`);
    const start = `refs/remotes/${remote}/${base}`;
    if (info.dirtyMode === 'stash' && info.uncommitted) {
      const label = `new-branch: ${info.currentBranch} before ${branch}`;
      git(repo.dir, 'stash', 'push', '--include-untracked', '-m', label);
      result.stash = label;
    }
    // --no-track: the new branch must never have the base as its upstream.
    if (info.worktree) {
      mkdirSync(dirname(info.worktree), { recursive: true });
      git(repo.dir, 'worktree', 'add', '--no-track', '-b', branch, info.worktree, start);
      result.worktree = info.worktree;
    } else {
      git(repo.dir, 'switch', '--no-track', '-c', branch, start);
    }
    result.created = true;
    git(info.worktree || repo.dir, 'push', '-u', remote, `refs/heads/${branch}:refs/heads/${branch}`);
    result.pushed = true;
    result.upstream = git(info.worktree || repo.dir, 'rev-parse', '--abbrev-ref', `${branch}@{upstream}`);
  } catch (error) {
    result.error = error.message;
  }
  return result;
}

let parsed;
try {
  parsed = parseArgs({
    allowPositionals: true,
    options: Object.fromEntries(
      ['base', 'user', 'slug', 'date', 'repos', 'dirty', 'remote', 'root'].map((n) => [n, { type: 'string' }]),
    ),
  });
} catch (error) {
  fail(`${error.message}\n${USAGE}`);
}
const { values: opts, positionals: [command, argument] } = parsed;
const print = (data) => console.log(JSON.stringify(data, null, 2));
const TAG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

if (command === 'set-user') {
  if (!TAG.test(argument || '')) fail('user tag must be lowercase letters, digits and hyphens');
  mkdirSync(dirname(CONFIG), { recursive: true });
  writeFileSync(CONFIG, `${JSON.stringify({ ...readConfig(), user: argument }, null, 2)}\n`);
  print({ user: argument, config: CONFIG });
} else if (command === 'repos') {
  const root = findRoot(opts.root);
  const remote = opts.remote || 'origin';
  print({
    root,
    user: readConfig().user || null,
    repos: discoverRepos(root).map((repo) => {
      if (!isRepo(repo.dir)) return { repo: repo.path, initialised: false };
      return {
        repo: repo.path,
        currentBranch: tryGit(repo.dir, 'branch', '--show-current') || '(detached)',
        uncommitted: changes(repo.dir).length,
        // Local knowledge only; plan checks the remote itself.
        ...(opts.base && {
          hasBase: tryGit(repo.dir, 'rev-parse', '--verify', '--quiet', `refs/remotes/${remote}/${opts.base}`) !== null,
        }),
      };
    }),
  });
} else if (command === 'plan' || command === 'create') {
  const { base, slug } = opts;
  const user = opts.user || readConfig().user;
  if (!base) fail('--base is required');
  if (!slug || !TAG.test(slug)) fail('--slug is required: lowercase letters, digits and hyphens');
  if (!user) fail('no user tag: pass --user or run set-user <tag>');
  if (!TAG.test(user)) fail('--user must be lowercase letters, digits and hyphens');

  const root = findRoot(opts.root);
  const remote = opts.remote || 'origin';
  const cleanBase = base.replace(new RegExp(`^${remote}/`), '');
  const branch = `${cleanBase.replace(/\//g, '-')}-${user}-${slug}-${todayStamp(opts.date)}`;
  if (tryGit(process.cwd(), 'check-ref-format', `refs/heads/${branch}`) === null) fail(`invalid branch name: ${branch}`);

  const repos = selectRepos(root, opts.repos);
  const context = { root, base: cleanBase, branch, remote, dirtyModes: parseDirty(opts.dirty, repos) };
  const plan = repos.map((repo) => inspect(repo, context));
  const ready = plan.every((p) => !p.blockers.length);

  if (command === 'plan' || !ready) {
    // All or nothing: one blocked repo means no repo is touched.
    print({ branch, from: `${remote}/${cleanBase}`, root, ready, repos: plan });
    process.exitCode = ready ? 0 : 2;
  } else {
    const results = repos.map((repo, i) => createBranch(repo, plan[i], context));
    const ok = results.every((r) => r.pushed);
    print({ branch, from: `${remote}/${cleanBase}`, root, ok, repos: results });
    process.exitCode = ok ? 0 : 3;
  }
} else {
  console.log(USAGE);
  process.exitCode = command ? 1 : 0;
}
