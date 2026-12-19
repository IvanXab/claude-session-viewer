<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import BrandLogo from '@/components/ui/BrandLogo.vue'
import { useSidebar } from '@/composables/useSidebar'
import { useTheme } from '@/composables/useTheme'

const { openMobileSidebar } = useSidebar()
const { isDark, toggleTheme } = useTheme()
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
		<BrandLogo :size="24" />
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

<style scoped>
.mobile-header {
	display: none;
	align-items: center;
	gap: 10px;
	padding: 10px 12px;
	border-bottom: 1px solid var(--border);
	background: var(--sidebar);
	flex: none;
}

.mobile-title {
	flex: 1;
	font-size: 14px;
	font-weight: 650;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.icon-btn {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 26px;
	height: 26px;
	padding: 0;
	border: 0;
	border-radius: 7px;
	background: transparent;
	color: var(--muted);
	cursor: pointer;
	transition:
		background 0.15s,
		color 0.15s;
}

.icon-btn:hover {
	background: var(--hover);
	color: var(--text);
}

.theme-ico {
	display: inline-flex;
	align-items: center;
}

@media (max-width: 900px) {
	.mobile-header {
		display: flex;
	}
}
</style>
