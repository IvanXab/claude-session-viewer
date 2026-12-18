import { afterEach, expect, test, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';

import AppIcon from '../src/client/src/components/ui/AppIcon.vue';
import CodeBlock from '../src/client/src/components/ui/CodeBlock.vue';
import DiffBlock from '../src/client/src/components/ui/DiffBlock.vue';
import MarkdownBlock from '../src/client/src/components/ui/MarkdownBlock.vue';
import ToolBody from '../src/client/src/components/session/ToolBody.vue';
import type { ToolItem } from '../src/client/src/types';

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

afterEach(() => {
  if (originalClipboard) {
    Object.defineProperty(navigator, 'clipboard', originalClipboard);
  } else {
    Reflect.deleteProperty(navigator, 'clipboard');
  }
  vi.restoreAllMocks();
});

test('AppIcon renders inline SVG markup', () => {
  const wrapper = mount(AppIcon, { props: { name: 'folder' } });
  const svg = wrapper.find('svg');
  expect(svg.exists()).toBe(true);
  expect(svg.attributes('width')).toBe('15');
  expect(wrapper.html()).toContain('<path');
});

test('AppIcon accepts a custom size', () => {
  const wrapper = mount(AppIcon, { props: { name: 'x', size: 22 } });
  expect(wrapper.find('svg').attributes('width')).toBe('22');
  expect(wrapper.find('svg').attributes('height')).toBe('22');
});

test('CodeBlock renders content and copies text', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  });
  const wrapper = mount(CodeBlock, {
    props: { label: 'ts', text: 'const a = 1;' },
  });
  expect(wrapper.find('.code-lang').text()).toBe('ts');
  expect(wrapper.find('pre code').text()).toBe('const a = 1;');
  await wrapper.find('.copy-btn').trigger('click');
  await flushPromises();
  expect(writeText).toHaveBeenCalledWith('const a = 1;');
  expect(wrapper.find('.copy-btn').text()).toContain('Скопировано');
  wrapper.unmount();
});

test('DiffBlock copies explicit diff text including signs', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  });
  const wrapper = mount(DiffBlock, {
    props: { label: 'Было', text: 'old\nline', sign: '−', cls: 'del' },
  });
  expect(wrapper.findAll('.diff-line')).toHaveLength(2);
  expect(wrapper.find('.diff-line').classes()).toContain('del');
  await wrapper.find('.copy-btn').trigger('click');
  await flushPromises();
  expect(writeText).toHaveBeenCalledWith('−old\n−line');
  wrapper.unmount();
});

test('MarkdownBlock renders markdown HTML safely', () => {
  const wrapper = mount(MarkdownBlock, {
    props: { source: '**жирный** <img src=x onerror=alert(1)>' },
  });
  expect(wrapper.classes()).toContain('md');
  expect(wrapper.html()).toContain('<strong>жирный</strong>');
  expect(wrapper.html()).not.toContain('<img');
  expect(wrapper.html()).toContain('&lt;img');
});

function webFetchTool(url: string): ToolItem {
  return {
    kind: 'tool',
    uuid: 'u1',
    ts: null,
    id: 'tool-wf',
    name: 'WebFetch',
    input: { url },
    result: null,
  };
}

test('ToolBody only renders WebFetch URLs with http(s) scheme as links', () => {
  const safe = mount(ToolBody, {
    props: { item: webFetchTool('https://example.com'), rootId: 'root', sessionId: 'sess' },
  });
  expect(safe.find('a.ext-link').attributes('href')).toBe('https://example.com');

  const unsafe = mount(ToolBody, {
    props: { item: webFetchTool('javascript:alert(1)'), rootId: 'root', sessionId: 'sess' },
  });
  expect(unsafe.find('a.ext-link').exists()).toBe(false);
  expect(unsafe.find('span.ext-link').text()).toBe('javascript:alert(1)');
});
