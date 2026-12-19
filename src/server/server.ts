#!/usr/bin/env node
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Store, resolveRootPaths } from './store.js'
import type { ArchiveRoot, SessionMeta, StoredMediaEntry } from './store.js'
import {
	convertSessionToOpenCode,
	openCodeSessionId,
	parseOpenCodeModel,
	formatOpenCodeModel,
} from './opencode-format.js'
import type { OpenCodeExportPayload, OpenCodeModel } from './opencode-format.js'
import {
	defaultOpenCodeModelSpec,
	detectOpenCode,
	importOpenCodeSession,
	listOpenCodeProjects,
	suggestOpenCodeDirectory,
} from './opencode-cli.js'
import type { OpenCodeDetection, OpenCodeProject } from './opencode-cli.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PUBLIC_DIR = path.resolve(__dirname, '..', '..', 'public')

const MIME: Record<string, string> = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.ico': 'image/x-icon',
	'.md': 'text/markdown; charset=utf-8',
}

const HELP = [
	'Просмотрщик архивов сессий Claude Code',
	'',
	'Использование:',
	'  node server.js [опции] [путь-к-архиву ...]',
	'',
	'Опции:',
	'  -p, --port <номер>   Порт HTTP-сервера (по умолчанию 4173 или $PORT)',
	'      --host <адрес>   Адрес прослушивания (по умолчанию 127.0.0.1 или $HOST)',
	'  -h, --help           Показать эту справку',
	'',
	'Если пути не указаны, берутся переменная TRANSCRIPT_ROOTS (через :) или',
	'стандартные каталоги ~/Downloads/legalcrm-backup-1 и ~/Downloads/legalcrm-backup-2.',
	'',
	'Примеры:',
	'  npm start',
	'  node server.js ~/Downloads/legalcrm-backup-1 ~/Downloads/legalcrm-backup-2',
	'  node server.js --port 8080 ~/backups/my-sessions',
	'',
].join('\n')

export interface ServerCliOptions {
	port: number
	host: string
	roots: string[]
	help: boolean
}

interface ApiError extends Error {
	status: number
}

interface OpenCodeContext {
	detected: OpenCodeDetection
	projects: OpenCodeProject[]
}

interface OpenCodeImportContext {
	rootId: string
	root: ArchiveRoot
	detected: OpenCodeDetection
	selected: SessionMeta[]
	directory: string
	model: OpenCodeModel
	project: OpenCodeProject | null
}

export interface OpenCodeImportItemResult {
	sessionId: string
	title: string
	openCodeSessionId: string | null
	status: 'imported' | 'exists' | 'error'
	error?: string
}

interface OpenCodeImportSummary {
	directory: string
	project: { id: string | null; directory: string } | null
	model: string
	total: number
	imported: number
	exists: number
	failed: number
	results: OpenCodeImportItemResult[]
	elapsedMs: number
}

interface OpenCodeStatusResponse {
	available: boolean
	version: string
	bin: string | null
	projects: OpenCodeProject[]
	defaultModel: string
	suggested: ReturnType<typeof suggestOpenCodeDirectory> | null
}

function errorMessage(err: unknown): string {
	const message =
		err && typeof err === 'object' && 'message' in err
			? (err as { message?: unknown }).message
			: null
	return String(message || err)
}

function parseArgs(argv: string[]): ServerCliOptions {
	const opts: ServerCliOptions = {
		port: Number(process.env.PORT) || 4173,
		host: process.env.HOST || '127.0.0.1',
		roots: [],
		help: false,
	}
	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i]
		if (arg === '--port' || arg === '-p') {
			opts.port = Number(argv[++i])
		} else if (arg.startsWith('--port=')) {
			opts.port = Number(arg.slice('--port='.length))
		} else if (arg === '--host') {
			opts.host = argv[++i]
		} else if (arg.startsWith('--host=')) {
			opts.host = arg.slice('--host='.length)
		} else if (arg === '--help' || arg === '-h') {
			opts.help = true
		} else if (arg.startsWith('-')) {
			console.error(`Неизвестная опция: ${arg}`)
			opts.help = true
		} else {
			opts.roots.push(arg)
		}
	}
	if (!Number.isInteger(opts.port) || opts.port < 1 || opts.port > 65535) {
		console.error('Некорректный порт')
		opts.help = true
	}
	return opts
}

