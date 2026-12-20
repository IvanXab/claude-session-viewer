<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import BrandLogo from '@/components/ui/BrandLogo.vue'
import { Button } from '@/components/ui/button'
import { useSidebar } from '@/composables/useSidebar'
import { useTheme } from '@/composables/useTheme'

const { openMobileSidebar } = useSidebar()
const { isDark, toggleTheme } = useTheme()
</script>

<template>
	<header class="hidden flex-none items-center gap-2.5 border-b bg-background px-4 py-2.5 max-[900px]:flex">
		<Button variant="ghost" size="icon-sm" type="button" aria-label="Открыть меню" @click="openMobileSidebar">
			<AppIcon name="menu" />
		</Button>
		<BrandLogo :size="24" />
		<div id="mobile-title" class="flex-1 truncate text-sm font-semibold">Просмотр сессий</div>
		<Button
			variant="ghost"
			size="icon-sm"
			type="button"
			:aria-label="isDark ? 'Включить светлую тему' : 'Включить тёмную тему'"
			:title="isDark ? 'Светлая тема' : 'Тёмная тема'"
			@click="toggleTheme"
		>
			<AppIcon :name="isDark ? 'sun' : 'moon'" />
		</Button>
	</header>
</template>
