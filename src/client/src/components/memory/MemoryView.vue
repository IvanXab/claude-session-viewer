<script setup lang="ts">
import AppIcon from '../ui/AppIcon.vue';
import MarkdownBlock from '../ui/MarkdownBlock.vue';
import type { MemoryFile } from '../../types';
import { enc, fmtBytes } from '../../utils/format';

defineProps<{
  file: MemoryFile;
  rootId: string;
  rootName: string;
  rootPath: string;
}>();
</script>

<template>
  <div class="page memory-page">
    <div class="session-top">
      <a class="crumb" :href="`#/root/${enc(rootId)}`">
        <AppIcon name="arrowLeft" /><span>{{ rootName }}</span>
      </a>
      <span class="crumb-sep">/</span><span>Память</span>
    </div>
    <header class="session-head">
      <h1>{{ file.name }}</h1>
      <div class="path">
        {{ rootPath }}/memory/{{ file.name }} · {{ fmtBytes(file.size) }}
      </div>
    </header>
    <MarkdownBlock
      :source="file.content"
      tag="article"
      class="memory-md"
      style="margin-top: 22px"
    />
  </div>
</template>
