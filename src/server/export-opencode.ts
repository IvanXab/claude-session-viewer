#!/usr/bin/env node
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { Store, resolveRootPaths } from './store.js'
import type { ArchiveRoot, SessionMeta } from './store.js'
import {
	convertSessionToOpenCode,
	parseOpenCodeModel,
	formatOpenCodeModel,
} from './opencode-format.js'
import type { OpenCodeModel } from './opencode-format.js'
import {
	defaultOpenCodeModelSpec,
	detectOpenCode,
	importOpenCodeSession,
	listOpenCodeProjects,
	suggestOpenCodeDirectory,
} from './opencode-cli.js'
import type { OpenCodeProject } from './opencode-cli.js'

const HELP = [
	'Экспорт сессий Claude Code в OpenCode',
	'',
	'Использование:',
	'  node export-opencode.js --root <id|all> [опции]',
	'  node export-opencode.js --session <id> [опции]',
	'  node export-opencode.js --root <id> --dry-run --out <каталог> [опции]',
	'',
	'Опции:',
	'  --root <id|all>        Хранилище (по умолчанию все, если указан --session)',
	'  --session <id[,id]>    Сессии Claude (полный id или префикс; можно несколько)',
	'  --directory <путь>     Каталог проекта OpenCode (по умолчанию определяется',
	'                         по cwd сессий и списку проектов OpenCode)',
	'  --model <spec>         Модель для продолжения: provider/model#variant',
	'                         (по умолчанию opencode-go/deepseek-v4.1-flash#max)',
	'  --dry-run              Не импортировать, а сохранить JSON-файлы',
	'  --out <каталог>        Каталог для --dry-run (по умолчанию ./opencode-export)',
	'  --json                 Вывести итог в JSON',
	'  -h, --help             Эта справка',
	'',
	'Импорт вызывает установленный OpenCode CLI (opencode session import) и',
	'добавляет сессии в существующий проект OpenCode. Другие сессии не меняются;',
	'повторный запуск пропускает уже импортированные сессии.',
	'',
	'Примеры:',
	'  node export-opencode.js --root legalcrm-backup-2 --dry-run --out ./export',
	'  node export-opencode.js --root legalcrm-backup-1 --directory ~/Projects/Everyteka/legalcrm',
	'  node export-opencode.js --session 052a0e23-4a3f-4a7d-bf50-63a87b7b9325',
	'',
].join('\n')

interface ExportCliOptions {
	roots: string[]
	sessions: string[]
	directory: string
	model: string
	dryRun: boolean
	out: string
	json: boolean
	help: boolean
	paths: string[]
}

interface SelectedSession {
	root: ArchiveRoot
	meta: SessionMeta
}

interface ExportCliResult {
	root: string
	sessionId: string
	title: string
	openCodeSessionId: string | null
	status: 'written' | 'imported' | 'exists' | 'error'
	file?: string
	error?: string
}

function errorMessage(err: unknown): string {
	const message =
		err && typeof err === 'object' && 'message' in err
			? (err as { message?: unknown }).message
			: null
	return String(message || err)
}

function parseArgs(argv: string[]): ExportCliOptions {
	const opts: ExportCliOptions = {
		roots: [],
		sessions: [],
		directory: '',
		model: '',
		dryRun: false,
		out: '',
		json: false,
		help: false,
		paths: [],
	}
	for (let i = 0; i < argv.length; i += 1) {
		const arg = argv[i]
		if (arg === '--help' || arg === '-h') opts.help = true
		else if (arg === '--root') opts.roots.push(...String(argv[++i] || '').split(','))
		else if (arg.startsWith('--root=')) opts.roots.push(...arg.slice(7).split(','))
		else if (arg === '--session')
			opts.sessions.push(...String(argv[++i] || '').split(','))
		else if (arg.startsWith('--session=')) opts.sessions.push(...arg.slice(10).split(','))
		else if (arg === '--directory') opts.directory = String(argv[++i] || '')
		else if (arg.startsWith('--directory=')) opts.directory = arg.slice(12)
		else if (arg === '--model') opts.model = String(argv[++i] || '')
		else if (arg.startsWith('--model=')) opts.model = arg.slice(8)
		else if (arg === '--out') opts.out = String(argv[++i] || '')
		else if (arg.startsWith('--out=')) opts.out = arg.slice(6)
		else if (arg === '--dry-run') opts.dryRun = true
		else if (arg === '--json') opts.json = true
		else if (arg.startsWith('-')) {
			console.error(`Неизвестная опция: ${arg}`)
			opts.help = true
		} else opts.paths.push(arg)
	}
	opts.roots = opts.roots.map((s) => s.trim()).filter(Boolean)
	opts.sessions = opts.sessions.map((s) => s.trim()).filter(Boolean)
	return opts
}

