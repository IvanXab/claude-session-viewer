<script setup lang="ts">
import { computed } from 'vue'
import AssistantMessageItem from '@/components/session/AssistantMessageItem.vue'
import CompactItem from '@/components/session/CompactItem.vue'
import OrphanResultItem from '@/components/session/OrphanResultItem.vue'
import SystemItem from '@/components/session/SystemItem.vue'
import ThinkingItem from '@/components/session/ThinkingItem.vue'
import ToolItem from '@/components/session/ToolItem.vue'
import UserMessageItem from '@/components/session/UserMessageItem.vue'
import type { TimelineItem } from '@/types'

const props = defineProps<{
	item: TimelineItem
	rootId: string
	sessionId: string
}>()

const userItem = computed(() => (props.item.kind === 'user' ? props.item : null))
const assistantItem = computed(() =>
	props.item.kind === 'assistant' ? props.item : null,
)
const thinkingItem = computed(() => (props.item.kind === 'thinking' ? props.item : null))
const toolItem = computed(() => (props.item.kind === 'tool' ? props.item : null))
const compactItem = computed(() => (props.item.kind === 'compact' ? props.item : null))
const systemItem = computed(() => (props.item.kind === 'system' ? props.item : null))
const orphanItem = computed(() =>
	props.item.kind === 'orphan_result' ? props.item : null,
)
</script>

<template>
	<UserMessageItem
		v-if="userItem"
		:item="userItem"
		:root-id="rootId"
		:session-id="sessionId"
	/>
	<AssistantMessageItem v-else-if="assistantItem" :item="assistantItem" />
	<ThinkingItem v-else-if="thinkingItem" :item="thinkingItem" />
	<ToolItem
		v-else-if="toolItem"
		:item="toolItem"
		:root-id="rootId"
		:session-id="sessionId"
	/>
	<CompactItem v-else-if="compactItem" :item="compactItem" />
	<SystemItem v-else-if="systemItem" :item="systemItem" />
	<OrphanResultItem v-else-if="orphanItem" :item="orphanItem" />
</template>
