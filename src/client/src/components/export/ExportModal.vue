<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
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

function onOpenChange(open: boolean): void {
	if (!open) closeExportDialog()
}
</script>

<template>
	<Dialog :open="Boolean(dialog)" @update:open="onOpenChange">
		<DialogContent
			v-if="dialog"
			id="export-modal"
			:show-close-button="false"
			:portal-disabled="true"
			aria-modal="true"
			overlay-class="bg-black/80"
			class="max-h-[calc(100dvh-2rem)] overflow-y-auto"
		>
			<div id="export-card">
				<DialogHeader class="mb-4 flex-row items-start justify-between gap-4 space-y-0 text-left">
					<div class="grid gap-1.5">
						<DialogTitle id="export-title">Экспорт в OpenCode</DialogTitle>
						<DialogDescription>
							{{ dialog.title
							}}<template v-if="dialog.kind !== 'session'">
								· {{ dialog.count }}
								{{ plural(dialog.count, 'сессия', 'сессии', 'сессий') }}
							</template>
						</DialogDescription>
					</div>
					<Button
						variant="ghost"
						size="icon-sm"
						class="modal-close -mt-1 -mr-2"
						type="button"
						aria-label="Закрыть"
						:disabled="busyDisabled"
						@click="closeExportDialog()"
					>
						<AppIcon name="x" />
					</Button>
				</DialogHeader>

				<template v-if="dialog.loading">
					<div class="flex items-center gap-3 py-6 text-sm text-muted-foreground">
						<Spinner class="size-4" />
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
					<Alert variant="destructive">
						<AlertDescription>
							{{ dialog.error || 'Не удалось получить статус OpenCode' }}
						</AlertDescription>
					</Alert>
					<div class="mt-4 flex justify-end">
						<Button variant="outline" type="button" @click="closeExportDialog()">Закрыть</Button>
					</div>
				</template>

				<template v-else-if="!status.available">
					<Alert>
						<AlertTitle>OpenCode CLI не найден</AlertTitle>
						<AlertDescription>
							Нужна команда <code class="font-mono text-xs">opencode</code> в PATH или файл
							<code class="font-mono text-xs">~/.opencode/bin/opencode</code> (можно задать путь в переменной
							<code class="font-mono text-xs">OPENCODE_BIN</code> и перезапустить сервер просмотра).
						</AlertDescription>
					</Alert>
					<div class="mt-4 flex flex-wrap items-center gap-2">
						<Button
							v-if="dialog.kind === 'session'"
							variant="outline"
							type="button"
							@click="downloadOpenCodeJson"
						>
							<AppIcon name="download" /><span>Скачать .json</span>
						</Button>
						<span class="flex-1"></span>
						<Button variant="outline" type="button" @click="closeExportDialog()">Закрыть</Button>
					</div>
				</template>

				<ExportResult v-else-if="summary" :dialog="dialog" :summary="summary" />

				<ExportForm v-else :dialog="dialog" :status="status" />
			</div>
		</DialogContent>
	</Dialog>
</template>
