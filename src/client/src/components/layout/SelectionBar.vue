<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useArchives } from '@/composables/useArchives'
import { useExport } from '@/composables/useExport'
import { useSelection } from '@/composables/useSelection'

const { currentRootSessions } = useArchives()
const { selectedCount, allSelected, selectionHint, selectionSelectAll, clearSelection } = useSelection()
const { openExportDialog } = useExport()
</script>

<template>
	<Card
		id="selection-bar"
		class="fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 flex-row items-center justify-between gap-3 rounded-xl px-4 py-3 shadow-lg max-[900px]:flex-col max-[900px]:items-stretch"
		:hidden="selectedCount === 0"
		role="region"
		aria-label="Выбранные сессии"
	>
		<div class="flex min-w-0 flex-col gap-0.5">
			<span id="selection-count" class="truncate text-sm font-medium">
				Выбрано: {{ selectedCount }} из {{ currentRootSessions.length }}
			</span>
			<span id="selection-hint" class="truncate text-xs text-muted-foreground">{{ selectionHint }}</span>
		</div>
		<div class="flex flex-wrap items-center justify-end gap-2 max-[900px]:justify-start">
			<Button variant="outline" size="sm" type="button" @click="selectionSelectAll">
				{{ allSelected ? 'Снять выбор' : 'Выбрать все' }}
			</Button>
			<Button v-if="!allSelected" variant="outline" size="sm" type="button" @click="clearSelection">
				Снять выбор
			</Button>
			<Button
				id="selection-export-btn"
				size="sm"
				type="button"
				class="max-[900px]:flex-1"
				@click="openExportDialog('selected')"
			>
				Экспортировать выбранные ({{ selectedCount }})
			</Button>
		</div>
	</Card>
</template>
