<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from '../ui/AppIcon.vue';
import CodeBlock from '../ui/CodeBlock.vue';
import DiffBlock from '../ui/DiffBlock.vue';
import MarkdownBlock from '../ui/MarkdownBlock.vue';
import ResultSection from './ResultSection.vue';
import type { ToolItem } from '../../types';
import { fmtBytes, isHttpUrl, plural } from '../../utils/format';
import { asQuestions } from '../../utils/tool';

const props = defineProps<{
  item: ToolItem;
  rootId: string;
  sessionId: string;
}>();

const name = computed(() => props.item.name);
const inp = computed(() => props.item.input);

const questions = computed(() => asQuestions(inp.value.questions));
const planText = computed(() =>
  typeof inp.value.plan === 'string' && inp.value.plan.trim() ? inp.value.plan : '',
);
const planRest = computed(() => {
  const rest = { ...inp.value };
  delete rest.plan;
  return rest;
});
const planRestJson = computed(() => JSON.stringify(planRest.value, null, 2));
const hasPlanRest = computed(() => Object.keys(planRest.value).length > 0);
const inputJson = computed(() => JSON.stringify(inp.value, null, 2));
const hasInput = computed(() => Object.keys(inp.value).length > 0);
const writeContent = computed(() => String(inp.value.content ?? ''));
const writeLines = computed(() => (writeContent.value ? writeContent.value.split('\n').length : 0));
const timeoutSeconds = computed(() =>
  inp.value.timeout ? Math.round(Number(inp.value.timeout) / 1000) : 0,
);
const webFetchUrl = computed(() => String(inp.value.url ?? ''));
const webFetchIsLink = computed(() => isHttpUrl(webFetchUrl.value));
</script>

<template>
  <template v-if="name === 'Bash'">
    <div v-if="inp.description" class="tool-desc">{{ inp.description }}</div>
    <CodeBlock label="Команда" :text="String(inp.command ?? '')">
      <template #badges>
        <span v-if="inp.run_in_background" class="badge">в фоне</span>
        <span v-if="inp.timeout" class="badge">таймаут {{ timeoutSeconds }} с</span>
      </template>
    </CodeBlock>
    <ResultSection :item="item" label="Вывод" :root-id="rootId" :session-id="sessionId" />
  </template>

  <template v-else-if="name === 'Edit'">
    <div class="path-row">
      <AppIcon name="filePen" /><span class="file-path">{{ inp.file_path || '' }}</span>
      <span v-if="inp.replace_all" class="badge">все вхождения</span>
    </div>
    <DiffBlock label="Было" :text="inp.old_string ?? ''" sign="−" cls="del" />
    <DiffBlock label="Стало" :text="inp.new_string ?? ''" sign="+" cls="add" />
    <ResultSection :item="item" label="Результат" :root-id="rootId" :session-id="sessionId" />
  </template>

  <template v-else-if="name === 'Write'">
    <div class="path-row">
      <AppIcon name="filePlus" /><span class="file-path">{{ inp.file_path || '' }}</span>
      <span class="badge">
        {{ writeLines }} {{ plural(writeLines, 'строка', 'строки', 'строк') }} · {{ fmtBytes(writeContent.length) }}
      </span>
    </div>
    <CodeBlock label="Содержимое файла" :text="writeContent" />
    <ResultSection :item="item" label="Результат" :root-id="rootId" :session-id="sessionId" />
  </template>

  <template v-else-if="name === 'Read'">
    <div class="path-row">
      <AppIcon name="eye" /><span class="file-path">{{ inp.file_path || '' }}</span>
      <span v-if="inp.offset" class="badge">с строки {{ inp.offset }}</span>
      <span v-if="inp.limit" class="badge">лимит {{ inp.limit }}</span>
    </div>
    <ResultSection :item="item" label="Содержимое" :root-id="rootId" :session-id="sessionId" />
  </template>

  <template v-else-if="name === 'AskUserQuestion'">
    <div v-if="questions.length" class="questions">
      <div v-for="(q, qi) in questions" :key="qi" class="question">
        <div class="q-head">
          <span v-if="q.header" class="badge">{{ q.header }}</span>
          <span v-if="q.multiSelect" class="badge">несколько вариантов</span>
        </div>
        <div class="q-text">{{ q.question || '' }}</div>
        <ul v-if="q.options && q.options.length" class="q-options">
          <li v-for="(o, oi) in q.options" :key="oi">
            <span class="q-opt-label">{{ o.label || '' }}</span>
            <span v-if="o.description" class="q-opt-desc">{{ o.description }}</span>
          </li>
        </ul>
      </div>
    </div>
    <ResultSection :item="item" label="Ответ" :root-id="rootId" :session-id="sessionId" />
  </template>

  <template v-else-if="name === 'ExitPlanMode'">
    <template v-if="planText">
      <MarkdownBlock :source="planText" class="plan-md" />
      <CodeBlock v-if="hasPlanRest" label="Параметры" :text="planRestJson" />
    </template>
    <CodeBlock v-else label="Входные данные" :text="inputJson" />
    <ResultSection :item="item" label="Результат" :root-id="rootId" :session-id="sessionId" />
  </template>

  <template v-else>
    <template v-if="name === 'WebFetch' && inp.url">
      <div class="path-row">
        <AppIcon name="globe" />
        <a
          v-if="webFetchIsLink"
          class="ext-link"
          :href="webFetchUrl"
          target="_blank"
          rel="noopener noreferrer"
        >{{ webFetchUrl }}</a>
        <span v-else class="ext-link">{{ webFetchUrl }}</span>
      </div>
      <div v-if="inp.prompt" class="tool-desc">{{ inp.prompt }}</div>
    </template>
    <template v-else-if="name === 'WebSearch' && inp.query">
      <div class="path-row"><AppIcon name="search" /><span>{{ inp.query }}</span></div>
    </template>
    <template v-else-if="name === 'ToolSearch' && inp.query">
      <div class="path-row"><AppIcon name="wrench" /><span>{{ inp.query }}</span></div>
    </template>
    <CodeBlock v-else-if="hasInput" label="Входные данные" :text="inputJson" />
    <ResultSection :item="item" label="Результат" :root-id="rootId" :session-id="sessionId" />
  </template>
</template>
