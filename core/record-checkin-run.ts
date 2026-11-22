// CLI entry: npm run record-checkin -- <targetRepoPath> (read-only on the target; writes one inbox record)
import { recordMain } from "./checkin-cli.ts";

process.exitCode = recordMain(process.argv.slice(2), {
  out: (s) => console.log(s),
  err: (s) => console.error(s),
});
