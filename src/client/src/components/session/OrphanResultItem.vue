<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { OrphanResultItem } from '@/types'
import { renderPlainText } from '@/markdown'

const props = defineProps<{
	item: OrphanResultItem
}>()

const textHtml = computed(() => renderPlainText((props.item.result?.text || '').slice(0, 4000)))
</script>

<template>
	<div class="item sysline my-3">
		<div class="sys-note rounded-lg border bg-card px-4 py-3 text-sm text-card-foreground">
			<div class="sys-note-title mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
				<AppIcon name="terminal" /><span>Результат инструмента</span>
			</div>
			<div
				class="sys-note-body max-h-60 overflow-auto font-mono text-xs leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere] [&_a]:text-primary [&_a]:underline"
				v-html="textHtml"
			></div>
		</div>
	</div>
</template>
