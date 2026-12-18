<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from './AppIcon.vue';
import type { MediaItem } from '../../types';
import { useLightbox } from '../../composables/useLightbox';
import { enc, fmtBytes, isHttpUrl } from '../../utils/format';

interface MediaEntry {
  type: 'link' | 'image' | 'document';
  url: string;
  name: string;
  size?: number;
}

const props = defineProps<{
  media?: MediaItem[];
  rootId: string;
  sessionId: string;
}>();

const { openLightbox } = useLightbox();

function mediaUrl(rootId: string, sessionId: string, mediaId: string): string {
  return `/api/roots/${enc(rootId)}/sessions/${enc(sessionId)}/media/${enc(mediaId)}`;
}

const entries = computed<MediaEntry[]>(() => {
  if (!props.media || !props.media.length) return [];
  const out: MediaEntry[] = [];
  for (const m of props.media) {
    if (m.type === 'link') {
      const url = String(m.url || '');
      if (!isHttpUrl(url)) continue;
      out.push({ type: 'link', url, name: m.name || url });
    } else if (m.type === 'image') {
      out.push({
        type: 'image',
        url: mediaUrl(props.rootId, props.sessionId, m.id),
        name: m.name || 'Изображение',
      });
    } else {
      out.push({
        type: 'document',
        url: mediaUrl(props.rootId, props.sessionId, m.id),
        name: m.name || 'Документ',
        size: m.size,
      });
    }
  }
  return out;
});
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
      >
      <a v-else class="media-doc" :href="entry.url" target="_blank" rel="noopener">
        <AppIcon name="fileText" /><span>{{ entry.name }}</span>
        <span v-if="entry.size" class="dim">{{ fmtBytes(entry.size) }}</span>
      </a>
    </template>
  </div>
</template>
