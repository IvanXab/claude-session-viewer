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
const copyText = computed(() => lines.value.map((line) => `${props.sign}${line || ' '}`).join('\n'))
</script>

<template>
	<CodeBlock :label="label" wrap :copy-text="copyText">
		<span
			v-for="(line, idx) in lines"
			:key="idx"
			class="diff-line -mx-1 block rounded px-1"
			:class="
				cls === 'del'
					? 'del bg-destructive/10 text-destructive'
					: cls === 'add'
						? 'add bg-success/10 text-success'
						: cls
			"
		>
			<span class="diff-sign inline-block w-4 opacity-70 select-none">{{ sign }}</span>{{ line || ' ' }}
		</span>
	</CodeBlock>
</template>
