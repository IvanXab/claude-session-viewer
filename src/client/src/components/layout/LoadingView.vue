<script setup lang="ts">
import { Spinner } from '@/components/ui/spinner'

defineProps<{
	text: string
}>()
</script>

<template>
	<div
		class="mx-auto w-full max-w-[1080px] px-9 pt-8 pb-24 max-[900px]:px-4 max-[900px]:pt-5 max-[900px]:pb-20"
	>
		<div class="flex items-center justify-center gap-2.5 px-5 py-16 text-sm text-muted-foreground">
			<Spinner class="size-4" />
			<span>{{ text }}</span>
		</div>
	</div>
</template>
