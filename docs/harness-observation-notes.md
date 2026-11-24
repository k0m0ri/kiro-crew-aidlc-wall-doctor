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

The page validates `experiments` strictly as a whole (`ui/src/experiments.ts`): exact key sets, violations never above opportunities, dates in order, and reasons that fit the value. One invalid entry rejects the line. An envelope without the key (an older CLI) parses with no experiments, and older pages ignore the new key. The entries were cached under `kiro-crew-aidlc-wall-doctor.experiments.v1` in S1 (`.v2` since S2, for the segmented shape), replaced wholesale on each adopted listing and cleared per project by Delete.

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
