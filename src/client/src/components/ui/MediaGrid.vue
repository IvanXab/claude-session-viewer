<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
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
	<div v-if="entries.length" class="media-grid">
		<template v-for="(entry, idx) in entries" :key="idx">
			<a
				v-if="entry.type === 'link'"
				class="media-doc"
				:href="entry.url"
				target="_blank"
				rel="noopener noreferrer"
			>
				<AppIcon name="globe" /><span>{{ entry.name }}</span>
			</a>
			<img
				v-else-if="entry.type === 'image'"
				class="media-thumb"
				:src="entry.url"
				:alt="entry.name"
				loading="lazy"
				data-action="zoom"
				title="Нажмите, чтобы увеличить"
				@click="openLightbox(entry.url, entry.name)"
			/>
			<a v-else class="media-doc" :href="entry.url" target="_blank" rel="noopener">
				<AppIcon name="fileText" /><span>{{ entry.name }}</span>
				<span v-if="entry.size" class="dim">{{ fmtBytes(entry.size) }}</span>
			</a>
		</template>
	</div>
</template>

<style scoped>
.media-grid {
	display: flex;
	flex-wrap: wrap;
	gap: 10px;
	margin-top: 9px;
}

.media-thumb {
	max-height: 220px;
	max-width: 100%;
	border-radius: 9px;
	border: 1px solid var(--border);
	cursor: zoom-in;
	display: block;
	background: var(--bg);
}

.media-doc {
	display: inline-flex;
	align-items: center;
	gap: 7px;
	padding: 7px 11px;
	border: 1px solid var(--border);
	border-radius: 9px;
	background: var(--bg-elev);
	color: var(--text);
	text-decoration: none;
	font-size: 12.5px;
	max-width: 100%;
}

.media-doc:hover {
	border-color: var(--accent-border);
}

.media-doc span {
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.media-doc .dim {
	color: var(--muted);
	font-size: 11px;
	flex: none;
}
</style>
