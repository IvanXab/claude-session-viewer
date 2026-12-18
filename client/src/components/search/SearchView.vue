<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from '../ui/AppIcon.vue';
import EmptyState from '../ui/EmptyState.vue';
import type { SearchHit, SearchResponse } from '../../types';
import { enc, fmtDayShort, plural } from '../../utils/format';
import { useArchives } from '../../composables/useArchives';
import { useSearchResults, type SearchGroup } from '../../composables/useSearchResults';

const props = defineProps<{
  q: string;
  scope: string;
  rootId: string;
  loading: boolean;
  tooShort: boolean;
  data: SearchResponse | null;
}>();

const { roots } = useArchives();

const normalizedScope = computed(() => props.scope || 'all');
const dataRef = computed(() => props.data);
const { groups, metaLine } = useSearchResults(dataRef);

const rootLabel = computed(
  () => roots.value.find((r) => r.id === props.rootId)?.name || props.rootId,
);
const backHref = computed(() => `#/root/${enc(props.rootId)}`);

function searchHref(scope: string): string {
  return `#/search?q=${enc(props.q)}&scope=${enc(scope)}`;
}

function sessionHref(g: SearchGroup): string {
  return `#/root/${enc(g.root)}/session/${enc(g.sessionId)}`;
}

function hitHref(g: SearchGroup, hit: SearchHit): string {
  const params: string[] = [];
  if (hit.uuid) params.push(`at=${enc(hit.uuid)}`);
  if (hit.toolUseId) params.push(`tool=${enc(hit.toolUseId)}`);
  return `${sessionHref(g)}${params.length ? '?' + params.join('&') : ''}`;
}

function rootName(id: string): string {
  return roots.value.find((r) => r.id === id)?.name || id;
}

function hitKindLabel(hit: SearchHit): string {
  switch (hit.kind) {
    case 'user':
      return 'Вы';
    case 'assistant':
      return 'Claude';
    case 'thinking':
      return 'Размышления';
    case 'tool':
      return hit.toolName || 'Инструмент';
    case 'result':
      return hit.toolName ? `Результат · ${hit.toolName}` : 'Результат';
    case 'system':
      return 'Система';
    default:
      return hit.kind || '—';
  }
}
</script>

<template>
  <div class="page search-page">
    <div class="eyebrow">Поиск по тексту</div>
    <h1>{{ q ? `«${q}»` : 'Поиск' }}</h1>
    <div class="search-toolbar">
      <a
        class="btn"
        :class="{ active: normalizedScope === rootId }"
        :href="searchHref(rootId)"
      >
        <AppIcon name="folder" /><span>{{ rootLabel }}</span>
      </a>
      <a
        class="btn"
        :class="{ active: normalizedScope === 'all' }"
        :href="searchHref('all')"
      >
        <AppIcon name="layers" /><span>Все хранилища</span>
      </a>
      <span class="spacer"></span>
      <a class="btn" :href="backHref"><AppIcon name="arrowLeft" /><span>К хранилищу</span></a>
    </div>
    <div id="search-body">
      <div v-if="loading" class="loading">
        <span class="spinner"></span><span>Ищем по тексту…</span>
      </div>
      <EmptyState
        v-else-if="tooShort"
        icon="search"
        title="Слишком короткий запрос"
        text="Введите минимум 2 символа — поиск идёт по сообщениям, размышлениям, вызовам инструментов и их выводам."
      />
      <EmptyState
        v-else-if="!data || !data.hits.length"
        icon="search"
        title="Ничего не найдено"
        text="Попробуйте изменить запрос или искать по всем хранилищам."
      />
      <template v-else>
        <div class="search-meta">{{ metaLine }}</div>
        <div
          v-for="g in groups"
          :key="`${g.root}/${g.sessionId}`"
          class="search-group"
        >
          <a class="sg-head" :href="sessionHref(g)">
            <div class="sg-title-wrap">
              <div class="sg-title">{{ g.sessionTitle }}</div>
              <div class="sg-sub">
                <span>{{ rootName(g.root) }}</span><span>·</span>
                <span>{{ fmtDayShort(g.sessionEndedAt) }}</span>
              </div>
            </div>
            <span class="sg-count">
              {{ g.count }} {{ plural(g.count, 'совпадение', 'совпадения', 'совпадений') }}
            </span>
          </a>
          <a
            v-for="(hit, hi) in g.hits"
            :key="hi"
            class="hit"
            :href="hitHref(g, hit)"
          >
            <span class="hit-kind" :class="`k-${hit.kind}`">{{ hitKindLabel(hit) }}</span>
            <span class="hit-text">{{ hit.before }}<mark>{{ hit.match }}</mark>{{ hit.after }}</span>
          </a>
        </div>
      </template>
    </div>
  </div>
</template>
