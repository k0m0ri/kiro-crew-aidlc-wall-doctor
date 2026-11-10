# Repository Structure

```
.
├── src/        # library code
├── tests/      # Vitest tests
└── .kiro/      # steering, specs, agents, hooks, settings
```

## Conventions

- Library code lives in `src/`; the entry point is `src/index.ts`.
- Tests live in `tests/` and mirror the files in `src/`.
- Specs live in `.kiro/specs/<feature>/` with requirements, design and tasks.
- Agent definitions live in `.kiro/agents/`.
