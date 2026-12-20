<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import type { SessionMeta } from '@/types'
import { enc, fmtCost, fmtDayShort, plural } from '@/utils/format'
import { useSelection } from '@/composables/useSelection'

const props = defineProps<{
	session: SessionMeta
	rootId: string
}>()

const { isSessionSelected, toggleSessionSelection } = useSelection()

const href = computed(() => `#/root/${enc(props.rootId)}/session/${enc(props.session.id)}`)
const prompt = computed(() => {
	const s = props.session
	if (s.firstPrompt && s.firstPrompt !== s.title) return s.firstPrompt
	if (s.lastPrompt && s.lastPrompt !== s.title) return s.lastPrompt
	return ''
})
const date = computed(() =>
	fmtDayShort(props.session.endedAt || props.session.startedAt || props.session.mtimeMs),
)
const selected = computed(() => isSessionSelected(props.session.id))
</script>

<template>
	<div class="session-card-wrap relative" :class="{ selected }">
		<Card
			class="session-card gap-0 py-0 transition-shadow hover:shadow-md"
			:class="selected ? 'ring-2 ring-ring' : ''"
		>
			<a
				class="block rounded-xl px-6 py-5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
				:href="href"
			>
				<div class="card-title line-clamp-2 pr-8 text-base leading-snug font-medium [overflow-wrap:anywhere]">
					{{ session.title }}
				</div>
				<div
					v-if="prompt"
					class="card-prompt mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]"
				>
					{{ prompt }}
				</div>
				<div
					class="card-meta mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground"
				>
					<span class="cmeta inline-flex max-w-full items-center gap-1.5">
						<AppIcon name="clock" /><span>{{ date }}</span>
					</span>
					<span class="cmeta inline-flex max-w-full items-center gap-1.5">
						<AppIcon name="message" />
						<span
							>{{ session.userTurns }} {{ plural(session.userTurns, 'запрос', 'запроса', 'запросов') }}</span
						>
					</span>
					<span class="cmeta inline-flex max-w-full items-center gap-1.5">
						<AppIcon name="wrench" /><span>{{ session.toolCalls }}</span>
					</span>
					<span v-if="typeof session.costUSD === 'number' && session.costUSD > 0" class="cmeta">{{
						fmtCost(session.costUSD)
					}}</span>
					<span
						v-if="session.gitBranch"
						class="cmeta cmeta-branch inline-flex max-w-[170px] min-w-0 items-center gap-1.5 truncate"
						:title="session.gitBranch"
					>
						<AppIcon name="gitBranch" /><span class="truncate">{{ session.gitBranch }}</span>
					</span>
				</div>
			</a>
		</Card>
		<div class="card-select absolute top-4 right-4 z-10" title="Выбрать сессию для экспорта">
			<Checkbox
				:model-value="selected"
				:data-select-session="session.id"
				:aria-label="`Выбрать сессию ${session.title}`"
				@update:model-value="toggleSessionSelection(session.id, $event === true)"
			/>
		</div>
	</div>
</template>
