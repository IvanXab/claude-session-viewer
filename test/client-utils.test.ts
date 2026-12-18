import { test, expect } from 'vitest';

import { parseRoute } from '../src/client/src/router';
import {
  cleanUserText,
  fmtBytes,
  fmtCost,
  isHttpUrl,
  plural,
  previewText,
  shortPath,
} from '../src/client/src/utils/format';
import { toolIconName, toolSummary } from '../src/client/src/utils/tool';
import type { ToolItem } from '../src/client/src/types';

test('parseRoute parses search, root, session and memory hashes', () => {
  expect(parseRoute('#/search?q=%D1%81%D0%BB%D0%BE%D0%BD&scope=all')).toEqual({
    name: 'search',
    q: 'слон',
    scope: 'all',
  });
  expect(parseRoute('#/root/backup/session/sess-1?at=u1&tool=toolu_1')).toEqual({
    name: 'session',
    rootId: 'backup',
    sessionId: 'sess-1',
    at: 'u1',
    tool: 'toolu_1',
  });
  expect(parseRoute('#/root/backup/memory/MEMORY.md')).toEqual({
    name: 'memory',
    rootId: 'backup',
    file: 'MEMORY.md',
  });
  expect(parseRoute('#/root/backup')).toEqual({ name: 'home', rootId: 'backup' });
  expect(parseRoute('')).toEqual({ name: 'home', rootId: null });
});

test('formatting helpers match Russian UI rules', () => {
  expect(plural(1, 'сессия', 'сессии', 'сессий')).toBe('сессия');
  expect(plural(2, 'сессия', 'сессии', 'сессий')).toBe('сессии');
  expect(plural(5, 'сессия', 'сессии', 'сессий')).toBe('сессий');
  expect(plural(11, 'сессия', 'сессии', 'сессий')).toBe('сессий');
  expect(fmtCost(0)).toBe('$0');
  expect(fmtCost(0.25)).toBe('$0.250');
  expect(fmtCost(12.5)).toBe('$12.50');
  expect(fmtCost(null)).toBe('');
  expect(fmtBytes(1024)).toBe('1,0 КБ');
  expect(shortPath('/a/b/c/d', 2)).toBe('…/c/d');
  expect(cleanUserText('<pasted_content id="x">\nПривет\n</pasted_content>')).toBe('Привет');
  expect(previewText('# Заголовок\n\n**текст**')).toBe('Заголовок текст');
  expect(isHttpUrl('https://example.com')).toBe(true);
  expect(isHttpUrl('http://example.com')).toBe(true);
  expect(isHttpUrl('javascript:alert(1)')).toBe(false);
});

function tool(overrides: Partial<ToolItem>): ToolItem {
  return {
    kind: 'tool',
    uuid: 'u1',
    ts: null,
    id: 'tool-1',
    name: 'Bash',
    input: {},
    result: null,
    ...overrides,
  };
}

test('toolSummary and toolIconName cover built-in tools', () => {
  expect(toolSummary(tool({ name: 'Bash', input: { description: 'Список файлов' } }))).toBe(
    'Список файлов',
  );
  expect(toolSummary(tool({ name: 'Bash', input: { command: 'ls -la\npwd' } }))).toBe('ls -la');
  expect(
    toolSummary(tool({ name: 'Read', input: { file_path: '/repo/a.ts', offset: 10, limit: 5 } })),
  ).toBe('/repo/a.ts · строки 10–14');
  expect(toolSummary(tool({ name: 'Edit', input: { file_path: '/repo/a.ts', replace_all: true } }))).toBe(
    '/repo/a.ts · все вхождения',
  );
  expect(toolSummary(tool({ name: 'WebFetch', input: { url: 'https://example.com' } }))).toBe(
    'https://example.com',
  );
  expect(toolSummary(tool({ name: 'ExitPlanMode' }))).toBe('план реализации');
  expect(toolIconName('Bash')).toBe('terminal');
  expect(toolIconName('UnknownTool')).toBe('wrench');
});
