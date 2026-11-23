// CLI entry (owner-run from a terminal only): npm run declare-change -- unrelated <targetRepoPath> --id <experimentId> --at <check-in time|YYYY-MM-DD> --reason <text>
//                                            npm run declare-change -- model <targetRepoPath> --id <experimentId> --model <id|auto> [--model-version <v>] [--from <ISO time>] --reason <text>
import { main } from "./declare-cli.ts";

process.exitCode = main(process.argv.slice(2), {
  out: (s) => console.log(s),
  err: (s) => console.error(s),
});
