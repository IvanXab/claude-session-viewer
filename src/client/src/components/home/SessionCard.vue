<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { SessionMeta } from '@/types'
import { enc, fmtCost, fmtDayShort, plural } from '@/utils/format'
import { useSelection } from '@/composables/useSelection'

const props = defineProps<{
	session: SessionMeta
	rootId: string
}>()

const { isSessionSelected, toggleSessionSelection } = useSelection()

const href = computed(
	() => `#/root/${enc(props.rootId)}/session/${enc(props.session.id)}`,
)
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

function onChange(event: Event): void {
	const checked = event.target instanceof HTMLInputElement ? event.target.checked : false
	toggleSessionSelection(props.session.id, checked)
}
</script>

<template>
	<div class="session-card-wrap" :class="{ selected }">
		<a class="card session-card" :href="href">
			<div class="card-title">{{ session.title }}</div>
			<div v-if="prompt" class="card-prompt">{{ prompt }}</div>
			<div class="card-meta">
				<span class="cmeta"
					><AppIcon name="clock" /><span>{{ date }}</span></span
				>
				<span class="cmeta">
					<AppIcon name="message" />
					<span
						>{{ session.userTurns }}
						{{ plural(session.userTurns, 'запрос', 'запроса', 'запросов') }}</span
					>
				</span>
				<span class="cmeta"
					><AppIcon name="wrench" /><span>{{ session.toolCalls }}</span></span
				>
				<span
					v-if="typeof session.costUSD === 'number' && session.costUSD > 0"
					class="cmeta"
					>{{ fmtCost(session.costUSD) }}</span
				>
				<span
					v-if="session.gitBranch"
					class="cmeta cmeta-branch"
					:title="session.gitBranch"
				>
					<AppIcon name="gitBranch" /><span>{{ session.gitBranch }}</span>
				</span>
			</div>
		</a>
		<label class="card-select" title="Выбрать сессию для экспорта">
			<input
				type="checkbox"
				:data-select-session="session.id"
				:checked="selected"
				:aria-label="`Выбрать сессию ${session.title}`"
				@change="onChange"
			/>
		</label>
	</div>
</template>

<style scoped>
.session-card-wrap {
	position: relative;
	display: flex;
	min-width: 0;
}

.session-card-wrap .card {
	flex: 1;
}

.session-card-wrap.selected .card {
	border-color: var(--accent-border);
	box-shadow: 0 0 0 2px var(--accent-soft);
}

.session-card-wrap .card-title {
	padding-right: 22px;
}

.card {
	display: flex;
	flex-direction: column;
	gap: 7px;
	padding: 15px 16px 13px;
	background: var(--bg-elev);
	border: 1px solid var(--border);
	border-radius: 14px;
	color: inherit;
	text-decoration: none;
	transition:
		border-color 0.15s,
		transform 0.15s,
		box-shadow 0.15s;
	min-width: 0;
}

.card:hover {
	border-color: var(--accent-border);
	transform: translateY(-1px);
	box-shadow: 0 6px 22px rgba(0, 0, 0, 0.12);
}

.card:focus-visible {
	outline: 2px solid var(--accent);
	outline-offset: 2px;
}

.card-title {
	font-size: 14.5px;
	font-weight: 650;
	line-height: 1.36;
	letter-spacing: -0.005em;
	display: -webkit-box;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
	overflow: hidden;
	overflow-wrap: anywhere;
}

.card-prompt {
	font-size: 12.5px;
	line-height: 1.5;
	color: var(--text-dim);
	display: -webkit-box;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
	overflow: hidden;
	overflow-wrap: anywhere;
}

.card-meta {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 5px 11px;
	margin-top: 3px;
	font-size: 11.5px;
	color: var(--muted);
}

.cmeta {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	min-width: 0;
	max-width: 100%;
}

.cmeta svg {
	opacity: 0.85;
}

.cmeta-branch {
	max-width: 170px;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.card-select {
	position: absolute;
	top: 12px;
	right: 11px;
	z-index: 2;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	padding: 3px;
	border-radius: 6px;
	cursor: pointer;
}

.card-select:hover {
	background: var(--hover);
}

.card-select input {
	width: 15px;
	height: 15px;
	margin: 0;
	accent-color: var(--accent);
	cursor: pointer;
}
</style>
