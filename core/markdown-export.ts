// Markdown export of one diagnosis (Issue #80).
//
// Renders only what the dashboard already shows for a dataset: it reuses the
// dashboard's own selectors and labels from ui/src/view.ts, so the export and
// the page cannot drift apart. No data is collected here and no clock is read:
// the same input always gives the same text. Pure TypeScript with no Node or
// DOM APIs, so the dashboard, the CLI and the Bot can all call it.
import type {
  AdoptionBarrier,
  AdoptionData,
  AdoptionUnconfirmed,
  Dataset,
  FindingEvidence,
} from "../ui/src/data/types.ts";
import {
  DISPLAY_CLASS_KEYS,
  DISPLAY_CLASS_LABELS,
} from "../ui/src/data/types.ts";
import {
  PANEL_STATUS_VIEW,
  type LiveResult,
  type LiveState,
} from "../ui/src/live-treatment.ts";
import {
  ADOPTION_VERDICT_VIEW,
  barrierKindRows,
  liveAdoptionView,
  liveEntryView,
  DELTA_GROUP_ORDER,
  DELTA_GROUP_TITLE,
  DIRECTION_SYMBOL,
  DIRECTION_WORD,
  NO_VALUE,
  REFERENCE_SOURCE,
  REMEDIATION_VIEW,
  TRUST_VIEW,
  classCounts,
  deltaRows,
  evidenceFor,
  evidenceLocation,
  isCommitNote,
  outOfScopeCount,
  verdictDrivers,
  verdictSummary,
  type DeltaRow,
  type RowSource,
} from "../ui/src/view.ts";

/**
 * Honest labels the dashboard writes inline in ui/src/App.tsx. The export
 * repeats them word for word; a test checks App.tsx still contains each one.
 */
export const EXPORT_LABELS = {
  provisionalChip: "Provisional · static evaluation",
  provisionalNote:
    "Provisional: static evaluation only. Nothing in the target was built, tested or run.",
  legacyCaveat:
    "This record was measured under the earlier (legacy axis-score) premise. It does not verify the adoption verdict above, which remains a static, provisional evaluation.",
  legacyCaveatWithAdoption:
    "The build/test values and the legacy rows were measured under the earlier (legacy axis-score) premise. The adoption verdict row re-runs the same static evaluation on the treated copy: it is provisional too, and the verdict above stays the one for the untreated target.",
  recordFootnote:
    "Inside the treatment record, the build and test exit codes and, when shown, the adoption verdict and barrier counts are pairs from the same run (pristine copy → treated copy). The adoption verdict comes from the same evaluation as npm run evaluate, re-run on each copy; it is shown even when it did not change, with the reasons the evaluation gives. Barrier counts come from re-running the static diagnosis on the treated copy: they are provisional, and AI-DLC itself was not run. A kind is listed when it is non-zero on either side, and a lower count is better. A barrier that needs a human decision (such as C3) can also drop, because the tech.md rewrite removed the lines it pointed at. That is a static result, not a decision someone made: the treatment report lists the superseded and deleted lines to review. The legacy rows compare the current untreated diagnosis with the recorded outcome. Axes not listed were not re-measured. Exit codes: 0 is success, so a lower code is better.",
  toolUnknowns: "Unknown for every repository, so not used in the verdict.",
  noAidlc: "No AI-DLC install found in the target.",
  noDrivers: "No blocking barriers and nothing target-specific unconfirmed.",
  noBarriers: "No barriers found.",
  noEvidence: "No matching finding evidence in the data.",
  noTreatment: "No measurement: this dataset has no treatment record.",
  recordVerified: "Build + test pass (verified)",
  recordNotVerified: "Not verified",
  liveVerified: "Build + test pass in the treated copy",
  liveNotVerified: "Not verified: build or test did not exit 0",
} as const;

/**
 * Honest labels the live entry (LiveEntry / LiveDiagnosisHero in App.tsx)
 * writes inline, repeated word for word; the same test checks App.tsx.
 */