function sendJson(res: http.ServerResponse, status: number, data: unknown): void {
	const body = JSON.stringify(data)
	res.writeHead(status, {
		'Content-Type': 'application/json; charset=utf-8',
		'Content-Length': Buffer.byteLength(body),
		'Cache-Control': 'no-store',
		'X-Content-Type-Options': 'nosniff',
	})
	res.end(body)
}

function sendText(
	res: http.ServerResponse,
	status: number,
	text: string,
	type = 'text/plain; charset=utf-8',
): void {
	res.writeHead(status, {
		'Content-Type': type,
		'Content-Length': Buffer.byteLength(text),
		'Cache-Control': 'no-store',
		'X-Content-Type-Options': 'nosniff',
	})
	res.end(text)
}

function serveStatic(res: http.ServerResponse, pathname: string): void {
	let rel = pathname === '/' ? '/index.html' : pathname
	try {
		rel = decodeURIComponent(rel)
	} catch {
		sendText(res, 400, 'Bad Request')
		return
	}
	const file = path.resolve(PUBLIC_DIR, '.' + rel)
	if (file !== PUBLIC_DIR && !file.startsWith(PUBLIC_DIR + path.sep)) {
		sendText(res, 404, 'Not Found')
		return
	}
	let stat: fs.Stats
	try {
		stat = fs.statSync(file)
	} catch {
		sendText(res, 404, 'Not Found')
		return
	}
	if (!stat.isFile()) {
		sendText(res, 404, 'Not Found')
		return
	}
	const ext = path.extname(file).toLowerCase()
	const type = MIME[ext] || 'application/octet-stream'
	res.writeHead(200, {
		'Content-Type': type,
		'Content-Length': stat.size,
		'Cache-Control': 'no-cache',
		'X-Content-Type-Options': 'nosniff',
	})
	fs.createReadStream(file).pipe(res)
}

function serveFileStream(
	res: http.ServerResponse,
	file: string,
	type: string,
	extraHeaders: Record<string, string> = {},
): void {
	let stat: fs.Stats
	try {
		stat = fs.statSync(file)
	} catch {
		sendText(res, 404, 'Not Found')
		return
	}
	if (!stat.isFile()) {
		sendText(res, 404, 'Not Found')
		return
	}
	res.writeHead(200, {
		'Content-Type': type,
		'Content-Length': stat.size,
		'Cache-Control': 'no-cache',
		'X-Content-Type-Options': 'nosniff',
		...extraHeaders,
	})
	fs.createReadStream(file).pipe(res)
}

function apiError(status: number, message: string): ApiError {
	const err = new Error(message) as ApiError
	err.status = status
	return err
}

function expandHomePath(value: unknown): string {
	const p = String(value || '').trim()
	if (p === '~') return os.homedir()
	if (p.startsWith('~/')) return path.join(os.homedir(), p.slice(2))
	return p
}

