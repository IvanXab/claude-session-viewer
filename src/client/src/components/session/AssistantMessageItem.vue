<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import MarkdownBlock from '@/components/ui/MarkdownBlock.vue'
import type { AssistantItem } from '@/types'
import { fmtTime } from '@/utils/format'

const props = defineProps<{
	item: AssistantItem
}>()

const time = computed(() => fmtTime(props.item.ts))
</script>

<template>
	<div
		class="item assistant my-4 flex items-start gap-3 max-[900px]:gap-2"
		:data-uuid="item.uuid ?? undefined"
	>
		<div
			class="avatar avatar-ai flex size-8 flex-none items-center justify-center rounded-lg border bg-muted text-muted-foreground select-none max-[900px]:size-7"
			aria-hidden="true"
		>
			<AppIcon name="sparkles" />
		</div>
		<div class="assistant-body min-w-0 flex-1 pt-px">
			<div class="msg-head mb-1.5 flex min-h-5 items-center gap-2 text-xs text-muted-foreground">
				<span class="who text-sm font-medium text-foreground">Claude</span><time>{{ time }}</time>
			</div>
			<MarkdownBlock :source="item.text" />
		</div>
	</div>
</template>
