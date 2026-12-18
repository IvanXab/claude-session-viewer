<script setup lang="ts">
import { computed, ref } from 'vue';
import AppIcon from '../ui/AppIcon.vue';
import type { ThinkingItem } from '../../types';
import { fmtNum } from '../../utils/format';

const props = defineProps<{
  item: ThinkingItem;
}>();

const open = ref(false);
const chars = computed(() => fmtNum((props.item.text || '').length));
</script>

<template>
  <div class="item thinking" :class="{ open }" :data-uuid="item.uuid ?? undefined">
    <button
      class="thinking-head"
      type="button"
      :aria-expanded="open ? 'true' : 'false'"
      @click="open = !open"
    >
      <span class="chev"><AppIcon name="chevronRight" /></span>
      <span>Размышления</span>
      <span class="th-dim">{{ chars }} симв.</span>
    </button>
    <div class="thinking-body">{{ item.text || '' }}</div>
  </div>
</template>
