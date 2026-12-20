<script setup lang="ts">
import { computed, inject } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { Badge } from '@/components/ui/badge'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import ToolBody from '@/components/session/ToolBody.vue'
import type { ToolItem } from '@/types'
import { plural } from '@/utils/format'
import { toolIconName, toolSummary } from '@/utils/tool'
import { TOOL_CARDS_KEY } from '@/composables/useToolCards'

const props = defineProps<{
	item: ToolItem
	rootId: string
	sessionId: string
}>()

const cards = inject(TOOL_CARDS_KEY)

const open = computed(() => cards?.isOpen(props.item.id) ?? false)
const rendered = computed(() => cards?.isRendered(props.item.id) ?? false)
const summary = computed(() => toolSummary(props.item))
const icon = computed(() => toolIconName(props.item.name))
const mediaCount = computed(() =>
	props.item.result && Array.isArray(props.item.result.media) ? props.item.result.media.length : 0,
)
const mediaTitle = computed(
	() => `В результате ${mediaCount.value} ${plural(mediaCount.value, 'вложение', 'вложения', 'вложений')}`,
)

const status = computed<'pending' | 'error' | 'ok'>(() => {
	if (!props.item.result) return 'pending'

	return props.item.result.isError ? 'error' : 'ok'
})

function toggle(): void {
	cards?.toggleTool(props.item.id)
}

function onOpenChange(value: boolean): void {
	if (value !== open.value) toggle()
}
</script>

<template>
	<Collapsible
		:open="open"
		class="item tool my-1.5 ml-[42px] max-[900px]:ml-0"
		:data-uuid="item.uuid ?? undefined"
		:data-tool-id="item.id"
		:data-result-uuid="item.result?.uuid ?? undefined"
		@update:open="onOpenChange"
	>
		<div class="tool-card overflow-hidden rounded-lg border bg-card transition-colors" :class="{ open }">
			<CollapsibleTrigger
				class="tool-head flex w-full cursor-pointer items-center gap-2 px-2.5 py-2 text-left text-sm text-card-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
				type="button"
			>
				<span
					class="chev inline-flex text-muted-foreground transition-transform"
					:class="{ 'rotate-90': open }"
				>
					<AppIcon name="chevronRight" />
				</span>
				<span class="tool-icon inline-flex text-muted-foreground"><AppIcon :name="icon" /></span>
				<Badge variant="secondary" class="tool-name font-mono">{{ item.name }}</Badge>
				<span class="tool-summary min-w-0 flex-1 truncate text-sm text-muted-foreground">{{ summary }}</span>
				<Badge v-if="mediaCount" variant="secondary" class="tool-media gap-0.5" :title="mediaTitle">
					<AppIcon name="image" /><span>{{ mediaCount }}</span>
				</Badge>
				<span
					v-if="status === 'pending'"
					class="tool-status pending inline-flex size-5 flex-none items-center justify-center font-bold text-muted-foreground"
					title="Нет результата"
					>…</span
				>
				<span
					v-else-if="status === 'error'"
					class="tool-status err inline-flex size-5 flex-none items-center justify-center text-destructive"
					title="Ошибка"
				>
					<AppIcon name="alert" />
				</span>
				<span
					v-else
					class="tool-status ok inline-flex size-5 flex-none items-center justify-center text-success"
					title="Успешно"
				>
					<AppIcon name="check" />
				</span>
			</CollapsibleTrigger>
			<CollapsibleContent>
				<div class="tool-body border-t bg-muted/30 p-4">
					<ToolBody v-if="rendered" :item="item" :root-id="rootId" :session-id="sessionId" />
				</div>
			</CollapsibleContent>
		</div>
	</Collapsible>
</template>
