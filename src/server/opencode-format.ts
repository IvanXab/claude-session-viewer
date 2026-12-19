import crypto from 'node:crypto'

export const DEFAULT_OPENCODE_MODEL_SPEC = 'opencode-go/deepseek-v4.1-flash#max'

const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
const nf = new Intl.NumberFormat('ru-RU')

const TOOL_NAME_MAP: Record<string, string> = {
	Bash: 'shell',
	Read: 'read',
	Write: 'write',
	Edit: 'edit',
	Glob: 'glob',
	Grep: 'grep',
	WebFetch: 'webfetch',
	WebSearch: 'websearch',
	AskUserQuestion: 'question',
	Skill: 'skill',
	Task: 'task',
}

export interface OpenCodeModel {
	id: string
	providerID: string
	variant?: string
}

export interface OpenCodeConvertOptions {
	rootId?: unknown
	directory?: unknown
	model?: unknown
	projectID?: unknown
}

export type OpenCodeMessage = Record<string, any>

interface TokenUsage {
	input: number
	output: number
	reasoning: number
	cache: { read: number; write: number }
}

export interface OpenCodeSessionInfo {
	id: string
	projectID: string
	model: OpenCodeModel
	cost: number
	tokens: TokenUsage
	outcome: string
	time: { created: number; updated: number; idle: number }
	title: string
	location: { directory: string }
}

export interface OpenCodeExportPayload {
	info: OpenCodeSessionInfo
	messages: OpenCodeMessage[]
}

interface MediaRef {
	id?: string
	type?: string
	mediaType?: string
	name?: string
	size?: number
}

interface StoredMedia {
	base64?: string
	text?: string
	mediaType?: string
	name?: string
}

interface MessageGroup {
	key: string
	blocks: OpenCodeMessage[]
	created: number
	completed: number
	hasTool: boolean
}

function sha256(...parts: string[]): Buffer {
	return crypto.createHash('sha256').update(parts.join('\u0000')).digest()
}

function hashHex(parts: string[], length: number): string {
	return sha256(...parts)
		.toString('hex')
		.slice(0, length)
}

function hashBase62(parts: string[], length: number): string {
	const digest = sha256(...parts)
	let n = BigInt('0x' + digest.toString('hex')) % 62n ** BigInt(length)
	let out = ''
	for (let i = 0; i < length; i += 1) {
		out = BASE62[Number(n % 62n)] + out
		n /= 62n
	}
	return out
}

export function openCodeSessionId(rootId: unknown, sessionId: unknown): string {
	return `ses_${hashBase62(['claude-code-viewer', 'opencode-session', String(rootId ?? ''), String(sessionId ?? '')], 26)}`
}

export function parseOpenCodeModel(input: unknown): OpenCodeModel {
	if (input && typeof input === 'object' && 'id' in input && 'providerID' in input) {
		const obj = input as Record<string, unknown>
		if (obj.id && obj.providerID) {
			const out: OpenCodeModel = {
				id: String(obj.id),
				providerID: String(obj.providerID),
			}
			if (obj.variant) out.variant = String(obj.variant)
			return out
		}
	}
	let spec =
		String(input ?? DEFAULT_OPENCODE_MODEL_SPEC).trim() || DEFAULT_OPENCODE_MODEL_SPEC
	let variant = ''
	const hashIdx = spec.lastIndexOf('#')
	if (hashIdx > 0) {
		variant = spec.slice(hashIdx + 1).trim()
		spec = spec.slice(0, hashIdx).trim()
	}
	const slash = spec.indexOf('/')
	if (slash <= 0 || slash === spec.length - 1) {
		if (spec !== DEFAULT_OPENCODE_MODEL_SPEC)
			return parseOpenCodeModel(DEFAULT_OPENCODE_MODEL_SPEC)
		spec = 'opencode-go/deepseek-v4.1-flash'
		if (!variant) variant = 'max'
	}
	const model: OpenCodeModel = {
		id: spec.slice(slash + 1).trim(),
		providerID: spec.slice(0, slash).trim(),
	}
	if (variant) model.variant = variant
	return model
}

