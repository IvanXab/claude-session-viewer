import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DEFAULT_OPENCODE_MODEL_SPEC } from './opencode-format.js';

let detectionCache = null;

export function defaultOpenCodeModelSpec(env = process.env) {
  return String(env.OPENCODE_MODEL || env.OPENCODE_IMPORT_MODEL || DEFAULT_OPENCODE_MODEL_SPEC).trim();
}

export function resolveOpenCodeBin(env = process.env) {
  const candidates = [];
  if (env.OPENCODE_BIN) candidates.push(env.OPENCODE_BIN);
  candidates.push('opencode');
  candidates.push(path.join(os.homedir(), '.opencode', 'bin', 'opencode'));
  for (const bin of candidates) {
    const res = spawnSync(bin, ['--version'], { encoding: 'utf8', timeout: 8000, env });
    if (!res.error && res.status === 0) {
      return { bin, version: String(res.stdout || '').trim().split('\n')[0] || '' };
    }
  }
  return null;
}

export function detectOpenCode(env = process.env, { force = false } = {}) {
  if (!force && detectionCache && Date.now() - detectionCache.at < 15000 && detectionCache.key === `${env.OPENCODE_BIN || ''}|${env.PATH || ''}`) {
    return detectionCache.value;
  }
  const detected = resolveOpenCodeBin(env);
  const value = detected ? { available: true, ...detected } : { available: false, bin: null, version: '' };
  detectionCache = { at: Date.now(), key: `${env.OPENCODE_BIN || ''}|${env.PATH || ''}`, value };
  return value;
}

export function listOpenCodeProjects(bin, env = process.env) {
  const res = spawnSync(bin, ['api', 'get', '/api/project'], { encoding: 'utf8', timeout: 15000, env });
  if (res.error || res.status !== 0) return [];
  try {
    const parsed = JSON.parse(res.stdout);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((p) => ({ id: p.id || null, directory: String(p.canonical || p.worktree || '') }))
      .filter((p) => p.directory);
  } catch {
    return [];
  }
}

export function resolveProjectDirectory(cwd, projects = []) {
  const target = path.resolve(String(cwd || ''));
  let best = null;
  for (const project of projects) {
    if (!project || !project.directory) continue;
    const dir = path.resolve(project.directory);
    if (target === dir || target.startsWith(dir + path.sep)) {
      if (!best || dir.length > best.directory.length) best = { id: project.id || null, directory: dir };
    }
  }
  return best;
}

export function findRepoRoot(dir) {
  if (!dir) return null;
  let cur = path.resolve(String(dir));
  while (true) {
    if (fs.existsSync(path.join(cur, '.git'))) return cur;
    const parent = path.dirname(cur);
    if (parent === cur) return null;
    cur = parent;
  }
}

export function suggestOpenCodeDirectory({ cwds = [], projects = [], fallback = null } = {}) {
  const counts = new Map();
  for (const cwd of cwds) {
    if (!cwd) continue;
    const project = resolveProjectDirectory(cwd, projects);
    let dir = project?.directory || findRepoRoot(cwd) || path.resolve(String(cwd));
    try {
      if (!fs.statSync(dir).isDirectory()) continue;
    } catch {
      continue;
    }
    dir = path.resolve(dir);
    counts.set(dir, (counts.get(dir) || 0) + 1);
  }
  let bestDir = null;
  let bestCount = -1;
  for (const [dir, count] of counts) {
    if (count > bestCount) {
      bestDir = dir;
      bestCount = count;
    }
  }
  let directory = bestDir || fallback || projects.find((p) => p.directory)?.directory || cwds.find(Boolean) || os.homedir();
  directory = path.resolve(String(directory));
  const project = projects.find((p) => p.directory && path.resolve(p.directory) === directory) || null;
  return {
    directory,
    project: project ? { id: project.id || null, directory: path.resolve(project.directory) } : null,
  };
}

function cleanCliError(stderr, stdout, code, timedOut) {
  if (timedOut) return 'OpenCode не ответил вовремя';
  const lines = `${stderr || ''}\n${stdout || ''}`
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('at ') && !l.startsWith('at <anonymous>'));
  const line = lines.find((l) => /error/i.test(l)) || lines[0] || `opencode завершился с кодом ${code}`;
  return line.replace(/^Error:\s*/i, '');
}

export function importOpenCodeSession(exportData, options = {}) {
  const {
    directory,
    bin = 'opencode',
    env = process.env,
    timeoutMs = 180000,
    standalone = false,
  } = options;
  return new Promise((resolve, reject) => {
    let tmpDir = null;
    let settled = false;
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      if (tmpDir) {
        try {
          fs.rmSync(tmpDir, { recursive: true, force: true });
        } catch {}
      }
      fn(value);
    };
    try {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'session-viewer-opencode-'));
      const file = path.join(tmpDir, 'session.json');
      fs.writeFileSync(file, JSON.stringify(exportData), { mode: 0o600 });
    } catch (err) {
      return finish(reject, err);
    }
    const args = ['session', 'import', path.join(tmpDir, 'session.json'), '--directory', directory];
    if (standalone) args.push('--standalone');
    let child;
    try {
      child = spawn(bin, args, { env, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (err) {
      return finish(reject, err);
    }
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try {
        child.kill('SIGKILL');
      } catch {}
    }, timeoutMs);
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      if (err && err.code === 'ENOENT') return finish(reject, new Error('OpenCode CLI не найден: ' + bin));
      finish(reject, err);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      const combined = `${stdout}\n${stderr}`;
      const imported = stdout.match(/Imported session:\s*(\S+)/);
      if (imported) return finish(resolve, { status: 'imported', openCodeSessionId: imported[1] });
      if (/Session already exists/i.test(combined)) {
        return finish(resolve, { status: 'exists', openCodeSessionId: exportData?.info?.id || null });
      }
      finish(reject, new Error(cleanCliError(stderr, stdout, code, timedOut)));
    });
  });
}
