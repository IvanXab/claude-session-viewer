import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

export interface SessionMeta {
	id: string
	title: string
	aiTitle: string
	customTitle: string
	agentName: string
	summaryTitle: string
	firstPrompt: string
	lastPrompt: string
	startedAt: string | null
	endedAt: string | null
	userTurns: number
	assistantMessages: number
	thinkingBlocks: number
	toolCalls: number
	toolCounts: Record<string, number>
	models: string[]
	costUSD: number | null
	cwd: string
	gitBranch: string
	version: string
	size: number
	mtimeMs: number
	error?: string
}

export interface MemoryFile {
	name: string
	size: number
	content: string
}

export interface MediaLink {
	type: 'link'
	url: string
	name?: string
}

export interface MediaAttachment {
	id: string
	type: 'image' | 'document'
	mediaType?: string
	name?: string
	size?: number
}

export type MediaItem = MediaLink | MediaAttachment

export interface PersistedOutput {
	file: string
	sizeLabel: string
	available: boolean
}

export interface ToolResult {
	uuid: string | null
	ts: string | null
	isError: boolean
	text: string
	media: MediaItem[]
	persisted?: PersistedOutput
}

export type UserSubtype = 'command' | 'stdout' | 'interrupt'

export interface UserItem {
	kind: 'user'
	uuid: string | null
	ts: string | null
	text: string
	subtype?: UserSubtype
	media?: MediaItem[]
}

export interface AssistantItem {
	kind: 'assistant'
	uuid: string | null
	ts: string | null
	model?: string | null
	turnId?: string | null
	text: string
}

export interface ThinkingItem {
	kind: 'thinking'
	uuid: string | null
	ts: string | null
	turnId?: string | null
	text: string
}

export interface ToolItem {
	kind: 'tool'
	uuid: string | null
	ts: string | null
	turnId?: string | null
	id: string
	name: string
	input: Record<string, unknown>
	result: ToolResult | null
}

export interface CompactItem {
	kind: 'compact'
	uuid: string | null
	ts: string | null
	text: string
	preTokens: number | null
	postTokens: number | null
	trigger: string | null
}

export interface SystemItem {
	kind: 'system'
	uuid: string | null
	ts: string | null
	subtype: string
	text: string
	command?: string | null
	args?: string
}

export interface OrphanResultItem {
	kind: 'orphan_result'
	uuid: string | null
	ts: string | null
	toolUseId: string | null
	result: ToolResult
}

export type TimelineItem =
	UserItem | AssistantItem | ThinkingItem | ToolItem | CompactItem | SystemItem | OrphanResultItem

export interface StoredMediaEntry {
	id: string
	kind: 'image' | 'document'
	mediaType: string
	base64?: string
	text?: string
	name: string
	size: number
}

export interface ParsedSession {
	meta: SessionMeta
	items: TimelineItem[]
	media: Map<string, StoredMediaEntry>
}

export interface ArchiveRoot {
	id: string
	name: string
	path: string
	sessions: SessionMeta[]
	sessionsById: Map<string, SessionMeta>
	memory: MemoryFile[]
	scannedAt: number
}

export interface RootSummary {
	id: string
	name: string
	path: string
	sessionCount: number
	memoryCount: number
}

export interface RootState {
	roots: RootSummary[]
	defaultRoot: string | null
}

export interface RootData {
	root: { id: string; name: string; path: string }
	sessions: SessionMeta[]
	memory: MemoryFile[]
}

export interface SearchOptions {
	query?: string
	scope?: string
	limit?: number
	perSession?: number
}

export interface SearchHit {
	root: string
	sessionId: string
	sessionTitle: string
	sessionEndedAt: string | null
	uuid: string | null
	toolUseId: string | null
	kind: string
	toolName: string | null
	ts: string | null
	before: string
	match: string
	after: string
}

export interface SearchResponse {
	query: string
	scope: string
	hits: SearchHit[]
	totalMatches: number
	sessionsMatched: number
	truncated: boolean
	elapsedMs: number
	tooShort?: boolean
}

export interface SessionCacheEntry {
	mtimeMs: number
	size: number
	data: ParsedSession
}

type RawRecord = Record<string, any>

interface SearchChunk {
	kind: string
	text: string
	toolUseId?: string | null
	toolName?: string
}

interface ParseContext {
	seq: number
	media: Map<string, StoredMediaEntry>
	toolResultsDir: string
}

const DEFAULT_ROOT_CANDIDATES = [
	['Downloads', 'legalcrm-backup-1'],
	['Downloads', 'legalcrm-backup-2'],
	['Download', 'legalcrm-backup-1'],
	['Download', 'legalcrm-backup-2'],
]

