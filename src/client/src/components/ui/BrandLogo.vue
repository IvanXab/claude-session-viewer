<script setup lang="ts">
import logoUrl from '@/assets/logo.svg'

withDefaults(
	defineProps<{
		size?: number
	}>(),
	{ size: 34 },
)
</script>

<template>
	<img
		class="brand-logo"
		:src="logoUrl"
		:width="size"
		:height="size"
		alt=""
		aria-hidden="true"
		draggable="false"
	/>
</template>

<style scoped>
.brand-logo {
	display: block;
	flex: none;
	border-radius: 22%;
	filter: drop-shadow(0 4px 12px rgba(217, 119, 87, 0.24));
	user-select: none;
}
</style>
