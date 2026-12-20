<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BrandLogo from '@/components/ui/BrandLogo.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { enc, fmtCost, fmtDayShort, plural } from '@/utils/format'
import { useArchives } from '@/composables/useArchives'
import { useRouter } from '@/composables/useRouter'
import { useSelection } from '@/composables/useSelection'
import { useSessionFilter } from '@/composables/useSessionFilter'
import { useSidebar } from '@/composables/useSidebar'
import { useTheme } from '@/composables/useTheme'
import { useToast } from '@/composables/useToast'

const emit = defineEmits<{
	(e: 'refresh'): void
}>()

const { roots, currentRoot, currentRootData, currentRootMemory, currentRootSessions, refreshing } =
	useArchives()
const { route, navigate } = useRouter()
const { isSessionSelected, toggleSessionSelection, selectionSelectAll, allSelected } = useSelection()
const { filter } = useSessionFilter()
const { mobileOpen, closeMobileSidebar } = useSidebar()
const { isDark, toggleTheme } = useTheme()
const { showToast } = useToast()

const searchInputRef = ref<InstanceType<typeof Input> | null>(null)
const scrollRef = ref<HTMLElement | null>(null)

const activeSessionId = computed(() => (route.value.name === 'session' ? route.value.sessionId : null))
const activeMemoryFile = computed(() => (route.value.name === 'memory' ? route.value.file : null))
const normalizedFilter = computed(() =>
	route.value.name === 'search' ? '' : filter.value.trim().toLowerCase(),
)

const filteredSessions = computed(() => {
	const all = currentRootSessions.value
	const f = normalizedFilter.value
	if (!f) return all

	return all.filter((s) => {
		const hay =
			`${s.title} ${s.firstPrompt || ''} ${s.lastPrompt || ''} ${s.id} ${s.gitBranch || ''} ${Object.keys(s.toolCounts || {}).join(' ')}`.toLowerCase()
		return hay.includes(f)
	})
})

const sessionCountLabel = computed(() => {
	if (!currentRootData.value) return ''

	const all = currentRootSessions.value
	const shown = filteredSessions.value

	return normalizedFilter.value && shown.length !== all.length
		? `${shown.length} из ${all.length}`
		: String(all.length)
})

function sessionHref(id: string): string {
	return `#/root/${enc(currentRoot.value ?? '')}/session/${enc(id)}`
}

function memoryHref(name: string): string {
	return `#/root/${enc(currentRoot.value ?? '')}/memory/${enc(name)}`
}

function onFilterInput(value: string | number): void {
	filter.value = String(value)
}

function startSearchFromInput(): void {
	const q = filter.value.trim()

	if (q.length < 2) {
		showToast('Введите минимум 2 символа для поиска')
		return
	}

	const scope = currentRoot.value || 'all'
	closeMobileSidebar()
	navigate(`#/search?q=${enc(q)}&scope=${enc(scope)}`)
}

function onSearchKeydown(event: KeyboardEvent): void {
	if (event.key === 'Enter') {
		event.preventDefault()
		startSearchFromInput()
	} else if (event.key === 'Escape') {
		filter.value = ''

		if (event.target instanceof HTMLInputElement) {
			event.target.value = ''
			event.target.blur()
		}
	}
}

async function clearSearch(): Promise<void> {
	filter.value = ''

	if (route.value.name === 'search' && currentRoot.value) {
		navigate(`#/root/${enc(currentRoot.value)}`)
	}

	await nextTick()
	searchInputRef.value?.$el?.focus()
}

function onSelectChange(id: string, checked: boolean): void {
	toggleSessionSelection(id, checked)
}

function ensureActiveSidebarVisible(): void {
	const scroll = scrollRef.value
	if (!scroll) return

	const active = scroll.querySelector<HTMLElement>('.session-link.active')
	if (!active) return

	const sr = scroll.getBoundingClientRect()
	const ar = active.getBoundingClientRect()

	if (ar.top < sr.top + 8) scroll.scrollTop -= sr.top + 8 - ar.top
	else if (ar.bottom > sr.bottom - 8) scroll.scrollTop += ar.bottom - sr.bottom + 8
}

