<script setup lang="ts">
import { computed } from 'vue'
import CodeBlock from '@/components/ui/CodeBlock.vue'

const props = defineProps<{
	label: string
	text?: string
	sign: string
	cls: string
}>()

const lines = computed(() => String(props.text ?? '').split('\n'))
const copyText = computed(() =>
	lines.value.map((line) => `${props.sign}${line || ' '}`).join('\n'),
)
</script>

<template>
	<CodeBlock :label="label" wrap :copy-text="copyText">
		<span v-for="(line, idx) in lines" :key="idx" class="diff-line" :class="cls">
			<span class="diff-sign">{{ sign }}</span>{{ line || ' ' }}
		</span>
	</CodeBlock>
</template>

<style scoped>
.diff-line {
	display: block;
	padding: 0 4px;
	margin: 0 -4px;
	border-radius: 3px;
}

.diff-line.del {
	background: var(--del-bg);
	color: var(--del-text);
}

.diff-line.add {
	background: var(--add-bg);
	color: var(--add-text);
}

.diff-sign {
	display: inline-block;
	width: 16px;
	user-select: none;
	opacity: 0.75;
}
</style>
