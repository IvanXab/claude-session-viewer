<script setup lang="ts">
import { computed } from 'vue'
import CodeBlock from '@/components/ui/CodeBlock.vue'
import MediaGrid from '@/components/ui/MediaGrid.vue'
import ResultBadges from '@/components/session/ResultBadges.vue'
import type { ToolItem, ToolResult } from '@/types'

const props = withDefaults(
	defineProps<{
		item: ToolItem
		rootId: string
		sessionId: string
		label?: string
	}>(),
	{ label: 'Результат' },
)

const res = computed<ToolResult | null>(() => props.item.result)
const hasResult = computed(() => Boolean(res.value))
const hasMedia = computed(() => Boolean(res.value?.media && res.value.media.length))
const hasText = computed(() => Boolean(res.value?.text))
const text = computed(() => res.value?.text ?? '')
const isError = computed(() => Boolean(res.value?.isError))
const hasBadges = computed(() =>
	Boolean(res.value && (res.value.isError || res.value.persisted)),
)
const media = computed(() => res.value?.media ?? [])
</script>

<template>
	<div v-if="!hasResult" class="tblock">
		<div class="muted-line">Результат не записан</div>
	</div>
	<template v-else>
		<div v-if="hasMedia" class="tblock">
			<MediaGrid :media="media" :root-id="rootId" :session-id="sessionId" />
		</div>
		<CodeBlock v-if="hasText" :label="label" :text="text" wrap :error="isError">
			<template #badges>
				<ResultBadges :result="res" :root-id="rootId" :session-id="sessionId" />
			</template>
		</CodeBlock>
		<div v-else-if="!hasMedia" class="tblock">
			<div class="muted-line">
				<template v-if="hasBadges">
					<ResultBadges :result="res" :root-id="rootId" :session-id="sessionId" />
				</template>
				<template v-else>Пустой вывод</template>
			</div>
		</div>
		<div v-else-if="hasBadges" class="tblock">
			<div class="tblock-head">
				<span class="tblock-label">{{ label }}</span>
				<span class="code-actions">
					<ResultBadges :result="res" :root-id="rootId" :session-id="sessionId" />
				</span>
			</div>
		</div>
	</template>
</template>

<style scoped>
.tblock {
	margin-top: 10px;
}

.tblock:first-child {
	margin-top: 0;
}

.tblock-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	margin-bottom: 6px;
}

.tblock-label {
	font-size: 10.5px;
	font-weight: 700;
	letter-spacing: 0.08em;
	text-transform: uppercase;
	color: var(--muted);
}

.code-actions {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	flex-wrap: wrap;
	justify-content: flex-end;
}

.muted-line {
	color: var(--muted);
	font-size: 12.5px;
	padding: 3px 0;
}

.muted-line :deep(.badge) {
	margin-right: 4px;
}
</style>