const MAX_SESSION_CACHE = 4
const PERSISTED_RE =
	/^<persisted-output>\s*\n?Output too large \(([^)]+)\)\. Full output saved to: ([^\r\n]+)/
const SESSION_ID_RE = /^[A-Za-z0-9._-]+$/

function httpError(status: number, message: string): Error & { status: number } {
	const err = new Error(message) as Error & { status: number }
	err.status = status
	return err
}

function errorMessage(err: unknown): string {
	const message =
		err && typeof err === 'object' && 'message' in err ? (err as { message?: unknown }).message : null
	return String(message || err)
}

function expandHome(p: unknown): string {
	if (!p) return ''
	const value = String(p)
	if (value === '~') return os.homedir()
	if (value.startsWith('~/')) return path.join(os.homedir(), value.slice(2))
	return value
}

export function resolveRootPaths(cliArgs: string[] = [], env: NodeJS.ProcessEnv = process.env): string[] {
	const out: string[] = []
	const seen = new Set<string>()
	const add = (p: unknown) => {
		if (!p) return
		const abs = path.resolve(expandHome(p))

		try {
			if (!fs.statSync(abs).isDirectory()) return
		} catch {
			return
		}

		if (seen.has(abs)) return
		seen.add(abs)
		out.push(abs)
	}

	if (cliArgs && cliArgs.length) {
		cliArgs.forEach(add)
	} else if (env.TRANSCRIPT_ROOTS) {
		env.TRANSCRIPT_ROOTS.split(path.delimiter).forEach(add)
	} else {
		for (const seg of DEFAULT_ROOT_CANDIDATES) add(path.join(os.homedir(), ...seg))
		if (!out.length) add(process.cwd())
	}

	return out
}

function squash(value: unknown): string {
	return String(value ?? '')
		.replace(/\s+/g, ' ')
		.trim()
}

function truncate(value: unknown, max: number): string {
	const s = String(value ?? '')
	if (s.length <= max) return s
	const cut = s.slice(0, max - 1)
	const sp = cut.lastIndexOf(' ')
	return (sp > max * 0.6 ? cut.slice(0, sp) : cut).trimEnd() + '…'
}

function formatBytes(n: unknown): string {
	const v = Number(n) || 0
	if (v < 1024) return `${v} Б`
	if (v < 1024 * 1024) return `${(v / 1024).toFixed(1).replace('.', ',')} КБ`
	return `${(v / (1024 * 1024)).toFixed(1).replace('.', ',')} МБ`
}

function newMeta(id: string): SessionMeta {
	return {
		id,
		title: '',
		aiTitle: '',
		customTitle: '',
		agentName: '',
		summaryTitle: '',
		firstPrompt: '',
		lastPrompt: '',
		startedAt: null,
		endedAt: null,
		userTurns: 0,
		assistantMessages: 0,
		thinkingBlocks: 0,
		toolCalls: 0,
		toolCounts: {},
		models: [],
		costUSD: null,
		cwd: '',
		gitBranch: '',
		version: '',
		size: 0,
		mtimeMs: 0,
	}
}

function bumpTs(meta: SessionMeta, ts: unknown): void {
	if (typeof ts !== 'string' || !ts) return
	if (!meta.startedAt || ts < meta.startedAt) meta.startedAt = ts
	if (!meta.endedAt || ts > meta.endedAt) meta.endedAt = ts
}

function addModel(meta: SessionMeta, model: string): void {
	if (model && !meta.models.includes(model)) meta.models.push(model)
}

function extractUserText(record: RawRecord): string {
	const content = record?.message?.content
	if (typeof content === 'string') return content
	if (Array.isArray(content)) {
		const parts: string[] = []

		for (const block of content) {
			if (block && block.type === 'text' && typeof block.text === 'string') parts.push(block.text)
		}

		return parts.join('\n')
	}
	return ''
}

