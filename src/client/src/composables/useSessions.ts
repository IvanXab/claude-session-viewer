import { shallowRef } from 'vue';
import { fetchSessionData } from '../api';
import type { SessionData } from '../types';

const SESSION_CACHE_MAX = 4;
const sessionCache = new Map<string, SessionData>();
const currentSession = shallowRef<SessionData | null>(null);

export function hasCachedSession(rootId: string, sessionId: string): boolean {
  return sessionCache.has(`${rootId}/${sessionId}`);
}

export function clearSessionsForRoot(rootId: string): void {
  for (const key of Array.from(sessionCache.keys())) {
    if (key.startsWith(`${rootId}/`)) sessionCache.delete(key);
  }
}

export function resetSessions(): void {
  sessionCache.clear();
  currentSession.value = null;
}

export async function fetchSession(rootId: string, sessionId: string): Promise<SessionData> {
  const key = `${rootId}/${sessionId}`;
  const cached = sessionCache.get(key);
  if (cached) {
    sessionCache.delete(key);
    sessionCache.set(key, cached);
    return cached;
  }
  const data = await fetchSessionData(rootId, sessionId);
  sessionCache.set(key, data);
  while (sessionCache.size > SESSION_CACHE_MAX) {
    const oldest = sessionCache.keys().next().value;
    if (oldest === undefined) break;
    sessionCache.delete(oldest);
  }
  return data;
}

export function useSessions() {
  function setCurrentSession(data: SessionData | null): void {
    currentSession.value = data;
  }

  return {
    currentSession,
    setCurrentSession,
    hasCachedSession,
    fetchSession,
    clearSessionsForRoot,
  };
}
