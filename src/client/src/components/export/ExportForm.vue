<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import AppIcon from '../ui/AppIcon.vue';
import type { ExportDialogState, OpenCodeStatus } from '../../types';
import { plural, shortPath } from '../../utils/format';
import { useExport } from '../../composables/useExport';

const props = defineProps<{
  dialog: ExportDialogState;
  status: OpenCodeStatus;
}>();

const {
  closeExportDialog,
  pickDirectory,
  startExport,
  downloadOpenCodeJson,
  setDirectory,
  setModel,
} = useExport();

const advancedOpen = ref(false);

const projects = computed(() => props.status.projects || []);
const note = computed(() => {
  const dlg = props.dialog;
  if (dlg.kind === 'session') return 'Сессия добавится в выбранный проект OpenCode.';
  if (dlg.kind === 'all') {
    return `Все ${dlg.count} ${plural(dlg.count, 'сессия', 'сессии', 'сессий')} добавятся в выбранный проект OpenCode.`;
  }
  return `Выбранные сессии (${dlg.count}) добавятся в выбранный проект OpenCode.`;
});
const canStart = computed(() => Boolean(String(props.dialog.directory || '').trim()));
const startLabel = computed(() => {
  if (props.dialog.kind === 'session') return 'Импортировать сессию';
  return `Импортировать ${props.dialog.count} ${plural(props.dialog.count, 'сессию', 'сессии', 'сессий')}`;
});

watch(
  () => props.status,
  (status) => {
    advancedOpen.value = Boolean(
      props.dialog.model && props.dialog.model !== status.defaultModel,
    );
  },
  { immediate: true },
);

function onDirectoryInput(event: Event): void {
  if (event.target instanceof HTMLInputElement) setDirectory(event.target.value);
}

function onModelInput(event: Event): void {
  if (event.target instanceof HTMLInputElement) setModel(event.target.value);
}

function onDetailsToggle(event: Event): void {
  if (event.target instanceof HTMLDetailsElement) advancedOpen.value = event.target.open;
}
</script>

<template>
  <div class="export-note">
    {{ note }} Существующие сессии OpenCode не изменяются; уже импортированные ранее
    пропускаются.
  </div>
  <label class="field-label" for="export-directory">Каталог проекта OpenCode</label>
  <input
    id="export-directory"
    class="text-input"
    type="text"
    list="export-directory-list"
    spellcheck="false"
    autocomplete="off"
    :value="dialog.directory"
    placeholder="/путь/к/проекту"
    @input="onDirectoryInput"
  >
  <datalist id="export-directory-list">
    <option v-for="p in projects" :key="p.directory" :value="p.directory"></option>
  </datalist>
  <template v-if="projects.length">
    <div class="export-hint">Существующие проекты OpenCode:</div>
    <div class="export-projects">
      <button
        v-for="p in projects"
        :key="p.directory"
        class="chip-btn"
        :class="{ active: p.directory === dialog.directory }"
        type="button"
        :title="p.directory"
        @click="pickDirectory(p.directory)"
      >
        {{ shortPath(p.directory, 2) }}
      </button>
    </div>
  </template>
  <div v-else class="export-hint">
    Если проекта для этого каталога ещё нет, OpenCode создаст его при импорте. Каталог
    должен существовать.
  </div>
  <details class="export-advanced" :open="advancedOpen" @toggle="onDetailsToggle">
    <summary>Модель для продолжения</summary>
    <input
      id="export-model"
      class="text-input"
      type="text"
      spellcheck="false"
      autocomplete="off"
      :value="dialog.model || status.defaultModel || ''"
      placeholder="provider/model#variant"
      @input="onModelInput"
    >
    <div class="export-hint">
      Формат <code>provider/model#variant</code>. Нужна для продолжения диалога в OpenCode;
      на просмотр истории не влияет.
    </div>
  </details>
  <div v-if="dialog.error" class="export-warning">{{ dialog.error }}</div>
  <div class="modal-actions">
    <button
      id="export-start"
      class="btn btn-accent"
      type="button"
      :disabled="!canStart"
      @click="startExport"
    >
      <AppIcon name="upload" /><span>{{ startLabel }}</span>
    </button>
    <button
      v-if="dialog.kind === 'session'"
      class="btn"
      type="button"
      title="Скачать JSON-файл для opencode session import"
      @click="downloadOpenCodeJson"
    >
      <AppIcon name="download" /><span>Скачать .json</span>
    </button>
    <span class="spacer"></span>
    <button class="btn" type="button" @click="closeExportDialog()">Отмена</button>
  </div>
</template>
