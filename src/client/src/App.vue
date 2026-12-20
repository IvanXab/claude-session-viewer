<script setup lang="ts">
import { ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { Button } from '@/components/ui/button'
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
	<div class="flex h-dvh overflow-hidden bg-background text-foreground">
		<AppSidebar @refresh="refreshCurrentRoot" />
		<div
			id="backdrop"
			class="fixed inset-0 z-30 hidden bg-black/50 transition-opacity max-[900px]:block"
			:class="mobileOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'"
			@click="closeMobileSidebar"
		></div>
		<div class="flex min-h-0 min-w-0 flex-1 flex-col">
			<MobileHeader />
			<main
				id="main"
				ref="mainRef"
				class="min-h-0 flex-1 overflow-x-hidden overflow-y-auto outline-none"
				tabindex="-1"
				@scroll.passive="onMainScroll"
			>
				<LoadingView v-if="view.kind === 'loading'" :text="view.text" />
				<ErrorView v-else-if="view.kind === 'error'" :title="view.title" :message="view.message" />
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
				<Button
					variant="outline"
					size="icon-lg"
					class="fixed right-4 bottom-4 z-30 rounded-full shadow-lg max-[900px]:bottom-20"
					type="button"
					:hidden="!showToTop"
					title="Наверх"
					aria-label="Наверх"
					@click="scrollToTop"
				>
					<AppIcon name="arrowUp" />
				</Button>
			</main>
		</div>
	</div>
	<SelectionBar />
	<LightboxOverlay />
	<ExportModal />
	<ToastMessage />
</template>