function applyMetaRecord(meta: SessionMeta, record: RawRecord): void {
	if (!record || typeof record !== 'object') return
	const ts = typeof record.timestamp === 'string' ? record.timestamp : null

	switch (record.type) {
		case 'ai-title':
			if (record.aiTitle) meta.aiTitle = String(record.aiTitle)
			break
		case 'custom-title':
			if (record.customTitle) meta.customTitle = String(record.customTitle)
			break
		case 'agent-name':
			if (record.agentName) meta.agentName = String(record.agentName)
			break
		case 'summary':
			if (record.summary) meta.summaryTitle = String(record.summary)
			break
		case 'last-prompt':
			if (typeof record.lastPrompt === 'string' && record.lastPrompt) {
				meta.lastPrompt = truncate(cleanPrompt(record.lastPrompt), 400)
			}
			break
		case 'cost-state':
			if (typeof record.totalCostUSD === 'number') meta.costUSD = record.totalCostUSD
			break
		case 'user': {
			if (ts) bumpTs(meta, ts)
			if (record.cwd) meta.cwd = String(record.cwd)
			if (record.gitBranch) meta.gitBranch = String(record.gitBranch)
			if (record.version) meta.version = String(record.version)

			if (!record.isMeta) {
				const text = cleanPrompt(extractUserText(record))

				if (text) {
					meta.userTurns += 1
					if (!meta.firstPrompt) meta.firstPrompt = truncate(text, 400)
				}
			}
			break
		}
		case 'assistant': {
			if (ts) bumpTs(meta, ts)
			meta.assistantMessages += 1
			const message = record.message
			if (message?.model) addModel(meta, String(message.model))
			if (record.cwd) meta.cwd = String(record.cwd)
			if (record.gitBranch) meta.gitBranch = String(record.gitBranch)
			if (record.version) meta.version = String(record.version)

			const blocks = Array.isArray(message?.content) ? message.content : []

			for (const block of blocks) {
				if (!block || typeof block !== 'object') continue
				if (block.type === 'tool_use') {
					meta.toolCalls += 1
					const name = String(block.name || 'Tool')
					meta.toolCounts[name] = (meta.toolCounts[name] || 0) + 1
				} else if (block.type === 'thinking') {
					meta.thinkingBlocks += 1
				}
			}
			break
		}
		case 'system':
			if (ts) bumpTs(meta, ts)
			break
		default:
			break
	}
}

function cleanPrompt(raw: unknown): string {
	return squash(
		String(raw ?? '')
			.replace(/<\/?pasted_content[^>]*>/g, ' ')
			.replace(/<\/?system-reminder[^>]*>/g, ' '),
	)
}

function stripCommandMarkup(text: unknown): string {
	const source = String(text || '')
	const cmd = source.match(/<command-name>([\s\S]*?)<\/command-name>/)
	if (cmd && cmd[1].trim()) return squash(cmd[1])
	return squash(
		source
			.replace(
				/<\/(?:command-name|command-message|command-args|local-command-stdout|local-command-caveat|pasted_content)>/g,
				' ',
			)
			.replace(
				/<(?:command-name|command-message|command-args|local-command-stdout|local-command-caveat|pasted_content)[^>]*>/g,
				' ',
			),
	)
}

function finalizeMeta(meta: SessionMeta): SessionMeta {
	const fallbackPrompt = stripCommandMarkup(meta.firstPrompt) || stripCommandMarkup(meta.lastPrompt)
	meta.title = (
		meta.customTitle ||
		meta.aiTitle ||
		meta.summaryTitle ||
		meta.agentName ||
		truncate(fallbackPrompt, 90) ||
		`Сессия ${meta.id.slice(0, 8)}`
	).trim()
	if (!meta.firstPrompt && meta.lastPrompt) meta.firstPrompt = meta.lastPrompt
	meta.firstPrompt = truncate(meta.firstPrompt, 400)

	if (!meta.endedAt) {
		meta.endedAt = meta.mtimeMs ? new Date(meta.mtimeMs).toISOString() : null
		if (!meta.startedAt) meta.startedAt = meta.endedAt
	}

	if (!meta.startedAt) meta.startedAt = meta.endedAt
	return meta
}

function scanSessionMeta(file: string, id: string): SessionMeta {
	const meta = newMeta(id)
	let stat: fs.Stats | null = null

	try {
		stat = fs.statSync(file)
	} catch {
		stat = null
	}

	if (stat) {
		meta.size = stat.size
		meta.mtimeMs = stat.mtimeMs
	}

	let raw = ''

	try {
		raw = fs.readFileSync(file, 'utf8')
	} catch (err) {
		meta.error = errorMessage(err)
		return finalizeMeta(meta)
	}

	for (const line of raw.split('\n')) {
		if (!line) continue

		let record: RawRecord

		try {
			record = JSON.parse(line)
		} catch {
			continue
		}

		applyMetaRecord(meta, record)
	}

	return finalizeMeta(meta)
}

function isValidFileIn(dir: string, name: string): boolean {
	if (!name || name !== path.basename(name)) return false
	try {
		return fs.statSync(path.join(dir, name)).isFile()
	} catch {
		return false
	}
}

