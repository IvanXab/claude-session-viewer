<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ExportDialogState, OpenCodeStatus } from '@/types'
import { plural, shortPath } from '@/utils/format'
import { useExport } from '@/composables/useExport'

const props = defineProps<{
	dialog: ExportDialogState
	status: OpenCodeStatus
}>()

const { closeExportDialog, pickDirectory, startExport, downloadOpenCodeJson, setDirectory, setModel } =
	useExport()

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
		advancedOpen.value = Boolean(props.dialog.model && props.dialog.model !== status.defaultModel)
	},
	{ immediate: true },
)

function onDirectoryInput(value: string | number): void {
	setDirectory(String(value))
}

function onModelInput(value: string | number): void {
	setModel(String(value))
}
</script>

<template>
	<div class="rounded-lg border bg-muted/40 p-3 text-sm text-muted-foreground">
		{{ note }} Существующие сессии OpenCode не изменяются; уже импортированные ранее пропускаются.
	</div>
	<Label for="export-directory" class="mt-4 mb-2">Каталог проекта OpenCode</Label>
	<Input
		id="export-directory"
		type="text"
		list="export-directory-list"
		spellcheck="false"
		autocomplete="off"
		:model-value="dialog.directory"
		placeholder="/путь/к/проекту"
		class="font-mono"
		@update:model-value="onDirectoryInput"
	/>
	<datalist id="export-directory-list">
		<option v-for="p in projects" :key="p.directory" :value="p.directory"></option>
	</datalist>
	<template v-if="projects.length">
		<div class="mt-2 text-xs text-muted-foreground">Существующие проекты OpenCode:</div>
		<div class="mt-2 flex flex-wrap gap-2">
			<Button
				v-for="p in projects"
				:key="p.directory"
				:variant="p.directory === dialog.directory ? 'secondary' : 'outline'"
				size="xs"
				class="max-w-full font-mono"
				type="button"
				:title="p.directory"
				@click="pickDirectory(p.directory)"
			>
				{{ shortPath(p.directory, 2) }}
			</Button>
		</div>
	</template>
	<div v-else class="mt-2 text-xs text-muted-foreground">
		Если проекта для этого каталога ещё нет, OpenCode создаст его при импорте. Каталог должен существовать.
	</div>
	<Collapsible v-model:open="advancedOpen" class="mt-4">
		<CollapsibleTrigger as-child>
			<Button variant="ghost" size="sm" class="-ml-2" type="button">
				<span class="inline-flex transition-transform" :class="{ 'rotate-90': advancedOpen }">
					<AppIcon name="chevronRight" />
				</span>
				<span>Модель для продолжения</span>
			</Button>
		</CollapsibleTrigger>
		<CollapsibleContent class="mt-2 space-y-2">
			<Input
				id="export-model"
				type="text"
				spellcheck="false"
				autocomplete="off"
				:model-value="dialog.model || status.defaultModel || ''"
				placeholder="provider/model#variant"
				class="font-mono"
				@update:model-value="onModelInput"
			/>
			<div class="text-xs text-muted-foreground">
				Формат <code class="font-mono text-foreground">provider/model#variant</code>. Нужна для продолжения
				диалога в OpenCode; на просмотр истории не влияет.
			</div>
		</CollapsibleContent>
	</Collapsible>
	<Alert v-if="dialog.error" variant="destructive" class="mt-4">
		<AlertDescription>{{ dialog.error }}</AlertDescription>
	</Alert>
	<div class="mt-6 flex flex-wrap items-center gap-2">
		<Button id="export-start" type="button" :disabled="!canStart" @click="startExport">
			<AppIcon name="upload" /><span>{{ startLabel }}</span>
		</Button>
		<Button
			v-if="dialog.kind === 'session'"
			variant="outline"
			type="button"
			title="Скачать JSON-файл для opencode session import"
			@click="downloadOpenCodeJson"
		>
			<AppIcon name="download" /><span>Скачать .json</span>
		</Button>
		<span class="flex-1"></span>
		<Button variant="outline" type="button" @click="closeExportDialog()">Отмена</Button>
	</div>
</template>
