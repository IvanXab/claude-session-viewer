import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { nextTick } from 'vue';

import App from '../src/client/src/App.vue';
import { resetArchives } from '../src/client/src/composables/useArchives';
import { resetExport } from '../src/client/src/composables/useExport';
import { resetLightbox } from '../src/client/src/composables/useLightbox';
import { resetRouter } from '../src/client/src/composables/useRouter';
import { resetSelection } from '../src/client/src/composables/useSelection';
import { resetSessionFilter } from '../src/client/src/composables/useSessionFilter';
import { resetSessions } from '../src/client/src/composables/useSessions';
import { resetSidebar } from '../src/client/src/composables/useSidebar';
import { resetToast } from '../src/client/src/composables/useToast';
import type { RootData, SessionData, SessionMeta } from '../src/client/src/types';

const meta: SessionMeta = {
  id: 'sess-1',
  title: 'Тестовая сессия',
  aiTitle: '',
  customTitle: '',
  agentName: '',
  summaryTitle: '',
  firstPrompt: 'Привет',
  lastPrompt: '',
  startedAt: '2026-10-01T10:00:00.000Z',
  endedAt: '2026-10-01T10:00:04.000Z',
  userTurns: 1,
  assistantMessages: 1,
  thinkingBlocks: 1,
  toolCalls: 1,
  toolCounts: { Bash: 1 },
  models: ['claude-test'],
  costUSD: 0.25,
  cwd: '/repo',
  gitBranch: 'main',
  version: '',
  size: 100,
  mtimeMs: Date.parse('2026-10-01T10:00:04.000Z'),
};

const sessionData: SessionData = {
  meta,
  items: [
    { kind: 'user', uuid: 'u1', ts: '2026-10-01T10:00:00.000Z', text: 'Привет' },
    { kind: 'assistant', uuid: 'a1', ts: '2026-10-01T10:00:01.000Z', text: '**Ответ**' },
    { kind: 'thinking', uuid: 't1', ts: '2026-10-01T10:00:02.000Z', text: 'Думаю' },
    {
      kind: 'tool',
      uuid: 'a2',
      ts: '2026-10-01T10:00:03.000Z',
      id: 'toolu_1',
      name: 'Bash',
      input: { command: 'ls -la', description: 'Список файлов' },
      result: {
        uuid: 'r1',
        ts: '2026-10-01T10:00:04.000Z',
        isError: false,
        text: 'file.txt',
        media: [],
      },
    },
  ],
};

const rootData: RootData = {
  root: { id: 'backup', name: 'backup', path: '/tmp/backup' },
  sessions: [meta],
  memory: [],
};

