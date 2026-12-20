<script setup lang="ts">
import { computed } from 'vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
const singleItem = computed(() => (props.dialog.kind === 'session' ? (resultItems.value[0] ?? null) : null))

const resultHeading = computed(() => {
	if (resultErrors.value.length || props.summary.failed) return 'Импорт завершён с ошибками'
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
	<div class="mt-4 rounded-lg border p-4 text-sm">
		<div class="mb-3 font-medium">{{ resultHeading }}</div>
		<div class="flex flex-wrap gap-2">
			<Badge variant="secondary" class="gap-1 font-normal">
				<b class="font-semibold text-success">{{ fmtNum(summary.imported || 0) }}</b> добавлено
			</Badge>
			<Badge variant="secondary" class="gap-1 font-normal">
				<b class="font-semibold">{{ fmtNum(summary.exists || 0) }}</b> уже были
			</Badge>
			<Badge v-if="summary.failed" variant="secondary" class="gap-1 font-normal">
				<b class="font-semibold text-destructive">{{ fmtNum(summary.failed) }}</b> ошибок
			</Badge>
			<Badge variant="secondary" class="gap-1 font-normal">
				<b class="font-semibold">{{ fmtNum(summary.total ?? resultItems.length) }}</b> всего
			</Badge>
		</div>
		<div class="mt-3 text-xs text-muted-foreground">
			Проект OpenCode:
			<code class="font-mono text-foreground [overflow-wrap:anywhere]">{{
				summary.directory || dialog.directory || ''
			}}</code>
			<template v-if="!summary.project"> · новый или неизвестный существующему списку</template>
		</div>
		<div
			v-if="dialog.kind === 'session' && singleItem && singleItem.status === 'imported'"
			class="mt-2 text-xs text-muted-foreground"
		>
			Сессия в OpenCode:
			<code class="font-mono text-foreground [overflow-wrap:anywhere]">{{
				singleItem.openCodeSessionId || ''
			}}</code>
		</div>
		<div
			v-if="dialog.kind === 'session' && singleItem && singleItem.status === 'exists'"
			class="mt-2 text-xs text-muted-foreground"
		>
			Эта сессия уже была импортирована ранее — повторный импорт ничего не меняет.
		</div>
		<div v-if="dialog.kind !== 'session' && summary.imported" class="mt-2 text-xs text-muted-foreground">
			Откройте OpenCode — новые сессии появятся в этом проекте вместе с остальными.
		</div>
		<ul
			v-if="resultErrors.length"
			class="mt-3 max-h-44 list-none space-y-1 overflow-auto p-0 text-xs text-destructive"
		>
			<li v-for="(e, idx) in resultErrors.slice(0, 25)" :key="idx">
				<b>{{ e.title || e.sessionId || '' }}</b> — {{ e.error || 'неизвестная ошибка' }}
			</li>
			<li v-if="resultErrors.length > 25">…и ещё {{ resultErrors.length - 25 }}</li>
		</ul>
		<div v-if="elapsedLabel" class="mt-2 text-xs text-muted-foreground">
			Время импорта: {{ elapsedLabel }}
		</div>
	</div>
	<div class="mt-6 flex justify-end">
		<Button type="button" @click="closeExportDialog()">Готово</Button>
	</div>
</template>
