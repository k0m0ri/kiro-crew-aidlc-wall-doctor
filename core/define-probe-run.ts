// CLI entry (owner-run from a terminal only): npm run define-probe -- <targetRepoPath> --id <experimentId> --probe <probeId> --task <text> --reason <text> [--min-new-opportunities <n>] [--max-changed-files <n>] [--timeout-minutes <n>]
import { main } from "./define-probe-cli.ts";

process.exitCode = main(process.argv.slice(2), {
  out: (s) => console.log(s),
  err: (s) => console.error(s),
});