function expandHome(p: string): string {
	if (!p) return p
	if (p === '~') return os.homedir()
	if (p.startsWith('~/')) return path.join(os.homedir(), p.slice(2))
	return p
}

async function main(): Promise<void> {
	const opts = parseArgs(process.argv.slice(2))
	if (opts.help) {
		process.stdout.write(HELP)
		return
	}
	if (!opts.roots.length && !opts.sessions.length) {
		process.stderr.write('Укажите --root <id|all> или --session <id>.\n\n')
		process.stdout.write(HELP)
		process.exitCode = 1
		return
	}

	const store = new Store(resolveRootPaths(opts.paths))
	store.scanAll()

	let selectedRoots: ArchiveRoot[]
	if (opts.roots.length) {
		selectedRoots = []
		for (const value of opts.roots) {
			if (value === 'all') {
				selectedRoots.push(...store.roots)
				continue
			}
			const root = store.roots.find((r) => r.id === value || r.name === value)
			if (!root) {
				console.error(
					`Хранилище не найдено: ${value}. Доступные: ${store.roots.map((r) => r.id).join(', ')}`,
				)
				process.exitCode = 1
				return
			}
			selectedRoots.push(root)
		}
		selectedRoots = [...new Set(selectedRoots)]
	} else {
		selectedRoots = store.roots
	}

	const selected: SelectedSession[] = []
	if (opts.sessions.length) {
		const seenKeys = new Set<string>()
		for (const token of opts.sessions) {
			const matches: SelectedSession[] = []
			for (const root of selectedRoots) {
				for (const meta of root.sessions) {
					if (meta.id === token || meta.id.startsWith(token)) matches.push({ root, meta })
				}
			}
			if (!matches.length) {
				console.error(`Сессия не найдена: ${token}`)
				process.exitCode = 1
				return
			}
			for (const match of matches) {
				const key = `${match.root.id}/${match.meta.id}`
				if (seenKeys.has(key)) continue
				seenKeys.add(key)
				selected.push(match)
			}
		}
	} else {
		for (const root of selectedRoots) {
			for (const meta of root.sessions) selected.push({ root, meta })
		}
	}
	selected.sort(
		(a, b) =>
			(Date.parse(a.meta.endedAt || '') || 0) - (Date.parse(b.meta.endedAt || '') || 0),
	)

	const env = process.env
	const detected = detectOpenCode(env)
	const projects = detected.available
		? listOpenCodeProjects(detected.bin || 'opencode', env)
		: []
	let directory: string
	if (opts.directory) {
		directory = path.resolve(expandHome(opts.directory))
	} else {
		const suggestion = suggestOpenCodeDirectory({
			cwds: selected.map((s) => s.meta.cwd).filter(Boolean),
			projects,
			fallback: os.homedir(),
		})
		directory = suggestion.directory
	}
	if (!opts.dryRun) {
		let stat: fs.Stats | null = null
		try {
			stat = fs.statSync(directory)
		} catch {
			stat = null
		}
		if (!stat || !stat.isDirectory()) {
			console.error(`Каталог проекта OpenCode не найден: ${directory}`)
			process.exitCode = 1
			return
		}
		if (!detected.available) {
			console.error(
				'OpenCode CLI не найден. Установите OpenCode или задайте OPENCODE_BIN, либо используйте --dry-run.',
			)
			process.exitCode = 1
			return
		}
	}

	const modelInput = opts.model || defaultOpenCodeModelSpec(env)
	const model: OpenCodeModel = parseOpenCodeModel(modelInput)
	const project: OpenCodeProject | null =
		projects.find((p) => p.directory && path.resolve(p.directory) === directory) || null

	const results: ExportCliResult[] = []
	if (opts.dryRun) {
		const outDir = path.resolve(expandHome(opts.out || 'opencode-export'))
		fs.mkdirSync(outDir, { recursive: true })
		for (const { root, meta } of selected) {
			const parsed = store.getParsed(root.id, meta.id)
			const payload = convertSessionToOpenCode(parsed, {
				rootId: root.id,
				directory,
				model,
				projectID: project?.id,
			})
			const file = path.join(outDir, `${meta.id}.opencode.json`)
			fs.writeFileSync(file, JSON.stringify(payload, null, 2), 'utf8')
			results.push({
				root: root.id,
				sessionId: meta.id,
				title: meta.title,
				openCodeSessionId: payload.info.id,
				status: 'written',
				file,
			})
		}
	} else {
		for (const { root, meta } of selected) {
			const item: ExportCliResult = {
				root: root.id,
				sessionId: meta.id,
				title: meta.title,
				openCodeSessionId: null,
				status: 'error',
			}
			try {
				const parsed = store.getParsed(root.id, meta.id)
				const payload = convertSessionToOpenCode(parsed, {
					rootId: root.id,
					directory,
					model,
					projectID: project?.id,
				})
				item.openCodeSessionId = payload.info.id
				const imported = await importOpenCodeSession(payload, {
					directory,
					bin: detected.bin || 'opencode',
					env,
					standalone: env.OPENCODE_IMPORT_STANDALONE === '1',
				})
				if (imported.openCodeSessionId)
					item.openCodeSessionId = imported.openCodeSessionId
				item.status = imported.status === 'exists' ? 'exists' : 'imported'
			} catch (err) {
				item.error = errorMessage(err)
			}
			results.push(item)
		}
	}

	const summary = {
		mode: opts.dryRun ? 'dry-run' : 'import',
		directory,
		project: project ? { id: project.id, directory: project.directory } : null,
		model: formatOpenCodeModel(model),
		total: results.length,
		imported: results.filter((r) => r.status === 'imported').length,
		exists: results.filter((r) => r.status === 'exists').length,
		written: results.filter((r) => r.status === 'written').length,
		failed: results.filter((r) => r.status === 'error').length,
		results,
	}

	if (opts.json) {
		process.stdout.write(JSON.stringify(summary, null, 2) + '\n')
	} else {
		for (const r of results) {
			if (r.status === 'imported')
				console.log(
					`импортировано  ${r.sessionId} → ${r.openCodeSessionId}  «${r.title}»`,
				)
			else if (r.status === 'exists')
				console.log(
					`уже есть       ${r.sessionId} → ${r.openCodeSessionId}  «${r.title}»`,
				)
			else if (r.status === 'written') console.log(`сохранено      ${r.file}`)
			else console.log(`ошибка         ${r.sessionId}  «${r.title}»: ${r.error}`)
		}
		console.log('')
		if (summary.mode === 'dry-run') {
			console.log(
				`Сохранено файлов: ${summary.written} в ${path.resolve(expandHome(opts.out || 'opencode-export'))}`,
			)
		} else {
			console.log(
				`Итого: импортировано ${summary.imported}, уже были ${summary.exists}, ошибок ${summary.failed} из ${summary.total}`,
			)
		}
		console.log(
			`Проект OpenCode: ${directory}${project ? ` (${project.id})` : ' (новый/неизвестный проект)'}`,
		)
		console.log(`Модель: ${summary.model}`)
	}
	if (summary.failed > 0) process.exitCode = 1
}

function runCli(): void {
	main().catch((err) => {
		console.error(errorMessage(err))
		process.exitCode = 1
	})
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	runCli()
}

export { main, parseArgs, runCli }
