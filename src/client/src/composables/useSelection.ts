import { computed, reactive, ref } from 'vue';
import { useArchives } from './useArchives';

const selectionRootId = ref<string | null>(null);
const selectedIds = reactive(new Set<string>());

const { currentRoot, currentRootSessions, currentRootName } = useArchives();

function ensureSelectionRoot(rootId: string | null): void {
  if (selectionRootId.value !== rootId) {
    selectionRootId.value = rootId;
    selectedIds.clear();
  }
}

function isSessionSelected(id: string): boolean {
  return selectionRootId.value === currentRoot.value && selectedIds.has(id);
}

function toggleSessionSelection(id: string, checked: boolean): void {
  ensureSelectionRoot(currentRoot.value);
  if (!id) return;
  if (checked) selectedIds.add(id);
  else selectedIds.delete(id);
}

const selectedCount = computed(() => {
  if (selectionRootId.value !== currentRoot.value) return 0;
  return currentRootSessions.value.reduce((count, s) => count + (selectedIds.has(s.id) ? 1 : 0), 0);
});

const allSelected = computed(() => {
  if (selectionRootId.value !== currentRoot.value) return false;
  const sessions = currentRootSessions.value;
  return sessions.length > 0 && sessions.every((s) => selectedIds.has(s.id));
});

const selectionHint = computed(() => `Хранилище: ${currentRootName.value}`);

function selectionSelectAll(): void {
  ensureSelectionRoot(currentRoot.value);
  const allIds = currentRootSessions.value.map((s) => s.id);
  if (!allIds.length) return;
  const all = allIds.every((id) => selectedIds.has(id));
  if (all) selectedIds.clear();
  else for (const id of allIds) selectedIds.add(id);
}

function clearSelection(): void {
  ensureSelectionRoot(currentRoot.value);
  selectedIds.clear();
}

function removeSelectedSessions(rootId: string, ids: string[]): void {
  if (selectionRootId.value !== rootId) return;
  for (const id of ids) selectedIds.delete(id);
}

function pruneSelection(): void {
  ensureSelectionRoot(currentRoot.value);
  const valid = new Set(currentRootSessions.value.map((s) => s.id));
  for (const id of Array.from(selectedIds)) {
    if (!valid.has(id)) selectedIds.delete(id);
  }
}

export function resetSelection(): void {
  selectionRootId.value = null;
  selectedIds.clear();
}

export function useSelection() {
  return {
    selectedIds,
    selectionRootId,
    selectedCount,
    allSelected,
    selectionHint,
    ensureSelectionRoot,
    isSessionSelected,
    toggleSessionSelection,
    selectionSelectAll,
    clearSelection,
    removeSelectedSessions,
    pruneSelection,
  };
}
