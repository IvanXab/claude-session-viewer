import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { Store } from '../src/store.js';
import { createServer } from '../server.js';
import { openCodeSessionId } from '../src/opencode-format.js';

function makeFixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'session-viewer-oc-api-'));
  const rootDir = path.join(dir, 'root');
  const projectDir = path.join(dir, 'project');
  fs.mkdirSync(rootDir, { recursive: true });
  fs.mkdirSync(projectDir, { recursive: true });

  const records = (title, prompt) => [
    { type: 'ai-title', aiTitle: title },
    {
      type: 'user',
      uuid: `${title}-u1`,
      timestamp: '2026-10-01T10:00:00.000Z',
      cwd: projectDir,
      message: { role: 'user', content: prompt },
    },
    {
      type: 'assistant',
      uuid: `${title}-a1`,
      timestamp: '2026-10-01T10:00:01.000Z',
      message: { role: 'assistant', model: 'claude-test', id: `msg-${title}`, content: [{ type: 'text', text: 'Ответ' }] },
    },
    { type: 'cost-state', totalCostUSD: 0.5 },
  ];
  fs.writeFileSync(path.join(rootDir, 'sess-api-1.jsonl'), records('Первая', 'Привет').map((r) => JSON.stringify(r)).join('\n') + '\n');
  fs.writeFileSync(path.join(rootDir, 'sess-api-2.jsonl'), records('Вторая', 'Второй вопрос').map((r) => JSON.stringify(r)).join('\n') + '\n');

  const fakeBin = path.join(dir, 'fake-opencode.cjs');
  fs.writeFileSync(
    fakeBin,
    `#!/usr/bin/env node
const fs = require('node:fs');
const args = process.argv.slice(2);
if (args[0] === '--version') {
  console.log('opencode v2.5.0');
  process.exit(0);
}
if (args[0] === 'api' && args[1] === 'get' && args[2] === '/api/project') {
  console.log(JSON.stringify([{ id: 'proj-test', canonical: process.env.FAKE_PROJECT_DIR }]));
  process.exit(0);
}
if (args[0] === 'session' && args[1] === 'import') {
  const file = args[2];
  const dirIndex = args.indexOf('--directory');
  const directory = dirIndex === -1 ? '' : args[dirIndex + 1];
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const id = data.info.id;
  fs.appendFileSync(process.env.FAKE_LOG, JSON.stringify({ id, directory, title: data.info.title, messages: data.messages.length }) + '\\n');
  const seen = fs.existsSync(process.env.FAKE_SEEN) ? fs.readFileSync(process.env.FAKE_SEEN, 'utf8').split('\\n') : [];
  if (seen.includes(id)) {
    process.stderr.write('Session already exists\\n');
    process.exit(0);
  }
  fs.appendFileSync(process.env.FAKE_SEEN, id + '\\n');
  process.stdout.write('Imported session: ' + id + '\\n');
  process.exit(0);
}
process.stderr.write('Unexpected fake opencode args: ' + args.join(' ') + '\\n');
process.exit(2);
`,
    { mode: 0o755 },
  );
  fs.chmodSync(fakeBin, 0o755);

  return { dir, rootDir, projectDir, fakeBin, seen: path.join(dir, 'seen.txt'), log: path.join(dir, 'log.jsonl') };
}

