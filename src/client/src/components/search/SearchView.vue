<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import type { SearchHit, SearchResponse } from '@/types'
import { enc, fmtDayShort, plural } from '@/utils/format'
import { useArchives } from '@/composables/useArchives'
import { useSearchResults, type SearchGroup } from '@/composables/useSearchResults'

const props = defineProps<{
	q: string
	scope: string
	rootId: string
	loading: boolean
	tooShort: boolean
	data: SearchResponse | null
}>()

const { roots } = useArchives()

const normalizedScope = computed(() => props.scope || 'all')
const dataRef = computed(() => props.data)
const { groups, metaLine } = useSearchResults(dataRef)

const rootLabel = computed(
	() => roots.value.find((r) => r.id === props.rootId)?.name || props.rootId,
)
const backHref = computed(() => `#/root/${enc(props.rootId)}`)

function searchHref(scope: string): string {
	return `#/search?q=${enc(props.q)}&scope=${enc(scope)}`
}

function sessionHref(g: SearchGroup): string {
	return `#/root/${enc(g.root)}/session/${enc(g.sessionId)}`
}

function hitHref(g: SearchGroup, hit: SearchHit): string {
	const params: string[] = []
	if (hit.uuid) params.push(`at=${enc(hit.uuid)}`)
	if (hit.toolUseId) params.push(`tool=${enc(hit.toolUseId)}`)
	return `${sessionHref(g)}${params.length ? '?' + params.join('&') : ''}`
}

function rootName(id: string): string {
	return roots.value.find((r) => r.id === id)?.name || id
}

function hitKindLabel(hit: SearchHit): string {
	switch (hit.kind) {
		case 'user':
			return 'Вы'
		case 'assistant':
			return 'Claude'
		case 'thinking':
			return 'Размышления'
		case 'tool':
			return hit.toolName || 'Инструмент'
		case 'result':
			return hit.toolName ? `Результат · ${hit.toolName}` : 'Результат'
		case 'system':
			return 'Система'
		default:
			return hit.kind || '—'
	}
}
</script>

<template>
	<div class="page search-page">
		<div class="eyebrow">Поиск по тексту</div>
		<h1>{{ q ? `«${q}»` : 'Поиск' }}</h1>
		<div class="search-toolbar">
			<a
				class="btn"
				:class="{ active: normalizedScope === rootId }"
				:href="searchHref(rootId)"
			>
				<AppIcon name="folder" /><span>{{ rootLabel }}</span>
			</a>
			<a
				class="btn"
				:class="{ active: normalizedScope === 'all' }"
				:href="searchHref('all')"
			>
				<AppIcon name="layers" /><span>Все хранилища</span>
			</a>
			<span class="spacer"></span>
			<a class="btn" :href="backHref"
				><AppIcon name="arrowLeft" /><span>К хранилищу</span></a
			>
		</div>
		<div id="search-body">
			<div v-if="loading" class="loading">
				<span class="spinner"></span><span>Ищем по тексту…</span>
			</div>
			<EmptyState
				v-else-if="tooShort"
				icon="search"
				title="Слишком короткий запрос"
				text="Введите минимум 2 символа — поиск идёт по сообщениям, размышлениям, вызовам инструментов и их выводам."
			/>
			<EmptyState
				v-else-if="!data || !data.hits.length"
				icon="search"
				title="Ничего не найдено"
				text="Попробуйте изменить запрос или искать по всем хранилищам."
			/>
			<template v-else>
				<div class="search-meta">{{ metaLine }}</div>
				<div v-for="g in groups" :key="`${g.root}/${g.sessionId}`" class="search-group">
					<a class="sg-head" :href="sessionHref(g)">
						<div class="sg-title-wrap">
							<div class="sg-title">{{ g.sessionTitle }}</div>
							<div class="sg-sub">
								<span>{{ rootName(g.root) }}</span><span>·</span>
								<span>{{ fmtDayShort(g.sessionEndedAt) }}</span>
							</div>
						</div>
						<span class="sg-count">
							{{ g.count }}
							{{ plural(g.count, 'совпадение', 'совпадения', 'совпадений') }}
						</span>
					</a>
					<a v-for="(hit, hi) in g.hits" :key="hi" class="hit" :href="hitHref(g, hit)">
						<span class="hit-kind" :class="`k-${hit.kind}`">{{ hitKindLabel(hit) }}</span>
						<span class="hit-text"
							>{{ hit.before }}<mark>{{ hit.match }}</mark
							>{{ hit.after }}</span
						>
					</a>
				</div>
			</template>
		</div>
	</div>
</template>

<style scoped>
.search-page h1 {
	font-size: 24px;
}

.search-toolbar {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 7px;
	margin: 12px 0 4px;
}

.search-meta {
	font-size: 12.5px;
	color: var(--text-dim);
	margin: 8px 0 2px;
	line-height: 1.5;
}

.search-group {
	background: var(--bg-elev);
	border: 1px solid var(--border);
	border-radius: 14px;
	overflow: hidden;
	margin-top: 12px;
}

.sg-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	padding: 11px 15px;
	border-bottom: 1px solid var(--border-soft);
	text-decoration: none;
	color: inherit;
	transition: background 0.12s;
}

.sg-head:hover {
	background: var(--hover);
}

.sg-title-wrap {
	min-width: 0;
}

.sg-title {
	font-size: 14px;
	font-weight: 650;
	line-height: 1.35;
	overflow-wrap: anywhere;
}

.sg-sub {
	display: flex;
	flex-wrap: wrap;
	gap: 5px 8px;
	align-items: center;
	font-size: 11.5px;
	color: var(--muted);
	margin-top: 3px;
}

.sg-count {
	flex: none;
	font-size: 11.5px;
	color: var(--muted);
	font-variant-numeric: tabular-nums;
}

.hit {
	display: flex;
	align-items: flex-start;
	gap: 10px;
	padding: 9px 15px;
	border-bottom: 1px solid var(--border-soft);
	text-decoration: none;
	color: inherit;
	transition: background 0.12s;
}

.hit:last-child {
	border-bottom: 0;
}

.hit:hover {
	background: var(--hover);
}

.hit-kind {
	flex: none;
	margin-top: 1px;
	font-size: 10.5px;
	font-weight: 650;
	padding: 1.5px 7px;
	border-radius: 6px;
	background: var(--chip-bg);
	color: var(--text-dim);
	white-space: nowrap;
	max-width: 150px;
	overflow: hidden;
	text-overflow: ellipsis;
}

.hit-kind.k-user {
	background: var(--accent-soft);
	color: var(--accent-text);
}

.hit-kind.k-assistant {
	background: var(--ai-bg);
	color: #fff;
	opacity: 0.9;
}

.hit-kind.k-tool,
.hit-kind.k-result {
	background: var(--ok-soft);
	color: var(--ok);
}

.hit-kind.k-thinking {
	background: transparent;
	border: 1px dashed var(--border);
	color: var(--muted);
}

.hit-text {
	font-size: 13px;
	line-height: 1.55;
	color: var(--text-dim);
	overflow-wrap: anywhere;
	min-width: 0;
}

.hit-text mark {
	background: var(--mark-bg);
	color: var(--mark-text);
	border-radius: 3px;
	padding: 0 2px;
	font-weight: 600;
}

.loading {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 10px;
	padding: 70px 20px;
	color: var(--muted);
	font-size: 13.5px;
}

@media (max-width: 900px) {
	.hit {
		flex-direction: column;
		gap: 4px;
	}
}
</style>
