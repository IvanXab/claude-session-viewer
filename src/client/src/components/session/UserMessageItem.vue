<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import MediaGrid from '@/components/ui/MediaGrid.vue'
import type { UserItem } from '@/types'
import { renderPlainText } from '@/markdown'
import { cleanUserText, firstMatch, fmtTime, stripLocalTags } from '@/utils/format'

const props = defineProps<{
	item: UserItem
	rootId: string
	sessionId: string
}>()

const text = computed(() => props.item.text || '')
const time = computed(() => fmtTime(props.item.ts))
const commandName = computed(() => {
	const rawName =
		firstMatch(text.value, /<command-name>([\s\S]*?)<\/command-name>/) ||
		firstMatch(text.value, /<command-message>([\s\S]*?)<\/command-message>/) ||
		'/команда'
	const trimmed = rawName.trim()
	return trimmed.startsWith('/') ? trimmed : `/${trimmed}`
})
const commandArgs = computed(() =>
	firstMatch(text.value, /<command-args>([\s\S]*?)<\/command-args>/).trim(),
)
const commandRest = computed(() =>
	text.value
		.replace(/<(command-name|command-message|command-args)>[\s\S]*?<\/\1>/g, '')
		.trim(),
)
const stdoutBody = computed(() => stripLocalTags(text.value))
const userText = computed(() => renderPlainText(cleanUserText(props.item.text || '')))
const commandRestHtml = computed(() => renderPlainText(commandRest.value))
const stdoutHtml = computed(() => renderPlainText(stdoutBody.value))
</script>

<template>
	<div
		v-if="item.subtype === 'interrupt'"
		class="item interrupt-line"
		:data-uuid="item.uuid ?? undefined"
	>
		<span class="interrupt">Запрос прерван пользователем</span>
	</div>

	<div
		v-else-if="item.subtype === 'command'"
		class="item sysline"
		:data-uuid="item.uuid ?? undefined"
	>
		<div class="sys-note">
			<div class="sys-note-title">
				<AppIcon name="terminal" /><span>Команда</span><code>{{ commandName }}</code>
				<span v-if="commandArgs" class="cmd-args">{{ commandArgs }}</span>
			</div>
			<div v-if="commandRest" class="sys-note-body" v-html="commandRestHtml"></div>
			<MediaGrid :media="item.media" :root-id="rootId" :session-id="sessionId" />
		</div>
	</div>

	<div
		v-else-if="item.subtype === 'stdout'"
		class="item sysline"
		:data-uuid="item.uuid ?? undefined"
	>
		<div class="sys-note">
			<div class="sys-note-title">
				<AppIcon name="terminal" /><span>Локальная команда</span>
			</div>
			<div class="sys-note-body" v-html="stdoutHtml"></div>
			<MediaGrid :media="item.media" :root-id="rootId" :session-id="sessionId" />
		</div>
	</div>

	<div v-else class="item user" :data-uuid="item.uuid ?? undefined">
		<div class="avatar avatar-user" aria-hidden="true">Вы</div>
		<div class="user-card">
			<div class="msg-head">
				<span class="who">Вы</span><time>{{ time }}</time>
			</div>
			<div v-if="item.text" class="user-text" v-html="userText"></div>
			<MediaGrid :media="item.media" :root-id="rootId" :session-id="sessionId" />
		</div>
	</div>
</template>

<style scoped>
.item.user {
	display: flex;
	gap: 12px;
	margin: 18px 0 10px;
	align-items: flex-start;
}

.avatar {
	width: 30px;
	height: 30px;
	border-radius: 9px;
	flex: none;
	display: grid;
	place-items: center;
	font-size: 10.5px;
	font-weight: 750;
	user-select: none;
}

.avatar-user {
	background: var(--accent);
	color: #fff;
	margin-top: 2px;
}

.msg-head {
	display: flex;
	align-items: center;
	gap: 8px;
	font-size: 11.5px;
	color: var(--muted);
	min-height: 18px;
}

.msg-head .who {
	font-size: 12.5px;
	font-weight: 680;
	color: var(--text);
}

.user-card {
	flex: 1;
	min-width: 0;
	background: var(--user-bg);
	border: 1px solid var(--user-border);
	border-radius: 4px 16px 16px 16px;
	padding: 10px 15px 12px;
}

.user-card .msg-head {
	margin-bottom: 4px;
}

.user-text {
	white-space: pre-wrap;
	overflow-wrap: anywhere;
	font-size: 14.5px;
	line-height: 1.58;
	color: var(--text);
}

.user-text a {
	color: var(--accent-text);
}

.item.interrupt-line {
	text-align: center;
	margin: 14px 0;
}

.interrupt {
	display: inline-block;
	font-size: 12px;
	color: var(--muted);
	border: 1px dashed var(--border);
	padding: 3px 12px;
	border-radius: 999px;
}

.item.sysline {
	margin: 12px 0;
}

.sys-note {
	border: 1px solid var(--border);
	border-radius: 11px;
	background: var(--bg-elev);
	padding: 9px 12px;
	font-size: 12.5px;
	color: var(--text-dim);
	max-width: 100%;
}

.sys-note-title {
	display: flex;
	align-items: center;
	gap: 6px;
	font-weight: 650;
	color: var(--text-dim);
	font-size: 12px;
	margin-bottom: 3px;
}

.sys-note-title code {
	font-family: var(--mono);
	background: var(--chip-bg);
	padding: 1px 6px;
	border-radius: 5px;
	color: var(--text);
	font-size: 11.5px;
}

.sys-note-title .cmd-args {
	font-family: var(--mono);
	font-weight: 500;
	color: var(--text-dim);
	overflow-wrap: anywhere;
}

.sys-note-body {
	font-family: var(--mono);
	font-size: 12px;
	line-height: 1.5;
	white-space: pre-wrap;
	overflow-wrap: anywhere;
	max-height: 240px;
	overflow: auto;
}

@media (max-width: 900px) {
	.item.user {
		gap: 8px;
	}

	.avatar {
		width: 25px;
		height: 25px;
		border-radius: 8px;
		font-size: 9px;
	}

	.user-card {
		padding: 9px 12px 11px;
	}
}
</style>
