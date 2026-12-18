<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from '../ui/AppIcon.vue';
import type { SessionMeta } from '../../types';
import { enc, fmtCost, fmtDayShort, plural } from '../../utils/format';
import { useSelection } from '../../composables/useSelection';

const props = defineProps<{
  session: SessionMeta;
  rootId: string;
}>();

const { isSessionSelected, toggleSessionSelection } = useSelection();

const href = computed(
  () => `#/root/${enc(props.rootId)}/session/${enc(props.session.id)}`,
);
const prompt = computed(() => {
  const s = props.session;
  if (s.firstPrompt && s.firstPrompt !== s.title) return s.firstPrompt;
  if (s.lastPrompt && s.lastPrompt !== s.title) return s.lastPrompt;
  return '';
});
const date = computed(() =>
  fmtDayShort(props.session.endedAt || props.session.startedAt || props.session.mtimeMs),
);
const selected = computed(() => isSessionSelected(props.session.id));

function onChange(event: Event): void {
  const checked = event.target instanceof HTMLInputElement ? event.target.checked : false;
  toggleSessionSelection(props.session.id, checked);
}
</script>

<template>
  <div class="session-card-wrap" :class="{ selected }">
    <a class="card session-card" :href="href">
      <div class="card-title">{{ session.title }}</div>
      <div v-if="prompt" class="card-prompt">{{ prompt }}</div>
      <div class="card-meta">
        <span class="cmeta"><AppIcon name="clock" /><span>{{ date }}</span></span>
        <span class="cmeta">
          <AppIcon name="message" />
          <span>{{ session.userTurns }} {{ plural(session.userTurns, 'запрос', 'запроса', 'запросов') }}</span>
        </span>
        <span class="cmeta"><AppIcon name="wrench" /><span>{{ session.toolCalls }}</span></span>
        <span
          v-if="typeof session.costUSD === 'number' && session.costUSD > 0"
          class="cmeta"
        >{{ fmtCost(session.costUSD) }}</span>
        <span v-if="session.gitBranch" class="cmeta cmeta-branch" :title="session.gitBranch">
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
      >
    </label>
  </div>
</template>
