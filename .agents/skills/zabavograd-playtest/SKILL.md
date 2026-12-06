---
name: zabavograd-playtest
description: Test Zabavograd game behavior, visual changes, release candidates and regressions efficiently; use after code changes or to reproduce a reported issue.
---

# zabavograd-playtest

Read docs/DEVELOPMENT_PROCESS.md and AGENTS.md. Use scripts/ci-plan.mjs to select affected consumers; avoid duplicate full builds and checks. Existing scripts/browser-probe.mjs, browser-game-setup.mjs and verify-critical-browser.mjs already automate Chromium, actual input and screenshots; reuse these in CI. For interactive investigation use Playwright CLI if installed, otherwise existing browser tools. Stabilize fonts, viewport, random seed where available, and animation phase for comparable screenshots; do not inject state into functional release tests. Report failures with reproduction steps, seed, theme, viewport and screenshot/trace when available. Run only a focused reproduction during iteration and one final selected CI run. Use the same validated artifact for publication; confirm gh-pages release and live site as AGENTS.md requires. Keep routine success output short, retain diagnostic artifacts on failure, and never describe an unrun test as passed.
