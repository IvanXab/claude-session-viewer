import test from 'node:test';
import assert from 'node:assert/strict';

import { escapeHtml, renderMarkdown, renderPlainText } from '../public/markdown.js';

test('escapeHtml escapes special characters', () => {
  assert.equal(escapeHtml('<script a="1">&\'</script>'), '&lt;script a=&quot;1&quot;&gt;&amp;&#39;&lt;/script&gt;');
});

test('renderMarkdown renders basic blocks and inline formatting', () => {
  const html = renderMarkdown(
    ['# Заголовок', '', 'Текст **жирный** и *курсив*, `код`, ~~нет~~.', '', '- один', '- два', '', '1. раз', '2. два', '', '> цитата', '', '---'].join('\n'),
  );
  assert.match(html, /<h1>Заголовок<\/h1>/);
  assert.match(html, /<strong>жирный<\/strong>/);
  assert.match(html, /<em>курсив<\/em>/);
  assert.match(html, /<code>код<\/code>/);
  assert.match(html, /<del>нет<\/del>/);
  assert.match(html, /<ul><li>один<\/li><li>два<\/li><\/ul>/);
  assert.match(html, /<ol><li>раз<\/li><li>два<\/li><\/ol>/);
  assert.match(html, /<blockquote><p>цитата<\/p><\/blockquote>/);
  assert.match(html, /<hr>/);
});

test('renderMarkdown escapes HTML and keeps code fences intact', () => {
  const html = renderMarkdown('Привет <img src=x onerror=alert(1)>\n\n```ts\nconst a = "<b>";\n// **не жирный**\n```');
  assert.equal(html.includes('<img'), false);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /<span class="code-lang">ts<\/span>/);
  assert.match(html, /const a = &quot;&lt;b&gt;&quot;;/);
  assert.match(html, /\/\/ \*\*не жирный\*\*/);
  assert.equal(html.includes('<strong>не жирный</strong>'), false);
});

test('renderMarkdown handles links safely and marks memory links', () => {
  const html = renderMarkdown('Ссылки: [сайт](https://example.com/?a=1&b=2), [правило](rule.md), [плохая](javascript:alert(1)).');
  assert.match(html, /<a href="https:\/\/example\.com\/\?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">сайт<\/a>/);
  assert.match(html, /<a href="#" data-memory-link="rule\.md">правило<\/a>/);
  assert.equal(html.includes('href="javascript:'), false);
});

test('renderMarkdown renders tables and task lists', () => {
  const html = renderMarkdown(
    ['| Имя | Число |', '|-----|------:|', '| `a` | **1** |', '', '- [x] готово', '- [ ] нет'].join('\n'),
  );
  assert.match(html, /<table><thead><tr><th>Имя<\/th><th style="text-align:right">Число<\/th><\/tr><\/thead>/);
  assert.match(html, /<td><code>a<\/code><\/td><td style="text-align:right"><strong>1<\/strong><\/td>/);
  assert.match(html, /<li>☑ готово<\/li>/);
  assert.match(html, /<li>☐ нет<\/li>/);
});

test('renderPlainText escapes and autolinks URLs', () => {
  const html = renderPlainText('Смотри https://example.com/docs. И <b>всё</b>');
  assert.match(html, /<a href="https:\/\/example\.com\/docs" target="_blank" rel="noopener noreferrer">https:\/\/example\.com\/docs<\/a>\./);
  assert.equal(html.includes('<b>'), false);
  assert.equal(html.includes('&lt;b&gt;'), true);
});
