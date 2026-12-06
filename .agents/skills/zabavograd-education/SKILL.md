---
name: zabavograd-education
description: Change Zabavograd educational tasks, material selection, phonetics, morphology, difficulty, and manual word selection; use when learning content or eligibility changes.
---

# zabavograd-education

Read AGENTS.md and the current task decisions indexed by outputs/README.md; use library-toolkit and canonical outputs/library-modules/ for data changes. Separate game difficulty from material difficulty. Preserve the latest six-position setting rather than inferring a new scale. Automatic selection prioritizes age-appropriate familiar material; if insufficient, use the simplest eligible available alternatives, not arbitrary harder vocabulary. Validate correct and incorrect answers against the task. Manual selection overrides age difficulty, not mandatory educational eligibility. Show auto-selected items as checked in the selected section and maintain one real selection state. Preserve independent word-form difficulty where available; do not fabricate missing data or duplicate lexemes. Prefer tests of selection invariants and edge cases to manual exhaustive combinations.
