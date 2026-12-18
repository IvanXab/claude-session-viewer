<script setup lang="ts">
import { computed, inject } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import ToolBody from '@/components/session/ToolBody.vue'
import type { ToolItem } from '@/types'
import { plural } from '@/utils/format'
import { toolIconName, toolSummary } from '@/utils/tool'
import { TOOL_CARDS_KEY } from '@/composables/useToolCards'

const props = defineProps<{
	item: ToolItem
	rootId: string
	sessionId: string
}>()

const cards = inject(TOOL_CARDS_KEY)

const open = computed(() => cards?.isOpen(props.item.id) ?? false)
const rendered = computed(() => cards?.isRendered(props.item.id) ?? false)
const summary = computed(() => toolSummary(props.item))
const icon = computed(() => toolIconName(props.item.name))
const mediaCount = computed(() =>
	props.item.result && Array.isArray(props.item.result.media)
		? props.item.result.media.length
		: 0,
)
const mediaTitle = computed(
	() =>
		`В результате ${mediaCount.value} ${plural(mediaCount.value, 'вложение', 'вложения', 'вложений')}`,
)
const status = computed<'pending' | 'error' | 'ok'>(() => {
	if (!props.item.result) return 'pending'
	return props.item.result.isError ? 'error' : 'ok'
})

function toggle(): void {
	cards?.toggleTool(props.item.id)
}
</script>

<template>
	<div
		class="item tool"
		:data-uuid="item.uuid ?? undefined"
		:data-tool-id="item.id"
		:data-result-uuid="item.result?.uuid ?? undefined"
	>
		<div class="tool-card" :class="{ open }">
			<button
				class="tool-head"
				type="button"
				:aria-expanded="open ? 'true' : 'false'"
				@click="toggle"
			>
				<span class="chev"><AppIcon name="chevronRight" /></span>
				<span class="tool-icon"><AppIcon :name="icon" /></span>
				<span class="tool-name">{{ item.name }}</span>
				<span class="tool-summary">{{ summary }}</span>
				<span v-if="mediaCount" class="tool-media" :title="mediaTitle">
					<AppIcon name="image" /><span>{{ mediaCount }}</span>
				</span>
				<span
					v-if="status === 'pending'"
					class="tool-status pending"
					title="Нет результата"
					>…</span
				>
				<span v-else-if="status === 'error'" class="tool-status err" title="Ошибка">
					<AppIcon name="alert" />
				</span>
				<span v-else class="tool-status ok" title="Успешно"
					><AppIcon name="check"
				/></span>
			</button>
			<div class="tool-body">
				<ToolBody
					v-if="rendered"
					:item="item"
					:root-id="rootId"
					:session-id="sessionId"
				/>
			</div>
		</div>
	</div>
</template>

<style scoped>
.item.tool {
	margin: 7px 0 7px 42px;
}

.tool-card {
	background: var(--bg-elev);
	border: 1px solid var(--border);
	border-radius: 11px;
	overflow: hidden;
	transition: border-color 0.15s;
}

.tool-card.open {
	border-color: var(--border-strong, var(--border));
}

.tool-head {
	display: flex;
	align-items: center;
	gap: 8px;
	width: 100%;
	padding: 7px 11px 7px 8px;
	border: 0;
	background: transparent;
	color: var(--text);
	font-size: 13px;
	text-align: left;
	cursor: pointer;
	min-width: 0;
	border-radius: 11px;
}

.tool-head:hover {
	background: var(--hover);
}

.tool-head:focus-visible {
	outline: 2px solid var(--accent);
	outline-offset: -2px;
}

.tool-head .chev {
	display: inline-flex;
	color: var(--muted);
	transition: transform 0.15s;
}

.tool-card.open .tool-head .chev {
	transform: rotate(90deg);
}

.tool-icon {
	display: inline-flex;
	color: var(--text-dim);
}

.tool-name {
	flex: none;
	font-family: var(--mono);
	font-size: 11.5px;
	font-weight: 650;
	padding: 2px 7px;
	border-radius: 6px;
	background: var(--chip-bg);
	color: var(--text);
	line-height: 1.4;
}

.tool-summary {
	flex: 1;
	min-width: 0;
	color: var(--text-dim);
	font-size: 12.5px;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.tool-status {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	flex: none;
	width: 18px;
	height: 18px;
}

.tool-status.ok {
	color: var(--ok);
	opacity: 0.75;
}

.tool-status.err {
	color: var(--err);
}

.tool-status.pending {
	color: var(--muted);
	font-weight: 700;
}

.tool-media {
	flex: none;
	display: inline-flex;
	align-items: center;
	gap: 3px;
	padding: 1px 6px;
	border-radius: 6px;
	background: var(--accent-soft);
	color: var(--accent-text);
	font-size: 11px;
	font-weight: 600;
	line-height: 1.5;
}

.tool-body {
	display: none;
	padding: 12px 14px 14px;
	border-top: 1px solid var(--border-soft);
	background: var(--tool-body-bg);
}

.tool-card.open .tool-body {
	display: block;
}

.tool-body::-webkit-scrollbar {
	width: 10px;
	height: 10px;
}

.tool-body > :deep(.tblock:first-child),
.tool-body > :deep(.path-row:first-child) {
	margin-top: 0;
}

@media (max-width: 900px) {
	.item.tool {
		margin-left: 0;
	}
}
</style>