export function formatOpenCodeModel(input: unknown): string {
	const m = parseOpenCodeModel(input)
	return `${m.providerID}/${m.id}${m.variant ? '#' + m.variant : ''}`
}

function toMs(value: unknown): number | null {
	if (value == null) return null
	if (typeof value === 'number') return Number.isFinite(value) ? value : null
	const ms = Date.parse(String(value))
	return Number.isFinite(ms) ? ms : null
}

function firstMatch(text: unknown, re: RegExp): string {
	const m = String(text ?? '').match(re)
	return m ? m[1] : ''
}

function formatBytes(n: unknown): string {
	const v = Number(n) || 0
	if (v < 1024) return `${v} Б`
	if (v < 1024 * 1024) return `${(v / 1024).toFixed(1).replace('.', ',')} КБ`
	return `${(v / (1024 * 1024)).toFixed(1).replace('.', ',')} МБ`
}

function stripLocalTags(text: unknown): string {
	return String(text ?? '')
		.replace(
			/<\/?(?:local-command-stdout|local-command-caveat|command-name|command-message|command-args)>/g,
			'',
		)
		.trim()
}

function cleanUserText(text: unknown): string {
	return String(text ?? '')
		.replace(/<\/?pasted_content[^>]*>/g, '')
		.replace(/\r\n?/g, '\n')
		.trim()
}

function mediaNotes(media: unknown): string {
	if (!Array.isArray(media) || !media.length) return ''
	const lines: string[] = []
	for (const value of media) {
		if (!value || typeof value !== 'object') continue
		const m = value as MediaRef
		if (m.type === 'link') continue
		const bits = [m.type === 'image' ? 'изображение' : 'файл']
		if (m.mediaType) bits.push(String(m.mediaType))
		if (m.size) bits.push(formatBytes(m.size))
		lines.push(`[Вложение: ${bits.join(', ')}${m.name ? ` — ${m.name}` : ''}]`)
	}
	return lines.join('\n')
}

function mapToolName(name: unknown): string {
	const raw = String(name || 'tool')
	if (TOOL_NAME_MAP[raw]) return TOOL_NAME_MAP[raw]
	return raw.replace(/[^A-Za-z0-9_.-]+/g, '_').slice(0, 64) || 'tool'
}

function mapToolInput(name: unknown, input: unknown): Record<string, unknown> {
	const inp = (input && typeof input === 'object' ? input : {}) as Record<string, any>
	switch (name) {
		case 'Bash':
			return { command: String(inp.command ?? '') }
		case 'Read': {
			const out: Record<string, unknown> = { path: String(inp.file_path ?? '') }
			if (inp.offset != null && inp.offset !== '')
				out.offset = Number(inp.offset) || inp.offset
			if (inp.limit != null && inp.limit !== '')
				out.limit = Number(inp.limit) || inp.limit
			return out
		}
		case 'Write':
			return { path: String(inp.file_path ?? ''), content: String(inp.content ?? '') }
		case 'Edit': {
			const out: Record<string, unknown> = {
				path: String(inp.file_path ?? ''),
				oldString: String(inp.old_string ?? ''),
				newString: String(inp.new_string ?? ''),
			}
			if (inp.replace_all) out.replaceAll = true
			return out
		}
		case 'Glob': {
			const out: Record<string, unknown> = { pattern: String(inp.pattern ?? '') }
			if (inp.path) out.path = String(inp.path)
			return out
		}
		case 'Grep': {
			const out: Record<string, unknown> = { pattern: String(inp.pattern ?? '') }
			if (inp.path) out.path = String(inp.path)
			if (inp.glob) out.include = String(inp.glob)
			if (inp.case_sensitive === true) out.caseSensitive = true
			if (inp.head_limit != null) out.limit = Number(inp.head_limit) || inp.head_limit
			return out
		}
		case 'WebFetch':
			return { url: String(inp.url ?? ''), format: 'markdown' }
		case 'WebSearch':
			return { query: String(inp.query ?? '') }
		case 'AskUserQuestion':
			return { questions: Array.isArray(inp.questions) ? inp.questions : [] }
		case 'Skill':
			return { id: String(inp.skill ?? inp.name ?? '') }
		default:
			return inp
	}
}

