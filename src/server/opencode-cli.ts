import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DEFAULT_OPENCODE_MODEL_SPEC } from './opencode-format.js'

export interface OpenCodeDetection {
	available: boolean
	bin: string | null
	version: string
}

export interface OpenCodeProject {
	id: string | null
	directory: string
}

export interface OpenCodeDirectorySuggestion {
	directory: string
	project: OpenCodeProject | null
}

export interface OpenCodeImportOptions {
	directory: string
	bin?: string
	env?: NodeJS.ProcessEnv
	timeoutMs?: number
	standalone?: boolean
}

export interface OpenCodeImportResult {
	status: 'imported' | 'exists'
	openCodeSessionId: string | null
}

interface DetectionCacheEntry {
	at: number
	key: string
	value: OpenCodeDetection
}

let detectionCache: DetectionCacheEntry | null = null

export function defaultOpenCodeModelSpec(env: NodeJS.ProcessEnv = process.env): string {
	return String(
		env.OPENCODE_MODEL || env.OPENCODE_IMPORT_MODEL || DEFAULT_OPENCODE_MODEL_SPEC,
	).trim()
}

export function resolveOpenCodeBin(
	env: NodeJS.ProcessEnv = process.env,
): { bin: string; version: string } | null {
	const candidates: string[] = []
	if (env.OPENCODE_BIN) candidates.push(env.OPENCODE_BIN)
	candidates.push('opencode')
	candidates.push(path.join(os.homedir(), '.opencode', 'bin', 'opencode'))
	for (const bin of candidates) {
		const res = spawnSync(bin, ['--version'], { encoding: 'utf8', timeout: 8000, env })
		if (!res.error && res.status === 0) {
			return {
				bin,
				version:
					String(res.stdout || '')
						.trim()
						.split('\n')[0] || '',
			}
		}
	}
	return null
}

export function detectOpenCode(
	env: NodeJS.ProcessEnv = process.env,
	{ force = false }: { force?: boolean } = {},
): OpenCodeDetection {
	if (
		!force &&
		detectionCache &&
		Date.now() - detectionCache.at < 15000 &&
		detectionCache.key === `${env.OPENCODE_BIN || ''}|${env.PATH || ''}`
	) {
		return detectionCache.value
	}
	const detected = resolveOpenCodeBin(env)
	const value: OpenCodeDetection = detected
		? { available: true, ...detected }
		: { available: false, bin: null, version: '' }
	detectionCache = {
		at: Date.now(),
		key: `${env.OPENCODE_BIN || ''}|${env.PATH || ''}`,
		value,
	}
	return value
}

export function listOpenCodeProjects(
	bin: string,
	env: NodeJS.ProcessEnv = process.env,
): OpenCodeProject[] {
	const res = spawnSync(bin, ['api', 'get', '/api/project'], {
		encoding: 'utf8',
		timeout: 15000,
		env,
	})
	if (res.error || res.status !== 0) return []
	try {
		const parsed: unknown = JSON.parse(res.stdout)
		if (!Array.isArray(parsed)) return []
		return (parsed as Array<Record<string, unknown>>)
			.map((p) => ({
				id: p.id ? String(p.id) : null,
				directory: String(p.canonical || p.worktree || ''),
			}))
			.filter((p) => p.directory)
	} catch {
		return []
	}
}

export function resolveProjectDirectory(
	cwd: unknown,
	projects: OpenCodeProject[] = [],
): OpenCodeProject | null {
	const target = path.resolve(String(cwd || ''))
	let best: OpenCodeProject | null = null
	for (const project of projects) {
		if (!project || !project.directory) continue
		const dir = path.resolve(project.directory)
		if (target === dir || target.startsWith(dir + path.sep)) {
			if (!best || dir.length > best.directory.length)
				best = { id: project.id || null, directory: dir }
		}
	}
	return best
}

export function findRepoRoot(dir: unknown): string | null {
	if (!dir) return null
	let cur = path.resolve(String(dir))
	while (true) {
		if (fs.existsSync(path.join(cur, '.git'))) return cur
		const parent = path.dirname(cur)
		if (parent === cur) return null
		cur = parent
	}
}

