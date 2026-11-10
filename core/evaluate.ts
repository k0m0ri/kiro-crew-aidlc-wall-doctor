// CLI entry: npm run evaluate -- <targetRepoPath> [--out <reportPath>] [--json <jsonPath>]
import { main } from "./evaluate-cli.ts";

process.exitCode = main(process.argv.slice(2), {
  out: (s) => console.log(s),
  err: (s) => console.error(s),
});
