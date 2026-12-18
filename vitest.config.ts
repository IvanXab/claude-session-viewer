import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
	plugins: [vue()],
	resolve: {
		alias: {
			'@': path.resolve(rootDir, 'src', 'client', 'src'),
		},
	},
	test: {
		projects: [
			{
				extends: true,
				test: {
					name: 'node',
					environment: 'node',
					include: ['test/**/*.test.ts'],
					exclude: ['test/app.test.ts', 'test/components.test.ts'],
				},
			},
			{
				extends: true,
				test: {
					name: 'dom',
					environment: 'jsdom',
					include: ['test/app.test.ts', 'test/components.test.ts'],
				},
			},
		],
	},
})
