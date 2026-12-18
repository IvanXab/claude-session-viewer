<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import AppIcon from '../ui/AppIcon.vue';
import { enc, fmtCost, fmtDayShort, plural } from '../../utils/format';
import { useArchives } from '../../composables/useArchives';
import { useRouter } from '../../composables/useRouter';
import { useSelection } from '../../composables/useSelection';
import { useSessionFilter } from '../../composables/useSessionFilter';
import { useSidebar } from '../../composables/useSidebar';
import { useTheme } from '../../composables/useTheme';
import { useToast } from '../../composables/useToast';

const emit = defineEmits<{
  (e: 'refresh'): void;
}>();

const {
  roots,
  currentRoot,
  currentRootData,
  currentRootMemory,
  currentRootSessions,
  refreshing,
} = useArchives();
const { route, navigate } = useRouter();
const {
  isSessionSelected,
  toggleSessionSelection,
  selectionSelectAll,
  allSelected,
} = useSelection();
const { filter } = useSessionFilter();
const { mobileOpen, closeMobileSidebar } = useSidebar();
const { isDark, toggleTheme } = useTheme();
const { showToast } = useToast();

const searchInputRef = ref<HTMLInputElement | null>(null);
const scrollRef = ref<HTMLElement | null>(null);

const activeSessionId = computed(() =>
  route.value.name === 'session' ? route.value.sessionId : null,
);
const activeMemoryFile = computed(() =>
  route.value.name === 'memory' ? route.value.file : null,
);
const normalizedFilter = computed(() =>
  route.value.name === 'search' ? '' : filter.value.trim().toLowerCase(),
);
const filteredSessions = computed(() => {
  const all = currentRootSessions.value;
  const f = normalizedFilter.value;
  if (!f) return all;
  return all.filter((s) => {
    const hay = `${s.title} ${s.firstPrompt || ''} ${s.lastPrompt || ''} ${s.id} ${s.gitBranch || ''} ${Object.keys(s.toolCounts || {}).join(' ')}`.toLowerCase();
    return hay.includes(f);
  });
});
const sessionCountLabel = computed(() => {
  if (!currentRootData.value) return '';
  const all = currentRootSessions.value;
  const shown = filteredSessions.value;
  return normalizedFilter.value && shown.length !== all.length
    ? `${shown.length} из ${all.length}`
    : String(all.length);
});

function sessionHref(id: string): string {
  return `#/root/${enc(currentRoot.value ?? '')}/session/${enc(id)}`;
}

function memoryHref(name: string): string {
  return `#/root/${enc(currentRoot.value ?? '')}/memory/${enc(name)}`;
}

function onFilterInput(event: Event): void {
  const target = event.target;
  if (target instanceof HTMLInputElement) filter.value = target.value;
}

function startSearchFromInput(): void {
  const q = filter.value.trim();
  if (q.length < 2) {
    showToast('Введите минимум 2 символа для поиска');
    return;
  }
  const scope = currentRoot.value || 'all';
  closeMobileSidebar();
  navigate(`#/search?q=${enc(q)}&scope=${enc(scope)}`);
}

function onSearchKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter') {
    event.preventDefault();
    startSearchFromInput();
  } else if (event.key === 'Escape') {
    filter.value = '';
    if (event.target instanceof HTMLInputElement) {
      event.target.value = '';
      event.target.blur();
    }
  }
}

async function clearSearch(): Promise<void> {
  filter.value = '';
  if (route.value.name === 'search' && currentRoot.value) {
    navigate(`#/root/${enc(currentRoot.value)}`);
  }
  await nextTick();
  searchInputRef.value?.focus();
}

function onSelectChange(id: string, event: Event): void {
  const checked = event.target instanceof HTMLInputElement ? event.target.checked : false;
  toggleSessionSelection(id, checked);
}

function ensureActiveSidebarVisible(): void {
  const scroll = scrollRef.value;
  if (!scroll) return;
  const active = scroll.querySelector<HTMLElement>('.session-link.active');
  if (!active) return;
  const sr = scroll.getBoundingClientRect();
  const ar = active.getBoundingClientRect();
  if (ar.top < sr.top + 8) scroll.scrollTop -= sr.top + 8 - ar.top;
  else if (ar.bottom > sr.bottom - 8) scroll.scrollTop += ar.bottom - sr.bottom + 8;
}

watch(
  [activeSessionId, () => currentRoot.value, () => currentRootSessions.value.length],
  async () => {
    await nextTick();
    ensureActiveSidebarVisible();
  },
  { flush: 'post' },
);
</script>

