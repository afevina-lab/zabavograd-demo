---
name: zabavograd-animation
description: Create or improve smooth interaction, Phaser tweens, camera movement, particles, transitions and feedback; use for animation and motion changes.
---

# zabavograd-animation

Read the relevant VISUAL_SYSTEM.md sections and src/design-system/motion.ts and motion.css. Start from existing shared timings and effects; don't vary timings by theme without an approved reason. Use Phaser tweens and particle effects for game objects, CSS or a proven DOM motion utility for HTML. Avoid abrupt state changes, conflicting tweens, layout jumps, background scaling with camera zoom, or input lock persisting after transitions. Cancel tweens and remove resources on restart/teardown; honor reduced motion. Review beginning, middle, and end of the actual effect using the browser; static screenshots alone do not prove smoothness. Test rapid interaction and resizing when affected. Extract repeatable effects only after one working use.
