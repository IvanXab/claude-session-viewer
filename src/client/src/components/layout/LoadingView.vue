<script setup lang="ts">
defineProps<{
	text: string
}>()
</script>

<template>
	<div class="page">
		<div class="loading">
			<span class="spinner"></span><span>{{ text }}</span>
		</div>
	</div>
</template>

<style scoped>
.loading {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 10px;
	padding: 70px 20px;
	color: var(--muted);
	font-size: 13.5px;
}
</style>