watch(
	[activeSessionId, () => currentRoot.value, () => currentRootSessions.value.length],
	async () => {
		await nextTick()
		ensureActiveSidebarVisible()
	},
	{ flush: 'post' },
)
</script>

<template>
	<aside
		id="sidebar"
		class="sidebar z-40 flex h-full w-[20.5rem] flex-none flex-col border-r bg-sidebar text-sidebar-foreground max-[900px]:fixed max-[900px]:inset-y-0 max-[900px]:left-0 max-[900px]:w-[min(88vw,21rem)] max-[900px]:shadow-lg max-[900px]:transition-transform"
		:class="mobileOpen ? 'open max-[900px]:translate-x-0' : 'max-[900px]:-translate-x-[102%]'"
		aria-label="Навигация"
	>
		<div class="flex flex-none items-center gap-3 px-4 py-4">
			<BrandLogo :size="34" />
			<div class="min-w-0">
				<div class="truncate text-sm font-semibold tracking-tight">Просмотр сессий</div>
				<div class="truncate text-xs text-muted-foreground">Claude Code · локальный архив</div>
			</div>
		</div>
		<div id="sidebar-scroll" ref="scrollRef" class="flex-1 overflow-y-auto px-3 pb-4">
			<div class="px-2 pt-2 pb-1.5 text-xs font-medium text-muted-foreground">Хранилища</div>
			<div id="root-list" class="flex flex-col gap-0.5">
				<a
					v-for="r in roots"
					:key="r.id"
					class="root-item flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
					:class="
						r.id === currentRoot ? 'active bg-sidebar-accent font-medium text-sidebar-accent-foreground' : ''
					"
					:href="`#/root/${enc(r.id)}`"
					:data-root-id="r.id"
				>
					<AppIcon name="folder" /><span class="root-name min-w-0 flex-1 truncate" :title="r.path">{{
						r.name
					}}</span>
					<span class="root-count text-xs text-muted-foreground tabular-nums">{{ r.sessionCount }}</span>
				</a>
			</div>
			<div class="relative my-3">
				<span
					class="pointer-events-none absolute top-1/2 left-3 inline-flex -translate-y-1/2 text-muted-foreground"
				>
					<AppIcon name="search" />
				</span>
				<Input
					id="search-input"
					ref="searchInputRef"
					type="search"
					autocomplete="off"
					spellcheck="false"
					placeholder="Поиск"
					aria-label="Поиск по сессиям"
					:model-value="filter"
					class="pr-8 pl-8 [&::-webkit-search-cancel-button]:hidden"
					@update:model-value="onFilterInput"
					@keydown="onSearchKeydown"
				/>
				<Button
					id="search-clear"
					variant="ghost"
					size="icon-xs"
					class="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground"
					type="button"
					title="Очистить"
					aria-label="Очистить"
					:hidden="!filter"
					@click="clearSearch"
				>
					<AppIcon name="x" />
				</Button>
			</div>
			<div id="memory-section" :hidden="currentRootMemory.length === 0">
				<div class="px-2 pt-2 pb-1.5 text-xs font-medium text-muted-foreground">Память</div>
				<div id="memory-list" class="flex flex-col gap-0.5">
					<a
						v-for="m in currentRootMemory"
						:key="m.name"
						class="memory-link flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
						:class="
							m.name === activeMemoryFile
								? 'active bg-sidebar-accent font-medium text-sidebar-accent-foreground'
								: ''
						"
						:href="memoryHref(m.name)"
					>
						<AppIcon name="fileText" /><span class="truncate">{{ m.name }}</span>
					</a>
				</div>
			</div>
			<div
				class="flex items-center justify-between gap-2 px-2 pt-3 pb-1.5 text-xs font-medium text-muted-foreground"
			>
				<span>Сессии</span>
				<span class="flex items-center gap-1">
					<span id="session-count" class="count text-xs text-muted-foreground tabular-nums">{{
						sessionCountLabel
					}}</span>
					<Button
						id="select-all-btn"
						:variant="allSelected ? 'secondary' : 'ghost'"
						size="icon-xs"
						class="text-muted-foreground"
						type="button"
						title="Выбрать все сессии / снять выбор"
						aria-label="Выбрать все сессии"
						@click="selectionSelectAll"
					>
						<AppIcon name="checkSquare" />
					</Button>
					<Button
						id="refresh-btn"
						variant="ghost"
						size="icon-xs"
						class="text-muted-foreground"
						type="button"
						title="Пересканировать файлы"
						aria-label="Обновить"
						:disabled="refreshing"
						@click="emit('refresh')"
					>
						<AppIcon name="refresh" />
					</Button>
				</span>
			</div>
			<div id="session-list" class="flex flex-col gap-1">
				<template v-if="!currentRootData">
					<Skeleton v-for="n in 8" :key="n" class="h-10 w-full rounded-md" />
				</template>
				<div
					v-else-if="!filteredSessions.length"
					class="side-empty px-2 py-4 text-center text-sm text-muted-foreground"
				>
					{{ normalizedFilter ? 'Ничего не найдено' : 'Сессий нет' }}
				</div>
				<template v-else>
					<div
						v-for="s in filteredSessions"
						:key="s.id"
						class="session-link-wrap relative"
						:class="{ selected: isSessionSelected(s.id) }"
					>
						<a
							class="session-link block rounded-md border border-transparent px-2 py-2 pr-8 transition-colors hover:bg-sidebar-accent/70"
							:class="[
								s.id === activeSessionId
									? 'active border-border bg-sidebar-accent font-medium text-sidebar-accent-foreground'
									: '',
								isSessionSelected(s.id) ? 'bg-accent/50' : '',
							]"
							:href="sessionHref(s.id)"
							:title="s.title"
						>
							<div class="sl-title line-clamp-2 text-sm leading-snug [overflow-wrap:anywhere]">
								{{ s.title }}
							</div>
							<div class="sl-meta mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
								<span>{{ fmtDayShort(s.endedAt || s.startedAt || s.mtimeMs) }}</span>
								<span class="opacity-50">·</span>
								<span>
									{{ s.userTurns }}
									{{ plural(s.userTurns, 'сообщение', 'сообщения', 'сообщений') }}
								</span>
								<template v-if="typeof s.costUSD === 'number' && s.costUSD > 0">
									<span class="opacity-50">·</span><span>{{ fmtCost(s.costUSD) }}</span>
								</template>
							</div>
						</a>
						<div
							class="session-select absolute top-2 right-1.5 z-10 flex items-center justify-center p-1"
							title="Выбрать сессию для экспорта"
						>
							<Checkbox
								:model-value="isSessionSelected(s.id)"
								:data-select-session="s.id"
								:aria-label="`Выбрать сессию ${s.title}`"
								@update:model-value="onSelectChange(s.id, $event === true)"
							/>
						</div>
					</div>
				</template>
			</div>
		</div>
		<div class="flex flex-none items-center justify-between gap-2 border-t px-3 py-2.5">
			<Button
				variant="ghost"
				size="sm"
				class="justify-start gap-2 px-2 text-muted-foreground hover:text-foreground"
				type="button"
				@click="toggleTheme"
			>
				<AppIcon :name="isDark ? 'sun' : 'moon'" />
				<span>{{ isDark ? 'Светлая тема' : 'Тёмная тема' }}</span>
			</Button>
			<Badge
				variant="outline"
				class="text-[11px] font-normal text-muted-foreground"
				title="Сервер слушает только этот компьютер — данные никуда не отправляются"
				>local</Badge
			>
		</div>
	</aside>
</template>
