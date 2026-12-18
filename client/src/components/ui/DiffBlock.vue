<script setup lang="ts">
import { computed } from 'vue';
import CodeBlock from './CodeBlock.vue';

const props = defineProps<{
  label: string;
  text?: string;
  sign: string;
  cls: string;
}>();

const lines = computed(() => String(props.text ?? '').split('\n'));
const copyText = computed(() => lines.value.map((line) => `${props.sign}${line || ' '}`).join('\n'));
</script>

<template>
  <CodeBlock :label="label" wrap :copy-text="copyText">
    <span v-for="(line, idx) in lines" :key="idx" class="diff-line" :class="cls">
      <span class="diff-sign">{{ sign }}</span>{{ line || ' ' }}
    </span>
  </CodeBlock>
</template>