function addMedia(ctx: ParseContext, source: unknown, title?: unknown): MediaItem | null {
	if (!source || typeof source !== 'object') return null
	const src = source as Record<string, any>
	const id = `m${++ctx.seq}`
	const mediaType = String(src.media_type || 'application/octet-stream')

	if (src.type === 'base64' && typeof src.data === 'string') {
		const isImage = mediaType.startsWith('image/')
		const name = title
			? String(title)
			: isImage
				? `Изображение ${id}`
				: mediaType === 'application/pdf'
					? `Документ ${id}.pdf`
					: `Файл ${id}`
		const entry: StoredMediaEntry = {
			id,
			kind: isImage ? 'image' : 'document',
			mediaType,
			base64: src.data,
			name,
			size: Math.floor((src.data.length * 3) / 4),
		}
		ctx.media.set(id, entry)
		return { id, type: entry.kind, mediaType, name, size: entry.size }
	}

	if (src.type === 'text' && typeof src.data === 'string') {
		const name = title ? String(title) : `Документ ${id}`
		const entry: StoredMediaEntry = {
			id,
			kind: 'document',
			mediaType,
			text: src.data,
			name,
			size: Buffer.byteLength(src.data),
		}
		ctx.media.set(id, entry)
		return { id, type: 'document', mediaType, name, size: entry.size }
	}

	if (src.type === 'url' && src.url) {
		return { type: 'link', url: String(src.url), name: title ? String(title) : '' }
	}

	return null
}

function normalizeToolResult(block: RawRecord, record: RawRecord, ctx: ParseContext): ToolResult {
	const result: ToolResult = {
		uuid: record.uuid || null,
		ts: record.timestamp || null,
		isError: Boolean(block.is_error),
		text: '',
		media: [],
	}
	const content = block.content

	if (typeof content === 'string') {
		result.text = content
	} else if (Array.isArray(content)) {
		const texts: string[] = []

		for (const part of content) {
			if (!part || typeof part !== 'object') continue
			if (part.type === 'text') {
				texts.push(String(part.text ?? ''))
			} else if (part.type === 'image') {
				const media = addMedia(ctx, part.source)
				if (media) result.media.push(media)
			} else if (part.type === 'document') {
				const media = addMedia(ctx, part.source, part.title || part.name)
				if (media) result.media.push(media)
			} else if (part.type === 'tool_reference') {
				texts.push(`[инструмент: ${part.tool_name || '?'}]`)
			} else {
				texts.push(`[${part.type}]`)
			}
		}

		result.text = texts.join('\n')
	} else if (content != null) {
		result.text = String(content)
	}

	const match = result.text.match(PERSISTED_RE)
	if (match) {
		const file = path.basename(match[2].trim())
		result.persisted = {
			file,
			sizeLabel: match[1],
			available: isValidFileIn(ctx.toolResultsDir, file),
		}
	} else if (
		record.toolUseResult &&
		typeof record.toolUseResult === 'object' &&
		record.toolUseResult.persistedOutputPath
	) {
		const file = path.basename(String(record.toolUseResult.persistedOutputPath))
		if (isValidFileIn(ctx.toolResultsDir, file)) {
			result.persisted = {
				file,
				sizeLabel: formatBytes(record.toolUseResult.persistedOutputSize || 0),
				available: true,
			}
		}
	}
	return result
}

function userSubtype(text: unknown): UserSubtype | undefined {
	const t = String(text || '').trimStart()
	if (/^<command-(?:name|message)>/.test(t)) return 'command'
	if (/^<local-command-stdout>/.test(t)) return 'stdout'
	if (t === '[Request interrupted by user]') return 'interrupt'
	return undefined
}

