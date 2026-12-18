<script setup lang="ts">
import { useToast } from '../../composables/useToast'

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
