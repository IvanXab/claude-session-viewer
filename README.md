<p align="center">
	<img src="src/client/src/assets/logo.svg" width="96" height="96" alt="Project logo: Claude Code logo inside a magnifying glass" />
</p>

<h2 align="center">Claude Code Session Viewer</h1>

<p align="center">
	Local web viewer for Claude Code session archives.
</p>

<p align="center">
	English · <a href="README.ru.md">Русский</a>
</p>

A local web interface for reading Claude Code session archives: `.jsonl` transcripts, nested `tool-results/` files and `memory/*.md` notes. By default it opens the archives `~/Downloads/legalcrm-backup-1` and `~/Downloads/legalcrm-backup-2` (if they are missing, you can pass any directories of your own).

The server is written in Node.js using the built-in `node:http` with no external dependencies; the client is built with Vue 3 + Vite + TypeScript (Composition API). No CDNs or external requests — all data is read from disk in read-only mode.

## Quick start

```bash
cd ~/Projects/IvanXab/importer-session
npm install
npm start
```

`npm start` builds the client into `public/`, compiles the server into `dist/server/` and starts the server. Open in your browser: **http://127.0.0.1:4173**

Requires Node.js 20.19+ (tested on Node 24).

### Client development

```bash
npm run dev:api   # API server on http://127.0.0.1:4173 with tsx watch (restarts on changes)
npm run dev       # Vite dev server on http://127.0.0.1:5173 (proxies /api to 127.0.0.1:4173 or $PORT)
npm run build     # type-check (client, tests, server), build client into public/ and server into dist/server/
npm run typecheck # type-check only (vue-tsc and tsc)
npm run format    # format code with Prettier
```

The server code is written in TypeScript and compiled into `dist/server/` with `tsc` (`npm run build:server`). Running `node server.js` or `node export-opencode.js` directly requires the server to be built; `npm run export:opencode` builds it automatically.

### Custom directories and port

```bash
node server.js ~/Downloads/legalcrm-backup-1 ~/Downloads/legalcrm-backup-2
node server.js --port 8080 ~/some/other-backup
node server.js --host 0.0.0.0 --port 4173 ~/backups/crm
```

Environment variables: `PORT`, `HOST`, `TRANSCRIPT_ROOTS` (multiple paths separated by `:`).

With no arguments, the server uses `TRANSCRIPT_ROOTS`; if it is not set, it uses the existing directories from this list:

- `~/Downloads/legalcrm-backup-1`
- `~/Downloads/legalcrm-backup-2`
- `~/Download/legalcrm-backup-1`
- `~/Download/legalcrm-backup-2`

## Features

- **Archive overview** — session counts, requests/responses, tool calls, total cost, period and archive size; cards for all sessions and memory files.
- **Session list in the sidebar** — title (user-defined or generated), date, message count, cost; live filter by title/first prompt/branch.
- **Session viewer** — dialogue in chronological order:
	- user messages (including pasted images and documents) and Claude responses with Markdown rendering (headings, lists, tables, quotes, code blocks with a copy button);
	- collapsible reasoning blocks (can hide all at once or expand individual ones);
	- tool call cards: `Bash` (command + output), `Edit` (before/after diff), `Write` and `Read` (file and content), `AskUserQuestion` (questions and options), `ExitPlanMode` (plan) and others — with lazy rendering of content;
	- status of each call (success/error), attachment badge (screenshots and other files from results) with fullscreen preview;
	- a "Full output" link for large results saved by Claude Code in `tool-results/` (if the file is present in the archive);
	- day separators, context compaction markers, local commands;
	- "Expand/Collapse tools", "Reasoning" buttons, and a link to the source `.jsonl`.
