import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { Store, resolveRootPaths } from '../src/store.js';

function writeJsonl(file, records) {
  fs.writeFileSync(file, records.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8');
}

function makeFixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'session-viewer-test-'));
  const root = path.join(dir, 'backup-test');
  fs.mkdirSync(path.join(root, 'memory'), { recursive: true });
  fs.writeFileSync(path.join(root, 'memory', 'MEMORY.md'), '# Memory\n\n- [Правило](rule.md)\n', 'utf8');
  fs.writeFileSync(path.join(root, 'memory', 'rule.md'), 'Отвечай кратко.\n', 'utf8');

  const sessionA = 'aaaaaaaa-1111-4111-8111-111111111111';
  const sessionB = 'bbbbbbbb-2222-4222-8222-222222222222';
  const sessionC = 'cccccccc-3333-4333-8333-333333333333';

  fs.mkdirSync(path.join(root, sessionA, 'tool-results'), { recursive: true });
  fs.writeFileSync(path.join(root, sessionA, 'tool-results', 'toolu_1.txt'), 'full persisted output\n', 'utf8');

  const pngBase64 = Buffer.from('fake-png-bytes').toString('base64');
  writeJsonl(path.join(root, `${sessionA}.jsonl`), [
    { type: 'queue-operation', operation: 'enqueue', timestamp: '2026-10-01T10:00:00.000Z', sessionId: sessionA },
    { type: 'ai-title', aiTitle: 'AI заголовок', sessionId: sessionA },
    { type: 'custom-title', customTitle: 'Пользовательский заголовок', sessionId: sessionA },
    {
      type: 'user',
      uuid: 'u-meta',
      isMeta: true,
      timestamp: '2026-10-01T10:00:01.000Z',
      message: { role: 'user', content: 'служебное' },
      cwd: '/repo',
      gitBranch: 'main',
    },
    {
      type: 'user',
      uuid: 'u-1',
      timestamp: '2026-10-01T10:00:02.000Z',
      message: { role: 'user', content: '<pasted_content id="x">\nНайди иголку в стоге\n</pasted_content>' },
      cwd: '/repo',
      gitBranch: 'feature/test',
    },
    { type: 'attachment', uuid: 'att-1', attachment: { type: 'total_tokens_reminder' }, timestamp: '2026-10-01T10:00:03.000Z' },
    {
      type: 'assistant',
      uuid: 'a-think',
      timestamp: '2026-10-01T10:00:04.000Z',
      message: { role: 'assistant', model: 'claude-test', content: [{ type: 'thinking', thinking: 'Нужно поискать файл' }] },
    },
    {
      type: 'assistant',
      uuid: 'a-text',
      timestamp: '2026-10-01T10:00:05.000Z',
      message: { role: 'assistant', model: 'claude-test', content: [{ type: 'text', text: 'Сейчас **посмотрю** файл.' }] },
    },
    {
      type: 'assistant',
      uuid: 'a-tool-1',
      timestamp: '2026-10-01T10:00:06.000Z',
      message: {
        role: 'assistant',
        content: [{ type: 'tool_use', id: 'toolu_1', name: 'Bash', input: { command: 'cat big.txt', description: 'Чтение файла' } }],
      },
    },
    {
      type: 'user',
      uuid: 'u-result-1',
      timestamp: '2026-10-01T10:00:07.000Z',
      message: {
        role: 'user',
        content: [
          {
            type: 'tool_result',
            tool_use_id: 'toolu_1',
            content:
              '<persisted-output>\nOutput too large (12KB). Full output saved to: /orig/machine/project/tool-results/toolu_1.txt\n\nPreview (first 2KB):\nфрагмент вывода',
          },
        ],
      },
      toolUseResult: { stdout: 'фрагмент вывода' },
    },
    {
      type: 'assistant',
      uuid: 'a-tool-2',
      timestamp: '2026-10-01T10:00:08.000Z',
      message: {
        role: 'assistant',
        content: [
          {
            type: 'tool_use',
            id: 'toolu_2',
            name: 'Edit',
            input: { file_path: '/repo/app.ts', old_string: 'oldValue', new_string: 'newValue' },
          },
        ],
      },
    },
    {
      type: 'user',
      uuid: 'u-result-2',
      timestamp: '2026-10-01T10:00:09.000Z',
      message: {
        role: 'user',
        content: [
          { type: 'tool_result', tool_use_id: 'toolu_2', content: 'ok' },
          { type: 'tool_result', tool_use_id: 'toolu_missing', content: [{ type: 'text', text: 'orphan' }] },
        ],
      },
    },
    {
      type: 'assistant',
      uuid: 'a-tool-3',
      timestamp: '2026-10-01T10:00:10.000Z',
      message: {
        role: 'assistant',
        content: [{ type: 'tool_use', id: 'toolu_3', name: 'Read', input: { file_path: '/repo/image.png' } }],
      },
    },
    {
      type: 'user',
      uuid: 'u-result-3',
      timestamp: '2026-10-01T10:00:11.000Z',
      message: {
        role: 'user',
        content: [
          {
            type: 'tool_result',
            tool_use_id: 'toolu_3',
            content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: pngBase64 } }],
          },
        ],
      },
    },
    {
      type: 'system',
      uuid: 'sys-compact',
      subtype: 'compact_boundary',
      timestamp: '2026-10-01T10:00:12.000Z',
      content: 'Conversation compacted',
      compactMetadata: { preTokens: 1000, postTokens: 200, trigger: 'auto' },
    },
    {
      type: 'system',
      uuid: 'sys-cmd',
      subtype: 'local_command',
      timestamp: '2026-10-01T10:00:13.000Z',
      content: '<local-command-stdout>Готово</local-command-stdout>',
      commandRun: { command: 'status', args: '' },
    },
    { type: 'system', uuid: 'sys-noise', subtype: 'turn_duration', durationMs: 100, timestamp: '2026-10-01T10:00:14.000Z' },
    { type: 'cost-state', sessionId: sessionA, totalCostUSD: 0.123 },
  ]);

  writeJsonl(path.join(root, `${sessionB}.jsonl`), [
    {
      type: 'user',
      uuid: 'b-u-1',
      timestamp: '2026-10-02T09:00:00.000Z',
      message: { role: 'user', content: [{ type: 'text', text: 'Второй вопрос про иголку' }] },
    },
    { type: 'ai-title', aiTitle: 'Вторая сессия', sessionId: sessionB },
  ]);

  writeJsonl(path.join(root, `${sessionC}.jsonl`), [
    {
      type: 'user',
      uuid: 'c-u-1',
      timestamp: '2026-09-20T09:00:00.000Z',
      message: { role: 'user', content: 'Без заголовка' },
    },
  ]);

  return { dir, root, sessionA, sessionB, sessionC, pngBase64 };
}

