#!/usr/bin/env node
// Create a fresh task branch or worktree in one or more git repos and push it.
// Name: <base>-<user>-<slug>-<YY-MM-DD>
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

// Settings live in git config (newbranch.*): --global for the user, --local for a project.
const LEGACY_CONFIG = join(homedir(), '.agents', 'new-branch.json');
const MODES = ['branch', 'worktree'];
const DIRTY_MODES = ['stash', 'carry', 'worktree'];
const DEFAULTS = { user: null, base: 'prod', mode: 'branch', remote: 'origin', worktreeDir: null, confirm: 'always' };
const TAG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const USAGE = `Usage:
  new-branch.mjs config [--root <dir>]
  new-branch.mjs config --scope user|project <key=value>...
  new-branch.mjs repos  [--base <branch>] [--root <dir>]
  new-branch.mjs plan   --slug <slug> --repos <a,b> [options]
  new-branch.mjs create --slug <slug> --repos <a,b> [options]

Settings: ${Object.keys(DEFAULTS).join(', ')}

Options (override saved settings):
  --base <branch>     default ${DEFAULTS.base}
  --user <tag>        name abbreviation used in the branch name
  --mode <mode>       ${MODES.join('|')}
  --date <date>       YY-MM-DD or YYYY-MM-DD, default today
  --repos <list>      comma separated names or paths; "." is the root repo
  --dirty <list>      repo=${DIRTY_MODES.join('|')}, branch mode only
  --remote <name>     default ${DEFAULTS.remote}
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

// A linked worktree resolves to its main checkout, so worktrees never nest.
function mainCheckout(dir) {
  const top = tryGit(dir, 'rev-parse', '--show-toplevel');
  if (!top) return null;
  const common = resolve(git(dir, 'rev-parse', '--path-format=absolute', '--git-common-dir'));
  if (common === resolve(git(dir, 'rev-parse', '--absolute-git-dir'))) return resolve(top);
  if (basename(common) === '.git') return dirname(common);
  // Submodule worktree: the shared git dir records where the main checkout is.
  return resolve(common, git(dir, 'config', '--file', join(common, 'config'), 'core.worktree'));
}

function findRoot(explicit) {
  if (explicit) return resolve(explicit);
  const main = mainCheckout(process.cwd());
  if (!main) return process.cwd();
  return resolve(tryGit(main, 'rev-parse', '--show-superproject-working-tree') || main);
}

// An uninitialised submodule has no .git, and git would silently act on the parent.
const isRepo = (dir) => existsSync(join(dir, '.git'));

function readSettings(root) {
  const values = { ...DEFAULTS };
  const sources = Object.fromEntries(Object.keys(DEFAULTS).map((key) => [key, 'default']));
  const set = (key, value, source) => {
    if (!value) return;
    values[key] = value;
    sources[key] = source;
  };
  if (existsSync(LEGACY_CONFIG)) set('user', JSON.parse(readFileSync(LEGACY_CONFIG, 'utf8')).user, 'user');
  const scopes = [['user', '--global']];
  if (isRepo(root)) scopes.push(['project', '--local']);
  for (const [source, flag] of scopes) {
    for (const key of Object.keys(DEFAULTS)) set(key, tryGit(root, 'config', flag, '--get', `newbranch.${key}`), source);
  }
  return { values, sources };
}

function saveSettings(root, scope, pairs) {
  if (!['user', 'project'].includes(scope)) fail('--scope must be user or project');
  if (scope === 'project' && !isRepo(root)) fail(`${root} is not a git repo: use --scope user`);
  const entries = pairs.map((pair) => {
    const [key, ...rest] = pair.split('=');
    const value = rest.join('=');
    if (!Object.hasOwn(DEFAULTS, key) || !value) fail(`bad setting "${pair}". Keys: ${Object.keys(DEFAULTS).join(', ')}`);
    if (key === 'user' && !TAG.test(value)) fail('user must be lowercase letters, digits and hyphens');
    if (key === 'mode' && !MODES.includes(value)) fail(`mode must be ${MODES.join(' or ')}`);
    if (key === 'confirm' && !['always', 'never'].includes(value)) fail('confirm must be always or never');
    return [key, value];
  });
  const flag = scope === 'user' ? '--global' : '--local';
  for (const [key, value] of entries) git(root, 'config', flag, `newbranch.${key}`, value);
}

// Tag candidates from the git identity, e.g. "Jane Doe" gives janed, jd, jane.
function suggestUsers(root) {
  const words = (text) => (text || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const name = words(tryGit(root, 'config', 'user.name'));
  const mail = words((tryGit(root, 'config', 'user.email') || '').split('@')[0]);
  const first = name[0];
  const last = name.length > 1 ? name.at(-1) : null;
  const all = [last && first + last[0], last && first[0] + last[0], first, mail.join('-')];
  return [...new Set(all.filter(Boolean))];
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

function inspect(repo, { base, branch, remote, mode, worktreeRoot, dirtyModes }) {
  const result = { repo: repo.path, blockers: [] };
  if (!isRepo(repo.dir)) {
    result.blockers.push('not an initialised git repo');
    return result;
  }
  try {
    result.currentBranch = git(repo.dir, 'branch', '--show-current') || '(detached)';
    const dirty = changes(repo.dir);
    const dirtyMode = dirtyModes.get(repo.path);
    if (dirty.length) result.uncommitted = dirty;
    if (mode === 'worktree') {
      // The checkout is not touched, so uncommitted changes stay where they are.
      if (dirtyMode && dirtyMode !== 'worktree') result.blockers.push(`--dirty ${dirtyMode} does not apply in worktree mode`);
    } else {
      result.dirtyMode = dirtyMode;
      if (dirty.length && !dirtyMode) result.blockers.push('uncommitted changes: choose a --dirty mode or drop this repo');
    }
    if (mode === 'worktree' || dirtyMode === 'worktree') {
      // Mirrors the project layout: the root repo on top, other repos at their own paths.
      result.worktree = join(worktreeRoot, branch, repo.path);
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

// Runs for every repo before any branch is created, so a failure creates nothing.
function fetchBase(repo, info, { base, remote }) {
  try {
    git(repo.dir, 'fetch', '--no-tags', remote, `+refs/heads/${base}:refs/remotes/${remote}/${base}`);
  } catch (error) {
    info.blockers.push(`fetch failed: ${error.message}`);
  }
}

function createBranch(repo, info, { base, branch, remote }) {
  const result = { repo: repo.path, previousBranch: info.currentBranch, created: false, pushed: false };
  try {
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
      ['base', 'user', 'slug', 'date', 'repos', 'dirty', 'remote', 'root', 'mode', 'scope'].map((n) => [n, { type: 'string' }]),
    ),
  });
} catch (error) {
  fail(`${error.message}\n${USAGE}`);
}
const { values: opts, positionals: [command, ...args] } = parsed;
const print = (data) => console.log(JSON.stringify(data, null, 2));

if (command === 'config') {
  const root = findRoot(opts.root);
  if (args.length) saveSettings(root, opts.scope, args);
  const { values, sources } = readSettings(root);
  print({
    root,
    setupNeeded: ['user', 'base', 'mode'].some((key) => sources[key] === 'default'),
    settings: Object.fromEntries(Object.keys(DEFAULTS).map((key) => [key, { value: values[key], source: sources[key] }])),
    ...(!values.user && { suggestedUsers: suggestUsers(root) }),
  });
} else if (command === 'repos') {
  const root = findRoot(opts.root);
  const { values } = readSettings(root);
  const remote = opts.remote || values.remote;
  const base = opts.base || values.base;
  print({
    root,
    repos: discoverRepos(root).map((repo) => {
      if (!isRepo(repo.dir)) return { repo: repo.path, initialised: false };
      return {
        repo: repo.path,
        currentBranch: tryGit(repo.dir, 'branch', '--show-current') || '(detached)',
        uncommitted: changes(repo.dir).length,
        // Local knowledge only; plan checks the remote itself.
        hasBase: tryGit(repo.dir, 'rev-parse', '--verify', '--quiet', `refs/remotes/${remote}/${base}`) !== null,
      };
    }),
  });
} else if (command === 'plan' || command === 'create') {
  const root = findRoot(opts.root);
  const { values } = readSettings(root);
  const { slug } = opts;
  const base = opts.base || values.base;
  const user = opts.user || values.user;
  const mode = opts.mode || values.mode;
  const remote = opts.remote || values.remote;
  if (!slug || !TAG.test(slug)) fail('--slug is required: lowercase letters, digits and hyphens');
  if (!user) fail('no user tag: pass --user or save one with config');
  if (!TAG.test(user)) fail('--user must be lowercase letters, digits and hyphens');
  if (!MODES.includes(mode)) fail(`--mode must be ${MODES.join(' or ')}`);

  const cleanBase = base.replace(new RegExp(`^${remote}/`), '');
  const branch = `${cleanBase.replace(/\//g, '-')}-${user}-${slug}-${todayStamp(opts.date)}`;
  if (tryGit(process.cwd(), 'check-ref-format', `refs/heads/${branch}`) === null) fail(`invalid branch name: ${branch}`);

  // The root repo goes first: its worktree must exist before others are placed inside it.
  const repos = selectRepos(root, opts.repos).sort((a, b) => (b.path === '.') - (a.path === '.'));
  const worktreeRoot = resolve(root, values.worktreeDir || join('..', `${basename(root)}-worktrees`));
  const context = { base: cleanBase, branch, remote, mode, worktreeRoot, dirtyModes: parseDirty(opts.dirty, repos) };
  const plan = repos.map((repo) => inspect(repo, context));
  const isReady = () => plan.every((p) => !p.blockers.length);
  if (command === 'create' && isReady()) repos.forEach((repo, i) => fetchBase(repo, plan[i], context));
  const ready = isReady();

  if (command === 'plan' || !ready) {
    // All or nothing: one blocked repo means no branch is created.
    print({ branch, from: `${remote}/${cleanBase}`, mode, root, ready, repos: plan });
    process.exitCode = ready ? 0 : 2;
  } else {
    const results = repos.map((repo, i) => createBranch(repo, plan[i], context));
    const ok = results.every((r) => r.pushed);
    print({ branch, from: `${remote}/${cleanBase}`, mode, root, ok, repos: results });
    process.exitCode = ok ? 0 : 3;
  }
} else {
  console.log(USAGE);
  process.exitCode = command ? 1 : 0;
}
