import { test, expect } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { Store } from '../src/server/store.js'
import { createServer } from '../src/server/server.js'

function fixture() {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'session-viewer-server-'))
	const root = path.join(dir, 'root')
	fs.mkdirSync(path.join(root, 'memory'), { recursive: true })
	fs.mkdirSync(path.join(root, 'sess-1', 'tool-results'), { recursive: true })
	fs.writeFileSync(path.join(root, 'memory', 'MEMORY.md'), '# Память\n')
	fs.writeFileSync(path.join(root, 'sess-1', 'tool-results', 'out.txt'), 'persisted text')
	const png = Buffer.from('fake-png').toString('base64')
	const records = [
		{ type: 'ai-title', aiTitle: 'Тестовая сессия' },
		{
			type: 'user',
			uuid: 'u1',
			timestamp: '2026-10-01T10:00:00.000Z',
			message: { role: 'user', content: 'Найди слона' },
		},
		{
			type: 'assistant',
			uuid: 'a1',
			timestamp: '2026-10-01T10:00:01.000Z',
			message: {
				role: 'assistant',
				model: 'claude-test',
				content: [
					{
						type: 'tool_use',
						id: 'toolu_1',
						name: 'Read',
						input: { file_path: '/x.png' },
					},
				],
			},
		},
		{
			type: 'user',
			uuid: 'r1',
			timestamp: '2026-10-01T10:00:02.000Z',
			message: {
				role: 'user',
				content: [
					{
						type: 'tool_result',
						tool_use_id: 'toolu_1',
						content: [
							{
								type: 'image',
								source: { type: 'base64', media_type: 'image/png', data: png },
							},
						],
					},
				],
			},
		},
		{ type: 'cost-state', totalCostUSD: 0.5 },
	]
	fs.writeFileSync(
		path.join(root, 'sess-1.jsonl'),
		records.map((r) => JSON.stringify(r)).join('\n') + '\n',
	)
	return { dir, root, png }
}

test('http api serves state, sessions, media, raw, toolfile, search and static', async () => {
	const fx = fixture()
	const store = new Store([fx.root])
	store.scanAll()
	const server = createServer(store)
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()))
	const address = server.address()
	if (!address || typeof address === 'string')
		throw new Error('Unexpected server address')
	const { port } = address
	const base = `http://127.0.0.1:${port}`
	try {
		let res = await fetch(`${base}/api/state`)
		expect(res.status).toBe(200)
		const state = await res.json()
		expect(state.roots[0].id).toBe('root')
		expect(state.roots[0].sessionCount).toBe(1)

		res = await fetch(`${base}/api/roots/root/sessions`)
		const sessions = await res.json()
		expect(sessions.sessions[0].title).toBe('Тестовая сессия')
		expect(sessions.memory[0].name).toBe('MEMORY.md')

		res = await fetch(`${base}/api/roots/root/sessions/sess-1`)
		const session = await res.json()
		expect(session.meta.title).toBe('Тестовая сессия')
		expect(session.items.find((i) => i.kind === 'tool').result.media[0].type).toBe(
			'image',
		)
		expect(
			JSON.stringify(session).includes(fx.png),
			'session payload must not embed base64',
		).toBe(false)

		res = await fetch(`${base}/api/roots/root/sessions/sess-1/media/m1`)
		expect(res.status).toBe(200)
		expect(res.headers.get('content-type')).toBe('image/png')
		expect(Buffer.from(await res.arrayBuffer()).toString()).toBe('fake-png')

		res = await fetch(`${base}/api/roots/root/sessions/sess-1/raw`)
		expect(res.status).toBe(200)
		expect(await res.text()).toMatch(/"aiTitle":"Тестовая сессия"/)
		res = await fetch(`${base}/api/roots/root/sessions/sess-1/toolfile/out.txt`)
		expect(res.status).toBe(200)
		expect(await res.text()).toBe('persisted text')

		res = await fetch(
			`${base}/api/roots/root/sessions/sess-1/toolfile/..%2F..%2Fsess-1.jsonl`,
		)
		expect(res.status).toBe(400)

		res = await fetch(`${base}/api/search?q=${encodeURIComponent('слона')}&scope=all`)
		const search = await res.json()
		expect(search.totalMatches).toBe(1)
		expect(search.hits[0].uuid).toBe('u1')

		res = await fetch(`${base}/api/roots/missing/sessions`)
		expect(res.status).toBe(404)
		expect((await res.json()).error).toMatch(/не найдено/)
		res = await fetch(`${base}/`)
		expect(res.status).toBe(200)
		const html = await res.text()
		expect(html).toMatch(/Просмотр сессий/)
		const iconTag = html.match(/<link[^>]*rel="icon"[^>]*>/)?.[0] ?? ''
		const faviconHref = iconTag.match(/href="([^"]+)"/)?.[1]
		expect(faviconHref).toMatch(/\.svg$/)
		res = await fetch(`${base}${faviconHref}`)
		expect(res.status).toBe(200)
		expect(res.headers.get('content-type')).toBe('image/svg+xml')
		expect(await res.text()).toContain('<svg')
		res = await fetch(`${base}/../server.js`)
		expect(res.status).toBe(404)
	} finally {
		await new Promise((resolve) => server.close(resolve))
		fs.rmSync(fx.dir, { recursive: true, force: true })
	}
})
