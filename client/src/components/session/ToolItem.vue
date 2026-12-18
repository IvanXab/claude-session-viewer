<script setup lang="ts">
import { computed, inject } from 'vue';
import AppIcon from '../ui/AppIcon.vue';
import ToolBody from './ToolBody.vue';
import type { ToolItem } from '../../types';
import { plural } from '../../utils/format';
import { toolIconName, toolSummary } from '../../utils/tool';
import { TOOL_CARDS_KEY } from '../../composables/useToolCards';

const props = defineProps<{
  item: ToolItem;
  rootId: string;
  sessionId: string;
}>();

const cards = inject(TOOL_CARDS_KEY);

const open = computed(() => cards?.isOpen(props.item.id) ?? false);
const rendered = computed(() => cards?.isRendered(props.item.id) ?? false);
const summary = computed(() => toolSummary(props.item));
const icon = computed(() => toolIconName(props.item.name));
const mediaCount = computed(() =>
  props.item.result && Array.isArray(props.item.result.media) ? props.item.result.media.length : 0,
);
const mediaTitle = computed(
  () =>
    `В результате ${mediaCount.value} ${plural(mediaCount.value, 'вложение', 'вложения', 'вложений')}`,
);
const status = computed<'pending' | 'error' | 'ok'>(() => {
  if (!props.item.result) return 'pending';
  return props.item.result.isError ? 'error' : 'ok';
});

function toggle(): void {
  cards?.toggleTool(props.item.id);
}
</script>

<template>
  <div
    class="item tool"
    :data-uuid="item.uuid ?? undefined"
    :data-tool-id="item.id"
    :data-result-uuid="item.result?.uuid ?? undefined"
  >
    <div class="tool-card" :class="{ open }">
      <button
        class="tool-head"
        type="button"
        :aria-expanded="open ? 'true' : 'false'"
        @click="toggle"
      >
        <span class="chev"><AppIcon name="chevronRight" /></span>
        <span class="tool-icon"><AppIcon :name="icon" /></span>
        <span class="tool-name">{{ item.name }}</span>
        <span class="tool-summary">{{ summary }}</span>
        <span v-if="mediaCount" class="tool-media" :title="mediaTitle">
          <AppIcon name="image" /><span>{{ mediaCount }}</span>
        </span>
        <span v-if="status === 'pending'" class="tool-status pending" title="Нет результата">…</span>
        <span v-else-if="status === 'error'" class="tool-status err" title="Ошибка">
          <AppIcon name="alert" />
        </span>
        <span v-else class="tool-status ok" title="Успешно"><AppIcon name="check" /></span>
      </button>
      <div class="tool-body">
        <ToolBody v-if="rendered" :item="item" :root-id="rootId" :session-id="sessionId" />
      </div>
    </div>
  </div>
</template>
