<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import MemoryCard from '@/components/home/MemoryCard.vue'
import SessionCard from '@/components/home/SessionCard.vue'
import type { RootData } from '@/types'
import { fmtBytes, fmtCost, fmtDayRange, fmtNum } from '@/utils/format'
import { useExport } from '@/composables/useExport'
import { useSelection } from '@/composables/useSelection'

const props = defineProps<{
	rootId: string
	data: RootData
}>()

const { openExportDialog } = useExport()
const { allSelected, selectionSelectAll } = useSelection()

const sessions = computed(() => props.data.sessions || [])
const memory = computed(() => props.data.memory || [])

const period = computed(() => {
	let minStart: string | null = null
	let maxEnd: string | null = null
	for (const s of sessions.value) {
		const a = s.startedAt || s.endedAt
		const b = s.endedAt || s.startedAt
		if (a && (!minStart || a < minStart)) minStart = a
		if (b && (!maxEnd || b > maxEnd)) maxEnd = b
	}
	return minStart ? fmtDayRange(minStart, maxEnd) : ''
})

const stats = computed(() => {
	const list = sessions.value
	const totalUser = list.reduce((a, s) => a + (s.userTurns || 0), 0)
	const totalAsst = list.reduce((a, s) => a + (s.assistantMessages || 0), 0)
	const totalTools = list.reduce((a, s) => a + (s.toolCalls || 0), 0)
	const costs = list
		.map((s) => s.costUSD)
		.filter((v): v is number => typeof v === 'number')
	const totalCost = costs.reduce((a, b) => a + b, 0)
	const totalBytes = list.reduce((a, s) => a + (s.size || 0), 0)
	const result: Array<{ label: string; value: string }> = [
		{ label: 'Сессий', value: fmtNum(list.length) },
		{ label: 'Запросов', value: fmtNum(totalUser) },
		{ label: 'Ответов', value: fmtNum(totalAsst) },
		{ label: 'Инструментов', value: fmtNum(totalTools) },
	]
	if (costs.length) result.push({ label: 'Стоимость', value: fmtCost(totalCost) })
	result.push({ label: 'Размер архивов', value: fmtBytes(totalBytes) })
	return result
})
</script>

<template>
	<div class="page home-page">
		<header class="home-head">
			<div class="eyebrow">Хранилище</div>
			<h1>{{ data.root.name }}</h1>
			<div class="path">{{ data.root.path }}</div>
			<div v-if="period" class="home-period">
				<span class="mchip"
					><AppIcon name="clock" /><span>{{ period }}</span></span
				>
			</div>
			<div v-if="sessions.length" class="meta-chips" style="margin-top: 12px">
				<button
					class="btn"
					type="button"
					title="Добавить сессии этого хранилища в существующий проект OpenCode"
					@click="openExportDialog('all')"
				>
					<AppIcon name="upload" /><span>Экспортировать все в OpenCode</span>
				</button>
			</div>
		</header>
		<div class="stats-grid">
			<div v-for="stat in stats" :key="stat.label" class="stat">
				<div class="stat-val">{{ stat.value }}</div>
				<div class="stat-label">{{ stat.label }}</div>
			</div>
		</div>
		<section>
			<div class="section-head">
				<h2>Сессии</h2>
				<span class="dim">{{ sessions.length }}</span><span class="spacer"></span>
				<button
					v-if="sessions.length"
					class="btn btn-sm"
					type="button"
					@click="selectionSelectAll"
				>
					<AppIcon name="checkSquare" /><span>{{
						allSelected ? 'Снять выбор' : 'Выбрать все'
					}}</span>
				</button>
			</div>
			<div v-if="sessions.length" class="cards">
				<SessionCard v-for="s in sessions" :key="s.id" :session="s" :root-id="rootId" />
			</div>
			<EmptyState
				v-else
				icon="message"
				title="В этом хранилище пока нет сессий"
				text="Положите .jsonl-файлы сессий Claude Code в каталог хранилища и нажмите кнопку обновления в списке сессий."
			/>
		</section>
		<section v-if="memory.length">
			<div class="section-head">
				<h2>Память проекта</h2>
				<span class="dim">{{ memory.length }}</span>
			</div>
			<div class="cards">
				<MemoryCard v-for="m in memory" :key="m.name" :file="m" :root-id="rootId" />
			</div>
		</section>
	</div>
</template>

<style scoped>
.home-head {
	margin-bottom: 6px;
}

.home-period {
	margin-top: 11px;
}

.stats-grid {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(148px, 1fr));
	gap: 11px;
	margin: 22px 0 6px;
}

.stat {
	background: var(--bg-elev);
	border: 1px solid var(--border);
	border-radius: 13px;
	padding: 13px 15px 12px;
	min-width: 0;
}

.stat-val {
	font-size: 21px;
	font-weight: 700;
	letter-spacing: -0.02em;
	line-height: 1.25;
	font-variant-numeric: tabular-nums;
	overflow-wrap: anywhere;
}

.stat-val.stat-text {
	font-size: 14.5px;
	font-weight: 650;
	letter-spacing: 0;
	line-height: 1.35;
	padding: 3px 0 2px;
}

.stat-label {
	margin-top: 3px;
	font-size: 10.5px;
	font-weight: 650;
	letter-spacing: 0.07em;
	text-transform: uppercase;
	color: var(--muted);
}

.section-head {
	display: flex;
	align-items: baseline;
	gap: 9px;
	margin: 30px 0 12px;
}

.section-head h2 {
	margin: 0;
	font-size: 17px;
	font-weight: 680;
	letter-spacing: -0.01em;
}

.section-head .dim {
	font-size: 12.5px;
	color: var(--muted);
}

.section-head .spacer {
	flex: 1;
}

.cards {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
	gap: 12px;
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

@media (max-width: 900px) {
	.cards {
		grid-template-columns: 1fr;
	}

	.stats-grid {
		grid-template-columns: repeat(auto-fit, minmax(132px, 1fr));
	}
}
</style>
