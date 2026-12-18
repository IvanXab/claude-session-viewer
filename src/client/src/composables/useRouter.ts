import { ref, shallowRef } from 'vue';
import { parseRoute } from '../router';
import type { Route } from '../types';

const route = shallowRef<Route>({ name: 'boot' });
const routeTick = ref(0);
let started = false;

function syncRoute(): void {
  route.value = parseRoute(window.location.hash);
}

function onHashChange(): void {
  syncRoute();
  routeTick.value += 1;
}

export function stopRouter(): void {
  if (!started || typeof window === 'undefined') return;
  window.removeEventListener('hashchange', onHashChange);
  started = false;
}

export function resetRouter(): void {
  stopRouter();
  route.value = { name: 'boot' };
  routeTick.value = 0;
}

export function useRouter() {
  function startRouter(): void {
    if (!started) {
      window.addEventListener('hashchange', onHashChange);
      started = true;
    }
    syncRoute();
  }

  function navigate(hash: string): void {
    if (window.location.hash === hash) {
      syncRoute();
      routeTick.value += 1;
    } else {
      window.location.hash = hash;
    }
  }

  return { route, routeTick, startRouter, navigate, syncRoute, stopRouter };
}
