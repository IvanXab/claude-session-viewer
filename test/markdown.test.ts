import { test, expect } from 'vitest'

import { escapeHtml, renderMarkdown, renderPlainText } from '../src/client/src/markdown'

test('escapeHtml escapes special characters', () => {
	expect(escapeHtml('<script a="1">&\'</script>')).toBe(
		'&lt;script a=&quot;1&quot;&gt;&amp;&#39;&lt;/script&gt;',
	)
})

test('renderMarkdown renders basic blocks and inline formatting', () => {
	const html = renderMarkdown(
		[
			'# Заголовок',
			'',
			'Текст **жирный** и *курсив*, `код`, ~~нет~~.',
			'',
			'- один',
			'- два',
			'',
			'1. раз',
			'2. два',
			'',
			'> цитата',
			'',
			'---',
		].join('\n'),
	)
	expect(html).toMatch(/<h1>Заголовок<\/h1>/)
	expect(html).toMatch(/<strong>жирный<\/strong>/)
	expect(html).toMatch(/<em>курсив<\/em>/)
	expect(html).toMatch(/<code>код<\/code>/)
	expect(html).toMatch(/<del>нет<\/del>/)
	expect(html).toMatch(/<ul><li>один<\/li><li>два<\/li><\/ul>/)
	expect(html).toMatch(/<ol><li>раз<\/li><li>два<\/li><\/ol>/)
	expect(html).toMatch(/<blockquote><p>цитата<\/p><\/blockquote>/)
	expect(html).toMatch(/<hr>/)
})

test('renderMarkdown escapes HTML and keeps code fences intact', () => {
	const html = renderMarkdown(
		'Привет <img src=x onerror=alert(1)>\n\n```ts\nconst a = "<b>";\n// **не жирный**\n```',
	)
	expect(html.includes('<img')).toBe(false)
	expect(html).toMatch(/&lt;img src=x onerror=alert\(1\)&gt;/)
	expect(html).toMatch(/<span class="code-lang">ts<\/span>/)
	expect(html).toMatch(/const a = &quot;&lt;b&gt;&quot;;/)
	expect(html).toMatch(/\/\/ \*\*не жирный\*\*/)
	expect(html.includes('<strong>не жирный</strong>')).toBe(false)
})

test('renderMarkdown handles links safely and marks memory links', () => {
	const html = renderMarkdown(
		'Ссылки: [сайт](https://example.com/?a=1&b=2), [правило](rule.md), [плохая](javascript:alert(1)).',
	)
	expect(html).toMatch(
		/<a href="https:\/\/example\.com\/\?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">сайт<\/a>/,
	)
	expect(html).toMatch(/<a href="#" data-memory-link="rule\.md">правило<\/a>/)
	expect(html.includes('href="javascript:')).toBe(false)
})

test('renderMarkdown renders tables and task lists', () => {
	const html = renderMarkdown(
		[
			'| Имя | Число |',
			'|-----|------:|',
			'| `a` | **1** |',
			'',
			'- [x] готово',
			'- [ ] нет',
		].join('\n'),
	)
	expect(html).toMatch(
		/<table><thead><tr><th>Имя<\/th><th style="text-align:right">Число<\/th><\/tr><\/thead>/,
	)
	expect(html).toMatch(
		/<td><code>a<\/code><\/td><td style="text-align:right"><strong>1<\/strong><\/td>/,
	)
	expect(html).toMatch(/<li>☑ готово<\/li>/)
	expect(html).toMatch(/<li>☐ нет<\/li>/)
})

test('renderPlainText escapes and autolinks URLs', () => {
	const html = renderPlainText('Смотри https://example.com/docs. И <b>всё</b>')
	expect(html).toMatch(
		/<a href="https:\/\/example\.com\/docs" target="_blank" rel="noopener noreferrer">https:\/\/example\.com\/docs<\/a>\./,
	)
	expect(html.includes('<b>')).toBe(false)
	expect(html.includes('&lt;b&gt;')).toBe(true)
})
