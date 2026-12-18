<script setup lang="ts">
import { computed } from 'vue';
import type { ExportProgress } from '../../types';

const props = defineProps<{
  directory: string;
  progress: ExportProgress | null;
  count: number;
}>();

const current = computed(
  () => props.progress || { done: 0, total: props.count || 1, current: '' },
);
const pct = computed(() =>
  current.value.total
    ? Math.min(100, Math.round((current.value.done / current.value.total) * 100))
    : 0,
);
</script>

<template>
  <div class="export-note">Импортируем в OpenCode: <code>{{ directory }}</code></div>
  <div class="export-progress-wrap">
    <div class="export-progress-row">
      <span class="spinner"></span>
      <span id="export-progress-text">
        Обработано {{ current.done }} из {{ current.total }}
      </span>
    </div>
    <div class="progress-track">
      <div id="export-progress-fill" class="progress-fill" :style="{ width: pct + '%' }"></div>
    </div>
    <div id="export-progress-current" class="export-progress-current">
      {{ current.current ? `Текущая: ${current.current}` : '' }}
    </div>
  </div>
</template>
