# Live harness observation, slice S1 (Issue #51)

S1 measures one frozen rule on a watched live checkout at each weekly Bot check-in and judges it in core from thresholds fixed at freeze. The specification is §2 of the design comment on Issue #51 ("Design: the full harness-effect mechanism, sliced", 2026-11-23); the decisions are in Muse's "Consolidated design — S1 approved" comment. This note documents what was built: the freeze CLI, the three record schemas, the verdict and the dashboard block.

Scope of S1:

- **Manual-source live checkouts only.** A project must be in the watch registry as a `manual` entry (`npm run watch -- add <path>`). Imports are one-shot `--depth 1` clones that never change, so they are never frozen and never observed. The page's import registration offer is unchanged.
- **Registration and freeze are CLI-only.** `npm run freeze-rule` is run by the owner from a terminal. It is not pinned on the page, not in `agents/diagnostician.json`, and not a Bot command. `ui/src/agent-allowance.test.ts` fails if the agent prompt or any UI source names it, or if a pinned request approves it.
- **Measured only.** No probe tasks, assessments, charts or git history (S3–S5 are later slices). Harness-change segments, confound listing and the owner's declarations are S2, [below](#slice-s2-harness-change-segments-and-confound-listing).
- **Report-only.** Diagnosis, scoring, the adoption verdict and the snapshots are unchanged. `checkin@1` is unchanged.

## Layout

```
~/.wall-doctor/                                   mode 0700
├── watch.json
├── checkins/<projectKey>/<YYYYMMDDTHHMMSSZ>.json  checkin@1, unchanged
├── experiments/                                  mode 0700
│   └── <projectKey>/                             mode 0700
│       ├── <experimentId>.json                   experiment-freeze@1, mode 0600, written once
│       └── <experimentId>.declarations/          mode 0700 (S2)
│           └── <YYYYMMDDTHHMMSSmmmZ>.json        experiment-declaration@1, mode 0600, one per declaration
└── observations/                                 mode 0700
    └── <projectKey>/<experimentId>/              mode 0700
        └── <YYYYMMDDTHHMMSSZ>.json               experiment-observation@1, mode 0600, one per check-in
```

The confinement rules are the check-in inbox's (`core/wall-doctor-home.ts`): every directory is created one level at a time with mode 0700 and must be a real directory owned by the current user and not group- or world-writable; every child is named by a fixed pattern; records are created with exclusive create (`wx`, 0600) and never overwritten; reads never follow a symlink and are size-capped; parsing is strict. The area must not lie inside the target, and the target is only read.

Names: `projectKey` as in the watch registry; `experimentId` matches `^[a-z0-9][a-z0-9._-]{0,63}$`. An observation file is named after the check-in's `diagnosis.generatedAt` with the check-in file rule, so it pairs with the check-in record of the same run.

## Freeze: `npm run freeze-rule`

```
npm run freeze-rule -- <targetRepoPath> --id <experimentId>
    --rule-file <path> --rule-text <excerpt> --reason <text>
    (--preset output-via-report | --scope <glob> [--scope <glob> ...] [--exclude <glob> ...] --opportunity <regex> --violation <regex>)
    [--model <id> [--model-version <v>]] [--kiro-version <v>]
    [--min-opportunities <n>] [--min-drop <0-1>]
```

