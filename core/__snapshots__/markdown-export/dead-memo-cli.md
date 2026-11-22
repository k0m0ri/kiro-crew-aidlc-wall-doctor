# AI-DLC adoption diagnosis: dead-memo-cli

> **Provisional · static evaluation.** Provisional: static evaluation only. Nothing in the target was built, tested or run.

- Adoption verdict: **! Conditional** (engine label: 条件付き可能) · Provisional · static evaluation
- Baseline: AI-DLC 2.11.4 / Target harness: kiro
- Barriers: 4 barriers (3 auto, 1 human) · 1 target-specific unconfirmed
- No AI-DLC install found in the target.

Adoptable once the listed barriers are removed and confirmed.

## Provenance

- Snapshot: measured 2026-11-22 · engine commit `14dbb02` · target commit `b59c49a`
- Dataset: `dead-memo-cli` · Demo fixture · Diagnosis: untreated · 1 spec · Last commit: 2026-11-10 · Diagnosed read-only on 2026-11-22

## Why this verdict

### Decided by (5 items)

1. `C2` · auto-fixable · (a) steering の Node 16 が実態（engines.node = \>=20）と矛盾
2. `C2` · auto-fixable · (b) steering は CommonJS と記述しているが実態は ESM
3. `C2` · auto-fixable · (c) steering は Jest を挙げているが、依存は Vitest
4. `C3` · needs human judgment · .kiro/steering/tech.md: 存在しないパス参照 3 件（memory へ移す前に正しい参照先を決める）
5. target-specific unconfirmed · MCP server「memo-index」の command が対象リポジトリに見つからない（このリポジトリ内では検証できない）

### Engine reasons (as recorded)

- 導入を止める障壁 4 件（自動 3 / 人判断 1）、対象固有の未確認 1 件。いずれも下記の作業・確認項目として列挙できる
- ツール側の未確認 2 件は全リポジトリ共通の注記であり、判定には使わない
- 暫定（未実測）: 静的プローブのみの判定。対象のコード・build・test は実行しておらず、AI-DLC 自体も走らせていない

Decision rule: 判定は、導入を止める障壁と対象固有の未確認が 0 件かどうか、および人判断の C2 障壁が同一 steering に 2 件以上あるか（作り直し条件）で決める。件数の大小の閾値は使わない。件数は表示用

## Barriers (4)

### 1. `C2` (a) steering の Node 16 が実態（engines.node = \>=20）と矛盾

- Remediation: auto-fixable (auto)
- Asset: `.kiro/steering/tech.md`
- Evidence (2):
  - `.kiro/steering/tech.md:3` `- ランタイム: Node.js 16`
  - `package.json` `engines.node = >=20`

### 2. `C2` (b) steering は CommonJS と記述しているが実態は ESM

- Remediation: auto-fixable (auto)
- Asset: `.kiro/steering/tech.md`
- Evidence (2):
  - `.kiro/steering/tech.md:4` ``- モジュール形式: CommonJS（`require` / `module.exports` を使用する）``
  - `package.json` `package.json type = module（tsconfig.json あり）`

### 3. `C2` (c) steering は Jest を挙げているが、依存は Vitest

- Remediation: auto-fixable (auto)
- Asset: `.kiro/steering/tech.md`
- Evidence (2):
  - `.kiro/steering/tech.md:6` `- テスト: Jest`
  - `package.json` `dependencies/devDependencies: vitest`

### 4. `C3` .kiro/steering/tech.md: 存在しないパス参照 3 件（memory へ移す前に正しい参照先を決める）

- Remediation: needs human judgment (human)
- Asset: `.kiro/steering/tech.md`
- Evidence (3):
  - `.kiro/steering/tech.md:11` `src/utils` — 対象リポジトリに存在しない
  - `.kiro/steering/tech.md:11` `src/utils/format.ts` — 対象リポジトリに存在しない
  - `.kiro/steering/tech.md:11` `src/utils/fs.ts` — 対象リポジトリに存在しない

### Unconfirmed: specific to this target (1)

- MCP server「memo-index」の command が対象リポジトリに見つからない（このリポジトリ内では検証できない） (`.kiro/settings/mcp.json`)

### Note: tool-side unknowns (2)

Unknown for every repository, so not used in the verdict.

- 既存 hooks と AI-DLC ガードの競合挙動は公式明文なし (`.kiro/hooks/check.json [check-on-save]`)
- 品質ゲート型 hooks を plugin sensors で受けられるかは一次情報で未確認 (`.kiro/hooks/check.json [check-on-save]`)

## Asset classification

| Class | Assets |
| --- | ---: |
| Lands as is | 0 |
| Lands after conversion | 0 |
| Move to memory layer | 1 |
| Park in KB (reference only) | 6 |
| Manual work | 3 |
| Discard | 0 |

### Assets that lose their effect on adoption (3)

- `.kiro/steering/tech.md` コーディング規約 (steering): memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）
- `.kiro/specs/memo-search` (spec, 注意): AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）
- `.kiro/agents/reviewer.json` (agent): AI-DLC は自前のエージェントで動き、既存定義は使われない

## Next actions

### The tool can fix it: auto-fixable (3)

- [ ] `C2` (a) steering の Node 16 が実態（engines.node = \>=20）と矛盾 (`.kiro/steering/tech.md`)
- [ ] `C2` (b) steering は CommonJS と記述しているが実態は ESM (`.kiro/steering/tech.md`)
- [ ] `C2` (c) steering は Jest を挙げているが、依存は Vitest (`.kiro/steering/tech.md`)

### A person must decide: needs human judgment (1)

- [ ] `C3` .kiro/steering/tech.md: 存在しないパス参照 3 件（memory へ移す前に正しい参照先を決める） (`.kiro/steering/tech.md`)

