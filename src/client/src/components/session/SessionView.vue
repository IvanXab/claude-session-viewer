<script setup lang="ts">
import { computed, onMounted, provide, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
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
	| { kind: 'day'; key: string; ts: string | null }
	| { kind: 'item'; key: string; item: TimelineItemType }

const { currentRootData } = useArchives()
const { openExportDialog } = useExport()

const meta = computed(() => props.session.meta)
const items = computed(() => props.session.items)
const rootName = computed(() => currentRootData.value?.root.name || props.rootId)
const rawUrl = computed(
	() => `/api/roots/${enc(props.rootId)}/sessions/${enc(meta.value.id)}/raw`,
)
const altTitle = computed(() =>
	meta.value.aiTitle &&
	meta.value.customTitle &&
	meta.value.aiTitle !== meta.value.customTitle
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
	<div class="page session-page">
		<div class="session-top">
			<a class="crumb" :href="`#/root/${enc(rootId)}`">
				<AppIcon name="arrowLeft" /><span>{{ rootName }}</span>
			</a>
			<span class="crumb-sep">/</span>
			<span>Сессия</span>
		</div>
		<header class="session-head">
			<h1>{{ meta.title }}</h1>
			<div v-if="altTitle" class="alt-title">{{ altTitle }}</div>
			<div class="meta-chips">
				<span v-if="range" class="mchip"
					><AppIcon name="clock" /><span>{{ range }}</span></span
				>
				<span class="mchip">
					<AppIcon name="message" />
					<span
						>{{ meta.userTurns }}
						{{ plural(meta.userTurns, 'запрос', 'запроса', 'запросов') }}</span
					>
				</span>
				<span class="mchip">
					<AppIcon name="sparkles" />
					<span>
						{{ meta.assistantMessages }}
						{{ plural(meta.assistantMessages, 'ответ', 'ответа', 'ответов') }}
					</span>
				</span>
				<span v-if="meta.toolCalls" class="mchip">
					<AppIcon name="wrench" />
					<span>
						{{ meta.toolCalls }}
						{{ plural(meta.toolCalls, 'инструмент', 'инструмента', 'инструментов') }}
					</span>
				</span>
				<span v-if="meta.costUSD != null" class="mchip mchip-cost">
					<AppIcon name="dollar" /><span>{{ fmtCost(meta.costUSD) }}</span>
				</span>
				<span
					v-if="meta.models && meta.models.length"
					class="mchip mchip-mono"
					title="Модель"
				>
					{{ meta.models.join(', ') }}
				</span>
				<span v-if="meta.gitBranch" class="mchip">
					<AppIcon name="gitBranch" /><span>{{ meta.gitBranch }}</span>
				</span>
				<span v-if="meta.cwd" class="mchip mchip-path" :title="meta.cwd">
					<AppIcon name="folder" /><span>{{ meta.cwd }}</span>
				</span>
			</div>
		</header>
		<div class="toolbar" id="session-toolbar">
			<button
				class="btn"
				type="button"
				:hidden="!toolItems.length"
				@click="toggleAllTools"
			>
				<AppIcon :name="anyClosed ? 'chevronsDown' : 'chevronsUp'" />
				<span>{{ anyClosed ? 'Развернуть инструменты' : 'Свернуть инструменты' }}</span>
			</button>
			<button
				class="btn"
				:class="{ active: thinkingVisible }"
				type="button"
				:aria-pressed="thinkingVisible ? 'true' : 'false'"
				@click="thinkingVisible = !thinkingVisible"
			>
				<AppIcon name="brain" /><span>Размышления</span>
			</button>
			<span class="spacer"></span>
			<button
				class="btn"
				type="button"
				title="Импортировать сессию в проект OpenCode"
				@click="openExportDialog('session')"
			>
				<AppIcon name="upload" /><span>В OpenCode</span>
			</button>
			<a
				class="btn"
				:href="rawUrl"
				target="_blank"
				rel="noopener"
				title="Открыть исходный файл .jsonl"
			>
				<AppIcon name="fileCode" /><span>.jsonl</span>
			</a>
		</div>
		<div
			ref="timelineRef"
			class="timeline"
			:class="{ 'hide-thinking': !thinkingVisible }"
		>
			<template v-for="row in rows" :key="row.key">
				<div v-if="row.kind === 'day'" class="day-sep">
					<span>{{ fmtDayLong(row.ts) }}</span>
				</div>
				<TimelineItem v-else :item="row.item" :root-id="rootId" :session-id="meta.id" />
			</template>
		</div>
		<div class="timeline-end">Конец сессии</div>
	</div>
</template>

<style scoped>
.page.session-page {
	max-width: 980px;
}

.session-top {
	display: flex;
	align-items: center;
	gap: 8px;
	font-size: 12.5px;
	color: var(--muted);
	margin-bottom: 10px;
}

.crumb {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	color: var(--text-dim);
	text-decoration: none;
	font-weight: 550;
}

.crumb:hover {
	color: var(--accent-text);
}

.crumb-sep {
	opacity: 0.5;
}

.session-head h1 {
	margin: 0 0 2px;
	font-size: 25px;
}

.alt-title {
	font-size: 13px;
	color: var(--muted);
	margin-top: 3px;
}

.meta-chips {
	display: flex;
	flex-wrap: wrap;
	gap: 6px 7px;
	margin: 13px 0 4px;
}

.mchip {
	display: inline-flex;
	align-items: center;
	gap: 5px;
	padding: 4px 9px;
	border-radius: 999px;
	border: 1px solid var(--border);
	background: var(--bg-elev);
	color: var(--text-dim);
	font-size: 12px;
	line-height: 1.4;
	max-width: 100%;
	min-width: 0;
}

.mchip svg {
	color: var(--muted);
}

.mchip-mono {
	font-family: var(--mono);
	font-size: 11.5px;
}

.mchip-path span {
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	max-width: 300px;
}

.mchip-cost {
	color: var(--ok);
	border-color: transparent;
	background: var(--ok-soft);
}

.toolbar {
	position: sticky;
	top: 0;
	z-index: 20;
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 7px;
	margin: 16px -10px 8px;
	padding: 10px 10px;
	background: color-mix(in srgb, var(--bg) 86%, transparent);
	backdrop-filter: blur(10px);
	-webkit-backdrop-filter: blur(10px);
	border-bottom: 1px solid var(--border-soft);
}

@supports not (background: color-mix(in srgb, red 50%, blue)) {
	.toolbar {
		background: var(--bg);
	}
}

.toolbar .spacer {
	flex: 1;
}

.timeline {
	padding-top: 6px;
}

.timeline.hide-thinking :deep(.item.thinking) {
	display: none;
}

.day-sep {
	display: flex;
	align-items: center;
	gap: 12px;
	margin: 26px 0 10px;
	color: var(--muted);
	font-size: 11.5px;
	font-weight: 650;
	letter-spacing: 0.02em;
}

.day-sep::before,
.day-sep::after {
	content: '';
	height: 1px;
	flex: 1;
	background: var(--border-soft);
}

.timeline-end {
	text-align: center;
	color: var(--muted);
	font-size: 11.5px;
	letter-spacing: 0.04em;
	text-transform: uppercase;
	margin-top: 34px;
	opacity: 0.7;
}

@media (max-width: 900px) {
	.page.session-page {
		padding-top: 14px;
	}

	.session-head h1 {
		font-size: 21px;
	}

	.toolbar {
		position: static;
		margin-left: -6px;
		margin-right: -6px;
		padding-left: 6px;
		padding-right: 6px;
		background: transparent;
		backdrop-filter: none;
		-webkit-backdrop-filter: none;
		border-bottom: 0;
	}

	.mchip-path span {
		max-width: 190px;
	}
}
</style>
