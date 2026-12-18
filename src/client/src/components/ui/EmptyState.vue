<script setup lang="ts">
import AppIcon from './AppIcon.vue';
import type { IconName } from '../../icons';

defineProps<{
  icon: IconName;
  title: string;
  text?: string;
}>();
</script>

<template>
  <div class="empty">
    <div class="empty-icon"><AppIcon :name="icon" /></div>
    <div class="empty-title">{{ title }}</div>
    <div class="empty-text">{{ text }}</div>
    <slot />
  </div>
</template>
