<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import type { ThinkingItem } from '@/types'
import { fmtNum } from '@/utils/format'

const props = defineProps<{
	item: ThinkingItem
}>()

const open = ref(false)
const chars = computed(() => fmtNum((props.item.text || '').length))
</script>

<template>
	<Collapsible
		v-model:open="open"
		class="item thinking my-1.5 ml-[42px] rounded-lg border bg-card/50 max-[900px]:ml-0"
		:class="{ open }"
		:data-uuid="item.uuid ?? undefined"
	>
		<CollapsibleTrigger
			class="thinking-head flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
			type="button"
		>
			<span
				class="chev inline-flex text-muted-foreground transition-transform"
				:class="{ 'rotate-90': open }"
			>
				<AppIcon name="chevronRight" />
			</span>
			<span>Размышления</span>
			<span class="th-dim text-xs text-muted-foreground">{{ chars }} симв.</span>
		</CollapsibleTrigger>
		<CollapsibleContent>
			<div
				class="thinking-body px-4 pb-3 pl-8 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere] max-[900px]:pl-4"
			>
				{{ item.text || '' }}
			</div>
		</CollapsibleContent>
	</Collapsible>
</template>
