export type LogLevel = "debug" | "info" | "warn" | "error";

export interface Logger {
  log(level: LogLevel, msg: string, fields?: Record<string, unknown>): void;
  child(fields: Record<string, unknown>): Logger;
}

/**
 * The one logger of the repository: one JSON object per line on stdout.
 * Canonical shape: `{ ...base, ...fields, ts, level, msg }`. Per-call fields
 * override base fields; neither can overwrite ts, level or msg.
 */
export function createLogger(
  base: Record<string, unknown> = {},
  write: (line: string) => void = (line) => process.stdout.write(line + "\n"),
): Logger {
  return {
    log(level, msg, fields = {}) {
      write(JSON.stringify({ ...base, ...fields, ts: new Date().toISOString(), level, msg }));
    },
    child(fields) {
      return createLogger({ ...base, ...fields }, write);
    },
  };
}
