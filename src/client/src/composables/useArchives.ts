import { computed, reactive, ref } from 'vue';
import { fetchRootData, fetchState } from '../api';
import type { RootData, RootSummary } from '../types';
import { clearSessionsForRoot } from './useSessions';

const roots = ref<RootSummary[]>([]);
const defaultRoot = ref<string | null>(null);
const currentRoot = ref<string | null>(null);
const rootData = reactive(new Map<string, RootData>());
const refreshing = ref(false);

const currentRootData = computed<RootData | null>(() =>
  currentRoot.value ? rootData.get(currentRoot.value) ?? null : null,
);
const currentRootSessions = computed(() => currentRootData.value?.sessions ?? []);
const currentRootMemory = computed(() => currentRootData.value?.memory ?? []);
const currentRootName = computed(() => currentRootData.value?.root.name || currentRoot.value || '');

export function resetArchives(): void {
  roots.value = [];
  defaultRoot.value = null;
  currentRoot.value = null;
  rootData.clear();
  refreshing.value = false;
}

async function loadState(): Promise<void> {
  const st = await fetchState();
  roots.value = st.roots || [];
  defaultRoot.value = st.defaultRoot || st.roots?.[0]?.id || null;
}

async function loadRoot(rootId: string, options: { force?: boolean } = {}): Promise<RootData> {
  const force = Boolean(options.force);
  if (!force) {
    const existing = rootData.get(rootId);
    if (existing) return existing;
  }
  const data = await fetchRootData(rootId, force);
  rootData.set(rootId, data);
  const meta = roots.value.find((r) => r.id === rootId);
  if (meta) {
    meta.sessionCount = data.sessions.length;
    meta.memoryCount = data.memory.length;
    meta.name = data.root.name;
    meta.path = data.root.path;
  }
  if (force) clearSessionsForRoot(rootId);
  return data;
}

export function useArchives() {
  return {
    roots,
    defaultRoot,
    currentRoot,
    rootData,
    refreshing,
    currentRootData,
    currentRootSessions,
    currentRootMemory,
    currentRootName,
    loadState,
    loadRoot,
  };
}
