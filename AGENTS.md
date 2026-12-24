# AGENTS.md

Локальный веб-просмотрщик архивов сессий Claude Code (`.jsonl`) в режиме только для чтения с экспортом в формат OpenCode V2. Сервер — ESM (`node:http`) без runtime-зависимостей, проект требует Node.js 22.22.2+, 24.15+ или 26+; клиент — Vue 3 + Vite + TypeScript (только Composition API, `<script setup>`, общая логика в composables), сборка в `public/`. Тесты — Vitest. Текст интерфейса, справка/ошибки CLI и `README.ru.md` — на русском; новые пользовательские строки пишите по-русски. Основной `README.md` — на английском.

## Команды

- `npm install` — установка зависимостей клиента и инструментов сборки/тестов
- `npm start` — сборка клиента и сервера (`prestart`) и сервер на `http://127.0.0.1:4173` (`PORT`, `HOST`, `TRANSCRIPT_ROOTS`; позиционные каталоги архивов переопределяют значения по умолчанию)
- `npm run dev` — Vite dev-сервер на `http://127.0.0.1:5173` с проксированием `/api` на `http://127.0.0.1:4173`
- `npm run dev:api` — API-сервер на `http://127.0.0.1:4173` для разработки с `npm run dev` (`tsx watch src/server/server.ts`)
- `npm run build` — проверка типов (`vue-tsc --noEmit`, `tsc --noEmit`), сборка клиента в `public/` и компиляция сервера в `dist/server/`
- `npm run build:server` — только компиляция серверного TypeScript в `dist/server/`
- `npm run typecheck` — только проверка типов TypeScript/Vue (клиент, тесты, сервер)
- `npm run format` — форматирование кода Prettier (правила в `.prettierrc.json`)
- `npm run format:check` — проверка форматирования без изменений
- `npm test` — сборка клиента и сервера (`pretest`) и весь набор тестов через `vitest run`
- `npx vitest run test/store.test.ts` — один файл тестов
- `npx vitest run test/store.test.ts -t "search finds"` — один тест
- `npm run export:opencode -- --root all --dry-run --out ./export` — конвертация сессий без вызова OpenCode (`--help` покажет все опции)

## Структура

- `src/server/` — весь серверный код на TypeScript и CLI-экспорт; `server.js` и `export-opencode.js` в корне — тонкие JS-точки входа для `npm start` / `npm run export:opencode`, запускающие скомпилированный `dist/server/*.js`.
- `src/server/server.ts` — HTTP-сервер, REST API, статика из `public/`. Экспортирует `createServer(store)`, `parseArgs` и `main()`; `main()` запускается при прямом вызове файла или из корневой точки входа `server.js`. Потоковый импорт (`POST /api/opencode/import?stream=1`) отдаёт NDJSON-события `start` / `item` / `done`.
- `src/server/store.ts` — сканирование архивов, парсинг `.jsonl`, поиск, разрешение media/toolfile, кэш сессий. ID хранилищ — это слагизованные имена каталогов (`-2` при совпадении); в URL API используются ID, а не пути.
- `src/server/opencode-format.ts` — чистый конвертер транскрипта Claude в payload OpenCode V2. ID сессий детерминированы (`openCodeSessionId(rootId, sessionId)` → `ses_…`), поэтому повторный импорт идемпотентен (ответ «Session already exists» считается статусом `exists`, а не ошибкой). Модель по умолчанию — `opencode-go/deepseek-v4.1-flash#max`.
- `src/server/opencode-cli.ts` — ищет `opencode` (`OPENCODE_BIN`, `PATH`, `~/.opencode/bin/opencode`), получает проекты через `opencode api get /api/project`, импортирует через `opencode session import <tmpfile> --directory <dir>` (`--standalone` при `OPENCODE_IMPORT_STANDALONE=1`). `detectOpenCode` кэширует результат на 15 с по ключу `OPENCODE_BIN|PATH`; при изменении окружения в тестах передавайте `{force:true}`.
- `src/server/export-opencode.ts` — CLI-экспорт, переиспользующий те же модули; экспорт всех сессий идёт от старых к новым и завершается с ненулевым кодом, если какая-то сессия не удалась.
- `src/client/` — исходники клиента Vue 3 + TypeScript: `index.html`, `src/App.vue` (тонкая оболочка, hash-роутинг вынесен в `useAppNavigation`), `src/components/` (все компоненты только Composition API, сгруппированы по доменам: `ui/`, `layout/`, `home/`, `memory/`, `session/`, `search/`, `export/`), `src/composables/` (состояние и общая логика: навигация, данные, роутер, выбор, поиск, экспорт, темы, хоткеи), `src/types.ts` (типы API), `src/utils/` (форматирование, утилиты инструментов, буфер обмена, ссылки памяти), `src/markdown.ts` (рендер Markdown, импортируется и браузером, и `test/markdown.test.ts`, поэтому не должен использовать встроенные модули Node), `src/styles.css`.
- `vite.config.ts` — корень `src/client/`, сборка в `public/`, прокси `/api` для dev-сервера на `127.0.0.1:$PORT` (по умолчанию 4173). `vitest.config.ts` — конфигурация Vitest с проектами `node` и `dom` (jsdom).
- `tsconfig.json` — строгая проверка типов клиента; `tsconfig.node.json` — проверка тестов и конфигов; `tsconfig.server.json` — строгая проверка и компиляция серверного TypeScript в `dist/server/` (та же версия TypeScript, что и у клиента, `tsx` используется только для dev watch). `npm run typecheck` проверяет все три конфига.
- `public/` и `dist/` — сгенерированные сборки клиента и сервера (в `.gitignore`); не редактировать вручную, собирать через `npm run build`. `public/` нужна серверу для статики.
- `test/` — тесты Vitest с самодостаточными временными фикстурами. Интеграция с OpenCode тестируется через подменный скрипт, заданный в `OPENCODE_BIN`, в `test/opencode-api.test.ts`; тесты не должны зависеть от реального `opencode` или реальных архивов в `~/Downloads`.

## Ограничения и подводные камни

- Архивы строго только для чтения. Доступны только каталоги архивов, заданные при запуске; сохраняйте проверки выхода за пределы каталога для всех путей, производных от пользовательского ввода и сессий.
- Сервер по умолчанию слушает `127.0.0.1` и завершается с кодом 1, если не найден ни один существующий каталог архивов.
- Выбор модели: `--model` из запроса/CLI > `OPENCODE_MODEL` > `OPENCODE_IMPORT_MODEL` > модель по умолчанию.
- Клиент: компоненты только в Composition API (`<script setup lang="ts">`), общую логику выносите в composables, типизируйте props/ответы API. После изменений клиента должны проходить `npm run typecheck` и `npm test`.
- Полная таблица API, переменные окружения и поведение экспорта — в `README.md` (русская версия — `README.ru.md`).

## Обязательное код-ревью

После завершения любой задачи, которая изменяет код или конфигурационные файлы (и до того как сообщить пользователю о готовности), ты обязан:

1. Вызвать субагента `reviewer` для проверки внесённых изменений.
2. Если `reviewer` нашёл замечания уровня **Critical** или **Warning**, исправить их самостоятельно и кратко указать, что было исправлено.
3. В финальном ответе пользователю всегда прикладывать краткий итог ревью (замечаний нет / что исправлено / оставшиеся `Suggestion`).

Не пропускай этот шаг, если задача затрагивала код. Исключение — чисто справочные вопросы, где файлы не менялись.
