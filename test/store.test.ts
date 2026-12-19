import { test, expect } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { Store, resolveRootPaths } from '../src/server/store.js'
import type {
	CompactItem,
	SystemItem,
	TimelineItem,
	ToolItem,
	ToolResult,
	UserItem,
} from '../src/server/store.js'

function requireFound<T>(value: T | undefined | null, what: string): T {
	if (value == null) throw new Error(`${what} not found`)
	return value
}

function findTool(items: TimelineItem[], id: string): ToolItem {
	return requireFound(
		items.find((item): item is ToolItem => item.kind === 'tool' && item.id === id),
		`tool ${id}`,
	)
}

function requireToolResult(tool: ToolItem): ToolResult {
	return requireFound(tool.result, `result of ${tool.id}`)
}

function expectStatus(fn: () => unknown, status: number): void {
	let caught: unknown
	try {
		fn()
	} catch (err) {
		caught = err
	}
	expect(caught).toBeInstanceOf(Error)
	expect((caught as { status?: number }).status).toBe(status)
}

function writeJsonl(file: string, records: unknown[]): void {
	fs.writeFileSync(file, records.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')
}

function makeFixture() {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'session-viewer-test-'))
	const root = path.join(dir, 'backup-test')
	fs.mkdirSync(path.join(root, 'memory'), { recursive: true })
	fs.writeFileSync(
		path.join(root, 'memory', 'MEMORY.md'),
		'# Memory\n\n- [Правило](rule.md)\n',
		'utf8',
	)
	fs.writeFileSync(path.join(root, 'memory', 'rule.md'), 'Отвечай кратко.\n', 'utf8')

	const sessionA = 'aaaaaaaa-1111-4111-8111-111111111111'
	const sessionB = 'bbbbbbbb-2222-4222-8222-222222222222'
	const sessionC = 'cccccccc-3333-4333-8333-333333333333'

	fs.mkdirSync(path.join(root, sessionA, 'tool-results'), { recursive: true })
	fs.writeFileSync(
		path.join(root, sessionA, 'tool-results', 'toolu_1.txt'),
		'full persisted output\n',
		'utf8',
	)

	const pngBase64 = Buffer.from('fake-png-bytes').toString('base64')
	writeJsonl(path.join(root, `${sessionA}.jsonl`), [
		{
			type: 'queue-operation',
			operation: 'enqueue',
			timestamp: '2026-10-01T10:00:00.000Z',
			sessionId: sessionA,
		},
		{ type: 'ai-title', aiTitle: 'AI заголовок', sessionId: sessionA },
		{
			type: 'custom-title',
			customTitle: 'Пользовательский заголовок',
			sessionId: sessionA,
		},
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
			message: {
				role: 'user',
				content: '<pasted_content id="x">\nНайди иголку в стоге\n</pasted_content>',
			},
			cwd: '/repo',
			gitBranch: 'feature/test',
		},
		{
			type: 'attachment',
			uuid: 'att-1',
			attachment: { type: 'total_tokens_reminder' },
			timestamp: '2026-10-01T10:00:03.000Z',
		},
		{
			type: 'assistant',
			uuid: 'a-think',
			timestamp: '2026-10-01T10:00:04.000Z',
			message: {
				role: 'assistant',
				model: 'claude-test',
				content: [{ type: 'thinking', thinking: 'Нужно поискать файл' }],
			},
		},
		{
			type: 'assistant',
			uuid: 'a-text',
			timestamp: '2026-10-01T10:00:05.000Z',
			message: {
				role: 'assistant',
				model: 'claude-test',
				content: [{ type: 'text', text: 'Сейчас **посмотрю** файл.' }],
			},
		},
		{
			type: 'assistant',
			uuid: 'a-tool-1',
			timestamp: '2026-10-01T10:00:06.000Z',
			message: {
				role: 'assistant',
				content: [
					{
						type: 'tool_use',
						id: 'toolu_1',
						name: 'Bash',
						input: { command: 'cat big.txt', description: 'Чтение файла' },
					},
				],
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
						input: {
							file_path: '/repo/app.ts',
							old_string: 'oldValue',
							new_string: 'newValue',
						},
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
					{
						type: 'tool_result',
						tool_use_id: 'toolu_missing',
						content: [{ type: 'text', text: 'orphan' }],
					},
				],
			},
		},
		{
			type: 'assistant',
			uuid: 'a-tool-3',
			timestamp: '2026-10-01T10:00:10.000Z',
			message: {
				role: 'assistant',
				content: [
					{
						type: 'tool_use',
						id: 'toolu_3',
						name: 'Read',
						input: { file_path: '/repo/image.png' },
					},
				],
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
						content: [
							{
								type: 'image',
								source: { type: 'base64', media_type: 'image/png', data: pngBase64 },
							},
						],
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
		{
			type: 'system',
			uuid: 'sys-noise',
			subtype: 'turn_duration',
			durationMs: 100,
			timestamp: '2026-10-01T10:00:14.000Z',
		},
		{ type: 'cost-state', sessionId: sessionA, totalCostUSD: 0.123 },
	])

	writeJsonl(path.join(root, `${sessionB}.jsonl`), [
		{
			type: 'user',
			uuid: 'b-u-1',
			timestamp: '2026-10-02T09:00:00.000Z',
			message: {
				role: 'user',
				content: [{ type: 'text', text: 'Второй вопрос про иголку' }],
			},
		},
		{ type: 'ai-title', aiTitle: 'Вторая сессия', sessionId: sessionB },
	])

	writeJsonl(path.join(root, `${sessionC}.jsonl`), [
		{
			type: 'user',
			uuid: 'c-u-1',
			timestamp: '2026-09-20T09:00:00.000Z',
			message: { role: 'user', content: 'Без заголовка' },
		},
	])

	return { dir, root, sessionA, sessionB, sessionC, pngBase64 }
}

