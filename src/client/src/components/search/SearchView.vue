<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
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

const rootLabel = computed(() => roots.value.find((r) => r.id === props.rootId)?.name || props.rootId)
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

function hitKindVariant(hit: SearchHit): 'default' | 'secondary' | 'outline' {
	switch (hit.kind) {
		case 'user':
			return 'default'
		case 'assistant':
			return 'secondary'
		case 'tool':
		case 'result':
		case 'thinking':
		case 'system':
			return 'outline'
		default:
			return 'secondary'
	}
}
</script>

<template>
	<div
		class="search-page mx-auto w-full max-w-[1080px] px-9 pt-8 pb-24 max-[900px]:px-4 max-[900px]:pt-5 max-[900px]:pb-20"
	>
		<div class="text-xs font-medium tracking-wide text-muted-foreground uppercase">Поиск по тексту</div>
		<h1 class="mt-2 text-2xl font-semibold tracking-tight">{{ q ? `«${q}»` : 'Поиск' }}</h1>
		<div class="search-toolbar mt-4 flex flex-wrap items-center gap-2">
			<Button as-child :variant="normalizedScope === rootId ? 'secondary' : 'outline'" size="sm">
				<a :href="searchHref(rootId)">
					<AppIcon name="folder" /><span>{{ rootLabel }}</span>
				</a>
			</Button>
			<Button as-child :variant="normalizedScope === 'all' ? 'secondary' : 'outline'" size="sm">
				<a :href="searchHref('all')"> <AppIcon name="layers" /><span>Все хранилища</span> </a>
			</Button>
			<span class="flex-1"></span>
			<Button as-child variant="outline" size="sm">
				<a :href="backHref"><AppIcon name="arrowLeft" /><span>К хранилищу</span></a>
			</Button>
		</div>
		<div id="search-body">
			<div
				v-if="loading"
				class="flex items-center justify-center gap-2.5 py-16 text-sm text-muted-foreground"
			>
				<Spinner class="size-4" /><span>Ищем по тексту…</span>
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
				<div class="search-meta mt-4 text-sm text-muted-foreground">{{ metaLine }}</div>
				<Card
					v-for="g in groups"
					:key="`${g.root}/${g.sessionId}`"
					class="search-group mt-4 gap-0 overflow-hidden py-0"
				>
					<a
						class="sg-head flex items-center justify-between gap-3 border-b px-6 py-4 transition-colors hover:bg-accent/50"
						:href="sessionHref(g)"
					>
						<div class="sg-title-wrap min-w-0">
							<div class="sg-title text-sm leading-snug font-medium [overflow-wrap:anywhere]">
								{{ g.sessionTitle }}
							</div>
							<div
								class="sg-sub mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground"
							>
								<span>{{ rootName(g.root) }}</span><span>·</span>
								<span>{{ fmtDayShort(g.sessionEndedAt) }}</span>
							</div>
						</div>
						<span class="sg-count shrink-0 text-xs text-muted-foreground tabular-nums">
							{{ g.count }}
							{{ plural(g.count, 'совпадение', 'совпадения', 'совпадений') }}
						</span>
					</a>
					<a
						v-for="(hit, hi) in g.hits"
						:key="hi"
						class="hit flex items-start gap-3 border-b px-6 py-3 transition-colors last:border-b-0 hover:bg-accent/50 max-[900px]:flex-col max-[900px]:gap-1.5"
						:href="hitHref(g, hit)"
					>
						<Badge
							:variant="hitKindVariant(hit)"
							class="hit-kind mt-0.5 max-w-[160px] shrink-0 truncate"
							:class="hit.kind === 'thinking' ? 'border-dashed' : ''"
							>{{ hitKindLabel(hit) }}</Badge
						>
						<span
							class="hit-text min-w-0 text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]"
							>{{ hit.before
							}}<mark class="rounded-sm bg-primary/15 px-0.5 font-medium text-foreground">{{
								hit.match
							}}</mark
							>{{ hit.after }}</span
						>
					</a>
				</Card>
			</template>
		</div>
	</div>
</template>
