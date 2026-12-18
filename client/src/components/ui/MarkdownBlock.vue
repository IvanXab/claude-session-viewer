<script setup lang="ts">
import { computed } from 'vue';
import { renderMarkdown } from '../../markdown';
import { copyFromButton } from '../../utils/clipboard';
import { openMemoryLink } from '../../utils/memory';
import { useToast } from '../../composables/useToast';

const props = withDefaults(
  defineProps<{
    source?: string | null;
    tag?: 'div' | 'article';
  }>(),
  { tag: 'div' },
);

const { showToast } = useToast();

const html = computed(() => renderMarkdown(props.source));
const resolvedTag = computed(() => (props.tag === 'article' ? 'article' : 'div'));

function onClick(event: MouseEvent): void {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const copyBtn = target.closest('.copy-btn');
  if (copyBtn instanceof HTMLElement) {
    void copyFromButton(copyBtn, () => showToast('Не удалось скопировать'));
    return;
  }
  const memLink = target.closest('[data-memory-link]');
  if (memLink) {
    event.preventDefault();
    openMemoryLink(memLink.getAttribute('data-memory-link') || '');
  }
}
</script>

<template>
  <component :is="resolvedTag" class="md" v-html="html" @click="onClick" />
</template>