function readJsonBody(
	req: http.IncomingMessage,
	limit = 64 * 1024,
): Promise<Record<string, any>> {
	return new Promise((resolve, reject) => {
		const chunks: Buffer[] = []
		let size = 0
		let done = false
		req.on('data', (chunk: Buffer) => {
			if (done) return
			size += chunk.length
			if (size > limit) {
				done = true
				reject(apiError(413, 'Слишком большой запрос'))
				req.destroy()
				return
			}
			chunks.push(chunk)
		})
		req.on('error', (err: Error) => {
			if (!done) {
				done = true
				reject(err)
			}
		})
		req.on('end', () => {
			if (done) return
			done = true
			const text = Buffer.concat(chunks).toString('utf8').trim()
			if (!text) {
				resolve({})
				return
			}
			try {
				const parsed: unknown = JSON.parse(text)
				if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
					reject(apiError(400, 'Ожидался JSON-объект в теле запроса'))
					return
				}
				resolve(parsed as Record<string, any>)
			} catch {
				reject(apiError(400, 'Некорректный JSON в теле запроса'))
			}
		})
	})
}

function openCodeContext(): OpenCodeContext {
	const detected = detectOpenCode(process.env)
	const projects = detected.available
		? listOpenCodeProjects(detected.bin || '', process.env)
		: []
	return { detected, projects }
}

function normalizeDirectory(value: unknown): string {
	return path.resolve(expandHomePath(value))
}

function requireExistingDirectory(value: unknown): string {
	const dir = normalizeDirectory(value)
	let stat: fs.Stats
	try {
		stat = fs.statSync(dir)
	} catch {
		throw apiError(400, `Каталог проекта OpenCode не найден: ${dir}`)
	}
	if (!stat.isDirectory()) throw apiError(400, `Это не каталог: ${dir}`)
	return dir
}

function findProject(
	projects: OpenCodeProject[],
	directory: string,
): OpenCodeProject | null {
	return (
		projects.find((p) => p.directory && path.resolve(p.directory) === directory) || null
	)
}

function handleOpenCodeStatus(store: Store, url: URL): OpenCodeStatusResponse {
	const { detected, projects } = openCodeContext()
	let suggested: ReturnType<typeof suggestOpenCodeDirectory> | null = null
	const rootId = url.searchParams.get('root')
	const sessionId = url.searchParams.get('session')
	const sessionsParam = url.searchParams.get('sessions')
	if (rootId && store.getRoot(rootId)) {
		try {
			let metas: SessionMeta[]
			if (sessionsParam) {
				const wanted = new Set(
					sessionsParam
						.split(',')
						.map((s) => s.trim())
						.filter(Boolean),
				)
				metas = store.getSessions(rootId).sessions.filter((m) => wanted.has(m.id))
			} else if (sessionId) {
				metas = [store.getSession(rootId, sessionId).meta]
			} else {
				metas = store.getSessions(rootId).sessions
			}
			suggested = suggestOpenCodeDirectory({
				cwds: metas.map((m) => m.cwd).filter(Boolean),
				projects,
				fallback: os.homedir(),
			})
		} catch {
			suggested = null
		}
	}
	return {
		available: detected.available,
		version: detected.version || '',
		bin: detected.bin || null,
		projects,
		defaultModel: defaultOpenCodeModelSpec(process.env),
		suggested,
	}
}

function prepareOpenCodeImport(
	store: Store,
	body: Record<string, any>,
): OpenCodeImportContext {
	const rootId = String(body.root || '')
	const root = store.requireRoot(rootId)
	store.ensureScanned(root)

	const { detected, projects } = openCodeContext()
	if (!detected.available) {
		throw apiError(
			503,
			'OpenCode CLI не найден. Установите OpenCode или задайте путь в OPENCODE_BIN.',
		)
	}

	const rawIds: string[] | null = Array.isArray(body.sessionIds)
		? body.sessionIds.map(String)
		: body.sessionId
			? [String(body.sessionId)]
			: null
	let selected: SessionMeta[]
	if (rawIds) {
		const seen = new Set<string>()
		selected = []
		for (const id of rawIds) {
			const meta = root.sessionsById.get(id)
			if (!meta) throw apiError(404, `Сессия не найдена: ${id}`)
			if (seen.has(id)) continue
			seen.add(id)
			selected.push(meta)
		}
	} else {
		selected = [...root.sessions].sort((a, b) => {
			const ta = Date.parse(a.endedAt || '') || a.mtimeMs || 0
			const tb = Date.parse(b.endedAt || '') || b.mtimeMs || 0
			return ta - tb
		})
	}
	if (!selected.length) throw apiError(400, 'Нет сессий для экспорта')

	const requestedDir = String(body.directory || '').trim()
	const directory = requireExistingDirectory(
		requestedDir ||
			suggestOpenCodeDirectory({ cwds: selected.map((s) => s.cwd), projects }).directory,
	)
	const modelSpec =
		String(body.model || '').trim() || defaultOpenCodeModelSpec(process.env)
	const model = parseOpenCodeModel(modelSpec)
	const project = findProject(projects, directory)
	return { rootId, root, detected, selected, directory, model, project }
}