test('resolveRootPaths resolves explicit directories and skips missing', () => {
	const fixture = makeFixture()
	const paths = resolveRootPaths([fixture.root, path.join(fixture.dir, 'missing')], {})
	expect(paths).toEqual([path.resolve(fixture.root)])
	fs.rmSync(fixture.dir, { recursive: true, force: true })
})

test('scan builds root summary, memory and session metadata', () => {
	const fixture = makeFixture()
	const store = new Store([fixture.root])
	store.scanAll()
	const state = store.getState()
	expect(state.roots.length).toBe(1)
	expect(state.roots[0].id).toBe('backup-test')
	expect(state.roots[0].sessionCount).toBe(3)
	expect(state.roots[0].memoryCount).toBe(2)
	expect(state.defaultRoot).toBe('backup-test')

	const data = store.getSessions('backup-test')
	expect(data.sessions.map((s) => s.id)).toEqual([
		fixture.sessionB,
		fixture.sessionA,
		fixture.sessionC,
	])
	expect(data.memory.map((m) => m.name)).toEqual(['MEMORY.md', 'rule.md'])

	const a = requireFound(
		data.sessions.find((s) => s.id === fixture.sessionA),
		'session A',
	)
	expect(a.title).toBe('Пользовательский заголовок')
	expect(a.aiTitle).toBe('AI заголовок')
	expect(a.firstPrompt).toBe('Найди иголку в стоге')
	expect(a.userTurns).toBe(1)
	expect(a.assistantMessages).toBe(5)
	expect(a.toolCalls).toBe(3)
	expect(a.toolCounts).toEqual({ Bash: 1, Edit: 1, Read: 1 })
	expect(a.costUSD).toBe(0.123)
	expect(a.gitBranch).toBe('feature/test')
	expect(a.models).toEqual(['claude-test'])
	expect(a.startedAt).toBe('2026-10-01T10:00:01.000Z')
	expect(a.endedAt).toBe('2026-10-01T10:00:14.000Z')

	const c = requireFound(
		data.sessions.find((s) => s.id === fixture.sessionC),
		'session C',
	)
	expect(c.title).toBe('Без заголовка')
	fs.rmSync(fixture.dir, { recursive: true, force: true })
})

