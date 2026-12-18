<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from '../ui/AppIcon.vue';
import MediaGrid from '../ui/MediaGrid.vue';
import type { UserItem } from '../../types';
import { renderPlainText } from '../../markdown';
import { cleanUserText, firstMatch, fmtTime, stripLocalTags } from '../../utils/format';

const props = defineProps<{
  item: UserItem;
  rootId: string;
  sessionId: string;
}>();

const text = computed(() => props.item.text || '');
const time = computed(() => fmtTime(props.item.ts));
const commandName = computed(() => {
  const rawName =
    firstMatch(text.value, /<command-name>([\s\S]*?)<\/command-name>/) ||
    firstMatch(text.value, /<command-message>([\s\S]*?)<\/command-message>/) ||
    '/команда';
  const trimmed = rawName.trim();
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
});
const commandArgs = computed(() =>
  firstMatch(text.value, /<command-args>([\s\S]*?)<\/command-args>/).trim(),
);
const commandRest = computed(() =>
  text.value.replace(/<(command-name|command-message|command-args)>[\s\S]*?<\/\1>/g, '').trim(),
);
const stdoutBody = computed(() => stripLocalTags(text.value));
const userText = computed(() => renderPlainText(cleanUserText(props.item.text || '')));
const commandRestHtml = computed(() => renderPlainText(commandRest.value));
const stdoutHtml = computed(() => renderPlainText(stdoutBody.value));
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

  <div v-else-if="item.subtype === 'stdout'" class="item sysline" :data-uuid="item.uuid ?? undefined">
    <div class="sys-note">
      <div class="sys-note-title"><AppIcon name="terminal" /><span>Локальная команда</span></div>
      <div class="sys-note-body" v-html="stdoutHtml"></div>
      <MediaGrid :media="item.media" :root-id="rootId" :session-id="sessionId" />
    </div>
  </div>

  <div v-else class="item user" :data-uuid="item.uuid ?? undefined">
    <div class="avatar avatar-user" aria-hidden="true">Вы</div>
    <div class="user-card">
      <div class="msg-head"><span class="who">Вы</span><time>{{ time }}</time></div>
      <div v-if="item.text" class="user-text" v-html="userText"></div>
      <MediaGrid :media="item.media" :root-id="rootId" :session-id="sessionId" />
    </div>
  </div>
</template>
