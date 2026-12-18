<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { MemoryFile } from '@/types'
import { enc, fmtBytes, previewText } from '@/utils/format'

const props = defineProps<{
	file: MemoryFile
	rootId: string
}>()

const href = computed(() => `#/root/${enc(props.rootId)}/memory/${enc(props.file.name)}`)
const preview = computed(() => previewText(props.file.content))
</script>

<template>
	<a class="card memory-card" :href="href">
		<div class="card-title">{{ file.name }}</div>
		<div class="card-prompt">{{ preview }}</div>
		<div class="card-meta">
			<span class="cmeta"
				><AppIcon name="fileText" /><span>{{ fmtBytes(file.size) }}</span></span
			>
		</div>
	</a>
</template>

<style scoped>
.card {
	display: flex;
	flex-direction: column;
	gap: 7px;
	padding: 15px 16px 13px;
	background: var(--bg-elev);
	border: 1px solid var(--border);
	border-radius: 14px;
	color: inherit;
	text-decoration: none;
	transition:
		border-color 0.15s,
		transform 0.15s,
		box-shadow 0.15s;
	min-width: 0;
}

.card:hover {
	border-color: var(--accent-border);
	transform: translateY(-1px);
	box-shadow: 0 6px 22px rgba(0, 0, 0, 0.12);
}

.card:focus-visible {
	outline: 2px solid var(--accent);
	outline-offset: 2px;
}

.card-title {
	font-size: 14.5px;
	font-weight: 650;
	line-height: 1.36;
	letter-spacing: -0.005em;
	display: -webkit-box;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
	overflow: hidden;
	overflow-wrap: anywhere;
}

.card-prompt {
	font-size: 12.5px;
	line-height: 1.5;
	color: var(--text-dim);
	display: -webkit-box;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
	overflow: hidden;
	overflow-wrap: anywhere;
}

.card-meta {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 5px 11px;
	margin-top: 3px;
	font-size: 11.5px;
	color: var(--muted);
}

.cmeta {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	min-width: 0;
	max-width: 100%;
}

.cmeta svg {
	opacity: 0.85;
}
</style>
