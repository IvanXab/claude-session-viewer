<script setup lang="ts">
import { computed } from 'vue'
import CodeBlock from '@/components/ui/CodeBlock.vue'
import { renderMarkdown } from '@/markdown'
import { openMemoryLink } from '@/utils/memory'

interface MarkdownSegment {
	type: 'html' | 'code'
	html?: string
	lang?: string
	code?: string
}

const props = withDefaults(
	defineProps<{
		source?: string | null
		tag?: 'div' | 'article'
	}>(),
	{ tag: 'div' },
)

function splitMarkdown(source: unknown): MarkdownSegment[] {
	const text = String(source ?? '').replace(/\r\n?/g, '\n')
	const segments: MarkdownSegment[] = []
	const fence = /```([^\n`]*)\n([\s\S]*?)```/g
	let lastIndex = 0
	let match: RegExpExecArray | null

	while ((match = fence.exec(text))) {
		const before = text.slice(lastIndex, match.index)
		if (before.trim()) segments.push({ type: 'html', html: renderMarkdown(before) })
		segments.push({
			type: 'code',
			lang: match[1].trim().split(/\s+/)[0] || '',
			code: match[2].replace(/\n$/, ''),
		})
		lastIndex = fence.lastIndex
	}

	const rest = text.slice(lastIndex)
	const open = rest.match(/```([^\n`]*)\n([\s\S]*)$/)
	if (open && open.index !== undefined) {
		const before = rest.slice(0, open.index)
		if (before.trim()) segments.push({ type: 'html', html: renderMarkdown(before) })
		segments.push({
			type: 'code',
			lang: open[1].trim().split(/\s+/)[0] || '',
			code: open[2].replace(/\n$/, ''),
		})
	} else if (rest.trim()) {
		segments.push({ type: 'html', html: renderMarkdown(rest) })
	}

	return segments
}

const segments = computed(() => splitMarkdown(props.source))
const resolvedTag = computed(() => (props.tag === 'article' ? 'article' : 'div'))

function onClick(event: MouseEvent): void {
	const target = event.target
	if (!(target instanceof Element)) return

	const memLink = target.closest('[data-memory-link]')
	if (memLink) {
		event.preventDefault()
		openMemoryLink(memLink.getAttribute('data-memory-link') || '')
	}
}
</script>

<template>
	<component :is="resolvedTag" class="md" @click="onClick">
		<template v-for="(segment, idx) in segments" :key="idx">
			<CodeBlock v-if="segment.type === 'code'" :label="segment.lang" :text="segment.code ?? ''" />
			<div v-else class="contents" v-html="segment.html"></div>
		</template>
	</component>
</template>

<style scoped>
.md {
	font-size: 0.875rem;
	line-height: 1.7;
	overflow-wrap: anywhere;
}

.md :deep(.contents > :first-child) {
	margin-top: 0;
}

.md :deep(.contents > :last-child) {
	margin-bottom: 0;
}

.md :deep(p) {
	margin: 0 0 0.75rem;
}

.md :deep(h1),
.md :deep(h2),
.md :deep(h3),
.md :deep(h4),
.md :deep(h5),
.md :deep(h6) {
	margin: 1.25rem 0 0.5rem;
	font-weight: 600;
	line-height: 1.35;
	letter-spacing: -0.01em;
}

.md :deep(h1) {
	font-size: 1.5rem;
}

.md :deep(h2) {
	font-size: 1.25rem;
}

.md :deep(h3) {
	font-size: 1.125rem;
}

.md :deep(h4) {
	font-size: 1rem;
}

.md :deep(h5),
.md :deep(h6) {
	font-size: 0.875rem;
	color: var(--muted-foreground);
}

.md :deep(ul),
.md :deep(ol) {
	margin: 0.5rem 0 0.75rem;
	padding-left: 1.5rem;
}

.md :deep(ul) {
	list-style: disc;
}

.md :deep(ol) {
	list-style: decimal;
}

.md :deep(li) {
	margin: 0.25rem 0;
}

.md :deep(li > p) {
	margin: 0.25rem 0;
}

.md :deep(code) {
	border-radius: calc(var(--radius) * 0.6);
	background: var(--muted);
	padding: 0.125rem 0.375rem;
	font-family: ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Monaco, Consolas, 'Liberation Mono', monospace;
	font-size: 0.8125rem;
}

.md :deep(.tblock code) {
	background: none;
	padding: 0;
	border-radius: 0;
	font-size: inherit;
}

.md :deep(a) {
	color: var(--primary);
	text-decoration: underline;
	text-underline-offset: 4px;
}

.md :deep(a:hover) {
	opacity: 0.8;
}

.md :deep(.link-plain) {
	color: var(--primary);
}

.md :deep(blockquote) {
	margin: 0.75rem 0;
	padding-left: 1rem;
	border-left: 2px solid var(--border);
	color: var(--muted-foreground);
}

.md :deep(hr) {
	border: 0;
	border-top: 1px solid var(--border);
	margin: 1.25rem 0;
}

.md :deep(.table-wrap) {
	overflow-x: auto;
	margin: 0.75rem 0;
	border: 1px solid var(--border);
	border-radius: calc(var(--radius) * 0.8);
}

.md :deep(table) {
	border-collapse: collapse;
	width: 100%;
	font-size: 0.8125rem;
	line-height: 1.5;
}

.md :deep(th),
.md :deep(td) {
	border-bottom: 1px solid var(--border);
	padding: 0.5rem 0.75rem;
	text-align: left;
	vertical-align: top;
}

.md :deep(tr:last-child td) {
	border-bottom: 0;
}

.md :deep(th) {
	background: var(--muted);
	font-weight: 600;
}

.md :deep(del) {
	opacity: 0.7;
}
</style>