- **Full-text search** (Enter in the sidebar field) — searches messages, reasoning, tool arguments and their results across all sessions of the selected archive or all archives at once. Results are grouped by session; clicking opens the desired session and highlights the match (the tool card is expanded automatically).
- **Project memory** — view `memory/*.md` with Markdown rendering; links between memory files work.
- **Export to OpenCode** — transfers selected sessions (one, several or all) into an existing OpenCode project alongside the sessions already there:
	- **session selection**: checkboxes on session cards and in the sidebar list, "Select all / Clear selection" buttons; when sessions are selected, a "Selected: N of M" bar appears at the bottom with an "Export selected (N)" button; the selection is preserved when navigating between sessions and reset when switching archives;
	- an **"To OpenCode"** button in the session header (export a single session) and **"Export all to OpenCode"** on the archive overview;
	- the export dialog automatically fills in the detected OpenCode project (based on the `cwd` of the selected sessions); you can choose another one from the list or enter a path manually; a model for continuing can be set if needed;
	- import goes through the official `opencode session import` CLI, so other sessions in the project are not modified; re-exporting skips sessions that have already been added (sessions have deterministic IDs `ses_…`);
	- per-session progress and a summary are shown: added / already existed / errors; after a successful export, the selected sessions are cleared from the selection;
	- for a single session, a "Download .json" button (OpenCode export format) is available without importing.
- **Dark and light themes**, responsive layout for phones (slide-out menu), `/` hotkey focuses search, `Esc` closes the image/menu.
- **Archive refresh** — the ↻ button in the sidebar rescans the directories without restarting the server.

## Screenshots

| | |
|---|---|
| ![Archive overview](.docs/screenshots/overview.png) Overview | ![Session](.docs/screenshots/session.png) Session |
| ![Search](.docs/screenshots/search.png) Search | ![Memory](.docs/screenshots/memory.png) Memory |
| ![Export to OpenCode](.docs/screenshots/export.png) Export to OpenCode | ![Export result](.docs/screenshots/export-result-all.png) Import all sessions |
| ![Session selection](.docs/screenshots/selection.png) Select sessions for export | ![Export selected](.docs/screenshots/export-selected.png) Export selected sessions |
| ![Mobile version](.docs/screenshots/mobile.png) Mobile version | |

## Export to OpenCode

Requires the OpenCode CLI to be installed (`opencode` in `PATH`, in `~/.opencode/bin/opencode`, or a path in the `OPENCODE_BIN` variable). Export is invoked from the web interface ("To OpenCode" / "Export all to OpenCode" buttons) or from the terminal:

```bash
# preview which sessions will be exported and save JSON without importing
npm run export:opencode -- --root legalcrm-backup-2 --dry-run --out ./export

# import all sessions of an archive into an existing OpenCode project
npm run export:opencode -- --root legalcrm-backup-2 --directory ~/Projects/Everyteka/legalcrm

# one or several sessions (full id or prefix, comma-separated or by repeating --session)
node export-opencode.js --session 052a0e23
node export-opencode.js --session 052a0e23,fb12f5a5 --dry-run --out ./export

# a different model for continuing sessions (default: opencode-go/deepseek-v4.1-flash#max)
node export-opencode.js --root legalcrm-backup-1 --model opencode-go/claude-haiku-5-5#max
```

Options: `--root <id|all>`, `--session <id[,id]>` (can be repeated), `--directory <path>`, `--model <provider/model#variant>`, `--dry-run`, `--out <dir>`, `--json`, `--help`. Without `--directory`, the project is detected automatically from the sessions' `cwd` and the OpenCode project list (`opencode api get /api/project`). You can pick an arbitrary set of sessions with the mouse in the web interface: check the boxes on cards or in the sidebar and click "Export selected".

What happens during import:

- the transcript is converted to the native OpenCode V2 format: `user` messages, `assistant` steps with `reasoning` / `text` / `tool` blocks, `synthetic` entries (context compaction, local commands) and a final `idle`;
- Claude Code tools are mapped to OpenCode tools: `Bash → shell`, `Read → read`, `Write → write`, `Edit → edit`, `Glob → glob`, `Grep → grep`, `WebFetch → webfetch`, `WebSearch → websearch`, `AskUserQuestion → question`, `Skill → skill`; the rest (`ExitPlanMode`, `ToolSearch`, `DesignSync`, `Artifact`, …) are preserved as generic calls with the original input and result;
- images and PDFs from tool results are embedded in the output as files (`data:` URI); user message attachments are transferred as text markers `[Attachment: …]`;
- the call goes through `opencode session import <file> --directory <dir>` into the selected project: existing OpenCode sessions remain untouched; imported sessions have deterministic IDs (`ses_…`), so re-running for the same archives produces no duplicates and reports "already existed";
- importing all sessions goes from oldest to newest so that in the OpenCode list (sorted by update time) new sessions end up on top; the export dialog shows progress by session count.

