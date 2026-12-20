import { ref } from 'vue'
import { toast } from 'vue-sonner'

const message = ref('')
const visible = ref(false)
let timer: ReturnType<typeof setTimeout> | null = null

export function showToast(text: string): void {
	message.value = text
	visible.value = true

	toast.dismiss()
	toast(text, { duration: 2300 })

	if (timer !== null) clearTimeout(timer)

	timer = setTimeout(() => {
		visible.value = false
		timer = null
	}, 2300)
}

export function resetToast(): void {
	if (timer !== null) clearTimeout(timer)
	timer = null
	toast.dismiss()
	message.value = ''
	visible.value = false
}

export function useToast() {
	return { message, visible, showToast }
}
