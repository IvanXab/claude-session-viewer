<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { Badge } from '@/components/ui/badge'
import CodeBlock from '@/components/ui/CodeBlock.vue'
import DiffBlock from '@/components/ui/DiffBlock.vue'
import MarkdownBlock from '@/components/ui/MarkdownBlock.vue'
import ResultSection from '@/components/session/ResultSection.vue'
import type { ToolItem } from '@/types'
import { fmtBytes, isHttpUrl, plural } from '@/utils/format'
import { asQuestions } from '@/utils/tool'

const props = defineProps<{
	item: ToolItem
	rootId: string
	sessionId: string
}>()

const name = computed(() => props.item.name)
const inp = computed(() => props.item.input)

const questions = computed(() => asQuestions(inp.value.questions))
const planText = computed(() =>
	typeof inp.value.plan === 'string' && inp.value.plan.trim() ? inp.value.plan : '',
)
const planRest = computed(() => {
	const rest = { ...inp.value }
	delete rest.plan
	return rest
})
const planRestJson = computed(() => JSON.stringify(planRest.value, null, 2))
const hasPlanRest = computed(() => Object.keys(planRest.value).length > 0)

const inputJson = computed(() => JSON.stringify(inp.value, null, 2))
const hasInput = computed(() => Object.keys(inp.value).length > 0)
const writeContent = computed(() => String(inp.value.content ?? ''))
const writeLines = computed(() => (writeContent.value ? writeContent.value.split('\n').length : 0))
const timeoutSeconds = computed(() => (inp.value.timeout ? Math.round(Number(inp.value.timeout) / 1000) : 0))
const webFetchUrl = computed(() => String(inp.value.url ?? ''))
const webFetchIsLink = computed(() => isHttpUrl(webFetchUrl.value))
</script>

