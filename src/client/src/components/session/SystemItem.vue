<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from '../ui/AppIcon.vue';
import type { SystemItem } from '../../types';
import { renderPlainText } from '../../markdown';
import { stripLocalTags } from '../../utils/format';

const props = defineProps<{
  item: SystemItem;
}>();

const isLocalCommand = computed(() => props.item.subtype === 'local_command');
const text = computed(() => stripLocalTags(props.item.text || ''));
const textHtml = computed(() => renderPlainText(text.value));
const head = computed(() =>
  props.item.command
    ? `Команда /${props.item.command}${props.item.args ? ' ' + props.item.args : ''}`
    : 'Локальная команда',
);
</script>

<template>
  <div v-if="isLocalCommand" class="item sysline" :data-uuid="item.uuid ?? undefined">
    <div class="sys-note">
      <div class="sys-note-title"><AppIcon name="terminal" /><span>{{ head }}</span></div>
      <div v-if="text" class="sys-note-body" v-html="textHtml"></div>
    </div>
  </div>
  <div v-else class="item sysline" :data-uuid="item.uuid ?? undefined">
    <div class="sys-note sys-note-plain" v-html="textHtml"></div>
  </div>
</template>
