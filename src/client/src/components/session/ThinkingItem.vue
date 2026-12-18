<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { ThinkingItem } from '@/types'
import { fmtNum } from '@/utils/format'

const props = defineProps<{
	item: ThinkingItem
}>()

const open = ref(false)
const chars = computed(() => fmtNum((props.item.text || '').length))
</script>

<template>
	<div class="item thinking" :class="{ open }" :data-uuid="item.uuid ?? undefined">
		<button
			class="thinking-head"
			type="button"
			:aria-expanded="open ? 'true' : 'false'"
			@click="open = !open"
		>
			<span class="chev"><AppIcon name="chevronRight" /></span>
			<span>Размышления</span>
			<span class="th-dim">{{ chars }} симв.</span>
		</button>
		<div class="thinking-body">{{ item.text || '' }}</div>
	</div>
</template>

<style scoped>
.item.thinking {
	margin: 6px 0 6px 42px;
	border: 1px solid var(--border);
	border-radius: 11px;
	background: color-mix(in srgb, var(--bg-elev) 55%, transparent);
}

.thinking-head {
	display: flex;
	align-items: center;
	gap: 7px;
	width: 100%;
	padding: 7px 11px;
	border: 0;
	background: transparent;
	color: var(--text-dim);
	font-size: 12.5px;
	cursor: pointer;
	text-align: left;
	border-radius: 11px;
}

.thinking-head:hover {
	color: var(--text);
	background: var(--hover);
}

.thinking-head .chev {
	display: inline-flex;
	color: var(--muted);
	transition: transform 0.15s;
}

.item.thinking.open .thinking-head .chev {
	transform: rotate(90deg);
}

.thinking-head .th-dim {
	color: var(--muted);
	font-size: 11.5px;
}

.thinking-body {
	display: none;
	padding: 2px 13px 11px 31px;
	font-size: 13px;
	line-height: 1.58;
	color: var(--text-dim);
	white-space: pre-wrap;
	overflow-wrap: anywhere;
}

.item.thinking.open .thinking-body {
	display: block;
}

@media (max-width: 900px) {
	.item.thinking {
		margin-left: 0;
	}
}
</style>
