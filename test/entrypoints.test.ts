import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function ensureServerBuilt(): void {
	const sourceDir = path.join(rootDir, 'src', 'server')
	const distDir = path.join(rootDir, 'dist', 'server')
	const tsconfig = path.join(rootDir, 'tsconfig.server.json')
	const fresh =
		fs.existsSync(distDir) &&
		fs
			.readdirSync(sourceDir)
			.filter((name) => name.endsWith('.ts'))
			.every((name) => {
				const src = path.join(sourceDir, name)
				const out = path.join(distDir, name.replace(/\.ts$/, '.js'))
				return (
					fs.existsSync(out) &&
					fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs &&
					fs.statSync(out).mtimeMs >= fs.statSync(tsconfig).mtimeMs
				)
			})
	if (fresh) return
	const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
	const result = spawnSync(npm, ['run', 'build:server'], {
		cwd: rootDir,
		encoding: 'utf8',
	})
	if (result.status !== 0) {
		throw new Error(`Не удалось собрать сервер: ${result.stderr || result.stdout}`)
	}
}

function runCli(script: string, args: string[]) {
	ensureServerBuilt()
	return spawnSync(process.execPath, [path.join(rootDir, script), ...args], {
		cwd: rootDir,
		encoding: 'utf8',
	})
}

function getFreePort(): Promise<number> {
	return new Promise((resolve, reject) => {
		const server = net.createServer()
		server.on('error', reject)
		server.listen(0, '127.0.0.1', () => {
			const address = server.address()
			if (!address || typeof address === 'string') {
				server.close()
				reject(new Error('Не удалось получить свободный порт'))
				return
			}
			const { port } = address
			server.close((err) => (err ? reject(err) : resolve(port)))
		})
	})
}

async function waitForResponse(
	url: string,
	child: ReturnType<typeof spawn>,
	timeoutMs = 5000,
): Promise<Response> {
	const deadline = Date.now() + timeoutMs
	let lastError: unknown
	while (Date.now() < deadline) {
		if (child.exitCode !== null) {
			throw new Error(`Сервер завершился с кодом ${child.exitCode}`)
		}
		try {
			return await fetch(url)
		} catch (err) {
			lastError = err
		}
		await new Promise((resolve) => setTimeout(resolve, 50))
	}
	throw new Error(
		`Сервер не ответил: ${lastError instanceof Error ? lastError.message : String(lastError)}`,
	)
}

test('root entry points run compiled scripts', () => {
	const server = runCli('server.js', ['--help'])
	expect(server.status).toBe(0)
	expect(server.stdout).toContain('Просмотрщик архивов сессий Claude Code')

	const exporter = runCli('export-opencode.js', ['--help'])
	expect(exporter.status).toBe(0)
	expect(exporter.stdout).toContain('Экспорт сессий Claude Code в OpenCode')
})

test('compiled server starts from dist and serves API', async () => {
	ensureServerBuilt()
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'session-viewer-entrypoints-'))
	const root = path.join(dir, 'root')
	fs.mkdirSync(root, { recursive: true })
	const port = await getFreePort()
	const child = spawn(
		process.execPath,
		[path.join(rootDir, 'server.js'), '--port', String(port), root],
		{
			cwd: rootDir,
			stdio: ['ignore', 'pipe', 'pipe'],
		},
	)
	let output = ''
	child.stdout?.on('data', (chunk: Buffer) => {
		output += chunk.toString('utf8')
	})
	child.stderr?.on('data', (chunk: Buffer) => {
		output += chunk.toString('utf8')
	})
	try {
		const res = await waitForResponse(`http://127.0.0.1:${port}/api/state`, child)
		expect(res.status).toBe(200)
		const state = await res.json()
		expect(state.roots[0].id).toBe('root')
		expect(state.roots[0].sessionCount).toBe(0)
	} catch (err) {
		throw new Error(`${err instanceof Error ? err.message : String(err)}\n${output}`)
	} finally {
		await new Promise<void>((resolve) => {
			if (child.exitCode !== null) {
				resolve()
				return
			}
			const timer = setTimeout(() => {
				child.kill('SIGKILL')
				resolve()
			}, 2000)
			child.once('exit', () => {
				clearTimeout(timer)
				resolve()
			})
			child.kill('SIGTERM')
		})
		fs.rmSync(dir, { recursive: true, force: true })
	}
}, 15_000)
