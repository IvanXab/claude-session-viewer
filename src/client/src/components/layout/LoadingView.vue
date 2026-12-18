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
