import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  convertSessionToOpenCode,
  formatOpenCodeModel,
  openCodeSessionId,
  parseOpenCodeModel,
  DEFAULT_OPENCODE_MODEL_SPEC,
} from '../src/opencode-format.js';
import { suggestOpenCodeDirectory } from '../src/opencode-cli.js';

test('parseOpenCodeModel handles provider/model#variant specs', () => {
  assert.deepEqual(parseOpenCodeModel('opencode-go/deepseek-v4.1-flash#max'), {
    id: 'deepseek-v4.1-flash',
    providerID: 'opencode-go',
    variant: 'max',
  });
  assert.deepEqual(parseOpenCodeModel('opencode/claude-haiku-5-5'), {
    id: 'claude-haiku-5-5',
    providerID: 'opencode',
  });
  assert.deepEqual(parseOpenCodeModel(''), parseOpenCodeModel(DEFAULT_OPENCODE_MODEL_SPEC));
  assert.deepEqual(parseOpenCodeModel('garbage'), parseOpenCodeModel(DEFAULT_OPENCODE_MODEL_SPEC));
  assert.equal(formatOpenCodeModel({ id: 'm', providerID: 'p', variant: 'high' }), 'p/m#high');
});

test('openCodeSessionId is deterministic and has OpenCode id shape', () => {
  const a = openCodeSessionId('root-a', 'session-1');
  const b = openCodeSessionId('root-a', 'session-1');
  const c = openCodeSessionId('root-b', 'session-1');
  const d = openCodeSessionId('root-a', 'session-2');
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.notEqual(a, d);
  assert.match(a, /^ses_[0-9A-Za-z]{26}$/);
});

function sampleParsed() {
  const media = new Map([
    ['m1', { id: 'm1', kind: 'image', mediaType: 'image/png', base64: 'ZmFrZQ==', name: 'shot.png', size: 4 }],
    ['m2', { id: 'm2', kind: 'document', mediaType: 'application/pdf', base64: 'UERG', name: 'doc.pdf', size: 3 }],
  ]);
  const meta = {
    id: 'sess-1',
    title: 'Тестовая сессия',
    startedAt: '2026-10-01T10:00:00.000Z',
    endedAt: '2026-10-01T10:01:00.000Z',
    costUSD: 0.25,
    cwd: '/repo',
  };
  const items = [
    {
      kind: 'user',
      uuid: 'u1',
      ts: '2026-10-01T10:00:01.000Z',
      text: '<pasted_content id="x">\nПривет, посмотри файл\n</pasted_content>',
    },
    { kind: 'thinking', uuid: 't1', turnId: 'turn-1', ts: '2026-10-01T10:00:02.000Z', text: 'Сначала посмотрю.' },
    {
      kind: 'tool',
      uuid: 'a1',
      turnId: 'turn-1',
      ts: '2026-10-01T10:00:03.000Z',
      id: 'toolu_1',
      name: 'Bash',
      input: { command: 'ls -la', description: 'Список файлов' },
      result: {
        uuid: 'r1',
        ts: '2026-10-01T10:00:04.000Z',
        isError: false,
        text: 'file.txt',
        media: [{ id: 'm1', type: 'image', mediaType: 'image/png', name: 'shot.png', size: 4 }],
      },
    },
    {
      kind: 'tool',
      uuid: 'a2',
      turnId: 'turn-2',
      ts: '2026-10-01T10:00:05.000Z',
      id: 'toolu_2',
      name: 'Edit',
      input: { file_path: '/repo/a.ts', old_string: 'a', new_string: 'b', replace_all: true },
      result: { uuid: 'r2', ts: '2026-10-01T10:00:06.000Z', isError: false, text: 'updated', media: [] },
    },
    {
      kind: 'tool',
      uuid: 'a3',
      turnId: 'turn-3',
      ts: '2026-10-01T10:00:07.000Z',
      id: 'toolu_3',
      name: 'Read',
      input: { file_path: '/repo/pic.png', offset: 1, limit: 5 },
      result: { uuid: 'r3', ts: '2026-10-01T10:00:08.000Z', isError: false, text: '', media: [{ id: 'm1', type: 'image', mediaType: 'image/png', name: 'shot.png', size: 4 }] },
    },
    {
      kind: 'tool',
      uuid: 'a4',
      turnId: 'turn-4',
      ts: '2026-10-01T10:00:09.000Z',
      id: 'toolu_4',
      name: 'WebFetch',
      input: { url: 'https://example.com', prompt: 'get title' },
      result: { uuid: 'r4', ts: '2026-10-01T10:00:10.000Z', isError: true, text: 'HTTP 404', media: [] },
    },
    {
      kind: 'assistant',
      uuid: 'a5',
      turnId: 'turn-5',
      ts: '2026-10-01T10:00:11.000Z',
      text: 'Готово. **Всё** работает.',
    },
    {
      kind: 'user',
      uuid: 'u2',
      ts: '2026-10-01T10:00:12.000Z',
      text: '<command-name>/init</command-name>\n<command-message>init</command-message>\n<command-args>foo</command-args>',
      subtype: 'command',
    },
    { kind: 'system', uuid: 's1', ts: '2026-10-01T10:00:13.000Z', subtype: 'local_command', text: '<local-command-stdout>ok</local-command-stdout>', command: 'status', args: '' },
    { kind: 'compact', uuid: 'c1', ts: '2026-10-01T10:00:14.000Z', preTokens: 1000, postTokens: 200, trigger: 'auto' },
    { kind: 'user', uuid: 'u3', ts: '2026-10-01T10:00:15.000Z', text: 'Просто текст', media: [{ id: 'm2', type: 'document', mediaType: 'application/pdf', name: 'doc.pdf', size: 3 }] },
    { kind: 'assistant', uuid: 'a6', turnId: 'turn-6', ts: '2026-10-01T10:00:16.000Z', text: 'Ответ' },
  ];
  return { meta, items, media };
}

