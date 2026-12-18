<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from '../ui/AppIcon.vue';
import MarkdownBlock from '../ui/MarkdownBlock.vue';
import type { AssistantItem } from '../../types';
import { fmtTime } from '../../utils/format';

const props = defineProps<{
  item: AssistantItem;
}>();

const time = computed(() => fmtTime(props.item.ts));
</script>

<template>
  <div class="item assistant" :data-uuid="item.uuid ?? undefined">
    <div class="avatar avatar-ai" aria-hidden="true"><AppIcon name="sparkles" /></div>
    <div class="assistant-body">
      <div class="msg-head"><span class="who">Claude</span><time>{{ time }}</time></div>
      <MarkdownBlock :source="item.text" />
    </div>
  </div>
</template>