async function executeOpenCodeImport(
	store: Store,
	ctx: OpenCodeImportContext,
	onItem:
		| ((result: OpenCodeImportItemResult, index: number, total: number) => void)
		| null = null,
): Promise<OpenCodeImportSummary> {
	const startedAt = Date.now()
	const results: OpenCodeImportItemResult[] = []
	let imported = 0
	let exists = 0
	let failed = 0
	let index = 0

	for (const meta of ctx.selected) {
		index += 1
		const base = {
			sessionId: meta.id,
			title: meta.title,
			openCodeSessionId: openCodeSessionId(ctx.rootId, meta.id),
		}
		let result: OpenCodeImportItemResult
		try {
			const parsed = store.getParsed(ctx.rootId, meta.id)
			const payload = convertSessionToOpenCode(parsed, {
				rootId: ctx.rootId,
				directory: ctx.directory,
				model: ctx.model,
				projectID: ctx.project ? ctx.project.id || undefined : undefined,
			})
			const importedResult = await importOpenCodeSession(payload, {
				directory: ctx.directory,
				bin: ctx.detected.bin || 'opencode',
				env: process.env,
				standalone: process.env.OPENCODE_IMPORT_STANDALONE === '1',
			})
			result = {
				...base,
				openCodeSessionId: importedResult.openCodeSessionId || base.openCodeSessionId,
				status: importedResult.status === 'exists' ? 'exists' : 'imported',
			}
			if (result.status === 'imported') imported += 1
			else exists += 1
		} catch (err) {
			failed += 1
			result = { ...base, status: 'error', error: errorMessage(err) }
		}
		results.push(result)
		if (onItem) {
			try {
				onItem(result, index, ctx.selected.length)
			} catch {}
		}
	}

	return {
		directory: ctx.directory,
		project: ctx.project
			? { id: ctx.project.id, directory: ctx.project.directory }
			: null,
		model: formatOpenCodeModel(ctx.model),
		total: ctx.selected.length,
		imported,
		exists,
		failed,
		results,
		elapsedMs: Date.now() - startedAt,
	}
}

function buildOpenCodeDownload(
	store: Store,
	rootId: string,
	sessionId: string,
	url: URL,
): OpenCodeExportPayload {
	const parsed = store.getParsed(rootId, sessionId)
	const { projects } = openCodeContext()
	const requestedDir = String(url.searchParams.get('directory') || '').trim()
	const fallbackDir = suggestOpenCodeDirectory({
		cwds: [parsed.meta.cwd],
		projects,
	}).directory
	const directory = requestedDir
		? normalizeDirectory(requestedDir)
		: path.resolve(fallbackDir || parsed.meta.cwd || os.homedir())
	const model = parseOpenCodeModel(
		url.searchParams.get('model') || defaultOpenCodeModelSpec(process.env),
	)
	const project = findProject(projects, directory)
	return convertSessionToOpenCode(parsed, {
		rootId,
		directory,
		model,
		projectID: project ? project.id || undefined : undefined,
	})
}

