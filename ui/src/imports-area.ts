// Shared by the import (live-import.ts) and the imported-project picker
// (live-imports-list.ts), so neither module imports the other at runtime.

/** Must match core/import.ts IMPORTS_DIR_NAME / NONCE. */
export const IMPORTS_DIR_NAME = "wall-doctor-imports";
export const NONCE = /^[0-9a-f]{16,64}$/;

/**
 * Must match core/watch.ts PROJECT_KEY: the key of a project in the Bot watch
 * registry and the check-in inbox (Issue #113; shared by watch.ts and
 * checkins.ts, so neither imports the other).
 */
export const PROJECT_KEY = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

/** 128-bit random hex; the CLI echoes it, which binds its result line to this request. */
export function randomNonce(): string {
  const b = new Uint8Array(16);
  globalThis.crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}
