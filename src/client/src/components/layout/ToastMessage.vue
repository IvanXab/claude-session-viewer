<script setup lang="ts">
import { useToast } from '@/composables/useToast'

const { message, visible } = useToast()
</script>

<template>
	<div
		id="toast"
		class="toast"
		:class="{ show: visible }"
		role="status"
		aria-live="polite"
	>
		{{ message }}
	</div>
</template>

<style scoped>
.toast {
	position: fixed;
	left: 50%;
	bottom: 26px;
	transform: translate(-50%, 14px);
	z-index: 120;
	background: var(--bg-elev-2);
	color: var(--text);
	border: 1px solid var(--border);
	border-radius: 10px;
	padding: 8px 14px;
	font-size: 12.5px;
	box-shadow: var(--shadow);
	opacity: 0;
	pointer-events: none;
	transition:
		opacity 0.2s,
		transform 0.2s;
	max-width: 90vw;
}

.toast.show {
	opacity: 1;
	transform: translate(-50%, 0);
}
</style>
