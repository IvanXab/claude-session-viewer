<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { OrphanResultItem } from '@/types'
import { renderPlainText } from '@/markdown'

const props = defineProps<{
	item: OrphanResultItem
}>()

const textHtml = computed(() =>
	renderPlainText((props.item.result?.text || '').slice(0, 4000)),
)
</script>

<template>
	<div class="item sysline">
		<div class="sys-note">
			<div class="sys-note-title">
				<AppIcon name="terminal" /><span>Результат инструмента</span>
			</div>
			<div class="sys-note-body" v-html="textHtml"></div>
		</div>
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
</style>
