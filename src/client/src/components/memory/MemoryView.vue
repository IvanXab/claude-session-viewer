<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import MarkdownBlock from '@/components/ui/MarkdownBlock.vue'
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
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
	<div
		class="memory-page mx-auto w-full max-w-5xl px-9 pt-8 pb-24 max-[900px]:px-4 max-[900px]:pt-5 max-[900px]:pb-20"
	>
		<Breadcrumb>
			<BreadcrumbList>
				<BreadcrumbItem>
					<BreadcrumbLink :href="`#/root/${enc(rootId)}`" class="inline-flex items-center gap-1.5">
						<AppIcon name="arrowLeft" /><span>{{ rootName }}</span>
					</BreadcrumbLink>
				</BreadcrumbItem>
				<BreadcrumbSeparator />
				<BreadcrumbItem>
					<BreadcrumbPage>Память</BreadcrumbPage>
				</BreadcrumbItem>
			</BreadcrumbList>
		</Breadcrumb>
		<header class="mt-4">
			<h1 class="text-2xl font-semibold tracking-tight">{{ file.name }}</h1>
			<div class="mt-1 font-mono text-xs text-muted-foreground [overflow-wrap:anywhere]">
				{{ rootPath }}/memory/{{ file.name }} · {{ fmtBytes(file.size) }}
			</div>
		</header>
		<MarkdownBlock :source="file.content" tag="article" class="memory-md mt-6" />
	</div>
</template>
