<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import type { IconName } from '@/icons'

defineProps<{
	icon: IconName
	title: string
	text?: string
}>()
</script>

<template>
	<div class="empty">
		<div class="empty-icon"><AppIcon :name="icon" /></div>
		<div class="empty-title">{{ title }}</div>
		<div v-if="text" class="empty-text">{{ text }}</div>
		<slot />
	</div>
</template>

<style scoped>
.empty {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 10px;
	text-align: center;
	padding: 56px 24px;
	color: var(--text-dim);
	background: var(--bg-elev);
	border: 1px dashed var(--border);
	border-radius: 16px;
	margin-top: 24px;
}

.empty-icon {
	color: var(--muted);
	opacity: 0.8;
}

.empty-title {
	font-size: 15.5px;
	font-weight: 650;
	color: var(--text);
}

.empty-text {
	font-size: 13px;
	max-width: 440px;
}
</style>
