<script setup lang="ts">
import { computed } from 'vue'
import { ICONS, type IconName } from '@/icons'

const props = defineProps<{
	name: IconName
	size?: number
}>()

const def = computed(() => ICONS[props.name])
const dim = computed(() => props.size ?? def.value.size)
const markup = computed(
	() =>
		`<svg width="${dim.value}" height="${dim.value}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${def.value.stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${def.value.body}</svg>`,
)
</script>

<template>
	<span class="icon-wrap" v-html="markup"></span>
</template>

<style scoped>
.icon-wrap {
	display: contents;
}
</style>
