<script setup lang="ts">
import { useArchives } from '../../composables/useArchives';
import { useExport } from '../../composables/useExport';
import { useSelection } from '../../composables/useSelection';

const { currentRootSessions } = useArchives();
const { selectedCount, allSelected, selectionHint, selectionSelectAll, clearSelection } =
  useSelection();
const { openExportDialog } = useExport();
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
      <button class="btn btn-sm" type="button" @click="clearSelection">Снять выбор</button>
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
