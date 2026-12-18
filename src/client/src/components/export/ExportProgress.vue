<script setup lang="ts">
import { computed } from 'vue'
import type { ExportProgress } from '@/types'

const props = defineProps<{
	directory: string
	progress: ExportProgress | null
	count: number
}>()

const current = computed(
	() => props.progress || { done: 0, total: props.count || 1, current: '' },
)
const pct = computed(() =>
	current.value.total
		? Math.min(100, Math.round((current.value.done / current.value.total) * 100))
		: 0,
)
</script>

<template>
	<div class="export-note">
		Импортируем в OpenCode: <code>{{ directory }}</code>
	</div>
	<div class="export-progress-wrap">
		<div class="export-progress-row">
			<span class="spinner"></span>
			<span id="export-progress-text">
				Обработано {{ current.done }} из {{ current.total }}
			</span>
		</div>
		<div class="progress-track">
			<div
				id="export-progress-fill"
				class="progress-fill"
				:style="{ width: pct + '%' }"
			></div>
		</div>
		<div id="export-progress-current" class="export-progress-current">
			{{ current.current ? `Текущая: ${current.current}` : '' }}
		</div>
	</div>
</template>

<style scoped>
.export-note {
	margin: 12px 0 2px;
	padding: 9px 12px;
	border: 1px solid var(--border-soft);
	border-radius: 10px;
	background: var(--bg-elev-2);
	color: var(--text-dim);
	font-size: 12.5px;
	line-height: 1.5;
}

.export-note code {
	font-family: var(--mono);
	font-size: 11.5px;
	color: var(--text);
	overflow-wrap: anywhere;
}

.export-progress-wrap {
	margin-top: 14px;
	padding: 11px 13px;
	border: 1px solid var(--border-soft);
	border-radius: 11px;
	background: var(--bg-elev-2);
}

.export-progress-row {
	display: flex;
	align-items: center;
	gap: 9px;
	font-size: 12.5px;
	color: var(--text-dim);
}

.progress-track {
	height: 6px;
	margin-top: 9px;
	border-radius: 999px;
	background: var(--border-soft);
	overflow: hidden;
}

.progress-fill {
	height: 100%;
	width: 0;
	border-radius: inherit;
	background: var(--accent);
	transition: width 0.2s ease;
}

.export-progress-current {
	margin-top: 6px;
	font-size: 11.5px;
	color: var(--muted);
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
</style>