export function convertSessionToOpenCode(
	parsed: unknown,
	options: OpenCodeConvertOptions = {},
): OpenCodeExportPayload {
	const parsedInput = (parsed && typeof parsed === 'object' ? parsed : {}) as {
		meta?: Record<string, any>
		items?: unknown[]
		media?: Map<string, StoredMedia>
	}
	const meta = parsedInput.meta || {}
	const items = Array.isArray(parsedInput.items) ? parsedInput.items : []
	const media: Map<string, StoredMedia> =
		parsedInput.media instanceof Map ? parsedInput.media : new Map()
	const rootId = String(options.rootId ?? '')
	const directory = String(options.directory ?? meta.cwd ?? '')
	const model = parseOpenCodeModel(options.model)
	const sessionId = openCodeSessionId(rootId, meta.id || '')

	const messages: OpenCodeMessage[] = []
	let msgSeq = 0
	let blockSeq = 0
	let callSeq = 0
	let responseSeq = 0

	const nextMsgId = () =>
		`msg_${hashBase62(['claude-code-viewer', sessionId, 'message', String(msgSeq++)], 26)}`
	const zeroTokens = (): TokenUsage => ({
		input: 0,
		output: 0,
		reasoning: 0,
		cache: { read: 0, write: 0 },
	})

	const startMs =
		toMs(meta.startedAt) ??
		toMs(meta.endedAt) ??
		(Number.isFinite(Number(meta.mtimeMs)) ? Number(meta.mtimeMs) : Date.now())
	let clock = startMs
	const nextTime = (value: unknown) => {
		const ms = toMs(value)
		if (ms != null) {
			clock = Math.max(clock, ms)
			return ms
		}
		clock += 1
		return clock
	}

	function nextNativeId(prefix: string, ...parts: unknown[]): string {
		blockSeq += 1
		return `${prefix}_${hashHex([sessionId, prefix, String(blockSeq), ...parts.map((p) => String(p ?? ''))], 32)}`
	}

	function pushSynthetic(description: unknown, text: unknown, created: number) {
		const desc = String(description || 'Системное сообщение')
		messages.push({
			id: nextMsgId(),
			metadata: { source: 'claude-code-export' },
			time: { created },
			text: String(text || desc),
			description: desc,
			type: 'synthetic',
		})
	}

	function reasoningBlock(item: Record<string, any>, ms: number): OpenCodeMessage {
		return {
			type: 'reasoning',
			text: String(item.text ?? ''),
			native: {
				itemId: nextNativeId('rs', item.uuid, ms),
				reasoningEncryptedContent: null,
			},
			time: { created: ms, completed: ms + 1 },
		}
	}

	function textBlock(item: Record<string, any>, ms: number): OpenCodeMessage {
		return {
			type: 'text',
			text: String(item.text ?? ''),
			native: { itemId: nextNativeId('txt', item.uuid, ms) },
		}
	}

	function toolBlock(item: Record<string, any>, ms: number): OpenCodeMessage {
		callSeq += 1
		const res = (item.result || null) as Record<string, any> | null
		const resultMs = res ? toMs(res.ts) : null
		const completed = Math.max(ms + 1, resultMs ?? ms + 1)
		const toolId = `call_${hashHex([sessionId, 'call', String(callSeq), item.id ?? ''], 24)}`
		const name = mapToolName(item.name)
		const input = mapToolInput(item.name, item.input)
		const base = {
			type: 'tool',
			id: toolId,
			name,
			executed: false,
			native: { itemId: `fc_${hashHex([sessionId, 'fc', toolId], 32)}` },
		}
		let state: Record<string, any>
		if (!res || res.isError) {
			const message = res
				? String(res.text || '').trim() || 'Ошибка инструмента'
				: 'Результат инструмента не записан'
			state = {
				status: 'error',
				input,
				error: { type: 'unknown', message },
			}
		} else {
			const content: OpenCodeMessage[] = []
			const text = String(res.text ?? '')
			if (text) content.push({ type: 'text', text })
			else if (
				name === 'read' &&
				((res.media || []) as MediaRef[]).some((m) => m && m.type === 'image')
			) {
				content.push({ type: 'text', text: 'Image read successfully' })
			}
			for (const ref of (res.media || []) as MediaRef[]) {
				if (!ref || ref.type === 'link') continue
				const entry = media.get(ref.id || '')
				if (!entry) {
					if (ref.mediaType)
						content.push({
							type: 'text',
							text: `[Вложение: ${ref.name || ref.mediaType}]`,
						})
					continue
				}
				if (
					entry.base64 &&
					entry.mediaType &&
					(String(entry.mediaType).startsWith('image/') ||
						entry.mediaType === 'application/pdf')
				) {
					content.push({
						type: 'file',
						uri: `data:${entry.mediaType};base64,${entry.base64}`,
						mime: entry.mediaType,
					})
				} else if (typeof entry.text === 'string') {
					content.push({
						type: 'text',
						text: `[Документ: ${entry.name || 'файл'}]\n${entry.text}`,
					})
				} else if (entry.mediaType) {
					content.push({
						type: 'text',
						text: `[Вложение: ${entry.name || entry.mediaType}]`,
					})
				}
			}
			if (!content.length) content.push({ type: 'text', text: '' })
			const metadata: { status: string; truncated: boolean; exit?: number } = {
				status: 'completed',
				truncated: false,
			}
			if (name === 'shell') metadata.exit = 0
			state = { status: 'completed', input, content, metadata }
		}
		return { ...base, state, time: { created: ms, ran: ms, completed } }
	}

	let group: MessageGroup | null = null

	function startGroup(key: string, ms: number): MessageGroup {
		return { key, blocks: [], created: ms, completed: ms, hasTool: false }
	}

	function flushGroup() {
		if (!group) return
		const g = group
		group = null
		if (!g.blocks.length) return
		responseSeq += 1
		const created = g.created
		const completed = Math.max(created, g.completed)
		messages.push({
			id: nextMsgId(),
			time: { created, completed },
			type: 'assistant',
			agent: 'build',
			model,
			finish: g.hasTool ? 'tool-calls' : 'stop',
			native: {
				responseId: `resp_${hashHex([sessionId, 'response', String(responseSeq)], 24)}`,
			},
			cost: 0,
			tokens: zeroTokens(),
			content: g.blocks,
		})
	}

	function pushUser(item: Record<string, any>, ms: number) {
		const raw = String(item.text ?? '')
		let text = cleanUserText(raw)
		if (item.subtype === 'command') {
			const rawName =
				firstMatch(raw, /<command-name>([\s\S]*?)<\/command-name>/) ||
				firstMatch(raw, /<command-message>([\s\S]*?)<\/command-message>/)
			const args = firstMatch(raw, /<command-args>([\s\S]*?)<\/command-args>/).trim()
			const rest = raw
				.replace(/<(command-name|command-message|command-args)>[\s\S]*?<\/\1>/g, '')
				.trim()
			const name = rawName
				? rawName.trim().startsWith('/')
					? rawName.trim()
					: `/${rawName.trim()}`
				: '/команда'
			text = [name, args].filter(Boolean).join(' ') + (rest ? `\n${rest}` : '')
		} else if (item.subtype === 'stdout') {
			pushSynthetic('Вывод локальной команды', stripLocalTags(raw) || raw, ms)
			return
		} else if (item.subtype === 'interrupt') {
			pushSynthetic('Прерывание', 'Запрос прерван пользователем', ms)
			return
		}
		const notes = mediaNotes(item.media)
		if (notes) text = text ? `${text}\n\n${notes}` : notes
		if (!text.trim()) return
		messages.push({
			id: nextMsgId(),
			time: { created: ms },
			text,
			files: [],
			type: 'user',
		})
	}

	function pushSystem(item: Record<string, any>, ms: number) {
		const raw = String(item.text ?? '')
		if (item.subtype === 'local_command') {
			const cmd = item.command ? `/${item.command}` : ''
			pushSynthetic(
				`Локальная команда${cmd ? ` ${cmd}` : ''}`,
				stripLocalTags(raw) || `Команда ${cmd || 'выполнена'}`,
				ms,
			)
		} else {
			pushSynthetic(
				'Системное уведомление',
				stripLocalTags(raw) || 'Системное уведомление',
				ms,
			)
		}
	}

	function pushCompact(item: Record<string, any>, ms: number) {
		let detail = 'Контекст сжат'
		if (item.preTokens != null || item.postTokens != null) {
			const pre = item.preTokens != null ? nf.format(item.preTokens) : '?'
			const post = item.postTokens != null ? nf.format(item.postTokens) : '?'
			detail += `: ${pre} → ${post} токенов`
		}
		if (item.trigger === 'auto') detail += ' · автоматически'
		else if (item.trigger === 'manual') detail += ' · вручную'
		pushSynthetic('Сжатие контекста', detail, ms)
	}

	items.forEach((value, idx) => {
		if (!value || typeof value !== 'object') return
		const item = value as Record<string, any>
		if (item.kind === 'thinking' || item.kind === 'assistant' || item.kind === 'tool') {
			const ms = nextTime(item.ts)
			const key = item.turnId || `item:${item.uuid || idx}`
			if (group && group.key !== key) flushGroup()
			const activeGroup = group ?? (group = startGroup(key, ms))
			activeGroup.created = Math.min(activeGroup.created, ms)
			if (item.kind === 'thinking') {
				if (String(item.text ?? '').trim())
					activeGroup.blocks.push(reasoningBlock(item, ms))
				activeGroup.completed = Math.max(activeGroup.completed, ms + 1)
			} else if (item.kind === 'assistant') {
				if (String(item.text ?? '').trim()) activeGroup.blocks.push(textBlock(item, ms))
				activeGroup.completed = Math.max(activeGroup.completed, ms)
			} else {
				const block = toolBlock(item, ms)
				activeGroup.blocks.push(block)
				activeGroup.hasTool = true
				activeGroup.completed = Math.max(activeGroup.completed, block.time.completed)
			}
			return
		}
		flushGroup()
		const ms = nextTime(item.ts)
		if (item.kind === 'user') pushUser(item, ms)
		else if (item.kind === 'system') pushSystem(item, ms)
		else if (item.kind === 'compact') pushCompact(item, ms)
		else if (item.kind === 'orphan_result') {
			const text = item.result?.text
			if (text) pushSynthetic('Результат инструмента', String(text), ms)
		}
	})
	flushGroup()

	const endMs = Math.max(toMs(meta.endedAt) ?? clock, clock, startMs)
	messages.push({
		id: nextMsgId(),
		time: { created: endMs },
		type: 'idle',
		outcome: 'succeeded',
	})

	const info: OpenCodeSessionInfo = {
		id: sessionId,
		projectID: String(options.projectID || '0'.repeat(40)),
		model,
		cost:
			typeof meta.costUSD === 'number' && Number.isFinite(meta.costUSD)
				? meta.costUSD
				: 0,
		tokens: zeroTokens(),
		outcome: 'succeeded',
		time: { created: startMs, updated: endMs, idle: endMs },
		title: String(meta.title || `Сессия ${String(meta.id || '').slice(0, 8)}`),
		location: { directory },
	}
	return { info, messages }
}
