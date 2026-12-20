<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { Button } from '@/components/ui/button'
import type { MediaItem } from '@/types'
import { useLightbox } from '@/composables/useLightbox'
import { enc, fmtBytes, isHttpUrl } from '@/utils/format'

interface MediaEntry {
	type: 'link' | 'image' | 'document'
	url: string
	name: string
	size?: number
}

const props = defineProps<{
	media?: MediaItem[]
	rootId: string
	sessionId: string
}>()

const { openLightbox } = useLightbox()

function mediaUrl(rootId: string, sessionId: string, mediaId: string): string {
	return `/api/roots/${enc(rootId)}/sessions/${enc(sessionId)}/media/${enc(mediaId)}`
}

const entries = computed<MediaEntry[]>(() => {
	if (!props.media || !props.media.length) return []

	const out: MediaEntry[] = []

	for (const m of props.media) {
		if (m.type === 'link') {
			const url = String(m.url || '')
			if (!isHttpUrl(url)) continue
			out.push({ type: 'link', url, name: m.name || url })
		} else if (m.type === 'image') {
			out.push({
				type: 'image',
				url: mediaUrl(props.rootId, props.sessionId, m.id),
				name: m.name || 'Изображение',
			})
		} else {
			out.push({
				type: 'document',
				url: mediaUrl(props.rootId, props.sessionId, m.id),
				name: m.name || 'Документ',
				size: m.size,
			})
		}
	}

	return out
})
</script>

<template>
	<div v-if="entries.length" class="media-grid mt-2.5 flex flex-wrap gap-2.5">
		<template v-for="(entry, idx) in entries" :key="idx">
			<Button
				v-if="entry.type === 'link'"
				as-child
				variant="outline"
				size="sm"
				class="media-doc max-w-full justify-start gap-1.5 font-normal"
			>
				<a :href="entry.url" target="_blank" rel="noopener noreferrer">
					<AppIcon name="globe" /><span class="truncate">{{ entry.name }}</span>
				</a>
			</Button>
			<img
				v-else-if="entry.type === 'image'"
				class="media-thumb block max-h-[220px] max-w-full cursor-zoom-in rounded-lg border bg-background"
				:src="entry.url"
				:alt="entry.name"
				loading="lazy"
				data-action="zoom"
				title="Нажмите, чтобы увеличить"
				@click="openLightbox(entry.url, entry.name)"
			/>
			<Button
				v-else
				as-child
				variant="outline"
				size="sm"
				class="media-doc max-w-full justify-start gap-1.5 font-normal"
			>
				<a :href="entry.url" target="_blank" rel="noopener">
					<AppIcon name="fileText" /><span class="truncate">{{ entry.name }}</span>
					<span v-if="entry.size" class="flex-none text-xs text-muted-foreground">{{
						fmtBytes(entry.size)
					}}</span>
				</a>
			</Button>
		</template>
	</div>
</template>