function handleUserRecord(
	record: RawRecord,
	items: TimelineItem[],
	toolsById: Map<string, ToolItem>,
	ctx: ParseContext,
): void {
	if (record.isMeta) return
	const content = record?.message?.content
	const ts = record.timestamp || null
	const uuid = record.uuid || null

	if (typeof content === 'string') {
		if (content.trim()) {
			const item: UserItem = { kind: 'user', uuid, ts, text: content }
			const subtype = userSubtype(content)
			if (subtype) item.subtype = subtype
			items.push(item)
		}
		return
	}

	if (!Array.isArray(content)) return
	const textParts: string[] = []
	const media: MediaItem[] = []
	const results: RawRecord[] = []

	for (const block of content) {
		if (!block || typeof block !== 'object') continue
		if (block.type === 'text') {
			if (typeof block.text === 'string' && block.text.trim()) textParts.push(block.text)
		} else if (block.type === 'image') {
			const ref = addMedia(ctx, block.source)
			if (ref) media.push(ref)
		} else if (block.type === 'document') {
			const ref = addMedia(ctx, block.source, block.title || block.name)
			if (ref) media.push(ref)
		} else if (block.type === 'tool_result') {
			results.push(block as RawRecord)
		}
	}

	if (textParts.length || media.length) {
		const text = textParts.join('\n')
		const item: UserItem = { kind: 'user', uuid, ts, text, media }

		if (text) {
			const subtype = userSubtype(text)
			if (subtype) item.subtype = subtype
		}

		items.push(item)
	}

	for (const block of results) {
		const toolUseId = block.tool_use_id ? String(block.tool_use_id) : null
		const tool = toolUseId ? toolsById.get(toolUseId) : undefined
		const result = normalizeToolResult(block, record, ctx)

		if (tool) {
			tool.result = result
		} else {
			const orphan: OrphanResultItem = {
				kind: 'orphan_result',
				uuid,
				ts,
				toolUseId,
				result,
			}
			items.push(orphan)
		}
	}
}

function handleAssistantRecord(
	record: RawRecord,
	items: TimelineItem[],
	toolsById: Map<string, ToolItem>,
): void {
	const ts = record.timestamp || null
	const uuid = record.uuid || null
	const message = record.message
	const model = message?.model ? String(message.model) : null
	const turnId = message?.id ? String(message.id) : null
	const content = message?.content

	if (!Array.isArray(content)) return

	for (const block of content) {
		if (!block || typeof block !== 'object') continue
		if (block.type === 'text') {
			if (typeof block.text === 'string' && block.text.trim()) {
				items.push({ kind: 'assistant', uuid, ts, model, turnId, text: block.text })
			}
		} else if (block.type === 'thinking') {
			const text = typeof block.thinking === 'string' ? block.thinking : ''
			if (text.trim()) items.push({ kind: 'thinking', uuid, ts, turnId, text })
		} else if (block.type === 'tool_use') {
			const item: ToolItem = {
				kind: 'tool',
				uuid,
				ts,
				turnId,
				id: block.id ? String(block.id) : `tool-${items.length}`,
				name: block.name || 'Tool',
				input: block.input && typeof block.input === 'object' ? (block.input as Record<string, unknown>) : {},
				result: null,
			}
			items.push(item)
			toolsById.set(item.id, item)
		}
	}
}

function handleSystemRecord(record: RawRecord, items: TimelineItem[]): void {
	const ts = record.timestamp || null
	const uuid = record.uuid || null

	if (record.subtype === 'compact_boundary') {
		const cm = record.compactMetadata || {}
		items.push({
			kind: 'compact',
			uuid,
			ts,
			text: typeof record.content === 'string' && record.content ? record.content : 'Контекст сжат',
			preTokens: typeof cm.preTokens === 'number' ? cm.preTokens : null,
			postTokens: typeof cm.postTokens === 'number' ? cm.postTokens : null,
			trigger: cm.trigger || null,
		})
	} else if (record.subtype === 'local_command') {
		items.push({
			kind: 'system',
			uuid,
			ts,
			subtype: 'local_command',
			text: typeof record.content === 'string' ? record.content : '',
			command: record.commandRun?.command || null,
			args: record.commandRun?.args || '',
		})
	} else if (record.subtype === 'informational') {
		if (record.content) {
			items.push({
				kind: 'system',
				uuid,
				ts,
				subtype: 'informational',
				text: String(record.content),
			})
		}
	}
}

function parseSessionFile(root: ArchiveRoot, id: string, file: string, stat: fs.Stats): ParsedSession {
	const meta = newMeta(id)
	meta.size = stat.size
	meta.mtimeMs = stat.mtimeMs

	const ctx: ParseContext = {
		seq: 0,
		media: new Map<string, StoredMediaEntry>(),
		toolResultsDir: path.join(root.path, id, 'tool-results'),
	}
	const items: TimelineItem[] = []
	const toolsById = new Map<string, ToolItem>()
	const raw = fs.readFileSync(file, 'utf8')

	for (const line of raw.split('\n')) {
		if (!line) continue

		let record: RawRecord

		try {
			record = JSON.parse(line)
		} catch {
			continue
		}

		applyMetaRecord(meta, record)
		if (record.type === 'user') handleUserRecord(record, items, toolsById, ctx)
		else if (record.type === 'assistant') handleAssistantRecord(record, items, toolsById)
		else if (record.type === 'system') handleSystemRecord(record, items)
	}

	finalizeMeta(meta)
	return { meta, items, media: ctx.media }
}

