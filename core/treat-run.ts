// CLI entry: npm run treat -- <targetRepoPath> --copy-to <dir> [--approve t1,t2] [--out <reportPath>]
import { main } from "./treat-cli.ts";

process.exitCode = main(process.argv.slice(2), {
  out: (s) => console.log(s),
  err: (s) => console.error(s),
});
