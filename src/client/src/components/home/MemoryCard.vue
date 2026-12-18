<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from '../ui/AppIcon.vue';
import type { MemoryFile } from '../../types';
import { enc, fmtBytes, previewText } from '../../utils/format';

const props = defineProps<{
  file: MemoryFile;
  rootId: string;
}>();

const href = computed(
  () => `#/root/${enc(props.rootId)}/memory/${enc(props.file.name)}`,
);
const preview = computed(() => previewText(props.file.content));
</script>

<template>
  <a class="card memory-card" :href="href">
    <div class="card-title">{{ file.name }}</div>
    <div class="card-prompt">{{ preview }}</div>
    <div class="card-meta">
      <span class="cmeta"><AppIcon name="fileText" /><span>{{ fmtBytes(file.size) }}</span></span>
    </div>
  </a>
</template>