### Confirm: target-specific unconfirmed (1)

- [ ] MCP server「memo-index」の command が対象リポジトリに見つからない（このリポジトリ内では検証できない）

## Treatment and result

### Treatments on record

- `t1` **fix-rename-miss**: src/memo.ts: formatMemoLine → renderMemoLine
- `t2` **rewrite-steering-tech**: .kiro/steering/tech.md rewritten from measured facts

### Recorded: Not verified

Revival requires build AND test exit 0. The test still fails (exit 1), so revival is NOT verified. Remaining death causes are R2/R5 (requirements axis), out of treatment scope.

> The build/test values and the legacy rows were measured under the earlier (legacy axis-score) premise. The adoption verdict row re-runs the same static evaluation on the treated copy: it is provisional too, and the verdict above stays the one for the untreated target.

### Sources

- **Recorded**: Taken from the treatment record committed with this dataset.
- **Reference**: Legacy rows: Before is the current diagnosis, After is the treatment record. Not a measured pair.

#### Treatment record: recorded before → recorded after

| Metric | Source | Before | After | Δ | Where the values come from |
| --- | --- | ---: | ---: | ---: | --- |
| Build exit code | Recorded | 2 | 0 | ▲ −2 improved | snapshot 2026-11-22 · target b59c49a |
| Test exit code | Recorded | 1 | 1 | = ±0 unchanged | snapshot 2026-11-22 · target b59c49a |

#### Treatment record: adoption verdict, evaluation re-run on the treated copy (static, provisional)

| Metric | Source | Before | After | Δ | Where the values come from |
| --- | --- | ---: | ---: | ---: | --- |
| Adoption verdict (provisional) | Recorded | Conditional (条件付き可能) | Conditional (条件付き可能) | = unchanged | treat run 2026-11-22T09:24:56.745Z · applied t1, t2 · engine 0b5d0c3 · target b59c49a · static evaluation, provisional · baseline AI-DLC 2.11.4, harness kiro |

Adoption verdict (provisional): unchanged by the treatment: Conditional (条件付き可能). Reasons the evaluation gives:

- After (treated copy): 導入を止める障壁 0 件（自動 0 / 人判断 0）、対象固有の未確認 1 件。いずれも下記の作業・確認項目として列挙できる
- After (treated copy): ツール側の未確認 2 件は全リポジトリ共通の注記であり、判定には使わない
- After (treated copy): 暫定（未実測）: 静的プローブのみの判定。対象のコード・build・test は実行しておらず、AI-DLC 自体も走らせていない
- Before (pristine copy): 導入を止める障壁 4 件（自動 3 / 人判断 1）、対象固有の未確認 1 件。いずれも下記の作業・確認項目として列挙できる
- Before (pristine copy): ツール側の未確認 2 件は全リポジトリ共通の注記であり、判定には使わない
- Before (pristine copy): 暫定（未実測）: 静的プローブのみの判定。対象のコード・build・test は実行しておらず、AI-DLC 自体も走らせていない

#### Treatment record: adoption barriers, diagnosis re-run on the treated copy (static, provisional)

| Metric | Source | Before | After | Δ | Where the values come from |
| --- | --- | ---: | ---: | ---: | --- |
| Adoption barriers (provisional) | Recorded | 4 | 0 | ▲ −4 improved | treat run 2026-11-22T09:24:56.745Z · applied t1, t2 · engine 0b5d0c3 · target b59c49a · static probes, provisional · baseline AI-DLC 2.11.4, harness kiro |
| C2 barriers | Recorded | 3 | 0 | ▲ −3 improved | treat run 2026-11-22T09:24:56.745Z · applied t1, t2 · engine 0b5d0c3 · target b59c49a · static probes, provisional · baseline AI-DLC 2.11.4, harness kiro |
| C3 barriers | Recorded | 1 | 0 | ▲ −1 improved | treat run 2026-11-22T09:24:56.745Z · applied t1, t2 · engine 0b5d0c3 · target b59c49a · static probes, provisional · baseline AI-DLC 2.11.4, harness kiro |

#### Legacy comparison (reference): current diagnosis → recorded outcome

| Metric | Source | Before | After | Δ | Where the values come from |
| --- | --- | ---: | ---: | ---: | --- |
| Death causes (legacy) | Reference | 5 | 2 | ▲ −3 improved | current diagnosis → treatment record · snapshot 2026-11-22 · target b59c49a |
| Legacy verdict | Reference | too early | partial adoption | ▲ improved | current diagnosis → treatment record · snapshot 2026-11-22 · target b59c49a |
| Conventions score (legacy) | Reference | 0 | 70 | ▲ +70 improved | current diagnosis → treatment record · snapshot 2026-11-22 · target b59c49a |

Inside the treatment record, the build and test exit codes and, when shown, the adoption verdict and barrier counts are pairs from the same run (pristine copy → treated copy). The adoption verdict comes from the same evaluation as npm run evaluate, re-run on each copy; it is shown even when it did not change, with the reasons the evaluation gives. Barrier counts come from re-running the static diagnosis on the treated copy: they are provisional, and AI-DLC itself was not run. A kind is listed when it is non-zero on either side, and a lower count is better. A barrier that needs a human decision (such as C3) can also drop, because the tech.md rewrite removed the lines it pointed at. That is a static result, not a decision someone made: the treatment report lists the superseded and deleted lines to review. The legacy rows compare the current untreated diagnosis with the recorded outcome. Axes not listed were not re-measured. Exit codes: 0 is success, so a lower code is better.

---

Exported from AI-DLC Wall Doctor. Contains only what the dashboard shows for this dataset; nothing was re-measured for the export.