function readMemory(rootPath: string): MemoryFile[] {
	const dir = path.join(rootPath, 'memory')
	let entries: fs.Dirent[] = []

	try {
		entries = fs.readdirSync(dir, { withFileTypes: true })
	} catch {
		return []
	}

	const files: MemoryFile[] = []

	for (const entry of entries) {
		if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.md')) continue

		try {
			const file = path.join(dir, entry.name)
			const stat = fs.statSync(file)
			if (stat.size > 2 * 1024 * 1024) continue
			const content = fs.readFileSync(file, 'utf8')
			files.push({ name: entry.name, size: stat.size, content })
		} catch {
			continue
		}
	}

	files.sort((a, b) => {
		if (a.name === 'MEMORY.md') return -1
		if (b.name === 'MEMORY.md') return 1
		return a.name.localeCompare(b.name, 'ru')
	})

	return files
}

function inputToText(value: unknown): string {
	if (value == null) return ''
	if (typeof value === 'string') return value
	if (typeof value === 'number' || typeof value === 'boolean') return String(value)
	if (Array.isArray(value)) return value.map(inputToText).filter(Boolean).join('\n')
	if (typeof value === 'object') return Object.values(value).map(inputToText).filter(Boolean).join('\n')
	return ''
}

function searchableChunks(record: unknown): SearchChunk[] {
	const chunks: SearchChunk[] = []
	if (!record || typeof record !== 'object') return chunks

	const rec = record as RawRecord

	if (rec.type === 'user') {
		if (rec.isMeta) return chunks
		const content = rec.message?.content
		if (typeof content === 'string') {
			if (content.trim()) chunks.push({ kind: 'user', text: content })
		} else if (Array.isArray(content)) {
			for (const block of content) {
				if (!block || typeof block !== 'object') continue
				if (block.type === 'text' && block.text) {
					chunks.push({ kind: 'user', text: String(block.text) })
				} else if (block.type === 'tool_result') {
					let text = ''
					if (typeof block.content === 'string') text = block.content
					else if (Array.isArray(block.content)) {
						text = block.content
							.filter((part: RawRecord) => part && part.type === 'text')
							.map((part: RawRecord) => part.text)
							.join('\n')
					}
					if (text)
						chunks.push({
							kind: 'result',
							text,
							toolUseId: block.tool_use_id ? String(block.tool_use_id) : null,
						})
				}
			}
		}
	} else if (rec.type === 'assistant') {
		const content = rec.message?.content
		if (Array.isArray(content)) {
			for (const block of content) {
				if (!block || typeof block !== 'object') continue
				if (block.type === 'text' && block.text) {
					chunks.push({ kind: 'assistant', text: String(block.text) })
				} else if (block.type === 'thinking' && block.thinking) {
					chunks.push({ kind: 'thinking', text: String(block.thinking) })
				} else if (block.type === 'tool_use') {
					const toolName = block.name ? String(block.name) : ''
					chunks.push({
						kind: 'tool',
						text: `${toolName}\n${inputToText(block.input)}`,
						toolUseId: block.id ? String(block.id) : null,
						toolName,
					})
				}
			}
		}
	} else if (rec.type === 'system') {
		if (
			typeof rec.content === 'string' &&
			rec.content &&
			(rec.subtype === 'local_command' ||
				rec.subtype === 'compact_boundary' ||
				rec.subtype === 'informational')
		) {
			chunks.push({ kind: 'system', text: rec.content })
		}
	}

	return chunks
}

export class Store {
	roots: ArchiveRoot[]
	byId: Map<string, ArchiveRoot>
	sessionCache: Map<string, SessionCacheEntry>

	constructor(rootPaths: string[]) {
		this.roots = []
		this.byId = new Map()
		this.sessionCache = new Map()

		const used = new Set<string>()

		for (const abs of rootPaths) {
			const base = path.basename(abs)
			const slug = base.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'root'
			let id = slug
			let n = 2

			while (used.has(id)) id = `${slug}-${n++}`
			used.add(id)

			const root: ArchiveRoot = {
				id,
				name: base,
				path: abs,
				sessions: [],
				sessionsById: new Map(),
				memory: [],
				scannedAt: 0,
			}
			this.roots.push(root)
			this.byId.set(id, root)
		}
	}

	scanAll(): this {
		for (const root of this.roots) this.scanRoot(root.id)
		return this
	}

