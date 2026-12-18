<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from '../ui/AppIcon.vue';
import ExportForm from './ExportForm.vue';
import ExportProgress from './ExportProgress.vue';
import ExportResult from './ExportResult.vue';
import type { OpenCodeImportSummary } from '../../types';
import { plural } from '../../utils/format';
import { useExport } from '../../composables/useExport';

const { dialog, closeExportDialog, downloadOpenCodeJson } = useExport();

const status = computed(() => dialog.value?.status ?? null);
const busyDisabled = computed(() => Boolean(dialog.value?.busy));
const summary = computed<OpenCodeImportSummary | null>(() => dialog.value?.result ?? null);
</script>

<template>
  <div
    v-if="dialog"
    id="export-modal"
    class="modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="export-title"
  >
    <div class="modal-backdrop" @click="closeExportDialog()"></div>
    <div id="export-card" class="modal-card">
      <div class="modal-head">
        <div>
          <div id="export-title" class="modal-title">Экспорт в OpenCode</div>
          <div class="modal-sub">
            {{ dialog.title
            }}<template v-if="dialog.kind !== 'session'">
              · {{ dialog.count }} {{ plural(dialog.count, 'сессия', 'сессии', 'сессий') }}
            </template>
          </div>
        </div>
        <button
          class="modal-close"
          type="button"
          aria-label="Закрыть"
          :disabled="busyDisabled"
          @click="closeExportDialog()"
        >
          <AppIcon name="x" />
        </button>
      </div>

      <template v-if="dialog.loading">
        <div class="export-loading">
          <span class="spinner"></span>
          <span>Проверяем OpenCode и выбираем проект…</span>
        </div>
      </template>

      <ExportProgress
        v-else-if="dialog.busy"
        :directory="dialog.directory"
        :progress="dialog.progress"
        :count="dialog.count"
      />

      <template v-else-if="!status">
        <div class="export-warning">
          {{ dialog.error || 'Не удалось получить статус OpenCode' }}
        </div>
        <div class="modal-actions">
          <span class="spacer"></span>
          <button class="btn" type="button" @click="closeExportDialog()">Закрыть</button>
        </div>
      </template>

      <template v-else-if="!status.available">
        <div class="export-warning">
          OpenCode CLI не найден. Нужна команда <code>opencode</code> в PATH или файл
          <code>~/.opencode/bin/opencode</code> (можно задать путь в переменной
          <code>OPENCODE_BIN</code> и перезапустить сервер просмотра).
        </div>
        <div class="modal-actions">
          <button
            v-if="dialog.kind === 'session'"
            class="btn"
            type="button"
            @click="downloadOpenCodeJson"
          >
            <AppIcon name="download" /><span>Скачать .json</span>
          </button>
          <span class="spacer"></span>
          <button class="btn" type="button" @click="closeExportDialog()">Закрыть</button>
        </div>
      </template>

      <ExportResult
        v-else-if="summary"
        :dialog="dialog"
        :summary="summary"
      />

      <ExportForm v-else :dialog="dialog" :status="status" />
    </div>
  </div>
</template>