test('resolveRootPaths resolves explicit directories and skips missing', () => {
  const fixture = makeFixture();
  const paths = resolveRootPaths([fixture.root, path.join(fixture.dir, 'missing')], {});
  assert.deepEqual(paths, [path.resolve(fixture.root)]);
  fs.rmSync(fixture.dir, { recursive: true, force: true });
});

test('scan builds root summary, memory and session metadata', () => {
  const fixture = makeFixture();
  const store = new Store([fixture.root]);
  store.scanAll();
  const state = store.getState();
  assert.equal(state.roots.length, 1);
  assert.equal(state.roots[0].id, 'backup-test');
  assert.equal(state.roots[0].sessionCount, 3);
  assert.equal(state.roots[0].memoryCount, 2);
  assert.equal(state.defaultRoot, 'backup-test');

  const data = store.getSessions('backup-test');
  assert.deepEqual(
    data.sessions.map((s) => s.id),
    [fixture.sessionB, fixture.sessionA, fixture.sessionC],
  );
  assert.deepEqual(data.memory.map((m) => m.name), ['MEMORY.md', 'rule.md']);

  const a = data.sessions.find((s) => s.id === fixture.sessionA);
  assert.equal(a.title, 'Пользовательский заголовок');
  assert.equal(a.aiTitle, 'AI заголовок');
  assert.equal(a.firstPrompt, 'Найди иголку в стоге');
  assert.equal(a.userTurns, 1);
  assert.equal(a.assistantMessages, 5);
  assert.equal(a.toolCalls, 3);
  assert.deepEqual(a.toolCounts, { Bash: 1, Edit: 1, Read: 1 });
  assert.equal(a.costUSD, 0.123);
  assert.equal(a.gitBranch, 'feature/test');
  assert.deepEqual(a.models, ['claude-test']);
  assert.equal(a.startedAt, '2026-10-01T10:00:01.000Z');
  assert.equal(a.endedAt, '2026-10-01T10:00:14.000Z');

  const c = data.sessions.find((s) => s.id === fixture.sessionC);
  assert.equal(c.title, 'Без заголовка');
  fs.rmSync(fixture.dir, { recursive: true, force: true });
});

