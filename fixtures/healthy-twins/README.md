# healthy-twins

Control fixture for the Wall Doctor architecture axis (A1-A4). It is the
healthy counterpart of the patient fixture
[k0m0ri/dead-twin-units](https://github.com/k0m0ri/dead-twin-units): the same
multi-unit shape and the same order and invoice behaviour, but healthy in
exactly the dimensions where the patient diverged. The A axis is expected to
stay quiet on it. It controls the A axis only; the other axes are not tuned
here. Do not "fix" it by adding problems.

## Correspondence with dead-twin-units

| Check | dead-twin-units (patient) | healthy-twins (control) |
| --- | --- | --- |
| A1 design record | no ADR, no decisions file; `.kiro/steering/tech.md` has no architecture section | `docs/adr/0001-shared-platform-and-stack.md`; `.kiro/steering/tech.md` has an `## Architecture` section |
| A2 stack | orders-api ESM + vitest, billing-api CommonJS + jest | all three units ESM + vitest, same `typescript`, `vitest` and `@types/node` pins |
| A3 shared code | `src/lib/logger.ts` and `src/lib/errors.ts` in both api units, two log formats, thrown classes vs returned `Result` objects | `logger.ts` and `errors.ts` exist once, in `units/platform`; the api units import them and have no `lib/` of their own |
| A4 contract | billing-api depends on `"orders-api": "file:../orders-api"`, no contract | the same dependency, plus `contracts/orders-api.openapi.yaml` |
| Steering | "each unit owns its stack" | one stack, platform for logging and errors, contract-first dependencies, ADRs for design decisions |

`calculateOrderTotal` (orders-api) and `createInvoice` (billing-api) compute
the same values as the patient's. The one behavioural difference is the error
shape that the A3 row describes: invalid input throws the platform
`ValidationError` in both units, where the patient's billing-api returns a
`Result` object.

## Units

| Unit | Depends on | Exports |
| --- | --- | --- |
| `units/platform` | none | `createLogger`, `AppError`, `ValidationError` |
| `units/orders-api` | `platform` (`file:../platform`) | `calculateOrderTotal` |
| `units/billing-api` | `platform`, `orders-api` (`file:../orders-api`) | `createInvoice` |

There is no root `package.json`. Each unit builds from its own `dist/`
dependencies, so build in dependency order:

```sh
cd units/platform   && npm ci --ignore-scripts && npm run build && npm test
cd ../orders-api    && npm ci --ignore-scripts && npm run build && npm test
cd ../billing-api   && npm ci --ignore-scripts && npm run build && npm test
```

npm reads project config from the unit directory, not from the fixture root,
so each unit has its own `.npmrc` with `ignore-scripts=true`. The fixture-root
`.npmrc` stays for commands run at the root.