function createServer(store: Store): http.Server {
	return http.createServer(async (req, res) => {
		let url: URL
		try {
			url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
		} catch {
			sendText(res, 400, 'Bad Request')
			return
		}
		const pathname = url.pathname

		if (!pathname.startsWith('/api/')) {
			if (req.method !== 'GET' && req.method !== 'HEAD') {
				sendText(res, 405, 'Method Not Allowed')
				return
			}
			serveStatic(res, pathname)
			return
		}

		try {
			if (pathname === '/api/state') {
				if (req.method !== 'GET') {
					sendText(res, 405, 'Method Not Allowed')
					return
				}
				sendJson(res, 200, store.getState())
				return
			}
			if (pathname === '/api/refresh') {
				if (req.method !== 'POST') {
					sendText(res, 405, 'Method Not Allowed')
					return
				}
				store.scanAll()
				sendJson(res, 200, store.getState())
				return
			}
			if (pathname === '/api/opencode/status') {
				if (req.method !== 'GET') {
					sendText(res, 405, 'Method Not Allowed')
					return
				}
				sendJson(res, 200, handleOpenCodeStatus(store, url))
				return
			}
			if (pathname === '/api/opencode/import') {
				if (req.method !== 'POST') {
					sendText(res, 405, 'Method Not Allowed')
					return
				}
				const body = await readJsonBody(req)
				const ctx = prepareOpenCodeImport(store, body)
				res.writeHead(200, {
					'Content-Type': 'application/x-ndjson; charset=utf-8',
					'Cache-Control': 'no-store',
					'X-Content-Type-Options': 'nosniff',
				})
				const write = (event: Record<string, unknown>) => {
					if (!res.writableEnded) res.write(JSON.stringify(event) + '\n')
				}
				write({
					type: 'start',
					total: ctx.selected.length,
					directory: ctx.directory,
					model: formatOpenCodeModel(ctx.model),
				})
				const summary = await executeOpenCodeImport(store, ctx, (item, index, total) => {
					write({ type: 'item', index, total, ...item })
				})
				const { results, ...rest } = summary
				write({ type: 'done', ...rest, results })
				res.end()
				return
			}
			if (pathname === '/api/search') {
				if (req.method !== 'GET') {
					sendText(res, 405, 'Method Not Allowed')
					return
				}
				const query = url.searchParams.get('q') || ''
				const scope =
					url.searchParams.get('scope') || url.searchParams.get('root') || 'all'
				const limit = Number(url.searchParams.get('limit')) || 300
				const perSession = Number(url.searchParams.get('perSession')) || 8
				sendJson(res, 200, store.search({ query, scope, limit, perSession }))
				return
			}

			const segments = pathname
				.split('/')
				.filter(Boolean)
				.map((s) => {
					try {
						return decodeURIComponent(s)
					} catch {
						return s
					}
				})
			// /api/roots/:rootId/sessions[/...]
			if (
				segments[0] === 'api' &&
				segments[1] === 'roots' &&
				segments[3] === 'sessions'
			) {
				const rootId = segments[2]
				const rest = segments.slice(4)
				if (rest.length === 0) {
					if (req.method !== 'GET') {
						sendText(res, 405, 'Method Not Allowed')
						return
					}
					if (url.searchParams.get('refresh') === '1') store.rescanRoot(rootId)
					sendJson(res, 200, store.getSessions(rootId))
					return
				}
				const sessionId = rest[0]
				if (rest.length === 1) {
					if (req.method !== 'GET') {
						sendText(res, 405, 'Method Not Allowed')
						return
					}
					sendJson(res, 200, store.getSession(rootId, sessionId))
					return
				}
				const action = rest[1]
				if (action === 'raw' && rest.length === 2) {
					const { file, sessionId: sid } = store.getRawFile(rootId, sessionId)
					serveFileStream(res, file, 'application/x-ndjson; charset=utf-8', {
						'Content-Disposition': `inline; filename="${sid}.jsonl"`,
					})
					return
				}
				if (action === 'media' && rest.length === 3) {
					const media: StoredMediaEntry | null = store.getMedia(
						rootId,
						sessionId,
						rest[2],
					)
					if (!media) {
						sendText(res, 404, 'Not Found')
						return
					}
					const headers = {
						'Content-Type': media.mediaType || 'application/octet-stream',
						'Cache-Control': 'private, max-age=3600',
						'Content-Disposition': 'inline',
					}
					if (media.base64) {
						const buffer = Buffer.from(media.base64, 'base64')
						res.writeHead(200, { ...headers, 'Content-Length': buffer.length })
						res.end(buffer)
						return
					}
					const buffer = Buffer.from(String(media.text ?? ''), 'utf8')
					res.writeHead(200, { ...headers, 'Content-Length': buffer.length })
					res.end(buffer)
					return
				}
				if (action === 'toolfile' && rest.length === 3) {
					const { file } = store.getToolFile(rootId, sessionId, rest[2])
					serveFileStream(res, file, 'text/plain; charset=utf-8')
					return
				}
				if (action === 'opencode' && rest.length === 2) {
					if (req.method !== 'GET') {
						sendText(res, 405, 'Method Not Allowed')
						return
					}
					const payload = buildOpenCodeDownload(store, rootId, sessionId, url)
					const body = JSON.stringify(payload, null, 2)
					res.writeHead(200, {
						'Content-Type': 'application/json; charset=utf-8',
						'Content-Length': Buffer.byteLength(body),
						'Content-Disposition': `attachment; filename="${sessionId}.opencode.json"`,
						'Cache-Control': 'no-store',
						'X-Content-Type-Options': 'nosniff',
					})
					res.end(body)
					return
				}
				sendText(res, 404, 'Not Found')
				return
			}

			sendJson(res, 404, { error: 'Не найдено' })
		} catch (err) {
			const errStatus =
				err && typeof err === 'object' && 'status' in err
					? (err as { status?: unknown }).status
					: undefined
			const status =
				typeof errStatus === 'number' && Number.isInteger(errStatus) ? errStatus : 500
			const message =
				err && typeof err === 'object' && 'message' in err && err.message
					? String(err.message)
					: 'Внутренняя ошибка сервера'
			if (status >= 500) console.error(err)
			if (pathname.startsWith('/api/')) {
				sendJson(res, status, { error: message })
				return
			}
			sendText(res, status, message)
		}
	})
}

