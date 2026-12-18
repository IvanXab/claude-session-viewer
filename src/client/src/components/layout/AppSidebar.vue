<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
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

const {
	roots,
	currentRoot,
	currentRootData,
	currentRootMemory,
	currentRootSessions,
	refreshing,
} = useArchives()
const { route, navigate } = useRouter()
const { isSessionSelected, toggleSessionSelection, selectionSelectAll, allSelected } =
	useSelection()
const { filter } = useSessionFilter()
const { mobileOpen, closeMobileSidebar } = useSidebar()
const { isDark, toggleTheme } = useTheme()
const { showToast } = useToast()

const searchInputRef = ref<HTMLInputElement | null>(null)
const scrollRef = ref<HTMLElement | null>(null)

const activeSessionId = computed(() =>
	route.value.name === 'session' ? route.value.sessionId : null,
)
const activeMemoryFile = computed(() =>
	route.value.name === 'memory' ? route.value.file : null,
)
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

function onFilterInput(event: Event): void {
	const target = event.target
	if (target instanceof HTMLInputElement) filter.value = target.value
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
	searchInputRef.value?.focus()
}

function onSelectChange(id: string, event: Event): void {
	const checked = event.target instanceof HTMLInputElement ? event.target.checked : false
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
		class="sidebar"
		:class="{ open: mobileOpen }"
		aria-label="Навигация"
	>
		<div class="brand">
			<div class="brand-logo"><AppIcon name="logo" /></div>
			<div>
				<div class="brand-title">Просмотр сессий</div>
				<div class="brand-sub">Claude Code · локальный архив</div>
			</div>
		</div>
		<div id="sidebar-scroll" ref="scrollRef" class="sidebar-scroll">
			<div class="side-label">Хранилища</div>
			<div id="root-list" class="root-list">
				<a
					v-for="r in roots"
					:key="r.id"
					class="root-item"
					:class="{ active: r.id === currentRoot }"
					:href="`#/root/${enc(r.id)}`"
					:data-root-id="r.id"
				>
					<AppIcon name="folder" /><span class="root-name" :title="r.path">{{
						r.name
					}}</span>
					<span class="root-count">{{ r.sessionCount }}</span>
				</a>
			</div>
			<div class="search-wrap">
				<span class="search-icon"><AppIcon name="search" /></span>
				<input
					id="search-input"
					ref="searchInputRef"
					type="search"
					autocomplete="off"
					spellcheck="false"
					placeholder="Фильтр · Enter — поиск по тексту"
					aria-label="Поиск по сессиям"
					:value="filter"
					@input="onFilterInput"
					@keydown="onSearchKeydown"
				/>
				<button
					id="search-clear"
					class="search-clear"
					type="button"
					title="Очистить"
					aria-label="Очистить"
					:hidden="!filter"
					@click="clearSearch"
				>
					<AppIcon name="x" />
				</button>
			</div>
			<div id="memory-section" :hidden="currentRootMemory.length === 0">
				<div class="side-label">Память</div>
				<div id="memory-list" class="memory-list">
					<a
						v-for="m in currentRootMemory"
						:key="m.name"
						class="memory-link"
						:class="{ active: m.name === activeMemoryFile }"
						:href="memoryHref(m.name)"
					>
						<AppIcon name="fileText" /><span>{{ m.name }}</span>
					</a>
				</div>
			</div>
			<div class="side-label">
				<span>Сессии</span>
				<span
					style="margin-left: auto; display: inline-flex; align-items: center; gap: 2px"
				>
					<span id="session-count" class="count">{{ sessionCountLabel }}</span>
					<button
						id="select-all-btn"
						class="icon-btn"
						:class="{ active: allSelected }"
						type="button"
						title="Выбрать все сессии / снять выбор"
						aria-label="Выбрать все сессии"
						style="width: 22px; height: 22px"
						@click="selectionSelectAll"
					>
						<AppIcon name="checkSquare" />
					</button>
					<button
						id="refresh-btn"
						class="icon-btn"
						type="button"
						title="Пересканировать файлы"
						aria-label="Обновить"
						style="width: 22px; height: 22px"
						:style="refreshing ? { opacity: '0.4' } : undefined"
						@click="emit('refresh')"
					>
						<AppIcon name="refresh" />
					</button>
				</span>
			</div>
			<div id="session-list" class="session-list">
				<template v-if="!currentRootData">
					<div v-for="n in 8" :key="n" class="skeleton-line"></div>
				</template>
				<div v-else-if="!filteredSessions.length" class="side-empty">
					{{ normalizedFilter ? 'Ничего не найдено' : 'Сессий нет' }}
				</div>
				<template v-else>
					<div
						v-for="s in filteredSessions"
						:key="s.id"
						class="session-link-wrap"
						:class="{ selected: isSessionSelected(s.id) }"
					>
						<a
							class="session-link"
							:class="{ active: s.id === activeSessionId }"
							:href="sessionHref(s.id)"
							:title="s.title"
						>
							<div class="sl-title">{{ s.title }}</div>
							<div class="sl-meta">
								<span>{{ fmtDayShort(s.endedAt || s.startedAt || s.mtimeMs) }}</span>
								<span class="dot">·</span>
								<span>
									{{ s.userTurns }}
									{{ plural(s.userTurns, 'сообщение', 'сообщения', 'сообщений') }}
								</span>
								<template v-if="typeof s.costUSD === 'number' && s.costUSD > 0">
									<span class="dot">·</span><span>{{ fmtCost(s.costUSD) }}</span>
								</template>
							</div>
						</a>
						<label class="session-select" title="Выбрать сессию для экспорта">
							<input
								type="checkbox"
								:data-select-session="s.id"
								:checked="isSessionSelected(s.id)"
								:aria-label="`Выбрать сессию ${s.title}`"
								@change="onSelectChange(s.id, $event)"
							/>
						</label>
					</div>
				</template>
			</div>
		</div>
		<div class="sidebar-footer">
			<button class="theme-btn" type="button" @click="toggleTheme">
				<span class="theme-ico"><AppIcon :name="isDark ? 'sun' : 'moon'" /></span>
				<span>{{ isDark ? 'Светлая тема' : 'Тёмная тема' }}</span>
			</button>
			<span
				class="local-note"
				title="Сервер слушает только этот компьютер — данные никуда не отправляются"
				>local</span
			>
		</div>
	</aside>
</template>

<style scoped>
.sidebar {
	width: var(--sidebar-w);
	flex: 0 0 var(--sidebar-w);
	background: var(--sidebar);
	border-right: 1px solid var(--border);
	display: flex;
	flex-direction: column;
	min-height: 0;
	z-index: 40;
}

.brand {
	display: flex;
	align-items: center;
	gap: 11px;
	padding: 17px 16px 13px;
	flex: none;
}

.brand-logo {
	width: 34px;
	height: 34px;
	border-radius: 10px;
	background: linear-gradient(135deg, #5b6cf7, #7d5cf5);
	color: #fff;
	display: grid;
	place-items: center;
	box-shadow: 0 4px 14px rgba(91, 108, 247, 0.35);
	flex: none;
}

.brand-title {
	font-size: 14.5px;
	font-weight: 700;
	letter-spacing: -0.01em;
	line-height: 1.2;
}

.brand-sub {
	font-size: 11.5px;
	color: var(--muted);
	margin-top: 2px;
}

.sidebar-scroll {
	flex: 1;
	min-height: 0;
	overflow-y: auto;
	padding: 0 12px 14px;
	scrollbar-width: thin;
	scrollbar-color: var(--border) transparent;
}

.sidebar-scroll::-webkit-scrollbar {
	width: 10px;
	height: 10px;
}

.sidebar-scroll::-webkit-scrollbar-thumb {
	background: var(--border);
	border-radius: 6px;
	border: 2px solid transparent;
	background-clip: content-box;
}

.side-label {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	padding: 0 6px;
	margin: 13px 0 6px;
	font-size: 10.5px;
	font-weight: 700;
	letter-spacing: 0.09em;
	text-transform: uppercase;
	color: var(--muted);
}

.side-label .count {
	font-weight: 600;
	letter-spacing: 0.02em;
	text-transform: none;
	font-size: 11px;
}

.icon-btn {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 26px;
	height: 26px;
	padding: 0;
	border: 0;
	border-radius: 7px;
	background: transparent;
	color: var(--muted);
	cursor: pointer;
	transition:
		background 0.15s,
		color 0.15s;
}

.icon-btn:hover {
	background: var(--hover);
	color: var(--text);
}

.icon-btn.active {
	background: var(--accent-soft);
	color: var(--accent-text);
}

.root-list {
	display: flex;
	flex-direction: column;
	gap: 2px;
}

.root-item {
	display: flex;
	align-items: center;
	gap: 9px;
	padding: 8px 10px;
	border-radius: 9px;
	color: var(--text-dim);
	text-decoration: none;
	font-size: 13px;
	transition:
		background 0.15s,
		color 0.15s;
}

.root-item:hover {
	background: var(--hover);
	color: var(--text);
}

.root-item.active {
	background: var(--accent-soft);
	color: var(--text);
	font-weight: 600;
}

.root-item.active svg {
	color: var(--accent);
}

.root-name {
	flex: 1;
	min-width: 0;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.root-count {
	font-size: 11.5px;
	color: var(--muted);
	font-variant-numeric: tabular-nums;
}

.search-wrap {
	position: relative;
	margin: 12px 0 4px;
}

.search-wrap input {
	width: 100%;
	padding: 9px 32px 9px 33px;
	background: var(--input-bg);
	border: 1px solid var(--border);
	border-radius: 10px;
	color: var(--text);
	font-size: 13px;
	font-family: inherit;
	outline: none;
	transition:
		border-color 0.15s,
		box-shadow 0.15s;
}

.search-wrap input::placeholder {
	color: var(--muted);
}

.search-wrap input:focus {
	border-color: var(--accent-border);
	box-shadow: 0 0 0 3px var(--accent-ring);
}

.search-wrap input::-webkit-search-cancel-button {
	display: none;
}

.search-icon {
	position: absolute;
	left: 10px;
	top: 50%;
	transform: translateY(-50%);
	color: var(--muted);
	display: inline-flex;
	pointer-events: none;
}

.search-clear {
	position: absolute;
	right: 6px;
	top: 50%;
	transform: translateY(-50%);
	width: 24px;
	height: 24px;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	border: 0;
	border-radius: 6px;
	background: transparent;
	color: var(--muted);
	cursor: pointer;
}

.search-clear:hover {
	background: var(--hover);
	color: var(--text);
}

.session-list {
	display: flex;
	flex-direction: column;
	gap: 2px;
}

.session-link {
	display: block;
	padding: 8px 10px 9px;
	border-radius: 9px;
	color: inherit;
	text-decoration: none;
	transition: background 0.12s;
	border: 1px solid transparent;
}

.session-link:hover {
	background: var(--hover);
}

.session-link.active {
	background: var(--accent-soft);
	border-color: var(--accent-ring);
}

.sl-title {
	font-size: 13px;
	font-weight: 550;
	line-height: 1.35;
	color: var(--text);
	display: -webkit-box;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
	overflow: hidden;
	overflow-wrap: anywhere;
}

.session-link.active .sl-title {
	color: var(--accent-text);
	font-weight: 650;
}

.sl-meta {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 5px;
	margin-top: 4px;
	font-size: 11.5px;
	color: var(--muted);
	line-height: 1.35;
}

.sl-meta .dot {
	opacity: 0.55;
}

.side-empty {
	padding: 14px 8px;
	font-size: 12.5px;
	color: var(--muted);
	text-align: center;
}

.skeleton-line {
	height: 44px;
	border-radius: 9px;
	margin-bottom: 6px;
	background: linear-gradient(
		90deg,
		var(--hover) 25%,
		var(--bg-elev) 50%,
		var(--hover) 75%
	);
	background-size: 200% 100%;
	animation: shimmer 1.3s infinite linear;
}

@keyframes shimmer {
	0% {
		background-position: 200% 0;
	}
	100% {
		background-position: -200% 0;
	}
}

.memory-list {
	display: flex;
	flex-direction: column;
	gap: 1px;
}

.memory-link {
	display: flex;
	align-items: center;
	gap: 8px;
	padding: 7px 10px;
	border-radius: 8px;
	color: var(--text-dim);
	text-decoration: none;
	font-size: 12.5px;
	transition:
		background 0.12s,
		color 0.12s;
}

.memory-link:hover {
	background: var(--hover);
	color: var(--text);
}

.memory-link.active {
	background: var(--accent-soft);
	color: var(--accent-text);
}

.memory-link span {
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.sidebar-footer {
	flex: none;
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	padding: 9px 12px;
	border-top: 1px solid var(--border);
}

.theme-btn {
	display: inline-flex;
	align-items: center;
	gap: 7px;
	border: 0;
	background: transparent;
	color: var(--text-dim);
	font-size: 12.5px;
	padding: 6px 8px;
	border-radius: 8px;
	cursor: pointer;
	transition:
		background 0.15s,
		color 0.15s;
}

.theme-btn:hover {
	background: var(--hover);
	color: var(--text);
}

.theme-ico {
	display: inline-flex;
	align-items: center;
}

.local-note {
	font-size: 10.5px;
	letter-spacing: 0.06em;
	text-transform: uppercase;
	color: var(--muted);
	border: 1px solid var(--border);
	padding: 2px 7px;
	border-radius: 999px;
}

.session-link-wrap {
	position: relative;
}

.session-link-wrap .session-link {
	display: block;
	padding-right: 34px;
}

.session-link-wrap.selected .session-link {
	background: var(--accent-soft);
	border-color: var(--accent-ring);
}

.session-select {
	position: absolute;
	top: 9px;
	right: 8px;
	z-index: 2;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	padding: 3px;
	border-radius: 6px;
	cursor: pointer;
}

.session-select:hover {
	background: var(--hover);
}

.session-select input {
	width: 15px;
	height: 15px;
	margin: 0;
	accent-color: var(--accent);
	cursor: pointer;
}

@media (max-width: 900px) {
	.sidebar {
		position: fixed;
		top: 0;
		bottom: 0;
		left: 0;
		width: min(88vw, 342px);
		transform: translateX(-102%);
		transition: transform 0.22s ease;
		box-shadow: var(--shadow);
	}

	.sidebar.open {
		transform: none;
	}
}
</style>
