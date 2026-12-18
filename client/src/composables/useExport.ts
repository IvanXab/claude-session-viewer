import { reactive, shallowRef } from 'vue';
import { errorMessage, fetchOpenCodeStatus, streamOpenCodeImport } from '../api';
import type {
  ExportDialogState,
  ExportKind,
  OpenCodeImportRequest,
  OpenCodeImportSummary,
} from '../types';
import { enc } from '../utils/format';
import { useArchives } from './useArchives';
import { useRouter } from './useRouter';
import { useSelection } from './useSelection';
import { useSessions } from './useSessions';
import { useSidebar } from './useSidebar';
import { useToast } from './useToast';

const dialog = shallowRef<ExportDialogState | null>(null);

export function resetExport(): void {
  dialog.value = null;
}

function setDirectory(value: string): void {
  const dlg = dialog.value;
  if (dlg && !dlg.busy) dlg.directory = value;
}

function setModel(value: string): void {
  const dlg = dialog.value;
  if (dlg && !dlg.busy) dlg.model = value;
}

async function openExportDialog(kind: ExportKind): Promise<void> {
  const { currentRoot, currentRootData } = useArchives();
  const { route } = useRouter();
  const { currentSession } = useSessions();
  const selection = useSelection();
  const { closeMobileSidebar } = useSidebar();
  const { showToast } = useToast();

  const rootId = currentRoot.value;
  const rootData = currentRootData.value;
  if (!rootId || !rootData) return;
  let sessionId: string | null = null;
  let selectedIds: string[] | null = null;
  if (kind === 'session') {
    const currentRoute = route.value;
    if (currentRoute.name !== 'session' || !currentSession.value) return;
    sessionId = currentRoute.sessionId;
  }
  const sessionsCount = (rootData.sessions || []).length;
  let total: number;
  let dlgTitle: string;
  if (kind === 'session') {
    total = 1;
    dlgTitle = currentSession.value?.meta?.title || sessionId || '';
  } else if (kind === 'selected') {
    selection.ensureSelectionRoot(rootId);
    selectedIds = (rootData.sessions || [])
      .filter((s) => selection.selectedIds.has(s.id))
      .sort(
        (a, b) =>
          (Date.parse(a.endedAt || '') || a.mtimeMs || 0) -
          (Date.parse(b.endedAt || '') || b.mtimeMs || 0),
      )
      .map((s) => s.id);
    if (!selectedIds.length) {
      showToast('Сначала выберите сессии');
      return;
    }
    total = selectedIds.length;
    dlgTitle = `${rootData.root.name} — выбранные сессии`;
  } else {
    if (!sessionsCount) {
      showToast('В этом хранилище нет сессий');
      return;
    }
    total = sessionsCount;
    dlgTitle = `${rootData.root.name} — все сессии`;
  }
  const meta = kind === 'session' ? currentSession.value?.meta : null;
  const newDialog = reactive<ExportDialogState>({
    kind,
    rootId,
    sessionId,
    sessionIds: selectedIds,
    title: dlgTitle,
    count: total,
    loading: true,
    error: '',
    status: null,
    directory: '',
    model: '',
    busy: false,
    progress: null,
    items: [],
    result: null,
  });
  dialog.value = newDialog;
  closeMobileSidebar();
  try {
    const params = new URLSearchParams({ root: rootId });
    if (sessionId) params.set('session', sessionId);
    else if (selectedIds) params.set('sessions', selectedIds.join(','));
    const status = await fetchOpenCodeStatus(params);
    if (dialog.value !== newDialog) return;
    newDialog.status = status;
    newDialog.loading = false;
    const suggested = status.suggested?.directory || '';
    newDialog.directory = suggested || meta?.cwd || '';
    newDialog.model = status.defaultModel || '';
  } catch (err) {
    if (dialog.value !== newDialog) return;
    newDialog.loading = false;
    newDialog.error = errorMessage(err);
  }
}

function closeExportDialog(force = false): void {
  const dlg = dialog.value;
  if (!dlg) {
    dialog.value = null;
    return;
  }
  if (dlg.busy && !force) return;
  dialog.value = null;
}

function pickDirectory(directory: string): void {
  const dlg = dialog.value;
  if (dlg && !dlg.busy) dlg.directory = directory;
}

async function startExport(): Promise<void> {
  const { showToast } = useToast();
  const { removeSelectedSessions } = useSelection();
  const dlg = dialog.value;
  if (!dlg || dlg.busy) return;
  const directory = String(dlg.directory || '').trim();
  if (!directory) {
    showToast('Укажите каталог проекта OpenCode');
    return;
  }
  dlg.busy = true;
  dlg.error = '';
  dlg.result = null;
  dlg.items = [];
  dlg.progress = { done: 0, total: dlg.kind === 'session' ? 1 : dlg.count || 0, current: '' };
  const body: OpenCodeImportRequest = {
    root: dlg.rootId,
    directory,
    model: String(dlg.model || '').trim() || undefined,
  };
  if (dlg.kind === 'session' && dlg.sessionId) body.sessionIds = [dlg.sessionId];
  else if (dlg.kind === 'selected') body.sessionIds = dlg.sessionIds || [];
  try {
    await streamOpenCodeImport(body, (event) => {
      if (dialog.value !== dlg) return;
      if (event.type === 'start') {
        if (dlg.progress) dlg.progress.total = event.total || dlg.progress.total;
        if (event.directory) dlg.directory = event.directory;
      } else if (event.type === 'item') {
        const itemEvent = event;
        dlg.items.push(itemEvent);
        if (dlg.progress) {
          dlg.progress.done = itemEvent.index || dlg.items.length;
          dlg.progress.total = itemEvent.total || dlg.progress.total;
          dlg.progress.current = itemEvent.title || itemEvent.sessionId || '';
        }
      } else if (event.type === 'done') {
        dlg.result = event;
        if (dlg.progress) dlg.progress.done = event.total ?? dlg.progress.done;
      }
    });
    if (dialog.value !== dlg) return;
    dlg.busy = false;
    if (!dlg.result) {
      const summary: OpenCodeImportSummary = {
        total: dlg.items.length,
        imported: dlg.items.filter((i) => i.status === 'imported').length,
        exists: dlg.items.filter((i) => i.status === 'exists').length,
        failed: dlg.items.filter((i) => i.status === 'error').length,
        results: dlg.items,
        directory: dlg.directory,
      };
      dlg.result = summary;
    }
    if (dlg.kind === 'selected' && !((dlg.result?.failed ?? 0) > 0)) {
      removeSelectedSessions(dlg.rootId, dlg.sessionIds || []);
    }
  } catch (err) {
    if (dialog.value !== dlg) return;
    dlg.busy = false;
    dlg.error = errorMessage(err);
  }
}

function downloadOpenCodeJson(): void {
  const dlg = dialog.value;
  if (!dlg || dlg.kind !== 'session' || !dlg.sessionId) return;
  const directory = String(dlg.directory || '').trim();
  const model = String(dlg.model || '').trim();
  const params = new URLSearchParams();
  if (directory) params.set('directory', directory);
  if (model) params.set('model', model);
  const qs = params.toString();
  window.location.href = `/api/roots/${enc(dlg.rootId)}/sessions/${enc(dlg.sessionId)}/opencode${qs ? '?' + qs : ''}`;
}

export function useExport() {
  return {
    dialog,
    openExportDialog,
    closeExportDialog,
    pickDirectory,
    startExport,
    downloadOpenCodeJson,
    setDirectory,
    setModel,
  };
}
