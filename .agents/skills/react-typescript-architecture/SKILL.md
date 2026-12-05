---
name: react-typescript-architecture
description: Use when designing or implementing React components, TypeScript types, local state, and data-driven navigation in this project.
---
# Procedure
- Keep data, types, state transitions, and presentation separated.
- Use stable IDs for building, floors, apartments, and rooms.
- Derive displayed entities from selected IDs rather than duplicating objects in state.
- Clear child selections when parent selection changes.
- Prefer small components with explicit props.
- Avoid unnecessary context/state libraries.
- Add error/empty states and type-safe asset references.
