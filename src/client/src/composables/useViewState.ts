import { nextTick, ref, type Ref } from 'vue';
import type { MemoryFile, RootData, SearchResponse, SessionData } from '../types';

export type ViewState =
  | { kind: 'loading'; text: string }
  | { kind: 'error'; title: string; message: string }
  | { kind: 'home'; rootId: string; data: RootData }
  | { kind: 'session'; rootId: string; data: SessionData; at: string | null; tool: string | null }
  | { kind: 'memory'; rootId: string; file: MemoryFile; rootName: string; rootPath: string }
  | {
      kind: 'search';
      rootId: string;
      q: string;
      scope: string;
      loading: boolean;
      tooShort: boolean;
      data: SearchResponse | null;
    };

export interface ViewStateApi {
  view: Ref<ViewState>;
  viewNonce: Ref<number>;
  showToTop: Ref<boolean>;
  setView(next: ViewState): void;
  onMainScroll(): void;
  scrollToTop(): void;
}

export function useViewState(mainRef: Ref<HTMLElement | null>): ViewStateApi {
  const view = ref<ViewState>({ kind: 'loading', text: 'Загрузка…' });
  const viewNonce = ref(0);
  const showToTop = ref(false);

  function setView(next: ViewState): void {
    view.value = next;
    viewNonce.value += 1;
    if (
      next.kind === 'home' ||
      next.kind === 'session' ||
      next.kind === 'memory' ||
      next.kind === 'search'
    ) {
      void nextTick(() => {
        if (mainRef.value) {
          mainRef.value.scrollTop = 0;
          showToTop.value = false;
        }
      });
    }
  }

  function onMainScroll(): void {
    showToTop.value = (mainRef.value?.scrollTop ?? 0) >= 520;
  }

  function scrollToTop(): void {
    mainRef.value?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return { view, viewNonce, showToTop, setView, onMainScroll, scrollToTop };
}
