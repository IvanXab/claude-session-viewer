<script setup lang="ts">
import AppIcon from '../ui/AppIcon.vue';
import { useSidebar } from '../../composables/useSidebar';
import { useTheme } from '../../composables/useTheme';

const { openMobileSidebar } = useSidebar();
const { isDark, toggleTheme } = useTheme();
</script>

<template>
  <header class="mobile-header">
    <button
      class="icon-btn"
      type="button"
      aria-label="Открыть меню"
      @click="openMobileSidebar"
    >
      <AppIcon name="menu" />
    </button>
    <div id="mobile-title" class="mobile-title">Просмотр сессий</div>
    <button
      class="icon-btn"
      type="button"
      :aria-label="isDark ? 'Включить светлую тему' : 'Включить тёмную тему'"
      :title="isDark ? 'Светлая тема' : 'Тёмная тема'"
      @click="toggleTheme"
    >
      <span class="theme-ico"><AppIcon :name="isDark ? 'sun' : 'moon'" /></span>
    </button>
  </header>
</template>
