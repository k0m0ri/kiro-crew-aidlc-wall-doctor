export type LogLevel = "debug" | "info" | "warn" | "error";

export interface Logger {
  log(level: LogLevel, msg: string, fields?: Record<string, unknown>): void;
  child(fields: Record<string, unknown>): Logger;
}

/**
 * The one logger of the repository: one JSON object per line on stdout.
 * Canonical shape: `{ ts, level, msg, ...base, ...fields }`.
 */
export function createLogger(
  base: Record<string, unknown> = {},
  write: (line: string) => void = (line) => process.stdout.write(line + "\n"),
): Logger {
  return {
    log(level, msg, fields = {}) {
      write(JSON.stringify({ ts: new Date().toISOString(), level, msg, ...base, ...fields }));
    },
    child(fields) {
      return createLogger({ ...base, ...fields }, write);
    },
  };
}
