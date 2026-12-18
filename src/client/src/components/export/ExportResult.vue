<script setup lang="ts">
import { computed } from 'vue'
import type { ExportDialogState, OpenCodeImportSummary } from '@/types'
import { fmtNum } from '@/utils/format'
import { useExport } from '@/composables/useExport'

const props = defineProps<{
	dialog: ExportDialogState
	summary: OpenCodeImportSummary
}>()

const { closeExportDialog } = useExport()

const resultItems = computed(() => {
	if (Array.isArray(props.summary.results) && props.summary.results.length) {
		return props.summary.results
	}
	return props.dialog.items
})
const resultErrors = computed(() => resultItems.value.filter((i) => i.status === 'error'))
const singleItem = computed(() =>
	props.dialog.kind === 'session' ? (resultItems.value[0] ?? null) : null,
)
const resultHeading = computed(() => {
	if (resultErrors.value.length || props.summary.failed)
		return 'Импорт завершён с ошибками'
	if (!props.summary.imported) {
		if (props.dialog.kind === 'session') return 'Сессия уже была импортирована ранее'
		if (props.dialog.kind === 'all') return 'Все сессии уже были импортированы ранее'
		return 'Выбранные сессии уже были импортированы ранее'
	}
	return 'Импорт завершён'
})
const elapsedLabel = computed(() => {
	if (!props.summary.elapsedMs) return ''
	return `${(props.summary.elapsedMs / 1000).toFixed(1).replace('.', ',')} с`
})
</script>

<template>
	<div class="export-result">
		<div class="export-result-title">{{ resultHeading }}</div>
		<div class="export-stats">
			<span class="export-stat ok"
				><b>{{ fmtNum(summary.imported || 0) }}</b> добавлено</span
			>
			<span class="export-stat"
				><b>{{ fmtNum(summary.exists || 0) }}</b> уже были</span
			>
			<span v-if="summary.failed" class="export-stat err">
				<b>{{ fmtNum(summary.failed) }}</b> ошибок
			</span>
			<span class="export-stat">
				<b>{{ fmtNum(summary.total ?? resultItems.length) }}</b> всего
			</span>
		</div>
		<div class="export-hint" style="margin-top: 10px">
			Проект OpenCode: <code>{{ summary.directory || dialog.directory || '' }}</code>
			<template v-if="!summary.project">
				· новый или неизвестный существующему списку</template
			>
		</div>
		<div
			v-if="dialog.kind === 'session' && singleItem && singleItem.status === 'imported'"
			class="export-hint"
		>
			Сессия в OpenCode: <code>{{ singleItem.openCodeSessionId || '' }}</code>
		</div>
		<div
			v-if="dialog.kind === 'session' && singleItem && singleItem.status === 'exists'"
			class="export-hint"
		>
			Эта сессия уже была импортирована ранее — повторный импорт ничего не меняет.
		</div>
		<div v-if="dialog.kind !== 'session' && summary.imported" class="export-hint">
			Откройте OpenCode — новые сессии появятся в этом проекте вместе с остальными.
		</div>
		<ul v-if="resultErrors.length" class="export-errors">
			<li v-for="(e, idx) in resultErrors.slice(0, 25)" :key="idx">
				<b>{{ e.title || e.sessionId || '' }}</b> — {{ e.error || 'неизвестная ошибка' }}
			</li>
			<li v-if="resultErrors.length > 25">…и ещё {{ resultErrors.length - 25 }}</li>
		</ul>
		<div v-if="elapsedLabel" class="export-hint">Время импорта: {{ elapsedLabel }}</div>
	</div>
	<div class="modal-actions">
		<button class="btn btn-accent" type="button" @click="closeExportDialog()">
			Готово
		</button>
	</div>
</template>

<style scoped>
.export-result {
	margin-top: 14px;
	padding: 12px 13px;
	border: 1px solid var(--border-soft);
	border-radius: 11px;
	background: var(--bg-elev-2);
	font-size: 13px;
	color: var(--text-dim);
	line-height: 1.5;
}

.export-result-title {
	font-size: 13.5px;
	font-weight: 680;
	color: var(--text);
	margin-bottom: 7px;
}

.export-stats {
	display: flex;
	flex-wrap: wrap;
	gap: 6px;
	margin-top: 8px;
}

.export-stat {
	padding: 4px 9px;
	border: 1px solid var(--border);
	border-radius: 8px;
	background: var(--bg-elev);
	font-size: 12px;
	color: var(--text-dim);
}

.export-stat b {
	color: var(--text);
	font-size: 13px;
}

.export-stat.ok b {
	color: var(--ok);
}

.export-stat.warn b {
	color: var(--warn);
}

.export-stat.err b {
	color: var(--err);
}

.export-errors {
	list-style: none;
	margin: 10px 0 0;
	padding: 0;
	max-height: 170px;
	overflow: auto;
	display: flex;
	flex-direction: column;
	gap: 6px;
}

.export-errors li {
	font-size: 12px;
	color: var(--err);
	overflow-wrap: anywhere;
}

.export-hint {
	margin-top: 6px;
	font-size: 11.5px;
	line-height: 1.45;
	color: var(--muted);
}

.export-hint code,
.export-result code {
	font-family: var(--mono);
	font-size: 11.5px;
	color: var(--text);
	overflow-wrap: anywhere;
}

.modal-actions {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
	margin-top: 16px;
}

.modal-actions .spacer {
	flex: 1;
}
</style>