<template>
	<template v-if="name === 'Bash'">
		<div v-if="inp.description" class="mb-2.5 text-sm text-muted-foreground [overflow-wrap:anywhere]">
			{{ inp.description }}
		</div>
		<CodeBlock label="Команда" :text="String(inp.command ?? '')">
			<template #badges>
				<Badge v-if="inp.run_in_background" variant="secondary">в фоне</Badge>
				<Badge v-if="inp.timeout" variant="secondary">таймаут {{ timeoutSeconds }} с</Badge>
			</template>
		</CodeBlock>
		<ResultSection :item="item" label="Вывод" :root-id="rootId" :session-id="sessionId" />
	</template>

	<template v-else-if="name === 'Edit'">
		<div class="path-row mb-2.5 flex min-w-0 flex-wrap items-center gap-2 text-sm text-muted-foreground">
			<AppIcon name="filePen" /><span
				class="file-path font-mono text-sm text-foreground [overflow-wrap:anywhere]"
				>{{ inp.file_path || '' }}</span
			>
			<Badge v-if="inp.replace_all" variant="secondary">все вхождения</Badge>
		</div>
		<DiffBlock label="Было" :text="inp.old_string ?? ''" sign="−" cls="del" />
		<DiffBlock label="Стало" :text="inp.new_string ?? ''" sign="+" cls="add" />
		<ResultSection :item="item" label="Результат" :root-id="rootId" :session-id="sessionId" />
	</template>

	<template v-else-if="name === 'Write'">
		<div class="path-row mb-2.5 flex min-w-0 flex-wrap items-center gap-2 text-sm text-muted-foreground">
			<AppIcon name="filePlus" /><span
				class="file-path font-mono text-sm text-foreground [overflow-wrap:anywhere]"
				>{{ inp.file_path || '' }}</span
			>
			<Badge variant="secondary">
				{{ writeLines }} {{ plural(writeLines, 'строка', 'строки', 'строк') }} ·
				{{ fmtBytes(writeContent.length) }}
			</Badge>
		</div>
		<CodeBlock label="Содержимое файла" :text="writeContent" />
		<ResultSection :item="item" label="Результат" :root-id="rootId" :session-id="sessionId" />
	</template>

	<template v-else-if="name === 'Read'">
		<div class="path-row mb-2.5 flex min-w-0 flex-wrap items-center gap-2 text-sm text-muted-foreground">
			<AppIcon name="eye" /><span
				class="file-path font-mono text-sm text-foreground [overflow-wrap:anywhere]"
				>{{ inp.file_path || '' }}</span
			>
			<Badge v-if="inp.offset" variant="secondary">с строки {{ inp.offset }}</Badge>
			<Badge v-if="inp.limit" variant="secondary">лимит {{ inp.limit }}</Badge>
		</div>
		<ResultSection :item="item" label="Содержимое" :root-id="rootId" :session-id="sessionId" />
	</template>

	<template v-else-if="name === 'AskUserQuestion'">
		<div v-if="questions.length" class="flex flex-col gap-3">
			<div v-for="(q, qi) in questions" :key="qi" class="question rounded-lg border bg-card p-4">
				<div class="q-head mb-1.5 flex flex-wrap gap-2">
					<Badge v-if="q.header" variant="secondary">{{ q.header }}</Badge>
					<Badge v-if="q.multiSelect" variant="secondary">несколько вариантов</Badge>
				</div>
				<div class="q-text mb-1.5 text-sm font-medium [overflow-wrap:anywhere]">{{ q.question || '' }}</div>
				<ul v-if="q.options && q.options.length" class="q-options m-0 flex list-none flex-col gap-1.5 p-0">
					<li v-for="(o, oi) in q.options" :key="oi" class="rounded-md bg-muted px-3 py-1.5 text-sm">
						<span class="q-opt-label font-medium">{{ o.label || '' }}</span>
						<span v-if="o.description" class="q-opt-desc block text-xs text-muted-foreground">{{
							o.description
						}}</span>
					</li>
				</ul>
			</div>
		</div>
		<ResultSection :item="item" label="Ответ" :root-id="rootId" :session-id="sessionId" />
	</template>

	<template v-else-if="name === 'ExitPlanMode'">
		<template v-if="planText">
			<MarkdownBlock :source="planText" class="plan-md rounded-lg border bg-card p-4" />
			<CodeBlock v-if="hasPlanRest" label="Параметры" :text="planRestJson" />
		</template>
		<CodeBlock v-else label="Входные данные" :text="inputJson" />
		<ResultSection :item="item" label="Результат" :root-id="rootId" :session-id="sessionId" />
	</template>

	<template v-else>
		<template v-if="name === 'WebFetch' && inp.url">
			<div class="path-row mb-2.5 flex min-w-0 flex-wrap items-center gap-2 text-sm text-muted-foreground">
				<AppIcon name="globe" />
				<a
					v-if="webFetchIsLink"
					class="ext-link font-mono text-sm text-primary underline underline-offset-4 [overflow-wrap:anywhere]"
					:href="webFetchUrl"
					target="_blank"
					rel="noopener noreferrer"
					>{{ webFetchUrl }}</a
				>
				<span v-else class="ext-link font-mono text-sm [overflow-wrap:anywhere]">{{ webFetchUrl }}</span>
			</div>
			<div v-if="inp.prompt" class="mb-2.5 text-sm text-muted-foreground [overflow-wrap:anywhere]">
				{{ inp.prompt }}
			</div>
		</template>
		<template v-else-if="name === 'WebSearch' && inp.query">
			<div class="path-row mb-2.5 flex min-w-0 flex-wrap items-center gap-2 text-sm text-muted-foreground">
				<AppIcon name="search" /><span>{{ inp.query }}</span>
			</div>
		</template>
		<template v-else-if="name === 'ToolSearch' && inp.query">
			<div class="path-row mb-2.5 flex min-w-0 flex-wrap items-center gap-2 text-sm text-muted-foreground">
				<AppIcon name="wrench" /><span>{{ inp.query }}</span>
			</div>
		</template>
		<CodeBlock v-else-if="hasInput" label="Входные данные" :text="inputJson" />
		<ResultSection :item="item" label="Результат" :root-id="rootId" :session-id="sessionId" />
	</template>
</template>
