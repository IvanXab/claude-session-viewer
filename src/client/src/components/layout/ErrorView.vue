<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { Button } from '@/components/ui/button'
import { enc } from '@/utils/format'
import { useArchives } from '@/composables/useArchives'

defineProps<{
	title: string
	message: string
}>()

const { currentRoot } = useArchives()
const backHref = computed(() => (currentRoot.value ? `#/root/${enc(currentRoot.value)}` : ''))
</script>

<template>
	<div
		class="mx-auto w-full max-w-[1080px] px-9 pt-8 pb-24 max-[900px]:px-4 max-[900px]:pt-5 max-[900px]:pb-20"
	>
		<EmptyState icon="alert" :title="title" :text="message">
			<Button v-if="backHref" as-child variant="outline">
				<a :href="backHref"> <AppIcon name="arrowLeft" /><span>К хранилищу</span> </a>
			</Button>
		</EmptyState>
	</div>
</template>
