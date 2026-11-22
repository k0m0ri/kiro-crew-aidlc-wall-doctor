# Tech

These rules apply to every unit under `units/`. Units do not choose their own
stack, logging or error handling.

## Stack

- Every unit is ESM (`"type": "module"`), TypeScript with
  `module`/`moduleResolution: NodeNext`, and tests with vitest (`vitest run`).
- All units pin the same versions of `typescript`, `vitest` and `@types/node`.
  Upgrade them in every unit at once.
- Exact pins only (no `^` or `~`), versions released at least 7 days ago,
  lockfiles committed, installs with `--ignore-scripts`.

## Logging and errors

- Log only through `createLogger` from `platform` (JSON lines).
- Throw only `AppError` subclasses from `platform`.
- Do not add a `logger` or `errors` module to any other unit.

## Architecture

- `platform` is the shared foundation; `orders-api` and `billing-api` depend
  on it through `file:../platform`.
- Inter-unit dependencies are contract-first: `billing-api` uses `orders-api`
  only through the surface described in `contracts/orders-api.openapi.yaml`.
  Change the contract before changing either side.
- Record every design decision as an ADR in `docs/adr/` (see
  `docs/adr/0001-shared-platform-and-stack.md`).
