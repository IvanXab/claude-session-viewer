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
	<div class="item assistant" :data-uuid="item.uuid ?? undefined">
		<div class="avatar avatar-ai" aria-hidden="true"><AppIcon name="sparkles" /></div>
		<div class="assistant-body">
			<div class="msg-head">
				<span class="who">Claude</span><time>{{ time }}</time>
			</div>
			<MarkdownBlock :source="item.text" />
		</div>
	</div>
</template>

<style scoped>
.item.assistant {
	display: flex;
	gap: 12px;
	margin: 14px 0 4px;
	align-items: flex-start;
}

.avatar {
	width: 30px;
	height: 30px;
	border-radius: 9px;
	flex: none;
	display: grid;
	place-items: center;
	font-size: 10.5px;
	font-weight: 750;
	user-select: none;
}

.avatar-ai {
	background: var(--ai-bg);
	color: #fff;
}

.assistant-body {
	flex: 1;
	min-width: 0;
	padding-top: 1px;
}

.msg-head {
	display: flex;
	align-items: center;
	gap: 8px;
	font-size: 11.5px;
	color: var(--muted);
	min-height: 18px;
}

.msg-head .who {
	font-size: 12.5px;
	font-weight: 680;
	color: var(--text);
}

@media (max-width: 900px) {
	.item.assistant {
		gap: 8px;
	}

	.avatar {
		width: 25px;
		height: 25px;
		border-radius: 8px;
		font-size: 9px;
	}
}
</style>
