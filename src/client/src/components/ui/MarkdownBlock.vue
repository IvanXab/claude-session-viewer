<script setup lang="ts">
import { computed } from 'vue'
import { renderMarkdown } from '@/markdown'
import { copyFromButton } from '@/utils/clipboard'
import { openMemoryLink } from '@/utils/memory'
import { useToast } from '@/composables/useToast'

const props = withDefaults(
	defineProps<{
		source?: string | null
		tag?: 'div' | 'article'
	}>(),
	{ tag: 'div' },
)

const { showToast } = useToast()

const html = computed(() => renderMarkdown(props.source))
const resolvedTag = computed(() => (props.tag === 'article' ? 'article' : 'div'))

function onClick(event: MouseEvent): void {
	const target = event.target
	if (!(target instanceof Element)) return

	const copyBtn = target.closest('.copy-btn')
	if (copyBtn instanceof HTMLElement) {
		void copyFromButton(copyBtn, () => showToast('Не удалось скопировать'))
		return
	}

	const memLink = target.closest('[data-memory-link]')
	if (memLink) {
		event.preventDefault()
		openMemoryLink(memLink.getAttribute('data-memory-link') || '')
	}
}
</script>

<template>
	<component :is="resolvedTag" class="md" v-html="html" @click="onClick" />
</template>

<style scoped>
.md {
	font-size: 14.5px;
	line-height: 1.66;
	overflow-wrap: anywhere;
}

.md > :deep(:first-child) {
	margin-top: 0;
}

.md > :deep(:last-child) {
	margin-bottom: 0;
}

.md :deep(p) {
	margin: 0 0 10px;
}

.md :deep(h1),
.md :deep(h2),
.md :deep(h3),
.md :deep(h4),
.md :deep(h5),
.md :deep(h6) {
	margin: 18px 0 7px;
	line-height: 1.32;
	letter-spacing: -0.01em;
	font-weight: 680;
}

.md :deep(h1) {
	font-size: 20px;
}

.md :deep(h2) {
	font-size: 17.5px;
}

.md :deep(h3) {
	font-size: 15.5px;
}

.md :deep(h4) {
	font-size: 14.5px;
}

.md :deep(h5),
.md :deep(h6) {
	font-size: 13.5px;
	color: var(--text-dim);
}

.md :deep(ul),
.md :deep(ol) {
	margin: 6px 0 10px;
	padding-left: 22px;
}

.md :deep(li) {
	margin: 3px 0;
}

.md :deep(li > p) {
	margin: 4px 0;
}

.md :deep(code) {
	font-family: var(--mono);
	font-size: 0.87em;
	background: var(--inline-code-bg);
	padding: 1.5px 5px;
	border-radius: 5px;
}

.md :deep(.codeblock code) {
	background: none;
	padding: 0;
	font-size: 12.5px;
	border-radius: 0;
}

.md :deep(.tblock) {
	margin: 10px 0;
}

.md :deep(a) {
	color: var(--accent-text);
	text-decoration: none;
	border-bottom: 1px solid var(--accent-border);
}

.md :deep(a:hover) {
	border-bottom-color: var(--accent);
}

.md :deep(.link-plain) {
	color: var(--accent-text);
}

.md :deep(blockquote) {
	margin: 10px 0;
	padding: 1px 0 1px 12px;
	border-left: 3px solid var(--border-strong, var(--border));
	color: var(--text-dim);
}

.md :deep(hr) {
	border: 0;
	border-top: 1px solid var(--border);
	margin: 16px 0;
}

.md :deep(.table-wrap) {
	overflow-x: auto;
	margin: 10px 0;
}

.md :deep(table) {
	border-collapse: collapse;
	font-size: 13px;
	line-height: 1.45;
}

.md :deep(th),
.md :deep(td) {
	border: 1px solid var(--border);
	padding: 5px 9px;
	text-align: left;
	vertical-align: top;
}

.md :deep(th) {
	background: var(--bg-elev);
	font-weight: 650;
}

.md :deep(del) {
	opacity: 0.7;
}

.md :deep(.codeblock) {
	border: 1px solid var(--border);
	border-radius: 9px;
	overflow: hidden;
	background: var(--code-bg);
	min-width: 0;
}

.md :deep(.code-head) {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	padding: 4px 6px 4px 11px;
	background: var(--code-head-bg);
	border-bottom: 1px solid var(--border-soft);
	min-height: 28px;
}

.md :deep(.code-lang) {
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

.md :deep(.code-actions) {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	flex-wrap: wrap;
	justify-content: flex-end;
}

.md :deep(.copy-btn) {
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

.md :deep(.copy-btn:hover) {
	background: var(--hover);
	color: var(--text);
}

.md :deep(.copy-btn.copied) {
	color: var(--ok);
}

.md :deep(.codeblock pre) {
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

.md :deep(.codeblock pre::-webkit-scrollbar) {
	width: 10px;
	height: 10px;
}

.md :deep(.codeblock pre::-webkit-scrollbar-thumb) {
	background: var(--border);
	border-radius: 6px;
	border: 2px solid transparent;
	background-clip: content-box;
}

.md :deep(.codeblock.wrap pre),
.md :deep(.codeblock pre.wrap) {
	white-space: pre-wrap;
	overflow-wrap: anywhere;
	word-break: break-word;
}

.md :deep(.codeblock.error) {
	border-color: rgba(255, 128, 128, 0.4);
}

.md :deep(.codeblock.error pre) {
	color: var(--err);
}
</style>
