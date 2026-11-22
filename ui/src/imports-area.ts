// Shared by the import (live-import.ts) and the imported-project picker
// (live-imports-list.ts), so neither module imports the other at runtime.

/** Must match core/import.ts IMPORTS_DIR_NAME / NONCE. */
export const IMPORTS_DIR_NAME = "wall-doctor-imports";
export const NONCE = /^[0-9a-f]{16,64}$/;

/** 128-bit random hex; the CLI echoes it, which binds its result line to this request. */
export function randomNonce(): string {
  const b = new Uint8Array(16);
  globalThis.crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}
