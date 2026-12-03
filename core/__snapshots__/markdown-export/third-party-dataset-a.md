# AI-DLC adoption diagnosis: Third-party dataset A

> **Provisional · static evaluation.** Provisional: static evaluation only. Nothing in the target was built, tested or run.

- Adoption verdict: **! Conditional** (engine label: 条件付き可能) · Provisional · static evaluation
- Baseline: AI-DLC 2.11.4 / Target harness: kiro
- Barriers: 2 barriers (0 auto, 2 human)
- No AI-DLC install found in the target.

Adoptable once the listed barriers are removed and confirmed.

## Provenance

- Snapshot: measured 2026-12-03 · engine commit `d5605ac` · target: recorded commit (kept in the maintainer's local audit records)
- Dataset: `third-party-dataset-a` · 1 spec · Last commit: 2026-04-05 · Diagnosed read-only on 2026-12-03

## Why this verdict

### Decided by (2 items)

1. `C3` · needs human judgment · .kiro/steering/kiro-cli-reference.md: 存在しないパス参照 4 件（memory へ移す前に正しい参照先を決める）
2. `C3` · needs human judgment · .kiro/steering/tech.md: 存在しないパス参照 5 件（memory へ移す前に正しい参照先を決める）

### Engine reasons (as recorded)

- 導入を止める障壁 2 件（自動 0 / 人判断 2）、対象固有の未確認 0 件。いずれも下記の作業・確認項目として列挙できる
- ツール側の未確認 1 件は全リポジトリ共通の注記であり、判定には使わない
- 暫定（未実測）: 静的プローブのみの判定。対象のコード・build・test は実行しておらず、AI-DLC 自体も走らせていない

Decision rule: 判定は、導入を止める障壁と対象固有の未確認が 0 件かどうか、および人判断の C2 障壁が同一 steering に 2 件以上あるか（作り直し条件）で決める。件数の大小の閾値は使わない。件数は表示用

## Barriers (2)

### 1. `C3` .kiro/steering/kiro-cli-reference.md: 存在しないパス参照 4 件（memory へ移す前に正しい参照先を決める）

- Remediation: needs human judgment (human)
- Asset: `.kiro/steering/kiro-cli-reference.md`
- Evidence (4):
  - `.kiro/steering/kiro-cli-reference.md:204` `.kiro/agents` — 対象リポジトリに存在しない
  - `.kiro/steering/kiro-cli-reference.md:226` `src/temp.py` — 対象リポジトリに存在しない
  - `.kiro/steering/kiro-cli-reference.md:236` `docs` — 対象リポジトリに存在しない
  - `.kiro/steering/kiro-cli-reference.md:459` `docs/coding-standards.md` — 対象リポジトリに存在しない

### 2. `C3` .kiro/steering/tech.md: 存在しないパス参照 5 件（memory へ移す前に正しい参照先を決める）

- Remediation: needs human judgment (human)
- Asset: `.kiro/steering/tech.md`
- Evidence (5):
  - `.kiro/steering/tech.md:28` `services/cdp.js` — 対象リポジトリに存在しない
  - `.kiro/steering/tech.md:29` `services/snapshot.js` — 対象リポジトリに存在しない
  - `.kiro/steering/tech.md:30` `services/click.js` — 対象リポジトリに存在しない
  - `.kiro/steering/tech.md:31` `services/message.js` — 対象リポジトリに存在しない
  - `.kiro/steering/tech.md:32` `routes/api.js` — 対象リポジトリに存在しない

### Unconfirmed: specific to this target (0)

None. Counted in the verdict only when present.

### Note: tool-side unknowns (1)

Unknown for every repository, so not used in the verdict.

- 既存 hooks と AI-DLC ガードの競合挙動は公式明文なし (`.kiro/hooks/strict-code-review.kiro.hook [Strict Code Review]`)

## Asset classification

| Class | Assets |
| --- | ---: |
| Lands as is | 1 |
| Lands after conversion | 0 |
| Move to memory layer | 11 |
| Park in KB (reference only) | 79 |
| Manual work | 0 |
| Discard | 0 |

### Assets that lose their effect on adoption (12)

- `.kiro/steering/agent.md` (冒頭) (steering): memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）
- `.kiro/steering/agent.md` Background Process Management (steering): memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）
- `.kiro/steering/agent.md` Command Monitoring Protocol (steering): memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）
- `.kiro/steering/kiro-cli-reference.md` 3. Prompts System (steering): memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）
- `.kiro/steering/kiro-cli-reference.md` 6. Context Management (steering): memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）
- `.kiro/steering/kiro-cli-reference.md` Security (steering): memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）
- `.kiro/steering/product.md` Success Criteria (steering): memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）
- `.kiro/steering/product.md` ✅ Fully Implemented (steering): memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）
- `.kiro/steering/structure.md` Build Artifacts (steering): memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）
- `.kiro/steering/tech.md` Operational Security (steering): memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）
- … 2 more assets not listed here (see the dashboard).

## Next actions

### A person must decide: needs human judgment (2)

- [ ] `C3` .kiro/steering/kiro-cli-reference.md: 存在しないパス参照 4 件（memory へ移す前に正しい参照先を決める） (`.kiro/steering/kiro-cli-reference.md`)
- [ ] `C3` .kiro/steering/tech.md: 存在しないパス参照 5 件（memory へ移す前に正しい参照先を決める） (`.kiro/steering/tech.md`)

## Treatment and result

No measurement: this dataset has no treatment record.

---

Exported from AI-DLC Wall Doctor. Contains only what the dashboard shows for this dataset; nothing was re-measured for the export.