export const LIVE_EXPORT_LABELS = {
  entry: "in a Kiro Crew session",
  fromTool: "read from the treat command's own output",
  relayedDiagnosis:
    "a diagnosis line appears only in the agent's reply, not in the command's own output. Its values are not shown.",
  waiting: "Waiting for the session's diagnosis line.",
  ignored:
    "diagnosis line(s) were ignored: another schema version, a malformed line, or another patient than the one configured.",
  noEvidence: "The live line carries no finding evidence.",
} as const;

/** Evidence items and lost assets listed per block; the rest are counted. */
export const EXCERPT_LIMIT = 10;

/** A live treatment result shown on the dataset's page, if any. */
export interface LiveEntries {
  /** Read from the command's own output in a run approved on the page. */
  live?: LiveResult;
  /** Only relayed in the agent's reply: exported without values. */
  relayed?: LiveResult;
}

// --- Escaping ----------------------------------------------------------------
// Titles, paths and evidence come from the target repository, so they are
// untrusted: newlines are folded (no injected blocks), Markdown/HTML
// punctuation is backslash-escaped (no injected links, tables or raw HTML),
// and GFM bare-URL autolinks are defused (no clickable links).

const INLINE_SPECIAL = /[\\`*_[\]<>|~#&!@]/g;

/**
 * Breaks the GFM extended autolink triggers wherever they occur (no word
 * boundary is required, since an escaped `_` before them would hide one):
 * the colon of `scheme://` (http, https, ftp or any other scheme), of
 * `mailto:` / `xmpp:`, and the dot of `www.`. A backslash before ASCII
 * punctuation renders as the punctuation alone, so the text reads the same.
 *
 * Emails, @mentions and issue references (#12, owner/repo#12, GH-12) need
 * more: GitHub links `me\@host.tld`, `me&#64;host.tld`, `\@user` and `\#12`
 * alike (checked with its /markdown API, mode gfm), because it matches the
 * rendered text. An empty HTML comment right after the trigger splits that
 * text and renders as nothing, so the words read the same but are not linked
 * (and an exported ticket pings no one and cross-references no issue).
 */
const SPLIT = "<!-- -->";

function defuseAutolinks(s: string): string {
  return s
    .replace(/:(?=\/\/)/g, "\\:")
    .replace(/(mailto|xmpp):/gi, "$1\\:")
    .replace(/(www)\./gi, "$1\\.")
    .replace(/\\@(?=[A-Za-z0-9])/g, `\\@${SPLIT}`)
    .replace(/\\#(?=\d)/g, `\\#${SPLIT}`)
    .replace(/\b(GH)-(?=\d)/gi, `$1-${SPLIT}`);
}

/** Untrusted text as one escaped line of inline Markdown. */
export function mdText(s: string): string {
  return defuseAutolinks(
    s.replace(/\s*[\r\n]+\s*/g, " ").replace(INLINE_SPECIAL, (c) => `\\${c}`),
  );
}

/** Untrusted text as a paragraph: also keeps a leading "1." or "-" from starting a list. */
export function mdPara(s: string): string {
  return mdText(s.trim())
    .replace(/^(\d+)([.)])/, "$1\\$2")
    .replace(/^([-+=])/, "\\$1");
}

/**
 * Untrusted text as a code span, with a fence longer than any backtick run
 * inside. Empty or whitespace-only text becomes the NO_VALUE placeholder (a
 * code span cannot show it). Content that starts or ends with a backtick or
 * a space is padded with one space on each side; CommonMark strips exactly
 * that pair, so the value renders word for word.
 */
export function mdCode(s: string): string {
  const one = s.replace(/\s*[\r\n]+\s*/g, " ");
  if (one.trim() === "") return NO_VALUE;
  const longest = Math.max(
    0,
    ...(one.match(/`+/g) ?? []).map((run) => run.length),
  );
  const fence = "`".repeat(longest + 1);
  const pad = /^[` ]|[` ]$/.test(one) ? " " : "";
  return `${fence}${pad}${one}${pad}${fence}`;
}

// --- Sections -------------------------------------------------------------

function provenanceLines(d: Dataset, l: LiveEntries): string[] {
  const m = d.measurement;
  const out = [
    "## Provenance",
    "",
    `- Snapshot: measured ${mdText(m.generatedAt)} · engine commit ${mdCode(m.engineCommit)} · ${
      // A third-party dataset's commit is withheld (Issue #21): a note, not a SHA.
      isCommitNote(m.targetCommit)
        ? `target: ${mdText(m.targetCommit)}`
        : `target commit ${mdCode(m.targetCommit)}`
    }`,
    `- Dataset: ${mdCode(d.id)} · ${d.meta.map(mdText).join(" · ")}`,
  ];
  if (l.live) {
    const x = l.live.result;
    out.push(
      `- Live run: ${TRUST_VIEW.live.label} · measured ${mdText(x.generatedAt || "time not reported")} · copy ${mdCode(x.copyDir)} · target commit not reported`,
    );
  } else if (l.relayed) {
    out.push(
      `- Live run: ${TRUST_VIEW.relayed.label} · agent reply · command output not found`,
    );
  }
  out.push("");
  return out;
}

function verdictLines(d: Dataset): string[] {
  const a = d.adoption;
  const v = ADOPTION_VERDICT_VIEW[a.verdictKey];
  const out = [`# AI-DLC adoption diagnosis: ${mdText(d.targetName)}`, ""];
  if (a.provisional)
    out.push(
      `> **${EXPORT_LABELS.provisionalChip}.** ${EXPORT_LABELS.provisionalNote}`,
      "",
    );
  out.push(
    `- Adoption verdict: **${v.symbol} ${v.label}** (engine label: ${mdText(a.verdict)})${a.provisional ? ` · ${EXPORT_LABELS.provisionalChip}` : ""}`,
    `- Baseline: AI-DLC ${mdText(a.baseline.version)} / Target harness: ${mdText(a.baseline.harness)}`,
    `- Barriers: ${mdText(verdictSummary(a))}`,
    a.aidlc.present
      ? `- AI-DLC found in target: ${mdText(a.aidlc.versions.join(", ") || (a.aidlc.version ?? ""))}${a.aidlc.note ? ` — ${mdText(a.aidlc.note)}` : ""}`
      : `- ${EXPORT_LABELS.noAidlc}`,
    "",
    v.blurb,
    "",
  );
  return out;
}

/** "### Decided by (n items)" and its numbered list (no trailing blank line). */
function driverLines(
  a: Pick<AdoptionData, "barriers" | "unconfirmed" | "counts">,
): string[] {
  const drivers = verdictDrivers(a);
  const out = [
    `### Decided by (${drivers.length} ${drivers.length === 1 ? "item" : "items"})`,
    "",
  ];
  if (drivers.length === 0) out.push(EXPORT_LABELS.noDrivers);
  drivers.forEach((x, i) => {
    out.push(
      x.kind === "barrier"
        ? `${i + 1}. ${mdCode(x.id)} · ${REMEDIATION_VIEW[x.remediation].label} · ${mdText(x.title)}`
        : `${i + 1}. target-specific unconfirmed · ${mdText(x.title)}`,
    );
  });
  return out;
}

function whyLines(d: Dataset): string[] {
  const a = d.adoption;
  const out = ["## Why this verdict", "", ...driverLines(a)];
  out.push("", "### Engine reasons (as recorded)", "");
  for (const r of a.verdictReasons) out.push(`- ${mdText(r)}`);
  out.push("", `Decision rule: ${mdText(a.decisionRule)}`, "");
  return out;
}

function evidenceLine(e: FindingEvidence): string {
  const parts: string[] = [];
  if (e.file) parts.push(mdCode(evidenceLocation(e)));
  if (e.value) parts.push(mdCode(e.value));
  const head = parts.join(" ");
  if (e.note) return `${head}${head ? " — " : ""}${mdText(e.note)}`;
  return head;
}

function more(n: number, what: string): string {
  return `… ${n} more ${what} not listed here (see the dashboard).`;
}

function unconfirmedLines(us: AdoptionUnconfirmed[]): string[] {
  return us.map(
    (u) =>
      `- ${mdText(u.message)}${u.assets.length ? ` (${u.assets.map(mdCode).join(", ")})` : ""}`,
  );
}

/** Heading, remediation and asset of the i-th barrier. */
function barrierHeadLines(b: AdoptionBarrier, i: number): string[] {
  const out = [
    `### ${i + 1}. ${mdCode(b.id)} ${mdText(b.title)}`,
    "",
    `- Remediation: ${REMEDIATION_VIEW[b.remediation].label} (${b.remediation})`,
  ];
  if (b.asset) out.push(`- Asset: ${mdCode(b.asset)}`);
  return out;
}

function barrierLines(d: Dataset): string[] {
  const a = d.adoption;
  const out = [`## Barriers (${a.barriers.length})`, ""];
  if (a.barriers.length === 0) out.push(EXPORT_LABELS.noBarriers, "");
  a.barriers.forEach((b, i) => {
    out.push(...barrierHeadLines(b, i));
    const ev = evidenceFor(b, d.findings);
    if (ev.length === 0) out.push(`- Evidence: ${EXPORT_LABELS.noEvidence}`);
    else {
      out.push(`- Evidence (${ev.length}):`);
      for (const e of ev.slice(0, EXCERPT_LIMIT))
        out.push(`  - ${evidenceLine(e)}`);
      if (ev.length > EXCERPT_LIMIT)
        out.push(`  - ${more(ev.length - EXCERPT_LIMIT, "evidence items")}`);
    }
    out.push("");
  });
  const target = a.unconfirmed.filter((u) => u.scope === "target");
  const tool = a.unconfirmed.filter((u) => u.scope === "tool");
  out.push(
    `### Unconfirmed: specific to this target (${target.length})`,
    "",
    ...(target.length === 0
      ? ["None. Counted in the verdict only when present."]
      : unconfirmedLines(target)),
    "",
    `### Note: tool-side unknowns (${tool.length})`,
    "",
    EXPORT_LABELS.toolUnknowns,
    ...(tool.length ? ["", ...unconfirmedLines(tool)] : []),
    "",
  );
  return out;
}

function classificationLines(d: Dataset): string[] {
  const a = d.adoption;
  const counts = classCounts(a.inventory);
  const out = [
    "## Asset classification",
    "",
    "| Class | Assets |",
    "| --- | ---: |",
    ...DISPLAY_CLASS_KEYS.map(
      (k) => `| ${DISPLAY_CLASS_LABELS[k]} | ${counts[k]} |`,
    ),
    "",
  ];
  const oos = outOfScopeCount(a.inventory);
  if (oos > 0) out.push(`${oos} assets out of scope (not classified).`, "");
  out.push(
    `### Assets that lose their effect on adoption (${a.lost.length})`,
    "",
  );
  if (a.lost.length === 0) out.push("Nothing is lost.");
  for (const l of a.lost.slice(0, EXCERPT_LIMIT)) {
    const where = l.section
      ? `${mdCode(l.path)} ${mdText(l.section)}`
      : mdCode(l.path);
    const tags = [l.kind, ...(l.weight ? [l.weight] : [])].map(mdText);
    out.push(`- ${where} (${tags.join(", ")}): ${mdText(l.why)}`);
  }
  if (a.lost.length > EXCERPT_LIMIT)
    out.push(`- ${more(a.lost.length - EXCERPT_LIMIT, "assets")}`);
  out.push("");
  return out;
}

function nextActionLines(
  a: Pick<AdoptionData, "barriers" | "unconfirmed">,
): string[] {
  const item = (b: (typeof a.barriers)[number]) =>
    `- [ ] ${mdCode(b.id)} ${mdText(b.title)}${b.asset ? ` (${mdCode(b.asset)})` : ""}`;
  const auto = a.barriers.filter((b) => b.remediation === "auto");
  const human = a.barriers.filter((b) => b.remediation === "human");
  const target = a.unconfirmed.filter((u) => u.scope === "target");
  const out = ["## Next actions", ""];
  if (auto.length + human.length + target.length === 0)
    out.push(EXPORT_LABELS.noDrivers, "");
  if (auto.length)
    out.push(
      `### The tool can fix it: ${REMEDIATION_VIEW.auto.label} (${auto.length})`,
      "",
      ...auto.map(item),
      "",
    );
  if (human.length)
    out.push(
      `### A person must decide: ${REMEDIATION_VIEW.human.label} (${human.length})`,
      "",
      ...human.map(item),
      "",
    );
  if (target.length)
    out.push(
      `### Confirm: target-specific unconfirmed (${target.length})`,
      "",
      ...target.map((u) => `- [ ] ${mdText(u.message)}`),
      "",
    );
  return out;
}

function sourceLabel(s: RowSource): string {
  return s === "reference" ? REFERENCE_SOURCE.label : TRUST_VIEW[s].label;
}

function deltaText(r: DeltaRow): string {
  if (!r.direction) return mdText(r.delta);
  const n = r.delta ? `${r.delta} ` : "";
  return `${DIRECTION_SYMBOL[r.direction]} ${mdText(n)}${DIRECTION_WORD[r.direction]}`;
}

/**
 * The live or relayed treatment result block. A relayed result names only the
 * treatments the reply mentions: no exit codes, verification, copy or time.
 */
function liveResultLines(l: LiveEntries): string[] {
  if (l.live) {
    const x = l.live.result;
    return [
      `### ${TRUST_VIEW.live.label}: ${x.revivalVerified ? EXPORT_LABELS.liveVerified : EXPORT_LABELS.liveNotVerified}`,
      "",
      `Treatments ${x.applied.map(mdCode).join(", ") || "none"} applied in ${mdCode(x.copyDir)}${x.generatedAt ? ` at ${mdText(x.generatedAt)}` : ""}. ${TRUST_VIEW.live.meaning} The patient repo was not modified.`,
      "",
    ];
  }
  if (l.relayed) {
    const x = l.relayed.result;
    return [
      `### ${TRUST_VIEW.relayed.label}`,
      "",
      `The agent's reply contains a result line for the approved run (${x.applied.map(mdCode).join(", ") || "no treatments applied"}), but the command's own output was not found in the session history. ${TRUST_VIEW.relayed.meaning}`,
      "",
    ];
  }
  return [];
}

function resultLines(d: Dataset, l: LiveEntries): string[] {
  const t = d.treatment;
  const rows = deltaRows(d, l.live, l.relayed);
  const out = ["## Treatment and result", ""];
  if (t) {
    out.push("### Treatments on record", "");
    for (const p of t.proposals)
      out.push(`- ${mdCode(p.id)} **${mdText(p.name)}**: ${mdText(p.detail)}`);
    out.push("");
  }
  out.push(...liveResultLines(l));
  if (!t) out.push(EXPORT_LABELS.noTreatment, "");
  else {
    out.push(
      `### ${TRUST_VIEW.recorded.label}: ${t.revival.verified ? EXPORT_LABELS.recordVerified : EXPORT_LABELS.recordNotVerified}`,
      "",
      mdPara(t.revival.note),
      "",
      `> ${t.adoption ? EXPORT_LABELS.legacyCaveatWithAdoption : EXPORT_LABELS.legacyCaveat}`,
      "",
    );
  }
  if (rows.length === 0) return out;
  const used = [...new Set(rows.map((r) => r.source))];
  out.push("### Sources", "");
  for (const s of used)
    out.push(
      `- **${sourceLabel(s)}**: ${s === "reference" ? REFERENCE_SOURCE.meaning : TRUST_VIEW[s].meaning}`,
    );
  out.push("");
  for (const g of DELTA_GROUP_ORDER) {
    const rs = rows.filter((r) => r.group === g);
    if (rs.length === 0) continue;
    out.push(
      `#### ${DELTA_GROUP_TITLE[g]}`,
      "",
      "| Metric | Source | Before | After | Δ | Where the values come from |",
      "| --- | --- | ---: | ---: | ---: | --- |",
      ...rs.map(
        (r) =>
          `| ${mdText(r.metric)} | ${sourceLabel(r.source)} | ${mdText(r.before)} | ${mdText(r.after)} | ${deltaText(r)} | ${mdText(r.provenance)} |`,
      ),
      "",
    );
    for (const r of rs) {
      if (!r.reasons) continue;
      out.push(
        r.direction === "unchanged"
          ? `${mdText(r.metric)}: unchanged by the treatment: ${mdText(r.after)}. Reasons the evaluation gives:`
          : `${mdText(r.metric)}: reasons the evaluation gives:`,
        "",
        ...r.reasons.after.map((x) => `- After (treated copy): ${mdText(x)}`),
        ...r.reasons.before.map(
          (x) => `- Before (pristine copy): ${mdText(x)}`,
        ),
        "",
      );
    }
  }
  if (t) out.push(EXPORT_LABELS.recordFootnote, "");
  return out;
}

// --- Entry points ------------------------------------------------------------

/** The dashboard view of one dataset (plus its live result, if any) as Markdown. */
export function renderDiagnosisMarkdown(
  d: Dataset,
  live: LiveEntries = {},
): string {
  const lines = [
    ...verdictLines(d),
    ...provenanceLines(d, live),
    ...whyLines(d),
    ...barrierLines(d),
    ...classificationLines(d),
    ...nextActionLines(d.adoption),
    ...resultLines(d, live),
    "---",
    "",
    `Exported from AI-DLC Wall Doctor. Contains only what the dashboard shows for this dataset; nothing was re-measured for the export.`,
  ];
  return `${lines.join("\n")}\n`;
}

// --- Live diagnosis entry (Issue #86) ----------------------------------------
// The live entry holds a session's diagnosis line, not a recorded snapshot:
// there is no evidence, inventory or decision rule to export. It reuses the
// snapshot export's verdict, driver, barrier and next-action blocks, and keeps
// a diagnosis read from the command's own output (Measured (live)) apart from
// one only relayed in the agent's reply (Unverified (relayed), no values).

function liveDiagnosisLines(s: LiveState): string[] {
  const v = liveEntryView(s);
  const dx = v.diagnosis;
  const out: string[] = [];
  if (dx) {
    const verdict = ADOPTION_VERDICT_VIEW[dx.verdictKey];
    const a = liveAdoptionView(dx);
    out.push(
      `- Diagnosis: ${TRUST_VIEW.live.symbol} ${TRUST_VIEW.live.label} · ${LIVE_EXPORT_LABELS.fromTool} · diagnosed ${mdText(dx.generatedAt)}`,
      `- Adoption verdict: **${verdict.symbol} ${verdict.label}**${dx.provisional ? ` · ${EXPORT_LABELS.provisionalChip}` : ""}`,
      `- Baseline: AI-DLC ${mdText(dx.baseline.version)} / Target harness: ${mdText(dx.baseline.harness)}`,
      `- Barriers: ${mdText(verdictSummary(a))}`,
      dx.aidlc.present
        ? `- AI-DLC found in target: ${mdText(dx.aidlc.versions.join(", "))}`
        : `- ${EXPORT_LABELS.noAidlc}`,
      "",
      verdict.blurb,
      "",
      "## Why this verdict",
      "",
      ...driverLines(a),
      "",
      "### Engine reasons (as printed)",
      "",
      ...dx.verdictReasons.map((r) => `- ${mdText(r)}`),
      "",
    );
    const kinds = barrierKindRows(dx);
    out.push(`## Barriers (${dx.counts.total})`, "", "### By kind", "");
    if (kinds.length === 0) out.push(EXPORT_LABELS.noBarriers, "");
    else
      out.push(
        "| Check | Barriers | Auto-fixable | Need human work |",
        "| --- | ---: | ---: | ---: |",
        ...kinds.map(
          (k) => `| ${mdText(k.id)} | ${k.count} | ${k.auto} | ${k.human} |`,
        ),
        "",
      );
    dx.barriers.forEach((b, i) => out.push(...barrierHeadLines(b, i), ""));
    out.push(
      `### Unconfirmed: specific to this target (${a.unconfirmed.length})`,
      "",
      ...(a.unconfirmed.length === 0
        ? ["None. Counted in the verdict only when present."]
        : unconfirmedLines(a.unconfirmed)),
      "",
      `${LIVE_EXPORT_LABELS.noEvidence} Run \`npm run evaluate\` on the patient for file and line evidence.`,
      "",
      ...nextActionLines(a),
    );
  } else if (v.relayedOnly) {
    out.push(
      `## Diagnosis: ${TRUST_VIEW.relayed.label}`,
      "",
      `${TRUST_VIEW.relayed.symbol} ${TRUST_VIEW.relayed.label}: ${LIVE_EXPORT_LABELS.relayedDiagnosis}`,
      "",
    );
  } else {
    out.push("## Diagnosis", "");
    out.push(s.slot ? LIVE_EXPORT_LABELS.waiting : "No session yet.", "");
  }
  if (s.ignoredDiagnoses > 0)
    out.push(`> ${s.ignoredDiagnoses} ${LIVE_EXPORT_LABELS.ignored}`, "");
  return out;
}

/** The live diagnosis entry (one Crew session) as Markdown: only what the entry shows. */
export function renderLiveEntryMarkdown(s: LiveState): string {
  const v = liveEntryView(s);
  const name = v.targetName ?? "Live session";
  const lines = [`# AI-DLC adoption diagnosis (live): ${mdText(name)}`, ""];
  if (v.diagnosis?.provisional)
    lines.push(
      `> **${EXPORT_LABELS.provisionalChip}.** ${EXPORT_LABELS.provisionalNote}`,
      "",
    );
  lines.push(
    `- Live entry: run by the ${v.operator} ${LIVE_EXPORT_LABELS.entry}${v.targetPath ? ` · patient ${mdCode(v.targetPath)}` : ""}`,
    `- Session: ${s.slot ? mdCode(s.slot) : NO_VALUE} · status ${PANEL_STATUS_VIEW[v.status].label}${s.startedAt ? ` · started ${mdText(s.startedAt)}` : ""}`,
    ...(v.diagnosis ? [] : [""]),
    ...liveDiagnosisLines(s),
    "## Treatment and result",
    "",
  );
  const result = liveResultLines({ live: s.live, relayed: s.relayed });
  lines.push(
    ...(result.length ? result : ["No treatment result in this session.", ""]),
    "---",
    "",
    "Exported from AI-DLC Wall Doctor. Contains only what the live entry shows for this session; nothing was re-measured for the export.",
  );
  return `${lines.join("\n")}\n`;
}

/** File name for the live entry's "Download .md": patient name and diagnosis (or session start) time. */
export function liveMarkdownFileName(s: LiveState): string {
  const v = liveEntryView(s);
  const safe = (x: string) => x.replace(/[^A-Za-z0-9._-]+/g, "-");
  return `wall-doctor-live-${safe(v.targetName ?? "session")}-${safe(v.timestamp ?? "undated")}.md`;
}

/** File name for "Download .md": dataset id and snapshot date, plus "-live" when a live result is included. */
export function markdownFileName(d: Dataset, live: LiveEntries = {}): string {
  const safe = (s: string) => s.replace(/[^A-Za-z0-9._-]+/g, "-");
  const suffix = live.live || live.relayed ? "-live" : "";
  return `wall-doctor-${safe(d.id)}-${safe(d.measurement.generatedAt)}${suffix}.md`;
}
