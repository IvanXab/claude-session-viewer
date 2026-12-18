<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from '../ui/AppIcon.vue';
import type { OrphanResultItem } from '../../types';
import { renderPlainText } from '../../markdown';

const props = defineProps<{
  item: OrphanResultItem;
}>();

const textHtml = computed(() => renderPlainText((props.item.result?.text || '').slice(0, 4000)));
</script>

<template>
  <div class="item sysline">
    <div class="sys-note">
      <div class="sys-note-title"><AppIcon name="terminal" /><span>Результат инструмента</span></div>
      <div class="sys-note-body" v-html="textHtml"></div>
    </div>
  </div>
</template>
