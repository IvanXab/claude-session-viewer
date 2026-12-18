<script setup lang="ts">
import { computed } from 'vue';
import CodeBlock from '../ui/CodeBlock.vue';
import MediaGrid from '../ui/MediaGrid.vue';
import ResultBadges from './ResultBadges.vue';
import type { ToolItem, ToolResult } from '../../types';

const props = withDefaults(
  defineProps<{
    item: ToolItem;
    rootId: string;
    sessionId: string;
    label?: string;
  }>(),
  { label: 'Результат' },
);

const res = computed<ToolResult | null>(() => props.item.result);
const hasResult = computed(() => Boolean(res.value));
const hasMedia = computed(() => Boolean(res.value?.media && res.value.media.length));
const hasText = computed(() => Boolean(res.value?.text));
const text = computed(() => res.value?.text ?? '');
const isError = computed(() => Boolean(res.value?.isError));
const hasBadges = computed(() => Boolean(res.value && (res.value.isError || res.value.persisted)));
const media = computed(() => res.value?.media ?? []);
</script>

<template>
  <div v-if="!hasResult" class="tblock">
    <div class="muted-line">Результат не записан</div>
  </div>
  <template v-else>
    <div v-if="hasMedia" class="tblock">
      <MediaGrid :media="media" :root-id="rootId" :session-id="sessionId" />
    </div>
    <CodeBlock v-if="hasText" :label="label" :text="text" wrap :error="isError">
      <template #badges>
        <ResultBadges :result="res" :root-id="rootId" :session-id="sessionId" />
      </template>
    </CodeBlock>
    <div v-else-if="!hasMedia" class="tblock">
      <div class="muted-line">
        <template v-if="hasBadges">
          <ResultBadges :result="res" :root-id="rootId" :session-id="sessionId" />
        </template>
        <template v-else>Пустой вывод</template>
      </div>
    </div>
    <div v-else-if="hasBadges" class="tblock">
      <div class="tblock-head">
        <span class="tblock-label">{{ label }}</span>
        <span class="code-actions">
          <ResultBadges :result="res" :root-id="rootId" :session-id="sessionId" />
        </span>
      </div>
    </div>
  </template>
</template>