async function readNdjson(res) {
  const text = await res.text();
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

test('opencode status, download and streaming import endpoints', async () => {
  const fx = makeFixture();
  const saved = {};
  for (const key of ['OPENCODE_BIN', 'FAKE_PROJECT_DIR', 'FAKE_LOG', 'FAKE_SEEN']) saved[key] = process.env[key];
  process.env.OPENCODE_BIN = fx.fakeBin;
  process.env.FAKE_PROJECT_DIR = fx.projectDir;
  process.env.FAKE_LOG = fx.log;
  process.env.FAKE_SEEN = fx.seen;

  const store = new Store([fx.rootDir]);
  store.scanAll();
  const server = createServer(store);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    let res = await fetch(`${base}/api/opencode/status?root=root&session=sess-api-1`);
    assert.equal(res.status, 200);
    const status = await res.json();
    assert.equal(status.available, true);
    assert.equal(status.version, 'opencode v2.5.0');
    assert.deepEqual(status.projects, [{ id: 'proj-test', directory: fx.projectDir }]);
    assert.equal(status.suggested.directory, fx.projectDir);
    assert.deepEqual(status.suggested.project, { id: 'proj-test', directory: fx.projectDir });
    assert.equal(status.defaultModel, 'opencode-go/deepseek-v4.1-flash#max');

    res = await fetch(`${base}/api/opencode/status?root=root&sessions=sess-api-1`);
    const selectedStatus = await res.json();
    assert.equal(selectedStatus.suggested.directory, fx.projectDir);
    assert.deepEqual(selectedStatus.suggested.project, { id: 'proj-test', directory: fx.projectDir });

    res = await fetch(`${base}/api/roots/root/sessions/sess-api-1/opencode?directory=${encodeURIComponent(fx.projectDir)}`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-disposition') || '', /sess-api-1\.opencode\.json/);
    const downloaded = await res.json();
    assert.equal(downloaded.info.id, openCodeSessionId('root', 'sess-api-1'));
    assert.equal(downloaded.info.location.directory, fx.projectDir);
    assert.deepEqual(
      downloaded.messages.map((m) => m.type),
      ['user', 'assistant', 'idle'],
    );

    const body = JSON.stringify({ root: 'root', sessionIds: ['sess-api-1'], directory: fx.projectDir });
    res = await fetch(`${base}/api/opencode/import?stream=1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /ndjson/);
    let events = await readNdjson(res);
    assert.equal(events[0].type, 'start');
    assert.equal(events[0].total, 1);
    const itemEvent = events.find((e) => e.type === 'item');
    assert.equal(itemEvent.status, 'imported');
    assert.equal(itemEvent.openCodeSessionId, openCodeSessionId('root', 'sess-api-1'));
    const done = events.at(-1);
    assert.equal(done.type, 'done');
    assert.equal(done.imported, 1);
    assert.equal(done.failed, 0);
    assert.equal(done.results.length, 1);
    const logged = fs.readFileSync(fx.log, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    assert.equal(logged.length, 1);
    assert.equal(logged[0].id, openCodeSessionId('root', 'sess-api-1'));
    assert.equal(logged[0].directory, fx.projectDir);
    assert.equal(logged[0].title, 'Первая');

    res = await fetch(`${base}/api/opencode/import?stream=1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    events = await readNdjson(res);
    assert.equal(events.find((e) => e.type === 'item').status, 'exists');
    assert.equal(events.at(-1).exists, 1);
    assert.equal(events.at(-1).imported, 0);

    res = await fetch(`${base}/api/opencode/import?stream=1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ root: 'root', directory: fx.projectDir }),
    });
    assert.equal(res.status, 200);
    events = await readNdjson(res);
    const items = events.filter((e) => e.type === 'item');
    assert.equal(items.length, 2);
    assert.deepEqual(items.map((i) => i.status).sort(), ['exists', 'imported']);
    assert.equal(events.at(-1).imported, 1);
    assert.equal(events.at(-1).exists, 1);
    assert.equal(events.at(-1).failed, 0);

    res = await fetch(`${base}/api/opencode/import?stream=1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ root: 'root', sessionIds: ['nope'], directory: fx.projectDir }),
    });
    assert.equal(res.status, 404);
    assert.match((await res.json()).error, /не найдена/);

    res = await fetch(`${base}/api/opencode/import?stream=1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ root: 'root', sessionIds: ['sess-api-1'], directory: path.join(fx.dir, 'missing') }),
    });
    assert.equal(res.status, 400);
    assert.match((await res.json()).error, /не найден/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    for (const key of Object.keys(saved)) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
    fs.rmSync(fx.dir, { recursive: true, force: true });
  }
});
