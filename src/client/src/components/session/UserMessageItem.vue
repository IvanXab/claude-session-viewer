<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { Badge } from '@/components/ui/badge'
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
const commandArgs = computed(() => firstMatch(text.value, /<command-args>([\s\S]*?)<\/command-args>/).trim())
const commandRest = computed(() =>
	text.value.replace(/<(command-name|command-message|command-args)>[\s\S]*?<\/\1>/g, '').trim(),
)
const stdoutBody = computed(() => stripLocalTags(text.value))
const userText = computed(() => renderPlainText(cleanUserText(props.item.text || '')))
const commandRestHtml = computed(() => renderPlainText(commandRest.value))
const stdoutHtml = computed(() => renderPlainText(stdoutBody.value))
</script>

<template>
	<div
		v-if="item.subtype === 'interrupt'"
		class="item interrupt-line my-4 text-center"
		:data-uuid="item.uuid ?? undefined"
	>
		<Badge variant="outline" class="interrupt">Запрос прерван пользователем</Badge>
	</div>

	<div v-else-if="item.subtype === 'command'" class="item sysline my-3" :data-uuid="item.uuid ?? undefined">
		<div class="sys-note rounded-lg border bg-card px-4 py-3 text-sm text-card-foreground">
			<div
				class="sys-note-title mb-1.5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground"
			>
				<AppIcon name="terminal" /><span>Команда</span>
				<code class="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">{{
					commandName
				}}</code>
				<span
					v-if="commandArgs"
					class="cmd-args font-mono font-normal text-muted-foreground [overflow-wrap:anywhere]"
					>{{ commandArgs }}</span
				>
			</div>
			<div
				v-if="commandRest"
				class="sys-note-body max-h-60 overflow-auto font-mono text-xs leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere] [&_a]:text-primary [&_a]:underline"
				v-html="commandRestHtml"
			></div>
			<MediaGrid :media="item.media" :root-id="rootId" :session-id="sessionId" />
		</div>
	</div>

	<div v-else-if="item.subtype === 'stdout'" class="item sysline my-3" :data-uuid="item.uuid ?? undefined">
		<div class="sys-note rounded-lg border bg-card px-4 py-3 text-sm text-card-foreground">
			<div class="sys-note-title mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
				<AppIcon name="terminal" /><span>Локальная команда</span>
			</div>
			<div
				class="sys-note-body max-h-60 overflow-auto font-mono text-xs leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere] [&_a]:text-primary [&_a]:underline"
				v-html="stdoutHtml"
			></div>
			<MediaGrid :media="item.media" :root-id="rootId" :session-id="sessionId" />
		</div>
	</div>

	<div
		v-else
		class="item user my-4 flex items-start gap-3 max-[900px]:gap-2"
		:data-uuid="item.uuid ?? undefined"
	>
		<div
			class="avatar avatar-user mt-0.5 flex size-8 flex-none items-center justify-center rounded-lg bg-primary text-xs font-semibold text-primary-foreground select-none max-[900px]:size-7 max-[900px]:text-[10px]"
			aria-hidden="true"
		>
			Вы
		</div>
		<div class="user-card min-w-0 flex-1 rounded-xl border bg-card px-4 py-3">
			<div class="msg-head mb-1.5 flex min-h-5 items-center gap-2 text-xs text-muted-foreground">
				<span class="who text-sm font-medium text-foreground">Вы</span><time>{{ time }}</time>
			</div>
			<div
				v-if="item.text"
				class="user-text text-sm leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere] [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4"
				v-html="userText"
			></div>
			<MediaGrid :media="item.media" :root-id="rootId" :session-id="sessionId" />
		</div>
	</div>
</template>
