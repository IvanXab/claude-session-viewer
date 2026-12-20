<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { Badge } from '@/components/ui/badge'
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
	<div class="item divider my-5 flex justify-center" :data-uuid="item.uuid ?? undefined">
		<Badge variant="outline" class="divider-pill gap-1.5 font-normal">
			<AppIcon name="layers" /><span>{{ label }}</span>
		</Badge>
	</div>
</template>
