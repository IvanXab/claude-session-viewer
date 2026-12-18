import type {
  OpenCodeImportEvent,
  OpenCodeImportRequest,
  RootData,
  RootState,
  SearchResponse,
  SessionData,
  OpenCodeStatus,
} from './types';

export class ApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

async function parseApiError(res: Response): Promise<ApiError> {
  let message = `HTTP ${res.status}`;
  try {
    const data: unknown = await res.json();
    if (data && typeof data === 'object' && 'error' in data) {
      const apiMessage = (data as { error?: unknown }).error;
      if (apiMessage) message = String(apiMessage);
    }
  } catch {
    // ignore non-JSON error body
  }
  return new ApiError(message, res.status);
}

export async function api<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(path, opts);
  if (!res.ok) throw await parseApiError(res);
  return (await res.json()) as T;
}

export function fetchState(): Promise<RootState> {
  return api<RootState>('/api/state');
}

export function fetchRootData(rootId: string, force = false): Promise<RootData> {
  const suffix = force ? '?refresh=1' : '';
  return api<RootData>(`/api/roots/${encodeURIComponent(rootId)}/sessions${suffix}`);
}

export function fetchSessionData(rootId: string, sessionId: string): Promise<SessionData> {
  return api<SessionData>(
    `/api/roots/${encodeURIComponent(rootId)}/sessions/${encodeURIComponent(sessionId)}`,
  );
}

export function fetchSearch(query: string, scope: string, limit = 300): Promise<SearchResponse> {
  return api<SearchResponse>(
    `/api/search?q=${encodeURIComponent(query)}&scope=${encodeURIComponent(scope)}&limit=${limit}`,
  );
}

export function fetchOpenCodeStatus(params: URLSearchParams): Promise<OpenCodeStatus> {
  return api<OpenCodeStatus>(`/api/opencode/status?${params.toString()}`);
}

export async function streamOpenCodeImport(
  body: OpenCodeImportRequest,
  onEvent: (event: OpenCodeImportEvent) => void,
): Promise<void> {
  const res = await fetch('/api/opencode/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await parseApiError(res);
  if (!res.body) throw new ApiError('Пустой ответ сервера');
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const handleLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let event: OpenCodeImportEvent;
    try {
      event = JSON.parse(trimmed) as OpenCodeImportEvent;
    } catch {
      return;
    }
    onEvent(event);
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buffer.indexOf('\n')) !== -1) {
      handleLine(buffer.slice(0, idx));
      buffer = buffer.slice(idx + 1);
    }
  }
  if (buffer.trim()) handleLine(buffer);
}
