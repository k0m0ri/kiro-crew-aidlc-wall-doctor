# ADR 0001: Shared platform, single stack, contract-first unit dependencies

- Status: Accepted
- Date: 2026-11-22

## Context

The repository has three units under `units/`: `platform`, `orders-api` and
`billing-api`. `billing-api` builds invoices from the order totals that
`orders-api` computes. If each unit picks its own stack, logging and error
handling, the units drift apart: two module formats, two test runners, two
log formats, and errors that cannot cross a unit boundary without a mapping
layer. A unit that depends on another unit's code without a written
contract breaks whenever that code changes shape.

## Decisions

1. **Single stack.** Every unit is ESM (`"type": "module"`), TypeScript
   (`module`/`moduleResolution: NodeNext`) and tested with vitest. All units
   pin the same versions of `typescript`, `vitest` and `@types/node`. A new
   unit copies this stack; changing it is a new ADR that updates all units
   together.
2. **`platform` owns logging and errors.** `units/platform` is the only home
   of the logger (`createLogger`, JSON lines, one canonical shape
   `{ ...fields, ts, level, msg }`, where caller fields can never overwrite
   `ts`, `level` or `msg`) and the error classes (`AppError`,
   `ValidationError`, serialising to `{ error: { code, message, details } }`).
   Other units import them from `platform` and do not keep their own
   `logger` or `errors` modules.
3. **Contract-first inter-unit dependencies.** A unit may depend on another
   unit only through a contract in `contracts/`. The orders surface that
   `billing-api` uses is `contracts/orders-api.openapi.yaml`. A change to
   that surface starts with a change to the contract, then `orders-api`
   (provider) and `billing-api` (consumer) follow.

## Consequences

- Units are installed and built in dependency order: `platform`, then
  `orders-api`, then `billing-api` (each through `file:` dependencies).
- An error thrown in `orders-api` reaches `billing-api` as the same
  `ValidationError` class, with no translation.
- Logs from every unit can be parsed by one reader.
- The package name `platform` is also an existing public npm package. It is
  resolved only through `file:../platform` here; if it is ever resolved from
  a registry instead of `file:`, rename it to a scoped name first.
