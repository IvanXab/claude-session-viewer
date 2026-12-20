<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useLightbox } from '@/composables/useLightbox'

const { lightboxOpen, lightboxSrc, lightboxCaption, closeLightbox } = useLightbox()

function onOpenChange(open: boolean): void {
	if (!open) closeLightbox()
}
</script>

<template>
	<Dialog :open="lightboxOpen" @update:open="onOpenChange">
		<DialogContent
			v-if="lightboxOpen"
			id="lightbox"
			:show-close-button="false"
			:portal-disabled="true"
			aria-modal="true"
			overlay-class="bg-black/80"
			class="flex h-screen w-screen max-w-none translate-x-[-50%] translate-y-[-50%] cursor-zoom-out items-center justify-center rounded-none border-0 bg-transparent p-6 pt-14 pb-12 shadow-none sm:max-w-none"
			@click="closeLightbox"
		>
			<DialogTitle class="sr-only">Просмотр изображения</DialogTitle>
			<DialogDescription class="sr-only">Просмотр изображения в полном размере</DialogDescription>
			<Button
				variant="secondary"
				size="icon-lg"
				class="lightbox-close fixed top-4 right-4 rounded-full bg-background/80 backdrop-blur hover:bg-background"
				type="button"
				aria-label="Закрыть"
				@click.stop="closeLightbox"
			>
				<AppIcon name="x" :size="22" />
			</Button>
			<img
				class="max-h-full max-w-full rounded-md bg-background object-contain shadow-2xl"
				:src="lightboxOpen ? lightboxSrc : undefined"
				:alt="lightboxCaption"
				@click="closeLightbox"
			/>
			<div
				id="lightbox-caption"
				class="fixed inset-x-0 bottom-4 truncate px-5 text-center text-sm text-white/80"
			>
				{{ lightboxCaption }}
			</div>
		</DialogContent>
	</Dialog>
</template>
