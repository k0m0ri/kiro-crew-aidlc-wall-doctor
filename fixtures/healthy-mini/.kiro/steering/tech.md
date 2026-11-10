# Tech Rules

## Runtime and language

- TypeScript on Node 22 or newer.
- The project uses ESM (`"type": "module"` in package.json).
- Use explicit `.ts` import extensions.

## Testing

- Tests use Vitest and live under `tests/`.
- Run them with `npm test`.

## Dependencies

- Exact-pin every dependency (no `^` or `~`).
- Use only versions released at least 7 days ago.
- Install with scripts disabled.
