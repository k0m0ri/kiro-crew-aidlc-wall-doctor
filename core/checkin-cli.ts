import type { CliIO } from "./cli.ts";
import {
  CHECKIN_LIST_MAX_PAGES,
  checkinListFailedLine,
  checkinListLines,
  checkinListPages,
  listCheckins,
  recordCheckin,
} from "./checkin.ts";
import type { RecordOptions } from "./checkin.ts";
import { WatchInputError } from "./watch.ts";
import { NONCE, oneLine } from "./wall-doctor-home.ts";

export const RECORD_USAGE = "Usage: npm run record-checkin -- <targetRepoPath>";
export const LIST_USAGE =
  "Usage: npm run list-checkins -- [--page <n>] [--nonce <hex>]";
/** A page number: 0-999, no leading zeros (CHECKIN_LIST_MAX_PAGES). */
const PAGE = /^(?:0|[1-9]\d{0,2})$/;

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * Record one Bot check-in of `<targetRepoPath>` (read-only on the target).
 * Exit code: 0 = recorded, 2 = usage or a path that cannot be a patient,
 * 1 = the evaluation failed or the record could not be written.
 */
export function recordMain(
  argv: string[],
  io: CliIO,
  deps: RecordOptions = {},
): number {
  if (argv.length === 1 && (argv[0] === "--help" || argv[0] === "-h")) {
    io.out(RECORD_USAGE);
    return 0;
  }
  if (argv.length !== 1 || argv[0]!.startsWith("-")) {
    io.err(`error: expected exactly one target repo path\n${RECORD_USAGE}`);
    return 2;
  }
  try {
    const { record, file, observations } = recordCheckin(argv[0]!, {
      ...deps,
      now: deps.now ?? io.now,
    });
    const d = record.diagnosis;
    const obsLines = [
      ...(observations.error !== undefined
        ? [
            `  harness observations: not written (${oneLine(observations.error)}); the check-in itself is complete`,
          ]
        : []),
      ...observations.outcomes.map((o) =>
        o.ok
          ? `  harness observation ${o.experimentId}: ${o.observation.changed.length} changed scope file(s), ${o.observation.totals.violations} violation(s) of ${o.observation.totals.opportunities} opportunit(ies)${o.observation.complete ? "" : `, ${o.observation.omitted} scope file(s) not measured (incomplete)`}: ${o.file}`
          : `  harness observation ${o.experimentId}: not written (${oneLine(o.error)}); the check-in itself is complete`,
      ),
    ];
    io.out(
      [
        `Wall Doctor - check-in recorded: ${d.targetName} (${record.projectKey})`,
        `  target: ${d.target}`,
        `  adoption verdict (static, provisional): ${d.verdictKey}`,
        `  barriers: total=${d.counts.total} (auto=${d.counts.auto}, human=${d.counts.human}), unconfirmed in target: ${d.counts.unconfirmedTarget}`,
        `  generated: ${d.generatedAt}`,
        record.rules
          ? `  rules manifest: ${record.rules.files.length} rule file(s) listed${record.rules.complete ? "" : `, ${record.rules.omitted} not listed (incomplete)`}`
          : "  rules manifest: not recorded (the capture failed; the check-in itself is complete)",
        `  record: ${file}`,
        ...obsLines,
        "  The target was only read; nothing in it was changed.",
      ].join("\n"),
    );
    return 0;
  } catch (e) {
    io.err(`error: ${msg(e)}`);
    return e instanceof WatchInputError ? 2 : 1;
  }
}

/**
 * List the check-in records (read-only). Without `--page` it prints the
 * human summary and every page's lines (for a terminal); with `--page N` only
 * page N's header and lines, within CHECKIN_LIST_PAGE_BYTES (what the
 * dashboard runs, one page per pinned run). Exit code: 0 = listed (also when
 * the inbox does not exist yet), 2 = usage, 1 = the inbox cannot be read
 * safely or the page does not exist.
 */
