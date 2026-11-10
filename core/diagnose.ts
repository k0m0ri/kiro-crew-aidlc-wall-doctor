// CLI entry: npm run diagnose -- <targetRepoPath> [--out <reportPath>]
import { main } from "./cli.ts";

process.exitCode = main(process.argv.slice(2), {
  out: (s) => console.log(s),
  err: (s) => console.error(s),
});
