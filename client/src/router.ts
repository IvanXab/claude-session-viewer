import type { Route } from './types';

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#/, '') || '/';
  const qIdx = raw.indexOf('?');
  const pathPart = qIdx === -1 ? raw : raw.slice(0, qIdx);
  const params = new URLSearchParams(qIdx === -1 ? '' : raw.slice(qIdx + 1));
  const segs = pathPart.split('/').filter(Boolean).map(decodeSegment);
  if (segs[0] === 'search') {
    return { name: 'search', q: params.get('q') || '', scope: params.get('scope') || 'all' };
  }
  if (segs[0] === 'root' && segs[1]) {
    const rootId = segs[1];
    if (segs[2] === 'session' && segs[3]) {
      return {
        name: 'session',
        rootId,
        sessionId: segs[3],
        at: params.get('at') || null,
        tool: params.get('tool') || null,
      };
    }
    if (segs[2] === 'memory' && segs[3]) return { name: 'memory', rootId, file: segs[3] };
    return { name: 'home', rootId };
  }
  return { name: 'home', rootId: null };
}
