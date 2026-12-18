<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import ExportForm from '@/components/export/ExportForm.vue'
import ExportProgress from '@/components/export/ExportProgress.vue'
import ExportResult from '@/components/export/ExportResult.vue'
import type { OpenCodeImportSummary } from '@/types'
import { plural } from '@/utils/format'
import { useExport } from '@/composables/useExport'

const { dialog, closeExportDialog, downloadOpenCodeJson } = useExport()

const status = computed(() => dialog.value?.status ?? null)
const busyDisabled = computed(() => Boolean(dialog.value?.busy))
const summary = computed<OpenCodeImportSummary | null>(() => dialog.value?.result ?? null)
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
							· {{ dialog.count }}
							{{ plural(dialog.count, 'сессия', 'сессии', 'сессий') }}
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

			<ExportResult v-else-if="summary" :dialog="dialog" :summary="summary" />

			<ExportForm v-else :dialog="dialog" :status="status" />
		</div>
	</div>
</template>

<style scoped>
.modal {
	position: fixed;
	inset: 0;
	z-index: 110;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 22px;
}

.modal-backdrop {
	position: absolute;
	inset: 0;
	background: rgba(4, 6, 12, 0.72);
	-webkit-backdrop-filter: blur(3px);
	backdrop-filter: blur(3px);
}

.modal-card {
	position: relative;
	z-index: 1;
	width: min(640px, 100%);
	max-height: calc(100vh - 44px);
	max-height: calc(100dvh - 44px);
	overflow: auto;
	background: var(--bg-elev);
	border: 1px solid var(--border);
	border-radius: 16px;
	box-shadow: var(--shadow);
	padding: 20px 22px 18px;
}

.modal-head {
	display: flex;
	align-items: flex-start;
	justify-content: space-between;
	gap: 12px;
}

.modal-title {
	font-size: 18px;
	font-weight: 700;
	letter-spacing: -0.01em;
	line-height: 1.3;
}

.modal-sub {
	margin-top: 4px;
	font-size: 12.5px;
	line-height: 1.45;
	color: var(--text-dim);
	overflow-wrap: anywhere;
}

.modal-close {
	flex: none;
	width: 30px;
	height: 30px;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	border: 0;
	border-radius: 8px;
	background: transparent;
	color: var(--muted);
	cursor: pointer;
}

.modal-close:hover {
	background: var(--hover);
	color: var(--text);
}

.modal-close[disabled] {
	opacity: 0.35;
	cursor: default;
}

.export-warning {
	margin-top: 12px;
	padding: 10px 12px;
	border: 1px solid rgba(232, 180, 90, 0.45);
	border-radius: 10px;
	background: rgba(232, 180, 90, 0.09);
	color: var(--text-dim);
	font-size: 12.5px;
	line-height: 1.5;
}

.export-warning code {
	font-family: var(--mono);
	font-size: 11.5px;
	color: var(--text);
}

.export-loading {
	display: flex;
	align-items: center;
	gap: 10px;
	padding: 26px 4px 10px;
	color: var(--text-dim);
	font-size: 13px;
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

@media (max-width: 900px) {
	.modal {
		padding: 12px;
	}

	.modal-card {
		padding: 16px 15px 14px;
		max-height: calc(100dvh - 24px);
	}
}
</style>
