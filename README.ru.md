<p align="center">
	<img src="src/client/src/assets/logo.svg" width="96" height="96" alt="Логотип проекта: логотип Claude Code внутри лупы" />
</p>

<h2 align="center">Просмотр сессий Claude Code</h2>

<p align="center">
	Локальный веб-просмотрщик архивов сессий Claude Code.
</p>

<p align="center">
	Русский · <a href="README.md">English</a>
</p>

Локальный веб-интерфейс для чтения архивов сессий Claude Code: `.jsonl`-транскриптов, файлов `tool-results/` и заметок `memory/*.md`. Сервер работает на Node.js с встроенным `node:http` и без runtime-зависимостей; клиент собран на Vue 3 + Vite + TypeScript. Все данные читаются с диска в режиме только для чтения — без CDN и внешних запросов.

По умолчанию просмотрщик открывает архивы `~/Downloads/claude-backup-1` и `~/Downloads/claude-backup-2` (также проверяется `~/Download`). Если этих каталогов нет, передайте свои каталоги с архивами.

## Быстрый старт

Требуется Node.js 22.22.2+, 24.15+ или 26+.

```bash
npm install
npm start
```

`npm start` собирает клиент и сервер и запускает приложение на **http://127.0.0.1:4173**.

### Свои каталоги и порт

```bash
node server.js ~/backups/archive-1 ~/backups/archive-2
node server.js --port 8080 ~/backups/archive-1
node server.js --host 0.0.0.0 --port 4173 ~/backups/archive-1
```

Без аргументов сервер берёт `TRANSCRIPT_ROOTS` (пути через `:`), а если переменная не задана — стандартные каталоги. Другие переменные окружения: `PORT`, `HOST`.

### Разработка

```bash
npm run dev:api   # API-сервер на http://127.0.0.1:4173 (tsx watch)
npm run dev       # Vite dev-сервер на http://127.0.0.1:5173 (проксирует /api)
npm run build     # типы, сборка клиента в public/ и сервера в dist/server/
npm run typecheck # только проверка типов
npm run format    # форматирование Prettier
```

Серверный код написан на TypeScript и компилируется в `dist/server/`. `npm run export:opencode` собирает его автоматически; для прямого запуска `node server.js` или `node export-opencode.js` нужна сборка.

## Что умеет

- **Обзор хранилища** — количество сессий, запросов/ответов, вызовов инструментов, суммарная стоимость, период и размер архивов; карточки всех сессий и файлов памяти.
- **Список сессий** — сайдбар с заголовком, датой, числом сообщений и стоимостью; живой фильтр по названию, первому запросу или ветке.
- **Просмотр сессии** — диалог в хронологическом порядке: Markdown, свёрнутые размышления, карточки инструментов (`Bash`, диф `Edit`, `Write`, `Read`, `AskUserQuestion`, `ExitPlanMode` и др.), статус успеха/ошибки, вложения с просмотром во весь экран, ссылки на полный вывод в `tool-results/`, разделители дней, отметки сжатия контекста и исходный `.jsonl`.
- **Поиск по тексту** — по сообщениям, размышлениям, аргументам и результатам инструментов в одном или всех хранилищах; результаты сгруппированы по сессиям с подсветкой совпадений.
- **Память проекта** — просмотр `memory/*.md` с работающими ссылками между файлами.
- **Экспорт в OpenCode** — импорт одной, нескольких или всех сессий в существующий проект OpenCode: чекбоксы выбора, окно экспорта, прогресс по сессиям, пропуск уже импортированных и скачивание JSON для одиночной сессии.
- **Интерфейс** — тёмная и светлая тема, адаптивная вёрстка для телефона, `/` фокусирует поиск, `Esc` закрывает окна, обновление архива без перезапуска сервера.

## Скриншоты

| | |
|---|---|
| ![Обзор хранилища](.docs/screenshots/overview.png) Обзор | ![Сессия](.docs/screenshots/session.png) Сессия |
| ![Поиск](.docs/screenshots/search.png) Поиск | ![Память](.docs/screenshots/memory.png) Память |
| ![Экспорт в OpenCode](.docs/screenshots/export.png) Экспорт в OpenCode | ![Результат экспорта](.docs/screenshots/export-result-all.png) Импорт всех сессий |
| ![Выбор сессий](.docs/screenshots/selection.png) Выбор сессий для экспорта | ![Экспорт выбранных](.docs/screenshots/export-selected.png) Экспорт выбранных сессий |
| ![Мобильная версия](.docs/screenshots/mobile.png) Мобильная версия | |

## Экспорт в OpenCode

Нужен OpenCode CLI: `opencode` в `PATH`, `~/.opencode/bin/opencode` или путь в `OPENCODE_BIN`. Экспорт доступен в веб-интерфейсе (кнопки «В OpenCode» / «Экспортировать все в OpenCode») и из терминала:

