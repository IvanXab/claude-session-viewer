import { computed, type Ref } from 'vue';
import type { SearchHit, SearchResponse } from '../types';
import { fmtNum, plural } from '../utils/format';

export interface SearchGroup {
  root: string;
  sessionId: string;
  sessionTitle: string;
  sessionEndedAt: string | null;
  hits: SearchHit[];
  count: number;
}

export function useSearchResults(data: Ref<SearchResponse | null>) {
  const groups = computed<SearchGroup[]>(() => {
    const res = data.value;
    if (!res || !res.hits) return [];
    const map = new Map<string, SearchGroup>();
    for (const hit of res.hits) {
      const key = `${hit.root}/${hit.sessionId}`;
      let group = map.get(key);
      if (!group) {
        group = {
          root: hit.root,
          sessionId: hit.sessionId,
          sessionTitle: hit.sessionTitle,
          sessionEndedAt: hit.sessionEndedAt,
          hits: [],
          count: 0,
        };
        map.set(key, group);
      }
      group.hits.push(hit);
      group.count += 1;
    }
    return Array.from(map.values()).sort(
      (a, b) =>
        (Date.parse(b.sessionEndedAt || '') || 0) - (Date.parse(a.sessionEndedAt || '') || 0),
    );
  });

  const metaLine = computed(() => {
    const res = data.value;
    if (!res) return '';
    const elapsed = `${(res.elapsedMs / 1000).toFixed(2).replace('.', ',')} с`;
    if (res.truncated) {
      return `Показаны первые ${fmtNum(res.hits.length)} совпадений. Всего найдено: ${fmtNum(res.totalMatches)}. Затронуто ${fmtNum(res.sessionsMatched)} ${plural(res.sessionsMatched, 'сессия', 'сессии', 'сессий')}. Время: ${elapsed}.`;
    }
    return `Найдено ${fmtNum(res.totalMatches)} ${plural(res.totalMatches, 'совпадение', 'совпадения', 'совпадений')} · ${fmtNum(res.sessionsMatched)} ${plural(res.sessionsMatched, 'сессия', 'сессии', 'сессий')} · ${elapsed}`;
  });

  return { groups, metaLine };
}
