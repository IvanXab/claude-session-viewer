<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { Card } from '@/components/ui/card'
import type { MemoryFile } from '@/types'
import { enc, fmtBytes, previewText } from '@/utils/format'

const props = defineProps<{
	file: MemoryFile
	rootId: string
}>()

const href = computed(() => `#/root/${enc(props.rootId)}/memory/${enc(props.file.name)}`)
const preview = computed(() => previewText(props.file.content))
</script>

<template>
	<Card class="memory-card gap-0 py-0 transition-shadow hover:shadow-md">
		<a
			class="block rounded-xl px-6 py-5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
			:href="href"
		>
			<div class="card-title line-clamp-2 text-base leading-snug font-medium [overflow-wrap:anywhere]">
				{{ file.name }}
			</div>
			<div
				class="card-prompt mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]"
			>
				{{ preview }}
			</div>
			<div class="card-meta mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
				<span class="cmeta inline-flex items-center gap-1.5">
					<AppIcon name="fileText" /><span>{{ fmtBytes(file.size) }}</span>
				</span>
			</div>
		</a>
	</Card>
</template>
