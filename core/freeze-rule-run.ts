// CLI entry (owner-run from a terminal only): npm run freeze-rule -- <targetRepoPath> --id <experimentId> --rule-file <path> --rule-text <excerpt> --reason <text> (--preset <name> | --scope <glob> ... --opportunity <regex> --violation <regex>) [--model <id> [--model-version <v>]] [--kiro-version <v>] [--min-opportunities <n>] [--min-drop <x>]
import { main } from "./freeze-cli.ts";

process.exitCode = main(process.argv.slice(2), {
  out: (s) => console.log(s),
  err: (s) => console.error(s),
});
