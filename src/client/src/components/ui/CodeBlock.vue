<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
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
	const text =
		props.copyText ??
		preRef.value?.innerText ??
		preRef.value?.textContent ??
		props.text ??
		''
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
	<div class="tblock">
		<div class="codeblock" :class="{ wrap, error }">
			<div class="code-head">
				<span class="code-lang">{{ label || 'код' }}</span>
				<span class="code-actions">
					<slot name="badges" />
					<button class="copy-btn" :class="{ copied }" type="button" @click="onCopy">
						<AppIcon name="copy" /><span>{{
							copied ? 'Скопировано' : 'Копировать'
						}}</span>
					</button>
				</span>
			</div>
			<pre
				ref="preRef"
				:class="{ wrap }"
			><code><slot v-if="$slots.default" /><template v-else>{{ text ?? '' }}</template></code></pre>
		</div>
	</div>
</template>

<style scoped>
.tblock {
	margin-top: 10px;
}

.tblock:first-child {
	margin-top: 0;
}

.codeblock {
	border: 1px solid var(--border);
	border-radius: 9px;
	overflow: hidden;
	background: var(--code-bg);
	min-width: 0;
}

.code-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	padding: 4px 6px 4px 11px;
	background: var(--code-head-bg);
	border-bottom: 1px solid var(--border-soft);
	min-height: 28px;
}

.code-lang {
	font-family: var(--mono);
	font-size: 10.5px;
	font-weight: 600;
	letter-spacing: 0.06em;
	text-transform: uppercase;
	color: var(--muted);
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.code-actions {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	flex-wrap: wrap;
	justify-content: flex-end;
}

.copy-btn {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	padding: 3px 7px;
	border: 0;
	border-radius: 6px;
	background: transparent;
	color: var(--muted);
	font-size: 11px;
	font-family: var(--font);
	cursor: pointer;
	transition:
		background 0.12s,
		color 0.12s;
	white-space: nowrap;
}

.copy-btn:hover {
	background: var(--hover);
	color: var(--text);
}

.copy-btn.copied {
	color: var(--ok);
}

.codeblock pre {
	margin: 0;
	padding: 10px 12px;
	overflow: auto;
	max-height: 460px;
	font-family: var(--mono);
	font-size: 12.5px;
	line-height: 1.55;
	color: var(--code-text);
	tab-size: 2;
	white-space: pre;
}

.codeblock pre::-webkit-scrollbar {
	width: 10px;
	height: 10px;
}

.codeblock pre::-webkit-scrollbar-thumb {
	background: var(--border);
	border-radius: 6px;
	border: 2px solid transparent;
	background-clip: content-box;
}

.codeblock.wrap pre,
.codeblock pre.wrap {
	white-space: pre-wrap;
	overflow-wrap: anywhere;
	word-break: break-word;
}

.codeblock.error {
	border-color: rgba(255, 128, 128, 0.4);
}

.codeblock.error pre {
	color: var(--err);
}
</style>