export function suggestOpenCodeDirectory({
	cwds = [],
	projects = [],
	fallback = null,
}: {
	cwds?: Array<string | null | undefined>
	projects?: OpenCodeProject[]
	fallback?: string | null
} = {}): OpenCodeDirectorySuggestion {
	const counts = new Map<string, number>()
	for (const cwd of cwds) {
		if (!cwd) continue
		const project = resolveProjectDirectory(cwd, projects)
		let dir = project?.directory || findRepoRoot(cwd) || path.resolve(String(cwd))
		try {
			if (!fs.statSync(dir).isDirectory()) continue
		} catch {
			continue
		}
		dir = path.resolve(dir)
		counts.set(dir, (counts.get(dir) || 0) + 1)
	}
	let bestDir: string | null = null
	let bestCount = -1
	for (const [dir, count] of counts) {
		if (count > bestCount) {
			bestDir = dir
			bestCount = count
		}
	}
	let directory =
		bestDir ||
		fallback ||
		projects.find((p) => p.directory)?.directory ||
		cwds.find(Boolean) ||
		os.homedir()
	directory = path.resolve(String(directory))
	const project =
		projects.find((p) => p.directory && path.resolve(p.directory) === directory) || null
	return {
		directory,
		project: project
			? { id: project.id || null, directory: path.resolve(project.directory) }
			: null,
	}
}

function cleanCliError(
	stderr: string,
	stdout: string,
	code: number | null,
	timedOut: boolean,
): string {
	if (timedOut) return 'OpenCode не ответил вовремя'
	const lines = `${stderr || ''}\n${stdout || ''}`
		.split('\n')
		.map((l) => l.trim())
		.filter((l) => l && !l.startsWith('at ') && !l.startsWith('at <anonymous>'))
	const line =
		lines.find((l) => /error/i.test(l)) ||
		lines[0] ||
		`opencode завершился с кодом ${code}`
	return line.replace(/^Error:\s*/i, '')
}

export function importOpenCodeSession(
	exportData: unknown,
	options: OpenCodeImportOptions,
): Promise<OpenCodeImportResult> {
	const {
		directory,
		bin = 'opencode',
		env = process.env,
		timeoutMs = 180000,
		standalone = false,
	} = options
	return new Promise<OpenCodeImportResult>((resolve, reject) => {
		let tmpDir: string | null = null
		let sessionFile = ''
		let settled = false
		const cleanup = () => {
			if (!tmpDir) return
			try {
				fs.rmSync(tmpDir, { recursive: true, force: true })
			} catch {}
		}
		const finishResolve = (value: OpenCodeImportResult) => {
			if (settled) return
			settled = true
			cleanup()
			resolve(value)
		}
		const finishReject = (err: unknown) => {
			if (settled) return
			settled = true
			cleanup()
			reject(err)
		}
		try {
			tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'session-viewer-opencode-'))
			sessionFile = path.join(tmpDir, 'session.json')
			fs.writeFileSync(sessionFile, JSON.stringify(exportData), { mode: 0o600 })
		} catch (err) {
			finishReject(err)
			return
		}
		const args = ['session', 'import', sessionFile, '--directory', directory]
		if (standalone) args.push('--standalone')
		let child
		try {
			child = spawn(bin, args, { env, stdio: ['ignore', 'pipe', 'pipe'] })
		} catch (err) {
			finishReject(err)
			return
		}
		let stdout = ''
		let stderr = ''
		let timedOut = false
		const timer = setTimeout(() => {
			timedOut = true
			try {
				child.kill('SIGKILL')
			} catch {}
		}, timeoutMs)
		child.stdout?.on('data', (chunk: Buffer) => {
			stdout += chunk.toString('utf8')
		})
		child.stderr?.on('data', (chunk: Buffer) => {
			stderr += chunk.toString('utf8')
		})
		child.on('error', (err: NodeJS.ErrnoException) => {
			clearTimeout(timer)
			if (err && err.code === 'ENOENT') {
				finishReject(new Error('OpenCode CLI не найден: ' + bin))
				return
			}
			finishReject(err)
		})
		child.on('close', (code) => {
			clearTimeout(timer)
			const combined = `${stdout}\n${stderr}`
			const imported = stdout.match(/Imported session:\s*(\S+)/)
			if (imported) {
				finishResolve({ status: 'imported', openCodeSessionId: imported[1] })
				return
			}
			if (/Session already exists/i.test(combined)) {
				const sessionId =
					(exportData as { info?: { id?: string } } | null)?.info?.id || null
				finishResolve({
					status: 'exists',
					openCodeSessionId: sessionId,
				})
				return
			}
			finishReject(new Error(cleanCliError(stderr, stdout, code, timedOut)))
		})
	})
}
