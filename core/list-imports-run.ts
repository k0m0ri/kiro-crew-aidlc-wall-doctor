// CLI entry: npm run list-imports -- [--nonce <hex>] (read-only)
import { listMain } from "./import-cli.ts";

process.exitCode = listMain(process.argv.slice(2), {
  out: (s) => console.log(s),
  err: (s) => console.error(s),
});
