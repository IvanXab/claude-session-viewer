<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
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
	<span v-if="isError" class="badge badge-err">Ошибка</span>
	<template v-if="hasPersisted">
		<a
			v-if="persistedAvailable"
			class="badge badge-link"
			:href="toolFileUrl"
			target="_blank"
			rel="noopener"
		>
			<AppIcon name="external" /><span>Полный вывод ({{ persistedSize }})</span>
		</a>
		<span v-else class="badge">
			<AppIcon name="fileText" /><span>Сохранённый вывод ({{ persistedSize }})</span>
		</span>
	</template>
</template>

<style scoped>
.badge {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	padding: 1.5px 7px;
	border-radius: 6px;
	background: var(--chip-bg);
	color: var(--text-dim);
	font-size: 11px;
	font-weight: 550;
	line-height: 1.5;
	text-decoration: none;
	white-space: nowrap;
}

a.badge:hover {
	color: var(--text);
	background: var(--bg-elev-2);
}

.badge-err {
	background: var(--err-soft);
	color: var(--err);
}

.badge-link {
	background: var(--accent-soft);
	color: var(--accent-text);
}
</style>