```bash
# посмотреть, какие сессии будут экспортированы, и сохранить JSON без импорта
npm run export:opencode -- --root claude-backup-2 --dry-run --out ./export

# импортировать все сессии хранилища в существующий проект OpenCode
npm run export:opencode -- --root claude-backup-2 --directory ~/Projects/my-app

# одна или несколько сессий (полный id или префикс, через запятую или повтором --session)
node export-opencode.js --session 052a0e23
node export-opencode.js --session 052a0e23,fb12f5a5 --dry-run --out ./export

# другая модель для продолжения сессий (по умолчанию opencode-go/deepseek-v4.1-flash#max)
node export-opencode.js --root claude-backup-1 --model opencode-go/claude-haiku-5-5#max
```

Опции: `--root <id|all>`, `--session <id[,id]>` (можно повторять), `--directory <путь>`, `--model <provider/model#variant>`, `--dry-run`, `--out <каталог>`, `--json`, `--help`. Без `--directory` проект определяется автоматически по `cwd` сессий и списку проектов OpenCode (`opencode api get /api/project`).

Как устроен импорт:

- Транскрипт конвертируется в родной формат OpenCode V2: сообщения `user`, шаги `assistant` с блоками `reasoning` / `text` / `tool`, служебные `synthetic` и завершающий `idle`.
- Инструменты Claude Code мапятся на инструменты OpenCode (`Bash → shell`, `Read → read`, `Write → write`, `Edit → edit`, `Glob → glob`, `Grep → grep`, `WebFetch → webfetch`, `WebSearch → websearch`, `AskUserQuestion → question`, `Skill → skill`), остальные сохраняются как универсальные вызовы. Изображения и PDF из результатов встраиваются, вложения пользователя переносятся пометками `[Вложение: …]`.
- Импорт идёт через `opencode session import <файл> --directory <каталог>`: существующие сессии OpenCode не затрагиваются, у импортируемых детерминированные ID (`ses_…`), поэтому повторный экспорт пропускает уже добавленные. Импорт всех сессий идёт от старых к новым.

Переменные окружения: `OPENCODE_BIN` — путь к CLI, `OPENCODE_MODEL` / `OPENCODE_IMPORT_MODEL` — модель по умолчанию, `OPENCODE_IMPORT_STANDALONE=1` — запускать `session import` с `--standalone`.

### API

| Метод и путь | Назначение |
|---|---|
| `GET /api/state` | список хранилищ и хранилище по умолчанию |
| `GET /api/roots/:root/sessions` | метаданные сессий и файлы памяти (`?refresh=1` — пересканировать) |
| `GET /api/roots/:root/sessions/:id` | разобранная сессия: `meta` + `items` |
| `GET /api/roots/:root/sessions/:id/media/:mediaId` | изображение/документ из сообщения или результата |
| `GET /api/roots/:root/sessions/:id/raw` | исходный `.jsonl` |
| `GET /api/roots/:root/sessions/:id/toolfile/:name` | файл из `tool-results/` |
| `GET /api/search?q=...&scope=all\|:root` | полнотекстовый поиск |
| `POST /api/refresh` | пересканировать все хранилища |
| `GET /api/opencode/status?root=...&session=...&sessions=id1,id2` | доступность OpenCode CLI, список проектов, предлагаемый каталог и модель |
| `POST /api/opencode/import?stream=1` | импорт сессий в проект OpenCode; NDJSON-события `start` / `item` / `done` |
| `GET /api/roots/:root/sessions/:id/opencode` | скачать сконвертированный JSON для `opencode session import` |

## Структура проекта

```
src/server/         HTTP-сервер и REST API, хранилище архивов, экспорт и конвертер OpenCode
src/client/         клиент Vue 3: components/, composables/, utils/, markdown.ts, styles.css
server.js           точка входа сервера (запускает dist/server/server.js)
export-opencode.js  точка входа CLI-экспорта (запускает dist/server/export-opencode.js)
public/             собранный клиент (генерируется vite build)
dist/server/        скомпилированный сервер (генерируется tsc)
test/               тесты Vitest
```

## Безопасность и ограничения

- По умолчанию сервер слушает только `127.0.0.1`. В архивах могут быть чувствительные данные — не открывайте доступ наружу без необходимости (`--host 0.0.0.0`).
- Доступны только каталоги, переданные серверу при запуске; пути внутри хранилищ проверяются на выход за пределы каталога.
- Служебный шум (напоминания о токенах, снапшоты окружения, API-запросы, `queue-operation` и т.п.) в ленту не попадает; полный исходник доступен по кнопке `.jsonl` в шапке сессии.
- Экспорт в OpenCode изменяет базу OpenCode (добавляет сессии через официальный CLI). Существующие сессии не затрагиваются, повторный экспорт пропускает уже добавленные. Перед первым импортом разумно сохранить копию `~/.local/share/opencode/opencode.db`.

## Тесты

```bash
npm test
```

Запускает набор Vitest: парсинг, поиск, HTTP API, рендер Markdown, конвертация Claude → OpenCode, потоковый импорт через подменный CLI, клиентские утилиты и компоненты, точки входа и сценарии приложения. Клиент и сервер собираются автоматически перед запуском тестов.

## Лицензия

Проект распространяется по лицензии [MIT](LICENSE).
