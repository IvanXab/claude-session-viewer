<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { SystemItem } from '@/types'
import { renderPlainText } from '@/markdown'
import { stripLocalTags } from '@/utils/format'

const props = defineProps<{
	item: SystemItem
}>()

const isLocalCommand = computed(() => props.item.subtype === 'local_command')
const text = computed(() => stripLocalTags(props.item.text || ''))
const textHtml = computed(() => renderPlainText(text.value))
const head = computed(() =>
	props.item.command
		? `Команда /${props.item.command}${props.item.args ? ' ' + props.item.args : ''}`
		: 'Локальная команда',
)
</script>

<template>
	<div v-if="isLocalCommand" class="item sysline my-3" :data-uuid="item.uuid ?? undefined">
		<div class="sys-note rounded-lg border bg-card px-4 py-3 text-sm text-card-foreground">
			<div class="sys-note-title mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
				<AppIcon name="terminal" /><span>{{ head }}</span>
			</div>
			<div
				v-if="text"
				class="sys-note-body max-h-60 overflow-auto font-mono text-xs leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere] [&_a]:text-primary [&_a]:underline"
				v-html="textHtml"
			></div>
		</div>
	</div>
	<div v-else class="item sysline my-3" :data-uuid="item.uuid ?? undefined">
		<div
			class="sys-note sys-note-plain rounded-lg border bg-card px-4 py-3 text-sm whitespace-pre-wrap text-card-foreground [overflow-wrap:anywhere] [&_a]:text-primary [&_a]:underline"
			v-html="textHtml"
		></div>
	</div>
</template>
