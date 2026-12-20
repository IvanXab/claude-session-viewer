<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from '@/components/ui/empty'
import type { IconName } from '@/icons'

defineProps<{
	icon: IconName
	title: string
	text?: string
}>()
</script>

<template>
	<Empty class="empty mt-6 border">
		<EmptyHeader>
			<EmptyMedia variant="icon">
				<AppIcon :name="icon" />
			</EmptyMedia>
			<EmptyTitle class="empty-title">{{ title }}</EmptyTitle>
			<EmptyDescription v-if="text">{{ text }}</EmptyDescription>
		</EmptyHeader>
		<EmptyContent v-if="$slots.default">
			<slot />
		</EmptyContent>
	</Empty>
</template>