test('getSession pairs tool calls with results and extracts media', () => {
	const fixture = makeFixture()
	const store = new Store([fixture.root])
	store.scanAll()
	const { meta, items } = store.getSession('backup-test', fixture.sessionA)
	expect(meta.title).toBe('Пользовательский заголовок')

	const kinds = items.map((i) => i.kind)
	expect(kinds).toEqual([
		'user',
		'thinking',
		'assistant',
		'tool',
		'tool',
		'orphan_result',
		'tool',
		'compact',
		'system',
	])

	const user = items[0] as UserItem
	expect(user.kind).toBe('user')
	expect(user.uuid).toBe('u-1')
	expect(user.text).toMatch(/Найди иголку/)
	const bash = findTool(items, 'toolu_1')
	expect(bash.name).toBe('Bash')
	const bashResult = requireToolResult(bash)
	expect(bashResult.uuid).toBe('u-result-1')
	expect(bashResult.isError).toBe(false)
	expect(bashResult.persisted?.file).toBe('toolu_1.txt')
	expect(bashResult.persisted?.sizeLabel).toBe('12KB')
	expect(bashResult.persisted?.available).toBe(true)
	expect(bashResult.text).toMatch(/фрагмент вывода/)
	const edit = findTool(items, 'toolu_2')
	expect(edit.input.old_string).toBe('oldValue')
	expect(requireToolResult(edit).text).toBe('ok')

	const read = findTool(items, 'toolu_3')
	const readResult = requireToolResult(read)
	expect(readResult.media.length).toBe(1)
	const mediaRef = requireFound(readResult.media[0], 'media ref')
	expect(mediaRef.type).toBe('image')
	if (mediaRef.type === 'link') throw new Error('expected attachment')
	const media = requireFound(
		store.getMedia('backup-test', fixture.sessionA, mediaRef.id),
		'media',
	)
	expect(media.mediaType).toBe('image/png')
	expect(media.base64).toBe(fixture.pngBase64)

	const compact = requireFound(
		items.find((item): item is CompactItem => item.kind === 'compact'),
		'compact',
	)
	expect(compact.preTokens).toBe(1000)
	expect(compact.postTokens).toBe(200)
	expect(compact.trigger).toBe('auto')

	const sys = requireFound(
		items.find((item): item is SystemItem => item.kind === 'system'),
		'system',
	)
	expect(sys.command).toBe('status')
	expect(sys.subtype).toBe('local_command')
	expect(items.some((i) => i.uuid === 'sys-noise')).toBe(false)

	expect(store.getMedia('backup-test', fixture.sessionA, '../x')).toBe(null)
	expectStatus(() => store.getSession('backup-test', '../secret'), 404)
	fs.rmSync(fixture.dir, { recursive: true, force: true })
})

test('search finds text in messages, tools and results with context', () => {
	const fixture = makeFixture()
	const store = new Store([fixture.root])
	store.scanAll()

	const all = store.search({ query: 'иголку', scope: 'all' })
	expect(all.totalMatches).toBe(2)
	expect(all.sessionsMatched).toBe(2)
	expect(all.hits.length).toBe(2)
	expect(all.hits.every((h) => h.kind === 'user' && h.match === 'иголку')).toBeTruthy()

	const scoped = store.search({ query: 'иголку', scope: 'backup-test' })
	expect(scoped.hits.length).toBe(2)
	expect(scoped.hits[0].sessionId === fixture.sessionB).toBeTruthy()

	const result = store.search({ query: 'фрагмент вывода', scope: 'all' })
	expect(result.hits.length).toBe(1)
	expect(result.hits[0].kind).toBe('result')
	expect(result.hits[0].toolUseId).toBe('toolu_1')
	expect(result.hits[0].toolName).toBe('Bash')
	expect(result.hits[0].uuid).toBe('u-result-1')

	const tool = store.search({ query: 'oldValue', scope: 'all' })
	expect(tool.hits.length).toBe(1)
	expect(tool.hits[0].kind).toBe('tool')
	expect(tool.hits[0].toolUseId).toBe('toolu_2')
	expect(tool.hits[0].toolName).toBe('Edit')

	const short = store.search({ query: 'и' })
	expect(short.tooShort).toBe(true)
	expect(short.hits.length).toBe(0)

	expectStatus(() => store.search({ query: 'иголку', scope: 'nope' }), 404)
	fs.rmSync(fixture.dir, { recursive: true, force: true })
})

test('raw and persisted tool files are resolved safely', () => {
	const fixture = makeFixture()
	const store = new Store([fixture.root])
	store.scanAll()
	const raw = store.getRawFile('backup-test', fixture.sessionA)
	expect(raw.file).toBe(path.join(fixture.root, `${fixture.sessionA}.jsonl`))

	const toolFile = store.getToolFile('backup-test', fixture.sessionA, 'toolu_1.txt')
	expect(toolFile.file).toBe(
		path.join(fixture.root, fixture.sessionA, 'tool-results', 'toolu_1.txt'),
	)
	expectStatus(
		() => store.getToolFile('backup-test', fixture.sessionA, '../memory/MEMORY.md'),
		400,
	)
	expectStatus(
		() => store.getToolFile('backup-test', fixture.sessionA, 'missing.txt'),
		404,
	)
	expectStatus(() => store.getSessions('nope'), 404)
	fs.rmSync(fixture.dir, { recursive: true, force: true })
})
