import { ref } from 'vue';

const lightboxOpen = ref(false);
const lightboxSrc = ref('');
const lightboxCaption = ref('');

export function openLightbox(src: string, caption = ''): void {
  lightboxSrc.value = src;
  lightboxCaption.value = caption;
  lightboxOpen.value = true;
}

export function closeLightbox(): void {
  if (!lightboxOpen.value) return;
  lightboxOpen.value = false;
  lightboxSrc.value = '';
  lightboxCaption.value = '';
}

export function resetLightbox(): void {
  lightboxOpen.value = false;
  lightboxSrc.value = '';
  lightboxCaption.value = '';
}

export function useLightbox() {
  return { lightboxOpen, lightboxSrc, lightboxCaption, openLightbox, closeLightbox };
}
