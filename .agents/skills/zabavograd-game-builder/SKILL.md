---
name: zabavograd-game-builder
description: Build or change a Zabavograd game mechanic using existing shared settings, material selection, layout and lifecycle; use for new games and cross-game changes.
---

# zabavograd-game-builder

Read AGENTS.md and the relevant sections indexed in outputs/README.md (GAMES.md, PROJECT.md and DECISIONS.md). Inspect only the affected game and its nearest shared implementation. Reuse shared task/material selection, settings, design-system, pause, lives, timer and results rather than cloning them. Keep learning logic independent from the renderer and theme. Prefer Phaser for game-scene animation; keep accessible DOM controls where useful. Preserve the six approved positions and existing compatibility rules. Add only the unique mechanic and focused tests. Use the existing ci-plan and playtest skill for validation. Do not start a parallel UI framework or rewrite unaffected games.