test('convertSessionToOpenCode maps Claude transcript into OpenCode messages', () => {
  const out = convertSessionToOpenCode(sampleParsed(), {
    rootId: 'root',
    directory: '/repo',
    model: 'opencode-go/deepseek-v4.1-flash#max',
  });
  assert.equal(out.info.id, openCodeSessionId('root', 'sess-1'));
  assert.equal(out.info.title, 'Тестовая сессия');
  assert.equal(out.info.location.directory, '/repo');
  assert.equal(out.info.cost, 0.25);
  assert.deepEqual(out.info.model, { id: 'deepseek-v4.1-flash', providerID: 'opencode-go', variant: 'max' });
  assert.equal(out.info.time.created, Date.parse('2026-10-01T10:00:00.000Z'));
  assert.equal(out.info.outcome, 'succeeded');

  assert.deepEqual(
    out.messages.map((m) => m.type),
    [
      'user',
      'assistant',
      'assistant',
      'assistant',
      'assistant',
      'assistant',
      'user',
      'synthetic',
      'synthetic',
      'user',
      'assistant',
      'idle',
    ],
  );

  for (const m of out.messages) assert.match(m.id, /^msg_[0-9A-Za-z]{26}$/);

  const firstUser = out.messages[0];
  assert.equal(firstUser.text, 'Привет, посмотри файл');
  assert.deepEqual(firstUser.files, []);

  const a1 = out.messages[1];
  assert.equal(a1.type, 'assistant');
  assert.equal(a1.finish, 'tool-calls');
  assert.equal(a1.agent, 'build');
  assert.deepEqual(a1.content.map((b) => b.type), ['reasoning', 'tool']);
  assert.equal(a1.content[0].text, 'Сначала посмотрю.');
  const shell = a1.content[1];
  assert.equal(shell.name, 'shell');
  assert.match(shell.id, /^call_[0-9a-f]{24}$/);
  assert.deepEqual(shell.state.input, { command: 'ls -la' });
  assert.equal(shell.state.status, 'completed');
  assert.equal(shell.state.content[0].type, 'text');
  assert.equal(shell.state.content[0].text, 'file.txt');
  assert.equal(shell.state.content[1].type, 'file');
  assert.equal(shell.state.content[1].mime, 'image/png');
  assert.equal(shell.state.content[1].uri, 'data:image/png;base64,ZmFrZQ==');

  const a2 = out.messages[2];
  const edit = a2.content[0];
  assert.equal(edit.name, 'edit');
  assert.deepEqual(edit.state.input, { path: '/repo/a.ts', oldString: 'a', newString: 'b', replaceAll: true });

  const a3 = out.messages[3];
  const read = a3.content[0];
  assert.equal(read.name, 'read');
  assert.deepEqual(read.state.input, { path: '/repo/pic.png', offset: 1, limit: 5 });
  assert.equal(read.state.content[0].text, 'Image read successfully');
  assert.equal(read.state.content[1].type, 'file');

  const a4 = out.messages[4];
  const failed = a4.content[0];
  assert.equal(failed.name, 'webfetch');
  assert.deepEqual(failed.state.input, { url: 'https://example.com', format: 'markdown' });
  assert.equal(failed.state.status, 'error');
  assert.equal(failed.state.error.message, 'HTTP 404');

  const a5 = out.messages[5];
  assert.equal(a5.finish, 'stop');
  assert.deepEqual(a5.content, [{ type: 'text', text: 'Готово. **Всё** работает.', native: { itemId: a5.content[0].native.itemId } }]);

  const cmdUser = out.messages[6];
  assert.equal(cmdUser.type, 'user');
  assert.equal(cmdUser.text, '/init foo');

  const localCmd = out.messages[7];
  assert.equal(localCmd.type, 'synthetic');
  assert.equal(localCmd.description, 'Локальная команда /status');
  assert.equal(localCmd.text, 'ok');

  const compact = out.messages[8];
  assert.equal(compact.description, 'Сжатие контекста');
  assert.match(compact.text, /1\s?000 → 200 токенов/);
  assert.match(compact.text, /автоматически/);

  const mediaUser = out.messages[9];
  assert.match(mediaUser.text, /Просто текст/);
  assert.match(mediaUser.text, /\[Вложение: файл, application\/pdf, 3 Б — doc\.pdf\]/);

  const finalAssistant = out.messages[10];
  assert.equal(finalAssistant.finish, 'stop');
  assert.equal(finalAssistant.time.created, Date.parse('2026-10-01T10:00:16.000Z'));

  const idle = out.messages[out.messages.length - 1];
  assert.equal(idle.type, 'idle');
  assert.equal(idle.outcome, 'succeeded');
});

test('suggestOpenCodeDirectory prefers an existing project matching session cwd', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'session-viewer-suggest-'));
  const crm = path.join(dir, 'repo', 'crm');
  const web = path.join(crm, 'apps', 'web');
  const tests = path.join(crm, 'tests');
  const unknown = path.join(dir, 'unknown-project');
  fs.mkdirSync(web, { recursive: true });
  fs.mkdirSync(tests, { recursive: true });
  fs.mkdirSync(unknown, { recursive: true });
  const projects = [
    { id: 'p-home', directory: dir },
    { id: 'p-crm', directory: crm },
  ];
  const suggestion = suggestOpenCodeDirectory({
    cwds: [web, crm, tests],
    projects,
    fallback: dir,
  });
  assert.equal(suggestion.directory, crm);
  assert.deepEqual(suggestion.project, { id: 'p-crm', directory: crm });

  const other = suggestOpenCodeDirectory({
    cwds: [web, unknown],
    projects: [projects[0]],
    fallback: dir,
  });
  assert.equal(other.directory, dir);
  assert.deepEqual(other.project, { id: 'p-home', directory: dir });
  fs.rmSync(dir, { recursive: true, force: true });
});
