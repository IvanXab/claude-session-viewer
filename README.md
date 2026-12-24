<p align="center">
	<img src="src/client/src/assets/logo.svg" width="96" height="96" alt="Project logo: Claude Code logo inside a magnifying glass" />
</p>

<h2 align="center">Claude Code Session Viewer</h2>

<p align="center">
	Local web viewer for Claude Code session archives.
</p>

<p align="center">
	English · <a href="README.ru.md">Русский</a>
</p>

A local, read-only web interface for Claude Code session archives: `.jsonl` transcripts, `tool-results/` files and `memory/*.md` notes. The server runs on Node.js with the built-in `node:http` and has no runtime dependencies; the client is built with Vue 3 + Vite + TypeScript. All data is read from disk — no CDNs or external requests.

By default the viewer opens `~/Downloads/claude-backup-1` and `~/Downloads/claude-backup-2` (also checked in `~/Download`). If these directories are missing, pass any archive directories of your own.

## Quick start

Requires Node.js 22.22.2+, 24.15+ or 26+.

```bash
npm install
npm start
```

`npm start` builds the client and server, then starts the app at **http://127.0.0.1:4173**.

### Custom directories and port

```bash
node server.js ~/backups/archive-1 ~/backups/archive-2
node server.js --port 8080 ~/backups/archive-1
node server.js --host 0.0.0.0 --port 4173 ~/backups/archive-1
```

Without arguments the server reads `TRANSCRIPT_ROOTS` (paths separated by `:`), falling back to the default directories. Other environment variables: `PORT`, `HOST`.

### Development

```bash
npm run dev:api   # API server on http://127.0.0.1:4173 (tsx watch)
npm run dev       # Vite dev server on http://127.0.0.1:5173 (proxies /api)
npm run build     # type-check, build client into public/ and server into dist/server/
npm run typecheck # type-check only
npm run format    # format code with Prettier
```

Server code is written in TypeScript and compiled to `dist/server/`. `npm run export:opencode` builds it automatically; running `node server.js` or `node export-opencode.js` directly requires a build.

## Features

- **Archive overview** — session counts, requests/responses, tool calls, total cost, period and archive size; cards for all sessions and memory files.
- **Session list** — sidebar with title, date, message count and cost; live filter by title, first prompt or branch.
- **Session viewer** — chronological dialogue with Markdown, collapsible reasoning, tool cards (`Bash`, `Edit` diff, `Write`, `Read`, `AskUserQuestion`, `ExitPlanMode`, etc.), success/error status, attachments with fullscreen preview, links to full `tool-results/` output, day separators, compaction markers and the source `.jsonl`.
- **Full-text search** — searches messages, reasoning, tool arguments and results across one or all archives; results are grouped by session with match highlighting.
- **Project memory** — view `memory/*.md` with working links between files.
- **Export to OpenCode** — import one, several or all sessions into an existing OpenCode project: selection checkboxes, export dialog, per-session progress, duplicate skipping and JSON download for a single session.
- **Interface** — dark/light themes, responsive mobile layout, `/` focuses search, `Esc` closes overlays, archive refresh without restarting the server.

## Screenshots

| | |
|---|---|
| ![Archive overview](.docs/screenshots/overview.png) Overview | ![Session](.docs/screenshots/session.png) Session |
| ![Search](.docs/screenshots/search.png) Search | ![Memory](.docs/screenshots/memory.png) Memory |
| ![Export to OpenCode](.docs/screenshots/export.png) Export to OpenCode | ![Export result](.docs/screenshots/export-result-all.png) Import all sessions |
| ![Session selection](.docs/screenshots/selection.png) Select sessions for export | ![Export selected](.docs/screenshots/export-selected.png) Export selected sessions |
| ![Mobile version](.docs/screenshots/mobile.png) Mobile version | |

## Export to OpenCode

Requires the OpenCode CLI: `opencode` in `PATH`, `~/.opencode/bin/opencode`, or a path in `OPENCODE_BIN`. Export is available in the web interface ("To OpenCode" / "Export all to OpenCode" buttons) and from the terminal:

