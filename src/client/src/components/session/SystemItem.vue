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
	<div v-if="isLocalCommand" class="item sysline" :data-uuid="item.uuid ?? undefined">
		<div class="sys-note">
			<div class="sys-note-title">
				<AppIcon name="terminal" /><span>{{ head }}</span>
			</div>
			<div v-if="text" class="sys-note-body" v-html="textHtml"></div>
		</div>
	</div>
	<div v-else class="item sysline" :data-uuid="item.uuid ?? undefined">
		<div class="sys-note sys-note-plain" v-html="textHtml"></div>
	</div>
</template>

<style scoped>
.item.sysline {
	margin: 12px 0;
}

.sys-note {
	border: 1px solid var(--border);
	border-radius: 11px;
	background: var(--bg-elev);
	padding: 9px 12px;
	font-size: 12.5px;
	color: var(--text-dim);
	max-width: 100%;
}

.sys-note-title {
	display: flex;
	align-items: center;
	gap: 6px;
	font-weight: 650;
	color: var(--text-dim);
	font-size: 12px;
	margin-bottom: 3px;
}

.sys-note-body {
	font-family: var(--mono);
	font-size: 12px;
	line-height: 1.5;
	white-space: pre-wrap;
	overflow-wrap: anywhere;
	max-height: 240px;
	overflow: auto;
}

.sys-note-plain {
	font-family: var(--font);
	font-size: 12.5px;
	white-space: pre-wrap;
	overflow-wrap: anywhere;
}
</style>
