// CLI entry: npm run list-checkins -- [--page <n>] [--nonce <hex>] (read-only)
import { listMain } from "./checkin-cli.ts";

process.exitCode = listMain(process.argv.slice(2), {
  out: (s) => console.log(s),
  err: (s) => console.error(s),
});
