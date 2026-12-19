<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { CompactItem } from '@/types'
import { fmtNum } from '@/utils/format'

const props = defineProps<{
	item: CompactItem
}>()

const label = computed(() => {
	const bits = ['Контекст сжат']
	if (props.item.preTokens != null || props.item.postTokens != null) {
		const pre = props.item.preTokens != null ? fmtNum(props.item.preTokens) : '?'
		const post = props.item.postTokens != null ? fmtNum(props.item.postTokens) : '?'
		bits.push(`${pre} → ${post} токенов`)
	}
	if (props.item.trigger === 'auto') bits.push('автоматически')
	else if (props.item.trigger === 'manual') bits.push('вручную')

	return bits.join(' · ')
})
</script>

<template>
	<div class="item divider" :data-uuid="item.uuid ?? undefined">
		<div class="divider-pill">
			<AppIcon name="layers" /><span>{{ label }}</span>
		</div>
	</div>
</template>

<style scoped>
.item.divider {
	display: flex;
	justify-content: center;
	margin: 20px 0;
}

.divider-pill {
	display: inline-flex;
	align-items: center;
	gap: 7px;
	padding: 5px 13px;
	border-radius: 999px;
	background: var(--bg-elev);
	border: 1px solid var(--border);
	color: var(--text-dim);
	font-size: 12px;
	line-height: 1.45;
	text-align: center;
}

.divider-pill svg {
	color: var(--muted);
}
</style>