Environment variables: `OPENCODE_BIN` — path to the CLI, `OPENCODE_MODEL` / `OPENCODE_IMPORT_MODEL` — default model, `OPENCODE_IMPORT_STANDALONE=1` — run `session import` with `--standalone` (private server, useful for isolated tests).

### API

| Method and path | Purpose |
|---|---|
| `GET /api/state` | list of archives and the default archive |
| `GET /api/roots/:root/sessions` | session metadata and memory files (`?refresh=1` — rescan) |
| `GET /api/roots/:root/sessions/:id` | parsed session: `meta` + `items` |
| `GET /api/roots/:root/sessions/:id/media/:mediaId` | image/document from a message or result |
| `GET /api/roots/:root/sessions/:id/raw` | source `.jsonl` |
| `GET /api/roots/:root/sessions/:id/toolfile/:name` | file from `tool-results/` |
| `GET /api/search?q=...&scope=all\|:root` | full-text search |
| `POST /api/refresh` | rescan all archives |
| `GET /api/opencode/status?root=...&session=...&sessions=id1,id2` | OpenCode CLI availability, its project list, suggested directory (from cwd of selected sessions) and model |
| `POST /api/opencode/import?stream=1` | import selected (or all) sessions into an OpenCode project; event stream `start` / `item` / `done` (NDJSON) |
| `GET /api/roots/:root/sessions/:id/opencode` | download converted JSON for `opencode session import` |

## Project structure

```
server.js                  server entry point (runs dist/server/server.js)
export-opencode.js         CLI export entry point (runs dist/server/export-opencode.js)
src/server/server.ts       HTTP server and REST API (no runtime dependencies)
src/server/export-opencode.ts CLI export of sessions to OpenCode / JSON files
src/server/store.ts        archive scanning, .jsonl parsing, search
src/server/opencode-format.ts Claude Code transcript → OpenCode V2 format converter
src/server/opencode-cli.ts finding OpenCode CLI and projects, running session import
tsconfig.server.json       compiles server TypeScript into dist/server
dist/server/               compiled server JS (generated by tsc)
src/client/index.html          Vite HTML shell
src/client/src/App.vue         root component and hash routing
src/client/src/components/     Vue components: ui/, layout/, home/, memory/, session/, search/, export/
src/client/src/composables/    shared composables (navigation, data, selection, search, export…)
src/client/src/utils/          formatting, tool utilities, clipboard, memory links
src/client/src/markdown.ts     safe Markdown renderer
src/client/src/styles.css      styles (dark/light themes, responsive; component styles live in their <style scoped>)
src/client/src/assets/logo.svg project logo (favicon, interface, README)
public/                    built client (generated by vite build)
test/                      Vitest tests (parser, search, API, Markdown, client, export, entry points)
```

## Security and limitations

- By default the server listens only on `127.0.0.1`. Archives may contain sensitive data — do not expose access externally unless necessary (`--host 0.0.0.0`).
- Only the directories passed to the server at startup are accessible; paths inside archives are checked for escaping outside the directory.
- Technical noise (token reminders, environment snapshots, API requests, `queue-operation`, etc.) is not included in the feed; the full source is always available via the `.jsonl` button in the session header.
- Large tool results that Claude Code saved in `tool-results/` on the original machine are searched and shown within the preview from the transcript; the full file is opened if it is present in the archive.
- Export to OpenCode modifies the OpenCode database (adds sessions through its official CLI). Existing sessions are not affected; re-exporting the same archives skips already added sessions. If you are importing for the first time, it is reasonable to keep a backup of `~/.local/share/opencode/opencode.db`.
- Text, reasoning, tool calls with output and attachments from tool results are transferred to OpenCode; user message attachments are preserved as text markers. Claude Code technical attachments (reminders, environment snapshots, etc.) are not exported.

## Tests

```bash
npm test
```

34 Vitest tests: parser and archive search, HTTP API, Markdown rendering, conversion to OpenCode format, streaming import via a mock CLI (real OpenCode is not modified during tests), client utilities, Vue components, application integration scenarios, and smoke tests for root entry points and starting from `dist/server`. The client and server are built before running tests (`pretest`).

## License

This project is licensed under the [MIT License](LICENSE).
