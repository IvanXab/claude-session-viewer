import { onBeforeUnmount, onMounted, watch, watchEffect, type Ref } from 'vue';
import { ApiError, errorMessage, fetchSearch } from '../api';
import type { RootData, SessionData } from '../types';
import { plural } from '../utils/format';
import { useArchives } from './useArchives';
import { useExport } from './useExport';
import { closeLightbox } from './useLightbox';
import { useRouter } from './useRouter';
import { useSelection } from './useSelection';
import { useSessionFilter } from './useSessionFilter';
import { fetchSession, hasCachedSession, useSessions } from './useSessions';
import { closeMobileSidebar } from './useSidebar';
import { showToast } from './useToast';
import { useViewState } from './useViewState';

export function useAppNavigation(mainRef: Ref<HTMLElement | null>) {
  const {
    roots,
    defaultRoot,
    currentRoot,
    rootData,
    refreshing,
    loadState,
    loadRoot,
  } = useArchives();
  const { route, routeTick, startRouter, stopRouter } = useRouter();
  const { setCurrentSession } = useSessions();
  const { filter } = useSessionFilter();
  const { ensureSelectionRoot, pruneSelection } = useSelection();
  const { dialog, closeExportDialog } = useExport();
  const { view, viewNonce, showToTop, setView, onMainScroll, scrollToTop } =
    useViewState(mainRef);

  let routeSeq = 0;
  let lastRouteName: string | null = null;
  let ready = false;

  async function handleRoute(): Promise<void> {
    const seq = ++routeSeq;
    const currentRoute = route.value;
    if (currentRoute.name === 'boot') return;
    const prevName = lastRouteName;
    lastRouteName = currentRoute.name;
    if (dialog.value && !dialog.value.busy) closeExportDialog(true);
    closeMobileSidebar();
    closeLightbox();

    if (currentRoute.name !== 'search' && prevName === 'search') filter.value = '';
    if (currentRoute.name === 'search' && currentRoute.q !== filter.value) {
      filter.value = currentRoute.q;
    }
    setCurrentSession(null);

    let rootId: string | null = null;
    if (
      currentRoute.name === 'home' ||
      currentRoute.name === 'session' ||
      currentRoute.name === 'memory'
    ) {
      rootId = currentRoute.rootId;
    } else if (currentRoute.name === 'search') {
      rootId =
        currentRoute.scope && currentRoute.scope !== 'all'
          ? currentRoute.scope
          : currentRoot.value || defaultRoot.value;
    }
    if (!rootId) rootId = defaultRoot.value || roots.value[0]?.id || null;
    if (!rootId) {
      setView({
        kind: 'error',
        title: 'Нет доступных хранилищ',
        message: 'Сервер не нашёл каталогов с архивами сессий.',
      });
      return;
    }
    if (!roots.value.some((r) => r.id === rootId)) {
      setView({
        kind: 'error',
        title: 'Хранилище не найдено',
        message: `Хранилище «${rootId}» не подключено к серверу.`,
      });
      return;
    }

    currentRoot.value = rootId;
    ensureSelectionRoot(rootId);

    if (!rootData.has(rootId)) {
      setView({ kind: 'loading', text: 'Загрузка сессий…' });
    }

    let loadedData: RootData;
    try {
      loadedData = await loadRoot(rootId);
    } catch (err) {
      if (seq !== routeSeq) return;
      setView({
        kind: 'error',
        title: 'Не удалось загрузить хранилище',
        message: errorMessage(err),
      });
      return;
    }
    if (seq !== routeSeq) return;
    pruneSelection();

    if (currentRoute.name === 'session') {
      const sessionId = currentRoute.sessionId;
      if (!hasCachedSession(rootId, sessionId)) {
        setView({ kind: 'loading', text: 'Загрузка сессии…' });
      }
      let sessionData: SessionData;
      try {
        sessionData = await fetchSession(rootId, sessionId);
      } catch (err) {
        if (seq !== routeSeq) return;
        const notFound = err instanceof ApiError && err.status === 404;
        setView({
          kind: 'error',
          title: notFound ? 'Сессия не найдена' : 'Не удалось загрузить сессию',
          message: errorMessage(err),
        });
        return;
      }
      if (seq !== routeSeq) return;
      setCurrentSession(sessionData);
      setView({
        kind: 'session',
        rootId,
        data: sessionData,
        at: currentRoute.at,
        tool: currentRoute.tool,
      });
      return;
    }

    if (currentRoute.name === 'memory') {
      const file = (loadedData.memory || []).find((f) => f.name === currentRoute.file);
      if (!file) {
        setView({
          kind: 'error',
          title: 'Файл памяти не найден',
          message: `В хранилище «${loadedData.root.name}» нет файла memory/${currentRoute.file}.`,
        });
        return;
      }
      setView({
        kind: 'memory',
        rootId,
        file,
        rootName: loadedData.root.name,
        rootPath: loadedData.root.path,
      });
      return;
    }

    if (currentRoute.name === 'search') {
      const q = (currentRoute.q || '').trim();
      const scope = currentRoute.scope || 'all';
      setView({
        kind: 'search',
        rootId,
        q,
        scope,
        loading: true,
        tooShort: false,
        data: null,
      });
      if (q.length < 2) {
        setView({
          kind: 'search',
          rootId,
          q,
          scope,
          loading: false,
          tooShort: true,
          data: null,
        });
        return;
      }
      try {
        const result = await fetchSearch(q, scope, 300);
        if (seq !== routeSeq) return;
        setView({
          kind: 'search',
          rootId,
          q,
          scope,
          loading: false,
          tooShort: false,
          data: result,
        });
      } catch (err) {
        if (seq !== routeSeq) return;
        setView({ kind: 'error', title: 'Ошибка поиска', message: errorMessage(err) });
      }
      return;
    }

    setView({ kind: 'home', rootId, data: loadedData });
  }

  async function refreshCurrentRoot(): Promise<void> {
    const rootId = currentRoot.value;
    if (!rootId || refreshing.value) return;
    refreshing.value = true;
    try {
      const data = await loadRoot(rootId, { force: true });
      await handleRoute();
      showToast(
        `Обновлено: ${data.sessions.length} ${plural(data.sessions.length, 'сессия', 'сессии', 'сессий')}`,
      );
    } catch (err) {
      showToast('Не удалось обновить: ' + errorMessage(err));
    } finally {
      refreshing.value = false;
    }
  }

  watchEffect(() => {
    const v = view.value;
    if (v.kind === 'loading') return;
    let title = 'Просмотр сессий';
    if (v.kind === 'error') title = 'Ошибка — Просмотр сессий';
    else if (v.kind === 'home') title = `${v.data.root.name} — Просмотр сессий`;
    else if (v.kind === 'session') title = `${v.data.meta.title} — Просмотр сессий`;
    else if (v.kind === 'memory') title = `${v.file.name} — Память`;
    else if (v.kind === 'search') title = `Поиск: ${v.q} — Просмотр сессий`;
    document.title = title;
  });

  watch(routeTick, () => {
    if (ready) void handleRoute();
  });

  onMounted(async () => {
    startRouter();
    try {
      await loadState();
    } catch (err) {
      setView({ kind: 'error', title: 'Сервер недоступен', message: errorMessage(err) });
      return;
    }
    ready = true;
    await handleRoute();
  });

  onBeforeUnmount(() => {
    stopRouter();
  });

  return {
    view,
    viewNonce,
    showToTop,
    onMainScroll,
    scrollToTop,
    refreshCurrentRoot,
  };
}
