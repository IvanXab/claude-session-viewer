<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { Badge } from '@/components/ui/badge'
import type { ToolResult } from '@/types'
import { enc } from '@/utils/format'

const props = defineProps<{
	result: ToolResult | null
	rootId: string
	sessionId: string
}>()

const isError = computed(() => Boolean(props.result?.isError))
const persisted = computed(() => props.result?.persisted ?? null)
const hasPersisted = computed(() => Boolean(persisted.value))
const persistedAvailable = computed(() => Boolean(persisted.value?.available))
const persistedSize = computed(() => persisted.value?.sizeLabel ?? '')
const toolFileUrl = computed(() =>
	persisted.value
		? `/api/roots/${enc(props.rootId)}/sessions/${enc(props.sessionId)}/toolfile/${enc(persisted.value.file)}`
		: '',
)
</script>

<template>
	<Badge v-if="isError" variant="destructive" class="badge badge-err">Ошибка</Badge>
	<template v-if="hasPersisted">
		<Badge v-if="persistedAvailable" as-child variant="secondary" class="badge badge-link">
			<a :href="toolFileUrl" target="_blank" rel="noopener">
				<AppIcon name="external" /><span>Полный вывод ({{ persistedSize }})</span>
			</a>
		</Badge>
		<Badge v-else variant="secondary" class="badge">
			<AppIcon name="fileText" /><span>Сохранённый вывод ({{ persistedSize }})</span>
		</Badge>
	</template>
</template>
