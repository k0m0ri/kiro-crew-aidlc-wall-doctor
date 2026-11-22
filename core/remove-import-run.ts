// CLI entry: npm run remove-import -- <importPath> [--nonce <hex>] (also clears its watch entry and check-in records)
import { removeMain } from "./import-cli.ts";

process.exitCode = removeMain(process.argv.slice(2), {
  out: (s) => console.log(s),
  err: (s) => console.error(s),
});
