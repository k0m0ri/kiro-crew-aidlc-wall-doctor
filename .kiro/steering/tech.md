# Tech Rules

## Languages and UI

- TypeScript / Node for all app code and UI.
- The dashboard is React, built via the App Kit.
- The UI builds to `ui/dist`, which **is committed** to the repository.

## Dependencies

- Exact-pin every dependency: no `^` or `~` ranges.
- Use only versions released at least **7 days ago**.
- Install with scripts disabled (`--ignore-scripts`).
- The repo root `.npmrc` must contain:

  ```
  min-release-age=7
  ignore-scripts=true
  save-exact=true
  ```

## Custom agents

Custom agents do **not** load steering automatically. Every agent definition in `agents/` must include:

```json
"resources": ["file://.kiro/steering/**/*.md"]
```

One exception: `agents/probe-worker.json` has `"resources": []`. It does a probe task as ordinary work, and this repository's steering would tell it what is being measured (Issue #51, S3b).
