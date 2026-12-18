import { onBeforeUnmount, onMounted } from 'vue'
import { useExport } from '@/composables/useExport'
import { useLightbox } from '@/composables/useLightbox'
import { useSidebar } from '@/composables/useSidebar'

export function useGlobalHotkeys(): void {
	const { dialog, closeExportDialog } = useExport()
	const { lightboxOpen, closeLightbox } = useLightbox()
	const { openMobileSidebar, closeMobileSidebar } = useSidebar()

	function onKeydown(event: KeyboardEvent): void {
		if (event.key === 'Escape') {
			if (dialog.value) closeExportDialog()
			else if (lightboxOpen.value) closeLightbox()
			else closeMobileSidebar()
			return
		}
		if (dialog.value) return
		if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
			const active = document.activeElement
			if (active instanceof HTMLElement) {
				const tag = active.tagName
				if (
					tag === 'INPUT' ||
					tag === 'TEXTAREA' ||
					tag === 'SELECT' ||
					active.isContentEditable
				) {
					return
				}
			}
			if (window.innerWidth <= 900) openMobileSidebar()
			event.preventDefault()
			const input = document.getElementById('search-input') as HTMLInputElement | null
			if (input) {
				input.focus()
				input.select()
			}
		}
	}

	onMounted(() => window.addEventListener('keydown', onKeydown))
	onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
}
