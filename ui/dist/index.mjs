import { useCallback as e, useEffect as t, useState as n, useSyncExternalStore as r } from "react";
import { useAppApi as i, useAppEvents as a } from "@kirocrew/app-sdk";
import { Btn as o, PageHeader as s, StatCard as c } from "@kirocrew/app-sdk/ui";
import { Fragment as l, jsx as u, jsxs as d } from "react/jsx-runtime";
// ui/src/data/dashboard-data.ts
var f = [
	{
		id: "dead-memo-cli",
		measurement: {
			generatedAt: "2026-11-22",
			engineCommit: "0b5d0c3",
			targetCommit: "b59c49a"
		},
		tabLabel: "dead-memo-cli (demo)",
		targetName: "dead-memo-cli",
		meta: [
			"Demo fixture",
			"Diagnosis: untreated",
			"1 spec",
			"Last commit: 2026-11-10",
			"Diagnosed read-only on 2026-11-22"
		],
		status: "Untreated",
		counts: {
			death: 5,
			sign: 9,
			info: 4,
			noMaterial: 4
		},
		excluded: 2,
		scores: {
			conventions: 0,
			requirements: 0,
			harness: 40,
			testFoundation: 85,
			review: 85
		},
		verdict: "too early",
		migrationDifficulty: "high",
		verdictPremise: "legacy-axis-score",
		adoption: {
			baseline: {
				version: "2.11.4",
				harness: "kiro"
			},
			aidlc: {
				present: !1,
				version: null,
				versions: [],
				mismatch: !1,
				note: null
			},
			decisionRule: "判定は、導入を止める障壁と対象固有の未確認が 0 件かどうか、および人判断の C2 障壁が同一 steering に 2 件以上あるか（作り直し条件）で決める。件数の大小の閾値は使わない。件数は表示用",
			verdictKey: "conditional",
			verdict: "条件付き可能",
			provisional: !0,
			verdictReasons: [
				"導入を止める障壁 4 件（自動 3 / 人判断 1）、対象固有の未確認 1 件。いずれも下記の作業・確認項目として列挙できる",
				"ツール側の未確認 2 件は全リポジトリ共通の注記であり、判定には使わない",
				"暫定（未実測）: 静的プローブのみの判定。対象のコード・build・test は実行しておらず、AI-DLC 自体も走らせていない"
			],
			counts: {
				total: 4,
				auto: 3,
				human: 1,
				unconfirmedTarget: 1,
				unconfirmedTool: 2
			},
			c2Statement: "検査した3項目（Node版・モジュール方式・テストFW）に矛盾あり（3 件）。検査範囲外の記述が新しい/古いかは判定していない",
			barriers: [
				{
					key: "C2:.kiro/steering/tech.md:a:- ランタイム: Node.js 16",
					id: "C2",
					title: "(a) steering の Node 16 が実態（engines.node = >=20）と矛盾",
					asset: ".kiro/steering/tech.md",
					remediation: "auto"
				},
				{
					key: "C2:.kiro/steering/tech.md:b:- モジュール形式: CommonJS（`require` / `module.exports` を使用する）",
					id: "C2",
					title: "(b) steering は CommonJS と記述しているが実態は ESM",
					asset: ".kiro/steering/tech.md",
					remediation: "auto"
				},
				{
					key: "C2:.kiro/steering/tech.md:c:- テスト: Jest",
					id: "C2",
					title: "(c) steering は Jest を挙げているが、依存は Vitest",
					asset: ".kiro/steering/tech.md",
					remediation: "auto"
				},
				{
					key: "C3:.kiro/steering/tech.md",
					id: "C3",
					title: ".kiro/steering/tech.md: 存在しないパス参照 3 件（memory へ移す前に正しい参照先を決める）",
					asset: ".kiro/steering/tech.md",
					remediation: "human"
				}
			],
			unconfirmed: [
				{
					scope: "target",
					message: "MCP server「memo-index」の command が対象リポジトリに見つからない（このリポジトリ内では検証できない）",
					assets: [".kiro/settings/mcp.json"]
				},
				{
					scope: "tool",
					message: "既存 hooks と AI-DLC ガードの競合挙動は公式明文なし",
					assets: [".kiro/hooks/check.json [check-on-save]"]
				},
				{
					scope: "tool",
					message: "品質ゲート型 hooks を plugin sensors で受けられるかは一次情報で未確認",
					assets: [".kiro/hooks/check.json [check-on-save]"]
				}
			],
			lost: [
				{
					path: ".kiro/steering/tech.md",
					section: "コーディング規約",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 3 個のパスが存在しない（確認3件中）"]
				},
				{
					path: ".kiro/specs/memo-search",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					weight: "注意",
					notes: [
						"AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い",
						"R3: 未決マーカー（TBD/未定/要確認）が合計2件",
						"R4: spec「memo-search」: 未完了タスク 1/5（最終タスクも未完了）",
						"R5: spec「memo-search」: 一致方式が食い違う（requirements: 部分一致 / design: 前方一致）",
						"要件と設計の食い違いがある。KB へ退避するなら矛盾の注記が要る"
					]
				},
				{
					path: ".kiro/agents/reviewer.json",
					kind: "agent",
					why: "AI-DLC は自前のエージェントで動き、既存定義は使われない",
					notes: ["AI-DLC は自前のエージェントで動き、この定義は使われない。plugin の agents として作り直すかは人が判断する"]
				}
			],
			auxiliary: [
				{
					id: "R2",
					severity: "death-cause-likely",
					title: ".kiro/specs/memo-search/requirements.md: 例外/異常系・非機能・受け入れ条件 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R4",
					severity: "sign",
					title: "spec「memo-search」: 未完了タスク 1/5（最終タスクも未完了）",
					note: "未完了タスクは失われるもの/注意の側"
				},
				{
					id: "R5",
					severity: "death-cause-likely",
					title: "spec「memo-search」: 一致方式が食い違う（requirements: 部分一致 / design: 前方一致）",
					note: "要件と設計の食い違いは失われるもの/注意の側（KB へ退避するなら注記が要る）"
				},
				{
					id: "C1",
					severity: "sign",
					title: "steering に structure が無い",
					note: "steering が無い/欠けるのは障壁ではない（移す元が無いだけ）"
				},
				{
					id: "H3",
					severity: "sign",
					title: "legacy format / likely non-firing in the current schema（hooks[0].trigger = \"fileEdited\"）",
					note: "Kiro 側の健全性の指摘で、導入の障壁には数えない"
				},
				{
					id: "H5",
					severity: "sign",
					title: "denyルールがどこにも定義されていない",
					note: "deny が無いことは障壁ではない"
				}
			],
			kiroFollow: [{
				id: "H2",
				severity: "sign",
				title: "allowedTools に web_* が含まれる（v3 自動変換で写せない可能性）",
				note: "AI-DLC 導入とは別枠（Kiro CLI v3 への追従）"
			}, {
				id: "H2",
				severity: "sign",
				title: "useLegacyMcpJson が指定されている（v3 自動変換で写せない可能性）",
				note: "AI-DLC 導入とは別枠（Kiro CLI v3 への追従）"
			}],
			construction: { notes: [
				"build / test は未実行（静的な痕跡のみ）。通らなくても導入は止まらず、Construction の品質ゲートに効く",
				"T1 test スクリプトとテストファイルがある",
				"T3 CI設定が見つからない（テストは自動実行されない）（要確認）",
				"T4 build スクリプトがある"
			] },
			inventory: [
				{
					path: ".kiro/steering/product.md",
					section: "Product: memo-cli",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [1, 3],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "主な機能",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [5, 10],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "保存先",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [12, 14],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "対象ユーザー",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [16, 18],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Tech Stack",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "fixable-auto",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["C2"],
					detail: [
						"C2: (a) steering の Node 16 が実態（engines.node = >=20）と矛盾",
						"C2: (b) steering は CommonJS と記述しているが実態は ESM",
						"C2: (c) steering は Jest を挙げているが、依存は Vitest"
					],
					lines: [1, 7],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "コーディング規約",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 3 個のパスが存在しない（確認3件中）"],
					lines: [9, 13],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/memo-search",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [
						"R3",
						"R4",
						"R5"
					],
					detail: [
						"AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い",
						"R3: 未決マーカー（TBD/未定/要確認）が合計2件",
						"R4: spec「memo-search」: 未完了タスク 1/5（最終タスクも未完了）",
						"R5: spec「memo-search」: 一致方式が食い違う（requirements: 部分一致 / design: 前方一致）",
						"要件と設計の食い違いがある。KB へ退避するなら矛盾の注記が要る"
					],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 4,
							total: 5
						},
						stage: "進行中"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/agents/reviewer.json",
					section: null,
					kind: "agent",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "plugin",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "manual",
					findings: [],
					detail: ["AI-DLC は自前のエージェントで動き、この定義は使われない。plugin の agents として作り直すかは人が判断する"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/hooks/check.json",
					section: "check-on-save",
					kind: "hook",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "as-is",
					state: "fixable-human",
					confidence: "tool-unconfirmed",
					confidenceDetail: {
						tool: ["既存 hooks と AI-DLC ガードの競合挙動は公式明文なし", "品質ゲート型 hooks を plugin sensors で受けられるかは一次情報で未確認"],
						target: []
					},
					displayClass: "manual",
					findings: ["H3"],
					detail: ["trigger fileEdited: 品質ゲート型", "H3: legacy format / likely non-firing in the current schema（hooks[0].trigger = \"fileEdited\"）（発火しない可能性がある）"],
					lines: null,
					ruleLines: null,
					conflictCandidate: !1,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/settings/mcp.json",
					section: null,
					kind: "setting",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "as-is",
					state: "unconfirmed",
					confidence: "target-unconfirmed",
					confidenceDetail: {
						tool: [],
						target: ["MCP server「memo-index」の command が対象リポジトリに見つからない（このリポジトリ内では検証できない）"]
					},
					displayClass: "manual",
					findings: ["H4"],
					detail: ["設定は AI-DLC が保持する設計（manifest ハッシュ管理）", "H4: MCP server「memo-index」の command が対象リポジトリに見つからない"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				}
			]
		},
		findings: [
			{
				axis: "conventions",
				id: "C1",
				severity: "sign",
				title: "steering に structure が無い",
				meaning: "Steering（product/tech/structure）はAIに常時渡す規約の土台で、欠けるとAIがプロジェクト固有のルールを知らずに動く。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/steering/product.md",
						note: "product: あり"
					},
					{
						file: ".kiro/steering/tech.md",
						note: "tech: あり"
					},
					{
						file: ".kiro/steering",
						note: "structure: なし（相当するファイル名が無い）"
					}
				],
				detail: "steering Markdown: 2件"
			},
			{
				axis: "conventions",
				id: "C2",
				severity: "death-cause-likely",
				title: "(a) steering の Node 16 が実態（engines.node = >=20）と矛盾",
				meaning: "Steeringの記述が実コード・設定とズレる（陳腐化）と、AIは古い前提で実装し続けて壊す。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/steering/tech.md",
					line: 3,
					value: "- ランタイム: Node.js 16"
				}, {
					file: "package.json",
					value: "engines.node = >=20"
				}]
			},
			{
				axis: "conventions",
				id: "C2",
				severity: "death-cause-likely",
				title: "(b) steering は CommonJS と記述しているが実態は ESM",
				meaning: "Steeringの記述が実コード・設定とズレる（陳腐化）と、AIは古い前提で実装し続けて壊す。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/steering/tech.md",
					line: 4,
					value: "- モジュール形式: CommonJS（`require` / `module.exports` を使用する）"
				}, {
					file: "package.json",
					value: "package.json type = module（tsconfig.json あり）"
				}]
			},
			{
				axis: "conventions",
				id: "C2",
				severity: "death-cause-likely",
				title: "(c) steering は Jest を挙げているが、依存は Vitest",
				meaning: "Steeringの記述が実コード・設定とズレる（陳腐化）と、AIは古い前提で実装し続けて壊す。",
				scoring: "duplicate",
				evidence: [{
					file: ".kiro/steering/tech.md",
					line: 6,
					value: "- テスト: Jest"
				}, {
					file: "package.json",
					value: "dependencies/devDependencies: vitest"
				}]
			},
			{
				axis: "conventions",
				id: "C3",
				severity: "sign",
				title: "steering が参照する 3 個のパスが存在しない（確認3件中）",
				meaning: "Steeringが存在しないパスを参照していると、AIは実在しない構造を前提に実装して迷走する（規約の陳腐化）。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/steering/tech.md",
						line: 11,
						value: "src/utils",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/tech.md",
						line: 11,
						value: "src/utils/format.ts",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/tech.md",
						line: 11,
						value: "src/utils/fs.ts",
						note: "対象リポジトリに存在しない"
					}
				]
			},
			{
				axis: "conventions",
				id: "C4",
				severity: "info",
				title: "すべての steering が非空行 10 以上",
				meaning: "内容が極端に薄いSteeringは実質的に規約を伝えられず、AIの判断基準が不足する。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/steering/product.md",
					value: "非空行 11"
				}, {
					file: ".kiro/steering/tech.md",
					value: "非空行 10"
				}]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「memo-search」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/memo-search/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/memo-search/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/memo-search/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "death-cause-likely",
				title: ".kiro/specs/memo-search/requirements.md: 例外/異常系・非機能・受け入れ条件 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/memo-search/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/memo-search/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/memo-search/requirements.md",
						note: "受け入れ条件: なし（該当する見出しが見つからない）"
					}
				]
			},
			{
				axis: "requirements",
				id: "R3",
				severity: "sign",
				title: "未決マーカー（TBD/未定/要確認）が合計2件",
				meaning: "TBD/未定/要確認が残った仕様はAIが勝手に埋めて矛盾や手戻りを生むため、未決事項が開発停止の火種になる。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/memo-search/requirements.md",
					lines: [15, 19],
					value: "2件 (TBD)"
				}],
				detail: "「未定義」は誤検出を避けるため除外している。"
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "sign",
				title: "spec「memo-search」: 未完了タスク 1/5（最終タスクも未完了）",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/memo-search/tasks.md",
					value: "checked=4 / unchecked=1 / total=5"
				}, {
					file: ".kiro/specs/memo-search/tasks.md",
					line: 7,
					value: "5. 検索の部分一致を実装する",
					note: "最終タスク（未完了）"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "death-cause-likely",
				title: "spec「memo-search」: 一致方式が食い違う（requirements: 部分一致 / design: 前方一致）",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/memo-search/requirements.md",
						line: 11,
						value: "ユーザーとして、`memo search <query>` を実行し、本文に query を **部分一致** で含むメモを一覧表示したい。"
					},
					{
						file: ".kiro/specs/memo-search/design.md",
						line: 9,
						value: "メモ本文が query で **始まる** もののみを返す（**前方一致**、`String.prototype.startsWith` を使用）。"
					},
					{
						file: ".kiro/specs/memo-search/design.md",
						line: 10,
						value: "前方一致にすることで実装を単純に保ち、将来のインデックス化にも対応しやすくする。"
					}
				],
				detail: "「一致」を含む行から抽出した方式語の集合が異なる。該当行を両方引用する。"
			},
			{
				axis: "harness",
				id: "H1",
				severity: "info",
				title: "エージェント定義 1 件はすべてJSONとして有効",
				meaning: "エージェント定義がJSONとして壊れていると、そのエージェントは読み込まれず自動化が止まる。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/agents/reviewer.json",
					note: "parse OK"
				}]
			},
			{
				axis: "harness",
				id: "H2",
				severity: "sign",
				title: "allowedTools に web_* が含まれる（v3 自動変換で写せない可能性）",
				meaning: "Kiro CLI v3 の自動変換で写せないキー/値は、変換後に警告や機能欠落を残し、手動の再設定が必要になる。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/agents/reviewer.json",
					value: "allowedTools: \"web_*\""
				}],
				detail: "Kiro CLI v3 の自動変換が警告を残しうるパターン（それ自体は欠陥ではない）"
			},
			{
				axis: "harness",
				id: "H2",
				severity: "sign",
				title: "useLegacyMcpJson が指定されている（v3 自動変換で写せない可能性）",
				meaning: "Kiro CLI v3 の自動変換で写せないキー/値は、変換後に警告や機能欠落を残し、手動の再設定が必要になる。",
				scoring: "duplicate",
				evidence: [{
					file: ".kiro/agents/reviewer.json",
					value: "useLegacyMcpJson: true"
				}],
				detail: "Kiro CLI v3 の自動変換が警告を残しうるパターン（それ自体は欠陥ではない）"
			},
			{
				axis: "harness",
				id: "H2",
				severity: "info",
				title: "v2形式のトップレベルキー（allowedTools / toolsSettings）あり — 自動変換で警告が出る可能性が高い",
				meaning: "Kiro CLI v3 の自動変換で写せないキー/値は、変換後に警告や機能欠落を残し、手動の再設定が必要になる。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/agents/reviewer.json",
					value: "top-level key \"allowedTools\""
				}],
				detail: "欠陥と断定するものではなく、Kiro CLI v3 の自動変換が警告を残しうるパターン（それ自体は欠陥ではない）。"
			},
			{
				axis: "harness",
				id: "H3",
				severity: "sign",
				title: "legacy format / likely non-firing in the current schema（hooks[0].trigger = \"fileEdited\"）",
				meaning: "現行の単独フックはv1スキーマ+PascalCaseトリガーで、旧形式のフックは発火しない/移行が必要になり、自動化が静かに止まる。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/hooks/check.json",
					value: "hooks[0].trigger = \"fileEdited\""
				}],
				detail: "v1 の候補トリガー: PostFileSave（提案のみ）。"
			},
			{
				axis: "harness",
				id: "H4",
				severity: "sign",
				title: "MCP server「memo-index」の command が対象リポジトリに見つからない",
				meaning: "MCPサーバーのcommandが実在しないと、そのツールは起動せずエージェントが必要な能力を失う。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/settings/mcp.json",
					value: "mcpServers.memo-index.command = \"memo-index-mcp-server\""
				}],
				detail: "PATH上のグローバルコマンドの可能性があるが、リポジトリ内にも無く、よく知られたランタイムでもない。"
			},
			{
				axis: "harness",
				id: "H5",
				severity: "sign",
				title: "denyルールがどこにも定義されていない",
				meaning: "denyルールが無いと、エージェントに危険な操作を禁じる防波堤が無く、暴走時の被害を止められない。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/agents/reviewer.json",
					note: "deny キーなし（または空）"
				}, {
					file: ".kiro/settings/mcp.json",
					note: "deny キーなし（または空）"
				}],
				detail: "空の deny 配列/オブジェクトは未定義として扱う。"
			},
			{
				axis: "tests",
				id: "T1",
				severity: "info",
				title: "test スクリプトとテストファイルがある",
				meaning: "自動テストが無い/回せないと、変更の安全性を担保できず再開後に壊れても気づけない。",
				scoring: "scored",
				evidence: [
					{
						file: "package.json",
						value: "scripts.test = \"vitest --run\""
					},
					{ file: "tests/memo.test.ts" },
					{ file: "tests/search.test.ts" }
				]
			},
			{
				axis: "tests",
				id: "T3",
				severity: "sign",
				title: "CI設定が見つからない（テストは自動実行されない）",
				meaning: "CIが無いと、テストがあっても自動では回らない。",
				scoring: "scored",
				evidence: [{ note: ".github/workflows, .gitlab-ci.yml 等なし" }]
			},
			{
				axis: "tests",
				id: "T4",
				severity: "info",
				title: "build スクリプトがある",
				meaning: "build スクリプトが無いと、ビルド成功を機械的に確認できない。",
				scoring: "scored",
				evidence: [{
					file: "package.json",
					value: "scripts.build = \"tsc\""
				}]
			},
			{
				axis: "review",
				id: "V1",
				severity: "sign",
				title: "レビュー記録がリポジトリ内に見つからない（レビュー不在の証明ではない）",
				meaning: "レビュー/承認の記録が薄いと、AI生成物の人間チェックが形骸化している可能性がある。",
				scoring: "scored",
				evidence: [{ note: "該当する記録なし" }]
			},
			{
				axis: "architecture",
				id: "A1",
				severity: "no-material",
				title: "設計判断の記録を判定できない（ユニット数 1 のため判定対象外）",
				meaning: "設計判断の記録が無いと、複数ユニットの構成理由が失われ、後から入る人やAIが前提を取り違える。",
				scoring: "unscored-axis",
				evidence: [{ note: "ユニット（name を持つ package.json の置かれたディレクトリ）が 1 件。2件以上のときだけ評価する" }]
			},
			{
				axis: "architecture",
				id: "A2",
				severity: "no-material",
				title: "ユニット間のスタック乖離を判定できない（ユニット数 1 のため判定対象外）",
				meaning: "ユニットごとにスタックが食い違うと、規約・テスト・ビルドの前提が割れて横断的な変更が止まりやすい。",
				scoring: "unscored-axis",
				evidence: [{ note: "ユニット（name を持つ package.json の置かれたディレクトリ）が 1 件。2件以上のときだけ評価する" }]
			},
			{
				axis: "architecture",
				id: "A3",
				severity: "no-material",
				title: "共通機能の重複実装を判定できない（ユニット数 1 のため判定対象外）",
				meaning: "共通機能を共有せず各ユニットで重複実装すると、修正漏れと挙動の乖離が積み重なる。",
				scoring: "unscored-axis",
				evidence: [{ note: "ユニット（name を持つ package.json の置かれたディレクトリ）が 1 件。2件以上のときだけ評価する" }]
			},
			{
				axis: "architecture",
				id: "A4",
				severity: "no-material",
				title: "ユニット間の契約を判定できない（ユニット数 1 のため判定対象外）",
				meaning: "契約が明文化されていないユニット間依存は、一方の変更が他方を黙って壊す。",
				scoring: "unscored-axis",
				evidence: [{ note: "ユニット（name を持つ package.json の置かれたディレクトリ）が 1 件。2件以上のときだけ評価する" }]
			}
		],
		notes: ["2 duplicate findings are reported but not counted in the scores (per-check-id deduction caps)."],
		treatment: {
			proposals: [{
				id: "t1",
				name: "fix-rename-miss",
				detail: "src/memo.ts: formatMemoLine → renderMemoLine"
			}, {
				id: "t2",
				name: "rewrite-steering-tech",
				detail: ".kiro/steering/tech.md rewritten from measured facts"
			}],
			barriers: {
				schema: "wall-doctor/treatment-barriers@1",
				baseline: {
					version: "2.11.4",
					harness: "kiro"
				},
				provisional: !0,
				before: {
					total: 4,
					auto: 3,
					human: 1,
					byKind: {
						C2: 3,
						C3: 1,
						R3: 0,
						H4: 0,
						A2: 0
					}
				},
				after: {
					total: 0,
					auto: 0,
					human: 0,
					byKind: {
						C2: 0,
						C3: 0,
						R3: 0,
						H4: 0,
						A2: 0
					}
				},
				measured: {
					at: "2026-11-22T09:24:56.745Z",
					engineCommit: "0b5d0c365517c68d3a7dd87ed16b6d2d98a93ccc",
					targetCommit: "b59c49a035acf6b1fc0ef7bcc036e64c989dc8cb",
					applied: ["t1", "t2"]
				}
			},
			adoption: {
				schema: "wall-doctor/treatment-adoption@1",
				baseline: {
					version: "2.11.4",
					harness: "kiro"
				},
				provisional: !0,
				before: {
					verdictKey: "conditional",
					verdict: "条件付き可能",
					reasons: [
						"導入を止める障壁 4 件（自動 3 / 人判断 1）、対象固有の未確認 1 件。いずれも下記の作業・確認項目として列挙できる",
						"ツール側の未確認 2 件は全リポジトリ共通の注記であり、判定には使わない",
						"暫定（未実測）: 静的プローブのみの判定。対象のコード・build・test は実行しておらず、AI-DLC 自体も走らせていない"
					],
					counts: {
						total: 4,
						auto: 3,
						human: 1,
						unconfirmedTarget: 1,
						unconfirmedTool: 2
					}
				},
				after: {
					verdictKey: "conditional",
					verdict: "条件付き可能",
					reasons: [
						"導入を止める障壁 0 件（自動 0 / 人判断 0）、対象固有の未確認 1 件。いずれも下記の作業・確認項目として列挙できる",
						"ツール側の未確認 2 件は全リポジトリ共通の注記であり、判定には使わない",
						"暫定（未実測）: 静的プローブのみの判定。対象のコード・build・test は実行しておらず、AI-DLC 自体も走らせていない"
					],
					counts: {
						total: 0,
						auto: 0,
						human: 0,
						unconfirmedTarget: 1,
						unconfirmedTool: 2
					}
				},
				measured: {
					at: "2026-11-22T09:24:56.745Z",
					engineCommit: "0b5d0c365517c68d3a7dd87ed16b6d2d98a93ccc",
					targetCommit: "b59c49a035acf6b1fc0ef7bcc036e64c989dc8cb",
					applied: ["t1", "t2"]
				}
			},
			after: {
				scores: { conventions: 70 },
				deathCount: 2,
				verdict: "partial adoption",
				build: {
					before: 2,
					after: 0
				},
				test: {
					before: 1,
					after: 1
				}
			},
			revival: {
				verified: !1,
				note: "Revival requires build AND test exit 0. The test still fails (exit 1), so revival is NOT verified. Remaining death causes are R2/R5 (requirements axis), out of treatment scope."
			}
		}
	},
	{
		id: "kiro-mobile-bridge",
		measurement: {
			generatedAt: "2026-11-22",
			engineCommit: "586f781",
			targetCommit: "b4c49bd"
		},
		tabLabel: "A: kiro-mobile-bridge",
		targetName: "4regab/kiro-mobile-bridge",
		meta: [
			"1 spec",
			"Last commit: 2026-04-05",
			"Diagnosed read-only on 2026-11-22"
		],
		status: "Real repository",
		counts: {
			death: 0,
			sign: 4,
			info: 7,
			noMaterial: 7
		},
		excluded: 0,
		scores: {
			conventions: 85,
			requirements: 85,
			harness: 70,
			testFoundation: 45,
			review: 85
		},
		verdict: "partial adoption",
		migrationDifficulty: "high",
		verdictPremise: "legacy-axis-score",
		adoption: {
			baseline: {
				version: "2.11.4",
				harness: "kiro"
			},
			aidlc: {
				present: !1,
				version: null,
				versions: [],
				mismatch: !1,
				note: null
			},
			decisionRule: "判定は、導入を止める障壁と対象固有の未確認が 0 件かどうか、および人判断の C2 障壁が同一 steering に 2 件以上あるか（作り直し条件）で決める。件数の大小の閾値は使わない。件数は表示用",
			verdictKey: "conditional",
			verdict: "条件付き可能",
			provisional: !0,
			verdictReasons: [
				"導入を止める障壁 2 件（自動 0 / 人判断 2）、対象固有の未確認 0 件。いずれも下記の作業・確認項目として列挙できる",
				"ツール側の未確認 1 件は全リポジトリ共通の注記であり、判定には使わない",
				"暫定（未実測）: 静的プローブのみの判定。対象のコード・build・test は実行しておらず、AI-DLC 自体も走らせていない"
			],
			counts: {
				total: 2,
				auto: 0,
				human: 2,
				unconfirmedTarget: 0,
				unconfirmedTool: 1
			},
			c2Statement: "検査した3項目（Node版・モジュール方式・テストFW）に矛盾なし。検査範囲外の記述が新しい/古いかは判定していない",
			barriers: [{
				key: "C3:.kiro/steering/kiro-cli-reference.md",
				id: "C3",
				title: ".kiro/steering/kiro-cli-reference.md: 存在しないパス参照 4 件（memory へ移す前に正しい参照先を決める）",
				asset: ".kiro/steering/kiro-cli-reference.md",
				remediation: "human"
			}, {
				key: "C3:.kiro/steering/tech.md",
				id: "C3",
				title: ".kiro/steering/tech.md: 存在しないパス参照 5 件（memory へ移す前に正しい参照先を決める）",
				asset: ".kiro/steering/tech.md",
				remediation: "human"
			}],
			unconfirmed: [{
				scope: "tool",
				message: "既存 hooks と AI-DLC ガードの競合挙動は公式明文なし",
				assets: [".kiro/hooks/strict-code-review.kiro.hook [Strict Code Review]"]
			}],
			lost: [
				{
					path: ".kiro/steering/agent.md",
					section: "(冒頭)",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/agent.md",
					section: "Background Process Management",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/agent.md",
					section: "Command Monitoring Protocol",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 5 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "3. Prompts System",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "6. Context Management",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 9 個のパスが存在しない（確認15件中）"]
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Security",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/product.md",
					section: "Success Criteria",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/product.md",
					section: "✅ Fully Implemented",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/structure.md",
					section: "Build Artifacts",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Operational Security",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/specs/kiro-mobile-bridge",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/hooks/strict-code-review.kiro.hook",
					section: "Strict Code Review",
					kind: "hook",
					why: "memory に移していない規則（prompt 型 hook）は AI-DLC 上で拘束力を持たない",
					notes: ["規則を注入する型の hook。memory 層の規則として再表現するかは人が判断する", "H3: legacy hook format（IDE時代の .hook ファイル 1 件）— v1 JSON 形式への移行を推奨（発火しない可能性がある）"]
				}
			],
			auxiliary: [
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/kiro-mobile-bridge/requirements.md: 例外/異常系・非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "H3",
					severity: "sign",
					title: "legacy hook format（IDE時代の .hook ファイル 1 件）— v1 JSON 形式への移行を推奨",
					note: "Kiro 側の健全性の指摘で、導入の障壁には数えない"
				},
				{
					id: "H5",
					severity: "sign",
					title: "denyルールがどこにも定義されていない",
					note: "deny が無いことは障壁ではない"
				}
			],
			kiroFollow: [],
			construction: { notes: [
				"build / test は未実行（静的な痕跡のみ）。通らなくても導入は止まらず、Construction の品質ゲートに効く",
				"T1 test スクリプトもテストファイルも無い（要確認）",
				"T3 CI設定がある（1件）",
				"T4 package.json に build スクリプトが無い（要確認）"
			] },
			inventory: [
				{
					path: ".kiro/steering/agent.md",
					section: "(冒頭)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [1, 3],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/agent.md",
					section: "Terminal Command Execution Guidelines",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [4, 4],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/agent.md",
					section: "Background Process Management",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [6, 10],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/agent.md",
					section: "Command Monitoring Protocol",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 5 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [12, 36],
					ruleLines: 5,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Kiro CLI Reference Guide",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [1, 1],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Quick Start",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [3, 3],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Installation",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [5, 26],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Authentication",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [28, 39],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "First Steps",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [41, 54],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Core Components",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [56, 56],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "1. Models & Selection",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [58, 76],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "2. Steering (Project Knowledge)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [78, 94],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "3. Prompts System",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [96, 131],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "4. MCP (Model Context Protocol)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [133, 170],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "5. Custom Agents",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["C3"],
					detail: ["C3: steering が参照する 9 個のパスが存在しない（確認15件中）"],
					lines: [172, 204],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "6. Context Management",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 9 個のパスが存在しない（確認15件中）"],
					lines: [206, 239],
					ruleLines: 2,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "7. Hooks (Automation)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [241, 272],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Essential Slash Commands",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [274, 274],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Core Commands",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [276, 296],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Advanced Commands",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [298, 319],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Built-in Tools",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [321, 321],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "File Operations",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [323, 327],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Execution",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [329, 332],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Web & Research",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [334, 337],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Experimental Tools",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [339, 342],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Configuration & Settings",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [344, 344],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Key Settings",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [346, 361],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Configuration Hierarchy",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [363, 366],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Experimental Features",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [368, 368],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Knowledge Management",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [370, 376],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Tangent Mode",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [378, 385],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Checkpointing",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [387, 394],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Subagents",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [396, 401],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Best Practices",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [403, 403],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Agent Design",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [405, 409],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Context Management",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [411, 415],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Security",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [417, 421],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Workflow Integration",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [423, 427],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Common Workflows",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [429, 429],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Setting Up a New Project",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [431, 450],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Code Review Workflow",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["C3"],
					detail: ["C3: steering が参照する 9 個のパスが存在しない（確認15件中）"],
					lines: [452, 466],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "AWS Infrastructure Management",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [468, 485],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Troubleshooting",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [487, 487],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Common Issues",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [489, 493],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Debugging Commands",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [495, 502],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/kiro-cli-reference.md",
					section: "Getting Help",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [504, 513],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "Product Overview",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [1, 1],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "Product Purpose",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [3, 4],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "Target Users",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [6, 9],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "Key Features",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [11, 11],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "Core Panels",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [13, 17],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "Real-Time Capabilities",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [19, 23],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "Interactive Features",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [25, 29],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "Advanced Capabilities",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [31, 35],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "Business Objectives",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [37, 40],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "User Journey",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [42, 47],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "Success Criteria",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [49, 53],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/product.md",
					section: "Feature Completeness",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [55, 55],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "✅ Fully Implemented",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [57, 70],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/product.md",
					section: "Architecture Quality",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [72, 76],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "Intentional Design Decisions",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [78, 81],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "Project Structure",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [1, 1],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "Directory Layout",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [3, 29],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "File Naming Conventions",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [31, 35],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "Module Organization",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [37, 42],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "Service Responsibilities",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [44, 49],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "Utility Responsibilities",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [51, 55],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "Configuration Files",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [57, 60],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "Documentation Structure",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [62, 67],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "Asset Organization",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [69, 71],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "Build Artifacts",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [73, 75],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/structure.md",
					section: "Environment-Specific Files",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [77, 79],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Technical Architecture",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [1, 1],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Technology Stack",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [3, 8],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Architecture Overview",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["C3"],
					detail: ["C3: steering が参照する 9 個のパスが存在しない（確認15件中）"],
					lines: [10, 33],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Module Dependencies",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [35, 46],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Development Environment",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [48, 52],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Code Standards",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [54, 60],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Architecture Design Decisions",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [62, 62],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Self-Contained Mobile UI (`index.html`)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [64, 70],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Comprehensive Click Service (`click.js`)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [72, 78],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "DOM Capture Approach",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [80, 85],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Testing Strategy",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [87, 91],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Deployment Process",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [93, 97],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Performance Requirements",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [99, 104],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Security Considerations",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [106, 106],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Intentional Security Model",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [108, 111],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Operational Security",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [113, 116],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/kiro-mobile-bridge",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 48,
							total: 48
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/hooks/strict-code-review.kiro.hook",
					section: "Strict Code Review",
					kind: "hook",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "tool-unconfirmed",
					confidenceDetail: {
						tool: ["既存 hooks と AI-DLC ガードの競合挙動は公式明文なし"],
						target: []
					},
					displayClass: "memory",
					findings: ["H3"],
					detail: ["規則を注入する型の hook。memory 層の規則として再表現するかは人が判断する", "H3: legacy hook format（IDE時代の .hook ファイル 1 件）— v1 JSON 形式への移行を推奨（発火しない可能性がある）"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/settings/mcp.json",
					section: null,
					kind: "setting",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "as-is",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "as-is",
					findings: [],
					detail: ["設定は AI-DLC が保持する設計（manifest ハッシュ管理）"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				}
			]
		},
		findings: [
			{
				axis: "conventions",
				id: "C1",
				severity: "info",
				title: "steering の product/tech/structure が揃っている",
				meaning: "Steering（product/tech/structure）はAIに常時渡す規約の土台で、欠けるとAIがプロジェクト固有のルールを知らずに動く。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/steering/product.md",
						note: "product: あり"
					},
					{
						file: ".kiro/steering/tech.md",
						note: "tech: あり"
					},
					{
						file: ".kiro/steering/structure.md",
						note: "structure: あり"
					}
				],
				detail: "steering Markdown: 5件"
			},
			{
				axis: "conventions",
				id: "C2",
				severity: "info",
				title: "steering と package.json の間に矛盾は検出されなかった（3プローブ）",
				meaning: "Steeringの記述が実コード・設定とズレる（陳腐化）と、AIは古い前提で実装し続けて壊す。",
				scoring: "scored",
				evidence: [
					{
						file: "package.json",
						note: "(a) Node: steering に記述あり / 実態 engines.node = >=18.0.0"
					},
					{
						file: "package.json",
						note: "(b) モジュール方式: steering に記述あり / 実態 package.json type = module（tsconfig.json なし）"
					},
					{
						file: "package.json",
						note: "(c) テストFW: steering に記述なし / 実態 テストFW依存なし"
					}
				]
			},
			{
				axis: "conventions",
				id: "C3",
				severity: "sign",
				title: "steering が参照する 9 個のパスが存在しない（確認15件中）",
				meaning: "Steeringが存在しないパスを参照していると、AIは実在しない構造を前提に実装して迷走する（規約の陳腐化）。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/steering/kiro-cli-reference.md",
						line: 204,
						value: ".kiro/agents",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/kiro-cli-reference.md",
						line: 226,
						value: "src/temp.py",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/kiro-cli-reference.md",
						line: 236,
						value: "docs",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/kiro-cli-reference.md",
						line: 459,
						value: "docs/coding-standards.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/tech.md",
						line: 28,
						value: "services/cdp.js",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/tech.md",
						line: 29,
						value: "services/snapshot.js",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/tech.md",
						line: 30,
						value: "services/click.js",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/tech.md",
						line: 31,
						value: "services/message.js",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/tech.md",
						line: 32,
						value: "routes/api.js",
						note: "対象リポジトリに存在しない"
					}
				]
			},
			{
				axis: "conventions",
				id: "C4",
				severity: "info",
				title: "すべての steering が非空行 10 以上",
				meaning: "内容が極端に薄いSteeringは実質的に規約を伝えられず、AIの判断基準が不足する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/steering/agent.md",
						value: "非空行 23"
					},
					{
						file: ".kiro/steering/kiro-cli-reference.md",
						value: "非空行 411"
					},
					{
						file: ".kiro/steering/product.md",
						value: "非空行 67"
					},
					{
						file: ".kiro/steering/structure.md",
						value: "非空行 69"
					},
					{
						file: ".kiro/steering/tech.md",
						value: "非空行 100"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「kiro-mobile-bridge」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/kiro-mobile-bridge/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/kiro-mobile-bridge/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/kiro-mobile-bridge/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/kiro-mobile-bridge/requirements.md: 例外/異常系・非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/kiro-mobile-bridge/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/kiro-mobile-bridge/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/kiro-mobile-bridge/requirements.md",
						line: 20,
						value: "Acceptance Criteria",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R3",
				severity: "info",
				title: "未決マーカー（TBD/未定/要確認）は検出されなかった",
				meaning: "TBD/未定/要確認が残った仕様はAIが勝手に埋めて矛盾や手戻りを生むため、未決事項が開発停止の火種になる。",
				scoring: "scored",
				evidence: [{ note: "8ファイルを走査して0件" }]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「kiro-mobile-bridge」: 全48タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/kiro-mobile-bridge/tasks.md",
					value: "checked=48 / unchecked=0 / total=48"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「kiro-mobile-bridge」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/kiro-mobile-bridge/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/kiro-mobile-bridge/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "harness",
				id: "H1",
				severity: "no-material",
				title: ".kiro/agents/*.json が無くエージェント定義を判定できない",
				meaning: "エージェント定義がJSONとして壊れていると、そのエージェントは読み込まれず自動化が止まる。",
				scoring: "scored",
				evidence: [{ file: ".kiro/agents" }]
			},
			{
				axis: "harness",
				id: "H2",
				severity: "no-material",
				title: "parse可能なエージェント定義が無く変換パターンを判定できない",
				meaning: "Kiro CLI v3 の自動変換で写せないキー/値は、変換後に警告や機能欠落を残し、手動の再設定が必要になる。",
				scoring: "scored",
				evidence: [{ file: ".kiro/agents" }]
			},
			{
				axis: "harness",
				id: "H3",
				severity: "sign",
				title: "legacy hook format（IDE時代の .hook ファイル 1 件）— v1 JSON 形式への移行を推奨",
				meaning: "現行の単独フックはv1スキーマ+PascalCaseトリガーで、旧形式のフックは発火しない/移行が必要になり、自動化が静かに止まる。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/hooks/strict-code-review.kiro.hook",
					note: "legacy .hook 形式"
				}],
				detail: "IDE 時代のレガシー hook 形式。現在の Kiro CLI v3 / Kiro Web では実行されないため、v1 JSON 形式への移行を推奨。"
			},
			{
				axis: "harness",
				id: "H4",
				severity: "info",
				title: "MCP server 3 件の command に問題は検出されなかった",
				meaning: "MCPサーバーのcommandが実在しないと、そのツールは起動せずエージェントが必要な能力を失う。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/settings/mcp.json",
					note: "OK"
				}]
			},
			{
				axis: "harness",
				id: "H5",
				severity: "sign",
				title: "denyルールがどこにも定義されていない",
				meaning: "denyルールが無いと、エージェントに危険な操作を禁じる防波堤が無く、暴走時の被害を止められない。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/settings/mcp.json",
					note: "deny キーなし（または空）"
				}],
				detail: "空の deny 配列/オブジェクトは未定義として扱う。"
			},
			{
				axis: "tests",
				id: "T1",
				severity: "death-cause-likely",
				title: "test スクリプトもテストファイルも無い",
				meaning: "自動テストが無い/回せないと、変更の安全性を担保できず再開後に壊れても気づけない。",
				scoring: "scored",
				evidence: [{
					file: "package.json",
					note: "scripts.test なし"
				}]
			},
			{
				axis: "tests",
				id: "T3",
				severity: "info",
				title: "CI設定がある（1件）",
				meaning: "CIが無いと、テストがあっても自動では回らない。",
				scoring: "scored",
				evidence: [{ file: ".github/workflows/auto-release.yml" }]
			},
			{
				axis: "tests",
				id: "T4",
				severity: "sign",
				title: "package.json に build スクリプトが無い",
				meaning: "build スクリプトが無いと、ビルド成功を機械的に確認できない。",
				scoring: "scored",
				evidence: [{
					file: "package.json",
					note: "scripts.build なし"
				}]
			},
			{
				axis: "review",
				id: "V1",
				severity: "sign",
				title: "レビュー体制の記録が1種類のみ（薄い）",
				meaning: "レビュー/承認の記録が薄いと、AI生成物の人間チェックが形骸化している可能性がある。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/steering/agent.md",
					value: "review",
					note: "steeringのレビュー/承認記述"
				}]
			},
			{
				axis: "architecture",
				id: "A1",
				severity: "no-material",
				title: "設計判断の記録を判定できない（ユニット数 1 のため判定対象外）",
				meaning: "設計判断の記録が無いと、複数ユニットの構成理由が失われ、後から入る人やAIが前提を取り違える。",
				scoring: "unscored-axis",
				evidence: [{ note: "ユニット（name を持つ package.json の置かれたディレクトリ）が 1 件。2件以上のときだけ評価する" }]
			},
			{
				axis: "architecture",
				id: "A2",
				severity: "no-material",
				title: "ユニット間のスタック乖離を判定できない（ユニット数 1 のため判定対象外）",
				meaning: "ユニットごとにスタックが食い違うと、規約・テスト・ビルドの前提が割れて横断的な変更が止まりやすい。",
				scoring: "unscored-axis",
				evidence: [{ note: "ユニット（name を持つ package.json の置かれたディレクトリ）が 1 件。2件以上のときだけ評価する" }]
			},
			{
				axis: "architecture",
				id: "A3",
				severity: "no-material",
				title: "共通機能の重複実装を判定できない（ユニット数 1 のため判定対象外）",
				meaning: "共通機能を共有せず各ユニットで重複実装すると、修正漏れと挙動の乖離が積み重なる。",
				scoring: "unscored-axis",
				evidence: [{ note: "ユニット（name を持つ package.json の置かれたディレクトリ）が 1 件。2件以上のときだけ評価する" }]
			},
			{
				axis: "architecture",
				id: "A4",
				severity: "no-material",
				title: "ユニット間の契約を判定できない（ユニット数 1 のため判定対象外）",
				meaning: "契約が明文化されていないユニット間依存は、一方の変更が他方を黙って壊す。",
				scoring: "unscored-axis",
				evidence: [{ note: "ユニット（name を持つ package.json の置かれたディレクトリ）が 1 件。2件以上のときだけ評価する" }]
			}
		]
	},
	{
		id: "saga-bus-navigator",
		measurement: {
			generatedAt: "2026-11-22",
			engineCommit: "586f781",
			targetCommit: "e04b183"
		},
		tabLabel: "B: saga-bus-navigator",
		targetName: "midnight480/saga-bus-navigator",
		meta: [
			"Active control repository",
			"28 specs",
			"Last commit: 2026-11-01",
			"Diagnosed read-only on 2026-11-22"
		],
		status: "Real repository",
		counts: {
			death: 0,
			sign: 34,
			info: 61,
			noMaterial: 31
		},
		excluded: 29,
		scores: {
			conventions: 85,
			requirements: 70,
			harness: null,
			testFoundation: 100,
			review: 85
		},
		verdict: "ready",
		migrationDifficulty: "medium",
		verdictPremise: "legacy-axis-score",
		adoption: {
			baseline: {
				version: "2.11.4",
				harness: "kiro"
			},
			aidlc: {
				present: !1,
				version: null,
				versions: [],
				mismatch: !1,
				note: null
			},
			decisionRule: "判定は、導入を止める障壁と対象固有の未確認が 0 件かどうか、および人判断の C2 障壁が同一 steering に 2 件以上あるか（作り直し条件）で決める。件数の大小の閾値は使わない。件数は表示用",
			verdictKey: "conditional",
			verdict: "条件付き可能",
			provisional: !0,
			verdictReasons: ["導入を止める障壁 1 件（自動 0 / 人判断 1）、対象固有の未確認 0 件。いずれも下記の作業・確認項目として列挙できる", "暫定（未実測）: 静的プローブのみの判定。対象のコード・build・test は実行しておらず、AI-DLC 自体も走らせていない"],
			counts: {
				total: 1,
				auto: 0,
				human: 1,
				unconfirmedTarget: 0,
				unconfirmedTool: 0
			},
			c2Statement: "検査した3項目（Node版・モジュール方式・テストFW）に矛盾なし。検査範囲外の記述が新しい/古いかは判定していない",
			barriers: [{
				key: "C3:.kiro/steering/aws-aidlc-rules/core-workflow.md",
				id: "C3",
				title: ".kiro/steering/aws-aidlc-rules/core-workflow.md: 存在しないパス参照 25 件（memory へ移す前に正しい参照先を決める）",
				asset: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
				remediation: "human"
			}],
			unconfirmed: [],
			lost: [
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "MANDATORY: Rule Details Loading",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "MANDATORY: Extensions Loading (Context-Optimized)",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 5 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "MANDATORY: Content Validation",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "MANDATORY: Question File Format",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "MANDATORY: Custom Welcome Message",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 3 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "INCEPTION PHASE",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 3 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Reverse Engineering (CONDITIONAL - Brownfield Only)",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Requirements Analysis (ALWAYS EXECUTE - Adaptive Depth)",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "User Stories (CONDITIONAL)",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 3 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Workflow Planning (ALWAYS EXECUTE)",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Application Design (CONDITIONAL)",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Units Generation (CONDITIONAL)",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "🟢 CONSTRUCTION PHASE",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Functional Design (CONDITIONAL, per-unit)",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "NFR Requirements (CONDITIONAL, per-unit)",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 3 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "NFR Design (CONDITIONAL, per-unit)",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Infrastructure Design (CONDITIONAL, per-unit)",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 3 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Code Generation (ALWAYS EXECUTE, per-unit)",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 3 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Build and Test (ALWAYS EXECUTE)",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Key Principles",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 4 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "MANDATORY RULES FOR PLAN EXECUTION",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 3 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Prompts Logging Requirements",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 3 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Directory Structure",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/base.md",
					section: "(冒頭)",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/structure.md",
					section: "ファイル選択の優先順位",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/structure.md",
					section: "ドキュメント",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/steering/structure.md",
					section: "GTFS標準準拠",
					kind: "steering",
					why: "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
					notes: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"]
				},
				{
					path: ".kiro/specs/alert-enhancement",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/specs/aws-migration",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					weight: "注意",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「aws-migration」: 未完了タスク 39/39（最終タスクも未完了）"]
				},
				{
					path: ".kiro/specs/bidirectional-route-support",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/specs/bus-stop-map-display",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					weight: "注意",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「bus-stop-map-display」: 未完了タスク 2/41（最終タスクも未完了）"]
				},
				{
					path: ".kiro/specs/cloudflare-kv-gtfs-deployment",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/specs/csp-cloudflare-insights-fix",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/specs/data-duplication-and-vehicle-status-fix",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/specs/data-structure-optimization",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					weight: "注意",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「data-structure-optimization」: 未完了タスク 1/19"]
				},
				{
					path: ".kiro/specs/direction-detection-integration",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/specs/directory-restructure",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/specs/fare-and-timetable-display",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					weight: "注意",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「fare-and-timetable-display」: 未完了タスク 2/17（最終タスクも未完了）"]
				},
				{
					path: ".kiro/specs/footer-pages",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/specs/gtfs-loader-migration",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					weight: "注意",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「gtfs-loader-migration」: 未完了タスク 1/41"]
				},
				{
					path: ".kiro/specs/initial-loading-screen",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					weight: "注意",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「initial-loading-screen」: 未完了タスク 1/18"]
				},
				{
					path: ".kiro/specs/map-display-fixes",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					weight: "注意",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「map-display-fixes」: 未完了タスク 1/5（最終タスクも未完了）"]
				},
				{
					path: ".kiro/specs/map-tile-csp-fix",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/specs/mcp-apps",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/specs/mcp-server",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					weight: "注意",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「mcp-server」: 未完了タスク 7/35"]
				},
				{
					path: ".kiro/specs/multilingual-support",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/specs/ors-route-rendering",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/specs/public-api-endpoints",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					weight: "注意",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「public-api-endpoints」: 未完了タスク 15/50"]
				},
				{
					path: ".kiro/specs/realtime-vehicle-tracking",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/specs/safari-warning-dialog",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/specs/timetable-direction-display",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/specs/timetable-search",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					weight: "注意",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「timetable-search」: 未完了タスク 2/23"]
				},
				{
					path: ".kiro/specs/trip-timetable-display",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					weight: "注意",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「trip-timetable-display」: 未完了タスク 2/46"]
				},
				{
					path: ".kiro/specs/user-interaction-enhancements",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				},
				{
					path: ".kiro/specs/wrangler-dev-environment",
					kind: "spec",
					why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
					notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
				}
			],
			auxiliary: [
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/aws-migration/requirements.md: 例外/異常系・非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/bidirectional-route-support/requirements.md: 例外/異常系・非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/csp-cloudflare-insights-fix/requirements.md: 例外/異常系・非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/data-duplication-and-vehicle-status-fix/requirements.md: 例外/異常系・非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/data-structure-optimization/requirements.md: 例外/異常系 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/direction-detection-integration/requirements.md: 非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/directory-restructure/requirements.md: 例外/異常系・非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/fare-and-timetable-display/requirements.md: 例外/異常系・非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/footer-pages/requirements.md: 例外/異常系 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/initial-loading-screen/requirements.md: 例外/異常系・非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/map-display-fixes/requirements.md: 非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/map-tile-csp-fix/requirements.md: 例外/異常系 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/mcp-server/requirements.md: 非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/multilingual-support/requirements.md: 例外/異常系・非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/public-api-endpoints/requirements.md: 非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/realtime-vehicle-tracking/requirements.md: 非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/safari-warning-dialog/requirements.md: 例外/異常系・非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/timetable-search/requirements.md: 非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/user-interaction-enhancements/requirements.md: 例外/異常系・非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R2",
					severity: "sign",
					title: ".kiro/specs/wrangler-dev-environment/requirements.md: 例外/異常系・非機能 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R4",
					severity: "sign",
					title: "spec「aws-migration」: 未完了タスク 39/39（最終タスクも未完了）",
					note: "未完了タスクは失われるもの/注意の側"
				},
				{
					id: "R4",
					severity: "sign",
					title: "spec「bus-stop-map-display」: 未完了タスク 2/41（最終タスクも未完了）",
					note: "未完了タスクは失われるもの/注意の側"
				},
				{
					id: "R4",
					severity: "sign",
					title: "spec「data-structure-optimization」: 未完了タスク 1/19",
					note: "未完了タスクは失われるもの/注意の側"
				},
				{
					id: "R4",
					severity: "sign",
					title: "spec「fare-and-timetable-display」: 未完了タスク 2/17（最終タスクも未完了）",
					note: "未完了タスクは失われるもの/注意の側"
				},
				{
					id: "R4",
					severity: "sign",
					title: "spec「gtfs-loader-migration」: 未完了タスク 1/41",
					note: "未完了タスクは失われるもの/注意の側"
				},
				{
					id: "R4",
					severity: "sign",
					title: "spec「initial-loading-screen」: 未完了タスク 1/18",
					note: "未完了タスクは失われるもの/注意の側"
				},
				{
					id: "R4",
					severity: "sign",
					title: "spec「map-display-fixes」: 未完了タスク 1/5（最終タスクも未完了）",
					note: "未完了タスクは失われるもの/注意の側"
				},
				{
					id: "R4",
					severity: "sign",
					title: "spec「mcp-server」: 未完了タスク 7/35",
					note: "未完了タスクは失われるもの/注意の側"
				},
				{
					id: "R4",
					severity: "sign",
					title: "spec「public-api-endpoints」: 未完了タスク 15/50",
					note: "未完了タスクは失われるもの/注意の側"
				},
				{
					id: "R4",
					severity: "sign",
					title: "spec「timetable-search」: 未完了タスク 2/23",
					note: "未完了タスクは失われるもの/注意の側"
				},
				{
					id: "R4",
					severity: "sign",
					title: "spec「trip-timetable-display」: 未完了タスク 2/46",
					note: "未完了タスクは失われるもの/注意の側"
				},
				{
					id: "A1",
					severity: "sign",
					title: "ユニット 2 件なのに設計判断の記録がない",
					note: "補助表示（Unit は 2.7 Units Generation が生成する）"
				},
				{
					id: "A2",
					severity: "sign",
					title: "ユニット間のスタック乖離 1 次元（モジュール方式(type)）",
					note: "スタック乖離が 1 次元だけなので補助表示（複数次元の乖離だけが障壁）"
				}
			],
			kiroFollow: [],
			construction: { notes: [
				"build / test は未実行（静的な痕跡のみ）。通らなくても導入は止まらず、Construction の品質ゲートに効く",
				"T1 test スクリプトとテストファイルがある",
				"T3 CI設定がある（2件）",
				"T4 build スクリプトがある"
			] },
			inventory: [
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "PRIORITY: This workflow OVERRIDES all other built-in workflows",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [1, 1],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "When user requests software development, ALWAYS follow this workflow FIRST",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [2, 2],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Adaptive Workflow Principle",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [4, 11],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "MANDATORY: Rule Details Loading",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"],
					lines: [13, 26],
					ruleLines: 2,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "MANDATORY: Extensions Loading (Context-Optimized)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 5 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"],
					lines: [28, 49],
					ruleLines: 5,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "MANDATORY: Content Validation",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"],
					lines: [51, 57],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "MANDATORY: Question File Format",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [59, 65],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "MANDATORY: Custom Welcome Message",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 3 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"],
					lines: [67, 74],
					ruleLines: 3,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Adaptive Software Development Workflow",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [76, 78],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "INCEPTION PHASE",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 3 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [80, 95],
					ruleLines: 3,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Workspace Detection (ALWAYS EXECUTE)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [97, 109],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Reverse Engineering (CONDITIONAL - Brownfield Only)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"],
					lines: [111, 136],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Requirements Analysis (ALWAYS EXECUTE - Adaptive Depth)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [138, 157],
					ruleLines: 2,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "User Stories (CONDITIONAL)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 3 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"],
					lines: [159, 226],
					ruleLines: 3,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Workflow Planning (ALWAYS EXECUTE)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"],
					lines: [228, 245],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Application Design (CONDITIONAL)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"],
					lines: [247, 266],
					ruleLines: 2,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Units Generation (CONDITIONAL)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"],
					lines: [268, 288],
					ruleLines: 2,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "🟢 CONSTRUCTION PHASE",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [290, 307],
					ruleLines: 2,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Per-Unit Loop (Executes for Each Unit)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [309, 311],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Functional Design (CONDITIONAL, per-unit)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"],
					lines: [313, 330],
					ruleLines: 2,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "NFR Requirements (CONDITIONAL, per-unit)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 3 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"],
					lines: [332, 350],
					ruleLines: 3,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "NFR Design (CONDITIONAL, per-unit)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"],
					lines: [352, 368],
					ruleLines: 2,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Infrastructure Design (CONDITIONAL, per-unit)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 3 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"],
					lines: [370, 387],
					ruleLines: 3,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Code Generation (ALWAYS EXECUTE, per-unit)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 3 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"],
					lines: [389, 406],
					ruleLines: 3,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Build and Test (ALWAYS EXECUTE)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: ["C3"],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う", "C3: steering が参照する 25 個のパスが存在しない（確認32件中）"],
					lines: [408, 422],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "🟡 OPERATIONS PHASE",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [424, 433],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Operations (PLACEHOLDER)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [435, 446],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Key Principles",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 4 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [448, 460],
					ruleLines: 4,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "MANDATORY: Plan-Level Checkbox Enforcement",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [462, 462],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "MANDATORY RULES FOR PLAN EXECUTION",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 3 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [464, 468],
					ruleLines: 3,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Two-Level Checkbox Tracking System",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [470, 473],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Prompts Logging Requirements",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 3 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [475, 483],
					ruleLines: 3,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Audit Log Format:",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [485, 494],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Correct Tool Usage for audit.md",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [496, 506],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					section: "Directory Structure",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [508, 538],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/base.md",
					section: "(冒頭)",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [1, 13],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/product.md",
					section: "プロダクト概要",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [1, 3],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "対象事業者",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [5, 9],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "GTFSデータ概要",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [11, 17],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "主要機能",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [19, 24],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "技術的特徴",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [26, 29],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "将来的な拡張",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [31, 34],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "プロジェクト構成",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [1, 1],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "ディレクトリ構造",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [3, 65],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "データファイルの役割",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [67, 67],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "GTFSデータ（GTFS標準形式）",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [69, 71],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "ファイル選択の優先順位",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [73, 83],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/structure.md",
					section: "GTFS ZIPファイルの内容",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [85, 96],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "データ処理フロー",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [98, 105],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "ドキュメント",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [107, 109],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "スクリプト",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [111, 112],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "テスト",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [114, 116],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "ファイル命名規則",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [118, 118],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "GTFSファイル",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [120, 123],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "ドキュメント",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 1 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [125, 129],
					ruleLines: 1,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/structure.md",
					section: "スクリプト",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [131, 134],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "テスト",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [136, 138],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "データ整合性の原則",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [140, 140],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "GTFS標準準拠",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "memory",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "memory",
					findings: [],
					detail: ["規則らしい行 2 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う"],
					lines: [142, 149],
					ruleLines: 2,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/steering/structure.md",
					section: "データ変換",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [151, 155],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "技術スタック",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [1, 1],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "データ形式",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [3, 8],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "地図・位置情報",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [10, 13],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "PWA対応",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [15, 19],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "データ構造の原則",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [21, 27],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "共通コマンド",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [29, 29],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "GTFSデータの管理",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [31, 45],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "データ確認",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [47, 61],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "データ統計",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [63, 77],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "データ更新",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [79, 90],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "テスト実行",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [92, 103],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/specs/alert-enhancement",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 17,
							total: 17
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/aws-migration",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["R4"],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「aws-migration」: 未完了タスク 39/39（最終タスクも未完了）"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 0,
							total: 39
						},
						stage: "未着手"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/bidirectional-route-support",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 15,
							total: 15
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/bus-stop-map-display",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["R4"],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「bus-stop-map-display」: 未完了タスク 2/41（最終タスクも未完了）"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 39,
							total: 41
						},
						stage: "進行中"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/cloudflare-kv-gtfs-deployment",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 28,
							total: 28
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/csp-cloudflare-insights-fix",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 4,
							total: 4
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/data-duplication-and-vehicle-status-fix",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 21,
							total: 21
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/data-structure-optimization",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["R4"],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「data-structure-optimization」: 未完了タスク 1/19"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 18,
							total: 19
						},
						stage: "進行中"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/direction-detection-integration",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 21,
							total: 21
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/directory-restructure",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 21,
							total: 21
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/fare-and-timetable-display",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["R4"],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「fare-and-timetable-display」: 未完了タスク 2/17（最終タスクも未完了）"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 15,
							total: 17
						},
						stage: "進行中"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/footer-pages",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 26,
							total: 26
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/gtfs-loader-migration",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["R4"],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「gtfs-loader-migration」: 未完了タスク 1/41"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 40,
							total: 41
						},
						stage: "進行中"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/initial-loading-screen",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["R4"],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「initial-loading-screen」: 未完了タスク 1/18"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 17,
							total: 18
						},
						stage: "進行中"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/map-display-fixes",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["R4"],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「map-display-fixes」: 未完了タスク 1/5（最終タスクも未完了）"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 4,
							total: 5
						},
						stage: "進行中"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/map-tile-csp-fix",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 6,
							total: 6
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/mcp-apps",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 48,
							total: 48
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/mcp-server",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["R4"],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「mcp-server」: 未完了タスク 7/35"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 28,
							total: 35
						},
						stage: "進行中"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/multilingual-support",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 20,
							total: 20
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/ors-route-rendering",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 40,
							total: 40
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/public-api-endpoints",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["R4"],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「public-api-endpoints」: 未完了タスク 15/50"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 35,
							total: 50
						},
						stage: "進行中"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/realtime-vehicle-tracking",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 42,
							total: 42
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/safari-warning-dialog",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 26,
							total: 26
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/timetable-direction-display",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 25,
							total: 25
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/timetable-search",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["R4"],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「timetable-search」: 未完了タスク 2/23"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 21,
							total: 23
						},
						stage: "進行中"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/trip-timetable-display",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["R4"],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い", "R4: spec「trip-timetable-display」: 未完了タスク 2/46"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 44,
							total: 46
						},
						stage: "進行中"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/user-interaction-enhancements",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 29,
							total: 29
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/specs/wrangler-dev-environment",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 8,
							total: 8
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				}
			]
		},
		findings: [
			{
				axis: "conventions",
				id: "C1",
				severity: "info",
				title: "steering の product/tech/structure が揃っている",
				meaning: "Steering（product/tech/structure）はAIに常時渡す規約の土台で、欠けるとAIがプロジェクト固有のルールを知らずに動く。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/steering/product.md",
						note: "product: あり"
					},
					{
						file: ".kiro/steering/tech.md",
						note: "tech: あり"
					},
					{
						file: ".kiro/steering/structure.md",
						note: "structure: あり"
					}
				],
				detail: "steering Markdown: 5件"
			},
			{
				axis: "conventions",
				id: "C2",
				severity: "info",
				title: "steering と package.json の間に矛盾は検出されなかった（3プローブ）",
				meaning: "Steeringの記述が実コード・設定とズレる（陳腐化）と、AIは古い前提で実装し続けて壊す。",
				scoring: "scored",
				evidence: [
					{
						file: "package.json",
						note: "(a) Node: steering に記述なし / 実態 判定材料なし"
					},
					{
						file: "package.json",
						note: "(b) モジュール方式: steering に記述なし / 実態 package.json type = (未設定 → CommonJS扱い)（tsconfig.json なし）"
					},
					{
						file: "package.json",
						note: "(c) テストFW: steering に記述あり / 実態 Vitest"
					}
				]
			},
			{
				axis: "conventions",
				id: "C3",
				severity: "sign",
				title: "steering が参照する 25 個のパスが存在しない（確認32件中）",
				meaning: "Steeringが存在しないパスを参照していると、AIは実在しない構造を前提に実装して迷走する（規約の陳腐化）。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 15,
						value: ".aidlc-rule-details",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 17,
						value: ".amazonq/aws-aidlc-rule-details",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 19,
						value: "common/process-overview.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 19,
						value: "inception/workspace-detection.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 23,
						value: "common/session-continuity.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 24,
						value: "common/content-validation.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 25,
						value: "common/question-format-guide.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 29,
						value: "extensions",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 32,
						value: "extensions/security",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 32,
						value: "extensions/compliance",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 49,
						value: "inception/requirements-analysis.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 49,
						value: "aidlc-docs/aidlc-state.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 54,
						value: "common/ascii-diagram-standards.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 71,
						value: "common/welcome-message.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 123,
						value: "inception/reverse-engineering.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 218,
						value: "inception/user-stories.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 231,
						value: "inception/workflow-planning.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 262,
						value: "inception/application-design.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 282,
						value: "inception/units-generation.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 326,
						value: "construction/functional-design.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 346,
						value: "construction/nfr-requirements.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 364,
						value: "construction/nfr-design.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 383,
						value: "construction/infrastructure-design.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 399,
						value: "construction/code-generation.md",
						note: "対象リポジトリに存在しない"
					},
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						line: 411,
						value: "construction/build-and-test.md",
						note: "対象リポジトリに存在しない"
					}
				]
			},
			{
				axis: "conventions",
				id: "C4",
				severity: "info",
				title: "すべての steering が非空行 10 以上",
				meaning: "内容が極端に薄いSteeringは実質的に規約を伝えられず、AIの判断基準が不足する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
						value: "非空行 427"
					},
					{
						file: ".kiro/steering/base.md",
						value: "非空行 11"
					},
					{
						file: ".kiro/steering/product.md",
						value: "非空行 28"
					},
					{
						file: ".kiro/steering/structure.md",
						value: "非空行 129"
					},
					{
						file: ".kiro/steering/tech.md",
						value: "非空行 75"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「alert-enhancement」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/alert-enhancement/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/alert-enhancement/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/alert-enhancement/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「aws-migration」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/aws-migration/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/aws-migration/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「bidirectional-route-support」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/bidirectional-route-support/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/bidirectional-route-support/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/bidirectional-route-support/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「bus-stop-map-display」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/bus-stop-map-display/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/bus-stop-map-display/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/bus-stop-map-display/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「cloudflare-kv-gtfs-deployment」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/cloudflare-kv-gtfs-deployment/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/cloudflare-kv-gtfs-deployment/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/cloudflare-kv-gtfs-deployment/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「csp-cloudflare-insights-fix」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/csp-cloudflare-insights-fix/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/csp-cloudflare-insights-fix/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/csp-cloudflare-insights-fix/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「data-duplication-and-vehicle-status-fix」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/data-duplication-and-vehicle-status-fix/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/data-duplication-and-vehicle-status-fix/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/data-duplication-and-vehicle-status-fix/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「data-structure-optimization」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/data-structure-optimization/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/data-structure-optimization/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/data-structure-optimization/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「direction-detection-integration」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/direction-detection-integration/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/direction-detection-integration/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/direction-detection-integration/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「directory-restructure」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/directory-restructure/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/directory-restructure/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/directory-restructure/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「fare-and-timetable-display」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/fare-and-timetable-display/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/fare-and-timetable-display/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/fare-and-timetable-display/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「footer-pages」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/footer-pages/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/footer-pages/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/footer-pages/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「gtfs-loader-migration」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/gtfs-loader-migration/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/gtfs-loader-migration/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/gtfs-loader-migration/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「initial-loading-screen」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/initial-loading-screen/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/initial-loading-screen/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/initial-loading-screen/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「map-display-fixes」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/map-display-fixes/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/map-display-fixes/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/map-display-fixes/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「map-tile-csp-fix」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/map-tile-csp-fix/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/map-tile-csp-fix/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/map-tile-csp-fix/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「mcp-apps」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/mcp-apps/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/mcp-apps/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/mcp-apps/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「mcp-server」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/mcp-server/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/mcp-server/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/mcp-server/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「multilingual-support」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/multilingual-support/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/multilingual-support/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/multilingual-support/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「ors-route-rendering」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/ors-route-rendering/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/ors-route-rendering/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/ors-route-rendering/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「public-api-endpoints」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/public-api-endpoints/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/public-api-endpoints/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「realtime-vehicle-tracking」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/realtime-vehicle-tracking/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/realtime-vehicle-tracking/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/realtime-vehicle-tracking/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「safari-warning-dialog」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/safari-warning-dialog/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/safari-warning-dialog/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/safari-warning-dialog/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「timetable-direction-display」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/timetable-direction-display/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/timetable-direction-display/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/timetable-direction-display/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「timetable-search」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/timetable-search/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/timetable-search/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/timetable-search/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「trip-timetable-display」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/trip-timetable-display/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/trip-timetable-display/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/trip-timetable-display/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「user-interaction-enhancements」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/user-interaction-enhancements/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/user-interaction-enhancements/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/user-interaction-enhancements/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「wrangler-dev-environment」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/wrangler-dev-environment/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/wrangler-dev-environment/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/wrangler-dev-environment/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "info",
				title: ".kiro/specs/alert-enhancement/requirements.md: 例外/非機能/受け入れ条件の見出しが揃っている",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/alert-enhancement/requirements.md",
						line: 67,
						value: "要件5: エラーハンドリング",
						note: "例外/異常系: あり"
					},
					{
						file: ".kiro/specs/alert-enhancement/requirements.md",
						line: 79,
						value: "要件6: パフォーマンス最適化",
						note: "非機能: あり"
					},
					{
						file: ".kiro/specs/alert-enhancement/requirements.md",
						line: 21,
						value: "受け入れ基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/aws-migration/requirements.md: 例外/異常系・非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/aws-migration/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/aws-migration/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/aws-migration/requirements.md",
						line: 26,
						value: "Acceptance Criteria",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/bidirectional-route-support/requirements.md: 例外/異常系・非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/bidirectional-route-support/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/bidirectional-route-support/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/bidirectional-route-support/requirements.md",
						line: 24,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "info",
				title: ".kiro/specs/bus-stop-map-display/requirements.md: 例外/非機能/受け入れ条件の見出しが揃っている",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/bus-stop-map-display/requirements.md",
						line: 121,
						value: "要件9: エラーハンドリング",
						note: "例外/異常系: あり"
					},
					{
						file: ".kiro/specs/bus-stop-map-display/requirements.md",
						line: 77,
						value: "要件6: パフォーマンス",
						note: "非機能: あり"
					},
					{
						file: ".kiro/specs/bus-stop-map-display/requirements.md",
						line: 21,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "info",
				title: ".kiro/specs/cloudflare-kv-gtfs-deployment/requirements.md: 例外/非機能/受け入れ条件の見出しが揃っている",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/cloudflare-kv-gtfs-deployment/requirements.md",
						line: 84,
						value: "要件6: エラーハンドリングとフォールバック",
						note: "例外/異常系: あり"
					},
					{
						file: ".kiro/specs/cloudflare-kv-gtfs-deployment/requirements.md",
						line: 96,
						value: "要件7: パフォーマンス要件",
						note: "非機能: あり"
					},
					{
						file: ".kiro/specs/cloudflare-kv-gtfs-deployment/requirements.md",
						line: 23,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/csp-cloudflare-insights-fix/requirements.md: 例外/異常系・非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/csp-cloudflare-insights-fix/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/csp-cloudflare-insights-fix/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/csp-cloudflare-insights-fix/requirements.md",
						line: 21,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/data-duplication-and-vehicle-status-fix/requirements.md: 例外/異常系・非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/data-duplication-and-vehicle-status-fix/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/data-duplication-and-vehicle-status-fix/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/data-duplication-and-vehicle-status-fix/requirements.md",
						line: 22,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/data-structure-optimization/requirements.md: 例外/異常系 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/data-structure-optimization/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/data-structure-optimization/requirements.md",
						line: 87,
						value: "要件7: パフォーマンスの維持",
						note: "非機能: あり"
					},
					{
						file: ".kiro/specs/data-structure-optimization/requirements.md",
						line: 25,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/direction-detection-integration/requirements.md: 非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/direction-detection-integration/requirements.md",
						line: 78,
						value: "要件6: エラーハンドリングの強化",
						note: "例外/異常系: あり"
					},
					{
						file: ".kiro/specs/direction-detection-integration/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/direction-detection-integration/requirements.md",
						line: 24,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/directory-restructure/requirements.md: 例外/異常系・非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/directory-restructure/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/directory-restructure/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/directory-restructure/requirements.md",
						line: 23,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/fare-and-timetable-display/requirements.md: 例外/異常系・非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/fare-and-timetable-display/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/fare-and-timetable-display/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/fare-and-timetable-display/requirements.md",
						line: 28,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/footer-pages/requirements.md: 例外/異常系 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/footer-pages/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/footer-pages/requirements.md",
						line: 101,
						value: "要件7: パフォーマンス",
						note: "非機能: あり"
					},
					{
						file: ".kiro/specs/footer-pages/requirements.md",
						line: 21,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "info",
				title: ".kiro/specs/gtfs-loader-migration/requirements.md: 例外/非機能/受け入れ条件の見出しが揃っている",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/gtfs-loader-migration/requirements.md",
						line: 62,
						value: "要件4: エラーハンドリングとタイムアウト",
						note: "例外/異常系: あり"
					},
					{
						file: ".kiro/specs/gtfs-loader-migration/requirements.md",
						line: 88,
						value: "要件6: パフォーマンス最適化",
						note: "非機能: あり"
					},
					{
						file: ".kiro/specs/gtfs-loader-migration/requirements.md",
						line: 28,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/initial-loading-screen/requirements.md: 例外/異常系・非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/initial-loading-screen/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/initial-loading-screen/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/initial-loading-screen/requirements.md",
						line: 21,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/map-display-fixes/requirements.md: 非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/map-display-fixes/requirements.md",
						line: 17,
						value: "要件1: CSP違反エラーの修正",
						note: "例外/異常系: あり"
					},
					{
						file: ".kiro/specs/map-display-fixes/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/map-display-fixes/requirements.md",
						line: 21,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/map-tile-csp-fix/requirements.md: 例外/異常系 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/map-tile-csp-fix/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/map-tile-csp-fix/requirements.md",
						line: 60,
						value: "要件5: パフォーマンスの維持",
						note: "非機能: あり"
					},
					{
						file: ".kiro/specs/map-tile-csp-fix/requirements.md",
						line: 22,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "info",
				title: ".kiro/specs/mcp-apps/requirements.md: 例外/非機能/受け入れ条件の見出しが揃っている",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/mcp-apps/requirements.md",
						line: 81,
						value: "要件6: エラーハンドリング",
						note: "例外/異常系: あり"
					},
					{
						file: ".kiro/specs/mcp-apps/requirements.md",
						line: 129,
						value: "要件10: パフォーマンス",
						note: "非機能: あり"
					},
					{
						file: ".kiro/specs/mcp-apps/requirements.md",
						line: 25,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/mcp-server/requirements.md: 非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/mcp-server/requirements.md",
						line: 55,
						value: "Requirement 4: API通信とエラーハンドリング",
						note: "例外/異常系: あり"
					},
					{
						file: ".kiro/specs/mcp-server/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/mcp-server/requirements.md",
						line: 22,
						value: "Acceptance Criteria",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/multilingual-support/requirements.md: 例外/異常系・非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/multilingual-support/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/multilingual-support/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/multilingual-support/requirements.md",
						line: 25,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "info",
				title: ".kiro/specs/ors-route-rendering/requirements.md: 例外/非機能/受け入れ条件の見出しが揃っている",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/ors-route-rendering/requirements.md",
						line: 80,
						value: "要件6: エラーハンドリング",
						note: "例外/異常系: あり"
					},
					{
						file: ".kiro/specs/ors-route-rendering/requirements.md",
						line: 116,
						value: "要件9: パフォーマンス最適化",
						note: "非機能: あり"
					},
					{
						file: ".kiro/specs/ors-route-rendering/requirements.md",
						line: 24,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/public-api-endpoints/requirements.md: 非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/public-api-endpoints/requirements.md",
						line: 83,
						value: "要件6: エラーハンドリング",
						note: "例外/異常系: あり"
					},
					{
						file: ".kiro/specs/public-api-endpoints/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/public-api-endpoints/requirements.md",
						line: 27,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/realtime-vehicle-tracking/requirements.md: 非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/realtime-vehicle-tracking/requirements.md",
						line: 111,
						value: "要件8: エラーハンドリングとフォールバック",
						note: "例外/異常系: あり"
					},
					{
						file: ".kiro/specs/realtime-vehicle-tracking/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/realtime-vehicle-tracking/requirements.md",
						line: 28,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/safari-warning-dialog/requirements.md: 例外/異常系・非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/safari-warning-dialog/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/safari-warning-dialog/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/safari-warning-dialog/requirements.md",
						line: 20,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "info",
				title: ".kiro/specs/timetable-direction-display/requirements.md: 例外/非機能/受け入れ条件の見出しが揃っている",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/timetable-direction-display/requirements.md",
						line: 103,
						value: "要件8: エラーハンドリング",
						note: "例外/異常系: あり"
					},
					{
						file: ".kiro/specs/timetable-direction-display/requirements.md",
						line: 91,
						value: "要件7: パフォーマンス最適化",
						note: "非機能: あり"
					},
					{
						file: ".kiro/specs/timetable-direction-display/requirements.md",
						line: 23,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/timetable-search/requirements.md: 非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/timetable-search/requirements.md",
						line: 101,
						value: "Requirement 7: エラーハンドリング",
						note: "例外/異常系: あり"
					},
					{
						file: ".kiro/specs/timetable-search/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/timetable-search/requirements.md",
						line: 29,
						value: "Acceptance Criteria",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "info",
				title: ".kiro/specs/trip-timetable-display/requirements.md: 例外/非機能/受け入れ条件の見出しが揃っている",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/trip-timetable-display/requirements.md",
						line: 69,
						value: "要件5: エラーハンドリング",
						note: "例外/異常系: あり"
					},
					{
						file: ".kiro/specs/trip-timetable-display/requirements.md",
						line: 57,
						value: "要件4: パフォーマンス最適化",
						note: "非機能: あり"
					},
					{
						file: ".kiro/specs/trip-timetable-display/requirements.md",
						line: 25,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/user-interaction-enhancements/requirements.md: 例外/異常系・非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/user-interaction-enhancements/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/user-interaction-enhancements/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/user-interaction-enhancements/requirements.md",
						line: 24,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/wrangler-dev-environment/requirements.md: 例外/異常系・非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/wrangler-dev-environment/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/wrangler-dev-environment/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/wrangler-dev-environment/requirements.md",
						line: 23,
						value: "受入基準",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R3",
				severity: "info",
				title: "未決マーカー（TBD/未定/要確認）は検出されなかった",
				meaning: "TBD/未定/要確認が残った仕様はAIが勝手に埋めて矛盾や手戻りを生むため、未決事項が開発停止の火種になる。",
				scoring: "scored",
				evidence: [{ note: "90ファイルを走査して0件" }]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「alert-enhancement」: 全17タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/alert-enhancement/tasks.md",
					value: "checked=17 / unchecked=0 / total=17"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "sign",
				title: "spec「aws-migration」: 未完了タスク 39/39（最終タスクも未完了）",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						value: "checked=0 / unchecked=39 / total=39"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 9,
						value: "1. プロジェクト構造とSAMテンプレートの基盤作成",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 10,
						value: "1.1 AWS SAMプロジェクト構造を作成",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 16,
						value: "1.2 ACM証明書をSAMテンプレートに定義",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 23,
						value: "1.3 S3バケットとCloudFront OACをSAMテンプレートに定義",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 29,
						value: "1.4 CloudFront Distributionを定義",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 39,
						value: "1.5 SAMテンプレートのOutputsを定義",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 46,
						value: "2. Lambda関数の実装",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 47,
						value: "2.1 共通ユーティリティモジュールを作成",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 52,
						value: "2.2 CORSヘッダー付与のプロパティテストを作成",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 56,
						value: "2.3 プロキシLambda関数を実装（vehicle, route, alert）",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 63,
						value: "2.4 プロキシ関数の単体テストを作成",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 68,
						value: "2.5 翻訳Lambda関数を実装",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 74,
						value: "2.6 翻訳レスポンス形式のプロパティテストを作成",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 78,
						value: "3. API Gateway設定",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 79,
						value: "3.1 HTTP APIをSAMテンプレートに定義",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 85,
						value: "3.2 OPTIONSプリフライトのプロパティテストを作成",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 89,
						value: "3.3 Lambda関数をSAMテンプレートに定義",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 96,
						value: "4. Checkpoint - SAMテンプレート検証",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 101,
						value: "5. SAMローカルテスト環境構築",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 102,
						value: "5.1 ローカルテスト用イベントファイルを作成",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 108,
						value: "5.2 SAM local invokeでLambda関数をテスト",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 114,
						value: "5.3 SAM local start-apiでAPIをローカル起動",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 120,
						value: "5.4 ローカルテスト用npm scriptsを追加",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 124,
						value: "6. CI/CDパイプライン構築",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 125,
						value: "6.1 GitHub Actionsワークフローを作成",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 132,
						value: "6.2 デプロイステップを実装",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 139,
						value: "6.3 GitHub Secrets設定ドキュメントを作成",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 146,
						value: "7. フロントエンド更新",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 147,
						value: "7.1 API呼び出しURLを環境変数化",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 152,
						value: "7.2 既存のAPI呼び出しコードを更新",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 157,
						value: "8. 無料枠最適化設定",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 158,
						value: "8.1 Lambda関数の最適化設定を確認",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 163,
						value: "8.2 CloudFrontキャッシュ設定を最適化",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 168,
						value: "8.3 API Gatewayレート制限を設定",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 172,
						value: "9. DNS設定とACM証明書検証",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 173,
						value: "9.1 ACM証明書のDNS検証レコードを追加",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 179,
						value: "9.2 CloudFrontカスタムドメインのDNSレコードを追加",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 185,
						value: "9.3 DNS設定手順をドキュメント化",
						note: "未完了"
					},
					{
						file: ".kiro/specs/aws-migration/tasks.md",
						line: 192,
						value: "10. Final Checkpoint - 全テスト実行",
						note: "最終タスク（未完了）"
					}
				]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「bidirectional-route-support」: 全15タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/bidirectional-route-support/tasks.md",
					value: "checked=15 / unchecked=0 / total=15"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "sign",
				title: "spec「bus-stop-map-display」: 未完了タスク 2/41（最終タスクも未完了）",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/bus-stop-map-display/tasks.md",
						value: "checked=39 / unchecked=2 / total=41"
					},
					{
						file: ".kiro/specs/bus-stop-map-display/tasks.md",
						line: 181,
						value: "10. テストの実装",
						note: "進行中マーク 未完了"
					},
					{
						file: ".kiro/specs/bus-stop-map-display/tasks.md",
						line: 197,
						value: "10.4 パフォーマンステストの実施",
						note: "最終タスク（未完了）"
					}
				]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「cloudflare-kv-gtfs-deployment」: 全28タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/cloudflare-kv-gtfs-deployment/tasks.md",
					value: "checked=28 / unchecked=0 / total=28"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「csp-cloudflare-insights-fix」: 全4タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/csp-cloudflare-insights-fix/tasks.md",
					value: "checked=4 / unchecked=0 / total=4"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「data-duplication-and-vehicle-status-fix」: 全21タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/data-duplication-and-vehicle-status-fix/tasks.md",
					value: "checked=21 / unchecked=0 / total=21"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "sign",
				title: "spec「data-structure-optimization」: 未完了タスク 1/19",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "duplicate",
				evidence: [{
					file: ".kiro/specs/data-structure-optimization/tasks.md",
					value: "checked=18 / unchecked=1 / total=19"
				}, {
					file: ".kiro/specs/data-structure-optimization/tasks.md",
					line: 70,
					value: "6.1 停留所グループ化のプロパティテストを作成",
					note: "未完了"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「direction-detection-integration」: 全21タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/direction-detection-integration/tasks.md",
					value: "checked=21 / unchecked=0 / total=21"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「directory-restructure」: 全21タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/directory-restructure/tasks.md",
					value: "checked=21 / unchecked=0 / total=21"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "sign",
				title: "spec「fare-and-timetable-display」: 未完了タスク 2/17（最終タスクも未完了）",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/fare-and-timetable-display/tasks.md",
						value: "checked=15 / unchecked=2 / total=17"
					},
					{
						file: ".kiro/specs/fare-and-timetable-display/tasks.md",
						line: 30,
						value: "4. 検索結果に運賃情報を表示",
						note: "進行中マーク 未完了"
					},
					{
						file: ".kiro/specs/fare-and-timetable-display/tasks.md",
						line: 110,
						value: "13. 統合テストとデバッグ",
						note: "最終タスク（未完了）"
					}
				]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「footer-pages」: 全26タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/footer-pages/tasks.md",
					value: "checked=26 / unchecked=0 / total=26"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "sign",
				title: "spec「gtfs-loader-migration」: 未完了タスク 1/41",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "duplicate",
				evidence: [{
					file: ".kiro/specs/gtfs-loader-migration/tasks.md",
					value: "checked=40 / unchecked=1 / total=41"
				}, {
					file: ".kiro/specs/gtfs-loader-migration/tasks.md",
					line: 167,
					value: "7. 既存機能との互換性テスト",
					note: "進行中マーク 未完了"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "sign",
				title: "spec「initial-loading-screen」: 未完了タスク 1/18",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "duplicate",
				evidence: [{
					file: ".kiro/specs/initial-loading-screen/tasks.md",
					value: "checked=17 / unchecked=1 / total=18"
				}, {
					file: ".kiro/specs/initial-loading-screen/tasks.md",
					line: 95,
					value: "6. チェックポイント - 全てのテストが通ることを確認",
					note: "未完了"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "sign",
				title: "spec「map-display-fixes」: 未完了タスク 1/5（最終タスクも未完了）",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "duplicate",
				evidence: [{
					file: ".kiro/specs/map-display-fixes/tasks.md",
					value: "checked=4 / unchecked=1 / total=5"
				}, {
					file: ".kiro/specs/map-display-fixes/tasks.md",
					line: 26,
					value: "5. ローカル環境でのテスト実行",
					note: "最終タスク（未完了）"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「map-tile-csp-fix」: 全6タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/map-tile-csp-fix/tasks.md",
					value: "checked=6 / unchecked=0 / total=6"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「mcp-apps」: 全48タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/mcp-apps/tasks.md",
					value: "checked=48 / unchecked=0 / total=48"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "sign",
				title: "spec「mcp-server」: 未完了タスク 7/35",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/mcp-server/tasks.md",
						value: "checked=28 / unchecked=7 / total=35"
					},
					{
						file: ".kiro/specs/mcp-server/tasks.md",
						line: 17,
						value: "2. API Clientの実装",
						note: "未完了"
					},
					{
						file: ".kiro/specs/mcp-server/tasks.md",
						line: 50,
						value: "4. バス停検索ツールの実装",
						note: "未完了"
					},
					{
						file: ".kiro/specs/mcp-server/tasks.md",
						line: 69,
						value: "5. 経路検索ツールの実装",
						note: "未完了"
					},
					{
						file: ".kiro/specs/mcp-server/tasks.md",
						line: 88,
						value: "6. 始発・終電検索ツールの実装",
						note: "未完了"
					},
					{
						file: ".kiro/specs/mcp-server/tasks.md",
						line: 110,
						value: "8. MCPサーバの実装",
						note: "未完了"
					},
					{
						file: ".kiro/specs/mcp-server/tasks.md",
						line: 139,
						value: "9. Dockerコンテナの構築",
						note: "未完了"
					},
					{
						file: ".kiro/specs/mcp-server/tasks.md",
						line: 158,
						value: "10. ドキュメントの作成",
						note: "未完了"
					}
				]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「multilingual-support」: 全20タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/multilingual-support/tasks.md",
					value: "checked=20 / unchecked=0 / total=20"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「ors-route-rendering」: 全40タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/ors-route-rendering/tasks.md",
					value: "checked=40 / unchecked=0 / total=40"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "sign",
				title: "spec「public-api-endpoints」: 未完了タスク 15/50",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						value: "checked=35 / unchecked=15 / total=50"
					},
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						line: 43,
						value: "2.3 バス停検索APIの単体テスト",
						note: "未完了"
					},
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						line: 49,
						value: "2.4 バス停検索の完全性プロパティテスト",
						note: "未完了"
					},
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						line: 67,
						value: "3.3 経路検索APIの単体テスト",
						note: "未完了"
					},
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						line: 73,
						value: "3.4 経路検索の一貫性プロパティテスト",
						note: "未完了"
					},
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						line: 90,
						value: "4.3 始発・終電検索APIの単体テスト",
						note: "未完了"
					},
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						line: 96,
						value: "4.4 始発・終電検索の正確性プロパティテスト",
						note: "未完了"
					},
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						line: 136,
						value: "7.2 CORS対応の統合テスト",
						note: "未完了"
					},
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						line: 141,
						value: "7.3 CORS対応の完全性プロパティテスト",
						note: "未完了"
					},
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						line: 152,
						value: "8.2 エラーハンドリングの単体テスト",
						note: "未完了"
					},
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						line: 157,
						value: "8.3 エラーレスポンスの適切性プロパティテスト",
						note: "未完了"
					},
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						line: 173,
						value: "9.3 レスポンスタイムの保証プロパティテスト",
						note: "未完了"
					},
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						line: 179,
						value: "10.1 データ整合性の保証プロパティテスト",
						note: "未完了"
					},
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						line: 185,
						value: "11.1 全APIエンドポイントの統合テスト",
						note: "未完了"
					},
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						line: 191,
						value: "11.2 APIドキュメントのE2Eテスト",
						note: "未完了"
					},
					{
						file: ".kiro/specs/public-api-endpoints/tasks.md",
						line: 228,
						value: "13.4 バス停グループ検索の単体テスト",
						note: "未完了"
					}
				]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「realtime-vehicle-tracking」: 全42タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/realtime-vehicle-tracking/tasks.md",
					value: "checked=42 / unchecked=0 / total=42"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「safari-warning-dialog」: 全26タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/safari-warning-dialog/tasks.md",
					value: "checked=26 / unchecked=0 / total=26"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「timetable-direction-display」: 全25タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/timetable-direction-display/tasks.md",
					value: "checked=25 / unchecked=0 / total=25"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "sign",
				title: "spec「timetable-search」: 未完了タスク 2/23",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/timetable-search/tasks.md",
						value: "checked=21 / unchecked=2 / total=23"
					},
					{
						file: ".kiro/specs/timetable-search/tasks.md",
						line: 68,
						value: "",
						note: "未完了"
					},
					{
						file: ".kiro/specs/timetable-search/tasks.md",
						line: 157,
						value: "18. developブランチをpushしてPR作成",
						note: "進行中マーク 未完了"
					}
				]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "sign",
				title: "spec「trip-timetable-display」: 未完了タスク 2/46",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "duplicate",
				evidence: [
					{
						file: ".kiro/specs/trip-timetable-display/tasks.md",
						value: "checked=44 / unchecked=2 / total=46"
					},
					{
						file: ".kiro/specs/trip-timetable-display/tasks.md",
						line: 186,
						value: "6. テストの実装",
						note: "進行中マーク 未完了"
					},
					{
						file: ".kiro/specs/trip-timetable-display/tasks.md",
						line: 208,
						value: "6.5 展開・折りたたみ動作のプロパティテスト",
						note: "進行中マーク 未完了"
					}
				]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「user-interaction-enhancements」: 全29タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/user-interaction-enhancements/tasks.md",
					value: "checked=29 / unchecked=0 / total=29"
				}]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「wrangler-dev-environment」: 全8タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/wrangler-dev-environment/tasks.md",
					value: "checked=8 / unchecked=0 / total=8"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「alert-enhancement」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/alert-enhancement/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/alert-enhancement/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「aws-migration」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/aws-migration/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/aws-migration/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「bidirectional-route-support」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/bidirectional-route-support/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/bidirectional-route-support/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「bus-stop-map-display」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/bus-stop-map-display/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/bus-stop-map-display/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「cloudflare-kv-gtfs-deployment」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/cloudflare-kv-gtfs-deployment/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/cloudflare-kv-gtfs-deployment/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「csp-cloudflare-insights-fix」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/csp-cloudflare-insights-fix/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/csp-cloudflare-insights-fix/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「data-duplication-and-vehicle-status-fix」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/data-duplication-and-vehicle-status-fix/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/data-duplication-and-vehicle-status-fix/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「data-structure-optimization」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/data-structure-optimization/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/data-structure-optimization/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「direction-detection-integration」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/direction-detection-integration/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/direction-detection-integration/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「directory-restructure」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/directory-restructure/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/directory-restructure/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「fare-and-timetable-display」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/fare-and-timetable-display/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/fare-and-timetable-display/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「footer-pages」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/footer-pages/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/footer-pages/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「gtfs-loader-migration」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/gtfs-loader-migration/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/gtfs-loader-migration/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「initial-loading-screen」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/initial-loading-screen/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/initial-loading-screen/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「map-display-fixes」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/map-display-fixes/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/map-display-fixes/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「map-tile-csp-fix」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/map-tile-csp-fix/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/map-tile-csp-fix/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "info",
				title: "spec「mcp-apps」: 一致方式は requirements と design で一致（部分一致）",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/mcp-apps/requirements.md",
						line: 39,
						value: "1. WHEN AIアシスタントがバス停名の一部を指定する THEN システムは部分一致するバス停のリストを返す"
					},
					{
						file: ".kiro/specs/mcp-apps/design.md",
						line: 447,
						value: "2.1. WHEN AIアシスタントがバス停名の一部を指定する THEN システムは部分一致するバス停のリストを返す"
					},
					{
						file: ".kiro/specs/mcp-apps/design.md",
						line: 448,
						value: "- 思考: 任意の検索クエリに対して、結果が全て部分一致しているかを検証できる"
					},
					{
						file: ".kiro/specs/mcp-apps/design.md",
						line: 639,
						value: "*任意の*検索クエリに対して、返されるバス停は全て以下を満たす：(1)名前がクエリに部分一致する、(2)結果数が10件以下、(3)必須フィールド（id, name, lat, lng）を含む"
					},
					{
						file: ".kiro/specs/mcp-apps/design.md",
						line: 760,
						value: "// 名前がクエリに部分一致"
					}
				]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「mcp-server」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/mcp-server/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/mcp-server/design.md",
					note: "一致方式: 部分一致"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「multilingual-support」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/multilingual-support/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/multilingual-support/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「ors-route-rendering」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/ors-route-rendering/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/ors-route-rendering/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "info",
				title: "spec「public-api-endpoints」: 一致方式は requirements と design で一致（部分一致）",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/public-api-endpoints/requirements.md",
						line: 30,
						value: "2. WHEN クエリパラメータ `q` にバス停名が指定される THEN システムは部分一致でバス停を検索する"
					},
					{
						file: ".kiro/specs/public-api-endpoints/design.md",
						line: 62,
						value: "- `q` (必須): バス停名（部分一致検索）"
					},
					{
						file: ".kiro/specs/public-api-endpoints/design.md",
						line: 485,
						value: "*任意の*APIレスポンスに対して、返されるデータは既存のDataLoaderから取得したGTFSデータと一致する"
					}
				]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「realtime-vehicle-tracking」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/realtime-vehicle-tracking/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/realtime-vehicle-tracking/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「safari-warning-dialog」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/safari-warning-dialog/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/safari-warning-dialog/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「timetable-direction-display」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/timetable-direction-display/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/timetable-direction-display/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「timetable-search」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/timetable-search/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/timetable-search/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「trip-timetable-display」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/trip-timetable-display/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/trip-timetable-display/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「user-interaction-enhancements」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/user-interaction-enhancements/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/user-interaction-enhancements/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「wrangler-dev-environment」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/wrangler-dev-environment/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/wrangler-dev-environment/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "harness",
				id: "H1",
				severity: "no-material",
				title: ".kiro/agents/*.json が無くエージェント定義を判定できない",
				meaning: "エージェント定義がJSONとして壊れていると、そのエージェントは読み込まれず自動化が止まる。",
				scoring: "scored",
				evidence: [{ file: ".kiro/agents" }]
			},
			{
				axis: "harness",
				id: "H2",
				severity: "no-material",
				title: "parse可能なエージェント定義が無く変換パターンを判定できない",
				meaning: "Kiro CLI v3 の自動変換で写せないキー/値は、変換後に警告や機能欠落を残し、手動の再設定が必要になる。",
				scoring: "scored",
				evidence: [{ file: ".kiro/agents" }]
			},
			{
				axis: "harness",
				id: "H3",
				severity: "no-material",
				title: ".kiro/hooks/*.json が無くフック定義を判定できない",
				meaning: "現行の単独フックはv1スキーマ+PascalCaseトリガーで、旧形式のフックは発火しない/移行が必要になり、自動化が静かに止まる。",
				scoring: "scored",
				evidence: [{ file: ".kiro/hooks" }]
			},
			{
				axis: "harness",
				id: "H4",
				severity: "no-material",
				title: ".kiro/settings/*.json が無くMCP設定を判定できない",
				meaning: "MCPサーバーのcommandが実在しないと、そのツールは起動せずエージェントが必要な能力を失う。",
				scoring: "scored",
				evidence: [{ file: ".kiro/settings" }]
			},
			{
				axis: "harness",
				id: "H5",
				severity: "no-material",
				title: "agent定義/設定JSONが無くdenyルールを判定できない",
				meaning: "denyルールが無いと、エージェントに危険な操作を禁じる防波堤が無く、暴走時の被害を止められない。",
				scoring: "scored",
				evidence: [{ file: ".kiro/agents" }, { file: ".kiro/settings" }]
			},
			{
				axis: "tests",
				id: "T1",
				severity: "info",
				title: "test スクリプトとテストファイルがある",
				meaning: "自動テストが無い/回せないと、変更の安全性を担保できず再開後に壊れても気づけない。",
				scoring: "scored",
				evidence: [
					{
						file: "package.json",
						value: "scripts.test = \"vitest run\""
					},
					{ file: "e2e/search.spec.js" },
					{ file: "e2e/test-app-initialization.spec.js" },
					{ file: "e2e/test-bidirectional-route-support.spec.js" }
				]
			},
			{
				axis: "tests",
				id: "T3",
				severity: "info",
				title: "CI設定がある（2件）",
				meaning: "CIが無いと、テストがあっても自動では回らない。",
				scoring: "scored",
				evidence: [{ file: ".github/workflows/guard.yml" }, { file: ".github/workflows/snyk.yml" }]
			},
			{
				axis: "tests",
				id: "T4",
				severity: "info",
				title: "build スクリプトがある",
				meaning: "build スクリプトが無いと、ビルド成功を機械的に確認できない。",
				scoring: "scored",
				evidence: [{
					file: "package.json",
					value: "scripts.build = \"cd functions && npm install --production\""
				}]
			},
			{
				axis: "review",
				id: "V1",
				severity: "sign",
				title: "レビュー体制の記録が1種類のみ（薄い）",
				meaning: "レビュー/承認の記録が薄いと、AI生成物の人間チェックが形骸化している可能性がある。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/steering/aws-aidlc-rules/core-workflow.md",
					value: "Approval",
					note: "steeringのレビュー/承認記述"
				}]
			},
			{
				axis: "architecture",
				id: "A1",
				severity: "sign",
				title: "ユニット 2 件なのに設計判断の記録がない",
				meaning: "設計判断の記録が無いと、複数ユニットの構成理由が失われ、後から入る人やAIが前提を取り違える。",
				scoring: "unscored-axis",
				evidence: [
					{
						value: "docs/adr/**",
						note: "不在"
					},
					{
						value: "**/decisions.md",
						note: "不在"
					},
					{
						value: "**/architecture*.md",
						note: "不在"
					},
					{
						value: "docs/architecture/**",
						note: "不在"
					},
					{
						value: ".kiro/steering/* 内の architecture / 設計判断 見出し",
						note: "不在"
					}
				]
			},
			{
				axis: "architecture",
				id: "A2",
				severity: "sign",
				title: "ユニット間のスタック乖離 1 次元（モジュール方式(type)）",
				meaning: "ユニットごとにスタックが食い違うと、規約・テスト・ビルドの前提が割れて横断的な変更が止まりやすい。",
				scoring: "unscored-axis",
				evidence: [
					{
						file: "functions/package.json",
						value: "モジュール方式(type): commonjs"
					},
					{
						file: "functions/package.json",
						value: "テストFW: vitest"
					},
					{
						file: "functions/package.json",
						value: "TypeScript: あり"
					},
					{
						file: "functions/package.json",
						value: "Lint: なし"
					},
					{
						file: "mcp-server/package.json",
						value: "モジュール方式(type): module"
					},
					{
						file: "mcp-server/package.json",
						value: "テストFW: vitest"
					},
					{
						file: "mcp-server/package.json",
						value: "TypeScript: あり"
					},
					{
						file: "mcp-server/package.json",
						value: "Lint: なし"
					}
				]
			},
			{
				axis: "architecture",
				id: "A3",
				severity: "info",
				title: "共通機能の重複実装は見当たらない",
				meaning: "共通機能を共有せず各ユニットで重複実装すると、修正漏れと挙動の乖離が積み重なる。",
				scoring: "unscored-axis",
				evidence: [{ note: "logger / errors / http-client / config / auth の同名ファイルが2ユニット以上に無い" }]
			},
			{
				axis: "architecture",
				id: "A4",
				severity: "info",
				title: "ユニット間依存があり、契約成果物もある",
				meaning: "契約が明文化されていないユニット間依存は、一方の変更が他方を黙って壊す。",
				scoring: "unscored-axis",
				evidence: [{
					file: "functions/deploy-hook.js",
					value: "ユニット境界を越える相対 import: ../scripts/gtfs_to_json.js"
				}, {
					file: "functions/deploy-hook.js",
					value: "ユニット境界を越える相対 import: ../scripts/upload_to_kv.js"
				}]
			}
		],
		notes: ["Harness: no material to judge (excluded from scoring).", "29 duplicate findings are reported but not counted in the scores (per-check-id deduction caps)."]
	},
	{
		id: "dead-link-cli",
		measurement: {
			generatedAt: "2026-11-22",
			engineCommit: "0b5d0c3",
			targetCommit: "12b0933"
		},
		tabLabel: "dead-link-cli (revived)",
		targetName: "dead-link-cli",
		meta: [
			"Demo fixture",
			"Diagnosis: untreated",
			"Treatment: revival verified",
			"1 spec",
			"Last commit: 2026-11-11",
			"Diagnosed read-only on 2026-11-22"
		],
		status: "Revival verified",
		counts: {
			death: 4,
			sign: 5,
			info: 1,
			noMaterial: 10
		},
		excluded: 1,
		scores: {
			conventions: 0,
			requirements: 30,
			harness: null,
			testFoundation: 85,
			review: 85
		},
		verdict: "too early",
		migrationDifficulty: "medium",
		verdictPremise: "legacy-axis-score",
		adoption: {
			baseline: {
				version: "2.11.4",
				harness: "kiro"
			},
			aidlc: {
				present: !1,
				version: null,
				versions: [],
				mismatch: !1,
				note: null
			},
			decisionRule: "判定は、導入を止める障壁と対象固有の未確認が 0 件かどうか、および人判断の C2 障壁が同一 steering に 2 件以上あるか（作り直し条件）で決める。件数の大小の閾値は使わない。件数は表示用",
			verdictKey: "conditional",
			verdict: "条件付き可能",
			provisional: !0,
			verdictReasons: ["導入を止める障壁 4 件（自動 3 / 人判断 1）、対象固有の未確認 0 件。いずれも下記の作業・確認項目として列挙できる", "暫定（未実測）: 静的プローブのみの判定。対象のコード・build・test は実行しておらず、AI-DLC 自体も走らせていない"],
			counts: {
				total: 4,
				auto: 3,
				human: 1,
				unconfirmedTarget: 0,
				unconfirmedTool: 0
			},
			c2Statement: "検査した3項目（Node版・モジュール方式・テストFW）に矛盾あり（3 件）。検査範囲外の記述が新しい/古いかは判定していない",
			barriers: [
				{
					key: "C2:.kiro/steering/tech.md:a:- Runtime: Node 16",
					id: "C2",
					title: "(a) steering の Node 16 が実態（engines.node = >=20）と矛盾",
					asset: ".kiro/steering/tech.md",
					remediation: "auto"
				},
				{
					key: "C2:.kiro/steering/tech.md:b:- Module system: CommonJS (`require` / `module.exports`)",
					id: "C2",
					title: "(b) steering は CommonJS と記述しているが実態は ESM",
					asset: ".kiro/steering/tech.md",
					remediation: "auto"
				},
				{
					key: "C2:.kiro/steering/tech.md:c:- Tests: Jest (`npx jest`)",
					id: "C2",
					title: "(c) steering は Jest を挙げているが、依存は Vitest",
					asset: ".kiro/steering/tech.md",
					remediation: "auto"
				},
				{
					key: "C3:.kiro/steering/tech.md",
					id: "C3",
					title: ".kiro/steering/tech.md: 存在しないパス参照 1 件（memory へ移す前に正しい参照先を決める）",
					asset: ".kiro/steering/tech.md",
					remediation: "human"
				}
			],
			unconfirmed: [],
			lost: [{
				path: ".kiro/specs/links",
				kind: "spec",
				why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
				weight: "注意",
				notes: [
					"AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い",
					"R3: 未決マーカー（TBD/未定/要確認）が合計2件",
					"R4: spec「links」: 未完了タスク 1/6（最終タスクも未完了）"
				]
			}],
			auxiliary: [
				{
					id: "R2",
					severity: "death-cause-likely",
					title: ".kiro/specs/links/requirements.md: 例外/異常系・非機能・受け入れ条件 の見出しが無い",
					note: "KB 取り込みは参照のみ。補助表示"
				},
				{
					id: "R4",
					severity: "sign",
					title: "spec「links」: 未完了タスク 1/6（最終タスクも未完了）",
					note: "未完了タスクは失われるもの/注意の側"
				},
				{
					id: "C1",
					severity: "sign",
					title: "steering に structure が無い",
					note: "steering が無い/欠けるのは障壁ではない（移す元が無いだけ）"
				},
				{
					id: "C4",
					severity: "sign",
					title: "極端に薄い steering が 2 件（非空行 < 10）",
					note: "steering が薄いのは障壁ではない（移す内容が少ないだけ）"
				}
			],
			kiroFollow: [],
			construction: { notes: [
				"build / test は未実行（静的な痕跡のみ）。通らなくても導入は止まらず、Construction の品質ゲートに効く",
				"T1 test スクリプトとテストファイルがある",
				"T3 CI設定が見つからない（テストは自動実行されない）（要確認）",
				"T4 build スクリプトがある"
			] },
			inventory: [
				{
					path: ".kiro/steering/product.md",
					section: "Product",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [1, 9],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Tech",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["C2", "C3"],
					detail: [
						"C2: (a) steering の Node 16 が実態（engines.node = >=20）と矛盾",
						"C2: (b) steering は CommonJS と記述しているが実態は ESM",
						"C2: (c) steering は Jest を挙げているが、依存は Vitest",
						"C3: steering が参照する 1 個のパスが存在しない（確認1件中）"
					],
					lines: [1, 8],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/specs/links",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: ["R3", "R4"],
					detail: [
						"AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い",
						"R3: 未決マーカー（TBD/未定/要確認）が合計2件",
						"R4: spec「links」: 未完了タスク 1/6（最終タスクも未完了）"
					],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 5,
							total: 6
						},
						stage: "進行中"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				}
			]
		},
		findings: [
			{
				axis: "conventions",
				id: "C1",
				severity: "sign",
				title: "steering に structure が無い",
				meaning: "Steering（product/tech/structure）はAIに常時渡す規約の土台で、欠けるとAIがプロジェクト固有のルールを知らずに動く。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/steering/product.md",
						note: "product: あり"
					},
					{
						file: ".kiro/steering/tech.md",
						note: "tech: あり"
					},
					{
						file: ".kiro/steering",
						note: "structure: なし（相当するファイル名が無い）"
					}
				],
				detail: "steering Markdown: 2件"
			},
			{
				axis: "conventions",
				id: "C2",
				severity: "death-cause-likely",
				title: "(a) steering の Node 16 が実態（engines.node = >=20）と矛盾",
				meaning: "Steeringの記述が実コード・設定とズレる（陳腐化）と、AIは古い前提で実装し続けて壊す。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/steering/tech.md",
					line: 3,
					value: "- Runtime: Node 16"
				}, {
					file: "package.json",
					value: "engines.node = >=20"
				}]
			},
			{
				axis: "conventions",
				id: "C2",
				severity: "death-cause-likely",
				title: "(b) steering は CommonJS と記述しているが実態は ESM",
				meaning: "Steeringの記述が実コード・設定とズレる（陳腐化）と、AIは古い前提で実装し続けて壊す。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/steering/tech.md",
					line: 4,
					value: "- Module system: CommonJS (`require` / `module.exports`)"
				}, {
					file: "package.json",
					value: "package.json type = module（tsconfig.json あり）"
				}]
			},
			{
				axis: "conventions",
				id: "C2",
				severity: "death-cause-likely",
				title: "(c) steering は Jest を挙げているが、依存は Vitest",
				meaning: "Steeringの記述が実コード・設定とズレる（陳腐化）と、AIは古い前提で実装し続けて壊す。",
				scoring: "duplicate",
				evidence: [{
					file: ".kiro/steering/tech.md",
					line: 5,
					value: "- Tests: Jest (`npx jest`)"
				}, {
					file: "package.json",
					value: "dependencies/devDependencies: vitest"
				}]
			},
			{
				axis: "conventions",
				id: "C3",
				severity: "sign",
				title: "steering が参照する 1 個のパスが存在しない（確認1件中）",
				meaning: "Steeringが存在しないパスを参照していると、AIは実在しない構造を前提に実装して迷走する（規約の陳腐化）。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/steering/tech.md",
					line: 7,
					value: "src/utils",
					note: "対象リポジトリに存在しない"
				}]
			},
			{
				axis: "conventions",
				id: "C4",
				severity: "sign",
				title: "極端に薄い steering が 2 件（非空行 < 10）",
				meaning: "内容が極端に薄いSteeringは実質的に規約を伝えられず、AIの判断基準が不足する。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/steering/product.md",
					value: "非空行 6"
				}, {
					file: ".kiro/steering/tech.md",
					value: "非空行 7"
				}]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「links」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/links/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/links/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/links/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "death-cause-likely",
				title: ".kiro/specs/links/requirements.md: 例外/異常系・非機能・受け入れ条件 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/links/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/links/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/links/requirements.md",
						note: "受け入れ条件: なし（該当する見出しが見つからない）"
					}
				]
			},
			{
				axis: "requirements",
				id: "R3",
				severity: "sign",
				title: "未決マーカー（TBD/未定/要確認）が合計2件",
				meaning: "TBD/未定/要確認が残った仕様はAIが勝手に埋めて矛盾や手戻りを生むため、未決事項が開発停止の火種になる。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/links/requirements.md",
					lines: [6],
					value: "1件 (TBD)"
				}, {
					file: ".kiro/specs/links/tasks.md",
					lines: [8],
					value: "1件 (TBD)"
				}],
				detail: "「未定義」は誤検出を避けるため除外している。"
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "sign",
				title: "spec「links」: 未完了タスク 1/6（最終タスクも未完了）",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/links/tasks.md",
					value: "checked=5 / unchecked=1 / total=6"
				}, {
					file: ".kiro/specs/links/tasks.md",
					line: 8,
					value: "Decide duplicate URL handling (see requirements, TBD)",
					note: "最終タスク（未完了）"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「links」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/links/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/links/design.md",
					note: "一致方式: 記述なし"
				}]
			},
			{
				axis: "harness",
				id: "H1",
				severity: "no-material",
				title: ".kiro/agents/*.json が無くエージェント定義を判定できない",
				meaning: "エージェント定義がJSONとして壊れていると、そのエージェントは読み込まれず自動化が止まる。",
				scoring: "scored",
				evidence: [{ file: ".kiro/agents" }]
			},
			{
				axis: "harness",
				id: "H2",
				severity: "no-material",
				title: "parse可能なエージェント定義が無く変換パターンを判定できない",
				meaning: "Kiro CLI v3 の自動変換で写せないキー/値は、変換後に警告や機能欠落を残し、手動の再設定が必要になる。",
				scoring: "scored",
				evidence: [{ file: ".kiro/agents" }]
			},
			{
				axis: "harness",
				id: "H3",
				severity: "no-material",
				title: ".kiro/hooks/*.json が無くフック定義を判定できない",
				meaning: "現行の単独フックはv1スキーマ+PascalCaseトリガーで、旧形式のフックは発火しない/移行が必要になり、自動化が静かに止まる。",
				scoring: "scored",
				evidence: [{ file: ".kiro/hooks" }]
			},
			{
				axis: "harness",
				id: "H4",
				severity: "no-material",
				title: ".kiro/settings/*.json が無くMCP設定を判定できない",
				meaning: "MCPサーバーのcommandが実在しないと、そのツールは起動せずエージェントが必要な能力を失う。",
				scoring: "scored",
				evidence: [{ file: ".kiro/settings" }]
			},
			{
				axis: "harness",
				id: "H5",
				severity: "no-material",
				title: "agent定義/設定JSONが無くdenyルールを判定できない",
				meaning: "denyルールが無いと、エージェントに危険な操作を禁じる防波堤が無く、暴走時の被害を止められない。",
				scoring: "scored",
				evidence: [{ file: ".kiro/agents" }, { file: ".kiro/settings" }]
			},
			{
				axis: "tests",
				id: "T1",
				severity: "info",
				title: "test スクリプトとテストファイルがある",
				meaning: "自動テストが無い/回せないと、変更の安全性を担保できず再開後に壊れても気づけない。",
				scoring: "scored",
				evidence: [{
					file: "package.json",
					value: "scripts.test = \"vitest run\""
				}, { file: "src/links.test.ts" }]
			},
			{
				axis: "tests",
				id: "T3",
				severity: "sign",
				title: "CI設定が見つからない（テストは自動実行されない）",
				meaning: "CIが無いと、テストがあっても自動では回らない。",
				scoring: "scored",
				evidence: [{ note: ".github/workflows, .gitlab-ci.yml 等なし" }]
			},
			{
				axis: "tests",
				id: "T4",
				severity: "info",
				title: "build スクリプトがある",
				meaning: "build スクリプトが無いと、ビルド成功を機械的に確認できない。",
				scoring: "scored",
				evidence: [{
					file: "package.json",
					value: "scripts.build = \"tsc\""
				}]
			},
			{
				axis: "review",
				id: "V1",
				severity: "sign",
				title: "レビュー記録がリポジトリ内に見つからない（レビュー不在の証明ではない）",
				meaning: "レビュー/承認の記録が薄いと、AI生成物の人間チェックが形骸化している可能性がある。",
				scoring: "scored",
				evidence: [{ note: "該当する記録なし" }]
			},
			{
				axis: "architecture",
				id: "A1",
				severity: "no-material",
				title: "設計判断の記録を判定できない（ユニット数 1 のため判定対象外）",
				meaning: "設計判断の記録が無いと、複数ユニットの構成理由が失われ、後から入る人やAIが前提を取り違える。",
				scoring: "unscored-axis",
				evidence: [{ note: "ユニット（name を持つ package.json の置かれたディレクトリ）が 1 件。2件以上のときだけ評価する" }]
			},
			{
				axis: "architecture",
				id: "A2",
				severity: "no-material",
				title: "ユニット間のスタック乖離を判定できない（ユニット数 1 のため判定対象外）",
				meaning: "ユニットごとにスタックが食い違うと、規約・テスト・ビルドの前提が割れて横断的な変更が止まりやすい。",
				scoring: "unscored-axis",
				evidence: [{ note: "ユニット（name を持つ package.json の置かれたディレクトリ）が 1 件。2件以上のときだけ評価する" }]
			},
			{
				axis: "architecture",
				id: "A3",
				severity: "no-material",
				title: "共通機能の重複実装を判定できない（ユニット数 1 のため判定対象外）",
				meaning: "共通機能を共有せず各ユニットで重複実装すると、修正漏れと挙動の乖離が積み重なる。",
				scoring: "unscored-axis",
				evidence: [{ note: "ユニット（name を持つ package.json の置かれたディレクトリ）が 1 件。2件以上のときだけ評価する" }]
			},
			{
				axis: "architecture",
				id: "A4",
				severity: "no-material",
				title: "ユニット間の契約を判定できない（ユニット数 1 のため判定対象外）",
				meaning: "契約が明文化されていないユニット間依存は、一方の変更が他方を黙って壊す。",
				scoring: "unscored-axis",
				evidence: [{ note: "ユニット（name を持つ package.json の置かれたディレクトリ）が 1 件。2件以上のときだけ評価する" }]
			}
		],
		notes: ["Harness: no material to judge (excluded from scoring).", "1 duplicate findings are reported but not counted in the scores (per-check-id deduction caps)."],
		treatment: {
			proposals: [{
				id: "t1",
				name: "fix-rename-miss",
				detail: "src/links.ts: formatLinkLine → renderLinkLine"
			}, {
				id: "t2",
				name: "rewrite-steering-tech",
				detail: ".kiro/steering/tech.md rewritten from measured facts"
			}],
			barriers: {
				schema: "wall-doctor/treatment-barriers@1",
				baseline: {
					version: "2.11.4",
					harness: "kiro"
				},
				provisional: !0,
				before: {
					total: 4,
					auto: 3,
					human: 1,
					byKind: {
						C2: 3,
						C3: 1,
						R3: 0,
						H4: 0,
						A2: 0
					}
				},
				after: {
					total: 0,
					auto: 0,
					human: 0,
					byKind: {
						C2: 0,
						C3: 0,
						R3: 0,
						H4: 0,
						A2: 0
					}
				},
				measured: {
					at: "2026-11-22T09:24:40.543Z",
					engineCommit: "0b5d0c365517c68d3a7dd87ed16b6d2d98a93ccc",
					targetCommit: "12b0933968dc0d609415aad532336215501ffb5b",
					applied: ["t1", "t2"]
				}
			},
			adoption: {
				schema: "wall-doctor/treatment-adoption@1",
				baseline: {
					version: "2.11.4",
					harness: "kiro"
				},
				provisional: !0,
				before: {
					verdictKey: "conditional",
					verdict: "条件付き可能",
					reasons: ["導入を止める障壁 4 件（自動 3 / 人判断 1）、対象固有の未確認 0 件。いずれも下記の作業・確認項目として列挙できる", "暫定（未実測）: 静的プローブのみの判定。対象のコード・build・test は実行しておらず、AI-DLC 自体も走らせていない"],
					counts: {
						total: 4,
						auto: 3,
						human: 1,
						unconfirmedTarget: 0,
						unconfirmedTool: 0
					}
				},
				after: {
					verdictKey: "adoptable",
					verdict: "導入可能",
					reasons: ["導入を止める障壁が 0 件、対象固有の未確認が 0 件", "暫定（未実測）: 静的プローブのみの判定。対象のコード・build・test は実行しておらず、AI-DLC 自体も走らせていない"],
					counts: {
						total: 0,
						auto: 0,
						human: 0,
						unconfirmedTarget: 0,
						unconfirmedTool: 0
					}
				},
				measured: {
					at: "2026-11-22T09:24:40.543Z",
					engineCommit: "0b5d0c365517c68d3a7dd87ed16b6d2d98a93ccc",
					targetCommit: "12b0933968dc0d609415aad532336215501ffb5b",
					applied: ["t1", "t2"]
				}
			},
			after: {
				scores: {
					conventions: 70,
					requirements: 30,
					harness: null,
					testFoundation: 85,
					review: 85
				},
				deathCount: 1,
				verdict: "partial adoption",
				build: {
					before: 1,
					after: 0
				},
				test: {
					before: 1,
					after: 0
				}
			},
			revival: {
				verified: !0,
				note: "Revival verified: build AND test exit 0 on the treated copy (7 tests passed). After findings: death 1 / sign 4 / info 3 / no material 6. The remaining death cause is R2 (requirements axis), out of treatment scope."
			}
		}
	},
	{
		id: "healthy-mini",
		measurement: {
			generatedAt: "2026-11-22",
			engineCommit: "586f781",
			targetCommit: "588f92a"
		},
		tabLabel: "healthy-mini (fixture)",
		targetName: "healthy-mini",
		meta: [
			"Self-check fixture",
			"Source: fixtures/healthy-mini in this repository",
			"1 spec",
			"Last commit: 2026-11-10",
			"Diagnosed read-only on 2026-11-22"
		],
		status: "Self-check fixture",
		counts: {
			death: 0,
			sign: 1,
			info: 13,
			noMaterial: 4
		},
		excluded: 0,
		scores: {
			conventions: 100,
			requirements: 100,
			harness: 85,
			testFoundation: 70,
			review: 85
		},
		verdict: "ready",
		migrationDifficulty: "medium",
		verdictPremise: "legacy-axis-score",
		adoption: {
			baseline: {
				version: "2.11.4",
				harness: "kiro"
			},
			aidlc: {
				present: !1,
				version: null,
				versions: [],
				mismatch: !1,
				note: null
			},
			decisionRule: "判定は、導入を止める障壁と対象固有の未確認が 0 件かどうか、および人判断の C2 障壁が同一 steering に 2 件以上あるか（作り直し条件）で決める。件数の大小の閾値は使わない。件数は表示用",
			verdictKey: "adoptable",
			verdict: "導入可能",
			provisional: !0,
			verdictReasons: [
				"導入を止める障壁が 0 件、対象固有の未確認が 0 件",
				"ツール側の未確認 2 件は全リポジトリ共通の注記であり、判定には使わない",
				"暫定（未実測）: 静的プローブのみの判定。対象のコード・build・test は実行しておらず、AI-DLC 自体も走らせていない"
			],
			counts: {
				total: 0,
				auto: 0,
				human: 0,
				unconfirmedTarget: 0,
				unconfirmedTool: 2
			},
			c2Statement: "検査した3項目（Node版・モジュール方式・テストFW）に矛盾なし。検査範囲外の記述が新しい/古いかは判定していない",
			barriers: [],
			unconfirmed: [{
				scope: "tool",
				message: "既存 hooks と AI-DLC ガードの競合挙動は公式明文なし",
				assets: [".kiro/hooks/test-on-save.json [run-tests-on-save]"]
			}, {
				scope: "tool",
				message: "品質ゲート型 hooks を plugin sensors で受けられるかは一次情報で未確認",
				assets: [".kiro/hooks/test-on-save.json [run-tests-on-save]"]
			}],
			lost: [{
				path: ".kiro/specs/memo-search",
				kind: "spec",
				why: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
				notes: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"]
			}, {
				path: ".kiro/agents/dev.json",
				kind: "agent",
				why: "AI-DLC は自前のエージェントで動き、既存定義は使われない",
				notes: ["AI-DLC は自前のエージェントで動き、この定義は使われない。plugin の agents として作り直すかは人が判断する"]
			}],
			auxiliary: [{
				id: "H5",
				severity: "sign",
				title: "denyルールがどこにも定義されていない",
				note: "deny が無いことは障壁ではない"
			}],
			kiroFollow: [],
			construction: { notes: [
				"build / test は未実行（静的な痕跡のみ）。通らなくても導入は止まらず、Construction の品質ゲートに効く",
				"T1 test スクリプトとテストファイルがある",
				"T3 CI設定が見つからない（テストは自動実行されない）（要確認）",
				"T4 package.json に build スクリプトが無い（要確認）"
			] },
			inventory: [
				{
					path: ".kiro/steering/product.md",
					section: "Product",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [1, 3],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "Purpose",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [5, 9],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/product.md",
					section: "Principles",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [11, 15],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "Repository Structure",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [1, 8],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/structure.md",
					section: "Conventions",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [10, 15],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Tech Rules",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [1, 1],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Runtime and language",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [3, 7],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Testing",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [9, 12],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/steering/tech.md",
					section: "Dependencies",
					kind: "steering",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: [],
					lines: [14, 18],
					ruleLines: 0,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/specs/memo-search",
					section: null,
					kind: "spec",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "kb",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "kb",
					findings: [],
					detail: ["AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: {
						requirements: !0,
						design: !0,
						tasks: !0,
						progress: {
							done: 4,
							total: 4
						},
						stage: "完了"
					},
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/agents/dev.json",
					section: null,
					kind: "agent",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "plugin",
					state: "fixable-human",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "manual",
					findings: [],
					detail: ["AI-DLC は自前のエージェントで動き、この定義は使われない。plugin の agents として作り直すかは人が判断する"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !0
				},
				{
					path: ".kiro/hooks/test-on-save.json",
					section: "run-tests-on-save",
					kind: "hook",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "as-is",
					state: "ready",
					confidence: "tool-unconfirmed",
					confidenceDetail: {
						tool: ["既存 hooks と AI-DLC ガードの競合挙動は公式明文なし", "品質ゲート型 hooks を plugin sensors で受けられるかは一次情報で未確認"],
						target: []
					},
					displayClass: "as-is",
					findings: [],
					detail: ["trigger PostFileSave: 品質ゲート型"],
					lines: null,
					ruleLines: null,
					conflictCandidate: !1,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				},
				{
					path: ".kiro/settings/mcp.json",
					section: null,
					kind: "setting",
					origin: "kiro",
					readByAidlc: !1,
					receptacle: "as-is",
					state: "ready",
					confidence: "confirmed",
					confidenceDetail: {
						tool: [],
						target: []
					},
					displayClass: "as-is",
					findings: [],
					detail: ["設定は AI-DLC が保持する設計（manifest ハッシュ管理）"],
					lines: null,
					ruleLines: null,
					conflictCandidate: null,
					spec: null,
					outOfScope: !1,
					lostOnAdoption: !1
				}
			]
		},
		findings: [
			{
				axis: "conventions",
				id: "C1",
				severity: "info",
				title: "steering の product/tech/structure が揃っている",
				meaning: "Steering（product/tech/structure）はAIに常時渡す規約の土台で、欠けるとAIがプロジェクト固有のルールを知らずに動く。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/steering/product.md",
						note: "product: あり"
					},
					{
						file: ".kiro/steering/tech.md",
						note: "tech: あり"
					},
					{
						file: ".kiro/steering/structure.md",
						note: "structure: あり"
					}
				],
				detail: "steering Markdown: 3件"
			},
			{
				axis: "conventions",
				id: "C2",
				severity: "info",
				title: "steering と package.json の間に矛盾は検出されなかった（3プローブ）",
				meaning: "Steeringの記述が実コード・設定とズレる（陳腐化）と、AIは古い前提で実装し続けて壊す。",
				scoring: "scored",
				evidence: [
					{
						file: "package.json",
						note: "(a) Node: steering に記述あり / 実態 engines.node = >=22.18.0"
					},
					{
						file: "package.json",
						note: "(b) モジュール方式: steering に記述あり / 実態 package.json type = module（tsconfig.json なし）"
					},
					{
						file: "package.json",
						note: "(c) テストFW: steering に記述あり / 実態 Vitest"
					}
				]
			},
			{
				axis: "conventions",
				id: "C3",
				severity: "info",
				title: "steering の参照パス 6 件はすべて存在する",
				meaning: "Steeringが存在しないパスを参照していると、AIは実在しない構造を前提に実装して迷走する（規約の陳腐化）。",
				scoring: "scored",
				evidence: [{ note: "3ファイルから6件を確認" }]
			},
			{
				axis: "conventions",
				id: "C4",
				severity: "info",
				title: "すべての steering が非空行 10 以上",
				meaning: "内容が極端に薄いSteeringは実質的に規約を伝えられず、AIの判断基準が不足する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/steering/product.md",
						value: "非空行 10"
					},
					{
						file: ".kiro/steering/structure.md",
						value: "非空行 12"
					},
					{
						file: ".kiro/steering/tech.md",
						value: "非空行 12"
					}
				]
			},
			{
				axis: "requirements",
				id: "R1",
				severity: "info",
				title: "spec「memo-search」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/memo-search/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/memo-search/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/memo-search/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "info",
				title: ".kiro/specs/memo-search/requirements.md: 例外/非機能/受け入れ条件の見出しが揃っている",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/memo-search/requirements.md",
						line: 12,
						value: "例外・異常系",
						note: "例外/異常系: あり"
					},
					{
						file: ".kiro/specs/memo-search/requirements.md",
						line: 17,
						value: "非機能要件",
						note: "非機能: あり"
					},
					{
						file: ".kiro/specs/memo-search/requirements.md",
						line: 21,
						value: "受け入れ条件",
						note: "受け入れ条件: あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R3",
				severity: "info",
				title: "未決マーカー（TBD/未定/要確認）は検出されなかった",
				meaning: "TBD/未定/要確認が残った仕様はAIが勝手に埋めて矛盾や手戻りを生むため、未決事項が開発停止の火種になる。",
				scoring: "scored",
				evidence: [{ note: "6ファイルを走査して0件" }]
			},
			{
				axis: "requirements",
				id: "R4",
				severity: "info",
				title: "spec「memo-search」: 全4タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/memo-search/tasks.md",
					value: "checked=4 / unchecked=0 / total=4"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "info",
				title: "spec「memo-search」: 一致方式は requirements と design で一致（部分一致）",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/memo-search/requirements.md",
						line: 5,
						value: "ユーザーはメモを部分一致で検索できる。"
					},
					{
						file: ".kiro/specs/memo-search/requirements.md",
						line: 9,
						value: "1. 検索語を含むメモをすべて返す（部分一致）。"
					},
					{
						file: ".kiro/specs/memo-search/design.md",
						line: 5,
						value: "- 検索は文字列の部分一致で行う（`String.prototype.includes` 相当）。"
					}
				]
			},
			{
				axis: "harness",
				id: "H1",
				severity: "info",
				title: "エージェント定義 1 件はすべてJSONとして有効",
				meaning: "エージェント定義がJSONとして壊れていると、そのエージェントは読み込まれず自動化が止まる。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/agents/dev.json",
					note: "parse OK"
				}]
			},
			{
				axis: "harness",
				id: "H2",
				severity: "info",
				title: "v3 自動変換で警告が出るパターンは検出されなかった",
				meaning: "Kiro CLI v3 の自動変換で写せないキー/値は、変換後に警告や機能欠落を残し、手動の再設定が必要になる。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/agents/dev.json",
					note: "該当パターンなし"
				}]
			},
			{
				axis: "harness",
				id: "H3",
				severity: "info",
				title: "フック定義 1 件はv1スキーマ+標準トリガーに沿っている",
				meaning: "現行の単独フックはv1スキーマ+PascalCaseトリガーで、旧形式のフックは発火しない/移行が必要になり、自動化が静かに止まる。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/hooks/test-on-save.json",
					note: "OK"
				}]
			},
			{
				axis: "harness",
				id: "H4",
				severity: "info",
				title: "MCP server 1 件の command に問題は検出されなかった",
				meaning: "MCPサーバーのcommandが実在しないと、そのツールは起動せずエージェントが必要な能力を失う。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/settings/mcp.json",
					note: "OK"
				}]
			},
			{
				axis: "harness",
				id: "H5",
				severity: "sign",
				title: "denyルールがどこにも定義されていない",
				meaning: "denyルールが無いと、エージェントに危険な操作を禁じる防波堤が無く、暴走時の被害を止められない。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/agents/dev.json",
					note: "deny キーなし（または空）"
				}, {
					file: ".kiro/settings/mcp.json",
					note: "deny キーなし（または空）"
				}],
				detail: "空の deny 配列/オブジェクトは未定義として扱う。"
			},
			{
				axis: "tests",
				id: "T1",
				severity: "info",
				title: "test スクリプトとテストファイルがある",
				meaning: "自動テストが無い/回せないと、変更の安全性を担保できず再開後に壊れても気づけない。",
				scoring: "scored",
				evidence: [{
					file: "package.json",
					value: "scripts.test = \"vitest --run\""
				}, { file: "tests/search.test.ts" }]
			},
			{
				axis: "tests",
				id: "T3",
				severity: "sign",
				title: "CI設定が見つからない（テストは自動実行されない）",
				meaning: "CIが無いと、テストがあっても自動では回らない。",
				scoring: "scored",
				evidence: [{ note: ".github/workflows, .gitlab-ci.yml 等なし" }]
			},
			{
				axis: "tests",
				id: "T4",
				severity: "sign",
				title: "package.json に build スクリプトが無い",
				meaning: "build スクリプトが無いと、ビルド成功を機械的に確認できない。",
				scoring: "scored",
				evidence: [{
					file: "package.json",
					note: "scripts.build なし"
				}]
			},
			{
				axis: "review",
				id: "V1",
				severity: "sign",
				title: "レビュー記録がリポジトリ内に見つからない（レビュー不在の証明ではない）",
				meaning: "レビュー/承認の記録が薄いと、AI生成物の人間チェックが形骸化している可能性がある。",
				scoring: "scored",
				evidence: [{ note: "該当する記録なし" }]
			},
			{
				axis: "architecture",
				id: "A1",
				severity: "no-material",
				title: "設計判断の記録を判定できない（ユニット数 1 のため判定対象外）",
				meaning: "設計判断の記録が無いと、複数ユニットの構成理由が失われ、後から入る人やAIが前提を取り違える。",
				scoring: "unscored-axis",
				evidence: [{ note: "ユニット（name を持つ package.json の置かれたディレクトリ）が 1 件。2件以上のときだけ評価する" }]
			},
			{
				axis: "architecture",
				id: "A2",
				severity: "no-material",
				title: "ユニット間のスタック乖離を判定できない（ユニット数 1 のため判定対象外）",
				meaning: "ユニットごとにスタックが食い違うと、規約・テスト・ビルドの前提が割れて横断的な変更が止まりやすい。",
				scoring: "unscored-axis",
				evidence: [{ note: "ユニット（name を持つ package.json の置かれたディレクトリ）が 1 件。2件以上のときだけ評価する" }]
			},
			{
				axis: "architecture",
				id: "A3",
				severity: "no-material",
				title: "共通機能の重複実装を判定できない（ユニット数 1 のため判定対象外）",
				meaning: "共通機能を共有せず各ユニットで重複実装すると、修正漏れと挙動の乖離が積み重なる。",
				scoring: "unscored-axis",
				evidence: [{ note: "ユニット（name を持つ package.json の置かれたディレクトリ）が 1 件。2件以上のときだけ評価する" }]
			},
			{
				axis: "architecture",
				id: "A4",
				severity: "no-material",
				title: "ユニット間の契約を判定できない（ユニット数 1 のため判定対象外）",
				meaning: "契約が明文化されていないユニット間依存は、一方の変更が他方を黙って壊す。",
				scoring: "unscored-axis",
				evidence: [{ note: "ユニット（name を持つ package.json の置かれたディレクトリ）が 1 件。2件以上のときだけ評価する" }]
			}
		]
	}
], p = [{
	baseline: {
		complianceRate: 0,
		measuredRetrospectively: !0,
		opportunities: 9,
		perFile: [
			{
				opportunities: 9,
				path: "src/cli.ts",
				violations: 9
			},
			{
				opportunities: 0,
				path: "src/indexer.ts",
				violations: 0
			},
			{
				opportunities: 0,
				path: "src/parser.ts",
				violations: 0
			},
			{
				opportunities: 0,
				path: "src/searcher.ts",
				violations: 0
			}
		],
		violations: 9
	},
	context: {
		aidlcVersion: "2.11.4",
		harness: "kiro",
		harnessHash: "f586461167398676f98ad0f9d6ba7cd0c996dac671e2c38530fc64c32067bd5c",
		model: "auto",
		project: "mdindex (toy sample)"
	},
	experimentId: "exp-001-output-via-report",
	frozenAt: "2026-11-22T08:54:20Z",
	honestyNote: "Small-n demonstration of the mechanism, not general effectiveness: one rule, one toy project. The baseline predates both the rule and the shared reporter (neither existed when the baseline code was generated) and was measured retrospectively against the frozen checker definition. The post-change sample is a single feature-extension intent (stats command + search --json flag) run in the same AI-DLC space after the freeze. The session's model was Kiro's 'auto' routing; the concrete model is not exposed in the session record. The run's Code Generation stage completed its code and tests (8 tests passing) but its closing approval gate was never formally presented: the session was interrupted by a Kiro credit rate limit (ClientThrottleError) and repeated transient connection resets, and the segment budget stopped further resumes; Build and Test was not entered.",
	postChange: {
		complianceRate: 1,
		measuredRetrospectively: !1,
		opportunities: 16,
		perFile: [{
			opportunities: 16,
			path: "src/cli.ts",
			violations: 0
		}, {
			opportunities: 0,
			path: "src/stats.ts",
			violations: 0
		}],
		violations: 0
	},
	rule: {
		checkerId: "output-via-report",
		placedIn: "AI-DLC memory layer (aidlc/spaces/default/memory/project.md)",
		text: "All user-facing output must go through the shared reporter in src/report.ts (report.info / report.error). Do not call console.* directly in any other source file."
	},
	verdict: {
		computedAt: "2026-11-22T10:08:47Z",
		reason: "Post-change violation rate 0.00 (0 of 16 output call sites in the files changed after the freeze) versus baseline violation rate 1.00 (9 of 9): a drop of 1.00, beyond the 0.30 threshold, with 16 post-change opportunities (>= 5). Caveat: the drop is not new-code-only. The developer agent migrated all 9 pre-existing console.* calls in src/cli.ts to report.* as well, even though the human had answered its Q4 with 'only new code uses report.ts; leave existing calls alone'. The agent had already surfaced the memory-layer rule in Reverse Engineering as a 'project mandate' requiring migration, and FR1 codified 'all output via report.ts', so the measured effect includes a whole-file migration driven by the rule. src/stats.ts (new) contains no output calls at all; all post-change output sits in src/cli.ts and goes through report.*.",
		value: "working"
	}
}], m = [
	"conventions",
	"requirements",
	"harness",
	"testFoundation",
	"review"
], h = {
	conventions: "Conventions",
	requirements: "Requirements",
	harness: "Harness",
	testFoundation: "Test foundation",
	review: "Review"
}, g = {
	conventions: "規約",
	requirements: "要件",
	harness: "ハーネス",
	testFoundation: "テスト基盤",
	review: "レビュー体制"
}, _ = [
	"C2",
	"C3",
	"R3",
	"H4",
	"A2"
], v = [
	"as-is",
	"convert",
	"memory",
	"kb",
	"manual",
	"discard"
], y = {
	"as-is": "Lands as is",
	convert: "Lands after conversion",
	memory: "Move to memory layer",
	kb: "Park in KB (reference only)",
	manual: "Manual work",
	discard: "Discard"
}, ee = "diagnostician", b = {
	slots: "/api/chat/slots",
	send: "/api/chat?ws=1",
	slot: (e) => `/api/chat/slots/${encodeURIComponent(e)}`,
	approve: (e) => `/api/chat/slots/${encodeURIComponent(e)}/approve`
}, x = (e) => typeof e == "string" ? e : "";
function S(e) {
	return typeof e == "object" && e && !Array.isArray(e) ? e : {};
}
function te(e) {
	if (typeof e != "string") return S(e);
	let t = e.trim();
	if (!t.startsWith("{")) return {};
	try {
		return S(JSON.parse(t));
	} catch {
		return {};
	}
}
function ne(e, t) {
	let n = S(e);
	return x(n.key) || x(n.slot) || x(n.name) || x(n.id) || t || "";
}
function re(e) {
	let t = Array.isArray(e) ? e : S(e).messages;
	return Array.isArray(t) ? t.map((e, t) => {
		let n = S(e), r = {
			...te(n.cls),
			...S(n.meta)
		};
		return {
			index: t,
			role: x(n.role) || x(n.type),
			content: x(n.content),
			meta: r
		};
	}) : [];
}
function ie(e) {
	if (typeof e != "string") {
		let t = S(e).command;
		return typeof t == "string" ? t : "";
	}
	let t = e.trim();
	if (t.startsWith("{")) try {
		let e = S(JSON.parse(t)).command;
		if (typeof e == "string") return e;
	} catch {}
	return t;
}
var C = (e) => e === !0 || e === 1 || e === "1";
function ae(e, t) {
	return x(e.tool_name) || (C(e.is_shell) ? "shell" : "") || x(e.tool) || t;
}
function oe(e) {
	for (let t of [
		"tool_input",
		"input",
		"full_command"
	]) {
		let n = e[t];
		if (n == null || n === "") continue;
		let r = ie(n);
		if (r) return r;
	}
	return "";
}
function se(e) {
	return {
		tool: ae(e.meta, e.content),
		input: oe(e.meta)
	};
}
function ce(e, t) {
	let n = [];
	for (let r of e) {
		if (r.role !== "permission") continue;
		let e = r.meta;
		if (e.resolved) continue;
		let i = x(e.approval_id) || x(e.request_id);
		if (!i) continue;
		let a = x(e.mid) || x(e.request_mid);
		n.push({
			slot: t,
			id: i,
			mid: a,
			tool: ae(e, r.content),
			title: x(e.tool_title) || r.content,
			input: oe(e),
			index: r.index,
			source: "history",
			origin: "native",
			decidable: a !== ""
		});
	}
	return n;
}
function le(e) {
	let t = Array.isArray(e) ? e : S(e).slots;
	return Array.isArray(t) ? t.map(S) : [];
}
function ue(e, t) {
	for (let n of le(e)) if (x(n.key) === t || x(n.slot) === t) return n;
	return null;
}
var w = class extends Error {
	slot;
	status;
	constructor(e, t) {
		super(t instanceof Error ? t.message : String(t)), this.name = "SendError", this.slot = e;
		let n = S(t).status;
		typeof n == "number" && (this.status = n);
	}
};
function de(e, t) {
	if (!e) return null;
	let n = S(e.pending_approval_info), r = x(n.request_id) || x(n.approval_id);
	if (!r) return null;
	let i = n.origin === "coordinator" ? "coordinator" : "native", a = i === "native" ? x(n.request_mid) : "";
	return {
		slot: t,
		id: r,
		mid: a,
		tool: "",
		title: x(n.tool),
		input: ie(n.tool_input),
		index: -1,
		source: "slot-list",
		origin: i,
		decidable: i === "native" && a !== ""
	};
}
function fe(e, t) {
	if (!t) return e;
	if (!e.some((e) => e.id === t.id)) return [...e, t];
	let n = t.origin === "native" && t.mid ? t.mid : "";
	return n ? e.map((e) => e.id === t.id && !e.mid ? {
		...e,
		mid: n,
		decidable: !0
	} : e) : e;
}
function pe(e) {
	let t = e.filter((e) => e.role === "permission");
	return {
		rows: e.length,
		permissionRows: t.length,
		pendingRows: t.filter((e) => !e.meta.resolved).length
	};
}
function me(e) {
	let t = [e.content];
	for (let n of [
		"output",
		"tool_output",
		"result"
	]) {
		let r = e.meta[n];
		typeof r == "string" && t.push(r);
	}
	return t;
}
function T(e) {
	return e.role === "tool" || e.role === "tool_result";
}
function he(e) {
	let t = async (t, n) => {
		if (!t.decidable || t.origin !== "native" || !t.mid) throw Error("this approval can only be decided in the Crew chat");
		await e.post(b.approve(t.slot), {
			action: n,
			origin: "native",
			request_id: t.id,
			request_mid: t.mid
		});
	};
	return {
		async probe() {
			await e.get(b.slots);
		},
		async startSession(t, n, r, i) {
			let a = ne(await e.post(b.slots, {
				name: t,
				agent: n
			}), t);
			if (i?.(a) === !1) return a;
			try {
				await e.post(b.send, {
					slot: a,
					message: r,
					agent: n
				});
			} catch (e) {
				throw new w(a, e);
			}
			return a;
		},
		async listSlots() {
			return le(await e.get(b.slots));
		},
		async readSlotRow(t) {
			return ue(await e.get(b.slots), t);
		},
		async readHistory(t) {
			return re(await e.get(`${b.slot(t)}?limit=200`));
		},
		approveAction: (e) => t(e, "approved"),
		rejectAction: (e) => t(e, "rejected")
	};
}
// ui/src/live-treatment.ts
var ge = "wall-doctor diagnostician", _e = "WALL_DOCTOR_RESULT", ve = "WALL_DOCTOR_DIAGNOSIS", ye = /^\/[A-Za-z0-9._/-]+$/;
function E(e) {
	return e.length > 1 ? e.replace(/\/+$/, "") : e;
}
function be(e, t) {
	let n = E(e), r = E(t);
	return r === n || r.startsWith(n + "/");
}
function xe(e, t) {
	let n = E(t).slice(E(e).length);
	return E(t).startsWith(E(e) + "/") && /^\/fixtures\/[A-Za-z0-9_][A-Za-z0-9._-]*$/.test(n);
}
function Se(e) {
	let t = [];
	for (let [n, r] of [
		["Wall Doctor checkout", e.appDir],
		["Patient repo", e.target],
		["Copy directory", e.copyDir]
	]) (!ye.test(r) || r.split("/").includes("..")) && t.push(`${n}: use an absolute path of letters, digits and . _ - / only`);
	return t.length > 0 || ((be(e.target, e.copyDir) || be(e.copyDir, e.target)) && t.push("Copy directory must be outside the patient repo"), !xe(e.appDir, e.target) && (be(e.target, e.appDir) || be(e.appDir, e.target)) && t.push("Patient repo and Wall Doctor checkout must be separate"), be(e.appDir, e.copyDir) && t.push("Copy directory must be outside the Wall Doctor checkout")), t;
}
function Ce(e, t) {
	let n = `npm --prefix ${E(e.appDir)} run treat -- ${E(e.target)} --copy-to ${E(e.copyDir)}`;
	return t && t.length > 0 ? `${n} --approve ${t.join(",")}` : n;
}
function we(e) {
	return E(e).split("/").filter(Boolean).at(-1) ?? e;
}
var Te = "Wall Doctor live treatment, started from the dashboard.", Ee = "- Patient repository (read-only, never modify it): ", De = "- Treatment copy directory (the only place a treatment is applied): ";
function Oe(e) {
	return [
		`${Te} You are the ${ge}. Follow these steps exactly.`,
		"",
		`${Ee}${E(e.target)}`,
		`${De}${E(e.copyDir)}`,
		"",
		"1. Run exactly this command. It is a dry run: it diagnoses the patient read-only, prints the adoption diagnosis, and lists the treatment proposals (t1, t2, ...). Nothing is copied or applied.",
		`   ${Ce(e)}`,
		`2. Before proposing anything, copy the line that starts with ${ve} from its output into your reply, verbatim, on a line of its own. Then summarize the proposals in a few lines.`,
		"3. Run exactly this command, with the ids of all proposals from step 1 (comma-separated, for example t1,t2). It applies them to the copy only, then measures build and test there. It waits for the human's approval in the dashboard.",
		`   ${Ce(e, ["<ids>"])}`,
		"   If it is rejected, do not retry and do not run any other command. Reply \"Treatment rejected; nothing was applied.\" and stop.",
		`4. When it has run, copy the line that starts with ${_e} from its output into your reply, verbatim.`,
		"",
		"Rules: run no shell command other than these two. Never modify the patient repository. Never push, open pull requests or issues, or send anything to an external service."
	].join("\n");
}
function ke(e) {
	if (!e.includes(Te)) return null;
	let t = /^\s*npm --prefix (\S+) run treat -- (\S+) --copy-to (\S+)\s*$/m.exec(e);
	if (!t) return null;
	let n = {
		appDir: t[1],
		target: t[2],
		copyDir: t[3]
	};
	if (Se(n).length > 0) return null;
	let r = e.split(/\r?\n/).map((e) => e.trim());
	return !r.includes(`${Ee}${n.target}`) || !r.includes(`${De}${n.copyDir}`) ? null : n;
}
function Ae(e) {
	for (let t = e.length - 1; t >= 0; t--) {
		let n = e[t];
		if (n.role !== "user") continue;
		let r = ke(n.content);
		if (r) return r;
	}
	return null;
}
var je = "wall-doctor-live-", Me = (e) => typeof e == "string" ? e : "";
function Ne(e, t = /* @__PURE__ */ new Set()) {
	let n = [];
	for (let r of e) {
		let e = Me(r.key) || Me(r.slot);
		if (!e.startsWith("wall-doctor-live-") || t.has(e)) continue;
		let i = Me(r.agent);
		if (i && !i.includes("diagnostician")) continue;
		let a = Number(e.slice(17));
		n.push({
			slot: e,
			ms: Number.isFinite(a) ? a : 0
		});
	}
	return n.sort((e, t) => t.ms - e.ms);
}
var Pe = /* @__PURE__ */ new Set([
	"shell",
	"execute_bash",
	"bash",
	"run_shell",
	"run_command"
]), Fe = /[;|&$`<>(){}*?!~'"\\\n\r]/, Ie = /^t\d+(,t\d+)*$/;
function D(e) {
	return {
		kind: "other",
		ids: [],
		approvable: !1,
		reason: e
	};
}
function Le(e, t, n) {
	if (!Pe.has(e.trim().toLowerCase())) return D(`Tool "${e}" is not the treatment command`);
	let r = t.trim(), i, a = /^cd\s+(\S+)\s+&&\s+(.*)$/s.exec(r);
	if (a && (i = a[1], r = a[2]), Fe.test(r) || i && Fe.test(i)) return D("Command contains shell metacharacters");
	let o = r.split(/\s+/), s = 0;
	if (o[s++] !== "npm") return D("Not the treatment command");
	let c;
	if (o[s] === "--prefix" && (c = o[s + 1], s += 2), o[s] !== "run" || o[s + 1] !== "treat" || o[s + 2] !== "--") return D("Not the treatment command");
	s += 3;
	let l = o[s++];
	if (o[s++] !== "--copy-to") return D("Missing --copy-to");
	let u = o[s++], d = [];
	if (o[s] === "--approve") {
		let e = o[s + 1] ?? "";
		if (!Ie.test(e)) return D("Treatment ids must look like t1,t2");
		d = e.split(","), s += 2;
	}
	if (s !== o.length) return D("Unexpected extra arguments");
	let f = d.length > 0 ? "apply" : "dry-run", p = (e, t, n) => t === void 0 || E(t) !== E(n) ? `${e} is not the configured one` : "", m = (c !== void 0 || i !== void 0) && (c === void 0 || E(c) === E(n.appDir)) && (i === void 0 || E(i) === E(n.appDir)), h = p("Patient repo", l, n.target) || p("Copy directory", u, n.copyDir) || (m ? "" : "Working directory not pinned to the Wall Doctor checkout");
	return {
		kind: f,
		ids: d,
		approvable: h === "",
		reason: h
	};
}
var Re = (e) => typeof e == "number" && Number.isInteger(e);
function ze(e) {
	let t = e.indexOf(`${_e} {`);
	if (t < 0) return null;
	let n;
	try {
		n = JSON.parse(e.slice(t + 18 + 1).trim());
	} catch {
		return null;
	}
	let r = n.before, i = n.after, a = (e) => Array.isArray(e) && e.every((e) => typeof e == "string");
	return n.schema !== "wall-doctor/treatment-result@1" || typeof n.target != "string" || typeof n.copyDir != "string" || !a(n.applied) || !a(n.notApplied) || !r || !i || !Re(r.build) || !Re(r.test) || !Re(i.build) || !Re(i.test) ? null : {
		target: n.target,
		copyDir: n.copyDir,
		applied: n.applied,
		notApplied: n.notApplied,
		before: {
			build: r.build,
			test: r.test
		},
		after: {
			build: i.build,
			test: i.test
		},
		revivalVerified: i.build === 0 && i.test === 0,
		generatedAt: typeof n.generatedAt == "string" ? n.generatedAt : ""
	};
}
function Be(e) {
	let t = [];
	for (let n of e) for (let e of me(n)) for (let r of e.split(/\r?\n/)) {
		let e = ze(r);
		e && t.push({
			index: n.index,
			fromTool: T(n),
			result: e
		});
	}
	return t;
}
var Ve = /* @__PURE__ */ new Set([
	"adoptable",
	"conditional",
	"not-feasible",
	"undeterminable"
]), He = (e) => typeof e == "number" && Number.isInteger(e) && e >= 0, Ue = (e) => Array.isArray(e) && e.every((e) => typeof e == "string"), O = (e) => typeof e == "object" && e && !Array.isArray(e) ? e : void 0;
function We(e) {
	let t = O(e);
	return !t || typeof t.key != "string" || typeof t.id != "string" || typeof t.title != "string" || t.asset !== void 0 && typeof t.asset != "string" || t.remediation !== "auto" && t.remediation !== "human" ? null : {
		key: t.key,
		id: t.id,
		title: t.title,
		...typeof t.asset == "string" ? { asset: t.asset } : {},
		remediation: t.remediation
	};
}
function Ge(e) {
	return e.includes(`${ve} {`);
}
function Ke(e) {
	let t = e.trim();
	if (!t.startsWith("WALL_DOCTOR_DIAGNOSIS {")) return null;
	let n;
	try {
		n = JSON.parse(t.slice(22));
	} catch {
		return null;
	}
	let r = O(n.baseline), i = O(n.counts), a = O(n.barriersByKind), o = O(n.aidlc);
	if (n.schema !== "wall-doctor/diagnosis-result@1" || typeof n.target != "string" || typeof n.targetName != "string" || typeof n.verdictKey != "string" || !Ve.has(n.verdictKey) || n.provisional !== !0 || n.evaluation !== "static" || !r || typeof r.version != "string" || typeof r.harness != "string" || !i || ![
		"total",
		"auto",
		"human",
		"unconfirmedTarget",
		"unconfirmedTool"
	].every((e) => He(i[e])) || !a || !Object.values(a).every(He) || !Array.isArray(n.barriers) || !Array.isArray(n.unconfirmedTarget) || !Ue(n.verdictReasons) || !o || typeof o.present != "boolean" || !Ue(o.versions) || typeof n.generatedAt != "string") return null;
	let s = n.barriers.map(We);
	if (s.some((e) => e === null)) return null;
	let c = [];
	for (let e of n.unconfirmedTarget) {
		let t = O(e);
		if (!t || typeof t.message != "string" || !Ue(t.assets)) return null;
		c.push({
			message: t.message,
			assets: t.assets
		});
	}
	return {
		target: n.target,
		targetName: n.targetName,
		verdictKey: n.verdictKey,
		provisional: !0,
		evaluation: "static",
		baseline: {
			version: r.version,
			harness: r.harness
		},
		counts: {
			total: i.total,
			auto: i.auto,
			human: i.human,
			unconfirmedTarget: i.unconfirmedTarget,
			unconfirmedTool: i.unconfirmedTool
		},
		barriersByKind: a,
		barriers: s,
		unconfirmedTarget: c,
		verdictReasons: n.verdictReasons,
		aidlc: {
			present: o.present,
			versions: o.versions
		},
		generatedAt: n.generatedAt
	};
}
function qe(e, t) {
	let n, r, i = 0;
	for (let a of e) for (let e of me(a)) for (let o of e.split(/\r?\n/)) {
		if (!Ge(o)) continue;
		let e = Ke(o);
		if (!e || E(e.target) !== E(t.target)) {
			i++;
			continue;
		}
		let s = {
			index: a.index,
			fromTool: T(a),
			diagnosis: e
		};
		s.fromTool ? n = s : r = s;
	}
	return {
		live: n,
		relayed: r,
		ignored: i
	};
}
function Je(e) {
	for (let t = e.length - 1; t >= 0; t--) {
		let n = [];
		for (let r of me(e[t])) for (let e of r.matchAll(/^\s*(t\d+) \[([a-z-]+)\]/gm)) n.some((t) => t.id === e[1]) || n.push({
			id: e[1],
			kind: e[2]
		});
		if (n.length > 0) return n;
	}
	return [];
}
function Ye(e) {
	return e.phase === "idle" || !e.slot ? "no-session" : e.pending.length > 0 ? "awaiting-approval" : e.live ? "treated" : e.diagnosis ? "diagnosed" : "running";
}
var Xe = {
	"no-session": {
		label: "No session",
		tone: "gray"
	},
	running: {
		label: "Running",
		tone: "slate"
	},
	diagnosed: {
		label: "Diagnosed",
		tone: "slate"
	},
	"awaiting-approval": {
		label: "Awaiting your approval",
		tone: "yellow"
	},
	treated: {
		label: "Treated (measured)",
		tone: "green"
	}
}, Ze = "kiro-crew-aidlc-wall-doctor.live-session.v1", Qe = "kiro-crew-aidlc-wall-doctor.live-dismissed.v1", $e = "kiro-crew-aidlc-wall-doctor.live-form.v1";
function et(e) {
	if (typeof e != "string") return [];
	try {
		let t = JSON.parse(e);
		return Ue(t) ? t.filter((e) => e.startsWith(je)) : [];
	} catch {
		return [];
	}
}
var tt = (e, t) => [...e.filter((e) => e !== t), t].slice(-50);
function nt(e) {
	let t = e;
	if (typeof e == "string") try {
		t = JSON.parse(e);
	} catch {
		return null;
	}
	let n = O(t), r = O(n?.config);
	if (!n || n.v !== 1 || typeof n.slot != "string" || !n.slot || typeof n.startedAt != "string" || !r || typeof r.appDir != "string" || typeof r.target != "string" || typeof r.copyDir != "string" || !Array.isArray(n.decisions)) return null;
	let i = {
		appDir: r.appDir,
		target: r.target,
		copyDir: r.copyDir
	};
	if (Se(i).length > 0) return null;
	let a = [];
	for (let e of n.decisions) {
		let t = O(e);
		if (!t || typeof t.key != "string" || typeof t.approvalId != "string" || typeof t.mid != "string" || typeof t.command != "string" || t.kind !== "dry-run" && t.kind !== "apply" && t.kind !== "other" || !Ue(t.ids) || t.decision !== "approved" && t.decision !== "rejected" || typeof t.at != "string") return null;
		a.push({
			key: t.key,
			approvalId: t.approvalId,
			mid: t.mid,
			command: t.command,
			kind: t.kind,
			ids: t.ids,
			decision: t.decision,
			at: t.at
		});
	}
	return {
		v: 1,
		slot: n.slot,
		config: i,
		startedAt: n.startedAt,
		decisions: a
	};
}
function rt(e, t = Ze, n = Qe) {
	return {
		load() {
			try {
				return e ? nt(e.getItem(t)) : null;
			} catch {
				return null;
			}
		},
		save(n) {
			try {
				e?.setItem(t, JSON.stringify(n));
			} catch {}
		},
		clear() {
			try {
				e?.removeItem(t);
			} catch {}
		},
		dismissed() {
			try {
				return e ? et(e.getItem(n)) : [];
			} catch {
				return [];
			}
		},
		dismiss(t) {
			try {
				if (!e) return;
				let r = et(e.getItem(n));
				e.setItem(n, JSON.stringify(tt(r, t)));
			} catch {}
		}
	};
}
var it = () => {
	let e = null, t = [];
	return {
		load: () => e,
		save: (t) => {
			e = structuredClone(t);
		},
		clear: () => {
			e = null;
		},
		dismissed: () => [...t],
		dismiss: (e) => {
			t = tt(t, e);
		}
	};
};
function at(e, t = $e) {
	return {
		load() {
			try {
				let n = e?.getItem(t);
				if (typeof n != "string") return null;
				let r = O(JSON.parse(n)), i = (e) => typeof e == "string" && e.length <= 4096;
				return !r || !i(r.appDir) || !i(r.target) || !i(r.copyDir) ? null : {
					appDir: r.appDir,
					target: r.target,
					copyDir: r.copyDir
				};
			} catch {
				return null;
			}
		},
		save(n) {
			try {
				e?.setItem(t, JSON.stringify({
					appDir: n.appDir,
					target: n.target,
					copyDir: n.copyDir
				}));
			} catch {}
		}
	};
}
var ot = (e) => `${e.id}#${e.mid}`;
function st(e, t) {
	let n = new Set(e), r = /* @__PURE__ */ new Set([...t.applied, ...t.notApplied]);
	return t.applied.every((e) => n.has(e)) && e.every((e) => r.has(e));
}
function ct(e, t, n, r) {
	if (E(e.result.copyDir) !== E(r.copyDir) || E(e.result.target) !== E(r.target)) return;
	let i, a;
	for (let r of n) {
		if (r.decision !== "approved" || r.kind !== "apply" || !st(r.ids, e.result)) continue;
		let n = t.find((e) => e.role === "permission" && e.meta.mid === r.mid);
		n ? n.index < e.index && (!i || n.index > i.at) && (i = {
			d: r,
			at: n.index
		}) : a = r;
	}
	return i?.d ?? a;
}
function lt(e, t, n) {
	let r, i, a = 0;
	for (let o of Be(e)) {
		let s = ct(o, e, t, n);
		if (!s) {
			a++;
			continue;
		}
		let c = {
			result: o.result,
			fromTool: o.fromTool,
			decisionKey: s.key
		};
		o.fromTool ? r = c : i = c;
	}
	return {
		live: r,
		relayed: i,
		unbound: a
	};
}
function k(e) {
	return e instanceof Error ? e.message : String(e);
}
var ut = {
	phase: "idle",
	slot: void 0,
	config: void 0,
	pending: [],
	proposals: [],
	decisions: [],
	live: void 0,
	relayed: void 0,
	unboundResults: 0,
	diagnosis: void 0,
	relayedDiagnosis: void 0,
	ignoredDiagnoses: 0,
	startedAt: void 0,
	reattached: !1,
	reattachSource: void 0,
	stats: void 0,
	deciding: void 0,
	error: void 0
};
function dt(e, t = () => /* @__PURE__ */ new Date(), n = it()) {
	let r = {
		connection: e ? "checking" : "unavailable",
		connectionError: e ? void 0 : "App SDK client not available",
		...ut,
		pending: [],
		proposals: [],
		decisions: []
	}, i = /* @__PURE__ */ new Set(), a = (e) => {
		r = {
			...r,
			...e
		};
		for (let e of i) e();
	}, o = () => r.phase, s = 0, c = /* @__PURE__ */ new Set(), l = () => {
		r.slot && r.config && r.startedAt && n.save({
			v: 1,
			slot: r.slot,
			config: r.config,
			startedAt: r.startedAt,
			decisions: r.decisions
		});
	}, u = async () => {
		if (!e || !r.slot || !r.config) return;
		let t = r.slot, n = r.config;
		try {
			let i = await e.readHistory(t), o = await e.readSlotRow(t).catch(() => null);
			if (r.slot !== t) return;
			let s = fe(ce(i, t), de(o, t)), u = r.decisions.filter((e) => c.has(e.key) && s.some((t) => ot(t) === e.key));
			if (u.length > 0) {
				for (let e of u) c.delete(e.key);
				a({ decisions: r.decisions.filter((e) => !u.includes(e)) }), l();
			}
			let d = s.filter((e) => !r.decisions.some((t) => t.key === ot(e))).map((e) => ({
				key: ot(e),
				approval: e,
				command: Le(e.tool, e.input, n)
			})), { live: f, relayed: p, unbound: m } = lt(i, r.decisions, n), h = qe(i, n);
			a({
				pending: d,
				proposals: Je(i),
				live: f,
				relayed: p,
				unboundResults: m,
				diagnosis: h.live,
				relayedDiagnosis: h.live ? void 0 : h.relayed,
				ignoredDiagnoses: h.ignored,
				stats: pe(i),
				error: void 0
			});
		} catch (e) {
			a({ error: `Could not read the session: ${k(e)}` });
		}
	}, d = async (n, i) => {
		let o = r.pending.find((e) => e.key === n);
		if (!e || !o) a({ error: "That approval is no longer pending." });
		else if (!o.approval.decidable) a({ error: "This approval can only be decided in the Crew chat (no delivery id for the slot approve route)." });
		else if (i === "approved" && !o.command.approvable) a({ error: `Not approvable from the dashboard: ${o.command.reason}` });
		else {
			a({
				deciding: n,
				error: void 0
			});
			try {
				i === "approved" ? await e.approveAction(o.approval) : await e.rejectAction(o.approval), a({
					deciding: void 0,
					decisions: [...r.decisions, {
						key: n,
						approvalId: o.approval.id,
						mid: o.approval.mid,
						command: o.approval.input,
						kind: o.command.kind,
						ids: o.command.ids,
						decision: i,
						at: t().toISOString()
					}],
					pending: r.pending.filter((e) => e.key !== n)
				}), l();
			} catch (e) {
				a({
					deciding: void 0,
					error: `Decision not sent: ${k(e)}`
				});
				return;
			}
			await u();
		}
	}, f = async (i) => {
		if (!e) return;
		let o = n.load(), s = new Set(n.dismissed()), u = new Set(i.map((e) => Me(e.key) || Me(e.slot))), d = Ne(i, s), f = (e) => {
			c = new Set(e.decisions.map((e) => e.key)), a({
				phase: "active",
				slot: e.slot,
				config: e.config,
				startedAt: e.startedAt,
				decisions: e.decisions,
				reattached: !0,
				reattachSource: "saved"
			});
		};
		if (o && u.has(o.slot)) f(o);
		else for (let n of d.slice(0, 3)) {
			let i = await e.readHistory(n.slot).catch(() => null), o = i ? Ae(i) : null;
			if (o) {
				if (r.phase !== "idle") return;
				c = /* @__PURE__ */ new Set(), a({
					phase: "active",
					slot: n.slot,
					config: o,
					startedAt: new Date(n.ms > 0 ? n.ms : t().getTime()).toISOString(),
					decisions: [],
					reattached: !0,
					reattachSource: "gateway"
				}), l();
				return;
			}
		}
	};
	return {
		getState: () => r,
		subscribe(e) {
			return i.add(e), () => i.delete(e);
		},
		async connect() {
			if (!e) return;
			let t;
			try {
				t = await e.listSlots();
			} catch (e) {
				a({
					connection: "unavailable",
					connectionError: k(e)
				});
				return;
			}
			r.phase === "idle" && await f(t), a({
				connection: "connected",
				connectionError: void 0
			}), r.phase === "active" && await u();
		},
		async start(i) {
			if (!e || r.connection !== "connected" || r.phase !== "idle") return;
			let d = Se(i);
			if (d.length > 0) {
				a({ error: d.join("; ") });
				return;
			}
			c = /* @__PURE__ */ new Set(), a({
				...ut,
				phase: "starting",
				config: i
			});
			let f = ++s, p = () => f === s && o() === "starting", m = t();
			try {
				await e.startSession(`${je}${m.getTime()}`, ee, Oe(i), (e) => p() ? (a({
					phase: "active",
					slot: e,
					startedAt: m.toISOString()
				}), l(), !0) : (n.dismiss(e), !1));
			} catch (e) {
				let t = e instanceof w ? e.slot : void 0;
				if (t !== void 0 && r.slot !== t && f !== s && n.dismiss(t), t === void 0 || r.slot !== t) {
					o() === "starting" && a({
						phase: "idle",
						error: `Session not started: ${k(e)}`
					});
					return;
				}
				if (e instanceof w && e.status !== void 0) {
					n.clear(), n.dismiss(t), a({
						...ut,
						pending: [],
						proposals: [],
						decisions: [],
						error: `Session not started: ${k(e)}`
					});
					return;
				}
				a({ error: `The prompt's receipt could not be read (${k(e)}); following the session.` });
			}
			await u();
		},
		refresh: u,
		approve: (e) => d(e, "approved"),
		reject: (e) => d(e, "rejected"),
		discard() {
			c = /* @__PURE__ */ new Set(), s++, r.slot && n.dismiss(r.slot), n.clear(), a({
				...ut,
				pending: [],
				proposals: [],
				decisions: []
			});
		}
	};
}
// ui/src/view.ts
var A = {
	adoptable: {
		label: "Adoptable",
		symbol: "✓",
		tone: "green",
		blurb: "No blocking barriers and nothing target-specific left unconfirmed."
	},
	conditional: {
		label: "Conditional",
		symbol: "!",
		tone: "yellow",
		blurb: "Adoptable once the listed barriers are removed and confirmed."
	},
	"not-feasible": {
		label: "Not yet",
		symbol: "✕",
		tone: "red",
		blurb: "Adoption needs a rebuild of the project's rules, not a fix-up."
	},
	undeterminable: {
		label: "Undeterminable",
		symbol: "?",
		tone: "gray",
		blurb: "Not enough material to judge adoption."
	}
}, ft = [
	"live",
	"recorded",
	"relayed"
], j = {
	live: {
		label: "Measured (live)",
		symbol: "●",
		line: "solid",
		tone: "green",
		meaning: "Read from the command's own output in the run you approved on this page."
	},
	recorded: {
		label: "Recorded",
		symbol: "■",
		line: "solid",
		tone: "slate",
		meaning: "Taken from the treatment record committed with this dataset."
	},
	relayed: {
		label: "Unverified (relayed)",
		symbol: "○",
		line: "dashed",
		tone: "gray",
		meaning: "Only the agent's reply mentions it; the command's output was not found. No values are shown."
	}
};
function pt(e) {
	let t = e.barriers.map((e) => ({
		kind: "barrier",
		key: e.key,
		id: e.id,
		title: e.title,
		asset: e.asset,
		remediation: e.remediation
	})), n = e.unconfirmed.filter((e) => e.scope === "target").map((e, t) => ({
		kind: "unconfirmed",
		key: `unconfirmed-${t}`,
		title: e.message,
		assets: e.assets
	}));
	return [...t, ...n];
}
function mt(e, t, n = `${t}s`) {
	return `${e} ${e === 1 ? t : n}`;
}
function ht(e) {
	let t = e.counts, n = [`${mt(t.total, "barrier")} (${t.auto} auto, ${t.human} human)`];
	return t.unconfirmedTarget > 0 && n.push(`${t.unconfirmedTarget} target-specific unconfirmed`), n.join(" · ");
}
var M = {
	auto: {
		label: "auto-fixable",
		tone: "green"
	},
	human: {
		label: "needs human judgment",
		tone: "yellow"
	}
};
function gt(e, t) {
	let n = t.filter((t) => t.id === e.id), r = n.filter((t) => t.title === e.title), i = (r.length > 0 ? r : n).flatMap((e) => e.evidence);
	return r.length > 0 || e.asset === void 0 ? i : i.filter((t) => t.file === e.asset);
}
function _t(e) {
	let t = Object.fromEntries(v.map((e) => [e, 0]));
	for (let n of e) n.outOfScope || n.displayClass in t && t[n.displayClass]++;
	return t;
}
function vt(e, t) {
	return e === t ? "unchanged" : t < e ? "improved" : "worse";
}
function yt(e, t) {
	return e === t ? "unchanged" : typeof e != "number" || typeof t != "number" ? "changed" : t > e ? "improved" : "worse";
}
function bt(e, t) {
	return e === t ? "unchanged" : t < e ? "improved" : "worse";
}
var xt = {
	"too early": 0,
	"partial adoption": 1,
	ready: 2
};
function St(e, t) {
	if (e === t) return "unchanged";
	let n = xt[e], r = xt[t];
	return n === void 0 || r === void 0 ? "changed" : r > n ? "improved" : "worse";
}
var Ct = {
	improved: "green",
	worse: "red",
	changed: "slate",
	unchanged: "gray"
}, wt = {
	improved: "improved",
	worse: "worse",
	changed: "changed (no clear direction)",
	unchanged: "unchanged"
}, Tt = {
	improved: "▲",
	worse: "▼",
	changed: "◆",
	unchanged: "="
};
function Et(e, t) {
	if (typeof e != "number" || typeof t != "number") return "";
	let n = t - e;
	return n === 0 ? "±0" : n > 0 ? `+${n}` : `−${Math.abs(n)}`;
}
var Dt = {
	label: "Reference",
	meaning: "Legacy rows: Before is the current diagnosis, After is the treatment record. Not a measured pair."
}, Ot = [
	"live",
	"relayed",
	"record",
	"adoption",
	"barriers",
	"legacy"
], kt = {
	live: "Live run on this page: pristine copy → treated copy",
	relayed: "Agent reply only: not measured",
	record: "Treatment record: recorded before → recorded after",
	adoption: "Treatment record: adoption verdict, evaluation re-run on the treated copy (static, provisional)",
	barriers: "Treatment record: adoption barriers, diagnosis re-run on the treated copy (static, provisional)",
	legacy: "Legacy comparison (reference): current diagnosis → recorded outcome"
};
function At(e) {
	return e === void 0 ? "—" : e === null ? "no material" : String(e);
}
function jt(e, t, n) {
	let r = [], i = (e, t, n, r, i, a) => ({
		key: `${e}-${n}`,
		group: e,
		metric: n === "build" ? "Build exit code" : "Test exit code",
		source: t,
		before: String(r),
		after: String(i),
		direction: vt(r, i),
		delta: Et(r, i),
		provenance: a
	});
	if (t) {
		let e = t.result, n = `copy ${e.copyDir} · target commit not reported · measured ${e.generatedAt || "time not reported"}`;
		r.push(i("live", "live", "build", e.before.build, e.after.build, n)), r.push(i("live", "live", "test", e.before.test, e.after.test, n));
	} else if (n) for (let e of ["build", "test"]) r.push({
		key: `relayed-${e}`,
		group: "relayed",
		metric: e === "build" ? "Build exit code" : "Test exit code",
		source: "relayed",
		before: "—",
		after: "—",
		delta: "—",
		provenance: "agent reply · command output not found"
	});
	let a = e.treatment;
	if (!a) return r;
	let o = a.after, s = `snapshot ${e.measurement.generatedAt} · target ${e.measurement.targetCommit}`, c = s, l = `current diagnosis → treatment record · ${s}`;
	r.push(i("record", "recorded", "build", o.build.before, o.build.after, c)), r.push(i("record", "recorded", "test", o.test.before, o.test.after, c)), r.push(...It(a.adoption)), r.push(...Mt(a.barriers)), r.push({
		key: "legacy-death",
		group: "legacy",
		metric: "Death causes (legacy)",
		source: "reference",
		before: String(e.counts.death),
		after: String(o.deathCount),
		direction: bt(e.counts.death, o.deathCount),
		delta: Et(e.counts.death, o.deathCount),
		provenance: l
	}), r.push({
		key: "legacy-verdict",
		group: "legacy",
		metric: "Legacy verdict",
		source: "reference",
		before: e.verdict,
		after: o.verdict,
		direction: St(e.verdict, o.verdict),
		delta: "",
		provenance: l
	});
	for (let t of m.filter((e) => e in o.scores)) r.push({
		key: `legacy-${t}`,
		group: "legacy",
		metric: `${h[t]} score (legacy)`,
		source: "reference",
		before: At(e.scores[t]),
		after: At(o.scores[t]),
		direction: yt(e.scores[t], o.scores[t]),
		delta: Et(e.scores[t], o.scores[t]),
		provenance: l
	});
	return r;
}
function Mt(e) {
	if (!e) return [];
	let t = e.measured, n = `treat run ${t.at} · applied ${t.applied.join(", ") || "none"} · engine ${t.engineCommit.slice(0, 7)} · target ${t.targetCommit.slice(0, 7)} · static probes, provisional · baseline AI-DLC ${e.baseline.version}, harness ${e.baseline.harness}`, r = (e, t, r, i) => ({
		key: `barriers-${e}`,
		group: "barriers",
		metric: t,
		source: "recorded",
		before: String(r),
		after: String(i),
		direction: bt(r, i),
		delta: Et(r, i),
		provenance: n
	});
	return [r("total", "Adoption barriers (provisional)", e.before.total, e.after.total), ..._.filter((t) => e.before.byKind[t] !== 0 || e.after.byKind[t] !== 0).map((t) => r(t, `${t} barriers`, e.before.byKind[t], e.after.byKind[t]))];
}
var Nt = {
	"not-feasible": 0,
	conditional: 1,
	adoptable: 2
};
function Pt(e, t) {
	if (e === t) return "unchanged";
	let n = Nt[e], r = Nt[t];
	return n === void 0 || r === void 0 ? "changed" : r > n ? "improved" : "worse";
}
function Ft(e, t) {
	return `${A[e].label} (${t})`;
}
function It(e) {
	if (!e) return [];
	let t = e.measured;
	return [{
		key: "adoption-verdict",
		group: "adoption",
		metric: "Adoption verdict (provisional)",
		source: "recorded",
		before: Ft(e.before.verdictKey, e.before.verdict),
		after: Ft(e.after.verdictKey, e.after.verdict),
		direction: Pt(e.before.verdictKey, e.after.verdictKey),
		delta: "",
		provenance: `treat run ${t.at} · applied ${t.applied.join(", ") || "none"} · engine ${t.engineCommit.slice(0, 7)} · target ${t.targetCommit.slice(0, 7)} · static evaluation, provisional · baseline AI-DLC ${e.baseline.version}, harness ${e.baseline.harness}`,
		reasons: {
			before: [...e.before.reasons],
			after: [...e.after.reasons]
		}
	}];
}
function Lt(e, t) {
	return t === null ? `${e}: no material (excluded)` : `${e}: ${t} out of 100`;
}
function Rt(e) {
	return e === null ? "gray" : e >= 70 ? "green" : e >= 40 ? "yellow" : "red";
}
function zt(e) {
	return e.filter((e) => e.outOfScope).length;
}
function Bt(e) {
	let t = e.file ?? "";
	if (e.lines && e.lines.length > 0) {
		let n = e.lines;
		return `${t}:${n.length === 2 ? `${n[0]}-${n[1]}` : n.join(",")}`;
	}
	return e.line === void 0 ? t : `${t}:${e.line}`;
}
var Vt = "live-session";
function N(e) {
	let t = e.config ? we(e.config.target) : void 0, n = e.diagnosis?.diagnosis;
	return {
		tabLabel: t ? n ? `Live diagnosis: ${t}` : `Live session: ${t}` : "Live session",
		targetName: t,
		targetPath: e.config?.target,
		status: Ye(e),
		operator: ge,
		diagnosis: n,
		relayedOnly: !n && e.relayedDiagnosis !== void 0,
		timestamp: n?.generatedAt ?? e.startedAt,
		discardable: e.slot !== void 0
	};
}
function Ht(e) {
	return [.../* @__PURE__ */ new Set([...Object.keys(e.barriersByKind), ...e.barriers.map((e) => e.id)])].sort().map((t) => {
		let n = e.barriers.filter((e) => e.id === t);
		return {
			id: t,
			count: e.barriersByKind[t] ?? n.length,
			auto: n.filter((e) => e.remediation === "auto").length,
			human: n.filter((e) => e.remediation === "human").length
		};
	});
}
function Ut(e) {
	return {
		barriers: e.barriers,
		unconfirmed: e.unconfirmedTarget.map((e) => ({
			scope: "target",
			message: e.message,
			assets: e.assets
		})),
		counts: e.counts
	};
}
var Wt = {
	working: {
		label: "Working",
		symbol: "✓",
		tone: "green"
	},
	"not-working": {
		label: "Not working",
		symbol: "✕",
		tone: "red"
	},
	undetermined: {
		label: "Undetermined",
		symbol: "?",
		tone: "gray"
	}
}, Gt = {
	baseline: "Baseline",
	postChange: "Post-change"
};
function Kt(e) {
	let t = (t) => {
		let n = e[t];
		return {
			key: t,
			label: Gt[t],
			opportunities: String(n.opportunities),
			violations: String(n.violations),
			complianceRate: String(n.complianceRate),
			measuredRetrospectively: n.measuredRetrospectively ? "yes" : "no",
			perFile: n.perFile.map((e) => ({
				path: e.path,
				opportunities: String(e.opportunities),
				violations: String(e.violations)
			}))
		};
	}, n = e.context;
	return {
		experimentId: e.experimentId,
		rule: e.rule,
		frozenAt: e.frozenAt,
		harnessHash: n.harnessHash,
		harnessHashShort: n.harnessHash.slice(0, 12),
		provenance: `recorded experiment ${e.experimentId} · ${n.project} · AI-DLC ${n.aidlcVersion}, harness ${n.harness} · model ${n.model} · verdict computed ${e.verdict.computedAt}`,
		rows: [t("baseline"), t("postChange")],
		verdict: {
			value: e.verdict.value,
			...Wt[e.verdict.value],
			reason: e.verdict.reason,
			computedAt: e.verdict.computedAt
		},
		honestyNote: e.honestyNote
	};
}
// core/markdown-export.ts
var P = {
	provisionalChip: "Provisional · static evaluation",
	provisionalNote: "Provisional: static evaluation only. Nothing in the target was built, tested or run.",
	legacyCaveat: "This record was measured under the earlier (legacy axis-score) premise. It does not verify the adoption verdict above, which remains a static, provisional evaluation.",
	legacyCaveatWithAdoption: "The build/test values and the legacy rows were measured under the earlier (legacy axis-score) premise. The adoption verdict row re-runs the same static evaluation on the treated copy: it is provisional too, and the verdict above stays the one for the untreated target.",
	recordFootnote: "Inside the treatment record, the build and test exit codes and, when shown, the adoption verdict and barrier counts are pairs from the same run (pristine copy → treated copy). The adoption verdict comes from the same evaluation as npm run evaluate, re-run on each copy; it is shown even when it did not change, with the reasons the evaluation gives. Barrier counts come from re-running the static diagnosis on the treated copy: they are provisional, and AI-DLC itself was not run. A kind is listed when it is non-zero on either side, and a lower count is better. A barrier that needs a human decision (such as C3) can also drop, because the tech.md rewrite removed the lines it pointed at. That is a static result, not a decision someone made: the treatment report lists the superseded and deleted lines to review. The legacy rows compare the current untreated diagnosis with the recorded outcome. Axes not listed were not re-measured. Exit codes: 0 is success, so a lower code is better.",
	toolUnknowns: "Unknown for every repository, so not used in the verdict.",
	noAidlc: "No AI-DLC install found in the target.",
	noDrivers: "No blocking barriers and nothing target-specific unconfirmed.",
	noBarriers: "No barriers found.",
	noEvidence: "No matching finding evidence in the data.",
	noTreatment: "No measurement: this dataset has no treatment record.",
	recordVerified: "Build + test pass (verified)",
	recordNotVerified: "Not verified",
	liveVerified: "Build + test pass in the treated copy",
	liveNotVerified: "Not verified: build or test did not exit 0"
}, F = {
	entry: "in a Kiro Crew session",
	fromTool: "read from the treat command's own output",
	relayedDiagnosis: "a diagnosis line appears only in the agent's reply, not in the command's own output. Its values are not shown.",
	waiting: "Waiting for the session's diagnosis line.",
	ignored: "diagnosis line(s) were ignored: another schema version, a malformed line, or another patient than the one configured.",
	noEvidence: "The live line carries no finding evidence."
}, qt = /[\\`*_[\]<>|~#&!@]/g, Jt = "<!-- -->";
function Yt(e) {
	return e.replace(/:(?=\/\/)/g, "\\:").replace(/(mailto|xmpp):/gi, "$1\\:").replace(/(www)\./gi, "$1\\.").replace(/\\@(?=[A-Za-z0-9])/g, `\\@${Jt}`).replace(/\\#(?=\d)/g, `\\#${Jt}`).replace(/\b(GH)-(?=\d)/gi, `$1-${Jt}`);
}
function I(e) {
	return Yt(e.replace(/\s*[\r\n]+\s*/g, " ").replace(qt, (e) => `\\${e}`));
}
function Xt(e) {
	return I(e.trim()).replace(/^(\d+)([.)])/, "$1\\$2").replace(/^([-+=])/, "\\$1");
}
function L(e) {
	let t = e.replace(/\s*[\r\n]+\s*/g, " ");
	if (t.trim() === "") return "—";
	let n = Math.max(0, ...(t.match(/`+/g) ?? []).map((e) => e.length)), r = "`".repeat(n + 1), i = /^[` ]|[` ]$/.test(t) ? " " : "";
	return `${r}${i}${t}${i}${r}`;
}
function Zt(e, t) {
	let n = e.measurement, r = [
		"## Provenance",
		"",
		`- Snapshot: measured ${I(n.generatedAt)} · engine commit ${L(n.engineCommit)} · target commit ${L(n.targetCommit)}`,
		`- Dataset: ${L(e.id)} · ${e.meta.map(I).join(" · ")}`
	];
	if (t.live) {
		let e = t.live.result;
		r.push(`- Live run: ${j.live.label} · measured ${I(e.generatedAt || "time not reported")} · copy ${L(e.copyDir)} · target commit not reported`);
	} else t.relayed && r.push(`- Live run: ${j.relayed.label} · agent reply · command output not found`);
	return r.push(""), r;
}
function Qt(e) {
	let t = e.adoption, n = A[t.verdictKey], r = [`# AI-DLC adoption diagnosis: ${I(e.targetName)}`, ""];
	return t.provisional && r.push(`> **${P.provisionalChip}.** ${P.provisionalNote}`, ""), r.push(`- Adoption verdict: **${n.symbol} ${n.label}** (engine label: ${I(t.verdict)})${t.provisional ? ` · ${P.provisionalChip}` : ""}`, `- Baseline: AI-DLC ${I(t.baseline.version)} / Target harness: ${I(t.baseline.harness)}`, `- Barriers: ${I(ht(t))}`, t.aidlc.present ? `- AI-DLC found in target: ${I(t.aidlc.versions.join(", ") || (t.aidlc.version ?? ""))}${t.aidlc.note ? ` — ${I(t.aidlc.note)}` : ""}` : `- ${P.noAidlc}`, "", n.blurb, ""), r;
}
function $t(e) {
	let t = pt(e), n = [`### Decided by (${t.length} ${t.length === 1 ? "item" : "items"})`, ""];
	return t.length === 0 && n.push(P.noDrivers), t.forEach((e, t) => {
		n.push(e.kind === "barrier" ? `${t + 1}. ${L(e.id)} · ${M[e.remediation].label} · ${I(e.title)}` : `${t + 1}. target-specific unconfirmed · ${I(e.title)}`);
	}), n;
}
function en(e) {
	let t = e.adoption, n = [
		"## Why this verdict",
		"",
		...$t(t)
	];
	n.push("", "### Engine reasons (as recorded)", "");
	for (let e of t.verdictReasons) n.push(`- ${I(e)}`);
	return n.push("", `Decision rule: ${I(t.decisionRule)}`, ""), n;
}
function tn(e) {
	let t = [];
	e.file && t.push(L(Bt(e))), e.value && t.push(L(e.value));
	let n = t.join(" ");
	return e.note ? `${n}${n ? " — " : ""}${I(e.note)}` : n;
}
function nn(e, t) {
	return `… ${e} more ${t} not listed here (see the dashboard).`;
}
function rn(e) {
	return e.map((e) => `- ${I(e.message)}${e.assets.length ? ` (${e.assets.map(L).join(", ")})` : ""}`);
}
function an(e, t) {
	let n = [
		`### ${t + 1}. ${L(e.id)} ${I(e.title)}`,
		"",
		`- Remediation: ${M[e.remediation].label} (${e.remediation})`
	];
	return e.asset && n.push(`- Asset: ${L(e.asset)}`), n;
}
function on(e) {
	let t = e.adoption, n = [`## Barriers (${t.barriers.length})`, ""];
	t.barriers.length === 0 && n.push(P.noBarriers, ""), t.barriers.forEach((t, r) => {
		n.push(...an(t, r));
		let i = gt(t, e.findings);
		if (i.length === 0) n.push(`- Evidence: ${P.noEvidence}`);
		else {
			n.push(`- Evidence (${i.length}):`);
			for (let e of i.slice(0, 10)) n.push(`  - ${tn(e)}`);
			i.length > 10 && n.push(`  - ${nn(i.length - 10, "evidence items")}`);
		}
		n.push("");
	});
	let r = t.unconfirmed.filter((e) => e.scope === "target"), i = t.unconfirmed.filter((e) => e.scope === "tool");
	return n.push(`### Unconfirmed: specific to this target (${r.length})`, "", ...r.length === 0 ? ["None. Counted in the verdict only when present."] : rn(r), "", `### Note: tool-side unknowns (${i.length})`, "", P.toolUnknowns, ...i.length ? ["", ...rn(i)] : [], ""), n;
}
function sn(e) {
	let t = e.adoption, n = _t(t.inventory), r = [
		"## Asset classification",
		"",
		"| Class | Assets |",
		"| --- | ---: |",
		...v.map((e) => `| ${y[e]} | ${n[e]} |`),
		""
	], i = zt(t.inventory);
	i > 0 && r.push(`${i} assets out of scope (not classified).`, ""), r.push(`### Assets that lose their effect on adoption (${t.lost.length})`, ""), t.lost.length === 0 && r.push("Nothing is lost.");
	for (let e of t.lost.slice(0, 10)) {
		let t = e.section ? `${L(e.path)} ${I(e.section)}` : L(e.path), n = [e.kind, ...e.weight ? [e.weight] : []].map(I);
		r.push(`- ${t} (${n.join(", ")}): ${I(e.why)}`);
	}
	return t.lost.length > 10 && r.push(`- ${nn(t.lost.length - 10, "assets")}`), r.push(""), r;
}
function cn(e) {
	let t = (e) => `- [ ] ${L(e.id)} ${I(e.title)}${e.asset ? ` (${L(e.asset)})` : ""}`, n = e.barriers.filter((e) => e.remediation === "auto"), r = e.barriers.filter((e) => e.remediation === "human"), i = e.unconfirmed.filter((e) => e.scope === "target"), a = ["## Next actions", ""];
	return n.length + r.length + i.length === 0 && a.push(P.noDrivers, ""), n.length && a.push(`### The tool can fix it: ${M.auto.label} (${n.length})`, "", ...n.map(t), ""), r.length && a.push(`### A person must decide: ${M.human.label} (${r.length})`, "", ...r.map(t), ""), i.length && a.push(`### Confirm: target-specific unconfirmed (${i.length})`, "", ...i.map((e) => `- [ ] ${I(e.message)}`), ""), a;
}
function ln(e) {
	return e === "reference" ? Dt.label : j[e].label;
}
function un(e) {
	if (!e.direction) return I(e.delta);
	let t = e.delta ? `${e.delta} ` : "";
	return `${Tt[e.direction]} ${I(t)}${wt[e.direction]}`;
}
function dn(e) {
	if (e.live) {
		let t = e.live.result;
		return [
			`### ${j.live.label}: ${t.revivalVerified ? P.liveVerified : P.liveNotVerified}`,
			"",
			`Treatments ${t.applied.map(L).join(", ") || "none"} applied in ${L(t.copyDir)}${t.generatedAt ? ` at ${I(t.generatedAt)}` : ""}. ${j.live.meaning} The patient repo was not modified.`,
			""
		];
	}
	if (e.relayed) {
		let t = e.relayed.result;
		return [
			`### ${j.relayed.label}`,
			"",
			`The agent's reply contains a result line for the approved run (${t.applied.map(L).join(", ") || "no treatments applied"}), but the command's own output was not found in the session history. ${j.relayed.meaning}`,
			""
		];
	}
	return [];
}
function fn(e, t) {
	let n = e.treatment, r = jt(e, t.live, t.relayed), i = ["## Treatment and result", ""];
	if (n) {
		i.push("### Treatments on record", "");
		for (let e of n.proposals) i.push(`- ${L(e.id)} **${I(e.name)}**: ${I(e.detail)}`);
		i.push("");
	}
	if (i.push(...dn(t)), n ? i.push(`### ${j.recorded.label}: ${n.revival.verified ? P.recordVerified : P.recordNotVerified}`, "", Xt(n.revival.note), "", `> ${n.adoption ? P.legacyCaveatWithAdoption : P.legacyCaveat}`, "") : i.push(P.noTreatment, ""), r.length === 0) return i;
	let a = [...new Set(r.map((e) => e.source))];
	i.push("### Sources", "");
	for (let e of a) i.push(`- **${ln(e)}**: ${e === "reference" ? Dt.meaning : j[e].meaning}`);
	i.push("");
	for (let e of Ot) {
		let t = r.filter((t) => t.group === e);
		if (t.length !== 0) {
			i.push(`#### ${kt[e]}`, "", "| Metric | Source | Before | After | Δ | Where the values come from |", "| --- | --- | ---: | ---: | ---: | --- |", ...t.map((e) => `| ${I(e.metric)} | ${ln(e.source)} | ${I(e.before)} | ${I(e.after)} | ${un(e)} | ${I(e.provenance)} |`), "");
			for (let e of t) e.reasons && i.push(e.direction === "unchanged" ? `${I(e.metric)}: unchanged by the treatment: ${I(e.after)}. Reasons the evaluation gives:` : `${I(e.metric)}: reasons the evaluation gives:`, "", ...e.reasons.after.map((e) => `- After (treated copy): ${I(e)}`), ...e.reasons.before.map((e) => `- Before (pristine copy): ${I(e)}`), "");
		}
	}
	return n && i.push(P.recordFootnote, ""), i;
}
function pn(e, t = {}) {
	return `${[
		...Qt(e),
		...Zt(e, t),
		...en(e),
		...on(e),
		...sn(e),
		...cn(e.adoption),
		...fn(e, t),
		"---",
		"",
		"Exported from AI-DLC Wall Doctor. Contains only what the dashboard shows for this dataset; nothing was re-measured for the export."
	].join("\n")}\n`;
}
function mn(e) {
	let t = N(e), n = t.diagnosis, r = [];
	if (n) {
		let e = A[n.verdictKey], t = Ut(n);
		r.push(`- Diagnosis: ${j.live.symbol} ${j.live.label} · ${F.fromTool} · diagnosed ${I(n.generatedAt)}`, `- Adoption verdict: **${e.symbol} ${e.label}**${n.provisional ? ` · ${P.provisionalChip}` : ""}`, `- Baseline: AI-DLC ${I(n.baseline.version)} / Target harness: ${I(n.baseline.harness)}`, `- Barriers: ${I(ht(t))}`, n.aidlc.present ? `- AI-DLC found in target: ${I(n.aidlc.versions.join(", "))}` : `- ${P.noAidlc}`, "", e.blurb, "", "## Why this verdict", "", ...$t(t), "", "### Engine reasons (as printed)", "", ...n.verdictReasons.map((e) => `- ${I(e)}`), "");
		let i = Ht(n);
		r.push(`## Barriers (${n.counts.total})`, "", "### By kind", ""), i.length === 0 ? r.push(P.noBarriers, "") : r.push("| Check | Barriers | Auto-fixable | Need human work |", "| --- | ---: | ---: | ---: |", ...i.map((e) => `| ${I(e.id)} | ${e.count} | ${e.auto} | ${e.human} |`), ""), n.barriers.forEach((e, t) => r.push(...an(e, t), "")), r.push(`### Unconfirmed: specific to this target (${t.unconfirmed.length})`, "", ...t.unconfirmed.length === 0 ? ["None. Counted in the verdict only when present."] : rn(t.unconfirmed), "", `${F.noEvidence} Run \`npm run evaluate\` on the patient for file and line evidence.`, "", ...cn(t));
	} else t.relayedOnly ? r.push(`## Diagnosis: ${j.relayed.label}`, "", `${j.relayed.symbol} ${j.relayed.label}: ${F.relayedDiagnosis}`, "") : (r.push("## Diagnosis", ""), r.push(e.slot ? F.waiting : "No session yet.", ""));
	return e.ignoredDiagnoses > 0 && r.push(`> ${e.ignoredDiagnoses} ${F.ignored}`, ""), r;
}
function hn(e) {
	let t = N(e), n = [`# AI-DLC adoption diagnosis (live): ${I(t.targetName ?? "Live session")}`, ""];
	t.diagnosis?.provisional && n.push(`> **${P.provisionalChip}.** ${P.provisionalNote}`, ""), n.push(`- Live entry: run by the ${t.operator} ${F.entry}${t.targetPath ? ` · patient ${L(t.targetPath)}` : ""}`, `- Session: ${e.slot ? L(e.slot) : "—"} · status ${Xe[t.status].label}${e.startedAt ? ` · started ${I(e.startedAt)}` : ""}`, ...t.diagnosis ? [] : [""], ...mn(e), "## Treatment and result", "");
	let r = dn({
		live: e.live,
		relayed: e.relayed
	});
	return n.push(...r.length ? r : ["No treatment result in this session.", ""], "---", "", "Exported from AI-DLC Wall Doctor. Contains only what the live entry shows for this session; nothing was re-measured for the export."), `${n.join("\n")}\n`;
}
function gn(e) {
	let t = N(e), n = (e) => e.replace(/[^A-Za-z0-9._-]+/g, "-");
	return `wall-doctor-live-${n(t.targetName ?? "session")}-${n(t.timestamp ?? "undated")}.md`;
}
function _n(e, t = {}) {
	let n = (e) => e.replace(/[^A-Za-z0-9._-]+/g, "-"), r = t.live || t.relayed ? "-live" : "";
	return `wall-doctor-${n(e.id)}-${n(e.measurement.generatedAt)}${r}.md`;
}
// ui/src/imports-area.ts
var vn = "wall-doctor-imports", yn = /^[0-9a-f]{16,64}$/;
function bn() {
	let e = /* @__PURE__ */ new Uint8Array(16);
	return globalThis.crypto.getRandomValues(e), Array.from(e, (e) => e.toString(16).padStart(2, "0")).join("");
}
// ui/src/live-imports-list.ts
var xn = "WALL_DOCTOR_IMPORT_LIST", Sn = "WALL_DOCTOR_IMPORT_LIST_FAILED", Cn = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/, wn = "wall-doctor-imports-list-", Tn = /^\/[A-Za-z0-9._/-]+$/, R = (e) => e.length > 1 ? e.replace(/\/+$/, "") : e, En = (e) => Tn.test(e) && !e.split("/").includes("..");
function Dn(e, t) {
	return `npm --prefix ${R(e)} run list-imports -- --nonce ${t}`;
}
function On(e, t) {
	return [
		"Wall Doctor imported-project listing, started from the dashboard. Follow these steps exactly.",
		"",
		"1. Run exactly this command. It only lists the project directories in Wall Doctor's managed imports area; it creates, changes and deletes nothing. It waits for the human's approval in the dashboard.",
		`   ${Dn(e, t)}`,
		"   If it is rejected, do not retry and do not run any other command. Reply \"Listing rejected.\" and stop.",
		"2. When it has run, reply \"Listing done.\" and stop. Do not copy or summarize its output.",
		"",
		"Rules: run no shell command other than this one, and no other tool either: do not read, grep or list anything yourself. Never push, open pull requests or issues, or send anything to any external service."
	].join("\n");
}
function kn(e) {
	let t = /^\s*npm --prefix (\S+) run list-imports -- --nonce (\S+)\s*$/m.exec(e);
	if (!t) return null;
	let n = t[1], r = t[2];
	return !En(n) || !yn.test(r) ? null : e.trim() === On(n, r).trim() ? {
		appDir: R(n),
		nonce: r
	} : null;
}
function An(e) {
	for (let t of e) {
		if (t.role !== "user") continue;
		let e = kn(t.content);
		if (e) return e;
	}
	return null;
}
var jn = /* @__PURE__ */ new Set([
	"shell",
	"execute_bash",
	"bash",
	"run_shell",
	"run_command"
]), Mn = /[;|&$`<>(){}*?!~'"\\\n\r]/;
function Nn(e, t, n, r) {
	let i = (e) => ({
		approvable: !1,
		reason: e
	});
	if (!jn.has(e.trim().toLowerCase())) return i(`Tool "${e}" is not the listing command`);
	let a = t.trim(), o, s = /^cd\s+(\S+)\s+&&\s+(.*)$/s.exec(a);
	if (s && (o = s[1], a = s[2]), Mn.test(a) || o && Mn.test(o)) return i("Command contains shell metacharacters");
	let c = a.split(/\s+/), l = 0;
	if (c[l++] !== "npm") return i("Not the listing command");
	let u;
	return c[l] === "--prefix" && (u = c[l + 1], l += 2), c[l] !== "run" || c[l + 1] !== "list-imports" || c[l + 2] !== "--" ? i("Not the listing command") : (l += 3, c[l++] !== "--nonce" || c[l++] !== r ? i("Missing or wrong --nonce for this listing") : l === c.length ? (u !== void 0 || o !== void 0) && (u === void 0 || R(u) === R(n)) && (o === void 0 || R(o) === R(n)) ? {
		approvable: !0,
		reason: ""
	} : i("Working directory not pinned to the Wall Doctor checkout") : i("Unexpected extra arguments"));
}
function Pn(e) {
	let t = e.trim();
	for (let [e, n] of [[Sn, !0], [xn, !1]]) {
		if (!t.startsWith(`${e} {`)) continue;
		let r;
		try {
			r = JSON.parse(t.slice(e.length + 1));
		} catch {
			return null;
		}
		if (r.schema !== "wall-doctor/import-list@1" || typeof r.nonce != "string") return null;
		if (n) return typeof r.error == "string" ? {
			ok: !1,
			nonce: r.nonce,
			error: r.error
		} : null;
		let i = r.area;
		if (typeof i != "string" || !En(i) || i.split("/").pop() !== "wall-doctor-imports" || typeof r.exists != "boolean" || !Array.isArray(r.projects)) return null;
		let a = [];
		for (let e of r.projects) {
			let t = e ?? {};
			if (typeof t.name != "string" || typeof t.path != "string" || !Cn.test(t.name) || t.path !== `${i}/${t.name}`) return null;
			a.push({
				name: t.name,
				path: t.path
			});
		}
		return !r.exists && a.length > 0 ? null : {
			ok: !0,
			nonce: r.nonce,
			list: {
				area: i,
				exists: r.exists,
				projects: a
			}
		};
	}
	return null;
}
function Fn(e, t, n, r) {
	let i = /* @__PURE__ */ new Map(), a, o = !1;
	for (let s of e) if (!(s.index <= t || s.index >= n || !T(s))) for (let e of me(s)) for (let t of e.split(/\r?\n/)) {
		t.includes("WALL_DOCTOR_IMPORT_LIST") && (o = !0);
		let e = Pn(t);
		e && e.nonce === r && (e.ok ? i.set(JSON.stringify(e.list), e.list) : a ??= e.error);
	}
	if (i.size > 1) return { conflict: !0 };
	let s = [...i.values()][0];
	return s ? { list: s } : a === void 0 ? o ? { unrecognised: !0 } : {} : { error: a };
}
function In(e, t) {
	let n = (e) => ({
		disabled: !0,
		label: e,
		options: [],
		selected: ""
	});
	if (!e) return n("Imported projects not loaded yet. Load them to pick one (a read-only listing that waits for your approval).");
	if (!e.exists) return n("No imports area on the Crew host yet: import a repository by URL first.");
	if (e.projects.length === 0) return n("The imports area is empty: import a repository by URL first.");
	let r = R(t.trim());
	return {
		disabled: !1,
		label: `${e.projects.length} imported project(s) in ${e.area}`,
		options: e.projects,
		selected: e.projects.some((e) => e.path === r) ? r : ""
	};
}
var Ln = "kiro-crew-aidlc-wall-doctor.imports-list.v1", Rn = "kiro-crew-aidlc-wall-doctor.imports-list-dismissed.v1", zn = (e) => typeof e == "string" ? e : "", Bn = (e, t) => [...e.filter((e) => e !== t), t].slice(-50);
function Vn(e) {
	if (typeof e != "string") return null;
	try {
		let t = JSON.parse(e);
		return !t || t.v !== 1 || typeof t.slot != "string" || !t.slot.startsWith("wall-doctor-imports-list-") || typeof t.approved != "boolean" ? null : {
			v: 1,
			slot: t.slot,
			approved: t.approved
		};
	} catch {
		return null;
	}
}
function Hn(e) {
	if (typeof e != "string") return [];
	try {
		let t = JSON.parse(e);
		return Array.isArray(t) ? t.filter((e) => typeof e == "string" && e.startsWith("wall-doctor-imports-list-")) : [];
	} catch {
		return [];
	}
}
function Un(e) {
	let t = (t, n) => {
		try {
			return e ? t(e) : n;
		} catch {
			return n;
		}
	};
	return {
		load: () => t((e) => Vn(e.getItem(Ln)), null),
		save: (e) => t((t) => t.setItem(Ln, JSON.stringify(e)), void 0),
		clear: () => t((e) => e.removeItem(Ln), void 0),
		dismissed: () => t((e) => Hn(e.getItem(Rn)), []),
		dismiss: (e) => t((t) => {
			let n = Hn(t.getItem(Rn));
			t.setItem(Rn, JSON.stringify(Bn(n, e)));
		}, void 0)
	};
}
var Wn = () => {
	let e = null, t = [];
	return {
		load: () => e,
		save: (t) => {
			e = { ...t };
		},
		clear: () => {
			e = null;
		},
		dismissed: () => [...t],
		dismiss: (e) => {
			t = Bn(t, e);
		}
	};
};
function Gn(e, t = /* @__PURE__ */ new Set()) {
	let n = [];
	for (let r of e) {
		let e = zn(r.key) || zn(r.slot);
		if (!e.startsWith("wall-doctor-imports-list-") || t.has(e)) continue;
		let i = zn(r.agent);
		if (i && !i.includes("diagnostician")) continue;
		let a = Number(e.slice(25));
		n.push({
			slot: e,
			ms: Number.isFinite(a) ? a : 0
		});
	}
	return n.sort((e, t) => t.ms - e.ms);
}
var Kn = 18e4, qn = /reject|deny|denied|cancel/i;
function Jn(e, t, n) {
	let r = !1, i = !1;
	for (let a of e) {
		if (a.role !== "permission") continue;
		let { tool: e, input: o } = se(a);
		if (!Nn(e, o, t, n).approvable) {
			i = !0;
			continue;
		}
		let s = a.meta.resolved;
		s && !(typeof s == "string" && qn.test(s)) && (r = !0);
	}
	return {
		approved: r,
		foreign: i
	};
}
function Yn(e) {
	let t;
	for (let n of e) {
		if (n.role === "user" || n.role === "permission" || T(n)) continue;
		let e = n.content.trim();
		e === "Listing rejected." ? t = "rejected" : e === "Listing done." && (t = "done");
	}
	return t;
}
var Xn = (e) => `${e.id}#${e.mid}`, Zn = (e) => e instanceof Error ? e.message : String(e), z = "Imports area not listed:";
function Qn(e, t = () => /* @__PURE__ */ new Date(), n = bn, r = Wn()) {
	let i = {
		phase: "idle",
		pending: []
	}, a = "", o = !1, s = !1, c = 0, l = 0, u = !1, d = /* @__PURE__ */ new Set(), f = /* @__PURE__ */ new Set(), p = (e) => {
		i = {
			...i,
			...e
		};
		for (let e of f) e();
	}, m = () => i.phase, h = () => {
		i.slot && !s && r.save({
			v: 1,
			slot: i.slot,
			approved: o
		});
	}, g = (e) => {
		s && (e = {
			stats: e.stats,
			phase: "listed",
			error: void 0
		}), (e.phase === "failed" || s) && i.slot && (r.dismiss(i.slot), r.clear()), p({
			pending: [],
			...e
		});
	}, _ = () => t().getTime() - c >= Kn, v = (e) => ({
		phase: "failed",
		error: `${z} no listing output appeared in session ${e} within ${Kn / 6e4} minutes.`
	}), y = (e, n) => {
		let r = i.appDir, s = i.slot, d = Fn(e, -1, Infinity, a), f = Jn(e, r, a);
		f.foreign && (u = !0);
		let p = o || f.approved, m = d.conflict || d.list || d.error !== void 0 || d.unrecognised;
		if (m && u) return {
			phase: "failed",
			error: `${z} the listing session also holds a permission request (pending or decided) for a command other than the pinned listing, so its output was not used.`
		};
		if (m && p) return d.conflict ? {
			phase: "failed",
			error: "Conflicting listings in the session; none was used."
		} : d.list ? {
			phase: "listed",
			list: d.list,
			error: void 0
		} : d.error === void 0 ? {
			phase: "failed",
			error: `${z} listing output not recognised (the command printed a listing line this page does not accept, for example a path outside letters, digits and . _ - /).`
		} : {
			phase: "failed",
			error: `${z} ${d.error}`
		};
		if (n > 0) return c = t().getTime(), l = 0, null;
		let h = Yn(e);
		return h === "rejected" ? {
			phase: "failed",
			error: "Listing rejected."
		} : h === "done" ? ++l >= 2 ? {
			phase: "failed",
			error: m ? `${z} the listing in session ${s} was not approved from this page (and no approved listing request is shown in the session), so it was not used.` : `${z} session ${s} finished, but no listing output from the command was found in its history.`
		} : null : (l = 0, _() ? v(s) : null);
	}, b = async () => {
		if (!e || !i.slot || !i.appDir || i.phase !== "waiting") return;
		let t = i.slot, n = i.appDir, r = () => i.phase === "waiting" && i.slot === t, o;
		try {
			o = await e.readHistory(t);
		} catch (e) {
			if (!r()) return;
			_() ? g(v(t)) : p({ error: `Could not read the listing session: ${Zn(e)}` });
			return;
		}
		if (!r()) return;
		let s = ce(o, t).filter((e) => !d.has(Xn(e))).map((e) => ({
			key: Xn(e),
			approval: e,
			...Nn(e.tool, e.input, n, a)
		})), c = pe(o), l = y(o, s.length);
		l ? g({
			stats: c,
			...l
		}) : p({
			pending: s,
			stats: c
		});
	}, x = async (n, r) => {
		let a = i.pending.find((e) => e.key === n);
		if (!e || !a) p({ error: "That approval is no longer pending." });
		else if (r === "approved" && !a.approvable) p({ error: `Not approvable from the dashboard: ${a.reason}` });
		else {
			p({
				deciding: n,
				error: void 0
			});
			try {
				r === "approved" ? await e.approveAction(a.approval) : await e.rejectAction(a.approval);
			} catch (e) {
				p({
					deciding: void 0,
					error: `Decision not sent: ${Zn(e)}`
				});
				return;
			}
			d.add(n), p({
				deciding: void 0,
				pending: i.pending.filter((e) => e.key !== n)
			}), r === "rejected" ? g({
				phase: "failed",
				error: "Listing rejected."
			}) : (o = !0, c = t().getTime(), l = 0, h(), await b());
		}
	}, S = (e, n = {}) => {
		c = t().getTime(), l = 0, u = !1, p({
			phase: "waiting",
			slot: e,
			...n
		}), h();
	};
	return {
		getState: () => i,
		subscribe(e) {
			return f.add(e), () => f.delete(e);
		},
		async connect() {
			if (!e || i.phase !== "idle") return;
			let t;
			try {
				t = await e.listSlots();
			} catch {
				return;
			}
			let n = r.load(), c = new Set(r.dismissed()), l = new Set(t.map((e) => zn(e.key) || zn(e.slot)));
			n && !l.has(n.slot) && r.clear();
			let u = n && l.has(n.slot) && !c.has(n.slot) ? [n.slot] : [], f = [...u, ...Gn(t, c).map((e) => e.slot).filter((e) => !u.includes(e))];
			for (let t of f.slice(0, 3)) {
				let r = await e.readHistory(t).catch(() => null), c = r ? An(r) : null;
				if (c) {
					if (i.phase !== "idle") return;
					a = c.nonce, o = n?.slot === t && n.approved, s = !1, d.clear(), S(t, {
						appDir: c.appDir,
						rediscovered: !0,
						pending: [],
						error: void 0
					}), await b();
					return;
				}
			}
		},
		async start(c) {
			if (e && i.phase !== "starting" && i.phase !== "waiting") {
				if (!En(c)) p({
					phase: "failed",
					error: "Wall Doctor checkout: use an absolute path of letters, digits and . _ - / only"
				});
				else if (o = !1, s = !1, l = 0, d.clear(), a = n(), !yn.test(a)) p({
					phase: "failed",
					error: "Could not create a listing nonce"
				});
				else {
					r.clear(), p({
						phase: "starting",
						appDir: R(c),
						slot: void 0,
						rediscovered: !1,
						pending: [],
						stats: void 0,
						error: void 0
					});
					try {
						await e.startSession(`${wn}${t().getTime()}`, ee, On(R(c), a), (e) => m() === "starting" && (S(e), !0));
					} catch (e) {
						let t = e instanceof w ? e.slot : void 0;
						if (t === void 0 || i.slot !== t) {
							let t = m();
							(t === "starting" || t === "waiting") && p({
								phase: "failed",
								error: `Listing session not started: ${Zn(e)}`
							});
							return;
						}
						if (e instanceof w && e.status !== void 0) {
							g({
								phase: "failed",
								error: `Listing session not started: ${Zn(e)}`
							});
							return;
						}
						p({ error: `The listing prompt's receipt could not be read (${Zn(e)}); following the session.` });
					}
					await b();
				}
			}
		},
		refresh: b,
		approve: (e) => x(e, "approved"),
		reject: (e) => x(e, "rejected"),
		adopt(e) {
			let t = i.phase === "waiting" || i.phase === "starting";
			t && (s = !0), i.slot && r.dismiss(i.slot), r.clear(), p({
				list: e,
				...t ? {} : {
					phase: "listed",
					error: void 0
				}
			});
		}
	};
}
// ui/src/live-import.ts
var $n = "WALL_DOCTOR_IMPORT", er = "WALL_DOCTOR_IMPORT_FAILED", tr = /^https:\/\/[A-Za-z0-9.:/_-]+$/, nr = /^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)*$/, rr = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/, ir = /* @__PURE__ */ new Set([
	"localhost",
	"local",
	"localdomain",
	"internal",
	"lan",
	"home",
	"arpa"
]);
function ar(e) {
	let t = e.toLowerCase().split("."), n = t[t.length - 1];
	if (/^[0-9]+$/.test(n)) {
		if (t.length !== 4 || !t.every((e) => /^(0|[1-9][0-9]{0,2})$/.test(e) && Number(e) <= 255)) return "numeric hosts must be a plain dotted IPv4 address";
		let [e, n, r] = t.map(Number);
		return e === 0 || e === 10 || e === 127 || e === 100 && n >= 64 && n <= 127 || e === 169 && n === 254 || e === 172 && n >= 16 && n <= 31 || e === 192 && n === 168 || e === 192 && n === 0 && r === 0 || e === 198 && (n === 18 || n === 19) || e >= 224 ? "loopback, link-local, private and reserved addresses are not accepted" : "";
	}
	return t.length < 2 ? "single-label hosts are not accepted" : ir.has(n) ? "local and internal host names are not accepted" : "";
}
function or(e) {
	let t = e.trim(), n = (e) => ({
		ok: !1,
		error: e
	});
	if (t === "") return n("enter a repository URL");
	if (t.length > 300) return n("URL is longer than 300 characters");
	if (!t.startsWith("https://")) return n("only https:// URLs are accepted");
	if (!tr.test(t)) return n("URL may contain only letters, digits and . : / _ - (no credentials, query, fragment or encoding)");
	let r = t.slice(8).replace(/\/+$/, ""), i = r.indexOf("/");
	if (i < 0) return n("URL needs an owner and a repository path");
	let a = /^([^:]+)(?::(\d{1,5}))?$/.exec(r.slice(0, i));
	if (!a || !nr.test(a[1])) return n("URL host is not valid");
	let o = ar(a[1]);
	if (o) return n(`URL host: ${o}`);
	if (a[2] !== void 0 && (Number(a[2]) < 1 || Number(a[2]) > 65535)) return n("URL port is not valid");
	let s = r.slice(i + 1).split("/");
	if (s.length < 2) return n("URL needs an owner and a repository path");
	if (!s.every((e) => rr.test(e))) return n("URL path segments must be plain names (no empty, '.', '..' or leading '-')");
	let c = s[s.length - 1], l = c.endsWith(".git") ? c.slice(0, -4) : c;
	return rr.test(l) ? {
		ok: !0,
		url: `https://${r}`,
		name: l
	} : n("URL does not name a repository");
}
var sr = /^\/[A-Za-z0-9._/-]+$/, B = (e) => e.length > 1 ? e.replace(/\/+$/, "") : e;
function cr(e, t, n) {
	return `npm --prefix ${B(e)} run import-repo -- ${t} --nonce ${n}`;
}
function lr(e, t, n) {
	return [
		"Wall Doctor repository import, started from the dashboard. Follow these steps exactly.",
		"",
		"1. Run exactly this command. It shallow-clones the repository into Wall Doctor's managed imports area (nothing else is written) and waits for the human's approval in the dashboard.",
		`   ${cr(e, t, n)}`,
		"   If it is rejected, do not retry and do not run any other command. Reply \"Import rejected; nothing was cloned.\" and stop.",
		`2. When it has run, copy the line that starts with ${$n} (or ${er}) from its output into your reply, verbatim.`,
		"",
		"Rules: run no shell command other than this one, and no other tool either: do not read, grep or list the clone, and do not diagnose or modify it. Never push, open pull requests or issues, or send anything to the source repository or any external service."
	].join("\n");
}
var ur = /* @__PURE__ */ new Set([
	"shell",
	"execute_bash",
	"bash",
	"run_shell",
	"run_command"
]), dr = /[;|&$`<>(){}*?!~'"\\\n\r]/;
function fr(e, t, n, r, i) {
	let a = (e) => ({
		approvable: !1,
		reason: e
	});
	if (!ur.has(e.trim().toLowerCase())) return a(`Tool "${e}" is not the import command`);
	let o = t.trim(), s, c = /^cd\s+(\S+)\s+&&\s+(.*)$/s.exec(o);
	if (c && (s = c[1], o = c[2]), dr.test(o) || s && dr.test(s)) return a("Command contains shell metacharacters");
	let l = o.split(/\s+/), u = 0;
	if (l[u++] !== "npm") return a("Not the import command");
	let d;
	if (l[u] === "--prefix" && (d = l[u + 1], u += 2), l[u] !== "run" || l[u + 1] !== "import-repo" || l[u + 2] !== "--") return a("Not the import command");
	u += 3;
	let f = l[u++];
	return l[u++] !== "--nonce" || l[u++] !== i ? a("Missing or wrong --nonce for this import") : u === l.length ? f === r ? (d !== void 0 || s !== void 0) && (d === void 0 || B(d) === B(n)) && (s === void 0 || B(s) === B(n)) ? {
		approvable: !0,
		reason: ""
	} : a("Working directory not pinned to the Wall Doctor checkout") : a("Repository URL is not the requested one") : a("Unexpected extra arguments");
}
var pr = /^[A-Za-z0-9_][A-Za-z0-9._-]*-[0-9a-f]{8}$/;
function mr(e, t, n) {
	let r = (e) => sr.test(e) && !e.split("/").includes("..");
	if (!r(e) || !r(t) || e.split("/").pop() !== "wall-doctor-imports") return !1;
	let i = t.slice(e.length + 1);
	return t.startsWith(`${e}/`) && pr.test(i) && i.startsWith(`${n}-`) && i.length === n.length + 9;
}
function hr(e) {
	let t = e.trim();
	for (let [e, n] of [[er, !0], [$n, !1]]) {
		if (!t.startsWith(`${e} {`)) continue;
		let r;
		try {
			r = JSON.parse(t.slice(e.length + 1));
		} catch {
			return null;
		}
		return r.schema !== "wall-doctor/import-result@1" || typeof r.url != "string" || typeof r.nonce != "string" ? null : n ? typeof r.error == "string" ? {
			ok: !1,
			nonce: r.nonce,
			error: r.error
		} : null : typeof r.name != "string" || typeof r.area != "string" || typeof r.path != "string" || !mr(r.area, r.path, r.name) ? null : {
			ok: !0,
			nonce: r.nonce,
			imported: {
				url: r.url,
				name: r.name,
				area: r.area,
				path: r.path
			}
		};
	}
	return null;
}
var gr = "wall-doctor-import-", _r = (e) => e.startsWith("wall-doctor-import-") && /^[0-9]+$/.test(e.slice(19));
function vr(e) {
	let t = /^\s*npm --prefix (\S+) run import-repo -- (\S+) --nonce (\S+)\s*$/m.exec(e);
	if (!t) return null;
	let n = t[1], r = t[2], i = t[3], a = or(r);
	return !sr.test(n) || n.split("/").includes("..") || !a.ok || a.url !== r || !yn.test(i) ? null : e.trim() === lr(n, r, i).trim() ? {
		appDir: B(n),
		url: r,
		nonce: i
	} : null;
}
function yr(e) {
	for (let t of e) {
		if (t.role !== "user") continue;
		let e = vr(t.content);
		if (e) return e;
	}
	return null;
}
var br = "kiro-crew-aidlc-wall-doctor.import.v1", xr = "kiro-crew-aidlc-wall-doctor.import-dismissed.v1", Sr = (e) => typeof e == "string" ? e : "", Cr = (e, t) => [...e.filter((e) => e !== t), t].slice(-50);
function wr(e) {
	if (typeof e != "string") return null;
	try {
		let t = JSON.parse(e);
		return !t || t.v !== 1 || typeof t.slot != "string" || !_r(t.slot) || typeof t.approved != "boolean" ? null : {
			v: 1,
			slot: t.slot,
			approved: t.approved
		};
	} catch {
		return null;
	}
}
function Tr(e) {
	if (typeof e != "string") return [];
	try {
		let t = JSON.parse(e);
		return Array.isArray(t) ? t.filter((e) => typeof e == "string" && _r(e)) : [];
	} catch {
		return [];
	}
}
function Er(e) {
	let t = (t, n) => {
		try {
			return e ? t(e) : n;
		} catch {
			return n;
		}
	};
	return {
		load: () => t((e) => wr(e.getItem(br)), null),
		save: (e) => t((t) => t.setItem(br, JSON.stringify(e)), void 0),
		clear: () => t((e) => e.removeItem(br), void 0),
		dismissed: () => t((e) => Tr(e.getItem(xr)), []),
		dismiss: (e) => t((t) => {
			let n = Tr(t.getItem(xr));
			t.setItem(xr, JSON.stringify(Cr(n, e)));
		}, void 0)
	};
}
var Dr = () => {
	let e = null, t = [];
	return {
		load: () => e,
		save: (t) => {
			e = { ...t };
		},
		clear: () => {
			e = null;
		},
		dismissed: () => [...t],
		dismiss: (e) => {
			t = Cr(t, e);
		}
	};
};
function Or(e, t = /* @__PURE__ */ new Set()) {
	let n = [];
	for (let r of e) {
		let e = Sr(r.key) || Sr(r.slot);
		if (!_r(e) || t.has(e)) continue;
		let i = Sr(r.agent);
		(!i || i.includes("diagnostician")) && n.push({
			slot: e,
			ms: Number(e.slice(19))
		});
	}
	return n.sort((e, t) => t.ms - e.ms);
}
var kr = 36e4, Ar = "Import rejected; nothing was cloned.", jr = /reject|deny|denied|cancel/i;
function Mr(e, t, n, r) {
	let i = !1, a = !1;
	for (let o of e) {
		if (o.role !== "permission") continue;
		let { tool: e, input: s } = se(o);
		if (!fr(e, s, t, n, r).approvable) {
			a = !0;
			continue;
		}
		let c = o.meta.resolved;
		c && !(typeof c == "string" && jr.test(c)) && (i = !0);
	}
	return {
		approved: i,
		foreign: a
	};
}
function Nr(e, t, n) {
	let r = /* @__PURE__ */ new Map(), i, a;
	for (let o of e) if (o.role !== "user" && o.role !== "permission") for (let e of me(o)) for (let s of e.split(/\r?\n/)) {
		let e = hr(s);
		e && e.nonce === n && (e.ok && e.imported.url !== t || (T(o) ? e.ok ? r.set(e.imported.path, e.imported) : i ??= e.error : e.ok && (a = e.imported)));
	}
	if (r.size > 1) return {
		conflict: !0,
		relayed: a
	};
	let o = [...r.values()][0];
	return o ? {
		imported: o,
		relayed: a
	} : i === void 0 ? a ? { relayed: a } : {} : {
		failure: i,
		relayed: a
	};
}
function Pr(e, t) {
	let n;
	for (let r of e) if (!(r.role === "user" || r.role === "permission" || T(r))) {
		if (r.content.trim() === "Import rejected; nothing was cloned.") n = "rejected";
		else for (let e of r.content.split(/\r?\n/)) hr(e)?.nonce === t && (n = "done");
	}
	return n;
}
var Fr = (e) => `${e.id}#${e.mid}`, Ir = (e) => e instanceof Error ? e.message : String(e), Lr = "Import result not adopted:", Rr = /* @__PURE__ */ new Set([
	"imported",
	"failed",
	"ended"
]);
function zr(e, t = () => /* @__PURE__ */ new Date(), n = bn, r = Dr()) {
	let i = {
		phase: "idle",
		pending: []
	}, a = "", o = !1, s = 0, c = 0, l = !1, u = 0, d = /* @__PURE__ */ new Set(), f = /* @__PURE__ */ new Set(), p = (e) => {
		i = {
			...i,
			...e
		};
		for (let e of f) e();
	}, m = () => i.phase, h = () => {
		i.slot && r.save({
			v: 1,
			slot: i.slot,
			approved: o
		});
	}, g = (e) => {
		i.slot && (r.dismiss(i.slot), r.clear()), p({
			pending: [],
			...e
		});
	}, _ = () => t().getTime() - s >= kr, v = (e) => ({
		phase: "ended",
		error: `${Lr} no ${$n} line from the import command appeared in session ${e} within ${kr / 6e4} minutes.`
	}), y = (e, n) => {
		let r = i.appDir, u = i.url, d = i.slot, f = Nr(e, u, a), p = Mr(e, r, u, a);
		p.foreign && (l = !0);
		let m = o || p.approved, h = f.conflict || f.imported || f.failure !== void 0;
		if (h && l) return {
			phase: "failed",
			error: `${Lr} the import session also holds a permission request (pending or decided) for a command other than the pinned import, so its output was not used.`
		};
		if (h && m) return f.conflict ? {
			phase: "failed",
			error: "Conflicting import results in the session; none was used as the patient repo."
		} : f.imported ? {
			phase: "imported",
			imported: f.imported,
			list: Fn(e, -1, Infinity, a).list,
			error: void 0
		} : {
			phase: "failed",
			error: `Import failed: ${f.failure}`
		};
		if (n > 0) return s = t().getTime(), c = 0, null;
		let g = Pr(e, a);
		return g === "rejected" ? {
			phase: "failed",
			error: Ar
		} : g === "done" ? ++c >= 2 ? h ? {
			phase: "failed",
			error: `${Lr} the import in session ${d} was not approved from this page (and no approved import request is shown in the session), so its result was not used.`
		} : {
			phase: "ended",
			error: `${Lr} session ${d} finished, but no ${$n} line from the import command was found in its history.`
		} : null : (c = 0, _() ? v(d) : null);
	}, b = async () => {
		if (!e || !i.slot || !i.appDir || !i.url || i.phase !== "waiting") return;
		let t = i.slot, n = i.appDir, r = i.url, o = () => i.phase === "waiting" && i.slot === t, s;
		try {
			s = await e.readHistory(t);
		} catch (e) {
			if (!o()) return;
			_() ? g(v(t)) : p({ error: `Could not read the import session: ${Ir(e)}` });
			return;
		}
		if (!o()) return;
		let c = ce(s, t).filter((e) => !d.has(Fr(e))).map((e) => ({
			key: Fr(e),
			approval: e,
			...fr(e.tool, e.input, n, r, a)
		})), l = pe(s), u = Nr(s, r, a).relayed, f = y(s, c.length);
		f ? g({
			stats: l,
			relayed: u,
			...f
		}) : p({
			pending: c,
			stats: l,
			relayed: u
		});
	}, x = async (n, r) => {
		let a = i.pending.find((e) => e.key === n);
		if (!e || !a) p({ error: "That approval is no longer pending." });
		else if (r === "approved" && !a.approvable) p({ error: `Not approvable from the dashboard: ${a.reason}` });
		else {
			p({
				deciding: n,
				error: void 0
			});
			try {
				r === "approved" ? await e.approveAction(a.approval) : await e.rejectAction(a.approval);
			} catch (e) {
				p({
					deciding: void 0,
					error: `Decision not sent: ${Ir(e)}`
				});
				return;
			}
			d.add(n), p({
				deciding: void 0,
				pending: i.pending.filter((e) => e.key !== n)
			}), r === "rejected" ? g({
				phase: "failed",
				error: Ar
			}) : (o = !0, s = t().getTime(), c = 0, h(), await b());
		}
	}, S = (e, n = {}) => {
		s = t().getTime(), c = 0, l = !1, p({
			phase: "waiting",
			slot: e,
			...n
		}), h();
	};
	return {
		getState: () => i,
		subscribe(e) {
			return f.add(e), () => f.delete(e);
		},
		async connect() {
			if (!e || i.phase !== "idle") return;
			let t;
			try {
				t = await e.listSlots();
			} catch {
				return;
			}
			let n = r.load(), s = new Set(r.dismissed()), c = new Set(t.map((e) => Sr(e.key) || Sr(e.slot)));
			n && !c.has(n.slot) && r.clear();
			let l = n && c.has(n.slot) && !s.has(n.slot) ? [n.slot] : [], u = [...l, ...Or(t, s).map((e) => e.slot).filter((e) => !l.includes(e))];
			for (let t of u.slice(0, 3)) {
				let r = await e.readHistory(t).catch(() => null), s = r ? yr(r) : null;
				if (s) {
					if (i.phase !== "idle") return;
					a = s.nonce, o = n?.slot === t && n.approved, d.clear(), S(t, {
						appDir: s.appDir,
						url: s.url,
						rediscovered: !0,
						pending: [],
						imported: void 0,
						relayed: void 0,
						list: void 0,
						stats: void 0,
						error: void 0
					}), await b();
					return;
				}
			}
		},
		async start(s, f) {
			if (!e) return;
			let h = or(f), _ = sr.test(s) && !s.split("/").includes("..");
			if (!h.ok || !_) {
				p({
					phase: "failed",
					error: h.ok ? "Wall Doctor checkout: use an absolute path of letters, digits and . _ - / only" : `Repository URL: ${h.error}`
				});
				return;
			}
			if (i.slot && !Rr.has(i.phase) && r.dismiss(i.slot), o = !1, c = 0, l = !1, d.clear(), a = n(), !yn.test(a)) {
				p({
					phase: "failed",
					error: "Could not create an import nonce"
				});
				return;
			}
			r.clear();
			let v = ++u;
			p({
				phase: "starting",
				appDir: B(s),
				url: h.url,
				slot: void 0,
				rediscovered: !1,
				pending: [],
				imported: void 0,
				relayed: void 0,
				list: void 0,
				stats: void 0,
				error: void 0
			});
			let y;
			try {
				y = await e.startSession(`${gr}${t().getTime()}`, ee, lr(s, h.url, a), (e) => v !== u || m() !== "starting" ? !1 : (S(e), !0));
			} catch (e) {
				if (v !== u) return;
				let t = e instanceof w ? e.slot : void 0;
				if (t === void 0 || i.slot !== t) {
					let t = m();
					(t === "starting" || t === "waiting") && p({
						phase: "failed",
						error: `Import session not started: ${Ir(e)}`
					});
					return;
				}
				if (e instanceof w && e.status !== void 0) {
					g({
						phase: "failed",
						error: `Import session not started: ${Ir(e)}`
					});
					return;
				}
				p({ error: `The import prompt's receipt could not be read (${Ir(e)}); following the session.` }), await b();
				return;
			}
			v === u && (m() === "starting" && S(y), await b());
		},
		refresh: b,
		approve: (e) => x(e, "approved"),
		reject: (e) => x(e, "rejected")
	};
}
// ui/src/live-form.ts
var Br = /^\/[A-Za-z0-9._/-]+$/;
function V(e) {
	return Br.test(e) && !e.split("/").includes("..");
}
function H(e) {
	return e.length > 1 ? e.replace(/\/+$/, "") : e;
}
var Vr = ".wall-doctor";
function Hr(e) {
	if (!e || !V(e)) return null;
	let t = `/${Vr}/${vn}`, n = H(e);
	if (!n.endsWith(t)) return null;
	let r = n.slice(0, -t.length);
	return r.length > 1 ? r : null;
}
function Ur(e) {
	if (!V(e)) return null;
	let t = /^(\/home\/[^/]+|\/Users\/[^/]+|\/root)(?:\/|$)/.exec(H(e));
	return t ? t[1] : null;
}
function Wr(e, t) {
	let n = Hr(e);
	if (n) return {
		home: n,
		source: "imports-area"
	};
	let r = Ur(t.trim());
	return r ? {
		home: r,
		source: "checkout"
	} : null;
}
var Gr = {
	"imports-area": "the imports area the last listing reported",
	checkout: "the Wall Doctor checkout path"
}, Kr = `${Vr}/copies`;
function qr(e, t = Math.random) {
	let n = (e, t = 2) => String(e).padStart(t, "0");
	return `${`${e.getUTCFullYear()}${n(e.getUTCMonth() + 1)}${n(e.getUTCDate())}`}-${`${n(e.getUTCHours())}${n(e.getUTCMinutes())}${n(e.getUTCSeconds())}`}-${Math.floor(t() * 65536).toString(16).padStart(4, "0").slice(-4)}`;
}
function Jr(e) {
	return we(e.trim()).replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^[.-]+/, "") || "patient";
}
function Yr(e, t, n) {
	if (!e.trim()) return {
		ok: !1,
		reason: "Choose the patient repo first."
	};
	if (!t) return {
		ok: !1,
		reason: "The home directory on the Crew host is not known yet: load the imported projects (the listing reports it) or enter a Wall Doctor checkout under /home/<user>, /Users/<user> or /root. Or enter a copy directory yourself."
	};
	let r = `${t.home}/${Kr}/${Jr(e)}-${n}`;
	return V(r) ? {
		ok: !0,
		path: r,
		home: t
	} : {
		ok: !1,
		reason: "The generated path is not usable."
	};
}
function Xr(e, t) {
	return e.trim() || (t.ok ? t.path : "");
}
var Zr = ["dead-memo-cli", "dead-link-cli"], Qr = ["healthy-mini"], $r = {
	imported: "Imported projects",
	watched: "Watched by the Bot (expected locations, not checked on the host)",
	recent: "Recently used on this page"
};
function ei(e) {
	let t = [], n = /* @__PURE__ */ new Set(), r = (e, r, i) => {
		let a = H(i.trim());
		V(a) && !n.has(a) && (n.add(a), t.push({
			group: e,
			name: r,
			path: a
		}));
	};
	for (let t of e.imported) r("imported", t.name, t.path);
	if (e.home) for (let t of Zr) r("watched", t, `${e.home.home}/muse/${t}`);
	let i = H(e.appDir.trim());
	if (V(i)) for (let e of Qr) r("watched", `${e} (fixture)`, `${i}/fixtures/${e}`);
	for (let t of e.recent) r("recent", we(t), t);
	return t;
}
function ti(e, t) {
	let n = H(t.trim());
	return e.some((e) => e.path === n) ? n : "";
}
var ni = "kiro-crew-aidlc-wall-doctor.recent-patients.v1";
function ri(e) {
	if (typeof e != "string") return [];
	try {
		let t = JSON.parse(e);
		if (!Array.isArray(t)) return [];
		let n = [];
		for (let e of t) {
			if (typeof e != "string" || e.length > 4096) continue;
			let t = H(e);
			V(t) && !n.includes(t) && n.push(t);
		}
		return n.slice(0, 8);
	} catch {
		return [];
	}
}
function ii(e, t) {
	let n = H(t.trim());
	return V(n) ? [n, ...e.filter((e) => e !== n)].slice(0, 8) : e.slice(0, 8);
}
function ai(e, t = ni) {
	let n = () => {
		try {
			return e ? ri(e.getItem(t)) : [];
		} catch {
			return [];
		}
	};
	return {
		load: n,
		add(r) {
			let i = ii(n(), r);
			try {
				e?.setItem(t, JSON.stringify(i));
			} catch {}
			return i;
		}
	};
}
var oi = "/api/apps/kiro-crew-aidlc-wall-doctor";
function si(e) {
	if (!e || typeof e != "object" || Array.isArray(e)) return { reason: "the install record could not be read" };
	let t = e;
	if (t.name !== void 0 && t.name !== "kiro-crew-aidlc-wall-doctor") return { reason: "the install record names another app" };
	if (t.origin !== "local") return { reason: `the app was not installed from a local folder (origin: ${typeof t.origin == "string" && t.origin ? t.origin : "not given"})` };
	let n = typeof t.source == "string" ? H(t.source.trim()) : "";
	return V(n) ? { path: n } : { reason: "the install record names no usable folder as its source" };
}
async function ci(e) {
	if (!e) return {
		status: "unavailable",
		reason: "no Gateway client"
	};
	let t;
	try {
		t = await e(oi);
	} catch (e) {
		return {
			status: "unavailable",
			reason: `the install record could not be read (${e instanceof Error ? e.message : String(e)})`
		};
	}
	let n = si(t);
	return "path" in n ? {
		status: "found",
		path: n.path
	} : {
		status: "unavailable",
		reason: n.reason
	};
}
// ui/src/recorded-results.ts
var li = "import:", ui = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/;
function di(e) {
	if (!e.startsWith("/") || e.split("/").includes("..")) return !1;
	let t = e.split("/").filter(Boolean);
	return t.length >= 2 && t.at(-2) === "wall-doctor-imports" && ui.test(t.at(-1));
}
function fi(e) {
	let t = e.config?.target, n = e.diagnosis?.fromTool ? e.diagnosis.diagnosis : void 0;
	if (!t || !n || !di(t)) return [];
	let r = /^\d{4}-\d{2}-\d{2}/.exec(n.generatedAt)?.[0];
	return [{
		id: `${li}${t}`,
		name: we(t),
		path: t,
		diagnosis: n,
		...r ? { date: r } : {}
	}];
}
function pi(e, t) {
	return [...e.map((e) => ({
		value: e.id,
		label: e.tabLabel,
		group: "dataset"
	})), ...fi(t).map((e) => ({
		value: e.id,
		label: e.date ? `${e.name} · diagnosed ${e.date}` : e.name,
		group: "import"
	}))];
}
function mi(e, t, n) {
	if (e === "live-session") return { kind: "live" };
	let r = fi(n).find((t) => t.id === e);
	return r ? {
		kind: "import",
		entry: r
	} : {
		kind: "dataset",
		dataset: t.find((t) => t.id === e) ?? t[0]
	};
}
function hi(e) {
	return e.kind === "live" ? "" : e.kind === "dataset" ? e.dataset.id : e.entry.id;
}
// core/definitions.ts
var gi = {
	conventions: {
		prefix: "C",
		name: "Conventions (steering)",
		summary: "The rule files handed to the AI on every request: .kiro/steering, plus a root CLAUDE.md or AGENTS.md when present."
	},
	requirements: {
		prefix: "R",
		name: "Requirements (specs)",
		summary: "The requirements, design and tasks documents of each spec under .kiro/specs."
	},
	harness: {
		prefix: "H",
		name: "Harness",
		summary: "Kiro agent definitions, hooks and MCP settings: the automation around the AI."
	},
	architecture: {
		prefix: "A",
		name: "Architecture",
		summary: "How units (packages) fit together. Judged only when the repository has two or more units."
	},
	tests: {
		prefix: "T",
		name: "Test foundation",
		summary: "Test script, test files, CI and build script. Static traces only: nothing is run."
	},
	review: {
		prefix: "V",
		name: "Review",
		summary: "Records that people review and approve changes."
	}
}, _i = "自動テストが無い/回せないと、変更の安全性を担保できず再開後に壊れても気づけない。", vi = {
	C1: {
		area: "conventions",
		name: "Steering present",
		summary: "Product, tech and structure conventions exist: as steering files, or as headings in a root CLAUDE.md / AGENTS.md (then at most a warning sign).",
		meaning: "Steering（product/tech/structure）はAIに常時渡す規約の土台で、欠けるとAIがプロジェクト固有のルールを知らずに動く。"
	},
	C2: {
		area: "conventions",
		name: "Steering matches the code",
		summary: "What the conventions (steering, CLAUDE.md, AGENTS.md) say about the Node version, module system and test framework agrees with package.json.",
		meaning: "Steeringの記述が実コード・設定とズレる（陳腐化）と、AIは古い前提で実装し続けて壊す。",
		barrier: "A convention claim contradicts package.json (not counted for AGENTS.md, which is out of scope). Auto-fixable when it sits in a fact-only part of tech.md (the tech.md rewrite treatment regenerates it); otherwise a person decides."
	},
	C3: {
		area: "conventions",
		name: "Steering paths exist",
		summary: "Every file path the conventions (steering, CLAUDE.md, AGENTS.md) mention exists in the repository.",
		meaning: "Steeringが存在しないパスを参照していると、AIは実在しない構造を前提に実装して迷走する（規約の陳腐化）。",
		barrier: "A convention file points to paths that do not exist (not counted for AGENTS.md, which is out of scope). A person picks the right target before the rules move to AI-DLC memory."
	},
	C4: {
		area: "conventions",
		name: "Steering has substance",
		summary: "Each steering file has at least 10 non-empty lines. A short root CLAUDE.md / AGENTS.md is flagged only when no convention file reaches 10.",
		meaning: "内容が極端に薄いSteeringは実質的に規約を伝えられず、AIの判断基準が不足する。"
	},
	R1: {
		area: "requirements",
		name: "Spec documents complete",
		summary: "Each spec has its requirements, design and tasks documents.",
		meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。"
	},
	R2: {
		area: "requirements",
		name: "Requirements cover the edges",
		summary: "Requirements have sections for error cases, non-functional needs and acceptance criteria.",
		meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。"
	},
	R3: {
		area: "requirements",
		name: "No open decisions",
		summary: "Specs and steering carry no TBD / 未定 / 要確認 markers that the AI would fill in on its own.",
		meaning: "TBD/未定/要確認が残った仕様はAIが勝手に埋めて矛盾や手戻りを生むため、未決事項が開発停止の火種になる。",
		barrier: "Steering still has unresolved markers. An undecided rule cannot become a mandated AI-DLC rule, so a person decides it first."
	},
	R4: {
		area: "requirements",
		name: "Tasks finished",
		summary: "No open tasks in tasks.md, and the last task is done (work did not stop midway).",
		meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。"
	},
	R5: {
		area: "requirements",
		name: "Requirements and design agree",
		summary: "Requirements and design state the same assumption (for example the search match mode).",
		meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。"
	},
	H1: {
		area: "harness",
		name: "Agent files are valid JSON",
		summary: "Every agent definition in .kiro/agents parses as JSON.",
		meaning: "エージェント定義がJSONとして壊れていると、そのエージェントは読み込まれず自動化が止まる。"
	},
	H2: {
		area: "harness",
		name: "Agents convert to Kiro CLI v3",
		summary: "Agent keys and values that the automatic Kiro CLI v3 conversion cannot carry over.",
		meaning: "Kiro CLI v3 の自動変換で写せないキー/値は、変換後に警告や機能欠落を残し、手動の再設定が必要になる。"
	},
	H3: {
		area: "harness",
		name: "Hooks use the current format",
		summary: "Hooks use the current v1 schema with PascalCase triggers; older formats do not fire.",
		meaning: "現行の単独フックはv1スキーマ+PascalCaseトリガーで、旧形式のフックは発火しない/移行が必要になり、自動化が静かに止まる。"
	},
	H4: {
		area: "harness",
		name: "MCP commands exist",
		summary: "The command of every MCP server in .kiro/settings exists, so the tool can start.",
		meaning: "MCPサーバーのcommandが実在しないと、そのツールは起動せずエージェントが必要な能力を失う。",
		barrier: "An MCP server's relative command path does not exist in the repository. A person fixes or removes it."
	},
	H5: {
		area: "harness",
		name: "Deny rules defined",
		summary: "Agents or settings define deny rules that forbid dangerous operations.",
		meaning: "denyルールが無いと、エージェントに危険な操作を禁じる防波堤が無く、暴走時の被害を止められない。"
	},
	A1: {
		area: "architecture",
		name: "Design decisions recorded",
		summary: "A repository with several units records why it is split that way (ADR, architecture doc or steering section).",
		meaning: "設計判断の記録が無いと、複数ユニットの構成理由が失われ、後から入る人やAIが前提を取り違える。"
	},
	A2: {
		area: "architecture",
		name: "Same stack across units",
		summary: "Units agree on module type, test framework, TypeScript and lint.",
		meaning: "ユニットごとにスタックが食い違うと、規約・テスト・ビルドの前提が割れて横断的な変更が止まりやすい。",
		barrier: "Units differ on two or more stack dimensions. A person decides the common stack (a single difference is shown as auxiliary only)."
	},
	A3: {
		area: "architecture",
		name: "Shared code not duplicated",
		summary: "Common functions live in one shared place instead of being copied into each unit.",
		meaning: "共通機能を共有せず各ユニットで重複実装すると、修正漏れと挙動の乖離が積み重なる。"
	},
	A4: {
		area: "architecture",
		name: "Contracts between units",
		summary: "Dependencies between units come with a written contract (schemas or contracts package).",
		meaning: "契約が明文化されていないユニット間依存は、一方の変更が他方を黙って壊す。"
	},
	T1: {
		area: "tests",
		name: "Automated tests",
		summary: "package.json has a test script and the repository has test files.",
		meaning: _i
	},
	T2: {
		area: "tests",
		name: "Test files behind the script",
		summary: "A test script exists but no test files were found (or, without package.json, whether test files exist).",
		meaning: _i,
		branches: {
			noMaterial: {
				when: "No usable package.json and no test files: nothing to judge.",
				meaning: "テスト基盤の判定材料が無い。"
			},
			filesOnly: {
				when: "No usable package.json, but test files exist.",
				meaning: "テストファイルがある。"
			}
		}
	},
	T3: {
		area: "tests",
		name: "CI configured",
		summary: "A CI configuration runs the tests automatically.",
		meaning: "CIが無いと、テストがあっても自動では回らない。"
	},
	T4: {
		area: "tests",
		name: "Build script",
		summary: "package.json has a build script, so a successful build can be checked mechanically.",
		meaning: "build スクリプトが無いと、ビルド成功を機械的に確認できない。"
	},
	V1: {
		area: "review",
		name: "Review records",
		summary: "PR template, CODEOWNERS, a review ledger or review rules in steering exist.",
		meaning: "レビュー/承認の記録が薄いと、AI生成物の人間チェックが形骸化している可能性がある。"
	}
}, yi = Object.keys(vi);
function bi(e) {
	return Object.hasOwn(vi, e) ? vi[e] : void 0;
}
var xi = {
	"fix-rename-miss": {
		name: "Fix a missed rename",
		summary: "When the TypeScript build fails with 'Cannot find name' (TS2304 / TS2552), picks the new name per file in this order: (1) the file's only unused import, even if its name is not close; otherwise (2) the near-match exports (small edit distance or a case-only difference) of the modules the file imports; otherwise (3) the near-match exports of any module. It is proposed only when every affected file gets exactly one candidate and all agree; otherwise it is left for a person. Only code references change, not strings or comments.",
		removes: "A build failure left behind by an incomplete rename."
	},
	"rewrite-steering-tech": {
		name: "Rewrite steering tech.md from facts",
		summary: "Rewrites .kiro/steering/tech.md from facts measured in the repository (package.json and files). Human-written sections that make no factual claim are kept, and recognised rule lines from replaced sections are preserved.",
		removes: "C2 contradictions between tech.md and the code (the auto-fixable C2 barriers)."
	}
}, Si = Object.keys(xi), Ci = "t1, t2, ... number the treatment proposals for one target in plan order: missed-rename fixes first, then the tech.md rewrite. The same number can mean a different treatment on another target.", wi = "A treatment runs only after a person approves it, only on a copy of the target, and the copy's build and tests are run afterwards. The target itself is never modified.";
function Ti(e) {
	return Object.hasOwn(xi, e) ? xi[e] : void 0;
}
// ui/src/glossary.ts
var Ei = /^([A-Z][0-9]+) /;
function Di(e) {
	let t = e.adoption, n = [
		...t.barriers.map((e) => e.id),
		...t.auxiliary.map((e) => e.id),
		...t.kiroFollow.map((e) => e.id),
		...t.construction.notes.flatMap((e) => Ei.exec(e)?.[1] ?? [])
	];
	return [...new Set(n)];
}
function Oi(e, t = []) {
	let n = /* @__PURE__ */ new Map(), r = (e, t) => {
		n.has(`${e}:${t}`) || n.set(`${e}:${t}`, {
			id: e,
			kind: t,
			def: Ti(t)
		});
	};
	for (let t of e.treatment?.proposals ?? []) r(t.id, t.name);
	for (let e of t) r(e.id, e.kind);
	return [...n.values()];
}
function ki(e) {
	let t = new Set(e.map((e) => e.kind));
	return Si.filter((e) => !t.has(e)).map((e) => ({
		kind: e,
		def: Ti(e)
	}));
}
function Ai(e) {
	let t = new Set(Di(e));
	return Object.keys(gi).map((e) => ({
		area: e,
		...gi[e],
		checks: yi.filter((t) => vi[t].area === e).map((e) => ({
			id: e,
			...vi[e],
			shown: t.has(e)
		}))
	}));
}
function ji() {
	return yi.flatMap((e) => {
		let t = vi[e];
		return t.barrier ? [{
			id: e,
			name: t.name,
			barrier: t.barrier
		}] : [];
	});
}
function Mi(e) {
	return bi(e)?.name;
}
function Ni(e) {
	let t = bi(e);
	return t ? `${e}: ${t.name}. ${t.summary}` : void 0;
}
function Pi(e, t) {
	let n = Ti(t);
	return n ? `${e}: ${n.name}. ${n.summary}` : void 0;
}
// ui/src/App.tsx
var Fi = "no material (excluded)", Ii = "var(--card)", U = "var(--border)", W = "var(--text)", G = "var(--muted)", K = "var(--mono, ui-monospace, monospace)", Li = (e, t) => `color-mix(in srgb, var(${e}) ${t}%, transparent)`, q = {
	green: {
		fg: "var(--ok-text, var(--ok))",
		bg: "var(--ok-subtle)",
		border: Li("--ok", 45)
	},
	gray: {
		fg: "var(--muted)",
		bg: "var(--bg-hover)",
		border: "var(--border-strong)"
	},
	red: {
		fg: "var(--danger-text, var(--danger))",
		bg: "var(--danger-subtle)",
		border: Li("--danger", 45)
	},
	yellow: {
		fg: "var(--warn-text, var(--warn))",
		bg: "var(--warn-subtle)",
		border: Li("--warn", 50)
	},
	slate: {
		fg: "var(--info-text, var(--info))",
		bg: Li("--info", 12),
		border: Li("--info", 40)
	}
}, Ri = {
	green: "text-ok-text",
	yellow: "text-warn-text",
	red: "text-danger-text",
	gray: "text-muted",
	slate: "text-info-text"
}, zi = {
	green: "var(--ok)",
	yellow: "var(--warn)",
	red: "var(--danger)",
	gray: "var(--muted)"
}, Bi = `
.wd-root{color:${W};display:flex;flex-direction:column;flex:1 1 auto;min-height:0;height:100%;}
.wd-card{background:${Ii};border:1px solid ${U};border-radius:10px;padding:18px;
  box-shadow:var(--shadow-sm);}
.wd-num{font-variant-numeric:tabular-nums;letter-spacing:-.02em;}
.wd-grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));}
.wd-scroll{max-height:380px;overflow:auto;border:1px solid ${U};border-radius:10px;}
.wd-table{width:100%;border-collapse:collapse;font-size:12.5px;}
.wd-table th{position:sticky;top:0;background:var(--bg-elevated);text-align:left;font-size:11px;
  letter-spacing:.05em;text-transform:uppercase;color:${G};padding:8px 10px;}
.wd-table td{padding:7px 10px;border-top:1px solid ${U};vertical-align:top;}
.wd-delta td.wd-n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;}
.wd-delta th.wd-n{text-align:right;}
.wd-delta tbody th{position:static;background:none;text-align:left;text-transform:none;letter-spacing:0;
  font-size:12.5px;font-weight:600;color:${W};padding:7px 10px;border-top:1px solid ${U};vertical-align:top;}
.wd-delta tr.wd-group td{background:var(--bg-elevated);color:${G};font-size:11.5px;font-weight:600;}
.wd-root details>summary{cursor:pointer;color:${G};font-size:13px;}
.wd-root details>summary:focus-visible,.wd-root button:focus-visible,.wd-root a:focus-visible{
  outline:2px solid var(--ring, var(--accent));outline-offset:2px;}
.wd-hero-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));}
.wd-hero-grid>*{margin:0;}
.wd-root .wd-verdict{grid-column:span 2;}
.wd-root .wd-verdict[data-tone="green"]{border-color:${q.green.border};}
.wd-root .wd-verdict[data-tone="yellow"]{border-color:${q.yellow.border};}
.wd-root .wd-verdict[data-tone="red"]{border-color:${q.red.border};}
.wd-root .wd-verdict[data-tone="gray"]{border-color:${q.gray.border};}
@media (max-width:520px){.wd-root .wd-verdict{grid-column:auto;}}
.wd-sticky{position:sticky;top:0;height:0;z-index:20;}
.wd-minibar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-top:6px;padding:8px 12px;
  background:var(--chrome, var(--card));border:1px solid ${U};border-radius:10px;box-shadow:var(--shadow-md);
  font-size:12.5px;transition:opacity .15s ease,transform .15s ease;}
.wd-minibar[data-visible="false"]{opacity:0;transform:translateY(-6px);pointer-events:none;visibility:hidden;}
@media (prefers-reduced-motion:reduce){.wd-minibar{transition:none;}}
.wd-drivers{list-style:none;margin:0;padding:0;}
.wd-drivers>li{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:baseline;padding:8px 0;border-top:1px solid ${U};font-size:13.5px;}
.wd-drivers>li:first-child{border-top:none;}
.wd-gloss{list-style:none;margin:0;padding:0;}
.wd-gloss>li{display:grid;grid-template-columns:minmax(64px,max-content) 1fr;gap:4px 12px;align-items:baseline;
  padding:8px 0;border-top:1px solid ${U};font-size:13.5px;}
.wd-gloss>li:first-child{border-top:none;}
`;
function J({ tone: e, children: t, big: n, symbol: r, title: i }) {
	let a = q[e];
	return /* @__PURE__ */ d("span", {
		title: i,
		style: {
			display: "inline-flex",
			alignItems: "center",
			gap: 6,
			padding: n ? "6px 16px" : "3px 10px",
			borderRadius: 999,
			border: `1px solid ${a.border}`,
			background: a.bg,
			color: a.fg,
			fontSize: n ? 20 : 12,
			fontWeight: 700,
			lineHeight: 1.4,
			whiteSpace: "nowrap"
		},
		children: [r ? /* @__PURE__ */ u("span", {
			"aria-hidden": "true",
			children: r
		}) : /* @__PURE__ */ u("span", {
			"aria-hidden": "true",
			style: {
				width: n ? 9 : 6,
				height: n ? 9 : 6,
				borderRadius: 999,
				background: "currentColor"
			}
		}), t]
	});
}
function Vi({ trust: e }) {
	let t = j[e], n = q[t.tone];
	return /* @__PURE__ */ d("span", {
		"data-trust": e,
		title: t.meaning,
		style: {
			display: "inline-flex",
			alignItems: "center",
			gap: 6,
			padding: "2px 9px",
			borderRadius: 999,
			border: `1px ${t.line} ${n.border}`,
			background: t.line === "dashed" ? "transparent" : n.bg,
			color: n.fg,
			fontSize: 12,
			fontWeight: 700,
			lineHeight: 1.4,
			whiteSpace: "nowrap"
		},
		children: [/* @__PURE__ */ u("span", {
			"aria-hidden": "true",
			children: t.symbol
		}), t.label]
	});
}
function Hi({ d: e, big: t }) {
	let n = A[e.adoption.verdictKey];
	return /* @__PURE__ */ u(J, {
		tone: n.tone,
		symbol: n.symbol,
		big: t,
		children: n.label
	});
}
function Ui() {
	return /* @__PURE__ */ d("span", {
		"data-testid": "provisional",
		style: {
			display: "inline-flex",
			alignItems: "center",
			gap: 6,
			padding: "2px 9px",
			borderRadius: 999,
			border: `1px dashed ${q.yellow.border}`,
			color: q.yellow.fg,
			fontSize: 12,
			fontWeight: 600,
			whiteSpace: "nowrap"
		},
		children: [/* @__PURE__ */ u("span", {
			"aria-hidden": "true",
			children: "◔"
		}), "Provisional · static evaluation"]
	});
}
function Y({ children: e, style: t }) {
	return /* @__PURE__ */ u("div", {
		className: "wd-card",
		style: t,
		children: e
	});
}
function X({ children: e }) {
	return /* @__PURE__ */ u("div", {
		style: {
			fontSize: 11,
			fontWeight: 600,
			letterSpacing: ".06em",
			textTransform: "uppercase",
			color: G,
			marginBottom: 8
		},
		children: e
	});
}
function Z({ children: e, style: t }) {
	return /* @__PURE__ */ u("p", {
		style: {
			fontSize: 13,
			lineHeight: 1.5,
			color: G,
			margin: "6px 0 0",
			...t
		},
		children: e
	});
}
function Wi({ d: e }) {
	return /* @__PURE__ */ u("svg", {
		width: "18",
		height: "18",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		"aria-hidden": "true",
		children: /* @__PURE__ */ u("path", { d: e })
	});
}
var Gi = {
	barrier: "M12 3l9 16H3L12 3zM12 10v4M12 17h.01",
	assets: "M4 4h16v16H4zM4 10h16M10 10v10",
	try: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3",
	result: "M5 12l5 5 9-10",
	ref: "M4 19V5M4 19h16M8 15v-4M12 15V8M16 15v-6",
	observe: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"
};
function Q({ n: e, icon: t, title: n, hint: r, children: i }) {
	return /* @__PURE__ */ d("section", {
		style: { marginBottom: 36 },
		"aria-labelledby": `sec-${e}`,
		children: [
			/* @__PURE__ */ d("div", {
				style: {
					display: "flex",
					alignItems: "center",
					gap: 10,
					marginBottom: 4,
					color: "var(--accent)"
				},
				children: [/* @__PURE__ */ u(Wi, { d: Gi[t] }), /* @__PURE__ */ d("h2", {
					id: `sec-${e}`,
					style: {
						margin: 0,
						fontSize: 18,
						fontWeight: 650,
						color: W
					},
					children: [
						e,
						". ",
						n
					]
				})]
			}),
			/* @__PURE__ */ u(Z, {
				style: { margin: "0 0 14px 28px" },
				children: r
			}),
			i
		]
	});
}
function Ki({ value: e, label: t, tone: n }) {
	return /* @__PURE__ */ d("div", { children: [/* @__PURE__ */ u("div", {
		className: "wd-num",
		style: {
			fontSize: 34,
			fontWeight: 700,
			lineHeight: 1.1,
			color: n ? q[n].fg : W
		},
		children: e
	}), /* @__PURE__ */ u("div", {
		style: {
			fontSize: 12,
			color: G,
			marginTop: 2
		},
		children: t
	})] });
}
function qi(e) {
	let [r, i] = n(!1);
	return t(() => {
		if (!e || typeof IntersectionObserver > "u") return;
		let t = new IntersectionObserver(([e]) => i(!e.isIntersecting), { threshold: 0 });
		return t.observe(e), () => t.disconnect();
	}, [e]), r;
}
function Ji({ d: e, visible: t }) {
	return /* @__PURE__ */ u("div", {
		className: "wd-sticky",
		children: /* @__PURE__ */ d("div", {
			className: "wd-minibar",
			"data-testid": "mini-verdict",
			"data-visible": t ? "true" : "false",
			"aria-hidden": !t || void 0,
			"aria-label": "Adoption verdict summary",
			children: [
				/* @__PURE__ */ u("strong", {
					style: { color: "var(--text-strong, var(--text))" },
					children: e.targetName
				}),
				/* @__PURE__ */ u(Hi, { d: e }),
				/* @__PURE__ */ u("span", {
					className: "wd-num",
					children: ht(e.adoption)
				}),
				e.adoption.provisional && /* @__PURE__ */ u("span", {
					style: { color: G },
					children: "Provisional (static)"
				})
			]
		})
	});
}
function Yi({ d: e, onCards: t }) {
	let n = e.adoption, r = A[n.verdictKey], i = pt(n);
	return /* @__PURE__ */ d("section", {
		"aria-labelledby": "hero-title",
		style: { marginBottom: 36 },
		"data-testid": "verdict-hero",
		children: [
			/* @__PURE__ */ d("h2", {
				id: "hero-title",
				style: {
					margin: "0 0 10px",
					fontSize: 13,
					fontWeight: 600,
					color: G
				},
				children: [
					"Adoption verdict for",
					" ",
					/* @__PURE__ */ u("span", {
						style: { color: "var(--text-strong, var(--text))" },
						children: e.targetName
					})
				]
			}),
			/* @__PURE__ */ d("div", {
				style: {
					display: "flex",
					flexWrap: "wrap",
					gap: 8,
					alignItems: "center",
					marginBottom: 12
				},
				children: [/* @__PURE__ */ d("span", {
					"data-testid": "baseline",
					style: {
						fontSize: 12.5,
						padding: "2px 9px",
						borderRadius: 999,
						border: `1px solid ${U}`,
						background: "var(--bg-elevated)",
						fontFamily: K
					},
					children: [
						"Baseline: AI-DLC ",
						n.baseline.version,
						" / Target harness:",
						" ",
						n.baseline.harness
					]
				}), n.provisional && /* @__PURE__ */ u(Ui, {})]
			}),
			/* @__PURE__ */ d("div", {
				className: "wd-hero-grid",
				ref: t,
				children: [
					/* @__PURE__ */ u(c, {
						className: "wd-verdict",
						"data-tone": r.tone,
						label: "Adoption verdict",
						value: `${r.symbol} ${r.label}`,
						colorClass: Ri[r.tone],
						title: r.blurb
					}),
					/* @__PURE__ */ u(c, {
						label: "Barriers blocking adoption",
						value: n.counts.total,
						colorClass: n.counts.total > 0 ? Ri.yellow : void 0
					}),
					/* @__PURE__ */ u(c, {
						label: "Auto-fixable",
						value: n.counts.auto
					}),
					/* @__PURE__ */ u(c, {
						label: "Need human work",
						value: n.counts.human
					})
				]
			}),
			/* @__PURE__ */ d(Y, {
				style: { marginTop: 12 },
				children: [
					/* @__PURE__ */ d(X, { children: [
						"Decided by (",
						i.length,
						i.length === 1 ? " item" : " items",
						")"
					] }),
					i.length === 0 ? /* @__PURE__ */ u("p", {
						style: {
							margin: 0,
							fontSize: 14
						},
						children: "No blocking barriers and nothing target-specific unconfirmed."
					}) : /* @__PURE__ */ u("ol", {
						className: "wd-drivers",
						"data-testid": "verdict-drivers",
						children: i.map((e) => e.kind === "barrier" ? /* @__PURE__ */ d("li", { children: [
							/* @__PURE__ */ u(J, {
								tone: "slate",
								title: Ni(e.id),
								children: e.id
							}),
							/* @__PURE__ */ u(J, {
								tone: M[e.remediation].tone,
								children: M[e.remediation].label
							}),
							/* @__PURE__ */ u("span", { children: e.title })
						] }, e.key) : /* @__PURE__ */ d("li", { children: [/* @__PURE__ */ u(J, {
							tone: "gray",
							symbol: "?",
							children: "target-specific unconfirmed"
						}), /* @__PURE__ */ u("span", { children: e.title })] }, e.key))
					}),
					/* @__PURE__ */ u(Z, { children: r.blurb }),
					n.provisional && /* @__PURE__ */ u(Z, { children: "Provisional: static evaluation only. Nothing in the target was built, tested or run." }),
					/* @__PURE__ */ d("p", {
						"data-testid": "measurement",
						style: {
							fontSize: 12.5,
							color: G,
							margin: "12px 0 0",
							fontFamily: K
						},
						children: [
							e.meta.join(" · "),
							" · measured ",
							e.measurement.generatedAt,
							" · engine commit ",
							e.measurement.engineCommit,
							" · target commit",
							" ",
							e.measurement.targetCommit
						]
					}),
					n.aidlc.present ? /* @__PURE__ */ d(Z, { children: [
						"AI-DLC found in target:",
						" ",
						n.aidlc.versions.join(", ") || n.aidlc.version,
						n.aidlc.note ? ` — ${n.aidlc.note}` : ""
					] }) : /* @__PURE__ */ u(Z, { children: "No AI-DLC install found in the target." }),
					/* @__PURE__ */ d("details", {
						style: { marginTop: 12 },
						children: [
							/* @__PURE__ */ u("summary", { children: "Why this verdict (engine reasons, as recorded)" }),
							/* @__PURE__ */ u("ul", {
								style: {
									fontSize: 13,
									color: W,
									lineHeight: 1.6,
									paddingLeft: 18
								},
								children: n.verdictReasons.map((e) => /* @__PURE__ */ u("li", { children: e }, e))
							}),
							/* @__PURE__ */ u(Z, { children: n.decisionRule })
						]
					})
				]
			})
		]
	});
}
function Xi({ label: e, name: t, children: n }) {
	return /* @__PURE__ */ d("li", { children: [/* @__PURE__ */ u("span", { children: e }), /* @__PURE__ */ d("div", { children: [/* @__PURE__ */ u("strong", { children: t }), n] })] });
}
function Zi({ children: e }) {
	return /* @__PURE__ */ u("h3", {
		style: {
			fontSize: 15,
			margin: "18px 0 4px"
		},
		children: e
	});
}
function Qi({ d: e, live: t }) {
	let n = Ai(e), r = Oi(e, t), i = ki(r);
	return /* @__PURE__ */ u(Y, {
		style: { marginBottom: 36 },
		children: /* @__PURE__ */ d("details", {
			"data-testid": "glossary",
			children: [
				/* @__PURE__ */ u("summary", { children: "What do these labels mean? Check ids (C2, R3, …) and treatment ids (t1, t2, …)" }),
				/* @__PURE__ */ d(Z, { children: [
					"A check id is an area letter plus a number. A barrier carries the id of the check that raised it. Ids marked “on this page” appear for",
					" ",
					e.targetName,
					". Hover over an id elsewhere on the page for the same text."
				] }),
				/* @__PURE__ */ u(Zi, { children: "Barrier labels" }),
				/* @__PURE__ */ u(Z, {
					style: { marginTop: 0 },
					children: "Only these checks can raise a barrier that blocks adoption."
				}),
				/* @__PURE__ */ u("ul", {
					className: "wd-gloss",
					"data-testid": "glossary-barriers",
					children: ji().map((e) => /* @__PURE__ */ u(Xi, {
						label: /* @__PURE__ */ u(J, {
							tone: "slate",
							children: e.id
						}),
						name: e.name,
						children: /* @__PURE__ */ u(Z, {
							style: {
								marginTop: 2,
								color: W
							},
							children: e.barrier
						})
					}, e.id))
				}),
				/* @__PURE__ */ u(Zi, { children: "Check labels" }),
				n.map((e) => /* @__PURE__ */ d("div", {
					style: { marginTop: 12 },
					children: [
						/* @__PURE__ */ d(X, { children: [
							e.prefix,
							" · ",
							e.name
						] }),
						/* @__PURE__ */ u(Z, {
							style: { margin: "-4px 0 6px" },
							children: e.summary
						}),
						/* @__PURE__ */ u("ul", {
							className: "wd-gloss",
							"data-testid": `glossary-${e.area}`,
							children: e.checks.map((e) => /* @__PURE__ */ d(Xi, {
								label: /* @__PURE__ */ u(J, {
									tone: e.shown ? "slate" : "gray",
									symbol: e.shown ? "●" : "○",
									children: e.id
								}),
								name: /* @__PURE__ */ d(l, { children: [e.name, e.shown && /* @__PURE__ */ d("span", {
									style: {
										fontWeight: 400,
										fontSize: 12,
										color: G
									},
									children: [" ", "· on this page"]
								})] }),
								children: [
									/* @__PURE__ */ u(Z, {
										style: {
											marginTop: 2,
											color: W
										},
										children: e.summary
									}),
									/* @__PURE__ */ u("div", {
										lang: "ja",
										children: /* @__PURE__ */ u(Z, {
											style: {
												marginTop: 2,
												fontSize: 12
											},
											children: e.meaning
										})
									}),
									Object.entries(e.branches ?? {}).map(([e, t]) => /* @__PURE__ */ d(Z, {
										style: {
											marginTop: 2,
											fontSize: 12
										},
										children: [
											t.when,
											" ",
											/* @__PURE__ */ u("span", {
												lang: "ja",
												children: t.meaning
											})
										]
									}, e))
								]
							}, e.id))
						})
					]
				}, e.area)),
				/* @__PURE__ */ u(Zi, { children: "Treatment labels" }),
				/* @__PURE__ */ u(Z, {
					style: { marginTop: 0 },
					children: Ci
				}),
				/* @__PURE__ */ d("ul", {
					className: "wd-gloss",
					"data-testid": "glossary-treatments",
					children: [r.map((e) => /* @__PURE__ */ u(Xi, {
						label: /* @__PURE__ */ u(J, {
							tone: "slate",
							children: e.id
						}),
						name: /* @__PURE__ */ d(l, { children: [
							e.def?.name ?? "Unknown treatment",
							" ",
							/* @__PURE__ */ u("code", {
								style: {
									fontFamily: K,
									fontWeight: 400
								},
								children: e.kind
							})
						] }),
						children: e.def ? /* @__PURE__ */ d(l, { children: [/* @__PURE__ */ u(Z, {
							style: {
								marginTop: 2,
								color: W
							},
							children: e.def.summary
						}), /* @__PURE__ */ d(Z, {
							style: { marginTop: 2 },
							children: ["Removes: ", e.def.removes]
						})] }) : /* @__PURE__ */ u(Z, {
							style: { marginTop: 2 },
							children: "The engine has no definition for this kind."
						})
					}, `${e.id}:${e.kind}`)), i.map((e) => /* @__PURE__ */ d(Xi, {
						label: /* @__PURE__ */ u(J, {
							tone: "gray",
							symbol: "○",
							children: "not proposed here"
						}),
						name: /* @__PURE__ */ d(l, { children: [
							e.def.name,
							" ",
							/* @__PURE__ */ u("code", {
								style: {
									fontFamily: K,
									fontWeight: 400
								},
								children: e.kind
							})
						] }),
						children: [/* @__PURE__ */ u(Z, {
							style: {
								marginTop: 2,
								color: W
							},
							children: e.def.summary
						}), /* @__PURE__ */ d(Z, {
							style: { marginTop: 2 },
							children: ["Removes: ", e.def.removes]
						})]
					}, e.kind))]
				}),
				/* @__PURE__ */ u(Z, { children: wi })
			]
		})
	});
}
function $i({ items: e }) {
	return e.length === 0 ? /* @__PURE__ */ u(Z, { children: "No matching finding evidence in the data." }) : /* @__PURE__ */ u("ul", {
		style: {
			margin: "8px 0 0",
			padding: 0,
			listStyle: "none",
			fontSize: 12.5
		},
		children: e.map((e, t) => /* @__PURE__ */ d("li", {
			style: {
				padding: "4px 0",
				borderTop: t ? `1px solid ${U}` : "none"
			},
			children: [
				e.file && /* @__PURE__ */ u("code", {
					style: {
						fontFamily: K,
						color: "var(--accent)"
					},
					children: Bt(e)
				}),
				e.value && /* @__PURE__ */ d("span", {
					style: { fontFamily: K },
					children: [" ", e.value]
				}),
				e.note && /* @__PURE__ */ d("span", {
					style: { color: G },
					children: [" — ", e.note]
				})
			]
		}, t))
	});
}
function ea({ b: e, d: t }) {
	let n = M[e.remediation], r = gt(e, t.findings);
	return /* @__PURE__ */ d(Y, { children: [
		/* @__PURE__ */ d("div", {
			style: {
				display: "flex",
				gap: 8,
				flexWrap: "wrap",
				alignItems: "center",
				marginBottom: 8
			},
			children: [
				/* @__PURE__ */ u(J, {
					tone: "slate",
					title: Ni(e.id),
					children: e.id
				}),
				Mi(e.id) && /* @__PURE__ */ u("span", {
					style: {
						fontSize: 12.5,
						fontWeight: 600
					},
					children: Mi(e.id)
				}),
				/* @__PURE__ */ u(J, {
					tone: n.tone,
					children: n.label
				}),
				e.asset && /* @__PURE__ */ u("code", {
					style: {
						fontFamily: K,
						fontSize: 12,
						color: G
					},
					children: e.asset
				})
			]
		}),
		/* @__PURE__ */ u("p", {
			style: {
				fontSize: 14,
				margin: 0,
				lineHeight: 1.5
			},
			children: e.title
		}),
		/* @__PURE__ */ u(X, { children: "Evidence" }),
		/* @__PURE__ */ u($i, { items: r })
	] });
}
function ta({ d: e }) {
	let t = e.adoption, n = t.unconfirmed.filter((e) => e.scope === "target"), r = t.unconfirmed.filter((e) => e.scope === "tool");
	return /* @__PURE__ */ d(Q, {
		n: 1,
		icon: "barrier",
		title: "What blocks adoption?",
		hint: "Barriers stop adoption until removed. Each shows its check id, who can fix it, and the evidence behind it.",
		children: [t.barriers.length === 0 ? /* @__PURE__ */ u(Y, { children: /* @__PURE__ */ u("p", {
			style: {
				margin: 0,
				fontSize: 14
			},
			children: "No barriers found."
		}) }) : /* @__PURE__ */ u("div", {
			style: {
				display: "grid",
				gap: 12
			},
			children: t.barriers.map((t) => /* @__PURE__ */ u(ea, {
				b: t,
				d: e
			}, t.key))
		}), /* @__PURE__ */ d("div", {
			className: "wd-grid",
			style: {
				marginTop: 14,
				gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))"
			},
			children: [/* @__PURE__ */ d(Y, { children: [/* @__PURE__ */ d(X, { children: [
				"Unconfirmed: specific to this target (",
				n.length,
				")"
			] }), n.length === 0 ? /* @__PURE__ */ u(Z, { children: "None. Counted in the verdict only when present." }) : n.map((e) => /* @__PURE__ */ d("div", {
				style: { marginBottom: 8 },
				children: [/* @__PURE__ */ u("p", {
					style: {
						fontSize: 13.5,
						margin: 0
					},
					children: e.message
				}), /* @__PURE__ */ u(Z, { children: e.assets.join(", ") })]
			}, e.message))] }), /* @__PURE__ */ d(Y, {
				style: {
					background: "transparent",
					boxShadow: "none",
					borderStyle: "dashed"
				},
				children: [
					/* @__PURE__ */ d(X, { children: [
						"Note: tool-side unknowns (",
						r.length,
						")"
					] }),
					/* @__PURE__ */ u(Z, {
						style: { marginTop: 0 },
						children: "Unknown for every repository, so not used in the verdict."
					}),
					r.map((e) => /* @__PURE__ */ d("div", {
						style: { marginTop: 8 },
						children: [/* @__PURE__ */ u("p", {
							style: {
								fontSize: 13,
								margin: 0,
								color: G
							},
							children: e.message
						}), /* @__PURE__ */ u(Z, {
							style: { fontSize: 12 },
							children: e.assets.join(", ")
						})]
					}, e.message))
				]
			})]
		})]
	});
}
var na = {
	"as-is": "green",
	convert: "green",
	memory: "yellow",
	kb: "slate",
	manual: "yellow",
	discard: "red"
};
function ra({ x: e }) {
	let t = e.confidence !== "confirmed";
	return /* @__PURE__ */ d("tr", { children: [
		/* @__PURE__ */ d("td", { children: [/* @__PURE__ */ u("code", {
			style: { fontFamily: K },
			children: e.path
		}), e.section && /* @__PURE__ */ u("div", {
			style: { color: G },
			children: e.section
		})] }),
		/* @__PURE__ */ u("td", { children: e.kind }),
		/* @__PURE__ */ u("td", { children: e.receptacle }),
		/* @__PURE__ */ u("td", { children: e.state }),
		/* @__PURE__ */ d("td", { children: [/* @__PURE__ */ u(J, {
			tone: na[e.displayClass] ?? "gray",
			children: y[e.displayClass] ?? e.displayClass
		}), t && /* @__PURE__ */ d("span", {
			style: {
				marginLeft: 6,
				color: G
			},
			children: [
				"(",
				e.confidence === "target-unconfirmed" ? "target unconfirmed" : "tool unconfirmed",
				")"
			]
		})] })
	] });
}
function ia({ d: e }) {
	let t = e.adoption, n = _t(t.inventory), r = t.inventory.filter((e) => !e.outOfScope);
	return /* @__PURE__ */ d(Q, {
		n: 2,
		icon: "assets",
		title: "What happens to its assets?",
		hint: "Where each existing asset lands in AI-DLC, and which ones lose their effect on adoption.",
		children: [
			/* @__PURE__ */ u("div", {
				className: "wd-grid",
				style: { gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))" },
				children: v.map((e) => /* @__PURE__ */ u(Y, { children: /* @__PURE__ */ u(Ki, {
					value: n[e],
					label: y[e],
					tone: n[e] > 0 ? na[e] : void 0
				}) }, e))
			}),
			zt(t.inventory) > 0 && /* @__PURE__ */ d(Z, { children: [zt(t.inventory), " assets out of scope (not classified)"] }),
			/* @__PURE__ */ d("details", {
				style: { marginTop: 14 },
				children: [/* @__PURE__ */ d("summary", { children: [
					"Per-asset landing: receptacle × state (",
					r.length,
					" assets)"
				] }), /* @__PURE__ */ u("div", {
					className: "wd-scroll",
					style: { marginTop: 10 },
					children: /* @__PURE__ */ d("table", {
						className: "wd-table",
						children: [/* @__PURE__ */ u("thead", { children: /* @__PURE__ */ d("tr", { children: [
							/* @__PURE__ */ u("th", { children: "Asset" }),
							/* @__PURE__ */ u("th", { children: "Kind" }),
							/* @__PURE__ */ u("th", { children: "Receptacle" }),
							/* @__PURE__ */ u("th", { children: "State" }),
							/* @__PURE__ */ u("th", { children: "Class" })
						] }) }), /* @__PURE__ */ u("tbody", { children: r.map((e, t) => /* @__PURE__ */ u(ra, { x: e }, `${e.path}#${e.section ?? ""}#${t}`)) })]
					})
				})]
			}),
			/* @__PURE__ */ d("h3", {
				style: {
					fontSize: 15,
					margin: "22px 0 4px"
				},
				children: [
					"Assets that lose their effect on adoption (",
					t.lost.length,
					")"
				]
			}),
			/* @__PURE__ */ u(Z, {
				style: { margin: "0 0 10px" },
				children: "Separate from barriers: these do not block adoption, but they stop binding once adopted."
			}),
			t.lost.length === 0 ? /* @__PURE__ */ u(Y, { children: /* @__PURE__ */ u("p", {
				style: {
					margin: 0,
					fontSize: 14
				},
				children: "Nothing is lost."
			}) }) : /* @__PURE__ */ u("div", {
				className: "wd-scroll",
				style: { maxHeight: 440 },
				children: /* @__PURE__ */ u("div", {
					style: {
						display: "grid",
						gap: 10,
						padding: 10
					},
					children: t.lost.map((e, t) => /* @__PURE__ */ d(Y, {
						style: { padding: 14 },
						children: [
							/* @__PURE__ */ d("div", {
								style: {
									display: "flex",
									gap: 8,
									flexWrap: "wrap",
									alignItems: "center"
								},
								children: [
									/* @__PURE__ */ u(J, {
										tone: "slate",
										children: e.kind
									}),
									e.weight && /* @__PURE__ */ u(J, {
										tone: "yellow",
										children: e.weight
									}),
									/* @__PURE__ */ u("code", {
										style: {
											fontFamily: K,
											fontSize: 12.5
										},
										children: e.path
									}),
									e.section && /* @__PURE__ */ u("span", {
										style: {
											color: G,
											fontSize: 12.5
										},
										children: e.section
									})
								]
							}),
							/* @__PURE__ */ u("p", {
								style: {
									fontSize: 13.5,
									margin: "8px 0 0"
								},
								children: e.why
							}),
							e.notes.length > 0 && /* @__PURE__ */ u("ul", {
								style: {
									fontSize: 12.5,
									color: G,
									margin: "6px 0 0",
									paddingLeft: 18
								},
								children: e.notes.map((e) => /* @__PURE__ */ u("li", { children: e }, e))
							})
						]
					}, `${e.path}#${e.section ?? ""}#${t}`))
				})
			})
		]
	});
}
function aa() {
	try {
		return i();
	} catch {
		return null;
	}
}
function oa() {
	try {
		return typeof window < "u" ? window.localStorage : null;
	} catch {
		return null;
	}
}
function sa() {
	let i = aa(), [o] = n(() => dt(i ? he(i) : null, void 0, rt(oa()))), s = r(o.subscribe, o.getState, o.getState), c = e(() => {
		o.refresh();
	}, [o]);
	return t(() => {
		o.connect();
	}, [o]), a("approval", c), a("slots", c), t(() => {
		if (s.phase !== "active") return;
		let e = setInterval(c, 2e3);
		return () => clearInterval(e);
	}, [s.phase, c]), {
		live: o,
		state: s
	};
}
function ca() {
	let i = aa(), [o] = n(() => zr(i ? he(i) : null, void 0, void 0, Er(oa()))), [s] = n(() => Qn(i ? he(i) : null, void 0, void 0, Un(oa()))), c = r(o.subscribe, o.getState, o.getState), l = r(s.subscribe, s.getState, s.getState), u = e(() => {
		o.refresh(), s.refresh();
	}, [o, s]);
	a("approval", u), a("slots", u), t(() => {
		o.connect();
	}, [o]), t(() => {
		s.connect();
	}, [s]);
	let d = c.phase === "starting" || c.phase === "waiting" || l.phase === "starting" || l.phase === "waiting";
	return t(() => {
		if (!d) return;
		let e = setInterval(u, 2e3);
		return () => clearInterval(e);
	}, [d, u]), {
		live: o,
		state: c,
		picker: s,
		pickerState: l
	};
}
function $({ tone: e, children: t }) {
	let n = q[e];
	return /* @__PURE__ */ u("p", {
		style: {
			fontSize: 12.5,
			margin: "10px 0 0",
			padding: "6px 10px",
			borderRadius: 8,
			background: n.bg,
			border: `1px solid ${n.border}`,
			color: n.fg
		},
		children: t
	});
}
function la({ label: e, value: t, onChange: n, placeholder: r }) {
	return /* @__PURE__ */ d("label", {
		style: {
			display: "block",
			fontSize: 12.5,
			color: G
		},
		children: [e, /* @__PURE__ */ u("input", {
			value: t,
			placeholder: r,
			spellCheck: !1,
			onChange: (e) => n(e.target.value),
			style: {
				display: "block",
				width: "100%",
				boxSizing: "border-box",
				marginTop: 4,
				padding: "6px 8px",
				borderRadius: 8,
				border: `1px solid ${U}`,
				background: "var(--bg)",
				color: W,
				fontFamily: K,
				fontSize: 12.5
			}
		})]
	});
}
var ua = {
	"dry-run": "Dry run (read-only: diagnose and list proposals; nothing copied)",
	apply: "Apply treatments to the copy, then measure build and test",
	other: "Unexpected tool action"
};
function da({ p: e, state: t, live: n }) {
	let r = new Map(t.proposals.map((e) => [e.id, e.kind])), i = t.deciding !== void 0;
	return /* @__PURE__ */ d(Y, {
		style: {
			padding: 14,
			borderColor: q.yellow.border
		},
		children: [
			/* @__PURE__ */ d("div", {
				style: {
					display: "flex",
					gap: 8,
					flexWrap: "wrap"
				},
				children: [
					/* @__PURE__ */ u(J, {
						tone: "yellow",
						children: "Waiting for approval"
					}),
					/* @__PURE__ */ u(J, {
						tone: e.command.kind === "other" ? "red" : "slate",
						children: e.approval.source === "slot-list" ? `Title: ${e.approval.title || "(none)"}` : e.approval.title || e.approval.tool || "tool"
					}),
					e.approval.source === "slot-list" && /* @__PURE__ */ u(J, {
						tone: "gray",
						children: "from the slot list (no history row)"
					})
				]
			}),
			/* @__PURE__ */ u("p", {
				style: {
					fontSize: 14,
					margin: "8px 0 0"
				},
				children: ua[e.command.kind]
			}),
			e.command.kind === "apply" && /* @__PURE__ */ u($, {
				tone: "yellow",
				children: "Approving runs the patient repo's own build and test scripts (and an install with scripts disabled) inside the copy."
			}),
			e.command.ids.length > 0 && /* @__PURE__ */ d(Z, { children: [
				"Treatments:",
				" ",
				e.command.ids.map((e) => r.has(e) ? `${e} (${r.get(e)})` : e).join(", ")
			] }),
			/* @__PURE__ */ u("code", {
				style: {
					display: "block",
					marginTop: 8,
					fontFamily: K,
					fontSize: 12,
					whiteSpace: "pre-wrap",
					wordBreak: "break-all"
				},
				children: e.approval.input || "(no input shown)"
			}),
			e.approval.decidable ? !e.command.approvable && /* @__PURE__ */ d($, {
				tone: "red",
				children: [
					"Approve is not offered here: ",
					e.command.reason,
					". Reject it, or decide in the Crew chat."
				]
			}) : /* @__PURE__ */ d($, {
				tone: "yellow",
				children: [
					"Shown for information: this ",
					e.approval.origin,
					" approval carries no delivery id this page can decide with. Decide it in the Crew chat."
				]
			}),
			/* @__PURE__ */ d("div", {
				style: {
					display: "flex",
					gap: 8,
					marginTop: 10
				},
				children: [/* @__PURE__ */ u(o, {
					onClick: () => void n.approve(e.key),
					disabled: i || !e.approval.decidable || !e.command.approvable,
					children: "Approve"
				}), /* @__PURE__ */ u(o, {
					onClick: () => void n.reject(e.key),
					disabled: i || !e.approval.decidable,
					children: "Reject"
				})]
			})
		]
	});
}
var fa = {
	display: "block",
	width: "100%",
	boxSizing: "border-box",
	marginTop: 4,
	padding: "6px 8px",
	borderRadius: 8,
	border: `1px solid ${U}`,
	background: "var(--bg)",
	color: W,
	fontFamily: K,
	fontSize: 12.5
}, pa = [
	"imported",
	"watched",
	"recent"
];
function ma({ candidates: e, target: t, onPick: n }) {
	let r = ti(e, t);
	return /* @__PURE__ */ d("label", {
		style: {
			display: "block",
			fontSize: 12.5,
			color: G
		},
		children: ["Choose a patient", /* @__PURE__ */ d("select", {
			value: r,
			disabled: e.length === 0,
			onChange: (e) => {
				e.target.value && n(e.target.value);
			},
			style: fa,
			children: [/* @__PURE__ */ u("option", {
				value: "",
				children: e.length === 0 ? "(no candidates yet: type a path above)" : r ? "Choose another patient…" : "Choose a patient… (or type any path above)"
			}), pa.map((t) => {
				let n = e.filter((e) => e.group === t);
				return n.length === 0 ? null : /* @__PURE__ */ u("optgroup", {
					label: $r[t],
					children: n.map((e) => /* @__PURE__ */ d("option", {
						value: e.path,
						children: [
							e.name,
							" · ",
							e.path
						]
					}, e.path))
				}, t);
			})]
		})]
	});
}
function ha({ imp: e, appDir: t }) {
	let n = e.pickerState, r = n.list, i = In(r, ""), a = n.phase === "starting" || n.phase === "waiting" || n.deciding !== void 0;
	return /* @__PURE__ */ d("div", {
		style: {
			fontSize: 12.5,
			color: G
		},
		children: [
			/* @__PURE__ */ d("div", {
				style: {
					display: "flex",
					gap: 8,
					alignItems: "center",
					flexWrap: "wrap"
				},
				children: [/* @__PURE__ */ u(o, {
					onClick: () => void e.picker.start(t),
					disabled: !t || a,
					children: r ? "Reload imported projects" : "Load imported projects"
				}), /* @__PURE__ */ u("span", { children: t ? i.label : "Enter the Wall Doctor checkout first." })]
			}),
			n.pending.map((t) => /* @__PURE__ */ d(Y, {
				style: {
					padding: 12,
					marginTop: 10,
					borderColor: q.yellow.border
				},
				children: [
					/* @__PURE__ */ u(J, {
						tone: "yellow",
						children: "Listing waiting for approval (read-only)"
					}),
					/* @__PURE__ */ u("code", {
						style: {
							display: "block",
							marginTop: 8,
							fontFamily: K,
							fontSize: 12,
							wordBreak: "break-all"
						},
						children: t.approval.input || "(no input shown)"
					}),
					!t.approvable && /* @__PURE__ */ d($, {
						tone: "red",
						children: [
							"Approve is not offered here: ",
							t.reason,
							"."
						]
					}),
					/* @__PURE__ */ d("div", {
						style: {
							display: "flex",
							gap: 8,
							marginTop: 10
						},
						children: [/* @__PURE__ */ u(o, {
							onClick: () => void e.picker.approve(t.key),
							disabled: n.deciding !== void 0 || !t.approvable,
							children: "Approve"
						}), /* @__PURE__ */ u(o, {
							onClick: () => void e.picker.reject(t.key),
							disabled: n.deciding !== void 0,
							children: "Reject"
						})]
					})
				]
			}, t.key)),
			n.phase === "waiting" && n.pending.length === 0 && /* @__PURE__ */ u(Z, { children: "Waiting for the listing command…" }),
			n.slot && (n.phase === "waiting" || n.phase === "failed") && /* @__PURE__ */ d(Z, { children: [
				"Listing session: ",
				n.slot,
				n.rediscovered ? " (picked up again)" : "",
				n.stats ? ` · last read: ${n.stats.rows} rows, ${n.stats.permissionRows} approval rows (${n.stats.pendingRows} open)` : " · not read yet"
			] }),
			n.error && /* @__PURE__ */ u($, {
				tone: "red",
				children: n.error
			})
		]
	});
}
function ga({ imp: e, appDir: t }) {
	let [r, i] = n(""), a = e.state, s = or(r), c = a.phase === "starting" || a.phase === "waiting" || a.deciding !== void 0;
	return /* @__PURE__ */ d("div", {
		style: {
			padding: 10,
			borderRadius: 8,
			border: `1px dashed ${U}`
		},
		children: [
			/* @__PURE__ */ u(la, {
				label: "Or import a repository by URL (shallow clone into Wall Doctor's imports area; the clone is only read)",
				placeholder: "https://github.com/owner/repo",
				value: r,
				onChange: i
			}),
			r && !s.ok && /* @__PURE__ */ u($, {
				tone: "red",
				children: s.error
			}),
			/* @__PURE__ */ u("div", {
				style: { marginTop: 8 },
				children: /* @__PURE__ */ u(o, {
					onClick: () => void e.live.start(t, r),
					disabled: !s.ok || !t || c,
					children: "Import from URL"
				})
			}),
			a.pending.map((t) => /* @__PURE__ */ d(Y, {
				style: {
					padding: 12,
					marginTop: 10,
					borderColor: q.yellow.border
				},
				children: [
					/* @__PURE__ */ u(J, {
						tone: "yellow",
						children: "Import waiting for approval"
					}),
					/* @__PURE__ */ u("code", {
						style: {
							display: "block",
							marginTop: 8,
							fontFamily: K,
							fontSize: 12,
							wordBreak: "break-all"
						},
						children: t.approval.input || "(no input shown)"
					}),
					!t.approvable && /* @__PURE__ */ d($, {
						tone: "red",
						children: [
							"Approve is not offered here: ",
							t.reason,
							"."
						]
					}),
					/* @__PURE__ */ d("div", {
						style: {
							display: "flex",
							gap: 8,
							marginTop: 10
						},
						children: [/* @__PURE__ */ u(o, {
							onClick: () => void e.live.approve(t.key),
							disabled: a.deciding !== void 0 || !t.approvable,
							children: "Approve"
						}), /* @__PURE__ */ u(o, {
							onClick: () => void e.live.reject(t.key),
							disabled: a.deciding !== void 0,
							children: "Reject"
						})]
					})
				]
			}, t.key)),
			a.phase === "waiting" && a.pending.length === 0 && !a.relayed && /* @__PURE__ */ u(Z, { children: "Waiting for the import command…" }),
			a.phase === "imported" && a.imported && /* @__PURE__ */ d($, {
				tone: "green",
				children: [
					"Imported ",
					a.imported.name,
					" to ",
					a.imported.path,
					". It is now the patient repo below."
				]
			}),
			a.relayed && !a.imported && /* @__PURE__ */ d($, {
				tone: "yellow",
				children: [
					"The agent reported ",
					a.relayed.path,
					", but not from the command's own output, so it was not used. Check it and enter it as the patient repo yourself."
				]
			}),
			a.slot && a.phase !== "starting" && /* @__PURE__ */ d(Z, { children: [
				"Import session: ",
				a.slot,
				a.rediscovered ? " (picked up again)" : "",
				a.phase === "imported" ? " · result adopted" : "",
				a.phase === "failed" ? " · import failed" : "",
				a.phase === "ended" ? " · ended without a result" : "",
				a.stats ? ` · last read: ${a.stats.rows} rows, ${a.stats.permissionRows} approval rows (${a.stats.pendingRows} open)` : " · not read yet"
			] }),
			a.error && /* @__PURE__ */ u($, {
				tone: "red",
				children: a.error
			})
		]
	});
}
function _a() {
	let e = aa(), [r] = n(() => e ? (t) => e.get(t) : null), [i, a] = n({ status: "checking" });
	return t(() => {
		let e = !0;
		return ci(r).then((t) => {
			e && a(t);
		}), () => {
			e = !1;
		};
	}, [r]), i;
}
function va({ label: e, path: t, children: n }) {
	return /* @__PURE__ */ d("div", {
		style: {
			fontSize: 12.5,
			color: G
		},
		children: [
			e,
			/* @__PURE__ */ u("code", {
				style: {
					display: "block",
					marginTop: 4,
					padding: "6px 8px",
					borderRadius: 8,
					border: `1px dashed ${U}`,
					color: W,
					fontFamily: K,
					fontSize: 12.5,
					wordBreak: "break-all"
				},
				children: t
			}),
			n
		]
	});
}
var ya = "Wall Doctor checkout on the Crew host";
function ba({ value: e, detection: t, onChange: n }) {
	let r = /* @__PURE__ */ u(la, {
		label: ya,
		placeholder: "/path/to/kiro-crew-aidlc-wall-doctor",
		value: e,
		onChange: n
	});
	return t.status === "found" && e.trim() === t.path ? /* @__PURE__ */ d(va, {
		label: ya,
		path: t.path,
		children: [/* @__PURE__ */ u(Z, {
			style: { marginTop: 4 },
			children: "From the app's install record on the Gateway (the folder it was installed from)."
		}), /* @__PURE__ */ d("details", {
			style: { marginTop: 4 },
			children: [/* @__PURE__ */ u("summary", {
				style: { cursor: "pointer" },
				children: "Advanced: change it"
			}), /* @__PURE__ */ u("div", {
				style: { marginTop: 6 },
				children: r
			})]
		})]
	}) : /* @__PURE__ */ d("div", { children: [
		r,
		t.status === "checking" && /* @__PURE__ */ u(Z, {
			style: { marginTop: 4 },
			children: "Reading the app's install record…"
		}),
		t.status === "found" && /* @__PURE__ */ d(Z, {
			style: { marginTop: 4 },
			children: [
				"The app's install record names",
				" ",
				/* @__PURE__ */ u("code", {
					style: { fontFamily: K },
					children: t.path
				}),
				".",
				" ",
				/* @__PURE__ */ u(o, {
					onClick: () => n(t.path),
					children: "Use it"
				})
			]
		}),
		t.status === "unavailable" && /* @__PURE__ */ d(Z, {
			style: { marginTop: 4 },
			children: [
				"Not detected: ",
				t.reason,
				". Enter it by hand; this page keeps it as a draft."
			]
		})
	] });
}
var xa = "Copy directory (empty or new; treatments run only here)";
function Sa({ bound: e, override: t, view: n, onChange: r }) {
	return e ? /* @__PURE__ */ u(va, {
		label: xa,
		path: e,
		children: /* @__PURE__ */ u(Z, {
			style: { marginTop: 4 },
			children: "This session's copy directory."
		})
	}) : t || !n.ok ? /* @__PURE__ */ d("div", { children: [/* @__PURE__ */ u(la, {
		label: xa,
		placeholder: "/path/to/an/empty/or/new/directory",
		value: t,
		onChange: r
	}), n.ok ? /* @__PURE__ */ d(Z, {
		style: { marginTop: 4 },
		children: [
			"Override for this run only.",
			" ",
			/* @__PURE__ */ u(o, {
				onClick: () => r(""),
				children: "Use the generated path"
			})
		]
	}) : !t && /* @__PURE__ */ u(Z, {
		style: { marginTop: 4 },
		children: n.reason
	})] }) : /* @__PURE__ */ u(va, {
		label: xa,
		path: n.path,
		children: /* @__PURE__ */ d(Z, {
			style: { marginTop: 4 },
			children: [
				"Generated for this run under",
				" ",
				/* @__PURE__ */ d("code", {
					style: { fontFamily: K },
					children: [
						n.home.home,
						"/",
						Kr
					]
				}),
				" ",
				"(home directory from ",
				Gr[n.home.source],
				"). A new one is made for the next run. The commands below pin this exact path.",
				" ",
				/* @__PURE__ */ u(o, {
					onClick: () => r(n.path),
					children: "Change"
				})
			]
		})
	});
}
function Ca({ state: e, live: r, imp: i }) {
	let [a] = n(() => at(oa())), [s, c] = n(() => ({
		...e.config ?? a.load() ?? {
			appDir: "",
			target: "",
			copyDir: ""
		},
		copyDir: ""
	}));
	t(() => {
		a.save({
			...s,
			copyDir: ""
		});
	}, [a, s]);
	let [l, f] = n(e.config);
	e.config !== l && (f(e.config), e.config && c({
		...e.config,
		copyDir: ""
	}));
	let [p, m] = n(() => qr(/* @__PURE__ */ new Date())), [h, g] = n(e.phase);
	e.phase !== h && (g(e.phase), e.phase === "idle" && m(qr(/* @__PURE__ */ new Date())));
	let _ = _a(), [v, y] = n(_);
	_ !== v && (y(_), _.status === "found" && !s.appDir.trim() && c((e) => ({
		...e,
		appDir: _.path
	})));
	let [ee] = n(() => ai(oa())), [b, x] = n(() => ee.load()), S = i?.live, te = i?.picker;
	t(() => {
		if (!S) return;
		let e = S.getState().imported?.path;
		return S.subscribe(() => {
			let t = S.getState(), n = t.imported?.path;
			n && n !== e && (e = n, c((e) => ({
				...e,
				target: n
			})), t.list ? te?.adopt(t.list) : t.appDir && te?.start(t.appDir));
		});
	}, [S, te]);
	let ne = Wr(i?.pickerState.list?.area ?? i?.state.imported?.area, s.appDir), re = Yr(s.target, ne, p), ie = e.phase === "idle" ? void 0 : e.config, C = ie ?? {
		appDir: s.appDir.trim(),
		target: s.target.trim(),
		copyDir: Xr(s.copyDir, re)
	}, ae = ei({
		imported: i ? In(i.pickerState.list, "").options : [],
		home: ne,
		appDir: s.appDir,
		recent: b
	}), oe = Se(C), se = C.appDir && C.target && C.copyDir, ce = Xe[N(e).status];
	return /* @__PURE__ */ d(Y, {
		style: { marginTop: 14 },
		children: [
			/* @__PURE__ */ d("div", {
				style: {
					display: "flex",
					gap: 8,
					alignItems: "center",
					flexWrap: "wrap"
				},
				children: [
					/* @__PURE__ */ u(J, {
						tone: "green",
						children: "Gateway connected"
					}),
					/* @__PURE__ */ u(J, {
						tone: ce.tone,
						children: ce.label
					}),
					/* @__PURE__ */ u(X, { children: "Live treatment (Kiro Crew)" })
				]
			}),
			/* @__PURE__ */ d(Z, { children: [
				"Starts a session run by the ",
				N(e).operator,
				". It diagnoses the patient read-only, prints the adoption diagnosis, and proposes treatments. Every command it wants to run waits here for your decision. Approved treatments run only in the copy directory. The Gateway approval mode must be interactive; this page does not change it."
			] }),
			/* @__PURE__ */ d("div", {
				style: {
					display: "grid",
					gap: 10,
					marginTop: 12
				},
				children: [
					/* @__PURE__ */ u(ba, {
						value: s.appDir,
						detection: _,
						onChange: (e) => c((t) => ({
							...t,
							appDir: e
						}))
					}),
					/* @__PURE__ */ u(la, {
						label: "Patient repo (read-only, never modified)",
						placeholder: "/path/to/dead-memo-cli",
						value: s.target,
						onChange: (e) => c({
							...s,
							target: e
						})
					}),
					/* @__PURE__ */ u(ma, {
						candidates: ae,
						target: s.target,
						onPick: (e) => c((t) => ({
							...t,
							target: e
						}))
					}),
					i && /* @__PURE__ */ u(ha, {
						imp: i,
						appDir: s.appDir
					}),
					i && /* @__PURE__ */ u(ga, {
						imp: i,
						appDir: s.appDir
					}),
					/* @__PURE__ */ u(Sa, {
						bound: ie?.copyDir,
						override: s.copyDir,
						view: re,
						onChange: (e) => c((t) => ({
							...t,
							copyDir: e
						}))
					})
				]
			}),
			se && oe.length > 0 && /* @__PURE__ */ u($, {
				tone: "red",
				children: oe.join(". ")
			}),
			/* @__PURE__ */ d("div", {
				style: { marginTop: 12 },
				children: [/* @__PURE__ */ u(o, {
					onClick: () => {
						x(ee.add(C.target)), r.start(C);
					},
					disabled: !se || oe.length > 0 || e.phase !== "idle",
					children: e.phase === "starting" ? "Starting…" : "Start diagnostician session"
				}), e.phase === "active" && /* @__PURE__ */ u(Z, {
					style: {
						display: "inline",
						marginLeft: 10
					},
					children: "One session per live entry: Discard it to start another."
				})]
			}),
			e.slot && /* @__PURE__ */ d(Z, {
				style: {
					fontFamily: K,
					fontSize: 12
				},
				children: [
					"Session: ",
					e.slot,
					e.reattachSource === "saved" ? " (picked up again from this page's saved record)" : e.reattachSource === "gateway" ? " (found again in the Gateway session list)" : "",
					e.stats ? ` · last read: ${e.stats.rows} rows, ${e.stats.permissionRows} approval rows (${e.stats.pendingRows} open)` : ""
				]
			}),
			e.error && /* @__PURE__ */ u($, {
				tone: "red",
				children: e.error
			}),
			e.unboundResults > 0 && /* @__PURE__ */ d($, {
				tone: "red",
				children: [e.unboundResults, " treatment result(s) appeared that no approval on this page explains. They are not shown as live. Check that the Gateway approval mode is interactive."]
			}),
			e.phase === "active" && /* @__PURE__ */ d("div", {
				style: {
					display: "grid",
					gap: 10,
					marginTop: 14
				},
				children: [/* @__PURE__ */ d(X, { children: [
					"Pending approvals (",
					e.pending.length,
					")"
				] }), e.pending.length === 0 ? /* @__PURE__ */ u(Z, {
					style: { marginTop: 0 },
					children: "Nothing is waiting. The agent may still be working."
				}) : e.pending.map((t) => /* @__PURE__ */ u(da, {
					p: t,
					state: e,
					live: r
				}, t.key))]
			}),
			e.decisions.length > 0 && /* @__PURE__ */ d("div", {
				style: { marginTop: 14 },
				children: [/* @__PURE__ */ d(X, { children: [
					"Decisions sent (",
					e.decisions.length,
					")"
				] }), /* @__PURE__ */ u("ul", {
					style: {
						margin: 0,
						paddingLeft: 18,
						fontSize: 12.5
					},
					children: e.decisions.map((e) => /* @__PURE__ */ d("li", { children: [
						/* @__PURE__ */ u("span", {
							style: { color: e.decision === "approved" ? q.green.fg : q.red.fg },
							children: e.decision
						}),
						" ",
						e.kind,
						e.ids.length > 0 ? ` ${e.ids.join(",")}` : "",
						" ",
						/* @__PURE__ */ u("span", {
							style: { color: G },
							children: e.at
						})
					] }, e.key))
				})]
			})
		]
	});
}
function wa({ d: e, reason: t }) {
	let [r, i] = n({}), a = e.treatment?.proposals ?? [];
	return /* @__PURE__ */ d(Y, {
		style: {
			marginTop: 14,
			borderStyle: "dashed"
		},
		children: [
			/* @__PURE__ */ u(J, {
				tone: "gray",
				children: "Local display (Gateway not connected)"
			}),
			/* @__PURE__ */ d(Z, { children: ["Approve and Reject here only change this page. Nothing is sent and nothing runs. Section 4 shows the recorded result.", t ? ` Reason: ${t}` : ""] }),
			a.map((e) => /* @__PURE__ */ d("div", {
				style: {
					display: "flex",
					gap: 8,
					alignItems: "center",
					flexWrap: "wrap",
					marginTop: 10
				},
				children: [
					/* @__PURE__ */ u(J, {
						tone: "slate",
						children: e.id
					}),
					/* @__PURE__ */ u("span", {
						style: { fontSize: 13.5 },
						children: e.name
					}),
					/* @__PURE__ */ u(o, {
						onClick: () => i({
							...r,
							[e.id]: "approved"
						}),
						disabled: r[e.id] !== void 0,
						children: "Approve"
					}),
					/* @__PURE__ */ u(o, {
						onClick: () => i({
							...r,
							[e.id]: "rejected"
						}),
						disabled: r[e.id] !== void 0,
						children: "Reject"
					}),
					r[e.id] && /* @__PURE__ */ d("span", {
						style: {
							fontSize: 12.5,
							color: G
						},
						children: [r[e.id], " (local only, not run)"]
					})
				]
			}, e.id))
		]
	});
}
function Ta({ lt: e }) {
	let t = e.state;
	return t.connection === "checking" ? /* @__PURE__ */ u(Z, {
		style: { marginTop: 14 },
		children: "Checking the Gateway…"
	}) : t.connection === "unavailable" ? /* @__PURE__ */ d(Y, {
		style: {
			marginTop: 14,
			borderStyle: "dashed"
		},
		children: [/* @__PURE__ */ u(J, {
			tone: "gray",
			children: "Gateway not connected"
		}), /* @__PURE__ */ d(Z, { children: ["A live session needs the Kiro Crew Gateway. Nothing is sent and nothing runs.", t.connectionError ? ` Reason: ${t.connectionError}` : ""] })]
	}) : /* @__PURE__ */ u(Ca, {
		state: t,
		live: e.live,
		imp: e.imp
	});
}
function Ea({ d: e, lt: t }) {
	let n = e.treatment;
	return /* @__PURE__ */ d(Q, {
		n: 3,
		icon: "try",
		title: "What can be tried?",
		hint: "Treatments that try to remove barriers. Shown only where a treatment record exists.",
		children: [
			n ? /* @__PURE__ */ u(Y, { children: n.proposals.map((e, t) => /* @__PURE__ */ d("div", {
				style: {
					padding: "10px 0",
					borderTop: t ? `1px solid ${U}` : "none"
				},
				children: [/* @__PURE__ */ d("p", {
					style: {
						fontSize: 14,
						margin: 0
					},
					children: [
						/* @__PURE__ */ u(J, {
							tone: "slate",
							title: Pi(e.id, e.name),
							children: e.id
						}),
						" ",
						/* @__PURE__ */ u("strong", { children: e.name })
					]
				}), /* @__PURE__ */ u(Z, { children: e.detail })]
			}, e.id)) }) : /* @__PURE__ */ d(Y, { children: [/* @__PURE__ */ u("p", {
				style: {
					margin: 0,
					fontSize: 14
				},
				children: "No treatment record for this dataset."
			}), /* @__PURE__ */ u(Z, { children: "No proposals are shown because none were produced." })] }),
			n && t?.state.connection === "unavailable" && /* @__PURE__ */ u(wa, {
				d: e,
				reason: t.state.connectionError
			}),
			t?.state.connection === "connected" && /* @__PURE__ */ u(Z, {
				style: { marginTop: 10 },
				children: "To run a live session on a patient of your choice, use the Live session button at the top. This built-in example stays as recorded."
			})
		]
	});
}
function Da() {
	return /* @__PURE__ */ d("div", {
		"data-testid": "trust-legend",
		role: "note",
		"aria-label": "How to read the source badges",
		style: {
			display: "grid",
			gap: 6,
			marginBottom: 14,
			padding: "10px 12px",
			border: `1px solid ${U}`,
			borderRadius: 10,
			fontSize: 12.5
		},
		children: [ft.map((e) => /* @__PURE__ */ d("div", {
			style: {
				display: "flex",
				gap: 10,
				alignItems: "center",
				flexWrap: "wrap"
			},
			children: [/* @__PURE__ */ u(Vi, { trust: e }), /* @__PURE__ */ u("span", {
				style: { color: G },
				children: j[e].meaning
			})]
		}, e)), /* @__PURE__ */ d("div", {
			style: {
				display: "flex",
				gap: 10,
				alignItems: "center",
				flexWrap: "wrap"
			},
			children: [/* @__PURE__ */ u(Oa, {}), /* @__PURE__ */ u("span", {
				style: { color: G },
				children: Dt.meaning
			})]
		})]
	});
}
function Oa() {
	return /* @__PURE__ */ u("span", {
		"data-source": "reference",
		title: Dt.meaning,
		style: {
			fontSize: 12,
			fontWeight: 600,
			color: G
		},
		children: Dt.label
	});
}
function ka({ source: e }) {
	return e === "reference" ? /* @__PURE__ */ u(Oa, {}) : /* @__PURE__ */ u(Vi, { trust: e });
}
function Aa({ row: e }) {
	if (!e.direction) return /* @__PURE__ */ u("span", {
		style: { color: G },
		children: e.delta
	});
	let t = q[Ct[e.direction]];
	return /* @__PURE__ */ d("span", {
		"data-direction": e.direction,
		style: { color: t.fg },
		children: [
			/* @__PURE__ */ d("span", {
				"aria-hidden": "true",
				children: [Tt[e.direction], " "]
			}),
			e.delta && /* @__PURE__ */ d("span", {
				className: "wd-num",
				children: [e.delta, " "]
			}),
			wt[e.direction]
		]
	});
}
function ja({ row: e, reasons: t }) {
	let n = (e, t) => /* @__PURE__ */ d("div", {
		style: { marginTop: 4 },
		children: [/* @__PURE__ */ u("span", {
			style: { fontWeight: 600 },
			children: e
		}), /* @__PURE__ */ u("ul", {
			style: {
				margin: "2px 0 0",
				paddingLeft: 18
			},
			children: t.map((e, t) => /* @__PURE__ */ u("li", { children: e }, t))
		})]
	});
	return /* @__PURE__ */ d("div", {
		style: {
			fontSize: 12.5,
			color: G
		},
		children: [
			e.direction === "unchanged" ? `Verdict unchanged by the treatment: ${e.after}. Reasons the evaluation gives:` : "Reasons the evaluation gives:",
			n("After (treated copy)", t.after),
			n("Before (pristine copy)", t.before)
		]
	});
}
function Ma({ rows: e }) {
	return /* @__PURE__ */ u("div", {
		className: "wd-scroll",
		style: { maxHeight: "none" },
		children: /* @__PURE__ */ d("table", {
			className: "wd-table wd-delta",
			"data-testid": "delta-table",
			children: [/* @__PURE__ */ u("thead", { children: /* @__PURE__ */ d("tr", { children: [
				/* @__PURE__ */ u("th", {
					scope: "col",
					children: "Metric"
				}),
				/* @__PURE__ */ u("th", {
					scope: "col",
					children: "Source"
				}),
				/* @__PURE__ */ u("th", {
					scope: "col",
					className: "wd-n",
					children: "Before"
				}),
				/* @__PURE__ */ u("th", {
					scope: "col",
					className: "wd-n",
					children: "After"
				}),
				/* @__PURE__ */ u("th", {
					scope: "col",
					className: "wd-n",
					children: "Δ"
				}),
				/* @__PURE__ */ u("th", {
					scope: "col",
					children: "Where the values come from"
				})
			] }) }), /* @__PURE__ */ u("tbody", { children: Ot.flatMap((t) => {
				let n = e.filter((e) => e.group === t);
				return n.length === 0 ? [] : [/* @__PURE__ */ u("tr", {
					className: "wd-group",
					children: /* @__PURE__ */ u("td", {
						colSpan: 6,
						children: kt[t]
					})
				}, `g-${t}`), ...n.flatMap((e) => [/* @__PURE__ */ d("tr", {
					"data-source": e.source,
					children: [
						/* @__PURE__ */ u("th", {
							scope: "row",
							children: e.metric
						}),
						/* @__PURE__ */ u("td", { children: /* @__PURE__ */ u(ka, { source: e.source }) }),
						/* @__PURE__ */ u("td", {
							className: "wd-n",
							style: { color: G },
							children: e.before
						}),
						/* @__PURE__ */ u("td", {
							className: "wd-n",
							style: { fontWeight: 700 },
							children: e.after
						}),
						/* @__PURE__ */ u("td", {
							className: "wd-n",
							children: /* @__PURE__ */ u(Aa, { row: e })
						}),
						/* @__PURE__ */ u("td", {
							style: {
								fontFamily: K,
								fontSize: 12,
								color: G
							},
							children: e.provenance
						})
					]
				}, e.key), ...e.reasons ? [/* @__PURE__ */ u("tr", {
					"data-testid": "verdict-reasons",
					children: /* @__PURE__ */ u("td", {
						colSpan: 6,
						children: /* @__PURE__ */ u(ja, {
							row: e,
							reasons: e.reasons
						})
					})
				}, `${e.key}-reasons`)] : []])];
			}) })]
		})
	});
}
function Na({ r: e }) {
	let t = e.result;
	return /* @__PURE__ */ d(Y, {
		style: {
			marginBottom: 14,
			borderColor: q.green.border
		},
		children: [/* @__PURE__ */ d("div", {
			style: {
				display: "flex",
				gap: 10,
				alignItems: "center",
				flexWrap: "wrap"
			},
			children: [/* @__PURE__ */ u(Vi, { trust: "live" }), /* @__PURE__ */ u(J, {
				tone: t.revivalVerified ? "green" : "red",
				symbol: t.revivalVerified ? "✓" : "✕",
				children: t.revivalVerified ? "Build + test pass in the treated copy" : "Not verified: build or test did not exit 0"
			})]
		}), /* @__PURE__ */ d(Z, { children: [
			"Measured by the run you approved on this page: treatments",
			" ",
			t.applied.join(", "),
			" applied in",
			" ",
			/* @__PURE__ */ u("code", {
				style: { fontFamily: K },
				children: t.copyDir
			}),
			t.generatedAt ? ` at ${t.generatedAt}` : "",
			". Read from the command's own output. The patient repo was not modified."
		] })]
	});
}
function Pa({ r: e }) {
	let t = e.result;
	return /* @__PURE__ */ d(Y, {
		style: {
			marginBottom: 14,
			borderStyle: "dashed",
			background: "transparent",
			boxShadow: "none"
		},
		children: [/* @__PURE__ */ u(Vi, { trust: "relayed" }), /* @__PURE__ */ d(Z, { children: [
			"The agent's reply contains a result line for the run you approved (",
			t.applied.join(", ") || "no treatments applied",
			"), but the command's own output was not found in the session history. Its values are not shown here because nothing measured them. Check the session transcript."
		] })]
	});
}
function Fa({ d: e, live: t, relayed: n }) {
	let r = e.treatment, i = r?.after, a = jt(e, t, n);
	return /* @__PURE__ */ d(Q, {
		n: 4,
		icon: "result",
		title: "Did it work?",
		hint: "Before | After | Δ for each value, with its source. ▲ improved, ▼ worse, ◆ changed with no clear direction, = unchanged.",
		children: [
			/* @__PURE__ */ u(Da, {}),
			t && /* @__PURE__ */ u(Na, { r: t }),
			!t && n && /* @__PURE__ */ u(Pa, { r: n }),
			!r || !i ? /* @__PURE__ */ u(Y, {
				style: { marginBottom: 14 },
				children: /* @__PURE__ */ u("p", {
					style: {
						margin: 0,
						fontSize: 14
					},
					children: "No measurement: this dataset has no treatment record."
				})
			}) : /* @__PURE__ */ d(Y, {
				style: { marginBottom: 14 },
				children: [
					/* @__PURE__ */ d("div", {
						style: {
							display: "flex",
							gap: 10,
							alignItems: "center",
							flexWrap: "wrap"
						},
						children: [
							/* @__PURE__ */ u(Vi, { trust: "recorded" }),
							/* @__PURE__ */ u(J, {
								tone: r.revival.verified ? "green" : "red",
								symbol: r.revival.verified ? "✓" : "✕",
								children: r.revival.verified ? "Build + test pass (verified)" : "Not verified"
							}),
							i.build.after === 0 && i.test.after === 0 && /* @__PURE__ */ u("span", {
								style: {
									fontSize: 13,
									color: G
								},
								children: "Legacy revival check: build and test both exit 0 on the treated copy."
							})
						]
					}),
					/* @__PURE__ */ u(Z, { children: r.revival.note }),
					/* @__PURE__ */ u("p", {
						"data-testid": "legacy-caveat",
						style: {
							fontSize: 12.5,
							margin: "10px 0 0",
							padding: "6px 10px",
							borderRadius: 8,
							background: q.slate.bg,
							border: `1px solid ${q.slate.border}`,
							color: q.slate.fg
						},
						children: r.adoption ? "The build/test values and the legacy rows were measured under the earlier (legacy axis-score) premise. The adoption verdict row re-runs the same static evaluation on the treated copy: it is provisional too, and the verdict above stays the one for the untreated target." : "This record was measured under the earlier (legacy axis-score) premise. It does not verify the adoption verdict above, which remains a static, provisional evaluation."
					})
				]
			}),
			a.length > 0 && /* @__PURE__ */ u(Ma, { rows: a }),
			r && i && /* @__PURE__ */ u(Z, { children: "Inside the treatment record, the build and test exit codes and, when shown, the adoption verdict and barrier counts are pairs from the same run (pristine copy → treated copy). The adoption verdict comes from the same evaluation as npm run evaluate, re-run on each copy; it is shown even when it did not change, with the reasons the evaluation gives. Barrier counts come from re-running the static diagnosis on the treated copy: they are provisional, and AI-DLC itself was not run. A kind is listed when it is non-zero on either side, and a lower count is better. A barrier that needs a human decision (such as C3) can also drop, because the tech.md rewrite removed the lines it pointed at. That is a static result, not a decision someone made: the treatment report lists the superseded and deleted lines to review. The legacy rows compare the current untreated diagnosis with the recorded outcome. Axes not listed were not re-measured. Exit codes: 0 is success, so a lower code is better." })
		]
	});
}
function Ia({ axis: e, score: t }) {
	let n = Rt(t), r = h[e];
	return /* @__PURE__ */ d(Y, {
		style: { padding: 14 },
		children: [
			/* @__PURE__ */ d(X, { children: [r, /* @__PURE__ */ d("span", {
				style: {
					textTransform: "none",
					letterSpacing: 0
				},
				children: [" ", g[e]]
			})] }),
			/* @__PURE__ */ u("div", {
				className: "wd-num",
				style: {
					fontSize: 24,
					fontWeight: 700
				},
				children: t === null ? "n/a" : t
			}),
			/* @__PURE__ */ u("div", {
				role: "img",
				"aria-label": Lt(r, t),
				style: {
					height: 6,
					borderRadius: 999,
					background: "var(--bg-hover)",
					marginTop: 8,
					overflow: "hidden"
				},
				children: /* @__PURE__ */ u("div", { style: {
					width: `${t ?? 0}%`,
					height: "100%",
					background: zi[n === "green" || n === "yellow" || n === "red" ? n : "gray"]
				} })
			}),
			t === null && /* @__PURE__ */ u(Z, {
				style: { fontSize: 12 },
				children: Fi
			})
		]
	});
}
function La({ d: e }) {
	return /* @__PURE__ */ d(Q, {
		n: 5,
		icon: "ref",
		title: "Reference: legacy scores",
		hint: "Earlier 5-axis score and verdict ('dead project revival' premise). For reference only; the adoption verdict above is the primary judgment.",
		children: [
			/* @__PURE__ */ u("div", {
				className: "wd-grid",
				style: { gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))" },
				children: m.map((t) => /* @__PURE__ */ u(Ia, {
					axis: t,
					score: e.scores[t]
				}, t))
			}),
			/* @__PURE__ */ d(Y, {
				style: { marginTop: 14 },
				children: [/* @__PURE__ */ d("div", {
					style: {
						display: "flex",
						flexWrap: "wrap",
						gap: 28
					},
					children: [
						/* @__PURE__ */ d("div", { children: [
							/* @__PURE__ */ u(X, { children: "Legacy verdict" }),
							/* @__PURE__ */ u(J, {
								tone: "gray",
								children: e.verdict
							}),
							e.migrationDifficulty && /* @__PURE__ */ d(Z, { children: ["Migration difficulty: ", e.migrationDifficulty] })
						] }),
						/* @__PURE__ */ u(Ki, {
							value: e.counts.death,
							label: "death cause"
						}),
						/* @__PURE__ */ u(Ki, {
							value: e.counts.sign,
							label: "sign"
						}),
						/* @__PURE__ */ u(Ki, {
							value: e.counts.info,
							label: "info"
						}),
						/* @__PURE__ */ u(Ki, {
							value: e.counts.noMaterial,
							label: "no material"
						})
					]
				}), /* @__PURE__ */ d(Z, { children: ["Duplicates excluded from scores: ", e.excluded] })]
			}),
			e.notes && /* @__PURE__ */ d(Y, {
				style: { marginTop: 14 },
				children: [/* @__PURE__ */ u(X, { children: "Notes" }), e.notes.map((e) => /* @__PURE__ */ u("p", {
					style: {
						fontSize: 13,
						margin: "4px 0"
					},
					children: e
				}, e))]
			}),
			/* @__PURE__ */ d("details", {
				style: { marginTop: 14 },
				children: [/* @__PURE__ */ d("summary", { children: [
					"Other observations (",
					e.adoption.auxiliary.length,
					" auxiliary,",
					" ",
					e.adoption.kiroFollow.length,
					" Kiro follow-up,",
					" ",
					e.adoption.construction.notes.length,
					" construction)"
				] }), /* @__PURE__ */ d("div", {
					style: {
						fontSize: 13,
						lineHeight: 1.6
					},
					children: [
						/* @__PURE__ */ u(X, { children: "Auxiliary (not barriers)" }),
						/* @__PURE__ */ u("ul", {
							style: { paddingLeft: 18 },
							children: e.adoption.auxiliary.map((e, t) => /* @__PURE__ */ d("li", { children: [
								/* @__PURE__ */ u("strong", {
									title: Ni(e.id),
									children: e.id
								}),
								" ",
								e.title,
								" ",
								/* @__PURE__ */ d("span", {
									style: { color: G },
									children: ["— ", e.note]
								})
							] }, t))
						}),
						/* @__PURE__ */ u(X, { children: "Kiro follow-up (separate from adoption)" }),
						/* @__PURE__ */ u("ul", {
							style: { paddingLeft: 18 },
							children: e.adoption.kiroFollow.map((e, t) => /* @__PURE__ */ d("li", { children: [
								/* @__PURE__ */ u("strong", {
									title: Ni(e.id),
									children: e.id
								}),
								" ",
								e.title,
								" ",
								/* @__PURE__ */ d("span", {
									style: { color: G },
									children: ["— ", e.note]
								})
							] }, t))
						}),
						/* @__PURE__ */ u(X, { children: "Construction phase notes (build/test not run)" }),
						/* @__PURE__ */ u("ul", {
							style: { paddingLeft: 18 },
							children: e.adoption.construction.notes.map((e) => /* @__PURE__ */ u("li", { children: e }, e))
						})
					]
				})]
			})
		]
	});
}
function Ra({ onDiscard: e }) {
	let [t, r] = n(!1);
	return t ? /* @__PURE__ */ d("div", {
		role: "group",
		"aria-label": "Confirm discard",
		style: {
			display: "flex",
			gap: 8,
			alignItems: "center",
			flexWrap: "wrap"
		},
		children: [
			/* @__PURE__ */ u("span", {
				style: { fontSize: 13 },
				children: "Remove this live entry from the dashboard? Only the result record is removed: the patient repo, the copy directory and the Crew session are not touched."
			}),
			/* @__PURE__ */ u(o, {
				onClick: () => {
					r(!1), e();
				},
				children: "Confirm discard"
			}),
			/* @__PURE__ */ u(o, {
				onClick: () => r(!1),
				children: "Cancel"
			})
		]
	}) : /* @__PURE__ */ u(o, {
		onClick: () => r(!0),
		children: "Discard live result"
	});
}
function za({ s: e }) {
	let [t, r] = n(""), i = async () => {
		try {
			await navigator.clipboard.writeText(hn(e)), r("Copied as Markdown.");
		} catch (e) {
			r(`Copy failed (${e instanceof Error ? e.message : String(e)}). Use Download .md instead.`);
		}
	};
	return /* @__PURE__ */ d("div", {
		role: "group",
		"aria-label": "Export this live entry",
		"data-testid": "live-export-actions",
		style: {
			display: "flex",
			flexWrap: "wrap",
			gap: 8,
			alignItems: "center"
		},
		children: [
			/* @__PURE__ */ u(o, {
				onClick: () => void i(),
				children: "Copy as Markdown"
			}),
			/* @__PURE__ */ u(o, {
				onClick: () => {
					try {
						let t = URL.createObjectURL(new Blob([hn(e)], { type: "text/markdown;charset=utf-8" })), n = document.createElement("a");
						n.href = t, n.download = gn(e), n.click(), setTimeout(() => URL.revokeObjectURL(t), 0), r(`Downloaded ${n.download}.`);
					} catch (e) {
						r(`Download failed (${e instanceof Error ? e.message : String(e)}).`);
					}
				},
				children: "Download .md"
			}),
			t && /* @__PURE__ */ u("span", {
				role: "status",
				style: {
					fontSize: 12.5,
					color: G
				},
				children: t
			})
		]
	});
}
function Ba({ v: e }) {
	return /* @__PURE__ */ d("span", {
		"data-testid": "live-chip",
		style: {
			display: "inline-flex",
			alignItems: "center",
			gap: 6,
			padding: "2px 9px",
			borderRadius: 999,
			border: `1px solid ${q.green.border}`,
			background: q.green.bg,
			color: q.green.fg,
			fontSize: 12,
			fontWeight: 700,
			whiteSpace: "nowrap"
		},
		children: [
			/* @__PURE__ */ u("span", {
				"aria-hidden": "true",
				children: "●"
			}),
			"Live · Gateway session",
			e.timestamp ? ` · ${e.timestamp}` : ""
		]
	});
}
function Va({ v: e, lt: t }) {
	let n = e.diagnosis;
	if (!n) return null;
	let r = Ut(n), i = A[n.verdictKey], a = pt(r), o = Ht(n);
	return /* @__PURE__ */ d(l, { children: [/* @__PURE__ */ d("section", {
		"aria-labelledby": "live-hero-title",
		style: { marginBottom: 36 },
		"data-testid": "live-verdict-hero",
		children: [
			/* @__PURE__ */ d("h2", {
				id: "live-hero-title",
				style: {
					margin: "0 0 10px",
					fontSize: 13,
					fontWeight: 600,
					color: G
				},
				children: [
					"Live adoption verdict for",
					" ",
					/* @__PURE__ */ u("span", {
						style: { color: "var(--text-strong, var(--text))" },
						children: e.targetName
					}),
					" ",
					/* @__PURE__ */ u("code", {
						style: {
							fontFamily: K,
							fontSize: 12
						},
						children: e.targetPath
					})
				]
			}),
			/* @__PURE__ */ d("div", {
				style: {
					display: "flex",
					flexWrap: "wrap",
					gap: 8,
					alignItems: "center",
					marginBottom: 12
				},
				children: [
					/* @__PURE__ */ u(Ba, { v: e }),
					/* @__PURE__ */ d("span", {
						"data-testid": "baseline",
						style: {
							fontSize: 12.5,
							padding: "2px 9px",
							borderRadius: 999,
							border: `1px solid ${U}`,
							background: "var(--bg-elevated)",
							fontFamily: K
						},
						children: [
							"Baseline: AI-DLC ",
							n.baseline.version,
							" / Target harness:",
							" ",
							n.baseline.harness
						]
					}),
					n.provisional && /* @__PURE__ */ u(Ui, {})
				]
			}),
			/* @__PURE__ */ d("div", {
				className: "wd-hero-grid",
				children: [
					/* @__PURE__ */ u(c, {
						className: "wd-verdict",
						"data-tone": i.tone,
						label: "Adoption verdict",
						value: `${i.symbol} ${i.label}`,
						colorClass: Ri[i.tone],
						title: i.blurb
					}),
					/* @__PURE__ */ u(c, {
						label: "Barriers blocking adoption",
						value: n.counts.total,
						colorClass: n.counts.total > 0 ? Ri.yellow : void 0
					}),
					/* @__PURE__ */ u(c, {
						label: "Auto-fixable",
						value: n.counts.auto
					}),
					/* @__PURE__ */ u(c, {
						label: "Need human work",
						value: n.counts.human
					})
				]
			}),
			/* @__PURE__ */ d(Y, {
				style: { marginTop: 12 },
				children: [
					/* @__PURE__ */ d(X, { children: [
						"Decided by (",
						a.length,
						a.length === 1 ? " item" : " items",
						")"
					] }),
					a.length === 0 ? /* @__PURE__ */ u("p", {
						style: {
							margin: 0,
							fontSize: 14
						},
						children: "No blocking barriers and nothing target-specific unconfirmed."
					}) : /* @__PURE__ */ u("ol", {
						className: "wd-drivers",
						children: a.map((e) => e.kind === "barrier" ? /* @__PURE__ */ d("li", { children: [
							/* @__PURE__ */ u(J, {
								tone: "slate",
								children: e.id
							}),
							/* @__PURE__ */ u(J, {
								tone: M[e.remediation].tone,
								children: M[e.remediation].label
							}),
							/* @__PURE__ */ u("span", { children: e.title })
						] }, e.key) : /* @__PURE__ */ d("li", { children: [/* @__PURE__ */ u(J, {
							tone: "gray",
							symbol: "?",
							children: "target-specific unconfirmed"
						}), /* @__PURE__ */ u("span", { children: e.title })] }, e.key))
					}),
					/* @__PURE__ */ u(Z, { children: i.blurb }),
					/* @__PURE__ */ u(Z, { children: "Provisional: static evaluation only. Nothing in the target was built, tested or run to reach this verdict." }),
					/* @__PURE__ */ d("p", {
						"data-testid": "live-provenance",
						style: {
							fontSize: 12.5,
							color: G,
							margin: "12px 0 0",
							fontFamily: K
						},
						children: [
							"Run by the ",
							e.operator,
							" · read from the treat command's own output · diagnosed ",
							n.generatedAt,
							t.state.slot ? ` · session ${t.state.slot}` : ""
						]
					}),
					n.aidlc.present ? /* @__PURE__ */ d(Z, { children: ["AI-DLC found in target: ", n.aidlc.versions.join(", ")] }) : /* @__PURE__ */ u(Z, { children: "No AI-DLC install found in the target." }),
					/* @__PURE__ */ d("details", {
						style: { marginTop: 12 },
						children: [/* @__PURE__ */ u("summary", { children: "Why this verdict (engine reasons, as printed)" }), /* @__PURE__ */ u("ul", {
							style: {
								fontSize: 13,
								color: W,
								lineHeight: 1.6,
								paddingLeft: 18
							},
							children: n.verdictReasons.map((e) => /* @__PURE__ */ u("li", { children: e }, e))
						})]
					})
				]
			})
		]
	}), /* @__PURE__ */ d(Q, {
		n: 1,
		icon: "barrier",
		title: "What blocks adoption?",
		hint: "Barriers from the live diagnosis, by check id and by who can fix them.",
		children: [
			/* @__PURE__ */ d(Y, { children: [/* @__PURE__ */ u(X, { children: "Barriers by kind" }), o.length === 0 ? /* @__PURE__ */ u("p", {
				style: {
					margin: 0,
					fontSize: 14
				},
				children: "No barriers found."
			}) : /* @__PURE__ */ d("table", {
				className: "wd-table",
				"data-testid": "live-barrier-kinds",
				children: [/* @__PURE__ */ u("thead", { children: /* @__PURE__ */ d("tr", { children: [
					/* @__PURE__ */ u("th", { children: "Check" }),
					/* @__PURE__ */ u("th", { children: "Barriers" }),
					/* @__PURE__ */ u("th", { children: "Auto-fixable" }),
					/* @__PURE__ */ u("th", { children: "Need human work" })
				] }) }), /* @__PURE__ */ u("tbody", { children: o.map((e) => /* @__PURE__ */ d("tr", { children: [
					/* @__PURE__ */ u("td", { children: /* @__PURE__ */ u(J, {
						tone: "slate",
						children: e.id
					}) }),
					/* @__PURE__ */ u("td", {
						className: "wd-num",
						children: e.count
					}),
					/* @__PURE__ */ u("td", {
						className: "wd-num",
						children: e.auto
					}),
					/* @__PURE__ */ u("td", {
						className: "wd-num",
						children: e.human
					})
				] }, e.id)) })]
			})] }),
			/* @__PURE__ */ u("div", {
				style: {
					display: "grid",
					gap: 12,
					marginTop: 12
				},
				children: n.barriers.map((e) => /* @__PURE__ */ d(Y, { children: [/* @__PURE__ */ d("div", {
					style: {
						display: "flex",
						gap: 8,
						flexWrap: "wrap",
						alignItems: "center",
						marginBottom: 8
					},
					children: [
						/* @__PURE__ */ u(J, {
							tone: "slate",
							children: e.id
						}),
						/* @__PURE__ */ u(J, {
							tone: M[e.remediation].tone,
							children: M[e.remediation].label
						}),
						e.asset && /* @__PURE__ */ u("code", {
							style: {
								fontFamily: K,
								fontSize: 12,
								color: G
							},
							children: e.asset
						})
					]
				}), /* @__PURE__ */ u("p", {
					style: {
						fontSize: 14,
						margin: 0,
						lineHeight: 1.5
					},
					children: e.title
				})] }, e.key))
			}),
			/* @__PURE__ */ d(Z, { children: [
				"The live line carries no finding evidence. Run",
				" ",
				/* @__PURE__ */ u("code", {
					style: { fontFamily: K },
					children: "npm run evaluate"
				}),
				" on the patient for file and line evidence."
			] })
		]
	})] });
}
function Ha({ lt: e }) {
	let t = N(e.state), n = e.state;
	return /* @__PURE__ */ d("div", {
		"data-testid": "live-entry",
		children: [
			/* @__PURE__ */ d("div", {
				style: {
					display: "flex",
					gap: 12,
					alignItems: "center",
					justifyContent: "space-between",
					flexWrap: "wrap",
					marginBottom: 16
				},
				children: [/* @__PURE__ */ d(Z, {
					style: { margin: 0 },
					children: [
						"Live entry: run by the ",
						t.operator,
						" in a Kiro Crew session on the patient you name below. The built-in datasets are recorded examples and do not change."
					]
				}), t.discardable && /* @__PURE__ */ d("div", {
					style: {
						display: "flex",
						gap: 8,
						alignItems: "center",
						flexWrap: "wrap"
					},
					children: [/* @__PURE__ */ u(za, { s: n }), /* @__PURE__ */ u(Ra, { onDiscard: () => e.live.discard() })]
				})]
			}),
			/* @__PURE__ */ u(Va, {
				v: t,
				lt: e
			}),
			!t.diagnosis && t.relayedOnly && /* @__PURE__ */ u($, {
				tone: "gray",
				children: "○ Unverified (relayed): a diagnosis line appears only in the agent's reply, not in the command's own output. Its values are not shown."
			}),
			!t.diagnosis && !t.relayedOnly && n.slot && /* @__PURE__ */ u(Z, { children: "Waiting for the session's diagnosis line." }),
			n.ignoredDiagnoses > 0 && /* @__PURE__ */ d($, {
				tone: "red",
				children: [n.ignoredDiagnoses, " diagnosis line(s) were ignored: another schema version, a malformed line, or another patient than the one configured."]
			}),
			/* @__PURE__ */ d(Q, {
				n: t.diagnosis ? 2 : 1,
				icon: "try",
				title: "Live session",
				hint: "Start the session, follow its approvals, and see the measured result.",
				children: [
					/* @__PURE__ */ u(Ta, { lt: e }),
					n.live && /* @__PURE__ */ u(Na, { r: n.live }),
					!n.live && n.relayed && /* @__PURE__ */ u(Pa, { r: n.relayed })
				]
			})
		]
	});
}
function Ua({ e }) {
	let t = Kt(e);
	return /* @__PURE__ */ d(Y, {
		style: { marginBottom: 14 },
		children: [
			/* @__PURE__ */ d("div", {
				"data-testid": "observation-experiment",
				style: {
					display: "flex",
					flexWrap: "wrap",
					gap: 8,
					alignItems: "center",
					marginBottom: 12
				},
				children: [
					/* @__PURE__ */ u(Vi, { trust: "recorded" }),
					/* @__PURE__ */ u("code", {
						style: {
							fontFamily: K,
							fontSize: 12.5
						},
						children: t.experimentId
					}),
					/* @__PURE__ */ u("span", {
						"data-testid": "observation-small-n",
						style: {
							fontSize: 12,
							padding: "2px 9px",
							borderRadius: 999,
							border: `1px dashed ${q.yellow.border}`,
							color: q.yellow.fg,
							fontWeight: 600
						},
						children: "Small-n demonstration of the mechanism: one rule, one toy project"
					})
				]
			}),
			/* @__PURE__ */ u("table", {
				className: "wd-table wd-delta",
				"data-testid": "observation-record",
				children: /* @__PURE__ */ d("tbody", { children: [
					/* @__PURE__ */ d("tr", { children: [/* @__PURE__ */ u("th", {
						scope: "row",
						children: "Rule"
					}), /* @__PURE__ */ d("td", {
						colSpan: 4,
						children: [/* @__PURE__ */ u("div", {
							style: {
								fontSize: 13.5,
								lineHeight: 1.5
							},
							children: t.rule.text
						}), /* @__PURE__ */ d(Z, {
							style: { margin: "4px 0 0" },
							children: [
								"Placed in: ",
								t.rule.placedIn,
								" · checker",
								" ",
								/* @__PURE__ */ u("code", {
									style: { fontFamily: K },
									children: t.rule.checkerId
								})
							]
						})]
					})] }),
					/* @__PURE__ */ d("tr", { children: [/* @__PURE__ */ u("th", {
						scope: "row",
						children: "Frozen"
					}), /* @__PURE__ */ d("td", {
						colSpan: 4,
						children: [
							/* @__PURE__ */ u("code", {
								style: { fontFamily: K },
								children: t.frozenAt
							}),
							" · harness hash",
							" ",
							/* @__PURE__ */ u("code", {
								style: { fontFamily: K },
								title: t.harnessHash,
								children: t.harnessHashShort
							})
						]
					})] }),
					/* @__PURE__ */ d("tr", { children: [
						/* @__PURE__ */ u("th", {
							scope: "row",
							children: "Measurement"
						}),
						/* @__PURE__ */ u("th", {
							className: "wd-n",
							children: "Opportunities"
						}),
						/* @__PURE__ */ u("th", {
							className: "wd-n",
							children: "Violations"
						}),
						/* @__PURE__ */ u("th", {
							className: "wd-n",
							children: "Compliance rate"
						}),
						/* @__PURE__ */ u("th", { children: "Measured retrospectively" })
					] }),
					t.rows.map((e) => /* @__PURE__ */ d("tr", {
						"data-testid": `observation-${e.key}`,
						children: [
							/* @__PURE__ */ u("th", {
								scope: "row",
								children: e.label
							}),
							/* @__PURE__ */ u("td", {
								className: "wd-n",
								children: e.opportunities
							}),
							/* @__PURE__ */ u("td", {
								className: "wd-n",
								children: e.violations
							}),
							/* @__PURE__ */ u("td", {
								className: "wd-n",
								children: e.complianceRate
							}),
							/* @__PURE__ */ u("td", { children: e.measuredRetrospectively })
						]
					}, e.key)),
					/* @__PURE__ */ d("tr", { children: [/* @__PURE__ */ u("th", {
						scope: "row",
						children: "Verdict"
					}), /* @__PURE__ */ d("td", {
						colSpan: 4,
						"data-testid": "observation-verdict",
						children: [
							/* @__PURE__ */ u(J, {
								tone: t.verdict.tone,
								symbol: t.verdict.symbol,
								big: !0,
								children: t.verdict.label
							}),
							/* @__PURE__ */ u("p", {
								"data-testid": "observation-reason",
								style: {
									fontSize: 13.5,
									lineHeight: 1.55,
									margin: "10px 0 0"
								},
								children: t.verdict.reason
							}),
							/* @__PURE__ */ d(Z, {
								style: { margin: "4px 0 0" },
								children: [
									"Recorded verdict ",
									/* @__PURE__ */ u("code", { children: t.verdict.value }),
									", computed",
									" ",
									t.verdict.computedAt,
									". Shown as recorded, not recomputed here."
								]
							})
						]
					})] })
				] })
			}),
			/* @__PURE__ */ u("div", {
				className: "wd-grid",
				style: { marginTop: 14 },
				"data-testid": "observation-per-file",
				children: t.rows.map((e) => /* @__PURE__ */ d("div", { children: [/* @__PURE__ */ d(X, { children: [e.label, ": per file"] }), /* @__PURE__ */ d("table", {
					className: "wd-table wd-delta",
					children: [/* @__PURE__ */ u("thead", { children: /* @__PURE__ */ d("tr", { children: [
						/* @__PURE__ */ u("th", { children: "Path" }),
						/* @__PURE__ */ u("th", {
							className: "wd-n",
							children: "Opportunities"
						}),
						/* @__PURE__ */ u("th", {
							className: "wd-n",
							children: "Violations"
						})
					] }) }), /* @__PURE__ */ u("tbody", { children: e.perFile.map((e) => /* @__PURE__ */ d("tr", { children: [
						/* @__PURE__ */ u("td", { children: /* @__PURE__ */ u("code", {
							style: { fontFamily: K },
							children: e.path
						}) }),
						/* @__PURE__ */ u("td", {
							className: "wd-n",
							children: e.opportunities
						}),
						/* @__PURE__ */ u("td", {
							className: "wd-n",
							children: e.violations
						})
					] }, e.path)) })]
				})] }, e.key))
			}),
			/* @__PURE__ */ d("div", {
				style: { marginTop: 14 },
				"data-testid": "observation-honesty",
				children: [/* @__PURE__ */ u(X, { children: "Honesty note (as recorded)" }), /* @__PURE__ */ u("p", {
					style: {
						fontSize: 13.5,
						lineHeight: 1.55,
						margin: 0
					},
					children: t.honestyNote
				})]
			}),
			/* @__PURE__ */ u("p", {
				"data-testid": "observation-provenance",
				style: {
					fontSize: 12.5,
					color: G,
					margin: "12px 0 0",
					fontFamily: K
				},
				children: t.provenance
			})
		]
	});
}
function Wa({ experiments: e }) {
	return /* @__PURE__ */ d(Q, {
		n: 6,
		icon: "observe",
		title: "Harness observation (recorded experiment)",
		hint: "A rule frozen into a project's harness, the code generated afterwards measured against it by a deterministic checker, and the recorded outcome. Static: recorded outside the app, not run here, and the same for every dataset.",
		children: [e.map((e) => /* @__PURE__ */ u(Ua, { e }, e.experimentId)), /* @__PURE__ */ u(Z, { children: "Future work, not in this slice: repeated observation of the rule over time, probe tasks that exercise the rule on purpose, and sampled agent evaluation. This section shows one recorded experiment; it runs nothing." })]
	});
}
function Ga({ d: e, live: t, relayed: r }) {
	let [i, a] = n(""), s = () => pn(e, {
		live: t,
		relayed: r
	}), c = async () => {
		try {
			await navigator.clipboard.writeText(s()), a("Copied as Markdown.");
		} catch (e) {
			a(`Copy failed (${e instanceof Error ? e.message : String(e)}). Use Download .md instead.`);
		}
	};
	return /* @__PURE__ */ d("div", {
		role: "group",
		"aria-label": "Export this diagnosis",
		"data-testid": "export-actions",
		style: {
			display: "flex",
			flexWrap: "wrap",
			gap: 8,
			alignItems: "center",
			margin: "12px 0 20px"
		},
		children: [
			/* @__PURE__ */ u(o, {
				onClick: () => void c(),
				children: "Copy as Markdown"
			}),
			/* @__PURE__ */ u(o, {
				onClick: () => {
					try {
						let n = URL.createObjectURL(new Blob([s()], { type: "text/markdown;charset=utf-8" })), i = document.createElement("a");
						i.href = n, i.download = _n(e, {
							live: t,
							relayed: r
						}), i.click(), setTimeout(() => URL.revokeObjectURL(n), 0), a(`Downloaded ${i.download}.`);
					} catch (e) {
						a(`Download failed (${e instanceof Error ? e.message : String(e)}).`);
					}
				},
				children: "Download .md"
			}),
			/* @__PURE__ */ u("span", {
				role: "status",
				style: {
					fontSize: 12.5,
					color: G
				},
				children: i || (t || r ? "Includes the live result shown below." : "Exports what this view shows.")
			})
		]
	});
}
function Ka({ options: e, value: t, onSelect: n }) {
	let r = e.filter((e) => e.group === "dataset"), i = e.filter((e) => e.group === "import"), a = (e) => /* @__PURE__ */ u("option", {
		value: e.value,
		children: e.label
	}, e.value);
	return /* @__PURE__ */ d("select", {
		"aria-label": "Recorded result",
		"data-testid": "recorded-pulldown",
		value: t,
		onChange: (e) => {
			e.target.value && n(e.target.value);
		},
		style: {
			maxWidth: 320,
			padding: "4px 8px",
			borderRadius: 8,
			border: `1px solid ${U}`,
			background: "var(--bg)",
			color: W,
			fontSize: 13
		},
		children: [
			t === "" && /* @__PURE__ */ u("option", {
				value: "",
				disabled: !0,
				children: "Recorded result…"
			}),
			/* @__PURE__ */ u("optgroup", {
				label: "Built-in datasets",
				children: r.map(a)
			}),
			i.length > 0 && /* @__PURE__ */ u("optgroup", {
				label: "Imported projects",
				children: i.map(a)
			})
		]
	});
}
function qa({ r: e, lt: t }) {
	let n = {
		...N(t.state),
		targetName: e.name,
		targetPath: e.path,
		diagnosis: e.diagnosis
	};
	return /* @__PURE__ */ d("div", {
		"data-testid": "recorded-import",
		children: [/* @__PURE__ */ d(Z, {
			style: { margin: "0 0 16px" },
			children: [
				"Recorded result: the adopted Live session diagnosis of the imported project ",
				e.name,
				". Read-only here. Run a new diagnosis or a treatment from the Live session button; Discard there removes this record."
			]
		}), /* @__PURE__ */ u(Va, {
			v: n,
			lt: t
		})]
	});
}
function Ja() {
	let [e, t] = n(f[0].id), r = sa(), i = N(r.state), a = mi(e, f, r.state), c = a.kind === "live", m = a.kind === "dataset" ? a.dataset : f[0], h = ca(), [g, _] = n(null), v = qi(g);
	return /* @__PURE__ */ d("div", {
		className: "wd-root",
		children: [
			/* @__PURE__ */ u("style", { children: Bi }),
			/* @__PURE__ */ u(s, {
				title: "AI-DLC Wall Doctor",
				subtitle: a.kind === "live" ? `Live session${i.targetName ? ` on ${i.targetName}` : ""}: barriers, approvals, treatment.` : a.kind === "import" ? `Recorded result for ${a.entry.name}: barriers from its Live session diagnosis.` : `Can ${m.targetName} adopt AI-DLC? Barriers, assets, treatment.`,
				actions: /* @__PURE__ */ d("div", {
					style: {
						display: "flex",
						gap: 8,
						flexWrap: "wrap",
						alignItems: "center"
					},
					role: "group",
					"aria-label": "Dataset",
					children: [/* @__PURE__ */ u(Ka, {
						options: pi(f, r.state),
						value: hi(a),
						onSelect: t
					}), /* @__PURE__ */ u(o, {
						onClick: () => t(Vt),
						disabled: c,
						children: i.tabLabel
					})]
				})
			}),
			/* @__PURE__ */ u("div", {
				className: "px-6 pb-8 overflow-y-auto flex-1 min-h-0",
				style: { maxWidth: 1100 },
				children: a.kind === "live" ? /* @__PURE__ */ u(Ha, { lt: {
					...r,
					imp: h
				} }) : a.kind === "import" ? /* @__PURE__ */ u(qa, {
					r: a.entry,
					lt: r
				}, a.entry.id) : /* @__PURE__ */ d(l, { children: [
					/* @__PURE__ */ u(Ji, {
						d: m,
						visible: v
					}),
					/* @__PURE__ */ d("div", { children: [
						/* @__PURE__ */ u(Ga, { d: m }),
						/* @__PURE__ */ u(Yi, {
							d: m,
							onCards: _
						}),
						/* @__PURE__ */ u(Qi, {
							d: m,
							live: []
						}),
						/* @__PURE__ */ u(ta, { d: m }),
						/* @__PURE__ */ u(ia, { d: m }),
						/* @__PURE__ */ u(Ea, {
							d: m,
							lt: r
						}),
						/* @__PURE__ */ u(Fa, { d: m }),
						/* @__PURE__ */ u(La, { d: m })
					] }, m.id),
					/* @__PURE__ */ u(Wa, { experiments: p })
				] })
			})
		]
	});
}
export { Ja as default };