<template>
  <aside id="sidebar" class="sidebar" :class="{ open: mobileOpen }" aria-label="Навигация">
    <div class="brand">
      <div class="brand-logo"><AppIcon name="logo" /></div>
      <div>
        <div class="brand-title">Просмотр сессий</div>
        <div class="brand-sub">Claude Code · локальный архив</div>
      </div>
    </div>
    <div id="sidebar-scroll" ref="scrollRef" class="sidebar-scroll">
      <div class="side-label">Хранилища</div>
      <div id="root-list" class="root-list">
        <a
          v-for="r in roots"
          :key="r.id"
          class="root-item"
          :class="{ active: r.id === currentRoot }"
          :href="`#/root/${enc(r.id)}`"
          :data-root-id="r.id"
        >
          <AppIcon name="folder" /><span class="root-name" :title="r.path">{{ r.name }}</span>
          <span class="root-count">{{ r.sessionCount }}</span>
        </a>
      </div>
      <div class="search-wrap">
        <span class="search-icon"><AppIcon name="search" /></span>
        <input
          id="search-input"
          ref="searchInputRef"
          type="search"
          autocomplete="off"
          spellcheck="false"
          placeholder="Фильтр · Enter — поиск по тексту"
          aria-label="Поиск по сессиям"
          :value="filter"
          @input="onFilterInput"
          @keydown="onSearchKeydown"
        >
        <button
          id="search-clear"
          class="search-clear"
          type="button"
          title="Очистить"
          aria-label="Очистить"
          :hidden="!filter"
          @click="clearSearch"
        >
          <AppIcon name="x" />
        </button>
      </div>
      <div id="memory-section" :hidden="currentRootMemory.length === 0">
        <div class="side-label">Память</div>
        <div id="memory-list" class="memory-list">
          <a
            v-for="m in currentRootMemory"
            :key="m.name"
            class="memory-link"
            :class="{ active: m.name === activeMemoryFile }"
            :href="memoryHref(m.name)"
          >
            <AppIcon name="fileText" /><span>{{ m.name }}</span>
          </a>
        </div>
      </div>
      <div class="side-label">
        <span>Сессии</span>
        <span style="margin-left: auto; display: inline-flex; align-items: center; gap: 2px">
          <span id="session-count" class="count">{{ sessionCountLabel }}</span>
          <button
            id="select-all-btn"
            class="icon-btn"
            :class="{ active: allSelected }"
            type="button"
            title="Выбрать все сессии / снять выбор"
            aria-label="Выбрать все сессии"
            style="width: 22px; height: 22px"
            @click="selectionSelectAll"
          >
            <AppIcon name="checkSquare" />
          </button>
          <button
            id="refresh-btn"
            class="icon-btn"
            type="button"
            title="Пересканировать файлы"
            aria-label="Обновить"
            style="width: 22px; height: 22px"
            :style="refreshing ? { opacity: '0.4' } : undefined"
            @click="emit('refresh')"
          >
            <AppIcon name="refresh" />
          </button>
        </span>
      </div>
      <div id="session-list" class="session-list">
        <template v-if="!currentRootData">
          <div v-for="n in 8" :key="n" class="skeleton-line"></div>
        </template>
        <div v-else-if="!filteredSessions.length" class="side-empty">
          {{ normalizedFilter ? 'Ничего не найдено' : 'Сессий нет' }}
        </div>
        <template v-else>
          <div
            v-for="s in filteredSessions"
            :key="s.id"
            class="session-link-wrap"
            :class="{ selected: isSessionSelected(s.id) }"
          >
            <a
              class="session-link"
              :class="{ active: s.id === activeSessionId }"
              :href="sessionHref(s.id)"
              :title="s.title"
            >
              <div class="sl-title">{{ s.title }}</div>
              <div class="sl-meta">
                <span>{{ fmtDayShort(s.endedAt || s.startedAt || s.mtimeMs) }}</span>
                <span class="dot">·</span>
                <span>
                  {{ s.userTurns }} {{ plural(s.userTurns, 'сообщение', 'сообщения', 'сообщений') }}
                </span>
                <template v-if="typeof s.costUSD === 'number' && s.costUSD > 0">
                  <span class="dot">·</span><span>{{ fmtCost(s.costUSD) }}</span>
                </template>
              </div>
            </a>
            <label class="session-select" title="Выбрать сессию для экспорта">
              <input
                type="checkbox"
                :data-select-session="s.id"
                :checked="isSessionSelected(s.id)"
                :aria-label="`Выбрать сессию ${s.title}`"
                @change="onSelectChange(s.id, $event)"
              >
            </label>
          </div>
        </template>
      </div>
    </div>
    <div class="sidebar-footer">
      <button class="theme-btn" type="button" @click="toggleTheme">
        <span class="theme-ico"><AppIcon :name="isDark ? 'sun' : 'moon'" /></span>
        <span>{{ isDark ? 'Светлая тема' : 'Тёмная тема' }}</span>
      </button>
      <span
        class="local-note"
        title="Сервер слушает только этот компьютер — данные никуда не отправляются"
      >local</span>
    </div>
  </aside>
</template>
