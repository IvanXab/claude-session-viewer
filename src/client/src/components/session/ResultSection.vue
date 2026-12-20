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
const hasBadges = computed(() => Boolean(res.value && (res.value.isError || res.value.persisted)))
const media = computed(() => res.value?.media ?? [])
</script>

<template>
	<div v-if="!hasResult" class="tblock mt-2.5 first:mt-0">
		<div class="text-sm text-muted-foreground">Результат не записан</div>
	</div>
	<template v-else>
		<div v-if="hasMedia" class="tblock mt-2.5 first:mt-0">
			<MediaGrid :media="media" :root-id="rootId" :session-id="sessionId" />
		</div>
		<CodeBlock v-if="hasText" :label="label" :text="text" wrap :error="isError">
			<template #badges>
				<ResultBadges :result="res" :root-id="rootId" :session-id="sessionId" />
			</template>
		</CodeBlock>
		<div v-else-if="!hasMedia" class="tblock mt-2.5 first:mt-0">
			<div class="muted-line flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
				<template v-if="hasBadges">
					<ResultBadges :result="res" :root-id="rootId" :session-id="sessionId" />
				</template>
				<template v-else>Пустой вывод</template>
			</div>
		</div>
		<div v-else-if="hasBadges" class="tblock mt-2.5 first:mt-0">
			<div class="tblock-head mb-2 flex items-center justify-between gap-2">
				<span class="tblock-label text-xs font-medium tracking-wide text-muted-foreground uppercase">{{
					label
				}}</span>
				<span class="code-actions inline-flex flex-wrap items-center justify-end gap-2">
					<ResultBadges :result="res" :root-id="rootId" :session-id="sessionId" />
				</span>
			</div>
		</div>
	</template>
</template>
