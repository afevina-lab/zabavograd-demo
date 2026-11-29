# Забавоград — единый публичный проект

**Основной репозиторий:** `afevina-lab/zabavograd-demo`. Здесь находятся редакторская библиотека, правила отбора слов, семантический граф, исходники игр, оформление, инструменты и документация. Второй репозиторий **не нужен** для редактирования и сборки. Ветка `main` — источник; `gh-pages` — только публикация сайта [Забавоград](https://afevina-lab.github.io/zabavograd-demo/).

## Единая библиотека — модульное хранение с 27 ноября 2026 года

- `outputs/library-modules/` — единственный редактируемый источник: 2 105 записей, 3 194 отношения и 290 категорий на 29 ноября 2026 года. `editorial/library-source-mode.json` фиксирует канонический режим.
- `library.json`, `semantic-graph.json`, `public/grammar-frames.json`, HTML и SQLite — производные; вручную их не редактировать. Старый `outputs/library-v2.json` удалён, не восстанавливать рядом.
- Сохранять устойчивые ID, смысловые значения, формы, фонетику, веса и проверенные связи с изображениями. Статусы предложений и происхождение сохраняются; это правило не объявляет рабочие предложения редакторских очередей подтверждёнными. Неспорные автоматические данные доступны без обязательного ручного одобрения; явно спорные и отклонённые данные исключаются на уровне соответствующего поля. Игры используют статические ресурсы, без сетевых лингвистических сервисов во время занятия.

История объединения: [отчёт сверки 12 ноября](docs/consolidation-audit-20261112.json), [переход на модульное хранение](docs/LIBRARY_CUTOVER.md). Приватный предшественник не является источником разработки; резервные точки объединения описаны в истории Git и отчётах.

Проверенный игровой выпуск 29 ноября: [d6b857a](https://github.com/afevina-lab/zabavograd-demo/commit/d6b857a919cf63b8c2807f5bef2840dcb48b034c), [успешный выпуск](https://github.com/afevina-lab/zabavograd-demo/actions/runs/46287477642). Реализованные задачи и оставшееся наполнение описаны в [DECISIONS](outputs/DECISIONS.md) и [LEARNING_TASKS](outputs/LEARNING_TASKS.md).

## Как работать дальше

Для точечной работы с библиотекой использовать `npm run library:tool -- find|inspect|select|gaps|inventory` и протоколы [локального инструментария](docs/LIBRARY_TOOLKIT.md) и [удалённых запросов](docs/LIBRARY_REMOTE.md). Правки — пакеты по ID с предварительной проверкой, а не редактирование производных JSON. Веса: 100 / 70 / 50 / 30 / 20 / 10; ноль исключает из базовой выдачи. Не объединять омонимы автоматически.

Для локальной разработки:

```sh
npm install
npm run dev
npm test
npm run check:library
npm run check:design-system
npm run build
npm run library:refresh
```

HTML-просмотр библиотеки генерируется из канонического источника локально (`node scripts/build-library-v2-view.cjs`), не хранится в `main`. Проверенный HTML доступен в [library-index/preview](https://github.com/afevina-lab/zabavograd-demo/tree/library-index/preview) и артефакте `library-index` после успешного запуска. Для актуальности сверять SHA источника. Остальные локальные редакторские HTML не удалены. `scripts/export-library.cjs` формирует игровой JSON. Публикация `gh-pages` собирается из проверенного `main`.

## Архитектура и визуальные решения

Правила работы: [AGENTS.md](AGENTS.md), [outputs/DECISIONS.md](outputs/DECISIONS.md), [outputs/PROJECT.md](outputs/PROJECT.md), [outputs/LIBRARY_EDITOR.md](outputs/LIBRARY_EDITOR.md), [outputs/ASSETS.md](outputs/ASSETS.md), [outputs/VISUAL_SYSTEM.md](outputs/VISUAL_SYSTEM.md), [README-UI.md](README-UI.md).

Единые темы, эффекты, карточки и анимации определяются только `src/design-system/`. Сохранять акварельную стилистику и текущие утверждённые визуальные решения в публичном исходнике. Не подменять материалы темы друг другом и не редактировать скомпилированный сайт как исходник.
