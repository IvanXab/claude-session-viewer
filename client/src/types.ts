export interface RootSummary {
  id: string;
  name: string;
  path: string;
  sessionCount: number;
  memoryCount: number;
}

export interface RootState {
  roots: RootSummary[];
  defaultRoot: string | null;
}

export interface SessionMeta {
  id: string;
  title: string;
  aiTitle: string;
  customTitle: string;
  agentName: string;
  summaryTitle: string;
  firstPrompt: string;
  lastPrompt: string;
  startedAt: string | null;
  endedAt: string | null;
  userTurns: number;
  assistantMessages: number;
  thinkingBlocks: number;
  toolCalls: number;
  toolCounts: Record<string, number>;
  models: string[];
  costUSD: number | null;
  cwd: string;
  gitBranch: string;
  version: string;
  size: number;
  mtimeMs: number;
  error?: string;
}

export interface MemoryFile {
  name: string;
  size: number;
  content: string;
}

export interface RootInfo {
  id: string;
  name: string;
  path: string;
}

export interface RootData {
  root: RootInfo;
  sessions: SessionMeta[];
  memory: MemoryFile[];
}

export interface MediaLink {
  type: 'link';
  url: string;
  name?: string;
}

export interface MediaAttachment {
  id: string;
  type: 'image' | 'document';
  mediaType?: string;
  name?: string;
  size?: number;
}

export type MediaItem = MediaLink | MediaAttachment;

export interface PersistedOutput {
  file: string;
  sizeLabel: string;
  available: boolean;
}

export interface ToolResult {
  uuid: string | null;
  ts: string | null;
  isError: boolean;
  text: string;
  media: MediaItem[];
  persisted?: PersistedOutput;
}

export interface QuestionOption {
  label?: string;
  description?: string;
}

export interface QuestionSpec {
  question?: string;
  header?: string;
  multiSelect?: boolean;
  options?: QuestionOption[];
}

export interface ToolInput {
  description?: string;
  command?: string;
  file_path?: string;
  offset?: number | string;
  limit?: number | string;
  replace_all?: boolean;
  old_string?: string;
  new_string?: string;
  content?: string;
  questions?: QuestionSpec[];
  plan?: string;
  url?: string;
  prompt?: string;
  query?: string;
  run_in_background?: boolean;
  timeout?: number | string;
  skill?: string;
  args?: string;
  method?: string;
  path?: string;
  action?: string;
  [key: string]: unknown;
}

export interface UserItem {
  kind: 'user';
  uuid: string | null;
  ts: string | null;
  text?: string;
  subtype?: 'command' | 'stdout' | 'interrupt';
  media?: MediaItem[];
}

export interface AssistantItem {
  kind: 'assistant';
  uuid: string | null;
  ts: string | null;
  model?: string | null;
  turnId?: string | null;
  text: string;
}

export interface ThinkingItem {
  kind: 'thinking';
  uuid: string | null;
  ts: string | null;
  turnId?: string | null;
  text: string;
}

export interface ToolItem {
  kind: 'tool';
  uuid: string | null;
  ts: string | null;
  turnId?: string | null;
  id: string;
  name: string;
  input: ToolInput;
  result: ToolResult | null;
}

export interface CompactItem {
  kind: 'compact';
  uuid: string | null;
  ts: string | null;
  text?: string;
  preTokens: number | null;
  postTokens: number | null;
  trigger: string | null;
}

export interface SystemItem {
  kind: 'system';
  uuid: string | null;
  ts: string | null;
  subtype?: string;
  text: string;
  command?: string | null;
  args?: string;
}

export interface OrphanResultItem {
  kind: 'orphan_result';
  uuid: string | null;
  ts: string | null;
  toolUseId: string | null;
  result: ToolResult;
}

export type TimelineItem =
  | UserItem
  | AssistantItem
  | ThinkingItem
  | ToolItem
  | CompactItem
  | SystemItem
  | OrphanResultItem;

export interface SessionData {
  meta: SessionMeta;
  items: TimelineItem[];
}

export interface SearchHit {
  root: string;
  sessionId: string;
  sessionTitle: string;
  sessionEndedAt: string | null;
  uuid: string | null;
  toolUseId: string | null;
  kind: string;
  toolName: string | null;
  ts: string | null;
  before: string;
  match: string;
  after: string;
}

export interface SearchResponse {
  query: string;
  scope: string;
  hits: SearchHit[];
  totalMatches: number;
  sessionsMatched: number;
  truncated: boolean;
  elapsedMs: number;
  tooShort?: boolean;
}

export interface OpenCodeProject {
  id?: string | null;
  directory: string;
}

export interface OpenCodeSuggestion {
  directory: string;
  project: OpenCodeProject | null;
}

export interface OpenCodeStatus {
  available: boolean;
  version: string;
  bin: string | null;
  projects: OpenCodeProject[];
  defaultModel: string;
  suggested: OpenCodeSuggestion | null;
}

export interface OpenCodeImportItem {
  sessionId: string;
  title?: string;
  openCodeSessionId?: string;
  status: 'imported' | 'exists' | 'error';
  error?: string;
}

export interface OpenCodeImportStartEvent {
  type: 'start';
  total: number;
  directory?: string;
  model?: string;
}

export interface OpenCodeImportItemEvent extends OpenCodeImportItem {
  type: 'item';
  index: number;
  total: number;
}

export interface OpenCodeImportSummary {
  total: number;
  imported: number;
  exists: number;
  failed: number;
  results: OpenCodeImportItem[];
  directory?: string;
  project?: { id?: string | null; directory: string } | null;
  model?: string;
  elapsedMs?: number;
}

export interface OpenCodeImportDoneEvent extends OpenCodeImportSummary {
  type: 'done';
}

export type OpenCodeImportEvent =
  | OpenCodeImportStartEvent
  | OpenCodeImportItemEvent
  | OpenCodeImportDoneEvent;

export interface OpenCodeImportRequest {
  root: string;
  directory: string;
  model?: string;
  sessionIds?: string[];
}

export type ExportKind = 'session' | 'all' | 'selected';

export interface ExportProgress {
  done: number;
  total: number;
  current: string;
}

export interface ExportDialogState {
  kind: ExportKind;
  rootId: string;
  sessionId: string | null;
  sessionIds: string[] | null;
  title: string;
  count: number;
  loading: boolean;
  error: string;
  status: OpenCodeStatus | null;
  directory: string;
  model: string;
  busy: boolean;
  progress: ExportProgress | null;
  items: OpenCodeImportItemEvent[];
  result: OpenCodeImportDoneEvent | OpenCodeImportSummary | null;
}

export type Route =
  | { name: 'boot' }
  | { name: 'home'; rootId: string | null }
  | {
      name: 'session';
      rootId: string;
      sessionId: string;
      at: string | null;
      tool: string | null;
    }
  | { name: 'memory'; rootId: string; file: string }
  | { name: 'search'; q: string; scope: string };

export type SessionRoute = Extract<Route, { name: 'session' }>;
