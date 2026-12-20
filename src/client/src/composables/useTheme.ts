import { computed, ref } from 'vue'

export type Theme = 'dark' | 'light'

const theme = ref<Theme>('dark')
let initialized = false

function applyTheme(): void {
	if (typeof document === 'undefined') return
	document.documentElement.dataset.theme = theme.value
	document.documentElement.classList.toggle('dark', theme.value === 'dark')
}

export function initTheme(): void {
	if (initialized) return
	initialized = true

	let saved: string | null = null

	try {
		saved = localStorage.getItem('sv-theme')
	} catch {
		// localStorage may be unavailable
	}

	if (saved === 'light' || saved === 'dark') {
		theme.value = saved
	} else {
		theme.value =
			window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
	}

	applyTheme()
}

export function resetTheme(): void {
	initialized = false
	theme.value = 'dark'
	applyTheme()
}

export function useTheme() {
	const isDark = computed(() => theme.value === 'dark')

	function toggleTheme(): void {
		theme.value = theme.value === 'dark' ? 'light' : 'dark'

		try {
			localStorage.setItem('sv-theme', theme.value)
		} catch {
			// ignore storage errors
		}

		applyTheme()
	}

	return { theme, isDark, toggleTheme }
}