	scanRoot(rootId: string): ArchiveRoot {
		const root = this.requireRoot(rootId)
		const sessions: SessionMeta[] = []
		const sessionsById = new Map<string, SessionMeta>()
		let entries: fs.Dirent[] = []

		try {
			entries = fs.readdirSync(root.path, { withFileTypes: true })
		} catch {
			entries = []
		}

		for (const entry of entries) {
			if (!entry.isFile() || !entry.name.endsWith('.jsonl')) continue

			const id = entry.name.slice(0, -'.jsonl'.length)
			if (!SESSION_ID_RE.test(id)) continue

			const file = path.join(root.path, entry.name)
			let meta: SessionMeta

			try {
				meta = scanSessionMeta(file, id)
			} catch (err) {
				meta = finalizeMeta(newMeta(id))
				meta.error = errorMessage(err)
			}

			sessions.push(meta)
			sessionsById.set(id, meta)
		}

		sessions.sort((a, b) => {
			const ta = Date.parse(a.endedAt || '') || a.mtimeMs || 0
			const tb = Date.parse(b.endedAt || '') || b.mtimeMs || 0
			return tb - ta
		})

		root.sessions = sessions
		root.sessionsById = sessionsById
		root.memory = readMemory(root.path)
		root.scannedAt = Date.now()

		for (const key of [...this.sessionCache.keys()]) {
			if (key.startsWith(`${root.id}\u0000`)) this.sessionCache.delete(key)
		}

		return root
	}

	rescanRoot(rootId: string): ArchiveRoot {
		return this.scanRoot(rootId)
	}

	getRoot(rootId: string): ArchiveRoot | null {
		return this.byId.get(String(rootId)) || null
	}

	requireRoot(rootId: string): ArchiveRoot {
		const root = this.getRoot(rootId)
		if (!root) throw httpError(404, 'Хранилище не найдено')
		return root
	}

	ensureScanned(root: ArchiveRoot): void {
		if (!root.scannedAt) this.scanRoot(root.id)
	}

	rootSummary(root: ArchiveRoot): RootSummary {
		return {
			id: root.id,
			name: root.name,
			path: root.path,
			sessionCount: root.sessions.length,
			memoryCount: root.memory.length,
		}
	}

	getState(): RootState {
		const roots = this.roots.map((root) => this.rootSummary(root))
		let defaultRoot = roots[0]?.id || null
		let best = ''

		for (const root of this.roots) {
			const latest = root.sessions[0]?.endedAt || ''

			if (!best || latest > best) {
				best = latest
				defaultRoot = root.id
			}
		}

		return { roots, defaultRoot }
	}

	getSessions(rootId: string): RootData {
		const root = this.requireRoot(rootId)
		this.ensureScanned(root)
		return {
			root: { id: root.id, name: root.name, path: root.path },
			sessions: root.sessions,
			memory: root.memory,
		}
	}

	getSession(rootId: string, sessionId: string): Omit<ParsedSession, 'media'> {
		const data = this.getParsed(rootId, sessionId)
		return { meta: data.meta, items: data.items }
	}

	getParsed(rootId: string, sessionId: string): ParsedSession {
		const root = this.requireRoot(rootId)
		const id = String(sessionId || '')
		if (!SESSION_ID_RE.test(id)) throw httpError(404, 'Сессия не найдена')

		const file = path.join(root.path, `${id}.jsonl`)
		let stat: fs.Stats

		try {
			stat = fs.statSync(file)
		} catch {
			throw httpError(404, 'Сессия не найдена')
		}

		if (!stat.isFile()) throw httpError(404, 'Сессия не найдена')

		const key = `${root.id}\u0000${id}`
		const cached = this.sessionCache.get(key)

		if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
			this.sessionCache.delete(key)
			this.sessionCache.set(key, cached)
			return cached.data
		}

		const parsed = parseSessionFile(root, id, file, stat)
		const data: ParsedSession = {
			meta: parsed.meta,
			items: parsed.items,
			media: parsed.media,
		}

		this.sessionCache.delete(key)
		this.sessionCache.set(key, { mtimeMs: stat.mtimeMs, size: stat.size, data })

		while (this.sessionCache.size > MAX_SESSION_CACHE) {
			const oldest = this.sessionCache.keys().next().value
			if (oldest !== undefined) this.sessionCache.delete(oldest)
		}

