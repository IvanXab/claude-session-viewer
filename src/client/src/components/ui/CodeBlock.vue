<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import AppIcon from './AppIcon.vue';
import { copyToClipboard } from '../../utils/clipboard';
import { useToast } from '../../composables/useToast';

const props = withDefaults(
  defineProps<{
    label?: string;
    text?: string;
    copyText?: string;
    wrap?: boolean;
    error?: boolean;
  }>(),
  { label: '', text: '', wrap: false, error: false },
);

const { showToast } = useToast();
const preRef = ref<HTMLElement | null>(null);
const copied = ref(false);
let timer: ReturnType<typeof setTimeout> | null = null;

async function onCopy(): Promise<void> {
  const text =
    props.copyText ?? preRef.value?.innerText ?? preRef.value?.textContent ?? props.text ?? '';
  const ok = await copyToClipboard(text);
  if (!ok) {
    showToast('Не удалось скопировать');
    return;
  }
  copied.value = true;
  if (timer !== null) clearTimeout(timer);
  timer = setTimeout(() => {
    copied.value = false;
    timer = null;
  }, 1400);
}

onBeforeUnmount(() => {
  if (timer !== null) clearTimeout(timer);
});
</script>

<template>
  <div class="tblock">
    <div class="codeblock" :class="{ wrap, error }">
      <div class="code-head">
        <span class="code-lang">{{ label || 'код' }}</span>
        <span class="code-actions">
          <slot name="badges" />
          <button class="copy-btn" :class="{ copied }" type="button" @click="onCopy">
            <AppIcon name="copy" /><span>{{ copied ? 'Скопировано' : 'Копировать' }}</span>
          </button>
        </span>
      </div>
      <pre ref="preRef" :class="{ wrap }"><code><slot v-if="$slots.default" /><template v-else>{{ text ?? '' }}</template></code></pre>
    </div>
  </div>
</template>
