<script setup lang="ts">
import AppIcon from '../ui/AppIcon.vue';
import { useLightbox } from '../../composables/useLightbox';

const { lightboxOpen, lightboxSrc, lightboxCaption, closeLightbox } = useLightbox();
</script>

<template>
  <div
    id="lightbox"
    class="lightbox"
    :hidden="!lightboxOpen"
    role="dialog"
    aria-modal="true"
    aria-label="Просмотр изображения"
    @click="closeLightbox"
  >
    <button
      class="lightbox-close"
      type="button"
      aria-label="Закрыть"
      @click.stop="closeLightbox"
    >
      <AppIcon name="x" :size="22" />
    </button>
    <img :src="lightboxOpen ? lightboxSrc : undefined" :alt="lightboxCaption" @click="closeLightbox">
    <div id="lightbox-caption" class="lightbox-caption">{{ lightboxCaption }}</div>
  </div>
</template>
