import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.dirname(fileURLToPath(import.meta.url))
const apiPort = process.env.PORT || '4173'

export default defineConfig({
	root: path.resolve(rootDir, 'src', 'client'),
	publicDir: false,
	plugins: [vue(), tailwindcss()],
	resolve: {
		alias: {
			'@': path.resolve(rootDir, 'src', 'client', 'src'),
		},
	},
	server: {
		port: 5173,
		proxy: {
			'/api': `http://127.0.0.1:${apiPort}`,
		},
	},
	build: {
		outDir: path.resolve(rootDir, 'public'),
		emptyOutDir: true,
		target: 'es2022',
	},
})
