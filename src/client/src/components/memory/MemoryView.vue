<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import MarkdownBlock from '@/components/ui/MarkdownBlock.vue'
import type { MemoryFile } from '@/types'
import { enc, fmtBytes } from '@/utils/format'

defineProps<{
	file: MemoryFile
	rootId: string
	rootName: string
	rootPath: string
}>()
</script>

<template>
	<div class="page memory-page">
		<div class="session-top">
			<a class="crumb" :href="`#/root/${enc(rootId)}`">
				<AppIcon name="arrowLeft" /><span>{{ rootName }}</span>
			</a>
			<span class="crumb-sep">/</span><span>Память</span>
		</div>
		<header class="session-head">
			<h1>{{ file.name }}</h1>
			<div class="path">
				{{ rootPath }}/memory/{{ file.name }} · {{ fmtBytes(file.size) }}
			</div>
		</header>
		<MarkdownBlock
			:source="file.content"
			tag="article"
			class="memory-md"
			style="margin-top: 22px"
		/>
	</div>
</template>

<style scoped>
.page.memory-page {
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

@media (max-width: 900px) {
	.page.memory-page {
		padding-top: 14px;
	}

	.session-head h1 {
		font-size: 21px;
	}
}
</style>