export function listMain(
  argv: string[],
  io: CliIO,
  deps: { home?: string; maxPerProject?: number } = {},
): number {
  if (argv.length === 1 && (argv[0] === "--help" || argv[0] === "-h")) {
    io.out(LIST_USAGE);
    return 0;
  }
  const opts = new Map<string, string>();
  for (let i = 0; i < argv.length; i += 2) {
    const k = argv[i]!;
    const v = argv[i + 1];
    if ((k !== "--nonce" && k !== "--page") || v === undefined || opts.has(k)) {
      io.err(
        `error: expected only an optional --page and an optional --nonce\n${LIST_USAGE}`,
      );
      return 2;
    }
    opts.set(k, v);
  }
  const nonce = opts.get("--nonce") ?? "";
  if (nonce !== "" && !NONCE.test(nonce)) {
    io.err(
      `error: --nonce must be 16-64 lowercase hex characters\n${LIST_USAGE}`,
    );
    return 2;
  }
  const pageArg = opts.get("--page");
  if (pageArg !== undefined && !PAGE.test(pageArg)) {
    io.err(
      `error: --page must be a page number from 0 to ${CHECKIN_LIST_MAX_PAGES - 1}\n${LIST_USAGE}`,
    );
    return 2;
  }
  try {
    const l = listCheckins(deps);
    if (pageArg !== undefined) {
      // One page per run (Issue #160): its header and its part lines, under
      // the page budget, so the history row the panel reads holds it whole.
      const pages = checkinListPages(l, nonce);
      const page = pages[Number(pageArg)];
      if (!page)
        throw new Error(
          `the check-in listing has ${pages.length} page(s), so there is no page ${pageArg} (the inbox may have changed since the first page was read)`,
        );
      io.out([page.header, ...page.lines].join("\n"));
      return 0;
    }
    const s = l.skipped;
    io.out(
      [
        l.exists
          ? `Wall Doctor - ${l.entries.length} check-in record(s) in ${l.area}`
          : `Wall Doctor - no check-in inbox yet (${l.area})`,
        ...l.entries.map(
          (r) =>
            `  ${r.projectKey} ${r.diagnosis.generatedAt} ${r.diagnosis.verdictKey}`,
        ),
        ...l.experiments.map(
          (x) =>
            `  experiment ${x.projectKey}/${x.experimentId}: ${x.segments
              .map(
                (g) =>
                  `segment ${g.index} ${g.verdict.value}${g.verdict.reasons.length > 0 ? ` (${g.verdict.reasons.join(", ")})` : ""}`,
              )
              .join(
                "; ",
              )}${x.superseded ? `; superseded at ${x.superseded.at} (rule file ${x.superseded.change})` : ""}, ${x.checkins} check-in(s) since freeze`,
        ),
        ...l.probes.map(
          (p) =>
            `  probe task ${p.projectKey}/${p.experimentId}/${p.probeId} (not real work): ${
              p.groups.length === 0
                ? "no run scored"
                : p.groups
                    .map(
                      (g) =>
                        `harness ${g.harnessHash.slice(0, 12)} (${g.matches}): followed ${g.counts.followed}, not followed ${g.counts.notFollowed}, no opportunity ${g.counts.noOpportunity}, incomplete ${g.counts.incomplete}, invalid ${g.counts.invalid}`,
                    )
                    .join("; ")
            }${p.pending ? `; run ${p.pending.runId} prepared, not scored` : ""}${p.stale ? "; stale" : ""}`,
        ),
        ...(s.invalid + s.symlink + s.oversized + l.omitted > 0
          ? [
              `  skipped: invalid=${s.invalid}, symlink=${s.symlink}, oversized=${s.oversized}; older records not listed: ${l.omitted}`,
            ]
          : []),
        ...checkinListLines(l, nonce),
      ].join("\n"),
    );
    return 0;
  } catch (e) {
    const error = msg(e);
    io.out(checkinListFailedLine(error, nonce));
    io.err(`error: ${error}`);
    return 1;
  }
}
