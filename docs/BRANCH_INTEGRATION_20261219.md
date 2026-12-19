# Интеграция рабочих веток за 19 декабря 2026 года

Основа сравнения — 52b0e61. Для каждой ветки сравнивались изменения от общей базы с актуальным main. При расхождениях приоритет у поздних редакторских решений. Служебные ветки main, gh-pages, library-index, library/workshop-edits и резервные копии backup/ в перечень не входят.

| Ветка | Исходный коммит | Решение |
|---|---|---|
| afevina-lab-patch-2 | [cdcd1d8bc7](https://github.com/afevina-lab/zabavograd-demo/commit/cdcd1d8bc71f9987fbdd3cf9ca1bbbc06f52b65d) | Иллюстрации качелей и пантеры уже есть в public/assets/words. ZIP не нужен. |
| ci/production-risk-routing-20261127 | [c020385964](https://github.com/afevina-lab/zabavograd-demo/commit/c0203859645f258bb40c63106cb6e86e0b285bce) | Сохранён действующий план проверок и единственный процесс публикации. |
| codex/library-analysis-20261125 | [fda65fda20](https://github.com/afevina-lab/zabavograd-demo/commit/fda65fda20b5acc382c2f8a34ee95f261ace6768) | Старый отчёт об охвате заменён более поздним аудитом. |
| codex/settings-rules-20261217 | [27f9c06c2c](https://github.com/afevina-lab/zabavograd-demo/commit/27f9c06c2c939916e845a39d4471aa80242d3765) | Настройки уже перенесены или обновлены. |
| feature/multilingual-library-pilot | [2f6274d02e](https://github.com/afevina-lab/zabavograd-demo/commit/2f6274d02e923be7138d0c8982eb4373abf05079) | Перенесены импорт предложений Kaikki, обогащение и тесты. Предложения не утверждались автоматически. |
| fix/conveyor-sound-presence-20261121 | [915f423f69](https://github.com/afevina-lab/zabavograd-demo/commit/915f423f69e7ba94b75ef8e7d4a3456c36e2cf1e) | Сохранены актуальные правила конвейера и тесты доли близких отвлекающих слов. |
| fix/material-flow-search-20261127 | [c2b454ecf5](https://github.com/afevina-lab/zabavograd-demo/commit/c2b454ecf5f3376ea5d516ecdea72c47c4c2465a) | Сохранены новые обработчики и анимации main. |
| fix/numeric-symbols-20261211 | [ceaa6abed0](https://github.com/afevina-lab/zabavograd-demo/commit/ceaa6abed077091428dedaa275ff388861985801) | Числовые обозначения уже отделены от словаря в e716823. |
| fix/workshop-previews-layout-20261213 | [37ae8bf214](https://github.com/afevina-lab/zabavograd-demo/commit/37ae8bf21418054a388d50eadd91f6604b3c8320) | Используется текущая мастерская с поддержкой семи режимов. |
| infra/branch-release-gate | [237636f3fb](https://github.com/afevina-lab/zabavograd-demo/commit/237636f3fbfbbe5cb233d2093c386af69176e40a) | Старый процесс выпуска не подключён поверх visual-publish. |
| library/category-fill-20261209 | [b4cbd7d7d9](https://github.com/afevina-lab/zabavograd-demo/commit/b4cbd7d7d94d3dfd444830db2c698a36b59c688b) | Перенесён тест навигации. Новые категории и ограничения отбора сохранены. |
| library/coverage-continuation-20261210 | [459cc2e177](https://github.com/afevina-lab/zabavograd-demo/commit/459cc2e177855a2f64cbc4f122f9731bcd629471) | Сохранены более поздние фонетические и редакторские данные. |
| library/game-coverage-audit-20261211 | [0836703e57](https://github.com/afevina-lab/zabavograd-demo/commit/0836703e57adfa8b88968ea15ec668bbe20cc47f) | Добавлены задания, проверка конфликтов ответов и тесты. Все 11 связей уже найдены по участникам и типу. |
| library/lexical-cleanup-20261211 | [d6ac8bf55e](https://github.com/afevina-lab/zabavograd-demo/commit/d6ac8bf55ef777d1e05fd2ea0799400225406ba1) | Восстановлены 25 значений в 52b0e61, добавлена проверка исключённых лемм и аудит слоговой структуры. |
| library/retire-consolidated-20261219 | [396593576d](https://github.com/afevina-lab/zabavograd-demo/commit/396593576d67293abf21d7be7f40ad8fbc12cc67) | Одноразовый процесс удаления веток не нужен. |
| library/riddles-pilot-20261209 | [f2b94b4240](https://github.com/afevina-lab/zabavograd-demo/commit/f2b94b4240b4ae7237357d7887225c5c9bf6b811) | Загадки уже опубликованы. Сохранены действующие привязки и текстовые варианты. |
| library/semantic-translation-priority-20261210 | [a34ecb3822](https://github.com/afevina-lab/zabavograd-demo/commit/a34ecb382276bdfccbf52c0c7d5c27c587cb5502) | Переводы сопоставлены по ID. Более поздние данные сохранены. |
| perf/library-sections-20261210 | [9b412fd5b4](https://github.com/afevina-lab/zabavograd-demo/commit/9b412fd5b4104ee56f6eda1c511c1b32ea04cf02) | Перенесены раздельная загрузка, подбор в фоновом потоке и тесты эквивалентности. |
| perf/settings-benchmark-20261210 | [bbc6b2302d](https://github.com/afevina-lab/zabavograd-demo/commit/bbc6b2302dbcd9ac733c41132dd95c4cdff7965c) | Замер настроек адаптирован в a7f565e. |
| refactor/library-modular-integration-20261126 | [b03d51dc59](https://github.com/afevina-lab/zabavograd-demo/commit/b03d51dc5919d35a716041766715fc2d94811455) | Действует модульное хранилище. Старые миграции не запускались. |
| refactor/library-storage-audit-20261126 | [c191a37410](https://github.com/afevina-lab/zabavograd-demo/commit/c191a37410a115a475df954193c0003b72031eb3) | Сохранён текущий кодек модульного хранения. |
| refactor/library-toolkit-20261126 | [eb9b8067d8](https://github.com/afevina-lab/zabavograd-demo/commit/eb9b8067d8b9c3deadfdd70e57c2c1e79f2ba317) | Используется актуальный инструментарий и индекс. |
| refactor/shared-presentation-request | [a1c89e6781](https://github.com/afevina-lab/zabavograd-demo/commit/a1c89e6781bb6cbe3283e981ce81111739429591) | Целевые файлы уже существуют. Старые полные замены не применялись. |
| semantic/expansion-20261216 | [57591c93d9](https://github.com/afevina-lab/zabavograd-demo/commit/57591c93d9dc06ad134d843a6c81e59e06bb1381) | Сохранены более новые ограничения работы генератора и структуры речи. |
| speech/coverage-20261216 | [0890f03f10](https://github.com/afevina-lab/zabavograd-demo/commit/0890f03f10d63c86e9a843b41d27df1be10a5e64) | Скрипты фонетики уже совпадают. Сохранена текущая диагностика. |
| ui/settings-gui-workshop-20261208 | [6e8408f1cf](https://github.com/afevina-lab/zabavograd-demo/commit/6e8408f1cfdb946db221655203b160a3fa136d63) | Действующая мастерская находится в public/preview/gui-workshop. |
| visual/seasonal-forest | [8fbe0fe0e5](https://github.com/afevina-lab/zabavograd-demo/commit/8fbe0fe0e5dccc6cd8831c55ac444f9ee9afbbcc) | Сезонные ресурсы и более новая отрисовка уже в main. |
