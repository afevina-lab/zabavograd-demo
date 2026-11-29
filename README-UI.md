# Визуальная система «Забавоград»

`main` публичного `afevina-lab/zabavograd-demo` — **единственный** исходный репозиторий для игр, оформления, единой редакторской V2 и инструментов. `gh-pages` — только публикация. Не править скомпилированные JS/CSS, не создавать тематических CSS-патчей и не брать данные из бывшего приватного репозитория.

- `src/design-system/themes.ts` — конфигурация фоновых изображений, карточек и палитры тем;
- `src/visual/primitives/` и `src/visual/compositions/` — общее оформление карточек, окон и шапки;
- `src/visual/primitives/controls.css` — единые кнопки;
- `src/design-system/motion.ts` и `src/visual/motion/motion.css` — общий язык движения и «акварельный хлопок»;
- `src/visual/foundation/geometry.ts` и `src/visual/games/` — геометрия и адаптивная раскладка.

**Библиотека:** единственный редактируемый источник `outputs/library-modules/`; `library.json` для игр генерируется. Редакторские инструменты находятся в `scripts/` и `outputs/`. Правила публикации и сохранности см. [README.md](README.md) и [AGENTS.md](AGENTS.md).

Проверки выбирает scripts/ci-plan.mjs по затронутым компонентам; один артефакт проверяется и публикуется без пересборки. См. [процесс разработки](docs/DEVELOPMENT_PROCESS.md) и [исправления 30 ноября](docs/UI_FIXES_20261130.md).