		return data
	}

	getMedia(rootId: string, sessionId: string, mediaId: string): StoredMediaEntry | null {
		if (!/^m\d+$/.test(String(mediaId || ''))) return null
		const data = this.getParsed(rootId, sessionId)
		return data.media.get(mediaId) || null
	}

	getRawFile(rootId: string, sessionId: string): { file: string; sessionId: string } {
		const root = this.requireRoot(rootId)
		const id = String(sessionId || '')
		if (!SESSION_ID_RE.test(id)) throw httpError(404, 'Сессия не найдена')

		const file = path.join(root.path, `${id}.jsonl`)

		try {
			if (!fs.statSync(file).isFile()) throw new Error('not a file')
		} catch {
			throw httpError(404, 'Сессия не найдена')
		}

		return { file, sessionId: id }
	}

	getToolFile(rootId: string, sessionId: string, name: string): { file: string; fileName: string } {
		const root = this.requireRoot(rootId)
		const id = String(sessionId || '')
		if (!SESSION_ID_RE.test(id)) throw httpError(404, 'Сессия не найдена')

		const fileName = String(name || '')
		if (
			!fileName ||
			fileName !== path.basename(fileName) ||
			fileName.includes('/') ||
			fileName.includes('\\')
		) {
			throw httpError(400, 'Некорректное имя файла')
		}
		const dir = path.join(root.path, id, 'tool-results')
		const file = path.join(dir, fileName)

		try {
			if (!fs.statSync(file).isFile()) throw new Error('not a file')
		} catch {
			throw httpError(404, 'Файл вывода не найден')
		}

		return { file, fileName }
	}

	search({ query, scope = 'all', limit = 300, perSession = 8 }: SearchOptions = {}): SearchResponse {
		const startedAt = Date.now()
		const rawQuery = String(query ?? '').trim()
		const q = squash(rawQuery).toLowerCase()
		const result: SearchResponse = {
			query: rawQuery,
			scope: scope || 'all',
			hits: [],
			totalMatches: 0,
			sessionsMatched: 0,
			truncated: false,
			elapsedMs: 0,
		}

		if (q.length < 2) {
			result.tooShort = true
			return result
		}

		const maxHits = Math.min(Math.max(Number(limit) || 300, 1), 1000)
		const maxPerSession = Math.min(Math.max(Number(perSession) || 8, 1), 50)
		const roots = scope && scope !== 'all' ? [this.requireRoot(scope)] : this.roots
		let stop = false

		for (const root of roots) {
			if (stop) break
			this.ensureScanned(root)

			for (const session of root.sessions) {
				if (stop) break

				let raw: string

				try {
					raw = fs.readFileSync(path.join(root.path, `${session.id}.jsonl`), 'utf8')
				} catch {
					continue
				}

				const toolNames = new Map<string, string>()
				let sessionHits = 0

				for (const line of raw.split('\n')) {
					if (!line || stop) continue

					let record: RawRecord

					try {
						record = JSON.parse(line)
					} catch {
						continue
					}

					if (record.type === 'assistant' && Array.isArray(record.message?.content)) {
						for (const block of record.message.content) {
							if (block && block.type === 'tool_use' && block.id)
								toolNames.set(String(block.id), block.name || '')
						}
					}

					for (const chunk of searchableChunks(record)) {
						const norm = squash(chunk.text)
						if (!norm) continue

						const lower = norm.toLowerCase()
						const idx = lower.indexOf(q)
						if (idx === -1) continue

						let occurrences = 0
						let pos = idx

						while (pos !== -1) {
							occurrences += 1
							pos = lower.indexOf(q, pos + q.length)
						}

						result.totalMatches += occurrences
						if (sessionHits >= maxPerSession) continue

						if (result.hits.length >= maxHits) {
							result.truncated = true
							stop = true
							break
						}

						sessionHits += 1
						const before = norm.slice(Math.max(0, idx - 90), idx)
						const after = norm.slice(idx + q.length, idx + q.length + 160)

						result.hits.push({
							root: root.id,
							sessionId: session.id,
							sessionTitle: session.title,
							sessionEndedAt: session.endedAt,
							uuid: record.uuid || null,
							toolUseId: chunk.toolUseId || null,
							kind: chunk.kind,
							toolName: chunk.toolUseId
								? toolNames.get(chunk.toolUseId) || chunk.toolName || null
								: chunk.toolName || null,
							ts: record.timestamp || null,
							before: (idx > 90 ? '…' : '') + before,
							match: norm.slice(idx, idx + q.length),
							after: after + (idx + q.length + 160 < norm.length ? '…' : ''),
						})
					}
				}
				if (sessionHits > 0) result.sessionsMatched += 1
			}
		}

		result.elapsedMs = Date.now() - startedAt
		return result
	}
}
