<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
	const costs = list.map((s) => s.costUSD).filter((v): v is number => typeof v === 'number')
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
	<div
		class="home-page mx-auto w-full max-w-[1080px] px-9 pt-8 pb-24 max-[900px]:px-4 max-[900px]:pt-5 max-[900px]:pb-20"
	>
		<header class="home-head">
			<h1 class="text-2xl font-semibold tracking-tight">{{ data.root.name }}</h1>
			<div class="mt-1 font-mono text-xs text-muted-foreground [overflow-wrap:anywhere]">
				{{ data.root.path }}
			</div>
			<div v-if="period" class="home-period mt-3">
				<Badge variant="secondary" class="gap-1.5 font-normal">
					<AppIcon name="clock" /><span>{{ period }}</span>
				</Badge>
			</div>
			<div v-if="sessions.length" class="meta-chips mt-4 flex flex-wrap gap-2">
				<Button
					variant="outline"
					type="button"
					title="Добавить сессии этого хранилища в существующий проект OpenCode"
					@click="openExportDialog('all')"
				>
					<AppIcon name="upload" /><span>Экспортировать все в OpenCode</span>
				</Button>
			</div>
		</header>
		<div
			class="stats-grid mt-6 grid grid-cols-[repeat(auto-fit,minmax(148px,1fr))] gap-4 max-[900px]:grid-cols-[repeat(auto-fit,minmax(132px,1fr))]"
		>
			<Card v-for="stat in stats" :key="stat.label" class="stat">
				<CardHeader>
					<CardTitle class="text-2xl font-semibold tabular-nums [overflow-wrap:anywhere]">{{
						stat.value
					}}</CardTitle>
					<CardDescription class="text-xs font-medium tracking-wide uppercase">{{
						stat.label
					}}</CardDescription>
				</CardHeader>
			</Card>
		</div>
		<section class="mt-8">
			<div class="section-head mb-4 flex items-center gap-2">
				<h2 class="text-lg font-semibold tracking-tight">Сессии</h2>
				<span class="text-sm text-muted-foreground">{{ sessions.length }}</span>
				<span class="flex-1"></span>
				<Button v-if="sessions.length" variant="outline" size="sm" type="button" @click="selectionSelectAll">
					<AppIcon name="checkSquare" /><span>{{ allSelected ? 'Снять выбор' : 'Выбрать все' }}</span>
				</Button>
			</div>
			<div
				v-if="sessions.length"
				class="cards grid grid-cols-[repeat(auto-fill,minmax(310px,1fr))] gap-4 max-[900px]:grid-cols-1"
			>
				<SessionCard v-for="s in sessions" :key="s.id" :session="s" :root-id="rootId" />
			</div>
			<EmptyState v-else icon="message" title="В этом хранилище пока нет сессий" />
		</section>
		<section v-if="memory.length" class="mt-8">
			<div class="section-head mb-4 flex items-center gap-2">
				<h2 class="text-lg font-semibold tracking-tight">Память проекта</h2>
				<span class="text-sm text-muted-foreground">{{ memory.length }}</span>
			</div>
			<div class="cards grid grid-cols-[repeat(auto-fill,minmax(310px,1fr))] gap-4 max-[900px]:grid-cols-1">
				<MemoryCard v-for="m in memory" :key="m.name" :file="m" :root-id="rootId" />
			</div>
		</section>
	</div>
</template>
