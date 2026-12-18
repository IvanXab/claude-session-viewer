import { test, expect } from 'vitest';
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
  expect(parseOpenCodeModel('opencode-go/deepseek-v4.1-flash#max')).toEqual({
    id: 'deepseek-v4.1-flash',
    providerID: 'opencode-go',
    variant: 'max',
  });
  expect(parseOpenCodeModel('opencode/claude-haiku-5-5')).toEqual({
    id: 'claude-haiku-5-5',
    providerID: 'opencode',
  });
  expect(parseOpenCodeModel('')).toEqual(parseOpenCodeModel(DEFAULT_OPENCODE_MODEL_SPEC));
  expect(parseOpenCodeModel('garbage')).toEqual(parseOpenCodeModel(DEFAULT_OPENCODE_MODEL_SPEC));
  expect(formatOpenCodeModel({ id: 'm', providerID: 'p', variant: 'high' })).toBe('p/m#high');
});

test('openCodeSessionId is deterministic and has OpenCode id shape', () => {
  const a = openCodeSessionId('root-a', 'session-1');
  const b = openCodeSessionId('root-a', 'session-1');
  const c = openCodeSessionId('root-b', 'session-1');
  const d = openCodeSessionId('root-a', 'session-2');
  expect(a).toBe(b);
  expect(a).not.toBe(c);
  expect(a).not.toBe(d);
  expect(a).toMatch(/^ses_[0-9A-Za-z]{26}$/);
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
  expect(out.info.id).toBe(openCodeSessionId('root', 'sess-1'));
  expect(out.info.title).toBe('Тестовая сессия');
  expect(out.info.location.directory).toBe('/repo');
  expect(out.info.cost).toBe(0.25);
  expect(out.info.model).toEqual({ id: 'deepseek-v4.1-flash', providerID: 'opencode-go', variant: 'max' });
  expect(out.info.time.created).toBe(Date.parse('2026-10-01T10:00:00.000Z'));
  expect(out.info.outcome).toBe('succeeded');

  expect(out.messages.map((m) => m.type)).toEqual([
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
    ]);

  for (const m of out.messages) expect(m.id).toMatch(/^msg_[0-9A-Za-z]{26}$/);
  const firstUser = out.messages[0];
  expect(firstUser.text).toBe('Привет, посмотри файл');
  expect(firstUser.files).toEqual([]);

  const a1 = out.messages[1];
  expect(a1.type).toBe('assistant');
  expect(a1.finish).toBe('tool-calls');
  expect(a1.agent).toBe('build');
  expect(a1.content.map((b) => b.type)).toEqual(['reasoning', 'tool']);
  expect(a1.content[0].text).toBe('Сначала посмотрю.');
  const shell = a1.content[1];
  expect(shell.name).toBe('shell');
  expect(shell.id).toMatch(/^call_[0-9a-f]{24}$/);
  expect(shell.state.input).toEqual({ command: 'ls -la' });
  expect(shell.state.status).toBe('completed');
  expect(shell.state.content[0].type).toBe('text');
  expect(shell.state.content[0].text).toBe('file.txt');
  expect(shell.state.content[1].type).toBe('file');
  expect(shell.state.content[1].mime).toBe('image/png');
  expect(shell.state.content[1].uri).toBe('data:image/png;base64,ZmFrZQ==');

  const a2 = out.messages[2];
  const edit = a2.content[0];
  expect(edit.name).toBe('edit');
  expect(edit.state.input).toEqual({ path: '/repo/a.ts', oldString: 'a', newString: 'b', replaceAll: true });

  const a3 = out.messages[3];
  const read = a3.content[0];
  expect(read.name).toBe('read');
  expect(read.state.input).toEqual({ path: '/repo/pic.png', offset: 1, limit: 5 });
  expect(read.state.content[0].text).toBe('Image read successfully');
  expect(read.state.content[1].type).toBe('file');

  const a4 = out.messages[4];
  const failed = a4.content[0];
  expect(failed.name).toBe('webfetch');
  expect(failed.state.input).toEqual({ url: 'https://example.com', format: 'markdown' });
  expect(failed.state.status).toBe('error');
  expect(failed.state.error.message).toBe('HTTP 404');

  const a5 = out.messages[5];
  expect(a5.finish).toBe('stop');
  expect(a5.content).toEqual([{ type: 'text', text: 'Готово. **Всё** работает.', native: { itemId: a5.content[0].native.itemId } }]);

  const cmdUser = out.messages[6];
  expect(cmdUser.type).toBe('user');
  expect(cmdUser.text).toBe('/init foo');

  const localCmd = out.messages[7];
  expect(localCmd.type).toBe('synthetic');
  expect(localCmd.description).toBe('Локальная команда /status');
  expect(localCmd.text).toBe('ok');

  const compact = out.messages[8];
  expect(compact.description).toBe('Сжатие контекста');
  expect(compact.text).toMatch(/1\s?000 → 200 токенов/);
  expect(compact.text).toMatch(/автоматически/);
  const mediaUser = out.messages[9];
  expect(mediaUser.text).toMatch(/Просто текст/);
  expect(mediaUser.text).toMatch(/\[Вложение: файл, application\/pdf, 3 Б — doc\.pdf\]/);
  const finalAssistant = out.messages[10];
  expect(finalAssistant.finish).toBe('stop');
  expect(finalAssistant.time.created).toBe(Date.parse('2026-10-01T10:00:16.000Z'));

  const idle = out.messages[out.messages.length - 1];
  expect(idle.type).toBe('idle');
  expect(idle.outcome).toBe('succeeded');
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
  expect(suggestion.directory).toBe(crm);
  expect(suggestion.project).toEqual({ id: 'p-crm', directory: crm });

  const other = suggestOpenCodeDirectory({
    cwds: [web, unknown],
    projects: [projects[0]],
    fallback: dir,
  });
  expect(other.directory).toBe(dir);
  expect(other.project).toEqual({ id: 'p-home', directory: dir });
  fs.rmSync(dir, { recursive: true, force: true });
});