function jsonResponse(data: unknown): Response {
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

const originalScrollIntoView = Element.prototype.scrollIntoView;
let searchShouldFail = false;
let mounted: VueWrapper[] = [];

function mountApp(): VueWrapper {
  const wrapper = mount(App, { attachTo: document.body });
  mounted.push(wrapper);
  return wrapper;
}

beforeEach(() => {
  resetRouter();
  resetArchives();
  resetSessions();
  resetSelection();
  resetExport();
  resetLightbox();
  resetSidebar();
  resetSessionFilter();
  resetToast();
  searchShouldFail = false;
  window.location.hash = '#/root/backup/session/sess-1';
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/state') {
        return jsonResponse({
          roots: [
            { id: 'backup', name: 'backup', path: '/tmp/backup', sessionCount: 1, memoryCount: 0 },
          ],
          defaultRoot: 'backup',
        });
      }
      if (url === '/api/roots/backup/sessions') return jsonResponse(rootData);
      if (url === '/api/roots/backup/sessions/sess-1') return jsonResponse(sessionData);
      if (url.startsWith('/api/search?')) {
        if (searchShouldFail) {
          return new Response(JSON.stringify({ error: 'Сбой поиска' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return jsonResponse({
          query: 'слово',
          scope: 'all',
          hits: [
            {
              root: 'backup',
              sessionId: 'sess-1',
              sessionTitle: 'Тестовая сессия',
              sessionEndedAt: '2026-10-01T10:00:04.000Z',
              uuid: 'u1',
              toolUseId: null,
              kind: 'user',
              toolName: null,
              ts: '2026-10-01T10:00:00.000Z',
              before: '',
              match: 'слово',
              after: '!',
            },
          ],
          totalMatches: 1,
          sessionsMatched: 1,
          truncated: false,
          elapsedMs: 12,
        });
      }
      if (url.startsWith('/api/opencode/status?')) {
        return jsonResponse({
          available: true,
          version: 'opencode v2.5.0',
          bin: '/bin/opencode',
          projects: [{ id: 'p1', directory: '/tmp/project' }],
          defaultModel: 'opencode-go/deepseek-v4.1-flash#max',
          suggested: {
            directory: '/tmp/project',
            project: { id: 'p1', directory: '/tmp/project' },
          },
        });
      }
      throw new Error(`Unexpected fetch: ${url}`);
    }),
  );
});

afterEach(() => {
  for (const wrapper of mounted) wrapper.unmount();
  mounted = [];
  resetRouter();
  vi.unstubAllGlobals();
  if (originalScrollIntoView) {
    Element.prototype.scrollIntoView = originalScrollIntoView;
  } else {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  }
  window.location.hash = '';
  document.body.innerHTML = '';
});

test('App boots the session viewer and lazily opens tool cards', async () => {
  const wrapper = mountApp();
  await vi.waitFor(() => expect(wrapper.find('.session-head h1').exists()).toBe(true));

  expect(wrapper.find('.session-head h1').text()).toBe('Тестовая сессия');
  expect(wrapper.find('.md strong').text()).toBe('Ответ');
  expect(wrapper.find('.tool-card').exists()).toBe(true);
  expect(wrapper.find('.tool-body .codeblock').exists()).toBe(false);

  await wrapper.find('.tool-head').trigger('click');
  expect(wrapper.find('.tool-body').text()).toContain('ls -la');
  expect(wrapper.find('.tool-body').text()).toContain('file.txt');
});

test('App opens the OpenCode export dialog for the current session', async () => {
  const wrapper = mountApp();
  await vi.waitFor(() => expect(wrapper.find('.session-head h1').exists()).toBe(true));

  const exportButton = wrapper.findAll('button').find((b) => b.text().includes('В OpenCode'));
  expect(exportButton).toBeTruthy();
  await exportButton!.trigger('click');
  await vi.waitFor(() => expect(wrapper.find('#export-directory').exists()).toBe(true));

  expect(wrapper.find('#export-title').text()).toBe('Экспорт в OpenCode');
  const directoryInput = wrapper.find('#export-directory').element as HTMLInputElement;
  expect(directoryInput.value).toBe('/tmp/project');

  await wrapper.find('.modal-close').trigger('click');
  expect(wrapper.find('#export-modal').exists()).toBe(false);
});

test('App renders full-text search results', async () => {
  window.location.hash = '#/search?q=слово&scope=all';
  const wrapper = mountApp();
  await vi.waitFor(() => expect(wrapper.find('.sg-title').exists()).toBe(true));

  expect(wrapper.find('.search-page h1').text()).toBe('«слово»');
  expect(wrapper.find('.sg-title').text()).toBe('Тестовая сессия');
  expect(wrapper.find('.hit-text mark').text()).toBe('слово');
});

test('App shows error page and title when search fails', async () => {
  searchShouldFail = true;
  window.location.hash = '#/search?q=слово&scope=all';
  const wrapper = mountApp();
  await vi.waitFor(() => expect(wrapper.find('.empty-title').exists()).toBe(true));

  expect(wrapper.find('.empty-title').text()).toBe('Ошибка поиска');
  await vi.waitFor(() => expect(document.title).toBe('Ошибка — Просмотр сессий'));
});

test('App opens and flashes the tool target from a search link', async () => {
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0);
    return 1;
  });
  const scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  window.location.hash = '#/root/backup/session/sess-1?tool=toolu_1';

  const wrapper = mountApp();
  await vi.waitFor(() => expect(wrapper.find('.tool-card.open').exists()).toBe(true));
  await vi.waitFor(() => expect(wrapper.find('.tool-body').text()).toContain('ls -la'));
  await vi.waitFor(() => expect(wrapper.find('.item.tool').classes()).toContain('flash'));
  await flushPromises();
  await nextTick();

  expect(scrollIntoView).toHaveBeenCalled();
});
