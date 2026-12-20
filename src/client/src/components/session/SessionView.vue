<script setup lang="ts">
import { computed, onMounted, provide, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { Badge } from '@/components/ui/badge'
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Toggle } from '@/components/ui/toggle'
import TimelineItem from '@/components/session/TimelineItem.vue'
import type { SessionData, TimelineItem as TimelineItemType } from '@/types'
import { dayKey, enc, fmtCost, fmtDayLong, fmtRange, plural } from '@/utils/format'
import { useArchives } from '@/composables/useArchives'
import { useExport } from '@/composables/useExport'
import { TOOL_CARDS_KEY, useToolCards } from '@/composables/useToolCards'
import { useTimelineFocus } from '@/composables/useTimelineFocus'

const props = defineProps<{
	session: SessionData
	rootId: string
	at: string | null
	tool: string | null
}>()

type TimelineRow =
	{ kind: 'day'; key: string; ts: string | null } | { kind: 'item'; key: string; item: TimelineItemType }

const { currentRootData } = useArchives()
const { openExportDialog } = useExport()

const meta = computed(() => props.session.meta)
const items = computed(() => props.session.items)
const rootName = computed(() => currentRootData.value?.root.name || props.rootId)
const rawUrl = computed(() => `/api/roots/${enc(props.rootId)}/sessions/${enc(meta.value.id)}/raw`)
const altTitle = computed(() =>
	meta.value.aiTitle && meta.value.customTitle && meta.value.aiTitle !== meta.value.customTitle
		? meta.value.aiTitle
		: '',
)
const range = computed(() => fmtRange(meta.value.startedAt, meta.value.endedAt))

const toolCards = useToolCards(items)
provide(TOOL_CARDS_KEY, toolCards)
const { anyClosed, toggleAllTools, toolItems } = toolCards

const thinkingVisible = ref(true)
const timelineRef = ref<HTMLElement | null>(null)
const { focusTarget } = useTimelineFocus(timelineRef, toolCards)

const rows = computed<TimelineRow[]>(() => {
	const out: TimelineRow[] = []
	let lastDay = ''

	items.value.forEach((item, index) => {
		const key = item.ts ? dayKey(item.ts) : ''

		if (key && key !== lastDay) {
			out.push({ kind: 'day', key: `day-${key}-${index}`, ts: item.ts })
			lastDay = key
		}

		const discriminator = item.kind === 'tool' ? item.id : (item.uuid ?? 'item')
		out.push({ kind: 'item', key: `${item.kind}-${discriminator}-${index}`, item })
	})

	return out
})

function scheduleFocus(): void {
	if (!props.at && !props.tool) return

	requestAnimationFrame(() => {
		void focusTarget(props.at, props.tool)
	})
}

onMounted(scheduleFocus)
watch(
	() => [props.at, props.tool],
	() => {
		scheduleFocus()
	},
)
</script>

