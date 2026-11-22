// CLI entry: npm run watch -- add <path> [--diagnosed-at <iso>] [--nonce <hex>] | set <projectKey> --watched true|false | remove <projectKey> | list
import { main } from "./watch-cli.ts";

process.exitCode = main(process.argv.slice(2), {
  out: (s) => console.log(s),
  err: (s) => console.error(s),
});
