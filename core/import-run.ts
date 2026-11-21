// CLI entry: npm run import-repo -- <https-repo-url> | --discard <importPath>
import { main } from "./import-cli.ts";

process.exitCode = main(process.argv.slice(2), {
  out: (s) => console.log(s),
  err: (s) => console.error(s),
});