<template>
	<div
		class="session-page mx-auto w-full max-w-5xl px-9 pt-8 pb-24 max-[900px]:px-4 max-[900px]:pt-5 max-[900px]:pb-20"
	>
		<Breadcrumb>
			<BreadcrumbList>
				<BreadcrumbItem>
					<BreadcrumbLink :href="`#/root/${enc(rootId)}`" class="inline-flex items-center gap-1.5">
						<AppIcon name="arrowLeft" /><span>{{ rootName }}</span>
					</BreadcrumbLink>
				</BreadcrumbItem>
				<BreadcrumbSeparator />
				<BreadcrumbItem>
					<BreadcrumbPage>Сессия</BreadcrumbPage>
				</BreadcrumbItem>
			</BreadcrumbList>
		</Breadcrumb>
		<header class="session-head mt-4">
			<h1 class="text-2xl font-semibold tracking-tight">{{ meta.title }}</h1>
			<div v-if="altTitle" class="alt-title mt-1 text-sm text-muted-foreground">{{ altTitle }}</div>
			<div class="meta-chips mt-4 flex flex-wrap items-center gap-2">
				<Badge v-if="range" variant="outline" class="gap-1.5 font-normal">
					<AppIcon name="clock" /><span>{{ range }}</span>
				</Badge>
				<Badge variant="outline" class="gap-1.5 font-normal">
					<AppIcon name="message" />
					<span>{{ meta.userTurns }} {{ plural(meta.userTurns, 'запрос', 'запроса', 'запросов') }}</span>
				</Badge>
				<Badge variant="outline" class="gap-1.5 font-normal">
					<AppIcon name="sparkles" />
					<span>
						{{ meta.assistantMessages }}
						{{ plural(meta.assistantMessages, 'ответ', 'ответа', 'ответов') }}
					</span>
				</Badge>
				<Badge v-if="meta.toolCalls" variant="outline" class="gap-1.5 font-normal">
					<AppIcon name="wrench" />
					<span>
						{{ meta.toolCalls }}
						{{ plural(meta.toolCalls, 'инструмент', 'инструмента', 'инструментов') }}
					</span>
				</Badge>
				<Badge v-if="meta.costUSD != null" variant="secondary" class="gap-1.5 font-normal">
					<AppIcon name="dollar" /><span>{{ fmtCost(meta.costUSD) }}</span>
				</Badge>
				<Badge
					v-if="meta.models && meta.models.length"
					variant="outline"
					class="font-mono text-xs font-normal"
					title="Модель"
				>
					{{ meta.models.join(', ') }}
				</Badge>
				<Badge v-if="meta.gitBranch" variant="outline" class="gap-1.5 font-normal">
					<AppIcon name="gitBranch" /><span>{{ meta.gitBranch }}</span>
				</Badge>
				<Badge v-if="meta.cwd" variant="outline" class="max-w-full gap-1.5 font-normal" :title="meta.cwd">
					<AppIcon name="folder" /><span class="max-w-[320px] truncate max-[900px]:max-w-[200px]">{{
						meta.cwd
					}}</span>
				</Badge>
			</div>
		</header>
		<div
			id="session-toolbar"
			class="toolbar sticky top-0 z-20 -mx-3 mb-3 mt-6 flex flex-wrap items-center gap-2 border-b bg-background/95 px-3 py-2.5 backdrop-blur max-[900px]:static max-[900px]:mx-0 max-[900px]:mt-4 max-[900px]:border-b-0 max-[900px]:bg-transparent max-[900px]:px-0 max-[900px]:backdrop-blur-none"
		>
			<Button variant="outline" size="sm" type="button" :hidden="!toolItems.length" @click="toggleAllTools">
				<AppIcon :name="anyClosed ? 'chevronsDown' : 'chevronsUp'" />
				<span>{{ anyClosed ? 'Развернуть инструменты' : 'Свернуть инструменты' }}</span>
			</Button>
			<Toggle
				v-model="thinkingVisible"
				variant="outline"
				size="sm"
				:aria-pressed="thinkingVisible ? 'true' : 'false'"
			>
				<AppIcon name="brain" /><span>Размышления</span>
			</Toggle>
			<span class="flex-1"></span>
			<Button
				variant="outline"
				size="sm"
				type="button"
				title="Импортировать сессию в проект OpenCode"
				@click="openExportDialog('session')"
			>
				<AppIcon name="upload" /><span>В OpenCode</span>
			</Button>
			<Button as-child variant="outline" size="sm">
				<a :href="rawUrl" target="_blank" rel="noopener" title="Открыть исходный файл .jsonl">
					<AppIcon name="fileCode" /><span>.jsonl</span>
				</a>
			</Button>
		</div>
		<div ref="timelineRef" class="timeline pt-1.5" :class="thinkingVisible ? '' : '[&_.thinking]:hidden'">
			<template v-for="row in rows" :key="row.key">
				<div
					v-if="row.kind === 'day'"
					class="day-sep my-6 flex items-center gap-3 text-xs font-medium text-muted-foreground"
				>
					<Separator class="flex-1" />
					<span>{{ fmtDayLong(row.ts) }}</span>
					<Separator class="flex-1" />
				</div>
				<TimelineItem v-else :item="row.item" :root-id="rootId" :session-id="meta.id" />
			</template>
		</div>
		<div class="timeline-end mt-8 text-center text-xs tracking-wide text-muted-foreground uppercase">
			Конец сессии
		</div>
	</div>
</template>
