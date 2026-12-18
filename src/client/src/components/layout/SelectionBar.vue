<script setup lang="ts">
import { useArchives } from '@/composables/useArchives'
import { useExport } from '@/composables/useExport'
import { useSelection } from '@/composables/useSelection'

const { currentRootSessions } = useArchives()
const { selectedCount, allSelected, selectionHint, selectionSelectAll, clearSelection } =
	useSelection()
const { openExportDialog } = useExport()
</script>

<template>
	<div
		id="selection-bar"
		class="selection-bar"
		:hidden="selectedCount === 0"
		role="region"
		aria-label="Выбранные сессии"
	>
		<div class="selection-info">
			<span id="selection-count" class="selection-count">
				Выбрано: {{ selectedCount }} из {{ currentRootSessions.length }}
			</span>
			<span id="selection-hint" class="selection-hint">{{ selectionHint }}</span>
		</div>
		<div class="selection-actions">
			<button class="btn btn-sm" type="button" @click="selectionSelectAll">
				<span>{{ allSelected ? 'Снять выбор' : 'Выбрать все' }}</span>
			</button>
			<button class="btn btn-sm" type="button" @click="clearSelection">
				Снять выбор
			</button>
			<button
				id="selection-export-btn"
				class="btn btn-sm btn-accent"
				type="button"
				@click="openExportDialog('selected')"
			>
				Экспортировать выбранные ({{ selectedCount }})
			</button>
		</div>
	</div>
</template>

<style scoped>
.selection-bar {
	position: fixed;
	left: 50%;
	bottom: 20px;
	transform: translateX(-50%);
	z-index: 45;
	display: flex;
	align-items: center;
	gap: 14px;
	max-width: calc(100vw - 28px);
	padding: 9px 11px 9px 15px;
	background: var(--bg-elev);
	border: 1px solid var(--accent-border);
	border-radius: 13px;
	box-shadow: var(--shadow);
}

.selection-info {
	display: flex;
	flex-direction: column;
	gap: 1px;
	min-width: 0;
}

.selection-count {
	font-size: 12.5px;
	font-weight: 650;
	line-height: 1.3;
	color: var(--text);
	white-space: nowrap;
}

.selection-hint {
	font-size: 11px;
	line-height: 1.3;
	color: var(--muted);
	max-width: 210px;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.selection-actions {
	display: flex;
	align-items: center;
	gap: 6px;
	flex-wrap: wrap;
	justify-content: flex-end;
}

@media (max-width: 900px) {
	.selection-bar {
		left: 10px;
		right: 10px;
		bottom: 10px;
		transform: none;
		max-width: none;
		flex-direction: column;
		align-items: stretch;
		gap: 8px;
		padding: 10px 11px;
	}

	.selection-hint {
		max-width: 100%;
	}

	.selection-actions {
		justify-content: flex-start;
	}

	.selection-actions .btn-accent {
		flex: 1;
		justify-content: center;
	}
}
</style>
