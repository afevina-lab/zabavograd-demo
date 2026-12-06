---
name: zabavograd-visual-design
description: Fix or design Zabavograd themes, card layout, typography, adaptive sizing, settings UI and visual consistency; use when appearance or responsive behavior changes.
---

# zabavograd-visual-design

Read AGENTS.md and relevant VISUAL_SYSTEM.md sections. Locate the shared component, theme and size tokens before editing a theme-specific rule. Theme definitions belong in src/design-system/themes.ts; use existing shared components. Preserve approved art direction and compare at least one affected theme and one other theme when shared layout changes. Test desktop and mobile landscape where applicable, long labels and dense fields. Verify text is readable, clipping is absent and objects are anchored to their scene parents, not arbitrary screen coordinates. Reuse the current browser-probe and screenshot tools; inspect the actual rendered result, not only CSS. Do not overwrite an approved visual baseline to conceal an unintended change.