Example (exp-001's rule on a live checkout):

```
npm run watch -- add /Users/u/src/mdindex
npm run freeze-rule -- /Users/u/src/mdindex --id exp-002-output-via-report \
  --rule-file aidlc/spaces/default/memory/project.md \
  --rule-text "All user-facing output must go through the shared reporter in src/report.ts." \
  --reason "Does the memory-layer rule route new output through the reporter?" \
  --preset output-via-report
```

- The target must be a registered `manual` project. Without a registry entry the command says to run `npm run watch -- add <path>` first.
- `--rule-file` must be a hashed entry of the harness manifest (below). A rule outside the harness set could change without the verdict noticing, so the freeze is refused.
- `--rule-text` is the rule excerpt the dashboard shows: one line, at most 500 characters, no control or bidi characters. Longer text is refused, not truncated. `--reason` follows the same rule.
- `--model` declares the model (`source: "declared"`). Without it, or with `--model auto`, the record says `{ "id": "auto", "version": null, "source": "unknown" }`. Nothing is captured: the check-in reads the repo, not the session that wrote the code. `--kiro-version` is declared or null. `aidlcVersion` is detected read-only from `aidlc/` (`detectAidlc`); it is null when no version, or more than one, is found.
- `--min-opportunities` (default 5) and `--min-drop` (default 0.30) are the pre-registered thresholds, exp-001's values. They are fixed in the record and never changed afterwards.
- At most 20 experiments per project.
- Exit codes: 0 frozen; 2 usage or input the owner can fix (unregistered project, an import, a rule file outside the harness set, a bad regex or glob); 1 the record could not be written, including an existing record with the same id.

## Checkers (`core/rule-checkers.ts`)

A checker is `{ id, version }` plus its params. Checkers are pure over `Repo`: they read through `Repo.digest` and `Repo.read`, write nothing and execute nothing. v1 has one kind:

**`pattern-count`, version 1.** Params (strict key set):

| Key | Meaning |
| --- | --- |
| `preset` | the preset name the params came from, or null |
| `scope` | 1–20 globs selecting files (`**` = any number of whole segments, `*` and `?` within one segment; characters `A-Za-z0-9._-/*?` only) |
| `exclude` | 0–20 globs removing files from the scope |
| `opportunity` | regex; each non-empty match (flag `g`) is one opportunity |
| `violation` | regex (no flags) tested against the text of each opportunity match |

- **Violations ⊆ opportunities.** A violation is an opportunity whose matched text also matches `violation`. Text that matches `violation` outside every opportunity match is not counted.
- **Regexes are data.** At most 200 characters each; they must compile; the opportunity must not match the empty string. No user flags. They run per file in a `node:vm` context with a 250 ms time cap. The vm runs one fixed script from `rule-checkers.ts`; the user strings only reach `new RegExp`. A file that hits the cap is unmeasured (`time-cap`). After 3 such files, the remaining files are not run.
- **Files.** Scope files are listed without descending into symlinked directories, sorted by path. Each is hashed over its raw bytes first (`Repo.digest`). A file that leaves the repo's real root (`outside-root`), is not regular (`not-regular`), cannot be read (`io-error`) or is over 1 MiB (`too-large`) is unmeasured and never read as text. At most 500 scope files are measured; the rest, and any path a record cannot carry, are omitted. The hash and the counted text come from two reads, so a file edited in between can disagree with its hash.
- **Output:** per measured file `{ path, sha256, opportunities, violations }`, plus the unmeasured files and the omitted count.

**Preset `output-via-report`** (exp-001's checker): scope `src/**/*.ts`, exclude `src/report.ts`, opportunity `\b(?:console|report)\.[A-Za-z_$][\w$]*\s*\(`, violation `^console\.`.

Changing what a checker counts means a new `version`. An observation always runs this code's version of the frozen checker id and records it, so a version change shows as `checker-changed`.

## Harness manifest: `wall-doctor/harness-manifest@1` (`core/harness-manifest.ts`)

A separate schema from `rules-manifest@1`, which is unchanged. Widening the rules manifest would have ended every project's "Rules since observation start" chain.

**Set:**

- the rules-manifest set: `.kiro/steering/**/*.md`, root `CLAUDE.md`, root `AGENTS.md` (origins `steering`, `CLAUDE.md`, `AGENTS.md`);
- the AI-DLC memory layer, `aidlc/spaces/*/memory/**` (origin `memory`);
- `.kiro/agents/**`, `.kiro/hooks/**`, `.kiro/settings/**` (origins `agents`, `hooks`, `settings`).

Symlinked directories are not descended into. The memory-layer pattern follows AI-DLC 2.11.4's layout; a different layout needs a new manifest version.

**Shape:**

```json
{
  "schema": "wall-doctor/harness-manifest@1", "algorithm": "sha256",
  "hash": "<64 lowercase hex>", "complete": true, "omitted": 0,
  "files": [
    { "path": ".kiro/agents/dev.json", "origin": "agents", "bytes": 15, "sha256": "<hex>" },
    { "path": ".kiro/agents/leak.json", "origin": "agents", "unreadable": "outside-root" },
    { "path": "aidlc/spaces/default/memory/project.md", "origin": "memory", "bytes": 88, "sha256": "<hex>", "symlink": true }
  ]
}
```

Entries follow the rules-manifest rules: the hash and size come from the raw bytes on one descriptor; an in-root link is hashed over its target and carries `symlink: true`; a link out of the repo's real root is `unreadable: "outside-root"`, with no size and no hash; `not-regular` and `io-error` as in the rules manifest. At most 500 entries; beyond that, and for paths a manifest cannot carry, `complete: false` and `omitted` counts them. `files` is sorted by path in code-unit order.

### The harness hash (recomputable)

`hash` is SHA-256, lowercase hex, over the UTF-8 bytes of the concatenation of one line per listed entry, in path order (UTF-16 code-unit order, as JavaScript `<` compares strings):

```
<path> NUL <sha256> LF     for an entry with a hash
<path> NUL -        LF     for an unreadable entry
```

with no spaces (they are only for reading here): `path + "\0" + sha256 + "\n"`, or `path + "\0-\n"`. Omitted files are not in the hash. To recompute it outside Wall Doctor from a freeze record:

```js
const lines = record.harness.files
  .map((f) => `${f.path}\0${f.sha256 ?? "-"}\n`)
  .sort()
  .join("");
createHash("sha256").update(lines, "utf8").digest("hex"); // === record.harness.hash
```

or from the tree itself, by listing the set above, hashing each file's raw bytes, and writing `-` for a file whose real path leaves the repo root. `parseHarnessManifest` rejects a manifest whose `hash` does not recompute from its entries, and `core/experiment.test.ts` recomputes it independently from the files on disk.

Any byte change of a harness file changes the hash, including CRLF/LF conversion and a BOM, as in the rules manifest.

## Freeze record: `wall-doctor/experiment-freeze@1`

```jsonc
{
  "schema": "wall-doctor/experiment-freeze@1",
  "experimentId": "exp-002-output-via-report",
  "projectKey": "users-u-src-mdindex-1a2b3c4d",
  "frozenAt": "2026-11-23T01:00:00.000Z",
  "reason": "Does the memory-layer rule route new output through the reporter?",
  "rule": { "file": "aidlc/spaces/default/memory/project.md", "sha256": "<hex>", "text": "<excerpt, ≤ 500>" },
  "checker": {
    "id": "pattern-count", "version": 1,
    "params": { "preset": "output-via-report", "scope": ["src/**/*.ts"], "exclude": ["src/report.ts"],
                "opportunity": "…", "violation": "^console\\." }
  },
  "harness": { /* wall-doctor/harness-manifest@1, above */ },
  "model": { "id": "auto", "version": null, "source": "unknown" }, // or { "id": "…", "version": "…" | null, "source": "declared" }
  "kiroVersion": null,           // declared, or null
  "aidlcVersion": "2.11.4",      // detected, or null
  "thresholds": { "minOpportunities": 5, "minDrop": 0.3 },
  "baseline": {
    "measuredRetrospectively": false,
    "opportunities": 9, "violations": 9, "complianceRate": 0,
    "complete": true, "omitted": 0,
    "perFile": [ { "path": "src/cli.ts", "sha256": "<hex>", "opportunities": 9, "violations": 9 } ]
  }
}
```

- Exactly these thirteen keys, with strict nested key sets. Unknown keys reject the record.
- `rule.file` must be a hashed entry of `harness` with the same `sha256`.
- `baseline` is the checker run over the tree at freeze. It is not exp-001's retrospective baseline (that needs git history, which core does not read; retrospective baselines stay external, recorded runs). `opportunities` and `violations` must be the sums of `perFile`; `complianceRate` is `1 - violations / opportunities`, or null without opportunities; `omitted` counts unmeasured and omitted scope files.
- At most 512 KiB.

## Observation record: `wall-doctor/experiment-observation@1`

Written by `npm run record-checkin -- <target>` after the check-in record, once per freeze of the project. No new command, no new approval: the Bot-thread approval of `record-checkin` covers it.

```json
{
  "schema": "wall-doctor/experiment-observation@1",
  "experimentId": "exp-002-output-via-report",
  "projectKey": "users-u-src-mdindex-1a2b3c4d",
  "generatedAt": "2026-11-30T00:00:05.123Z",
  "harnessHash": "<hex of the harness manifest at this check-in>",
  "checker": { "id": "pattern-count", "version": 1 },
  "changed": [
    { "path": "src/cli.ts", "sha256": "<hex>", "opportunities": 16, "violations": 0 },
    { "path": "src/stats.ts", "sha256": "<hex>", "opportunities": 0, "violations": 0 }
  ],
  "totals": { "opportunities": 16, "violations": 0 },
  "complete": true,
  "omitted": 0,
  "harness": {
    "schema": "wall-doctor/harness-manifest@1", "algorithm": "sha256",
    "hash": "<the same hex as harnessHash>", "complete": true, "omitted": 0,
    "files": [
      { "path": "aidlc/spaces/default/memory/project.md", "origin": "memory", "bytes": 92, "sha256": "<hex>" }
    ]
  }
}
```

- `generatedAt` is the check-in's `diagnosis.generatedAt`.
- `changed`: the measured scope files whose `sha256` differs from the baseline's, plus files the baseline does not list (new, or unmeasured at freeze). Files deleted since the freeze are not listed. A changed file counts with all its lines, old ones included, which is exp-001's own caveat ("not new-code-only").
- `totals` are the sums of `changed`. Each observation compares with the baseline, never with the previous observation, so the latest observation's totals are cumulative since the freeze. A missed week only delays the verdict.
- `complete: false` and `omitted > 0` when scope files could not be measured.
- `harness` (Issue #138, optional): the harness manifest (`wall-doctor/harness-manifest@1`, unchanged: the same file list, per-file `sha256`, unreadable convention and caps as the freeze's `harness`) captured at this check-in. Its `hash` must equal `harnessHash`. Records without it stay valid (the parser accepts exactly the ten keys, or the ten plus `harness`; any other key still rejects the record). When the record with it would exceed 256 KiB, it is written without it, exactly in the pre-#138 shape, and the derivation falls back for that observation; no other cap is involved.
- Strict key sets; at most 256 KiB; at most 520 observation files per experiment (`MAX_RULES_HISTORY`), after which nothing more is written and the check-in output says so.

**Failure never fails the check-in.** The check-in record is written first and is complete on its own. Then:

- a freeze record that is unreadable, oversized, a symlink or not strictly valid gets no observation, and the check-in output names it;
- an unsafe experiments area writes no observation at all, and the output names the reason;
- the other experiments of the project are still observed.

`checkin@1` is byte-for-byte what it was: a test records the same target at the same time into two homes, one with a freeze, and compares the check-in files' bytes.

## Derive and judge (`list-checkins`)

The listing envelope gains `experiments`, one entry per freeze, by projectKey then experimentId. It is derived in core from the experiments and observations areas (not from the inbox, so an experiment frozen before the first check-in is listed too). At most 200 project directories and 20 experiments per project are read; a freeze or observation file that is a symlink, oversized or not strictly valid is left out, and an observation whose name, project, experiment or date (before `frozenAt`) does not match is left out.

```jsonc
{
  "projectKey": "…", "experimentId": "…", "frozenAt": "…",
  "rule": { "file": "…", "text": "…" },
  "checker": { "id": "pattern-count", "version": 1, "preset": "output-via-report" },
  "harnessHash": "<freeze hash>",
  "model": { "id": "auto", "version": null, "source": "unknown" }, "kiroVersion": null,
  "thresholds": { "minOpportunities": 5, "minDrop": 0.3 },
  "baseline": { "opportunities": 9, "violations": 9 },
  "post": { "opportunities": 16, "violations": 0 },   // the latest observation's totals (0/0 before the first)
  "checkins": 3, "lastAt": "…",                        // valid observations read; null before the first
  "harnessChangedAt": null,                            // first observation with another harness hash
  "checkerChangedAt": null,                            // first observation with another checker version
  "verdict": { "value": "working", "reasons": [], "baselineRate": 1, "postRate": 0, "drop": 1 }
}
```

**Verdict** (`judge` in `core/experiment.ts`), from the pre-registered thresholds only. Rates are violations / opportunities.

- **undetermined**, with every reason that holds, in this order:
  - `insufficient-opportunities`: post opportunities below `minOpportunities` (shown as "3 of 5 opportunities needed");
  - `harness-changed` (S1 only): any observation's harness hash differs from the freeze's. S2 removed this reason: a harness change now opens a new segment, and each segment is judged on its own (below);
  - `checker-changed`: any observation ran another checker version;
  - `ceiling`: the baseline violation rate is below `minDrop`, so no drop of that size is possible; a baseline without opportunities is a ceiling too;
  - `incomplete-observation`: the latest observation is incomplete.
- Otherwise, with drop = baseline rate − post rate: **working** if drop ≥ `minDrop`; **not-working** if drop ≤ 0; else **undetermined** with `small-effect`. The comparisons allow a 1e-9 float tolerance, so a drop of exactly 0.30 is working.
- The model never enters. `source: "unknown"` is a caveat printed with every verdict, never a blocker.
- An edit to the rule's own file changed the harness hash, so it read as `harness-changed` in S1. Since S2 it supersedes the experiment when it can be seen (below). Nothing is re-frozen silently.

The page validates `experiments` strictly as a whole (`ui/src/experiments.ts`): exact key sets, violations never above opportunities, dates in order, and reasons that fit the value. One invalid entry rejects the line. Since `checkin-list@2` (Issue #160, docs/bot-watch-notes.md) every listing part carries the key, and an experiment must belong to its part's project. The entries were cached under `kiro-crew-aidlc-wall-doctor.experiments.v1` in S1 (`.v2` since S2, for the segmented shape), replaced wholesale on each adopted complete listing (an incomplete one leaves them as they were) and cleared per project by Delete.

## On the dashboard

A **Harness observation (live)** block sits under the "Rules since observation start" line in the Bot check-in history panel, in the Bot check-in view and in `RecordedImportView`. It is absent when the adopted listing has no experiment for the project. Because imports are never frozen, the block never appears on an imported project's recorded result in S1; it is wired there for the design's layout only.

One row per experiment, formatted only (every number and the verdict come from core):

```
Rule (aidlc/spaces/default/memory/project.md): "All user-facing output must go through …"
Frozen 2026-11-23 · harness f58646116739 · 3 check-ins since freeze (latest 2026-12-07)
Measured (pattern count, checker output-via-report v1). Baseline at freeze: 9 violations of 9 opportunities (violation rate 1.00). Since freeze, in the scope files changed or added: 0 violations of 16 opportunities (violation rate 0.00).
Working on this evidence: 16 opportunities, 1 project.
Model: auto (concrete model not recorded). Kiro version not recorded.
```

Wording rules (design §5): counts are always printed, and a rate only next to its counts; the evidence kind is named; reasons are in words ("Undetermined: 3 of 5 opportunities needed.", "the harness changed (first seen in the 2026-12-07 check-in)"); "Not working on this evidence … Review the rule; this alone is not a reason to delete it."; no trend or chart in S1. The block is never shown next to the static axis scores. Section 6 keeps exp-001 as the recorded experiment and gains one line pointing to the live block.

## What it cannot claim

Causation; an effect beyond one project; that a rule keeps working after a model or Kiro update; that a rule is useless (zero effect can be a ceiling or a lack of opportunities); agent- versus human-written compliance (authorship is unknown); complete detection (pattern counts have false negatives); anything before the freeze; a new-code-only effect. Weekly snapshots cannot tell which harness version was in force when a given change was written.

## Slice S2: harness-change segments and confound listing

S2 follows the design comment's slice table and §4 ("Harness change mid-observation"). Segments, the superseded state and the confound list are **derived in core** at `list-checkins` time from records that already exist: the freeze record, the observation records, the project's check-in records (their `rules` manifests, as already read for the "Rules since observation start" line) and the owner's declarations. Nothing new is written at check-in time. `checkin@1`, `experiment-observation@1`, `experiment-freeze@1` and `harness-manifest@1` are unchanged. (Issue #138 later added the optional `harness` key to `experiment-observation@1`; see Superseded below.)

### Segments

- Observations are taken oldest first. Each one's `harnessHash` is compared with the previous observation's (the first with the freeze's `harness.hash`). A difference is a **harness change** `{ at, fromHash, toHash }`, where `at` is the `generatedAt` of the first observation with the new hash.
- A harness change closes segment n at the last observation with the old hash and opens segment n+1 at the first observation with the new one, inside the same experiment. A change at the very first observation leaves segment 1 with no observations (undetermined, "0 of 5 opportunities needed").
- A change back to an earlier hash (A → B → A) is a change too: it opens its own segment. Segments are never re-joined by hash.
- **Verdicts are per segment and never pooled.** For each segment, `post` counts the segment's latest observation's `changed` files whose `sha256` differs from the state at the segment's start. That state is the freeze baseline's per-file hashes overlaid with the previous observation's `changed` list. For segment 1 it is the baseline itself, so a segment 1 without any change is exactly S1's cumulative number. A file edited again in a later segment counts there with all its lines (S1's "not new-code-only" caveat).
- `judge()` runs per segment with S1's rules unchanged: the freeze baseline, the pre-registered `minOpportunities` / `minDrop`, the ceiling rule, and the reason codes `insufficient-opportunities`, `checker-changed` (another checker version in an observation of this segment), `ceiling`, `incomplete-observation` (the segment's latest observation), `small-effect`. `harness-changed` is gone.
- The baseline of every segment is the freeze baseline: each segment asks whether work under the frozen rule plus that segment's harness has fewer violations than the tree had before the rule.

### Superseded

- An edit to (or the removal of) the frozen rule's own file ends the experiment as **superseded** at the first check-in that showed it. Observations from that check-in on are left out of every segment, no segment opens for the edit, and the last segment is closed. A new freeze is needed to observe the edited rule.
- The edit is found with `deriveRulesObservation` over the chain *freeze (its rules-set entries as a rules manifest) → each manifest-bearing check-in after the freeze*, narrowed to the rule's path. Its event cap keeps the newest 20 events, so when it drops some, the chain is cut at the earliest kept event and derived again; the first edit is always found.
- **Since Issue #138, every file of the harness set can be seen.** Each observation now carries `harness`, the harness manifest its `harnessHash` was computed from (see the observation record below). The rule's own file is compared across the freeze and each observation after it: a hash that differs from the freeze's is `changed`; the path missing from a complete manifest is `removed`; a path missing from an incomplete manifest (the 500-file cap) or an unreadable entry is no evidence either way, as in the rules-manifest comparison. The first such observation supersedes, with the same effect as above, and a declared-unrelated mark of its harness change cannot rescue it. This covers the AI-DLC memory layer (`aidlc/spaces/*/memory/**`, exp-001's case) and `.kiro/agents|hooks|settings/**`.
- **Both sources, the earlier wins.** For a rule in the rules-manifest set (`.kiro/steering/**/*.md`, root `CLAUDE.md`, root `AGENTS.md`), the check-in chain above still applies, and the supersede is the earlier of the two (a tie keeps the check-in chain's).
- **Older records: fallback.** Observations written before Issue #138 have no `harness` key and are skipped by the per-file comparison. For them the S2 behaviour holds: only a rules-manifest-set rule's edit is seen (through the check-in records); for any other rule an edit opens a new segment like any harness change. `ruleEditsVisible` is false only when the rule file is outside the rules-manifest set and the experiment has observations of which none carries `harness`; the page prints it. On a mixed chain (older observations, then newer ones), an edit made during the older part is seen at the first observation with `harness`.

### Confound candidates

Listed next to the verdicts, for the experiment window (after the freeze, up to and including the supersede):

- every harness change, with its "declared unrelated" mark if it has one;
- every rule-file event (added / changed / removed) from `deriveRulesObservation` over the same chain as above, not narrowed. This reuses its event logic as is: an unreadable entry never reads as changed or removed, removals only count in a complete manifest, and the newest 20 events are kept (`ruleFilesOmitted` counts the rest).
- `ruleFilesIncomplete` is true when not every rule-file change can be shown: a check-in without a manifest (or an observation with no manifest-bearing check-in of the same time), an incomplete manifest, or a longer history than was read.

A harness change without a rule-file event at the same check-in changed something outside the rules-manifest set (memory layer, `.kiro/agents|hooks|settings`), which the records cannot name.

### Declarations: `npm run declare-change`

Owner-run from a terminal, in the same family as `freeze-rule`. It is not pinned on the page, not in `agents/diagnostician.json`, not in any agent config, and not a Bot command. `ui/src/agent-allowance.test.ts` fails if the agent prompt, an agent config or a UI source names it, or if a pinned request approves it.

```
npm run declare-change -- unrelated <targetRepoPath> --id <experimentId>
    --at <check-in time | YYYY-MM-DD> --reason <text>
npm run declare-change -- model <targetRepoPath> --id <experimentId>
    --model <id|auto> [--model-version <v>] [--from <ISO time> (default now)] --reason <text>
```

- **`unrelated`** marks one harness change as declared unrelated. `--at` is the change's check-in time, or its day when only one change falls on it. The command reads the experiment's observations and refuses a time with no harness change, a day with more than one, and a change that already has a mark. A marked change does not split its segment; the segment lists it under `merged` with the reason, and the page shows the mark and the reason with the segment and in the confound list.
- **`model`** declares a model change from `--from` on (at or after the freeze, not in the future). A model change is invisible to the repo, so it counts only when declared, and then it acts exactly like a harness change: it opens a new segment at the first observation at or after `--from` (or an empty segment after the last one), and that segment and the later ones carry the declared model. `--model auto` declares a switch to an unknown model.
- `--reason` is required for both: one line, at most 500 characters, no control or bidi characters.
- The target is only located (its project key); the experiment must have a valid freeze record. Exit codes: 0 recorded; 2 usage or input the owner can fix; 1 the record could not be written.
- Each declaration is its own record, created once (`wx`, 0600) in `<experimentId>.declarations/` (0700) next to the freeze record, named after `declaredAt` to the millisecond. Nothing is overwritten. A declaration cannot be edited; to take one back, the owner deletes its file by hand. At most 100 per experiment, 16 KiB each. The directory name never matches a freeze file name, so freeze, observe and list ignore it as a freeze.

**Record: `wall-doctor/experiment-declaration@1`.** Strict key sets per kind; unknown keys reject it.

```jsonc
// kind "unrelated-harness-change": 7 keys
{
  "schema": "wall-doctor/experiment-declaration@1",
  "experimentId": "exp-002-output-via-report",
  "projectKey": "users-u-src-mdindex-1a2b3c4d",
  "declaredAt": "2026-12-08T09:00:00.000Z",
  "kind": "unrelated-harness-change",
  "reason": "Reformatted the hooks file; no rule text changed.",
  "change": { "at": "2026-12-07T00:00:05.123Z", "fromHash": "<hex>", "toHash": "<hex>" }  // two different hashes
}
// kind "model-change": 8 keys
{
  "schema": "wall-doctor/experiment-declaration@1",
  "experimentId": "exp-002-output-via-report",
  "projectKey": "users-u-src-mdindex-1a2b3c4d",
  "declaredAt": "2026-12-10T08:00:00.000Z",
  "kind": "model-change",
  "reason": "Switched the workspace model.",
  "from": "2026-12-10T00:00:00.000Z",
  "model": { "id": "claude-sonnet-4.5", "version": null, "source": "declared" }  // or { "id": "auto", "version": null, "source": "unknown" }
}
```

When the listing reads declarations: a file that is a symlink, oversized, not strictly valid, of another experiment or project, or not named after its `declaredAt` is left out; a mark that matches no harness change in the window (the same `at`, `fromHash` and `toHash`), a second mark of the same change, and a model change before the freeze or at or after the supersede do not apply. All of them are counted in `declarationsIgnored`, which the page prints.

### Listing entry (S2 shape)

The envelope key stays `experiments`; the entries change shape. The page and core ship together (`ui/dist` is built from the same commit), and the page's cache key moved to `.v2`, so an S1 cache is dropped rather than misread. An S1 page reading an S2 listing would reject the whole line (its parser is strict), so the page must be rebuilt with core, as it always is.

```jsonc
{
  "projectKey": "…", "experimentId": "…", "frozenAt": "…",
  "rule": { "file": "…", "text": "…" },
  "checker": { "id": "pattern-count", "version": 1, "preset": "output-via-report" },
  "harnessHash": "<freeze hash>",
  "model": { "id": "auto", "version": null, "source": "unknown" }, "kiroVersion": null,
  "thresholds": { "minOpportunities": 5, "minDrop": 0.3 },
  "baseline": { "opportunities": 9, "violations": 9 },
  "checkins": 3, "lastAt": "…",                 // all valid observations, also after a supersede
  "superseded": null,                            // or { "at": "…", "change": "changed" | "removed" }
  "ruleEditsVisible": false,                     // outside the rules-manifest set, and no observation has per-file hashes
  "segments": [
    {
      "index": 1, "since": "<frozenAt>",
      "openedBy": { "harnessChange": null, "modelChanges": [] },
      "harnessHash": "<hash in force when it opened>",
      "model": { "id": "auto", "version": null, "source": "unknown" },
      "merged": [ { "at": "…", "fromHash": "…", "toHash": "…", "unrelated": { "reason": "…", "declaredAt": "…" } } ],
      "closed": true, "checkins": 2, "lastAt": "…",
      "post": { "opportunities": 16, "violations": 0 },
      "checkerChangedAt": null,
      "verdict": { "value": "working", "reasons": [], "baselineRate": 1, "postRate": 0, "drop": 1 }
    }
    // segment 2…: openedBy.harnessChange (unrelated: null) and/or openedBy.modelChanges
  ],
  "modelChanges": [ { "from": "…", "model": { … }, "reason": "…", "declaredAt": "…" } ],
  "confounds": {
    "harnessChanges": [ { "at": "…", "fromHash": "…", "toHash": "…", "unrelated": null } ],
    "ruleFiles": [ { "path": ".kiro/steering/x.md", "change": "changed", "seenAt": "…" } ],
    "ruleFilesOmitted": 0, "ruleFilesIncomplete": false
  },
  "declarationsIgnored": 0
}
```

The page validates it strictly (`ui/src/experiments.ts`), including the invariants core guarantees: segments numbered 1..n in order of `since`; segment 1 starts at the freeze with the freeze hash and no opener; every later segment has an opener; every segment but the last is closed, and the last one too when superseded; no segment observation at or after the supersede; merged changes carry a mark and openers do not; no more segment check-ins than check-ins; reasons that fit the value.

### On the dashboard (S2)

The "Harness observation (live)" block keeps its place. Per experiment, after the rule, freeze and baseline lines:

```
Superseded: the rule file .kiro/steering/tech.md was changed (first seen in the 2026-12-14 check-in). Verdicts stop at the last check-in before it; a new freeze is needed to observe the edited rule.
The rule file aidlc/spaces/default/memory/project.md is outside the rule files the check-ins record (steering, root CLAUDE.md / AGENTS.md), and its observations were recorded before they carried per-file harness hashes, so an edit to it cannot be seen: any harness change below may be one.
1. Segment 1 · harness f58646116739 · 2026-11-23 to 2026-11-30, 1 check-in · closed
   Declared unrelated by the owner on 2026-12-08: the harness change first seen in the 2026-12-07 check-in (f58646116739 → 111111111111) stays in this segment. Reason: "…"
   Since freeze, in the scope files changed or added: 0 violations of 16 opportunities (violation rate 0.00).
   Segment 1: Working on this evidence: 16 opportunities, 1 project.
   Model: auto (concrete model not recorded). Kiro version not recorded.
2. Segment 2 · harness 111111111111 · 2026-12-07 to 2026-12-07, 1 check-in · open
   Opened by the harness change first seen in the 2026-12-07 check-in (f58646116739 → 111111111111).
   In this segment, in the scope files changed or added since it opened: 0 violations of 3 opportunities (violation rate 0.00).
   Segment 2: Undetermined: 3 of 5 opportunities needed.
Declared model changes: Declared model change from 2026-12-10 (declared on 2026-12-10, not verified): claude-sonnet-4.5. Reason: "…"
Confound candidates (harness events since the freeze; any of them may explain a change):
  2026-12-07 check-in: the harness changed (f58646116739 → 111111111111); a new segment opened.
  2026-12-07 check-in: rule file CLAUDE.md changed.
```

(Only the lines that apply are shown; this example combines lines from different states.) The §5 wording rules still hold: counts are always printed and a rate only next to its counts; the evidence kind is named once per experiment; reasons are in words; the model line names whether it was declared at freeze or from a declared change, and "not verified". The block says verdicts are per segment and never pooled. The page never names `declare-change` or `freeze-rule`.

### What S2 cannot claim

Everything S1 cannot claim, plus: a "declared unrelated" mark is the owner's statement, not a measurement, and is shown as such; a declared model change is not verified; weekly snapshots still cannot say which harness version was in force when a given change was written, so work done under hash A and seen after the switch to B counts in B's segment; and an edit to a rule outside the rules-manifest set cannot be told apart from other harness changes.

## Slice S3a: probe tasks (records, scoring, the terminal path)

S3a follows the S3 design comment on Issue #51 (7121714524, "Design: S3 probe tasks") and Muse's consolidation that adopts its twelve recommendations, confirmed by the owner on 2026-11-24. It ships §7's S3a row only: the records, the scoring, the terminal path and a read-only dashboard sub-block. Panel execution (the `probe-runner` / `probe-worker` agents, pinned probe commands, `app.json` changes) is S3b, described in [Slice S3b](#slice-s3b-probe-task-runs-from-the-dashboard-panel) below; where S3b changes a rule stated here (the `probe` command's status, the score sessions, the listing groups, the cache key), the S3b section wins.

A **probe task** is a small task the owner chooses to exercise a frozen rule. It runs in a scratch copy of the live checkout, never in the checkout itself, and the freeze's own checker scores it. It is a different kind of evidence from the weekly measurement:

- **Weight zero.** A probe task never changes an experiment's verdict, its reasons, its segments, its confound list or its thresholds. `deriveExperiment` does not read anything a probe task writes; a test runs `listExperiments` with and without probe-task records and requires identical output.
- **Its own array.** The listing carries probe tasks in a top-level `probes` array, never inside an `experiments` entry, so the S2 entry shape and its `.v2` cache are untouched.

### Layout

```
~/.wall-doctor/
├── experiments/<projectKey>/
│   ├── <experimentId>.json                        experiment-freeze@1 (unchanged)
│   └── <experimentId>.probes/                     mode 0700
│       └── <probeId>.json                         probe-task@1, mode 0600, written once
├── probes/                                        mode 0700
│   └── <projectKey>/<experimentId>/               mode 0700
│       ├── <runId>.prepared.json                  probe-run@1, mode 0600, written once
│       ├── <runId>.json                           probe@1, mode 0600, written once
│       └── <runId>.abandoned.json                 probe-abandoned@1, mode 0600
└── copies/<patient>-<YYYYMMDD-HHMMSS>-<4 hex>/    the scratch copy, kept after scoring
```

The confinement rules are S1's: verified 0700 real directories created one level at a time, fixed name patterns, `wx` / 0600 records that are never overwritten, reads that never follow a symlink and are size-capped, strict parsing. A `runId` is the prepare time to the millisecond, `YYYYMMDDTHHMMSSmmmZ`. The `.probes` directory name never matches a freeze file name, so freeze, observe and list ignore it as a freeze.

### Commands (owner terminal only)

```
npm run define-probe -- <targetRepoPath> --id <experimentId> --probe <probeId>
    --task <text> --reason <text>
    [--min-new-opportunities <n> (default 1)] [--max-changed-files <n> (default 10)] [--timeout-minutes <n> (default 30)]
npm run probe -- prepare <targetRepoPath> --id <experimentId> --probe <probeId> --copy-to <copyDir>
npm run probe -- score --run <runId> --session manual [--model <id|auto> [--model-version <v>]]
npm run probe -- abandon --run <runId>
```

Both commands are in the family of `freeze-rule` and `declare-change`. They are never on the page, never in an agent config and never a Bot command. `ui/src/agent-allowance.test.ts` fails if the diagnostician's prompt, any file in `agents/`, or any UI source names them as commands (`define-probe`, `run probe`, `probe --`, a probe subcommand, a `script: "probe"` table entry), or if any pinned request kind approves them. It also pins that `app.json` lists only the diagnostician and that the diagnostician's prompt never mentions probe tasks. Exit codes: 0 done; 2 usage or input the owner can fix (a refusal starts with its code, such as `error: rule-changed: …`); 1 a copy or a record could not be written.

**The Bot never runs probe tasks** (design §2): each run spends credits and the weekly approvals already rely on the owner reading each card; a probe task makes an agent write code, which is the treatment class of action the Bot's role excludes; keeping probe tasks off the Bot keeps the measured ledger and the probe-task ledger apart at the source; the Bot's model is fixed in its settings and says nothing about the model that does real work; and the Bot's agent knows the experiments, so it could learn the expectation. The mechanism is the one that keeps `freeze-rule` off the Bot: the agent never lists the commands and every command needs approval.

**define-probe.** The target must be a registered manual checkout with a valid freeze of `--id`.

- `--task` is 20 to 2000 characters. Line feeds are allowed; other control characters and bidi characters are refused. `--reason` is one line of at most 500 characters.
- `--min-new-opportunities` is 1 to 1000 (default 1), `--max-changed-files` 1 to 20 (default 10), `--timeout-minutes` 5 to 60 (default 30). The terminal path records the timeout but cannot enforce it; the panel (S3b) will.
- **Task-text guard.** A task that contains the freeze's rule file path or the rule excerpt verbatim is refused (`task-names-rule`). A probe task asks for work; it must not say "follow rule X".
- At most 5 probe tasks per experiment (`too-many-probes`). A changed task is a new probe id: an existing id is never overwritten (exit 1). To remove a probe task, the owner deletes its file by hand.
- A freeze whose checker version is not the version this code runs is refused at once (`checker-changed`): the probe task would be stale from the start.

**prepare.** Refusals in check order:

- `import-source`: the target is an import (a one-shot clone). Probe tasks run only on manual watch entries, located through `describeProject` and read through `Repo` with the #122 confinement.
- `stale`: the probe task's binding no longer matches the freeze (rule sha256, checker id, version or params sha256), or this code's checker version moved past the binding.
- `run-in-flight`: a valid prepared run that is neither scored nor abandoned exists anywhere in the home. One run in flight per home.
- `too-many-runs`: the probe task already has 20 scored runs.
- The copy directory must be named `<patient>-<YYYYMMDD-HHMMSS>-<4 hex>` (the Live session's rule), directly in `<home>/copies` (a verified private directory), absent or empty, and outside both the target and the Wall Doctor checkout.
- `rule-changed`: the rule file is not a hashed entry of the target's harness manifest with the freeze's sha256.
- `harness-not-reproducible`: a harness entry has no hash (a link out of the repo root, which is never followed; a FIFO; an unreadable file), or a harness file is not the same in the copy.
- `copy-too-large`: more than 10,000 files, or a prepared record over 2 MiB. `copy-not-recordable`: a copied path a record cannot carry.

Then:

- The copy is made with `copyRepo` (core/treat.ts) unchanged: no `.git`, no `node_modules` and no links at any depth.
- **Harness links are materialised.** `copyRepo` drops links, which would change the harness hash. Each harness entry the target's manifest hashed with `symlink: true` (Repo.digest admitted it through the #122 resolver: its real path is inside the real root) is resolved again with the same real-root rule and written into the copy as a regular file holding its target's bytes; the bytes must hash to the manifest's sha256. The harness hash covers paths and sha256s only, not the `symlink` flag, so the copy's hash equals the target's.
- The copy's `harness-manifest@1` is captured (decision 2b: any harness may run; the hash is recorded, and runs are grouped by it). The freeze's checker runs over the copy (the pre-state), and every copied file is hashed.
- Nothing is installed, built or executed in the copy, and no git runs. On any failure after the copy began, the copy directory is removed again.
- The output ends with one `WALL_DOCTOR_PROBE_PREPARED {json}` line (`schema: "wall-doctor/probe-result@1"`, `nonce: ""`, runId, projectKey, experimentId, probeId, copyDir, taskSha256, harnessHash, `harnessMatches` (the copy's hash is the freeze's), file).

**The task.** Between prepare and score, the owner does the task by hand in any Kiro session whose workspace is the copy (Kiro IDE or CLI opened on the copy directory). The harness reaches the agent through the workspace, the way real work gets it (`delivery: "workspace"`). S3a ships no automation for this step.

**score.** Only `--session manual` is accepted in S3a (the panel path's `ended` / `stopped` / `throttled` is S3b). A run prepared more than 7 days ago can only be abandoned (`too-old`); a scored or abandoned run cannot be scored again.

- The copy is listed without following any link: `.git` and `node_modules` are skipped at any depth (the copy's exclusions), every link is counted and never followed or read, and every regular file is hashed. Files added, changed and deleted are counted against the prepared list; links added are counted anywhere.
- The harness manifest and the checker run over the copy through a view of `Repo` that refuses any path with a link in it, so a link the task added is never read, not even inside the copy. Such a link also makes its harness entry or scope file unmeasured.
- `wall-doctor/probe@1` is written (measurements only; the outcome is derived when listed), and the output ends with one `WALL_DOCTOR_PROBE {json}` line that carries the derived outcome for the terminal. The copy is kept; the owner deletes it by hand.

**abandon** writes the `<runId>.abandoned.json` marker for a prepared, unscored run at any age. It frees the home for the next run. The copy is kept.

### Records

**`wall-doctor/probe-task@1`** (strict keys, at most 16 KiB):

```jsonc
{
  "schema": "wall-doctor/probe-task@1",
  "probeId": "p1", "experimentId": "exp-002-output-via-report", "projectKey": "users-u-src-mdindex-1a2b3c4d",
  "definedAt": "2026-11-25T09:00:00.000Z",
  "reason": "Does the agent route a new command's output through the reporter?",
  "task": { "text": "Add a `count` command that prints how many files the index holds.", "sha256": "<hex of the UTF-8 text>" },
  "binding": {
    "ruleSha256": "<the freeze's rule.sha256>",
    "checker": { "id": "pattern-count", "version": 1, "paramsSha256": "<sha256 of the freeze's params as canonical JSON>" }
  },
  "expect": { "minNewOpportunities": 1 },
  "limits": { "maxChangedFiles": 10, "timeoutMinutes": 30 }
}
```

Canonical JSON: object keys sorted at every level, no whitespace (`canonicalJson` in `core/probe.ts`).

**`wall-doctor/probe-run@1`** (prepared; strict keys, at most 2 MiB): `runId`, `probeId`, `experimentId`, `projectKey`, `preparedAt`, `copyDir`, `task {sha256}`, `harness` (the copy's full `harness-manifest@1`), `checker {id, version}`, `pre {perFile [{path, sha256, opportunities, violations}], complete, omitted}`, `files {count, entries [{path, sha256}]}` (at most 10,000 entries, sorted by path).

**`wall-doctor/probe@1`** (scored; strict keys, at most 64 KiB):

```jsonc
{
  "schema": "wall-doctor/probe@1", "evidence": "probe",
  "runId": "20261125T091500123Z", "probeId": "p1",
  "experimentId": "exp-002-output-via-report", "projectKey": "users-u-src-mdindex-1a2b3c4d",
  "preparedAt": "2026-11-25T09:15:00.123Z", "scoredAt": "2026-11-25T10:00:00.000Z",
  "copyDir": "/Users/u/.wall-doctor/copies/mdindex-20261125-091500-ab12",
  "task": { "sha256": "<hex>" },
  "rule": { "file": "aidlc/spaces/default/memory/project.md", "sha256": "<the freeze's>" },
  "ruleAtScore": { "sha256": "<the rule file's sha256 in the copy at score, or null>" },
  "harness": { "hash": "<copy at prepare>" }, "harnessAtScore": { "hash": "<copy at score>" },
  "checker": { "id": "pattern-count", "version": 1 },
  "runner": "terminal", "delivery": "workspace",
  "session": { "state": "manual", "resumes": 0, "source": "declared-by-owner" },
  "model": { "id": "auto", "version": null, "source": "unknown" },
  "changes": { "added": 1, "changed": 0, "deleted": 0, "linksAdded": 0, "outsideScope": 0 },
  "files": [
    { "path": "src/count.ts", "sha256": "<hex>", "pre": null, "post": { "opportunities": 2, "violations": 0 } }
  ],
  "complete": true, "omitted": 0
}
```

- `files` lists the scope files whose bytes differ between pre and post (added: `pre` null; deleted: `post` and `sha256` null), at most 200, sorted by path. Entries the record cannot carry are counted in `omitted`, which makes the run incomplete.
- `omitted` also counts the pre-state's unmeasured scope files, the post-state's unmeasured and omitted scope files, copied files a record cannot carry, files past the 10,000 cap and other entries (FIFOs, unreadable files). `complete` is `omitted === 0`.
- `runner` / `session` pairs are fixed: `terminal` with `{ state: "manual", resumes: 0, source: "declared-by-owner" }`, or (S3b) `panel` with `source: "reported-by-panel"` and `state` `ended`, `stopped` or `throttled`. `outsideScope` is 0 on the terminal path: it cannot see writes outside the copy.
- `--model` declares the model the owner's session used (`source: "declared"`, not verified); without it, `auto` / unknown.

**`wall-doctor/probe-abandoned@1`**: `schema`, `runId`, `probeId`, `experimentId`, `projectKey`, `abandonedAt`.

### Scoring (derived when listed, `scoreProbeRun`)

- **Net per file.** newOpportunities = Σ max(0, post.opportunities − pre.opportunities); newViolations likewise; removedViolations = Σ max(0, pre.violations − post.violations), a missing side counting as 0. Unlike S1's observation counts (whole changed files), these are net-new counts, because the pre-state is measured in the copy right before the task.
- **The cancellation caveat.** Counts are net per file, so an edit that removes one violation and adds another in the same file nets to zero new violations and zero removed. A test pins this case. The page names the counts "net per file".
- **Outcome**, the first that holds:
  1. **invalid**, with every reason that holds, in this order: `harness-touched` (the copy's harness hash at score differs from prepare's), `rule-changed` (the rule file's sha256 at score is not the freeze's, or the freeze's no longer matches the binding), `checker-changed` (the scoring checker is not the binding's id and version), `links-added`, `too-many-changes` (added + changed + deleted > `maxChangedFiles`), `incomplete-scoring`;
  2. **incomplete**: the session state is neither `ended` nor `manual`;
  3. **no-opportunity**: newOpportunities < `minNewOpportunities` (the task did not exercise the rule);
  4. **not-followed**: newViolations > 0;
  5. **followed**.

### Listing

`list-checkins` gains `probes`, derived in core at list time from the probe-task area and the experiments area (`listProbes`, given `listExperiments`' output): one entry per valid probe definition of a listed experiment, by projectKey, experimentId and probeId.

```jsonc
{
  "projectKey": "…", "experimentId": "…", "probeId": "p1", "definedAt": "…", "reason": "…",
  "task": { "text": "…", "sha256": "…" }, "expect": { "minNewOpportunities": 1 }, "limits": { "maxChangedFiles": 10, "timeoutMinutes": 30 },
  "stale": false,
  "reusedFrom": [],                     // earlier experiments of the project with a probe task of the same task.sha256
  "pending": null,                      // or { "runId", "preparedAt", "copyDir" }
  "groups": [
    { "harnessHash": "…", "matches": "freeze",           // or "segment-<n>", or "unseen"
      "counts": { "followed": 2, "notFollowed": 1, "noOpportunity": 0, "incomplete": 0, "invalid": 0 },
      "runs": [ { "runId": "…", "scoredAt": "…", "newOpportunities": 4, "newViolations": 0, "removedViolations": 0,
                  "outcome": "followed", "reasons": [], "copyDir": "…", "model": { … }, "delivery": "workspace", "sessionState": "manual" } ] }
  ],
  "ignored": 0
}
```

- **Grouped by harness hash, never pooled.** Each scored run belongs to the group of its copy's harness hash at prepare. `matches` attributes that hash: `freeze` (the freeze's hash), `segment-<n>` (the hash segment n opened with, or a change declared unrelated and merged into segment n), or `unseen` (no check-in saw it). Groups are ordered freeze, segments, unseen; runs newest first.
- **Reused task.** When a probe task has the same `task.sha256` as a probe task of an earlier experiment (earlier `frozenAt`) on the same project, `reusedFrom` names that experiment, and the page says "Task reused from exp-…": the new rule's wording may have been tuned against that task.
- **Caps:** 200 projects, 20 experiments per project, 5 probe tasks per experiment (by file name; the rest are ignored), 20 scored runs per probe task (prepare refuses the 21st; past 20 on disk, the oldest are ignored), the newest 10 runs listed per group (the counts cover all), 1 pending run per home, 600 run files read per experiment.
- **ignored** counts the files left out: a symlink, oversized or not strictly valid record, a name that is not a record name, a file over a cap. A file whose JSON names one of the probe tasks counts on that probe task; any other (unreadable, unparsable, an invalid definition) counts on every probe task of the experiment, so the page words it per experiment.
- The page validates `probes` strictly as a whole (`ui/src/probes.ts`): exact key sets, limits in range, outcomes whose reasons and session state fit them, runs newest first, never more runs of an outcome listed than counted, one group per hash. One invalid entry rejects the line, as for `experiments`. Since `checkin-list@2` (Issue #160) every listing part carries the key, and a probe task must belong to its part's project. The cache key is `kiro-crew-aidlc-wall-doctor.probes.v1`, replaced wholesale on each adopted complete listing (an incomplete one leaves it as it was) and cleared per project by Delete.

### On the dashboard (S3a)

Inside the Harness observation (live) block, per experiment, after the confound list and never inside a segment row, a sub-block **Probe tasks (not real work)**:

```
Probe tasks (not real work)
Probe task p1 (defined 2026-11-25), not real work: "Add a `count` command that prints how many files the index holds."
Why: "Does the agent route a new command's output through the reporter?"
  Harness f58646116739 (the freeze's): 3 runs scored. Followed the rule in 2 (0 new violations; 3 and 4 new opportunities). Did not follow it in 1 (2 new violations of 5 new opportunities). This is a reason to look at the rule's wording, not a verdict. 1 more run is incomplete (the task session stopped) and not counted.
  Counts are net per file in a scratch copy, scored by checker output-via-report v1. Model: auto (concrete model not recorded). Harness delivered through the workspace.
The probe task and the measurement disagree. Neither overrides the other.
A probe task shows only whether the rule was read and applied in a small task with the harness in front of the agent. It is not real work and does not change the verdict above.
```

- Other lines, when they apply: "Gave the rule no opportunity in 1 run (0 of 1 new opportunity needed): the task did not exercise the rule."; "1 more run is invalid (…reasons in words…) and not counted."; "Harness 1a2b3c4d5e6f (not seen by any check-in): …" on its own line; "Stale: …"; "Task reused from exp-…"; "A run prepared on … is waiting to be scored (copy: …)."; "No run of this probe task has been scored yet."; the ignored count.
- **Disagreement note:** when the latest segment's measured verdict is working while that harness's group (the segment's opening hash or a change merged into it) has a not-followed run, or not working while it has followed runs. No note when the verdict is undetermined.
- **Wording rules** (§5 applied to probe tasks, pinned by `ui/src/probes.test.ts`): counts are always printed with their numbers ("2 of 3" is a count); never a percentage or a rate; never "passed" or "failed"; never "working" or "not working" for a probe-task outcome; never the bare word "probe" (always "probe task"); no chart. Probe tasks are never shown next to the static axis scores. The page never names `define-probe` or the `probe` command.

### exp-001 and probe tasks

exp-001 (section 6 of the dashboard, the recorded experiment) is left as it is: its record and its verdict are untouched. The post-change sample is one task chosen to exercise the rule; S3 reports such a run as a probe task, not real work.

### What S3a cannot claim

Everything S1 and S2 cannot claim, plus: a probe task shows only whether the rule was read and applied in a small task with the harness in front of the agent, not that real work follows it; net counts per file can hide a violation that cancels a removed one; the owner's session state and model on the terminal path are declarations, not measurements; the agent's reads are not confined (it could read `~/.wall-doctor` or the live checkout and learn the rule under test), which is a leakage limit, not a safety one; and the timeout is recorded, not enforced, on the terminal path.

## Slice S3b: probe-task runs from the dashboard panel

S3b follows the S3b design proposal on Issue #51 (comment 7255928428), the S3b-0 device spike (7384941216, Crew 0.14.1) and the owner's decisions (7394433106, all four (a)): the full panel (no hybrid), Bot exclusion by configuration + documentation + approvals, delivery `listed-in-prompt` with delivery groups and a `probes.v2` cache, implement now; plus the model pinning approved with them. The terminal path of S3a stays as it is.

### Agents

`app.json` lists three agents. The diagnostician is unchanged.

- **`probe-runner`** (`agents/probe-runner.json`): `tools: ["shell"]`, `allowedTools: []` (every command waits for approval), model `claude-opus-5.5`. Its prompt lists exactly three forms: `npm run probe -- prepare <targetRepoPath> --id <experimentId> --probe <probeId> --copy-to <copyDir> --nonce <hex>`, `npm run probe -- score --run <runId> --session ended|stopped|throttled --resumes <n> --outside-scope <n> --nonce <hex>` and `npm run probe -- abandon --run <runId> --nonce <hex>`.
- **`probe-worker`** (`agents/probe-worker.json`): `tools: ["read", "grep", "glob", "write"]`, `allowedTools: ["read", "grep", "glob"]` (every write waits for approval), no shell, model `claude-opus-5.5`. Its prompt and description are neutral: they never mention Wall Doctor, probe tasks, rules or checkers. It is the one agent without `resources: ["file://.kiro/steering/**/*.md"]` (`resources: []`): Wall Doctor's own steering describes what is being measured, and the worker must not read that.
- Both pin `claude-opus-5.5`, so a panel run's `probe@1` can name a concrete model: score records the probe-worker definition's `model` as `{ id, version: null, source: "declared" }` (declared in the agent definition, not verified; the session list and header only ever say `auto`). A missing, unreadable or `auto` model records `unknown`.

### One run

| Step | Slot | Agent | What the page sends | Approval cards |
|---|---|---|---|---|
| Prepare | `wall-doctor-probe-prep-<ms>` | probe-runner | one pinned `probe prepare … --nonce` | one card; approvable only for the exact command |
| Task | `wall-doctor-probe-task-<ms>` | probe-worker | the copy, every harness file of the copy (path order, none singled out), the task text (sent only when its sha256 is the prepared run's), "write only inside the copy, reply `Task done.`" | one card per write or edit; approvable only for the write tool (`write` / `fs_write`) or the edit tool (`str_replace`, Issue #174) with a normalised absolute path inside the copy that is not a harness-set path. The path is read from the raw `tool_input` (`path` / `file_path`), never from display text; an edit card shows the replaced and replacement text |
| Score | `wall-doctor-probe-score-<ms>` | probe-runner | one pinned `probe score --run … --session … --resumes n --outside-scope n --nonce` | one card, exact |
| Abandon | `wall-doctor-probe-abandon-<ms>` | probe-runner | one pinned `probe abandon --run … --nonce` | one card, exact |

- **Start.** Only from **Run probe task…** on a probe-task row, after a confirmation that names the task, the live checkout (read only), the generated copy path and the cost. The row offers it only when the probe task is not stale, its experiment is not superseded, nothing is pending, the page holds no saved run, the Gateway is connected, the checkout is known and the watch registry (loaded on the page) lists the project as a manual entry; otherwise it says why and what to do (for example **Load watch state**). The target path is the registry entry's; the copy is `<home>/.wall-doctor/copies/<patient>-<stamp>`. Core re-checks everything at prepare.
- **Every session is a click**: Start, **Start the task session**, **Continue the task** (at most 3, only after the worker replied without `Task done.`, never after the time limit), **Score the run** / **Score as it stands** / **Score again**, **Abandon run**. Mount, reattach, refresh, events and the 2-second poll only read session histories (`ui/src/probe-run.test.ts` pins it).
- **Results** are read only from tool-output rows and lines with the run's nonce, and adopted only when the pinned command was approved and the line's run id, copy and probe task are the run's (the score line's `outsideScope` must be the one sent). Any permission row in a runner session other than its pinned command voids the session (`foreign`).
- **Session state.** `ended` when the worker's last reply is `Task done.` and no card is open; otherwise `stopped`, or `throttled` when the history shows a throttle (an error or system row naming throttling or a rate limit; not observed on a device yet). The time limit (`limits.timeoutMinutes`) counts from the first send; after it, writes and edits can only be rejected. **Score as it stands** first rejects every open write or edit request, so nothing lands in the copy after the score.
- **outsideScope** counts the write and edit requests the owner rejected because their absolute path was outside the copy. It is recorded and shown, and never scored.
- **Saved run.** `kiro-crew-aidlc-wall-doctor.probe-run.v1` keeps the request, the nonce, each step's slot, the resumes, the rejected-outside keys and how the run ended. A remount reattaches to it (no session is started); a tampered record is ignored. **Close** forgets a finished or failed run on the page and touches nothing on the host.
- **Failures.** A refused prepare prints `WALL_DOCTOR_PROBE_FAILED` with its refusal code; core leaves no record and removes a half-made copy, so the panel offers Close. A prepare whose result was not read but whose run later shows in the listing with this run's copy can be abandoned from the panel. A failed score leaves the run pending and offers Score again or Abandon.

### Records and CLI

- **`probe-run@1` gains an optional `runner: "panel"`**, written when prepare runs with `--nonce`. The parser accepts the 12 keys, or the 12 plus `runner: "panel"`; S3a records stay valid. Score binds to it: a terminal run takes `--session manual` only (with `--model`), a panel run `ended | stopped | throttled` only (with `--resumes 0-3` and `--outside-scope 0-1000`, no `--model`); a mismatch is refused as `runner-mismatch`.
- **`delivery` is fixed per runner in core** (`DELIVERY`): `workspace` for a terminal run, `listed-in-prompt` for a panel run. A panel run's prepared line carries `harnessPaths`, the copy's harness files in path order.
- **Result lines.** `nonce` carries `--nonce` (`""` from a terminal). New: `WALL_DOCTOR_PROBE_ABANDONED {schema, nonce, runId, projectKey, experimentId, probeId, copyDir, file}` after an abandon, and, with `--nonce`, `WALL_DOCTOR_PROBE_FAILED {schema, nonce, step, code, error}` on a refusal or failure.
- No new record schema; `probe-task@1`, `probe@1` and `probe-abandoned@1` are unchanged. Records go where S3a writes them.

### Listing and the page

- **Delivery groups.** `ProbeGroup` is keyed by `(harnessHash, delivery)` and carries `delivery`: a harness listed in the prompt is another delivery path than one loaded by the workspace, so the two are never pooled. Within a hash, the workspace group comes first. The page's parser requires every run of a group to have the group's delivery, and the cache key moves to `kiro-crew-aidlc-wall-doctor.probes.v2` (a v1 cache is never read).
- Each group's second line names who ran the listed runs ("Listed runs: 2 on the panel, 1 by hand", from `sessionState`), and a panel run's model reads "claude-opus-5.5 (pinned in the task agent's definition, not verified)".
- A pending run reads "started from this panel" when it is the saved run, else "started elsewhere (terminal)".
- The run panel sits at the top of the page while a run is saved: its step (1 to 3), what it waits for, the approval cards (a write card names its path; a card that cannot be approved says why, and whether rejecting it counts as outside the copy) and the next actions, each with what it does. A scored result reads "Not yet in the listing" until an adopted listing holds its run id; the page does not refresh the listing by itself.

### Safety invariants (design §4), each a test

1. **The Bot never runs probe tasks.** The diagnostician names no probe command and never mentions probe tasks; `docs/bot-setup.md` step 3 names `diagnostician` as the only ability and says never to add `probe-runner` or `probe-worker` (doc test); the probe-runner's prompt lists only the three forms with nothing auto-approved; the probe-worker has no shell; only `ui/src/probe-run.ts` emits a probe command, only into `wall-doctor-probe-*` slots created with probe-runner; freeze-rule, declare-change and define-probe stay unemittable everywhere (`ui/src/agent-allowance.test.ts`). This guard has the strength of the freeze-rule one: configuration, documentation and approvals.
2. **Zero verdict weight.** `listExperiments` and the listing's experiments are identical with and without probe records, including panel runs with `outsideScope > 0` and incomplete sessions (`core/probe.test.ts`).
3. **Targets read-only.** Every byte and link of the target is hashed before and after a panel prepare and score (core); a worker write to the target, a relative path, a path with `..`, a path outside the copy or any shell request is never approvable (page).
4. **No write outside the record area.** The whole home is listed before and after a panel run: new entries only under `probes/<projectKey>/<experimentId>/` and the run's copy; experiments, observations, check-ins and `watch.json` byte-identical (core). Worker writes to harness-set paths can only be rejected (page).
5. **Cost guardrails.** One run at a time per home (core's `run-in-flight`, also across runners; the page refuses Start while it holds a run); explicit start only (mount, reattach and refresh start nothing); no scheduling (no timer starts a session; the schedule prompt in `docs/bot-setup.md` names only `record-checkin`); one task session per run; Continue capped at 3 and click-only.

### What S3b cannot claim

Everything S3a cannot claim, plus: delivery `listed-in-prompt` is not how real work gets its harness, which is why its runs are grouped apart; the pinned model is what the agent definition asks for, not a verified model; the copy path in the task prompt (`~/.wall-doctor/copies/…`) and the agent's name (`probe-worker`) can still tell the agent it is being observed; the throttle detection and the write-request shape are built to the design and not yet seen on a device; and the worker's reads are not confined.
