<script setup lang="ts">
import { computed } from 'vue'
import { Progress } from '@/components/ui/progress'
import { Spinner } from '@/components/ui/spinner'
import type { ExportProgress } from '@/types'

const props = defineProps<{
	directory: string
	progress: ExportProgress | null
	count: number
}>()

const current = computed(() => props.progress || { done: 0, total: props.count || 1, current: '' })
const pct = computed(() =>
	current.value.total ? Math.min(100, Math.round((current.value.done / current.value.total) * 100)) : 0,
)
</script>

<template>
	<div class="mt-4 rounded-lg border bg-muted/40 p-3 text-sm text-muted-foreground">
		Импортируем в OpenCode:
		<code class="font-mono text-xs text-foreground [overflow-wrap:anywhere]">{{ directory }}</code>
	</div>
	<div class="mt-3 rounded-lg border p-4">
		<div class="flex items-center gap-3 text-sm text-muted-foreground">
			<Spinner class="size-4" />
			<span id="export-progress-text">Обработано {{ current.done }} из {{ current.total }}</span>
		</div>
		<Progress id="export-progress" class="mt-3" :model-value="pct" aria-label="Прогресс импорта" />
		<div id="export-progress-current" class="mt-2 truncate text-xs text-muted-foreground">
			{{ current.current ? `Текущая: ${current.current}` : '' }}
		</div>
	</div>
</template>