```bash
# preview which sessions will be exported and save JSON without importing
npm run export:opencode -- --root claude-backup-2 --dry-run --out ./export

# import all sessions of an archive into an existing OpenCode project
npm run export:opencode -- --root claude-backup-2 --directory ~/Projects/my-app

# one or several sessions (full id or prefix, comma-separated or by repeating --session)
node export-opencode.js --session 052a0e23
node export-opencode.js --session 052a0e23,fb12f5a5 --dry-run --out ./export

# another model for continuing sessions (default: opencode-go/deepseek-v4.1-flash#max)
node export-opencode.js --root claude-backup-1 --model opencode-go/claude-haiku-5-5#max
```

Options: `--root <id|all>`, `--session <id[,id]>` (repeatable), `--directory <path>`, `--model <provider/model#variant>`, `--dry-run`, `--out <dir>`, `--json`, `--help`. Without `--directory`, the project is detected automatically from the sessions' `cwd` and the OpenCode project list (`opencode api get /api/project`).

How import works:

- The transcript is converted to the native OpenCode V2 format: `user` messages, `assistant` steps with `reasoning` / `text` / `tool` blocks, `synthetic` entries and a final `idle`.
- Claude Code tools are mapped to OpenCode tools (`Bash → shell`, `Read → read`, `Write → write`, `Edit → edit`, `Glob → glob`, `Grep → grep`, `WebFetch → webfetch`, `WebSearch → websearch`, `AskUserQuestion → question`, `Skill → skill`); the rest are preserved as generic calls. Images and PDFs from tool results are embedded, and user attachments become `[Вложение: …]` markers.
- Import runs through `opencode session import <file> --directory <dir>`: existing OpenCode sessions stay untouched, imported sessions get deterministic IDs (`ses_…`), so repeated exports skip sessions that already exist. All-session import goes from oldest to newest.

Environment variables: `OPENCODE_BIN` — CLI path, `OPENCODE_MODEL` / `OPENCODE_IMPORT_MODEL` — default model, `OPENCODE_IMPORT_STANDALONE=1` — run `session import` with `--standalone`.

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
| `GET /api/opencode/status?root=...&session=...&sessions=id1,id2` | OpenCode CLI availability, project list, suggested directory and model |
| `POST /api/opencode/import?stream=1` | import sessions into an OpenCode project; NDJSON events `start` / `item` / `done` |
| `GET /api/roots/:root/sessions/:id/opencode` | download converted JSON for `opencode session import` |

## Project structure

```
src/server/         HTTP server and REST API, archive storage, OpenCode export and converter
src/client/         Vue 3 client: components/, composables/, utils/, markdown.ts, styles.css
server.js           server entry point (runs dist/server/server.js)
export-opencode.js  CLI export entry point (runs dist/server/export-opencode.js)
public/             built client (generated by vite build)
dist/server/        compiled server (generated by tsc)
test/               Vitest tests
```

## Security and limitations

- By default the server listens only on `127.0.0.1`. Archives may contain sensitive data — do not expose access externally unless necessary (`--host 0.0.0.0`).
- Only the directories passed to the server at startup are accessible; paths inside archives are checked for escaping outside the directory.
- Technical noise (token reminders, environment snapshots, API requests, `queue-operation`, etc.) is not included in the feed; the full source is available via the `.jsonl` button in the session header.
- Export to OpenCode modifies the OpenCode database (adds sessions through its official CLI). Existing sessions are not affected; repeated exports skip already added sessions. Before the first import, consider backing up `~/.local/share/opencode/opencode.db`.

## Tests

```bash
npm test
```

Runs the Vitest suite covering parsing, search, HTTP API, Markdown rendering, Claude → OpenCode conversion, streaming import via a mock CLI, client utilities and components, entry points and app scenarios. Client and server are built automatically before the tests.

## License

This project is licensed under the [MIT License](LICENSE).
