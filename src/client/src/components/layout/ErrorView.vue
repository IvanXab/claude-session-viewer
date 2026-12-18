<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from '../ui/AppIcon.vue';
import EmptyState from '../ui/EmptyState.vue';
import { enc } from '../../utils/format';
import { useArchives } from '../../composables/useArchives';

defineProps<{
  title: string;
  message: string;
}>();

const { currentRoot } = useArchives();
const backHref = computed(() => (currentRoot.value ? `#/root/${enc(currentRoot.value)}` : ''));
</script>

<template>
  <div class="page">
    <EmptyState icon="alert" :title="title" :text="message">
      <a v-if="backHref" class="btn" :href="backHref">
        <AppIcon name="arrowLeft" /><span>К хранилищу</span>
      </a>
    </EmptyState>
  </div>
</template>
