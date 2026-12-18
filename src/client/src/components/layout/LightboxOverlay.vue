<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import { useLightbox } from '@/composables/useLightbox'

const { lightboxOpen, lightboxSrc, lightboxCaption, closeLightbox } = useLightbox()
</script>

<template>
	<div
		id="lightbox"
		class="lightbox"
		:hidden="!lightboxOpen"
		role="dialog"
		aria-modal="true"
		aria-label="Просмотр изображения"
		@click="closeLightbox"
	>
		<button
			class="lightbox-close"
			type="button"
			aria-label="Закрыть"
			@click.stop="closeLightbox"
		>
			<AppIcon name="x" :size="22" />
		</button>
		<img
			:src="lightboxOpen ? lightboxSrc : undefined"
			:alt="lightboxCaption"
			@click="closeLightbox"
		/>
		<div id="lightbox-caption" class="lightbox-caption">{{ lightboxCaption }}</div>
	</div>
</template>

<style scoped>
.lightbox {
	position: fixed;
	inset: 0;
	z-index: 100;
	background: rgba(5, 7, 12, 0.88);
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 34px 24px 46px;
	cursor: zoom-out;
}

.lightbox[hidden] {
	display: none;
}

.lightbox img {
	max-width: 100%;
	max-height: 100%;
	border-radius: 8px;
	box-shadow: 0 24px 70px rgba(0, 0, 0, 0.55);
	background: #fff;
}

.lightbox-close {
	position: fixed;
	top: 14px;
	right: 16px;
	width: 38px;
	height: 38px;
	border-radius: 50%;
	border: 1px solid rgba(255, 255, 255, 0.2);
	background: rgba(20, 24, 32, 0.7);
	color: #fff;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	cursor: pointer;
}

.lightbox-close:hover {
	background: rgba(50, 58, 74, 0.9);
}

.lightbox-caption {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 12px;
	text-align: center;
	color: rgba(255, 255, 255, 0.75);
	font-size: 12px;
	padding: 0 20px;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
</style>
