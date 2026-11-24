// CLI entry (owner-run from a terminal only): npm run probe -- prepare <targetRepoPath> --id <experimentId> --probe <probeId> --copy-to <copyDir> | score --run <runId> --session manual [--model <id> [--model-version <v>]] | abandon --run <runId>
import { main } from "./probe-cli.ts";

process.exitCode = main(process.argv.slice(2), {
  out: (s) => console.log(s),
  err: (s) => console.error(s),
});
