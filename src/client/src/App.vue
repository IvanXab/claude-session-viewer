<script setup lang="ts">
import { ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import ErrorView from '@/components/layout/ErrorView.vue'
import ExportModal from '@/components/export/ExportModal.vue'
import HomeView from '@/components/home/HomeView.vue'
import LightboxOverlay from '@/components/layout/LightboxOverlay.vue'
import LoadingView from '@/components/layout/LoadingView.vue'
import MemoryView from '@/components/memory/MemoryView.vue'
import MobileHeader from '@/components/layout/MobileHeader.vue'
import SearchView from '@/components/search/SearchView.vue'
import SelectionBar from '@/components/layout/SelectionBar.vue'
import SessionView from '@/components/session/SessionView.vue'
import ToastMessage from '@/components/layout/ToastMessage.vue'
import { useAppNavigation } from '@/composables/useAppNavigation'
import { useGlobalHotkeys } from '@/composables/useGlobalHotkeys'
import { useSidebar } from '@/composables/useSidebar'

const mainRef = ref<HTMLElement | null>(null)
const { view, viewNonce, showToTop, onMainScroll, scrollToTop, refreshCurrentRoot } =
	useAppNavigation(mainRef)
const { mobileOpen, closeMobileSidebar } = useSidebar()

useGlobalHotkeys()
</script>

<template>
	<div class="layout">
		<AppSidebar @refresh="refreshCurrentRoot" />
		<div
			id="backdrop"
			class="backdrop"
			:class="{ show: mobileOpen }"
			@click="closeMobileSidebar"
		></div>
		<div class="content-col">
			<MobileHeader />
			<main
				id="main"
				ref="mainRef"
				class="main"
				tabindex="-1"
				@scroll.passive="onMainScroll"
			>
				<LoadingView v-if="view.kind === 'loading'" :text="view.text" />
				<ErrorView
					v-else-if="view.kind === 'error'"
					:title="view.title"
					:message="view.message"
				/>
				<HomeView
					v-else-if="view.kind === 'home'"
					:key="`home-${viewNonce}`"
					:root-id="view.rootId"
					:data="view.data"
				/>
				<SessionView
					v-else-if="view.kind === 'session'"
					:key="`session-${view.rootId}/${view.data.meta.id}-${viewNonce}`"
					:session="view.data"
					:root-id="view.rootId"
					:at="view.at"
					:tool="view.tool"
				/>
				<MemoryView
					v-else-if="view.kind === 'memory'"
					:key="`memory-${viewNonce}`"
					:file="view.file"
					:root-id="view.rootId"
					:root-name="view.rootName"
					:root-path="view.rootPath"
				/>
				<SearchView
					v-else-if="view.kind === 'search'"
					:key="`search-${viewNonce}`"
					:q="view.q"
					:scope="view.scope"
					:root-id="view.rootId"
					:loading="view.loading"
					:too-short="view.tooShort"
					:data="view.data"
				/>
				<button
					class="to-top"
					type="button"
					:hidden="!showToTop"
					title="Наверх"
					aria-label="Наверх"
					@click="scrollToTop"
				>
					<AppIcon name="arrowUp" />
				</button>
			</main>
		</div>
	</div>
	<SelectionBar />
	<LightboxOverlay />
	<ExportModal />
	<ToastMessage />
</template>

<style scoped>
.layout {
	display: flex;
	height: 100vh;
	height: 100dvh;
	overflow: hidden;
}

.content-col {
	flex: 1;
	min-width: 0;
	display: flex;
	flex-direction: column;
	min-height: 0;
}

.main {
	flex: 1;
	min-height: 0;
	overflow-y: auto;
	overflow-x: hidden;
	outline: none;
	scrollbar-width: thin;
	scrollbar-color: var(--border) transparent;
}

.main::-webkit-scrollbar {
	width: 10px;
	height: 10px;
}

.main::-webkit-scrollbar-thumb {
	background: var(--border);
	border-radius: 6px;
	border: 2px solid transparent;
	background-clip: content-box;
}

.backdrop {
	display: none;
}

.to-top {
	position: fixed;
	right: 24px;
	bottom: 24px;
	z-index: 30;
	width: 40px;
	height: 40px;
	border-radius: 50%;
	border: 1px solid var(--border);
	background: var(--bg-elev);
	color: var(--text-dim);
	display: inline-flex;
	align-items: center;
	justify-content: center;
	cursor: pointer;
	box-shadow: var(--shadow);
	transition:
		color 0.15s,
		border-color 0.15s,
		transform 0.15s;
}

.to-top:hover {
	color: var(--text);
	border-color: var(--accent-border);
	transform: translateY(-2px);
}

.to-top[hidden] {
	display: none;
}

@media (max-width: 900px) {
	.backdrop {
		display: block;
		position: fixed;
		inset: 0;
		z-index: 35;
		background: var(--backdrop);
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.2s;
	}

	.backdrop.show {
		opacity: 1;
		pointer-events: auto;
	}

	.to-top {
		right: 14px;
		bottom: 92px;
	}
}
</style>
