<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { Button } from '@/components/ui/button'
import { copyToClipboard } from '@/utils/clipboard'
import { useToast } from '@/composables/useToast'

const props = withDefaults(
	defineProps<{
		label?: string
		text?: string
		copyText?: string
		wrap?: boolean
		error?: boolean
	}>(),
	{ label: '', text: '', wrap: false, error: false },
)

const { showToast } = useToast()
const preRef = ref<HTMLElement | null>(null)
const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | null = null

async function onCopy(): Promise<void> {
	const text = props.copyText ?? preRef.value?.innerText ?? preRef.value?.textContent ?? props.text ?? ''
	const ok = await copyToClipboard(text)

	if (!ok) {
		showToast('Не удалось скопировать')
		return
	}

	copied.value = true
	if (timer !== null) clearTimeout(timer)

	timer = setTimeout(() => {
		copied.value = false
		timer = null
	}, 1400)
}

onBeforeUnmount(() => {
	if (timer !== null) clearTimeout(timer)
})
</script>

<template>
	<div class="tblock mt-2.5 first:mt-0">
		<div
			class="codeblock overflow-hidden rounded-lg border bg-muted/30"
			:class="[wrap ? 'wrap' : '', error ? 'error border-destructive/50' : '']"
		>
			<div class="code-head flex min-h-9 items-center justify-between gap-2 border-b bg-muted/60 px-3 py-1.5">
				<span
					class="code-lang truncate font-mono text-xs font-medium tracking-wide text-muted-foreground uppercase"
					>{{ label || 'код' }}</span
				>
				<span class="code-actions inline-flex flex-wrap items-center justify-end gap-2">
					<slot name="badges" />
					<Button
						variant="ghost"
						size="xs"
						class="copy-btn text-muted-foreground hover:text-foreground"
						:class="copied ? 'text-success hover:text-success' : ''"
						type="button"
						@click.stop="onCopy"
					>
						<AppIcon name="copy" /><span>{{ copied ? 'Скопировано' : 'Копировать' }}</span>
					</Button>
				</span>
			</div>
			<pre
				ref="preRef"
				class="m-0 max-h-[460px] overflow-auto p-3 font-mono text-xs leading-relaxed whitespace-pre [tab-size:2]"
				:class="[
					wrap ? 'wrap whitespace-pre-wrap [overflow-wrap:anywhere] break-words' : '',
					error ? 'text-destructive' : '',
				]"
			><code><slot v-if="$slots.default" /><template v-else>{{ text ?? '' }}</template></code></pre>
		</div>
	</div>
</template>