test('getSession pairs tool calls with results and extracts media', () => {
  const fixture = makeFixture();
  const store = new Store([fixture.root]);
  store.scanAll();
  const { meta, items } = store.getSession('backup-test', fixture.sessionA);
  assert.equal(meta.title, 'Пользовательский заголовок');

  const kinds = items.map((i) => i.kind);
  assert.deepEqual(kinds, [
    'user',
    'thinking',
    'assistant',
    'tool',
    'tool',
    'orphan_result',
    'tool',
    'compact',
    'system',
  ]);

  const user = items[0];
  assert.equal(user.uuid, 'u-1');
  assert.match(user.text, /Найди иголку/);

  const bash = items.find((i) => i.kind === 'tool' && i.id === 'toolu_1');
  assert.equal(bash.name, 'Bash');
  assert.equal(bash.result.uuid, 'u-result-1');
  assert.equal(bash.result.isError, false);
  assert.equal(bash.result.persisted.file, 'toolu_1.txt');
  assert.equal(bash.result.persisted.sizeLabel, '12KB');
  assert.equal(bash.result.persisted.available, true);
  assert.match(bash.result.text, /фрагмент вывода/);

  const edit = items.find((i) => i.kind === 'tool' && i.id === 'toolu_2');
  assert.equal(edit.input.old_string, 'oldValue');
  assert.equal(edit.result.text, 'ok');

  const read = items.find((i) => i.kind === 'tool' && i.id === 'toolu_3');
  assert.equal(read.result.media.length, 1);
  assert.equal(read.result.media[0].type, 'image');
  const media = store.getMedia('backup-test', fixture.sessionA, read.result.media[0].id);
  assert.equal(media.mediaType, 'image/png');
  assert.equal(media.base64, fixture.pngBase64);

  const compact = items.find((i) => i.kind === 'compact');
  assert.equal(compact.preTokens, 1000);
  assert.equal(compact.postTokens, 200);
  assert.equal(compact.trigger, 'auto');

  const sys = items.find((i) => i.kind === 'system');
  assert.equal(sys.command, 'status');
  assert.equal(sys.subtype, 'local_command');
  assert.equal(items.some((i) => i.uuid === 'sys-noise'), false);

  assert.equal(store.getMedia('backup-test', fixture.sessionA, '../x'), null);
  assert.throws(() => store.getSession('backup-test', '../secret'), (e) => e.status === 404);
  fs.rmSync(fixture.dir, { recursive: true, force: true });
});

test('search finds text in messages, tools and results with context', () => {
  const fixture = makeFixture();
  const store = new Store([fixture.root]);
  store.scanAll();

  const all = store.search({ query: 'иголку', scope: 'all' });
  assert.equal(all.totalMatches, 2);
  assert.equal(all.sessionsMatched, 2);
  assert.equal(all.hits.length, 2);
  assert.ok(all.hits.every((h) => h.kind === 'user' && h.match === 'иголку'));

  const scoped = store.search({ query: 'иголку', scope: 'backup-test' });
  assert.equal(scoped.hits.length, 2);
  assert.ok(scoped.hits[0].sessionId === fixture.sessionB);

  const result = store.search({ query: 'фрагмент вывода', scope: 'all' });
  assert.equal(result.hits.length, 1);
  assert.equal(result.hits[0].kind, 'result');
  assert.equal(result.hits[0].toolUseId, 'toolu_1');
  assert.equal(result.hits[0].toolName, 'Bash');
  assert.equal(result.hits[0].uuid, 'u-result-1');

  const tool = store.search({ query: 'oldValue', scope: 'all' });
  assert.equal(tool.hits.length, 1);
  assert.equal(tool.hits[0].kind, 'tool');
  assert.equal(tool.hits[0].toolUseId, 'toolu_2');
  assert.equal(tool.hits[0].toolName, 'Edit');

  const short = store.search({ query: 'и' });
  assert.equal(short.tooShort, true);
  assert.equal(short.hits.length, 0);

  assert.throws(() => store.search({ query: 'иголку', scope: 'nope' }), (e) => e.status === 404);
  fs.rmSync(fixture.dir, { recursive: true, force: true });
});

test('raw and persisted tool files are resolved safely', () => {
  const fixture = makeFixture();
  const store = new Store([fixture.root]);
  store.scanAll();
  const raw = store.getRawFile('backup-test', fixture.sessionA);
  assert.equal(raw.file, path.join(fixture.root, `${fixture.sessionA}.jsonl`));

  const toolFile = store.getToolFile('backup-test', fixture.sessionA, 'toolu_1.txt');
  assert.equal(toolFile.file, path.join(fixture.root, fixture.sessionA, 'tool-results', 'toolu_1.txt'));
  assert.throws(() => store.getToolFile('backup-test', fixture.sessionA, '../memory/MEMORY.md'), (e) => e.status === 400);
  assert.throws(() => store.getToolFile('backup-test', fixture.sessionA, 'missing.txt'), (e) => e.status === 404);
  assert.throws(() => store.getSessions('nope'), (e) => e.status === 404);
  fs.rmSync(fixture.dir, { recursive: true, force: true });
});
