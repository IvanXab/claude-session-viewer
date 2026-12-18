import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { Store } from '../src/store.js';
import { createServer } from '../server.js';

function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'session-viewer-server-'));
  const root = path.join(dir, 'root');
  fs.mkdirSync(path.join(root, 'memory'), { recursive: true });
  fs.mkdirSync(path.join(root, 'sess-1', 'tool-results'), { recursive: true });
  fs.writeFileSync(path.join(root, 'memory', 'MEMORY.md'), '# Память\n');
  fs.writeFileSync(path.join(root, 'sess-1', 'tool-results', 'out.txt'), 'persisted text');
  const png = Buffer.from('fake-png').toString('base64');
  const records = [
    { type: 'ai-title', aiTitle: 'Тестовая сессия' },
    { type: 'user', uuid: 'u1', timestamp: '2026-10-01T10:00:00.000Z', message: { role: 'user', content: 'Найди слона' } },
    {
      type: 'assistant',
      uuid: 'a1',
      timestamp: '2026-10-01T10:00:01.000Z',
      message: { role: 'assistant', model: 'claude-test', content: [{ type: 'tool_use', id: 'toolu_1', name: 'Read', input: { file_path: '/x.png' } }] },
    },
    {
      type: 'user',
      uuid: 'r1',
      timestamp: '2026-10-01T10:00:02.000Z',
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_1', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: png } }] }] },
    },
    { type: 'cost-state', totalCostUSD: 0.5 },
  ];
  fs.writeFileSync(path.join(root, 'sess-1.jsonl'), records.map((r) => JSON.stringify(r)).join('\n') + '\n');
  return { dir, root, png };
}

test('http api serves state, sessions, media, raw, toolfile, search and static', async () => {
  const fx = fixture();
  const store = new Store([fx.root]);
  store.scanAll();
  const server = createServer(store);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    let res = await fetch(`${base}/api/state`);
    assert.equal(res.status, 200);
    const state = await res.json();
    assert.equal(state.roots[0].id, 'root');
    assert.equal(state.roots[0].sessionCount, 1);

    res = await fetch(`${base}/api/roots/root/sessions`);
    const sessions = await res.json();
    assert.equal(sessions.sessions[0].title, 'Тестовая сессия');
    assert.equal(sessions.memory[0].name, 'MEMORY.md');

    res = await fetch(`${base}/api/roots/root/sessions/sess-1`);
    const session = await res.json();
    assert.equal(session.meta.title, 'Тестовая сессия');
    assert.equal(session.items.find((i) => i.kind === 'tool').result.media[0].type, 'image');
    assert.equal(JSON.stringify(session).includes(fx.png), false, 'session payload must not embed base64');

    res = await fetch(`${base}/api/roots/root/sessions/sess-1/media/m1`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'image/png');
    assert.equal(Buffer.from(await res.arrayBuffer()).toString(), 'fake-png');

    res = await fetch(`${base}/api/roots/root/sessions/sess-1/raw`);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /"aiTitle":"Тестовая сессия"/);

    res = await fetch(`${base}/api/roots/root/sessions/sess-1/toolfile/out.txt`);
    assert.equal(res.status, 200);
    assert.equal(await res.text(), 'persisted text');

    res = await fetch(`${base}/api/roots/root/sessions/sess-1/toolfile/..%2F..%2Fsess-1.jsonl`);
    assert.equal(res.status, 400);

    res = await fetch(`${base}/api/search?q=${encodeURIComponent('слона')}&scope=all`);
    const search = await res.json();
    assert.equal(search.totalMatches, 1);
    assert.equal(search.hits[0].uuid, 'u1');

    res = await fetch(`${base}/api/roots/missing/sessions`);
    assert.equal(res.status, 404);
    assert.match((await res.json()).error, /не найдено/);

    res = await fetch(`${base}/`);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /Просмотр сессий/);

    res = await fetch(`${base}/../server.js`);
    assert.equal(res.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(fx.dir, { recursive: true, force: true });
  }
});