function main(): void {
	const opts = parseArgs(process.argv.slice(2))
	if (opts.help) {
		process.stdout.write(HELP)
		process.exit(0)
	}

	const rootPaths = resolveRootPaths(opts.roots)
	if (!rootPaths.length) {
		console.error('Не найдено ни одного каталога с архивами.')
		console.error('Укажите путь: node server.js ~/Downloads/legalcrm-backup-1 ...')
		process.exit(1)
	}

	const store = new Store(rootPaths)
	store.scanAll()
	const server = createServer(store)

	server.on('error', (err: NodeJS.ErrnoException) => {
		if (err.code === 'EADDRINUSE') {
			console.error(
				`Порт ${opts.port} уже занят. Попробуйте другой: node server.js --port ${opts.port + 1}`,
			)
		} else {
			console.error(err)
		}
		process.exit(1)
	})

	server.listen(opts.port, opts.host, () => {
		const shownHost =
			opts.host === '0.0.0.0' || opts.host === '::' ? 'localhost' : opts.host
		console.log(`\n  Просмотр сессий запущен: http://${shownHost}:${opts.port}\n`)
		for (const root of store.roots) {
			console.log(
				`  • ${root.name}: ${root.sessions.length} сессий, ${root.memory.length} файлов памяти`,
			)
			console.log(`    ${root.path}`)
		}
		console.log('')
	})
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	main()
}

export { createServer, main, parseArgs }
