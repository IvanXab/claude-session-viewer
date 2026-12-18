# AGENTS.md

Локальный веб-просмотрщик архивов сессий Claude Code (`.jsonl`) в режиме только для чтения с экспортом в формат OpenCode V2. Без npm-зависимостей; Node 20+ ESM (`node:http`, `node:test`) и ванильные HTML/CSS/JS в браузере. Нет шагов сборки, линтинга, проверки типов или кодогенерации. Текст интерфейса, справка/ошибки CLI и `README.md` — на русском; новые пользовательские строки пишите по-русски.

## Команды

- `npm start` — сервер на `http://127.0.0.1:4173` (`PORT`, `HOST`, `TRANSCRIPT_ROOTS`; позиционные каталоги архивов переопределяют значения по умолчанию)
- `npm test` — весь набор тестов через `node --test`
- `node --test test/store.test.js` — один файл тестов
- `node --test --test-name-pattern "search finds" test/store.test.js` — один тест
- `npm run export:opencode -- --root all --dry-run --out ./export` — конвертация сессий без вызова OpenCode (`--help` покажет все опции)

## Структура

- `server.js` — HTTP-сервер, REST API, статика. Экспортирует `createServer(store)` и `parseArgs`; `main()` запускается только при прямом вызове файла. Потоковый импорт (`POST /api/opencode/import?stream=1`) отдаёт NDJSON-события `start` / `item` / `done`.
- `src/store.js` — сканирование архивов, парсинг `.jsonl`, поиск, разрешение media/toolfile, кэш сессий. ID хранилищ — это слагизованные имена каталогов (`-2` при совпадении); в URL API используются ID, а не пути.
- `src/opencode-format.js` — чистый конвертер транскрипта Claude в payload OpenCode V2. ID сессий детерминированы (`openCodeSessionId(rootId, sessionId)` → `ses_…`), поэтому повторный импорт идемпотентен (ответ «Session already exists» считается статусом `exists`, а не ошибкой). Модель по умолчанию — `opencode-go/deepseek-v4.1-flash#max`.
- `src/opencode-cli.js` — ищет `opencode` (`OPENCODE_BIN`, `PATH`, `~/.opencode/bin/opencode`), получает проекты через `opencode api get /api/project`, импортирует через `opencode session import <tmpfile> --directory <dir>` (`--standalone` при `OPENCODE_IMPORT_STANDALONE=1`). `detectOpenCode` кэширует результат на 15 с по ключу `OPENCODE_BIN|PATH`; при изменении окружения в тестах передавайте `{force:true}`.
- `export-opencode.js` — CLI-экспорт, переиспользующий те же модули; экспорт всех сессий идёт от старых к новым и завершается с ненулевым кодом, если какая-то сессия не удалась.
- `public/` — SPA без сборки с hash-роутингом. `public/markdown.js` импортируется и браузером, и `test/markdown.test.js`, поэтому не должен использовать встроенные модули Node.
- `test/` — тесты `node:test` с самодостаточными временными фикстурами. Интеграция с OpenCode тестируется через подменный скрипт, заданный в `OPENCODE_BIN`, в `test/opencode-api.test.js`; тесты не должны зависеть от реального `opencode` или архивов `~/Downloads/legalcrm-backup-*`.

## Ограничения и подводные камни

- Архивы строго только для чтения. Доступны только каталоги архивов, заданные при запуске; сохраняйте проверки выхода за пределы каталога для всех путей, производных от пользовательского ввода и сессий.
- Сервер по умолчанию слушает `127.0.0.1` и завершается с кодом 1, если не найден ни один существующий каталог архивов.
- Выбор модели: `--model` из запроса/CLI > `OPENCODE_MODEL` > `OPENCODE_IMPORT_MODEL` > модель по умолчанию.
- Полная таблица API, переменные окружения и поведение экспорта — в `README.md`.
