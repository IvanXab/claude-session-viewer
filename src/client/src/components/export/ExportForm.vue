<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { ExportDialogState, OpenCodeStatus } from '@/types'
import { plural, shortPath } from '@/utils/format'
import { useExport } from '@/composables/useExport'

const props = defineProps<{
	dialog: ExportDialogState
	status: OpenCodeStatus
}>()

const {
	closeExportDialog,
	pickDirectory,
	startExport,
	downloadOpenCodeJson,
	setDirectory,
	setModel,
} = useExport()

const advancedOpen = ref(false)

const projects = computed(() => props.status.projects || [])
const note = computed(() => {
	const dlg = props.dialog
	if (dlg.kind === 'session') return 'Сессия добавится в выбранный проект OpenCode.'
	if (dlg.kind === 'all') {
		return `Все ${dlg.count} ${plural(dlg.count, 'сессия', 'сессии', 'сессий')} добавятся в выбранный проект OpenCode.`
	}
	return `Выбранные сессии (${dlg.count}) добавятся в выбранный проект OpenCode.`
})
const canStart = computed(() => Boolean(String(props.dialog.directory || '').trim()))
const startLabel = computed(() => {
	if (props.dialog.kind === 'session') return 'Импортировать сессию'
	return `Импортировать ${props.dialog.count} ${plural(props.dialog.count, 'сессию', 'сессии', 'сессий')}`
})

watch(
	() => props.status,
	(status) => {
		advancedOpen.value = Boolean(
			props.dialog.model && props.dialog.model !== status.defaultModel,
		)
	},
	{ immediate: true },
)

function onDirectoryInput(event: Event): void {
	if (event.target instanceof HTMLInputElement) setDirectory(event.target.value)
}

function onModelInput(event: Event): void {
	if (event.target instanceof HTMLInputElement) setModel(event.target.value)
}

function onDetailsToggle(event: Event): void {
	if (event.target instanceof HTMLDetailsElement) advancedOpen.value = event.target.open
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
	/>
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
		/>
		<div class="export-hint">
			Формат <code>provider/model#variant</code>. Нужна для продолжения диалога в
			OpenCode; на просмотр истории не влияет.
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

<style scoped>
.export-note {
	margin: 12px 0 2px;
	padding: 9px 12px;
	border: 1px solid var(--border-soft);
	border-radius: 10px;
	background: var(--bg-elev-2);
	color: var(--text-dim);
	font-size: 12.5px;
	line-height: 1.5;
}

.field-label {
	display: block;
	margin: 14px 0 5px;
	font-size: 10.5px;
	font-weight: 700;
	letter-spacing: 0.08em;
	text-transform: uppercase;
	color: var(--muted);
}

.text-input {
	width: 100%;
	padding: 9px 11px;
	border: 1px solid var(--border);
	border-radius: 9px;
	background: var(--input-bg);
	color: var(--text);
	font-family: var(--mono);
	font-size: 12.5px;
	outline: none;
	transition:
		border-color 0.15s,
		box-shadow 0.15s;
}

.text-input:focus {
	border-color: var(--accent-border);
	box-shadow: 0 0 0 3px var(--accent-ring);
}

.export-hint {
	margin-top: 6px;
	font-size: 11.5px;
	line-height: 1.45;
	color: var(--muted);
}

.export-projects {
	display: flex;
	flex-wrap: wrap;
	gap: 6px;
	margin-top: 8px;
}

.chip-btn {
	max-width: 100%;
	padding: 3px 9px;
	border: 1px solid var(--border);
	border-radius: 999px;
	background: var(--bg-elev-2);
	color: var(--text-dim);
	font-family: var(--mono);
	font-size: 11px;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	cursor: pointer;
	transition:
		border-color 0.15s,
		color 0.15s,
		background 0.15s;
}

.chip-btn:hover {
	color: var(--text);
	border-color: var(--accent-border);
}

.chip-btn.active {
	color: var(--accent-text);
	border-color: var(--accent-border);
	background: var(--accent-soft);
}

.export-advanced {
	margin-top: 12px;
	font-size: 12.5px;
	color: var(--text-dim);
}

.export-advanced summary {
	cursor: pointer;
	color: var(--muted);
	font-size: 12px;
	font-weight: 600;
	margin-bottom: 4px;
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

.export-warning code,
.export-hint code {
	font-family: var(--mono);
	font-size: 11.5px;
	color: var(--text);
}
</style>
