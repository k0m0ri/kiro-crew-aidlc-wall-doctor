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
			engineCommit: "c118bbb",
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
		id: "third-party-dataset-a",
		measurement: {
			generatedAt: "2026-11-22",
			engineCommit: "c118bbb",
			targetCommit: "recorded commit (kept in the maintainer's local audit records)"
		},
		tabLabel: "Third-party dataset A",
		targetName: "Third-party dataset A",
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
					path: ".kiro/specs/Third-party dataset A",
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
					title: ".kiro/specs/Third-party dataset A/requirements.md: 例外/異常系・非機能 の見出しが無い",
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
					path: ".kiro/specs/Third-party dataset A",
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
				title: "spec「Third-party dataset A」: requirements/design/tasks が揃っている",
				meaning: "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/Third-party dataset A/requirements.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/Third-party dataset A/design.md",
						note: "あり"
					},
					{
						file: ".kiro/specs/Third-party dataset A/tasks.md",
						note: "あり"
					}
				]
			},
			{
				axis: "requirements",
				id: "R2",
				severity: "sign",
				title: ".kiro/specs/Third-party dataset A/requirements.md: 例外/異常系・非機能 の見出しが無い",
				meaning: "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
				scoring: "scored",
				evidence: [
					{
						file: ".kiro/specs/Third-party dataset A/requirements.md",
						note: "例外/異常系: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/Third-party dataset A/requirements.md",
						note: "非機能: なし（該当する見出しが見つからない）"
					},
					{
						file: ".kiro/specs/Third-party dataset A/requirements.md",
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
				title: "spec「Third-party dataset A」: 全48タスク完了",
				meaning: "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/Third-party dataset A/tasks.md",
					value: "checked=48 / unchecked=0 / total=48"
				}]
			},
			{
				axis: "requirements",
				id: "R5",
				severity: "no-material",
				title: "spec「Third-party dataset A」: 片方または両方に一致方式の記述が無く比較できない",
				meaning: "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/specs/Third-party dataset A/requirements.md",
					note: "一致方式: 記述なし"
				}, {
					file: ".kiro/specs/Third-party dataset A/design.md",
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
		id: "third-party-dataset-b",
		measurement: {
			generatedAt: "2026-11-22",
			engineCommit: "c118bbb",
			targetCommit: "recorded commit (kept in the maintainer's local audit records)"
		},
		tabLabel: "Third-party dataset B",
		targetName: "Third-party dataset B",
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
			engineCommit: "c118bbb",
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
			engineCommit: "c118bbb",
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
function C(e) {
	if (typeof e != "string") return S(e);
	let t = e.trim();
	if (!t.startsWith("{")) return {};
	try {
		return S(JSON.parse(t));
	} catch {
		return {};
	}
}
function te(e, t) {
	let n = S(e);
	return x(n.key) || x(n.slot) || x(n.name) || x(n.id) || t || "";
}
function ne(e) {
	let t = Array.isArray(e) ? e : S(e).messages;
	return Array.isArray(t) ? t.map((e, t) => {
		let n = S(e), r = {
			...C(n.cls),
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
function re(e) {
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
var ie = (e) => e === !0 || e === 1 || e === "1";
function w(e, t) {
	return x(e.tool_name) || (ie(e.is_shell) ? "shell" : "") || x(e.tool) || t;
}
function ae(e) {
	for (let t of [
		"tool_input",
		"input",
		"full_command"
	]) {
		let n = e[t];
		if (n == null || n === "") continue;
		let r = re(n);
		if (r) return r;
	}
	return "";
}
function T(e) {
	return {
		tool: w(e.meta, e.content),
		input: ae(e.meta)
	};
}
function oe(e, t) {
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
			tool: w(e, r.content),
			title: x(e.tool_title) || r.content,
			input: ae(e),
			index: r.index,
			source: "history",
			origin: "native",
			decidable: a !== ""
		});
	}
	return n;
}
function se(e) {
	let t = Array.isArray(e) ? e : S(e).slots;
	return Array.isArray(t) ? t.map(S) : [];
}
function ce(e, t) {
	for (let n of se(e)) if (x(n.key) === t || x(n.slot) === t) return n;
	return null;
}
var E = class extends Error {
	slot;
	status;
	constructor(e, t) {
		super(t instanceof Error ? t.message : String(t)), this.name = "SendError", this.slot = e;
		let n = S(t).status;
		typeof n == "number" && (this.status = n);
	}
};
function le(e, t) {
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
		input: re(n.tool_input),
		index: -1,
		source: "slot-list",
		origin: i,
		decidable: i === "native" && a !== ""
	};
}
function ue(e, t) {
	if (!t) return e;
	if (!e.some((e) => e.id === t.id)) return [...e, t];
	let n = t.origin === "native" && t.mid ? t.mid : "";
	return n ? e.map((e) => e.id === t.id && !e.mid ? {
		...e,
		mid: n,
		decidable: !0
	} : e) : e;
}
function de(e) {
	let t = e.filter((e) => e.role === "permission");
	return {
		rows: e.length,
		permissionRows: t.length,
		pendingRows: t.filter((e) => !e.meta.resolved).length
	};
}
function fe(e) {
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
function D(e) {
	return e.role === "tool" || e.role === "tool_result";
}
function pe(e) {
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
			let a = te(await e.post(b.slots, {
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
				throw new E(a, e);
			}
			return a;
		},
		async listSlots() {
			return se(await e.get(b.slots));
		},
		async readSlotRow(t) {
			return ce(await e.get(b.slots), t);
		},
		async readHistory(t) {
			return ne(await e.get(`${b.slot(t)}?limit=200`));
		},
		approveAction: (e) => t(e, "approved"),
		rejectAction: (e) => t(e, "rejected")
	};
}
// ui/src/live-treatment.ts
var me = "wall-doctor diagnostician", he = "WALL_DOCTOR_RESULT", ge = "WALL_DOCTOR_DIAGNOSIS", _e = "wall-doctor/diagnosis-result@1", ve = /^\/[A-Za-z0-9._/-]+$/;
function O(e) {
	return e.length > 1 ? e.replace(/\/+$/, "") : e;
}
function ye(e, t) {
	let n = O(e), r = O(t);
	return r === n || r.startsWith(n + "/");
}
function be(e, t) {
	let n = O(t).slice(O(e).length);
	return O(t).startsWith(O(e) + "/") && /^\/fixtures\/[A-Za-z0-9_][A-Za-z0-9._-]*$/.test(n);
}
function xe(e) {
	let t = [];
	for (let [n, r] of [
		["Wall Doctor checkout", e.appDir],
		["Patient repo", e.target],
		["Copy directory", e.copyDir]
	]) (!ve.test(r) || r.split("/").includes("..")) && t.push(`${n}: use an absolute path of letters, digits and . _ - / only`);
	return t.length > 0 || ((ye(e.target, e.copyDir) || ye(e.copyDir, e.target)) && t.push("Copy directory must be outside the patient repo"), !be(e.appDir, e.target) && (ye(e.target, e.appDir) || ye(e.appDir, e.target)) && t.push("Patient repo and Wall Doctor checkout must be separate"), ye(e.appDir, e.copyDir) && t.push("Copy directory must be outside the Wall Doctor checkout")), t;
}
function Se(e, t) {
	let n = `npm --prefix ${O(e.appDir)} run treat -- ${O(e.target)} --copy-to ${O(e.copyDir)}`;
	return t && t.length > 0 ? `${n} --approve ${t.join(",")}` : n;
}
function Ce(e) {
	return O(e).split("/").filter(Boolean).at(-1) ?? e;
}
var we = "Wall Doctor live treatment, started from the dashboard.", Te = "- Patient repository (read-only, never modify it): ", Ee = "- Treatment copy directory (the only place a treatment is applied): ";
function De(e) {
	return [
		`${we} You are the ${me}. Follow these steps exactly.`,
		"",
		`${Te}${O(e.target)}`,
		`${Ee}${O(e.copyDir)}`,
		"",
		"1. Run exactly this command. It is a dry run: it diagnoses the patient read-only, prints the adoption diagnosis, and lists the treatment proposals (t1, t2, ...). Nothing is copied or applied.",
		`   ${Se(e)}`,
		`2. Before proposing anything, copy the line that starts with ${ge} from its output into your reply, verbatim, on a line of its own. Then summarize the proposals in a few lines.`,
		"3. Run exactly this command, with the ids of all proposals from step 1 (comma-separated, for example t1,t2). It applies them to the copy only, then measures build and test there. It waits for the human's approval in the dashboard.",
		`   ${Se(e, ["<ids>"])}`,
		"   If it is rejected, do not retry and do not run any other command. Reply \"Treatment rejected; nothing was applied.\" and stop.",
		`4. When it has run, copy the line that starts with ${he} from its output into your reply, verbatim.`,
		"",
		"Rules: run no shell command other than these two. Never modify the patient repository. Never push, open pull requests or issues, or send anything to an external service."
	].join("\n");
}
function Oe(e) {
	if (!e.includes(we)) return null;
	let t = /^\s*npm --prefix (\S+) run treat -- (\S+) --copy-to (\S+)\s*$/m.exec(e);
	if (!t) return null;
	let n = {
		appDir: t[1],
		target: t[2],
		copyDir: t[3]
	};
	if (xe(n).length > 0) return null;
	let r = e.split(/\r?\n/).map((e) => e.trim());
	return !r.includes(`${Te}${n.target}`) || !r.includes(`${Ee}${n.copyDir}`) ? null : n;
}
function ke(e) {
	for (let t = e.length - 1; t >= 0; t--) {
		let n = e[t];
		if (n.role !== "user") continue;
		let r = Oe(n.content);
		if (r) return r;
	}
	return null;
}
var Ae = "wall-doctor-live-", je = (e) => typeof e == "string" ? e : "";
function Me(e, t = /* @__PURE__ */ new Set()) {
	let n = [];
	for (let r of e) {
		let e = je(r.key) || je(r.slot);
		if (!e.startsWith("wall-doctor-live-") || t.has(e)) continue;
		let i = je(r.agent);
		if (i && !i.includes("diagnostician")) continue;
		let a = Number(e.slice(17));
		n.push({
			slot: e,
			ms: Number.isFinite(a) ? a : 0
		});
	}
	return n.sort((e, t) => t.ms - e.ms);
}
var Ne = /* @__PURE__ */ new Set([
	"shell",
	"execute_bash",
	"bash",
	"run_shell",
	"run_command"
]), Pe = /[;|&$`<>(){}*?!~'"\\\n\r]/, Fe = /^t\d+(,t\d+)*$/;
function Ie(e) {
	return {
		kind: "other",
		ids: [],
		approvable: !1,
		reason: e
	};
}
function Le(e, t, n) {
	if (!Ne.has(e.trim().toLowerCase())) return Ie(`Tool "${e}" is not the treatment command`);
	let r = t.trim(), i, a = /^cd\s+(\S+)\s+&&\s+(.*)$/s.exec(r);
	if (a && (i = a[1], r = a[2]), Pe.test(r) || i && Pe.test(i)) return Ie("Command contains shell metacharacters");
	let o = r.split(/\s+/), s = 0;
	if (o[s++] !== "npm") return Ie("Not the treatment command");
	let c;
	if (o[s] === "--prefix" && (c = o[s + 1], s += 2), o[s] !== "run" || o[s + 1] !== "treat" || o[s + 2] !== "--") return Ie("Not the treatment command");
	s += 3;
	let l = o[s++];
	if (o[s++] !== "--copy-to") return Ie("Missing --copy-to");
	let u = o[s++], d = [];
	if (o[s] === "--approve") {
		let e = o[s + 1] ?? "";
		if (!Fe.test(e)) return Ie("Treatment ids must look like t1,t2");
		d = e.split(","), s += 2;
	}
	if (s !== o.length) return Ie("Unexpected extra arguments");
	let f = d.length > 0 ? "apply" : "dry-run", p = (e, t, n) => t === void 0 || O(t) !== O(n) ? `${e} is not the configured one` : "", m = (c !== void 0 || i !== void 0) && (c === void 0 || O(c) === O(n.appDir)) && (i === void 0 || O(i) === O(n.appDir)), h = p("Patient repo", l, n.target) || p("Copy directory", u, n.copyDir) || (m ? "" : "Working directory not pinned to the Wall Doctor checkout");
	return {
		kind: f,
		ids: d,
		approvable: h === "",
		reason: h
	};
}
var Re = (e) => typeof e == "number" && Number.isInteger(e);
function ze(e) {
	let t = e.indexOf(`${he} {`);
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
	for (let n of e) for (let e of fe(n)) for (let r of e.split(/\r?\n/)) {
		let e = ze(r);
		e && t.push({
			index: n.index,
			fromTool: D(n),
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
]), He = (e) => typeof e == "number" && Number.isInteger(e) && e >= 0, Ue = (e) => Array.isArray(e) && e.every((e) => typeof e == "string"), k = (e) => typeof e == "object" && e && !Array.isArray(e) ? e : void 0;
function We(e) {
	let t = k(e);
	return !t || typeof t.key != "string" || typeof t.id != "string" || typeof t.title != "string" || t.asset !== void 0 && typeof t.asset != "string" || t.remediation !== "auto" && t.remediation !== "human" ? null : {
		key: t.key,
		id: t.id,
		title: t.title,
		...typeof t.asset == "string" ? { asset: t.asset } : {},
		remediation: t.remediation
	};
}
function Ge(e) {
	return e.includes(`${ge} {`);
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
	let r = k(n.baseline), i = k(n.counts), a = k(n.barriersByKind), o = k(n.aidlc);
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
		let t = k(e);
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
	for (let a of e) for (let e of fe(a)) for (let o of e.split(/\r?\n/)) {
		if (!Ge(o)) continue;
		let e = Ke(o);
		if (!e || O(e.target) !== O(t.target)) {
			i++;
			continue;
		}
		let s = {
			index: a.index,
			fromTool: D(a),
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
		for (let r of fe(e[t])) for (let e of r.matchAll(/^\s*(t\d+) \[([a-z-]+)\]/gm)) n.some((t) => t.id === e[1]) || n.push({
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
		return Ue(t) ? t.filter((e) => e.startsWith(Ae)) : [];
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
	let n = k(t), r = k(n?.config);
	if (!n || n.v !== 1 || typeof n.slot != "string" || !n.slot || typeof n.startedAt != "string" || !r || typeof r.appDir != "string" || typeof r.target != "string" || typeof r.copyDir != "string" || !Array.isArray(n.decisions)) return null;
	let i = {
		appDir: r.appDir,
		target: r.target,
		copyDir: r.copyDir
	};
	if (xe(i).length > 0) return null;
	let a = [];
	for (let e of n.decisions) {
		let t = k(e);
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
				let r = k(JSON.parse(n)), i = (e) => typeof e == "string" && e.length <= 4096;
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
	if (O(e.result.copyDir) !== O(r.copyDir) || O(e.result.target) !== O(r.target)) return;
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
function ut(e) {
	return e instanceof Error ? e.message : String(e);
}
var dt = {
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
function ft(e, t = () => /* @__PURE__ */ new Date(), n = it()) {
	let r = {
		connection: e ? "checking" : "unavailable",
		connectionError: e ? void 0 : "App SDK client not available",
		...dt,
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
			let s = ue(oe(i, t), le(o, t)), u = r.decisions.filter((e) => c.has(e.key) && s.some((t) => ot(t) === e.key));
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
				stats: de(i),
				error: void 0
			});
		} catch (e) {
			a({ error: `Could not read the session: ${ut(e)}` });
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
					error: `Decision not sent: ${ut(e)}`
				});
				return;
			}
			await u();
		}
	}, f = async (i) => {
		if (!e) return;
		let o = n.load(), s = new Set(n.dismissed()), u = new Set(i.map((e) => je(e.key) || je(e.slot))), d = Me(i, s), f = (e) => {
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
			let i = await e.readHistory(n.slot).catch(() => null), o = i ? ke(i) : null;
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
					connectionError: ut(e)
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
			let d = xe(i);
			if (d.length > 0) {
				a({ error: d.join("; ") });
				return;
			}
			c = /* @__PURE__ */ new Set(), a({
				...dt,
				phase: "starting",
				config: i
			});
			let f = ++s, p = () => f === s && o() === "starting", m = t();
			try {
				await e.startSession(`${Ae}${m.getTime()}`, ee, De(i), (e) => p() ? (a({
					phase: "active",
					slot: e,
					startedAt: m.toISOString()
				}), l(), !0) : (n.dismiss(e), !1));
			} catch (e) {
				let t = e instanceof E ? e.slot : void 0;
				if (t !== void 0 && r.slot !== t && f !== s && n.dismiss(t), t === void 0 || r.slot !== t) {
					o() === "starting" && a({
						phase: "idle",
						error: `Session not started: ${ut(e)}`
					});
					return;
				}
				if (e instanceof E && e.status !== void 0) {
					n.clear(), n.dismiss(t), a({
						...dt,
						pending: [],
						proposals: [],
						decisions: [],
						error: `Session not started: ${ut(e)}`
					});
					return;
				}
				a({ error: `The prompt's receipt could not be read (${ut(e)}); following the session.` });
			}
			await u();
		},
		refresh: u,
		approve: (e) => d(e, "approved"),
		reject: (e) => d(e, "rejected"),
		discard() {
			c = /* @__PURE__ */ new Set(), s++, r.slot && n.dismiss(r.slot), n.clear(), a({
				...dt,
				pending: [],
				proposals: [],
				decisions: []
			});
		}
	};
}
// ui/src/view.ts
var pt = {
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
}, mt = [
	"live",
	"recorded",
	"relayed"
], A = {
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
function ht(e) {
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
function gt(e, t, n = `${t}s`) {
	return `${e} ${e === 1 ? t : n}`;
}
function _t(e) {
	let t = e.counts, n = [`${gt(t.total, "barrier")} (${t.auto} auto, ${t.human} human)`];
	return t.unconfirmedTarget > 0 && n.push(`${t.unconfirmedTarget} target-specific unconfirmed`), n.join(" · ");
}
var j = {
	auto: {
		label: "auto-fixable",
		tone: "green"
	},
	human: {
		label: "needs human judgment",
		tone: "yellow"
	}
};
function vt(e, t) {
	let n = t.filter((t) => t.id === e.id), r = n.filter((t) => t.title === e.title), i = (r.length > 0 ? r : n).flatMap((e) => e.evidence);
	return r.length > 0 || e.asset === void 0 ? i : i.filter((t) => t.file === e.asset);
}
function yt(e) {
	let t = Object.fromEntries(v.map((e) => [e, 0]));
	for (let n of e) n.outOfScope || n.displayClass in t && t[n.displayClass]++;
	return t;
}
function bt(e, t) {
	return e === t ? "unchanged" : t < e ? "improved" : "worse";
}
function xt(e, t) {
	return e === t ? "unchanged" : typeof e != "number" || typeof t != "number" ? "changed" : t > e ? "improved" : "worse";
}
function St(e, t) {
	return e === t ? "unchanged" : t < e ? "improved" : "worse";
}
var Ct = {
	"too early": 0,
	"partial adoption": 1,
	ready: 2
};
function wt(e, t) {
	if (e === t) return "unchanged";
	let n = Ct[e], r = Ct[t];
	return n === void 0 || r === void 0 ? "changed" : r > n ? "improved" : "worse";
}
var Tt = {
	improved: "green",
	worse: "red",
	changed: "slate",
	unchanged: "gray"
}, Et = {
	improved: "improved",
	worse: "worse",
	changed: "changed (no clear direction)",
	unchanged: "unchanged"
}, Dt = {
	improved: "▲",
	worse: "▼",
	changed: "◆",
	unchanged: "="
};
function Ot(e, t) {
	if (typeof e != "number" || typeof t != "number") return "";
	let n = t - e;
	return n === 0 ? "±0" : n > 0 ? `+${n}` : `−${Math.abs(n)}`;
}
var kt = {
	label: "Reference",
	meaning: "Legacy rows: Before is the current diagnosis, After is the treatment record. Not a measured pair."
}, At = [
	"live",
	"relayed",
	"record",
	"adoption",
	"barriers",
	"legacy"
], jt = {
	live: "Live run on this page: pristine copy → treated copy",
	relayed: "Agent reply only: not measured",
	record: "Treatment record: recorded before → recorded after",
	adoption: "Treatment record: adoption verdict, evaluation re-run on the treated copy (static, provisional)",
	barriers: "Treatment record: adoption barriers, diagnosis re-run on the treated copy (static, provisional)",
	legacy: "Legacy comparison (reference): current diagnosis → recorded outcome"
};
function Mt(e) {
	return e === void 0 ? "—" : e === null ? "no material" : String(e);
}
function Nt(e, t, n) {
	let r = [], i = (e, t, n, r, i, a) => ({
		key: `${e}-${n}`,
		group: e,
		metric: n === "build" ? "Build exit code" : "Test exit code",
		source: t,
		before: String(r),
		after: String(i),
		direction: bt(r, i),
		delta: Ot(r, i),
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
	r.push(i("record", "recorded", "build", o.build.before, o.build.after, c)), r.push(i("record", "recorded", "test", o.test.before, o.test.after, c)), r.push(...Rt(a.adoption)), r.push(...Pt(a.barriers)), r.push({
		key: "legacy-death",
		group: "legacy",
		metric: "Death causes (legacy)",
		source: "reference",
		before: String(e.counts.death),
		after: String(o.deathCount),
		direction: St(e.counts.death, o.deathCount),
		delta: Ot(e.counts.death, o.deathCount),
		provenance: l
	}), r.push({
		key: "legacy-verdict",
		group: "legacy",
		metric: "Legacy verdict",
		source: "reference",
		before: e.verdict,
		after: o.verdict,
		direction: wt(e.verdict, o.verdict),
		delta: "",
		provenance: l
	});
	for (let t of m.filter((e) => e in o.scores)) r.push({
		key: `legacy-${t}`,
		group: "legacy",
		metric: `${h[t]} score (legacy)`,
		source: "reference",
		before: Mt(e.scores[t]),
		after: Mt(o.scores[t]),
		direction: xt(e.scores[t], o.scores[t]),
		delta: Ot(e.scores[t], o.scores[t]),
		provenance: l
	});
	return r;
}
function Pt(e) {
	if (!e) return [];
	let t = e.measured, n = `treat run ${t.at} · applied ${t.applied.join(", ") || "none"} · engine ${t.engineCommit.slice(0, 7)} · target ${t.targetCommit.slice(0, 7)} · static probes, provisional · baseline AI-DLC ${e.baseline.version}, harness ${e.baseline.harness}`, r = (e, t, r, i) => ({
		key: `barriers-${e}`,
		group: "barriers",
		metric: t,
		source: "recorded",
		before: String(r),
		after: String(i),
		direction: St(r, i),
		delta: Ot(r, i),
		provenance: n
	});
	return [r("total", "Adoption barriers (provisional)", e.before.total, e.after.total), ..._.filter((t) => e.before.byKind[t] !== 0 || e.after.byKind[t] !== 0).map((t) => r(t, `${t} barriers`, e.before.byKind[t], e.after.byKind[t]))];
}
var Ft = {
	"not-feasible": 0,
	conditional: 1,
	adoptable: 2
};
function It(e, t) {
	if (e === t) return "unchanged";
	let n = Ft[e], r = Ft[t];
	return n === void 0 || r === void 0 ? "changed" : r > n ? "improved" : "worse";
}
function Lt(e, t) {
	return `${pt[e].label} (${t})`;
}
function Rt(e) {
	if (!e) return [];
	let t = e.measured;
	return [{
		key: "adoption-verdict",
		group: "adoption",
		metric: "Adoption verdict (provisional)",
		source: "recorded",
		before: Lt(e.before.verdictKey, e.before.verdict),
		after: Lt(e.after.verdictKey, e.after.verdict),
		direction: It(e.before.verdictKey, e.after.verdictKey),
		delta: "",
		provenance: `treat run ${t.at} · applied ${t.applied.join(", ") || "none"} · engine ${t.engineCommit.slice(0, 7)} · target ${t.targetCommit.slice(0, 7)} · static evaluation, provisional · baseline AI-DLC ${e.baseline.version}, harness ${e.baseline.harness}`,
		reasons: {
			before: [...e.before.reasons],
			after: [...e.after.reasons]
		}
	}];
}
function zt(e, t) {
	return t === null ? `${e}: no material (excluded)` : `${e}: ${t} out of 100`;
}
function Bt(e) {
	return e === null ? "gray" : e >= 70 ? "green" : e >= 40 ? "yellow" : "red";
}
function Vt(e) {
	return e.filter((e) => e.outOfScope).length;
}
function Ht(e) {
	let t = e.file ?? "";
	if (e.lines && e.lines.length > 0) {
		let n = e.lines;
		return `${t}:${n.length === 2 ? `${n[0]}-${n[1]}` : n.join(",")}`;
	}
	return e.line === void 0 ? t : `${t}:${e.line}`;
}
var Ut = "live-session";
function M(e) {
	let t = e.config ? Ce(e.config.target) : void 0, n = e.diagnosis?.diagnosis;
	return {
		tabLabel: t ? n ? `Live diagnosis: ${t}` : `Live session: ${t}` : "Live session",
		targetName: t,
		targetPath: e.config?.target,
		status: Ye(e),
		operator: me,
		diagnosis: n,
		relayedOnly: !n && e.relayedDiagnosis !== void 0,
		timestamp: n?.generatedAt ?? e.startedAt,
		discardable: e.slot !== void 0
	};
}
function Wt(e) {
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
function Gt(e) {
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
var Kt = {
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
}, qt = {
	baseline: "Baseline",
	postChange: "Post-change"
};
function Jt(e) {
	let t = (t) => {
		let n = e[t];
		return {
			key: t,
			label: qt[t],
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
			...Kt[e.verdict.value],
			reason: e.verdict.reason,
			computedAt: e.verdict.computedAt
		},
		honestyNote: e.honestyNote
	};
}
function Yt(e) {
	return e.trim() !== "" && !/^[0-9a-f]{7,40}$/.test(e);
}
function Xt(e) {
	return Yt(e) ? `target: ${e}` : `target commit ${e}`;
}
// core/markdown-export.ts
var N = {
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
}, Zt = {
	entry: "in a Kiro Crew session",
	fromTool: "read from the treat command's own output",
	relayedDiagnosis: "a diagnosis line appears only in the agent's reply, not in the command's own output. Its values are not shown.",
	waiting: "Waiting for the session's diagnosis line.",
	ignored: "diagnosis line(s) were ignored: another schema version, a malformed line, or another patient than the one configured.",
	noEvidence: "The live line carries no finding evidence."
}, Qt = /[\\`*_[\]<>|~#&!@]/g, $t = "<!-- -->";
function en(e) {
	return e.replace(/:(?=\/\/)/g, "\\:").replace(/(mailto|xmpp):/gi, "$1\\:").replace(/(www)\./gi, "$1\\.").replace(/\\@(?=[A-Za-z0-9])/g, `\\@${$t}`).replace(/\\#(?=\d)/g, `\\#${$t}`).replace(/\b(GH)-(?=\d)/gi, `$1-${$t}`);
}
function P(e) {
	return en(e.replace(/\s*[\r\n]+\s*/g, " ").replace(Qt, (e) => `\\${e}`));
}
function tn(e) {
	return P(e.trim()).replace(/^(\d+)([.)])/, "$1\\$2").replace(/^([-+=])/, "\\$1");
}
function F(e) {
	let t = e.replace(/\s*[\r\n]+\s*/g, " ");
	if (t.trim() === "") return "—";
	let n = Math.max(0, ...(t.match(/`+/g) ?? []).map((e) => e.length)), r = "`".repeat(n + 1), i = /^[` ]|[` ]$/.test(t) ? " " : "";
	return `${r}${i}${t}${i}${r}`;
}
function nn(e, t) {
	let n = e.measurement, r = [
		"## Provenance",
		"",
		`- Snapshot: measured ${P(n.generatedAt)} · engine commit ${F(n.engineCommit)} · ${Yt(n.targetCommit) ? `target: ${P(n.targetCommit)}` : `target commit ${F(n.targetCommit)}`}`,
		`- Dataset: ${F(e.id)} · ${e.meta.map(P).join(" · ")}`
	];
	if (t.live) {
		let e = t.live.result;
		r.push(`- Live run: ${A.live.label} · measured ${P(e.generatedAt || "time not reported")} · copy ${F(e.copyDir)} · target commit not reported`);
	} else t.relayed && r.push(`- Live run: ${A.relayed.label} · agent reply · command output not found`);
	return r.push(""), r;
}
function rn(e) {
	let t = e.adoption, n = pt[t.verdictKey], r = [`# AI-DLC adoption diagnosis: ${P(e.targetName)}`, ""];
	return t.provisional && r.push(`> **${N.provisionalChip}.** ${N.provisionalNote}`, ""), r.push(`- Adoption verdict: **${n.symbol} ${n.label}** (engine label: ${P(t.verdict)})${t.provisional ? ` · ${N.provisionalChip}` : ""}`, `- Baseline: AI-DLC ${P(t.baseline.version)} / Target harness: ${P(t.baseline.harness)}`, `- Barriers: ${P(_t(t))}`, t.aidlc.present ? `- AI-DLC found in target: ${P(t.aidlc.versions.join(", ") || (t.aidlc.version ?? ""))}${t.aidlc.note ? ` — ${P(t.aidlc.note)}` : ""}` : `- ${N.noAidlc}`, "", n.blurb, ""), r;
}
function an(e) {
	let t = ht(e), n = [`### Decided by (${t.length} ${t.length === 1 ? "item" : "items"})`, ""];
	return t.length === 0 && n.push(N.noDrivers), t.forEach((e, t) => {
		n.push(e.kind === "barrier" ? `${t + 1}. ${F(e.id)} · ${j[e.remediation].label} · ${P(e.title)}` : `${t + 1}. target-specific unconfirmed · ${P(e.title)}`);
	}), n;
}
function on(e) {
	let t = e.adoption, n = [
		"## Why this verdict",
		"",
		...an(t)
	];
	n.push("", "### Engine reasons (as recorded)", "");
	for (let e of t.verdictReasons) n.push(`- ${P(e)}`);
	return n.push("", `Decision rule: ${P(t.decisionRule)}`, ""), n;
}
function sn(e) {
	let t = [];
	e.file && t.push(F(Ht(e))), e.value && t.push(F(e.value));
	let n = t.join(" ");
	return e.note ? `${n}${n ? " — " : ""}${P(e.note)}` : n;
}
function cn(e, t) {
	return `… ${e} more ${t} not listed here (see the dashboard).`;
}
function ln(e) {
	return e.map((e) => `- ${P(e.message)}${e.assets.length ? ` (${e.assets.map(F).join(", ")})` : ""}`);
}
function un(e, t) {
	let n = [
		`### ${t + 1}. ${F(e.id)} ${P(e.title)}`,
		"",
		`- Remediation: ${j[e.remediation].label} (${e.remediation})`
	];
	return e.asset && n.push(`- Asset: ${F(e.asset)}`), n;
}
function dn(e) {
	let t = e.adoption, n = [`## Barriers (${t.barriers.length})`, ""];
	t.barriers.length === 0 && n.push(N.noBarriers, ""), t.barriers.forEach((t, r) => {
		n.push(...un(t, r));
		let i = vt(t, e.findings);
		if (i.length === 0) n.push(`- Evidence: ${N.noEvidence}`);
		else {
			n.push(`- Evidence (${i.length}):`);
			for (let e of i.slice(0, 10)) n.push(`  - ${sn(e)}`);
			i.length > 10 && n.push(`  - ${cn(i.length - 10, "evidence items")}`);
		}
		n.push("");
	});
	let r = t.unconfirmed.filter((e) => e.scope === "target"), i = t.unconfirmed.filter((e) => e.scope === "tool");
	return n.push(`### Unconfirmed: specific to this target (${r.length})`, "", ...r.length === 0 ? ["None. Counted in the verdict only when present."] : ln(r), "", `### Note: tool-side unknowns (${i.length})`, "", N.toolUnknowns, ...i.length ? ["", ...ln(i)] : [], ""), n;
}
function fn(e) {
	let t = e.adoption, n = yt(t.inventory), r = [
		"## Asset classification",
		"",
		"| Class | Assets |",
		"| --- | ---: |",
		...v.map((e) => `| ${y[e]} | ${n[e]} |`),
		""
	], i = Vt(t.inventory);
	i > 0 && r.push(`${i} assets out of scope (not classified).`, ""), r.push(`### Assets that lose their effect on adoption (${t.lost.length})`, ""), t.lost.length === 0 && r.push("Nothing is lost.");
	for (let e of t.lost.slice(0, 10)) {
		let t = e.section ? `${F(e.path)} ${P(e.section)}` : F(e.path), n = [e.kind, ...e.weight ? [e.weight] : []].map(P);
		r.push(`- ${t} (${n.join(", ")}): ${P(e.why)}`);
	}
	return t.lost.length > 10 && r.push(`- ${cn(t.lost.length - 10, "assets")}`), r.push(""), r;
}
function pn(e) {
	let t = (e) => `- [ ] ${F(e.id)} ${P(e.title)}${e.asset ? ` (${F(e.asset)})` : ""}`, n = e.barriers.filter((e) => e.remediation === "auto"), r = e.barriers.filter((e) => e.remediation === "human"), i = e.unconfirmed.filter((e) => e.scope === "target"), a = ["## Next actions", ""];
	return n.length + r.length + i.length === 0 && a.push(N.noDrivers, ""), n.length && a.push(`### The tool can fix it: ${j.auto.label} (${n.length})`, "", ...n.map(t), ""), r.length && a.push(`### A person must decide: ${j.human.label} (${r.length})`, "", ...r.map(t), ""), i.length && a.push(`### Confirm: target-specific unconfirmed (${i.length})`, "", ...i.map((e) => `- [ ] ${P(e.message)}`), ""), a;
}
function mn(e) {
	return e === "reference" ? kt.label : A[e].label;
}
function hn(e) {
	if (!e.direction) return P(e.delta);
	let t = e.delta ? `${e.delta} ` : "";
	return `${Dt[e.direction]} ${P(t)}${Et[e.direction]}`;
}
function gn(e) {
	if (e.live) {
		let t = e.live.result;
		return [
			`### ${A.live.label}: ${t.revivalVerified ? N.liveVerified : N.liveNotVerified}`,
			"",
			`Treatments ${t.applied.map(F).join(", ") || "none"} applied in ${F(t.copyDir)}${t.generatedAt ? ` at ${P(t.generatedAt)}` : ""}. ${A.live.meaning} The patient repo was not modified.`,
			""
		];
	}
	if (e.relayed) {
		let t = e.relayed.result;
		return [
			`### ${A.relayed.label}`,
			"",
			`The agent's reply contains a result line for the approved run (${t.applied.map(F).join(", ") || "no treatments applied"}), but the command's own output was not found in the session history. ${A.relayed.meaning}`,
			""
		];
	}
	return [];
}
function _n(e, t) {
	let n = e.treatment, r = Nt(e, t.live, t.relayed), i = ["## Treatment and result", ""];
	if (n) {
		i.push("### Treatments on record", "");
		for (let e of n.proposals) i.push(`- ${F(e.id)} **${P(e.name)}**: ${P(e.detail)}`);
		i.push("");
	}
	if (i.push(...gn(t)), n ? i.push(`### ${A.recorded.label}: ${n.revival.verified ? N.recordVerified : N.recordNotVerified}`, "", tn(n.revival.note), "", `> ${n.adoption ? N.legacyCaveatWithAdoption : N.legacyCaveat}`, "") : i.push(N.noTreatment, ""), r.length === 0) return i;
	let a = [...new Set(r.map((e) => e.source))];
	i.push("### Sources", "");
	for (let e of a) i.push(`- **${mn(e)}**: ${e === "reference" ? kt.meaning : A[e].meaning}`);
	i.push("");
	for (let e of At) {
		let t = r.filter((t) => t.group === e);
		if (t.length !== 0) {
			i.push(`#### ${jt[e]}`, "", "| Metric | Source | Before | After | Δ | Where the values come from |", "| --- | --- | ---: | ---: | ---: | --- |", ...t.map((e) => `| ${P(e.metric)} | ${mn(e.source)} | ${P(e.before)} | ${P(e.after)} | ${hn(e)} | ${P(e.provenance)} |`), "");
			for (let e of t) e.reasons && i.push(e.direction === "unchanged" ? `${P(e.metric)}: unchanged by the treatment: ${P(e.after)}. Reasons the evaluation gives:` : `${P(e.metric)}: reasons the evaluation gives:`, "", ...e.reasons.after.map((e) => `- After (treated copy): ${P(e)}`), ...e.reasons.before.map((e) => `- Before (pristine copy): ${P(e)}`), "");
		}
	}
	return n && i.push(N.recordFootnote, ""), i;
}
function vn(e, t = {}) {
	return `${[
		...rn(e),
		...nn(e, t),
		...on(e),
		...dn(e),
		...fn(e),
		...pn(e.adoption),
		..._n(e, t),
		"---",
		"",
		"Exported from AI-DLC Wall Doctor. Contains only what the dashboard shows for this dataset; nothing was re-measured for the export."
	].join("\n")}\n`;
}
function yn(e) {
	let t = M(e), n = t.diagnosis, r = [];
	if (n) {
		let e = pt[n.verdictKey], t = Gt(n);
		r.push(`- Diagnosis: ${A.live.symbol} ${A.live.label} · ${Zt.fromTool} · diagnosed ${P(n.generatedAt)}`, `- Adoption verdict: **${e.symbol} ${e.label}**${n.provisional ? ` · ${N.provisionalChip}` : ""}`, `- Baseline: AI-DLC ${P(n.baseline.version)} / Target harness: ${P(n.baseline.harness)}`, `- Barriers: ${P(_t(t))}`, n.aidlc.present ? `- AI-DLC found in target: ${P(n.aidlc.versions.join(", "))}` : `- ${N.noAidlc}`, "", e.blurb, "", "## Why this verdict", "", ...an(t), "", "### Engine reasons (as printed)", "", ...n.verdictReasons.map((e) => `- ${P(e)}`), "");
		let i = Wt(n);
		r.push(`## Barriers (${n.counts.total})`, "", "### By kind", ""), i.length === 0 ? r.push(N.noBarriers, "") : r.push("| Check | Barriers | Auto-fixable | Need human work |", "| --- | ---: | ---: | ---: |", ...i.map((e) => `| ${P(e.id)} | ${e.count} | ${e.auto} | ${e.human} |`), ""), n.barriers.forEach((e, t) => r.push(...un(e, t), "")), r.push(`### Unconfirmed: specific to this target (${t.unconfirmed.length})`, "", ...t.unconfirmed.length === 0 ? ["None. Counted in the verdict only when present."] : ln(t.unconfirmed), "", `${Zt.noEvidence} Run \`npm run evaluate\` on the patient for file and line evidence.`, "", ...pn(t));
	} else t.relayedOnly ? r.push(`## Diagnosis: ${A.relayed.label}`, "", `${A.relayed.symbol} ${A.relayed.label}: ${Zt.relayedDiagnosis}`, "") : (r.push("## Diagnosis", ""), r.push(e.slot ? Zt.waiting : "No session yet.", ""));
	return e.ignoredDiagnoses > 0 && r.push(`> ${e.ignoredDiagnoses} ${Zt.ignored}`, ""), r;
}
function bn(e) {
	let t = M(e), n = [`# AI-DLC adoption diagnosis (live): ${P(t.targetName ?? "Live session")}`, ""];
	t.diagnosis?.provisional && n.push(`> **${N.provisionalChip}.** ${N.provisionalNote}`, ""), n.push(`- Live entry: run by the ${t.operator} ${Zt.entry}${t.targetPath ? ` · patient ${F(t.targetPath)}` : ""}`, `- Session: ${e.slot ? F(e.slot) : "—"} · status ${Xe[t.status].label}${e.startedAt ? ` · started ${P(e.startedAt)}` : ""}`, ...t.diagnosis ? [] : [""], ...yn(e), "## Treatment and result", "");
	let r = gn({
		live: e.live,
		relayed: e.relayed
	});
	return n.push(...r.length ? r : ["No treatment result in this session.", ""], "---", "", "Exported from AI-DLC Wall Doctor. Contains only what the live entry shows for this session; nothing was re-measured for the export."), `${n.join("\n")}\n`;
}
function xn(e) {
	let t = M(e), n = (e) => e.replace(/[^A-Za-z0-9._-]+/g, "-");
	return `wall-doctor-live-${n(t.targetName ?? "session")}-${n(t.timestamp ?? "undated")}.md`;
}
function Sn(e, t = {}) {
	let n = (e) => e.replace(/[^A-Za-z0-9._-]+/g, "-"), r = t.live || t.relayed ? "-live" : "";
	return `wall-doctor-${n(e.id)}-${n(e.measurement.generatedAt)}${r}.md`;
}
// ui/src/imports-area.ts
var Cn = "wall-doctor-imports", wn = /^[0-9a-f]{16,64}$/, Tn = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;
function En() {
	let e = /* @__PURE__ */ new Uint8Array(16);
	return globalThis.crypto.getRandomValues(e), Array.from(e, (e) => e.toString(16).padStart(2, "0")).join("");
}
// ui/src/live-imports-list.ts
var Dn = "WALL_DOCTOR_IMPORT_LIST", On = "WALL_DOCTOR_IMPORT_LIST_FAILED", kn = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/, An = "wall-doctor-imports-list-", jn = /^\/[A-Za-z0-9._/-]+$/, I = (e) => e.length > 1 ? e.replace(/\/+$/, "") : e, Mn = (e) => jn.test(e) && !e.split("/").includes("..");
function Nn(e, t) {
	return `npm --prefix ${I(e)} run list-imports -- --nonce ${t}`;
}
function Pn(e, t) {
	return [
		"Wall Doctor imported-project listing, started from the dashboard. Follow these steps exactly.",
		"",
		"1. Run exactly this command. It only lists the project directories in Wall Doctor's managed imports area; it creates, changes and deletes nothing. It waits for the human's approval in the dashboard.",
		`   ${Nn(e, t)}`,
		"   If it is rejected, do not retry and do not run any other command. Reply \"Listing rejected.\" and stop.",
		"2. When it has run, reply \"Listing done.\" and stop. Do not copy or summarize its output.",
		"",
		"Rules: run no shell command other than this one, and no other tool either: do not read, grep or list anything yourself. Never push, open pull requests or issues, or send anything to any external service."
	].join("\n");
}
function Fn(e) {
	let t = /^\s*npm --prefix (\S+) run list-imports -- --nonce (\S+)\s*$/m.exec(e);
	if (!t) return null;
	let n = t[1], r = t[2];
	return !Mn(n) || !wn.test(r) ? null : e.trim() === Pn(n, r).trim() ? {
		appDir: I(n),
		nonce: r
	} : null;
}
function In(e) {
	for (let t of e) {
		if (t.role !== "user") continue;
		let e = Fn(t.content);
		if (e) return e;
	}
	return null;
}
var Ln = /* @__PURE__ */ new Set([
	"shell",
	"execute_bash",
	"bash",
	"run_shell",
	"run_command"
]), Rn = /[;|&$`<>(){}*?!~'"\\\n\r]/;
function zn(e, t, n, r) {
	let i = (e) => ({
		approvable: !1,
		reason: e
	});
	if (!Ln.has(e.trim().toLowerCase())) return i(`Tool "${e}" is not the listing command`);
	let a = t.trim(), o, s = /^cd\s+(\S+)\s+&&\s+(.*)$/s.exec(a);
	if (s && (o = s[1], a = s[2]), Rn.test(a) || o && Rn.test(o)) return i("Command contains shell metacharacters");
	let c = a.split(/\s+/), l = 0;
	if (c[l++] !== "npm") return i("Not the listing command");
	let u;
	return c[l] === "--prefix" && (u = c[l + 1], l += 2), c[l] !== "run" || c[l + 1] !== "list-imports" || c[l + 2] !== "--" ? i("Not the listing command") : (l += 3, c[l++] !== "--nonce" || c[l++] !== r ? i("Missing or wrong --nonce for this listing") : l === c.length ? (u !== void 0 || o !== void 0) && (u === void 0 || I(u) === I(n)) && (o === void 0 || I(o) === I(n)) ? {
		approvable: !0,
		reason: ""
	} : i("Working directory not pinned to the Wall Doctor checkout") : i("Unexpected extra arguments"));
}
function Bn(e) {
	let t = e.trim();
	for (let [e, n] of [[On, !0], [Dn, !1]]) {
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
		if (typeof i != "string" || !Mn(i) || i.split("/").pop() !== "wall-doctor-imports" || typeof r.exists != "boolean" || !Array.isArray(r.projects)) return null;
		let a = [];
		for (let e of r.projects) {
			let t = e ?? {};
			if (typeof t.name != "string" || typeof t.path != "string" || !kn.test(t.name) || t.path !== `${i}/${t.name}`) return null;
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
function Vn(e, t, n, r) {
	let i = /* @__PURE__ */ new Map(), a, o = !1;
	for (let s of e) if (!(s.index <= t || s.index >= n || !D(s))) for (let e of fe(s)) for (let t of e.split(/\r?\n/)) {
		t.includes("WALL_DOCTOR_IMPORT_LIST") && (o = !0);
		let e = Bn(t);
		e && e.nonce === r && (e.ok ? i.set(JSON.stringify(e.list), e.list) : a ??= e.error);
	}
	if (i.size > 1) return { conflict: !0 };
	let s = [...i.values()][0];
	return s ? { list: s } : a === void 0 ? o ? { unrecognised: !0 } : {} : { error: a };
}
function Hn(e, t) {
	let n = (e) => ({
		disabled: !0,
		label: e,
		options: [],
		selected: ""
	});
	if (!e) return n("Imported projects not loaded yet. Load them to pick one (a read-only listing that waits for your approval).");
	if (!e.exists) return n("No imports area on the Crew host yet: import a repository by URL first.");
	if (e.projects.length === 0) return n("The imports area is empty: import a repository by URL first.");
	let r = I(t.trim());
	return {
		disabled: !1,
		label: `${e.projects.length} imported project(s) in ${e.area}`,
		options: e.projects,
		selected: e.projects.some((e) => e.path === r) ? r : ""
	};
}
var Un = "kiro-crew-aidlc-wall-doctor.imports-list.v1", Wn = "kiro-crew-aidlc-wall-doctor.imports-list-dismissed.v1", Gn = (e) => typeof e == "string" ? e : "", Kn = (e, t) => [...e.filter((e) => e !== t), t].slice(-50);
function qn(e) {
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
function Jn(e) {
	if (typeof e != "string") return [];
	try {
		let t = JSON.parse(e);
		return Array.isArray(t) ? t.filter((e) => typeof e == "string" && e.startsWith("wall-doctor-imports-list-")) : [];
	} catch {
		return [];
	}
}
function Yn(e) {
	let t = (t, n) => {
		try {
			return e ? t(e) : n;
		} catch {
			return n;
		}
	};
	return {
		load: () => t((e) => qn(e.getItem(Un)), null),
		save: (e) => t((t) => t.setItem(Un, JSON.stringify(e)), void 0),
		clear: () => t((e) => e.removeItem(Un), void 0),
		dismissed: () => t((e) => Jn(e.getItem(Wn)), []),
		dismiss: (e) => t((t) => {
			let n = Jn(t.getItem(Wn));
			t.setItem(Wn, JSON.stringify(Kn(n, e)));
		}, void 0)
	};
}
var Xn = () => {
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
			t = Kn(t, e);
		}
	};
};
function Zn(e, t = /* @__PURE__ */ new Set()) {
	let n = [];
	for (let r of e) {
		let e = Gn(r.key) || Gn(r.slot);
		if (!e.startsWith("wall-doctor-imports-list-") || t.has(e)) continue;
		let i = Gn(r.agent);
		if (i && !i.includes("diagnostician")) continue;
		let a = Number(e.slice(25));
		n.push({
			slot: e,
			ms: Number.isFinite(a) ? a : 0
		});
	}
	return n.sort((e, t) => t.ms - e.ms);
}
var Qn = 18e4, $n = /reject|deny|denied|cancel/i;
function er(e, t, n) {
	let r = !1, i = !1;
	for (let a of e) {
		if (a.role !== "permission") continue;
		let { tool: e, input: o } = T(a);
		if (!zn(e, o, t, n).approvable) {
			i = !0;
			continue;
		}
		let s = a.meta.resolved;
		s && !(typeof s == "string" && $n.test(s)) && (r = !0);
	}
	return {
		approved: r,
		foreign: i
	};
}
function tr(e) {
	let t;
	for (let n of e) {
		if (n.role === "user" || n.role === "permission" || D(n)) continue;
		let e = n.content.trim();
		e === "Listing rejected." ? t = "rejected" : e === "Listing done." && (t = "done");
	}
	return t;
}
var nr = (e) => `${e.id}#${e.mid}`, rr = (e) => e instanceof Error ? e.message : String(e), ir = "Imports area not listed:";
function ar(e, t = () => /* @__PURE__ */ new Date(), n = En, r = Xn()) {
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
	}, _ = () => t().getTime() - c >= Qn, v = (e) => ({
		phase: "failed",
		error: `${ir} no listing output appeared in session ${e} within ${Qn / 6e4} minutes.`
	}), y = (e, n) => {
		let r = i.appDir, s = i.slot, d = Vn(e, -1, Infinity, a), f = er(e, r, a);
		f.foreign && (u = !0);
		let p = o || f.approved, m = d.conflict || d.list || d.error !== void 0 || d.unrecognised;
		if (m && u) return {
			phase: "failed",
			error: `${ir} the listing session also holds a permission request (pending or decided) for a command other than the pinned listing, so its output was not used.`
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
			error: `${ir} listing output not recognised (the command printed a listing line this page does not accept, for example a path outside letters, digits and . _ - /).`
		} : {
			phase: "failed",
			error: `${ir} ${d.error}`
		};
		if (n > 0) return c = t().getTime(), l = 0, null;
		let h = tr(e);
		return h === "rejected" ? {
			phase: "failed",
			error: "Listing rejected."
		} : h === "done" ? ++l >= 2 ? {
			phase: "failed",
			error: m ? `${ir} the listing in session ${s} was not approved from this page (and no approved listing request is shown in the session), so it was not used.` : `${ir} session ${s} finished, but no listing output from the command was found in its history.`
		} : null : (l = 0, _() ? v(s) : null);
	}, b = async () => {
		if (!e || !i.slot || !i.appDir || i.phase !== "waiting") return;
		let t = i.slot, n = i.appDir, r = () => i.phase === "waiting" && i.slot === t, o;
		try {
			o = await e.readHistory(t);
		} catch (e) {
			if (!r()) return;
			_() ? g(v(t)) : p({ error: `Could not read the listing session: ${rr(e)}` });
			return;
		}
		if (!r()) return;
		let s = oe(o, t).filter((e) => !d.has(nr(e))).map((e) => ({
			key: nr(e),
			approval: e,
			...zn(e.tool, e.input, n, a)
		})), c = de(o), l = y(o, s.length);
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
					error: `Decision not sent: ${rr(e)}`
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
			let n = r.load(), c = new Set(r.dismissed()), l = new Set(t.map((e) => Gn(e.key) || Gn(e.slot)));
			n && !l.has(n.slot) && r.clear();
			let u = n && l.has(n.slot) && !c.has(n.slot) ? [n.slot] : [], f = [...u, ...Zn(t, c).map((e) => e.slot).filter((e) => !u.includes(e))];
			for (let t of f.slice(0, 3)) {
				let r = await e.readHistory(t).catch(() => null), c = r ? In(r) : null;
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
				if (!Mn(c)) p({
					phase: "failed",
					error: "Wall Doctor checkout: use an absolute path of letters, digits and . _ - / only"
				});
				else if (o = !1, s = !1, l = 0, d.clear(), a = n(), !wn.test(a)) p({
					phase: "failed",
					error: "Could not create a listing nonce"
				});
				else {
					r.clear(), p({
						phase: "starting",
						appDir: I(c),
						slot: void 0,
						rediscovered: !1,
						pending: [],
						stats: void 0,
						error: void 0
					});
					try {
						await e.startSession(`${An}${t().getTime()}`, ee, Pn(I(c), a), (e) => m() === "starting" && (S(e), !0));
					} catch (e) {
						let t = e instanceof E ? e.slot : void 0;
						if (t === void 0 || i.slot !== t) {
							let t = m();
							(t === "starting" || t === "waiting") && p({
								phase: "failed",
								error: `Listing session not started: ${rr(e)}`
							});
							return;
						}
						if (e instanceof E && e.status !== void 0) {
							g({
								phase: "failed",
								error: `Listing session not started: ${rr(e)}`
							});
							return;
						}
						p({ error: `The listing prompt's receipt could not be read (${rr(e)}); following the session.` });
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
var or = "WALL_DOCTOR_IMPORT", sr = "WALL_DOCTOR_IMPORT_FAILED", cr = /^https:\/\/[A-Za-z0-9.:/_-]+$/, lr = /^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)*$/, ur = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/, dr = /* @__PURE__ */ new Set([
	"localhost",
	"local",
	"localdomain",
	"internal",
	"lan",
	"home",
	"arpa"
]);
function fr(e) {
	let t = e.toLowerCase().split("."), n = t[t.length - 1];
	if (/^[0-9]+$/.test(n)) {
		if (t.length !== 4 || !t.every((e) => /^(0|[1-9][0-9]{0,2})$/.test(e) && Number(e) <= 255)) return "numeric hosts must be a plain dotted IPv4 address";
		let [e, n, r] = t.map(Number);
		return e === 0 || e === 10 || e === 127 || e === 100 && n >= 64 && n <= 127 || e === 169 && n === 254 || e === 172 && n >= 16 && n <= 31 || e === 192 && n === 168 || e === 192 && n === 0 && r === 0 || e === 198 && (n === 18 || n === 19) || e >= 224 ? "loopback, link-local, private and reserved addresses are not accepted" : "";
	}
	return t.length < 2 ? "single-label hosts are not accepted" : dr.has(n) ? "local and internal host names are not accepted" : "";
}
function pr(e) {
	let t = e.trim(), n = (e) => ({
		ok: !1,
		error: e
	});
	if (t === "") return n("enter a repository URL");
	if (t.length > 300) return n("URL is longer than 300 characters");
	if (!t.startsWith("https://")) return n("only https:// URLs are accepted");
	if (!cr.test(t)) return n("URL may contain only letters, digits and . : / _ - (no credentials, query, fragment or encoding)");
	let r = t.slice(8).replace(/\/+$/, ""), i = r.indexOf("/");
	if (i < 0) return n("URL needs an owner and a repository path");
	let a = /^([^:]+)(?::(\d{1,5}))?$/.exec(r.slice(0, i));
	if (!a || !lr.test(a[1])) return n("URL host is not valid");
	let o = fr(a[1]);
	if (o) return n(`URL host: ${o}`);
	if (a[2] !== void 0 && (Number(a[2]) < 1 || Number(a[2]) > 65535)) return n("URL port is not valid");
	let s = r.slice(i + 1).split("/");
	if (s.length < 2) return n("URL needs an owner and a repository path");
	if (!s.every((e) => ur.test(e))) return n("URL path segments must be plain names (no empty, '.', '..' or leading '-')");
	let c = s[s.length - 1], l = c.endsWith(".git") ? c.slice(0, -4) : c;
	return ur.test(l) ? {
		ok: !0,
		url: `https://${r}`,
		name: l
	} : n("URL does not name a repository");
}
var mr = /^\/[A-Za-z0-9._/-]+$/, hr = (e) => e.length > 1 ? e.replace(/\/+$/, "") : e;
function gr(e, t, n) {
	return `npm --prefix ${hr(e)} run import-repo -- ${t} --nonce ${n}`;
}
function _r(e, t, n) {
	return [
		"Wall Doctor repository import, started from the dashboard. Follow these steps exactly.",
		"",
		"1. Run exactly this command. It shallow-clones the repository into Wall Doctor's managed imports area (nothing else is written) and waits for the human's approval in the dashboard.",
		`   ${gr(e, t, n)}`,
		"   If it is rejected, do not retry and do not run any other command. Reply \"Import rejected; nothing was cloned.\" and stop.",
		`2. When it has run, copy the line that starts with ${or} (or ${sr}) from its output into your reply, verbatim.`,
		"",
		"Rules: run no shell command other than this one, and no other tool either: do not read, grep or list the clone, and do not diagnose or modify it. Never push, open pull requests or issues, or send anything to the source repository or any external service."
	].join("\n");
}
var vr = /* @__PURE__ */ new Set([
	"shell",
	"execute_bash",
	"bash",
	"run_shell",
	"run_command"
]), yr = /[;|&$`<>(){}*?!~'"\\\n\r]/;
function br(e, t, n, r, i) {
	let a = (e) => ({
		approvable: !1,
		reason: e
	});
	if (!vr.has(e.trim().toLowerCase())) return a(`Tool "${e}" is not the import command`);
	let o = t.trim(), s, c = /^cd\s+(\S+)\s+&&\s+(.*)$/s.exec(o);
	if (c && (s = c[1], o = c[2]), yr.test(o) || s && yr.test(s)) return a("Command contains shell metacharacters");
	let l = o.split(/\s+/), u = 0;
	if (l[u++] !== "npm") return a("Not the import command");
	let d;
	if (l[u] === "--prefix" && (d = l[u + 1], u += 2), l[u] !== "run" || l[u + 1] !== "import-repo" || l[u + 2] !== "--") return a("Not the import command");
	u += 3;
	let f = l[u++];
	return l[u++] !== "--nonce" || l[u++] !== i ? a("Missing or wrong --nonce for this import") : u === l.length ? f === r ? (d !== void 0 || s !== void 0) && (d === void 0 || hr(d) === hr(n)) && (s === void 0 || hr(s) === hr(n)) ? {
		approvable: !0,
		reason: ""
	} : a("Working directory not pinned to the Wall Doctor checkout") : a("Repository URL is not the requested one") : a("Unexpected extra arguments");
}
var xr = /^[A-Za-z0-9_][A-Za-z0-9._-]*-[0-9a-f]{8}$/;
function Sr(e, t, n) {
	let r = (e) => mr.test(e) && !e.split("/").includes("..");
	if (!r(e) || !r(t) || e.split("/").pop() !== "wall-doctor-imports") return !1;
	let i = t.slice(e.length + 1);
	return t.startsWith(`${e}/`) && xr.test(i) && i.startsWith(`${n}-`) && i.length === n.length + 9;
}
function Cr(e) {
	let t = e.trim();
	for (let [e, n] of [[sr, !0], [or, !1]]) {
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
		} : null : typeof r.name != "string" || typeof r.area != "string" || typeof r.path != "string" || !Sr(r.area, r.path, r.name) ? null : {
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
var wr = "wall-doctor-import-", Tr = (e) => e.startsWith("wall-doctor-import-") && /^[0-9]+$/.test(e.slice(19));
function Er(e) {
	let t = /^\s*npm --prefix (\S+) run import-repo -- (\S+) --nonce (\S+)\s*$/m.exec(e);
	if (!t) return null;
	let n = t[1], r = t[2], i = t[3], a = pr(r);
	return !mr.test(n) || n.split("/").includes("..") || !a.ok || a.url !== r || !wn.test(i) ? null : e.trim() === _r(n, r, i).trim() ? {
		appDir: hr(n),
		url: r,
		nonce: i
	} : null;
}
function Dr(e) {
	for (let t of e) {
		if (t.role !== "user") continue;
		let e = Er(t.content);
		if (e) return e;
	}
	return null;
}
var Or = "kiro-crew-aidlc-wall-doctor.import.v1", kr = "kiro-crew-aidlc-wall-doctor.import-dismissed.v1", Ar = (e) => typeof e == "string" ? e : "", jr = (e, t) => [...e.filter((e) => e !== t), t].slice(-50);
function Mr(e) {
	if (typeof e != "string") return null;
	try {
		let t = JSON.parse(e);
		return !t || t.v !== 1 || typeof t.slot != "string" || !Tr(t.slot) || typeof t.approved != "boolean" ? null : {
			v: 1,
			slot: t.slot,
			approved: t.approved
		};
	} catch {
		return null;
	}
}
function Nr(e) {
	if (typeof e != "string") return [];
	try {
		let t = JSON.parse(e);
		return Array.isArray(t) ? t.filter((e) => typeof e == "string" && Tr(e)) : [];
	} catch {
		return [];
	}
}
function Pr(e) {
	let t = (t, n) => {
		try {
			return e ? t(e) : n;
		} catch {
			return n;
		}
	};
	return {
		load: () => t((e) => Mr(e.getItem(Or)), null),
		save: (e) => t((t) => t.setItem(Or, JSON.stringify(e)), void 0),
		clear: () => t((e) => e.removeItem(Or), void 0),
		dismissed: () => t((e) => Nr(e.getItem(kr)), []),
		dismiss: (e) => t((t) => {
			let n = Nr(t.getItem(kr));
			t.setItem(kr, JSON.stringify(jr(n, e)));
		}, void 0)
	};
}
var Fr = () => {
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
			t = jr(t, e);
		}
	};
};
function Ir(e, t = /* @__PURE__ */ new Set()) {
	let n = [];
	for (let r of e) {
		let e = Ar(r.key) || Ar(r.slot);
		if (!Tr(e) || t.has(e)) continue;
		let i = Ar(r.agent);
		(!i || i.includes("diagnostician")) && n.push({
			slot: e,
			ms: Number(e.slice(19))
		});
	}
	return n.sort((e, t) => t.ms - e.ms);
}
var Lr = 36e4, Rr = "Import rejected; nothing was cloned.", zr = /reject|deny|denied|cancel/i;
function Br(e, t, n, r) {
	let i = !1, a = !1;
	for (let o of e) {
		if (o.role !== "permission") continue;
		let { tool: e, input: s } = T(o);
		if (!br(e, s, t, n, r).approvable) {
			a = !0;
			continue;
		}
		let c = o.meta.resolved;
		c && !(typeof c == "string" && zr.test(c)) && (i = !0);
	}
	return {
		approved: i,
		foreign: a
	};
}
function Vr(e, t, n) {
	let r = /* @__PURE__ */ new Map(), i, a;
	for (let o of e) if (o.role !== "user" && o.role !== "permission") for (let e of fe(o)) for (let s of e.split(/\r?\n/)) {
		let e = Cr(s);
		e && e.nonce === n && (e.ok && e.imported.url !== t || (D(o) ? e.ok ? r.set(e.imported.path, e.imported) : i ??= e.error : e.ok && (a = e.imported)));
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
function Hr(e, t) {
	let n;
	for (let r of e) if (!(r.role === "user" || r.role === "permission" || D(r))) {
		if (r.content.trim() === "Import rejected; nothing was cloned.") n = "rejected";
		else for (let e of r.content.split(/\r?\n/)) Cr(e)?.nonce === t && (n = "done");
	}
	return n;
}
var Ur = (e) => `${e.id}#${e.mid}`, Wr = (e) => e instanceof Error ? e.message : String(e), Gr = "Import result not adopted:", Kr = /* @__PURE__ */ new Set([
	"imported",
	"failed",
	"ended"
]);
function qr(e, t = () => /* @__PURE__ */ new Date(), n = En, r = Fr()) {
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
	}, _ = () => t().getTime() - s >= Lr, v = (e) => ({
		phase: "ended",
		error: `${Gr} no ${or} line from the import command appeared in session ${e} within ${Lr / 6e4} minutes.`
	}), y = (e, n) => {
		let r = i.appDir, u = i.url, d = i.slot, f = Vr(e, u, a), p = Br(e, r, u, a);
		p.foreign && (l = !0);
		let m = o || p.approved, h = f.conflict || f.imported || f.failure !== void 0;
		if (h && l) return {
			phase: "failed",
			error: `${Gr} the import session also holds a permission request (pending or decided) for a command other than the pinned import, so its output was not used.`
		};
		if (h && m) return f.conflict ? {
			phase: "failed",
			error: "Conflicting import results in the session; none was used as the patient repo."
		} : f.imported ? {
			phase: "imported",
			imported: f.imported,
			list: Vn(e, -1, Infinity, a).list,
			error: void 0
		} : {
			phase: "failed",
			error: `Import failed: ${f.failure}`
		};
		if (n > 0) return s = t().getTime(), c = 0, null;
		let g = Hr(e, a);
		return g === "rejected" ? {
			phase: "failed",
			error: Rr
		} : g === "done" ? ++c >= 2 ? h ? {
			phase: "failed",
			error: `${Gr} the import in session ${d} was not approved from this page (and no approved import request is shown in the session), so its result was not used.`
		} : {
			phase: "ended",
			error: `${Gr} session ${d} finished, but no ${or} line from the import command was found in its history.`
		} : null : (c = 0, _() ? v(d) : null);
	}, b = async () => {
		if (!e || !i.slot || !i.appDir || !i.url || i.phase !== "waiting") return;
		let t = i.slot, n = i.appDir, r = i.url, o = () => i.phase === "waiting" && i.slot === t, s;
		try {
			s = await e.readHistory(t);
		} catch (e) {
			if (!o()) return;
			_() ? g(v(t)) : p({ error: `Could not read the import session: ${Wr(e)}` });
			return;
		}
		if (!o()) return;
		let c = oe(s, t).filter((e) => !d.has(Ur(e))).map((e) => ({
			key: Ur(e),
			approval: e,
			...br(e.tool, e.input, n, r, a)
		})), l = de(s), u = Vr(s, r, a).relayed, f = y(s, c.length);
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
					error: `Decision not sent: ${Wr(e)}`
				});
				return;
			}
			d.add(n), p({
				deciding: void 0,
				pending: i.pending.filter((e) => e.key !== n)
			}), r === "rejected" ? g({
				phase: "failed",
				error: Rr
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
			let n = r.load(), s = new Set(r.dismissed()), c = new Set(t.map((e) => Ar(e.key) || Ar(e.slot)));
			n && !c.has(n.slot) && r.clear();
			let l = n && c.has(n.slot) && !s.has(n.slot) ? [n.slot] : [], u = [...l, ...Ir(t, s).map((e) => e.slot).filter((e) => !l.includes(e))];
			for (let t of u.slice(0, 3)) {
				let r = await e.readHistory(t).catch(() => null), s = r ? Dr(r) : null;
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
			let h = pr(f), _ = mr.test(s) && !s.split("/").includes("..");
			if (!h.ok || !_) {
				p({
					phase: "failed",
					error: h.ok ? "Wall Doctor checkout: use an absolute path of letters, digits and . _ - / only" : `Repository URL: ${h.error}`
				});
				return;
			}
			if (i.slot && !Kr.has(i.phase) && r.dismiss(i.slot), o = !1, c = 0, l = !1, d.clear(), a = n(), !wn.test(a)) {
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
				appDir: hr(s),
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
				y = await e.startSession(`${wr}${t().getTime()}`, ee, _r(s, h.url, a), (e) => v !== u || m() !== "starting" ? !1 : (S(e), !0));
			} catch (e) {
				if (v !== u) return;
				let t = e instanceof E ? e.slot : void 0;
				if (t === void 0 || i.slot !== t) {
					let t = m();
					(t === "starting" || t === "waiting") && p({
						phase: "failed",
						error: `Import session not started: ${Wr(e)}`
					});
					return;
				}
				if (e instanceof E && e.status !== void 0) {
					g({
						phase: "failed",
						error: `Import session not started: ${Wr(e)}`
					});
					return;
				}
				p({ error: `The import prompt's receipt could not be read (${Wr(e)}); following the session.` }), await b();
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
var Jr = /^\/[A-Za-z0-9._/-]+$/;
function L(e) {
	return Jr.test(e) && !e.split("/").includes("..");
}
function R(e) {
	return e.length > 1 ? e.replace(/\/+$/, "") : e;
}
var Yr = ".wall-doctor";
function Xr(e) {
	if (!e || !L(e)) return null;
	let t = `/${Yr}/${Cn}`, n = R(e);
	if (!n.endsWith(t)) return null;
	let r = n.slice(0, -t.length);
	return r.length > 1 ? r : null;
}
function Zr(e) {
	if (!L(e)) return null;
	let t = /^(\/home\/[^/]+|\/Users\/[^/]+|\/root)(?:\/|$)/.exec(R(e));
	return t ? t[1] : null;
}
function Qr(e, t) {
	let n = Xr(e);
	if (n) return {
		home: n,
		source: "imports-area"
	};
	let r = Zr(t.trim());
	return r ? {
		home: r,
		source: "checkout"
	} : null;
}
var $r = {
	"imports-area": "the imports area the last listing reported",
	checkout: "the Wall Doctor checkout path"
}, ei = `${Yr}/copies`;
function ti(e, t = Math.random) {
	let n = (e, t = 2) => String(e).padStart(t, "0");
	return `${`${e.getUTCFullYear()}${n(e.getUTCMonth() + 1)}${n(e.getUTCDate())}`}-${`${n(e.getUTCHours())}${n(e.getUTCMinutes())}${n(e.getUTCSeconds())}`}-${Math.floor(t() * 65536).toString(16).padStart(4, "0").slice(-4)}`;
}
function ni(e) {
	return Ce(e.trim()).replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^[.-]+/, "") || "patient";
}
function ri(e, t, n) {
	if (!e.trim()) return {
		ok: !1,
		reason: "Choose the patient repo first."
	};
	if (!t) return {
		ok: !1,
		reason: "The home directory on the Crew host is not known yet: load the imported projects (the listing reports it) or enter a Wall Doctor checkout under /home/<user>, /Users/<user> or /root. Or enter a copy directory yourself."
	};
	let r = `${t.home}/${ei}/${ni(e)}-${n}`;
	return L(r) ? {
		ok: !0,
		path: r,
		home: t
	} : {
		ok: !1,
		reason: "The generated path is not usable."
	};
}
function ii(e, t) {
	return e.trim() || (t.ok ? t.path : "");
}
var ai = ["dead-memo-cli", "dead-link-cli"], oi = ["healthy-mini"], si = {
	imported: "Imported projects",
	watched: "Watched by the Bot (expected locations, not checked on the host)",
	recent: "Recently used on this page"
};
function ci(e) {
	let t = [], n = /* @__PURE__ */ new Set(), r = (e, r, i) => {
		let a = R(i.trim());
		L(a) && !n.has(a) && (n.add(a), t.push({
			group: e,
			name: r,
			path: a
		}));
	};
	for (let t of e.imported) r("imported", t.name, t.path);
	let i = R(e.appDir.trim());
	if (L(i)) {
		let e = i.slice(0, i.lastIndexOf("/"));
		if (e) for (let t of ai) r("watched", t, `${e}/${t}`);
		for (let e of oi) r("watched", `${e} (fixture)`, `${i}/fixtures/${e}`);
	}
	for (let t of e.recent) r("recent", Ce(t), t);
	return t;
}
function li(e, t) {
	let n = R(t.trim());
	return e.some((e) => e.path === n) ? n : "";
}
var ui = "kiro-crew-aidlc-wall-doctor.recent-patients.v1";
function di(e) {
	if (typeof e != "string") return [];
	try {
		let t = JSON.parse(e);
		if (!Array.isArray(t)) return [];
		let n = [];
		for (let e of t) {
			if (typeof e != "string" || e.length > 4096) continue;
			let t = R(e);
			L(t) && !n.includes(t) && n.push(t);
		}
		return n.slice(0, 8);
	} catch {
		return [];
	}
}
function fi(e, t) {
	let n = R(t.trim());
	return L(n) ? [n, ...e.filter((e) => e !== n)].slice(0, 8) : e.slice(0, 8);
}
function pi(e, t = ui) {
	let n = () => {
		try {
			return e ? di(e.getItem(t)) : [];
		} catch {
			return [];
		}
	};
	return {
		load: n,
		add(r) {
			let i = fi(n(), r);
			try {
				e?.setItem(t, JSON.stringify(i));
			} catch {}
			return i;
		}
	};
}
var mi = "/api/apps/kiro-crew-aidlc-wall-doctor";
function hi(e) {
	if (!e || typeof e != "object" || Array.isArray(e)) return { reason: "the install record could not be read" };
	let t = e;
	if (t.name !== void 0 && t.name !== "kiro-crew-aidlc-wall-doctor") return { reason: "the install record names another app" };
	if (t.origin !== "local") return { reason: `the app was not installed from a local folder (origin: ${typeof t.origin == "string" && t.origin ? t.origin : "not given"})` };
	let n = typeof t.source == "string" ? R(t.source.trim()) : "";
	return L(n) ? { path: n } : { reason: "the install record names no usable folder as its source" };
}
async function gi(e) {
	if (!e) return {
		status: "unavailable",
		reason: "no Gateway client"
	};
	let t;
	try {
		t = await e(mi);
	} catch (e) {
		return {
			status: "unavailable",
			reason: `the install record could not be read (${e instanceof Error ? e.message : String(e)})`
		};
	}
	let n = hi(t);
	return "path" in n ? {
		status: "found",
		path: n.path
	} : {
		status: "unavailable",
		reason: n.reason
	};
}
// ui/src/recorded-results.ts
var _i = "import:", vi = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/;
function yi(e) {
	if (!e.startsWith("/") || e.split("/").includes("..")) return !1;
	let t = e.split("/").filter(Boolean);
	return t.length >= 2 && t.at(-2) === "wall-doctor-imports" && vi.test(t.at(-1));
}
var bi = (e) => /^\d{4}-\d{2}-\d{2}/.exec(e)?.[0];
function xi(e) {
	let t = e.config?.target, n = e.diagnosis?.fromTool ? e.diagnosis.diagnosis : void 0;
	if (!t || !n || !yi(t)) return [];
	let r = bi(n.generatedAt);
	return [{
		id: `${_i}${t}`,
		name: Ce(t),
		path: t,
		diagnosis: n,
		...r ? { date: r } : {}
	}];
}
var Si = (e, t) => e.diagnosis.generatedAt < t.diagnosis.generatedAt ? 1 : e.diagnosis.generatedAt > t.diagnosis.generatedAt ? -1 : 0;
function Ci(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		let e = t.get(n.projectKey) ?? [];
		e.some((e) => e.id === n.id) || e.push(n), t.set(n.projectKey, e);
	}
	return [...t.values()].map((e) => e.sort(Si)).sort((e, t) => Si(e[0], t[0]));
}
function wi(e) {
	let t = bi(e.diagnosis.generatedAt);
	return `${e.diagnosis.targetName} · Bot check-in${t ? ` · ${t}` : ""}`;
}
function Ti(e) {
	let t = (e) => e.slice(0, 10), n = /* @__PURE__ */ new Map();
	for (let t of e.events) n.set(t.path, t);
	let r = [...n.values()].sort((e, t) => e.seenAt < t.seenAt ? 1 : e.seenAt > t.seenAt || e.path < t.path ? -1 : +(e.path > t.path)), i = r.slice(0, 3).map((e) => `${e.path} ${e.change} (first seen in the ${t(e.seenAt)} check-in)`), a = r.length - i.length, o = i.length === 0 ? "no differences between check-ins" : [...i, ...a > 0 ? [`and ${a} more`] : []].join("; "), s = [`Rules since observation start (${t(e.observedSince)}): ${o}.`, `Rule files in the ${t(e.lastAt)} check-in: ${e.ruleFiles}.`];
	return e.eventsOmitted > 0 && s.push(`${e.eventsOmitted} older change(s) not listed.`), e.definitionChangedAt !== null && s.push(`The rule-file definition changed in the ${t(e.definitionChangedAt)} check-in; later check-ins are not compared.`), e.incomplete && s.push("Incomplete: some rule files could not be read, were over the cap, or older check-ins were not read, so not every change is shown."), s.join(" ");
}
function Ei(e, t, n = []) {
	return [
		...e.map((e) => ({
			value: e.id,
			label: e.tabLabel,
			group: "dataset"
		})),
		...xi(t).map((e) => ({
			value: e.id,
			label: e.date ? `${e.name} · diagnosed ${e.date}` : e.name,
			group: "import"
		})),
		...Ci(n).map((e) => ({
			value: e[0].id,
			label: wi(e[0]),
			group: "checkin"
		}))
	];
}
function Di(e, t, n, r = []) {
	if (e === "live-session") return { kind: "live" };
	let i = xi(n).find((t) => t.id === e);
	if (i) return {
		kind: "import",
		entry: i
	};
	for (let t of Ci(r)) {
		let n = t.find((t) => t.id === e);
		if (n) return {
			kind: "checkin",
			entry: n,
			history: t
		};
	}
	return {
		kind: "dataset",
		dataset: t.find((t) => t.id === e) ?? t[0]
	};
}
function Oi(e) {
	switch (e.kind) {
		case "live": return "";
		case "dataset": return e.dataset.id;
		case "import": return e.entry.id;
		case "checkin": return e.history[0].id;
	}
}
// ui/src/rules-manifest.ts
var ki = "wall-doctor/rules-manifest@1", Ai = "kiro-crew-aidlc-wall-doctor.rules.v1", ji = /* @__PURE__ */ new Set(["CLAUDE.md", "AGENTS.md"]), Mi = /* @__PURE__ */ new Set([
	"outside-root",
	"io-error",
	"not-regular"
]), Ni = /* @__PURE__ */ new Set([
	"added",
	"removed",
	"changed"
]), Pi = /^[0-9a-f]{64}$/, Fi = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, Ii = /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/, Li = (e) => {
	if (typeof e != "string" || !Fi.test(e)) return !1;
	let t = new Date(e);
	return !Number.isNaN(t.getTime()) && t.toISOString() === e;
}, Ri = (e) => typeof e == "object" && e && !Array.isArray(e) ? e : void 0, zi = (e) => typeof e == "number" && Number.isSafeInteger(e) && e >= 0, Bi = (e, t) => Object.keys(e).length === t.length && t.every((t) => Object.hasOwn(e, t));
function Vi(e) {
	return typeof e == "string" && e.length > 0 && e.length <= 512 && !e.startsWith("/") && !Ii.test(e) && e.split("/").every((e) => e !== "" && e !== "." && e !== "..");
}
var Hi = (e) => ji.has(e) || e.startsWith(".kiro/steering/") && e.endsWith(".md");
function Ui(e) {
	let t = Ri(e);
	if (!t || !Vi(t.path) || typeof t.origin != "string" || !(t.origin === "steering" ? t.path.startsWith(".kiro/steering/") && t.path.endsWith(".md") : ji.has(t.origin) && t.origin === t.path)) return !1;
	if (Object.hasOwn(t, "unreadable")) return Bi(t, [
		"path",
		"origin",
		"unreadable"
	]) && typeof t.unreadable == "string" && Mi.has(t.unreadable);
	let n = Object.hasOwn(t, "symlink");
	return Bi(t, n ? [
		"path",
		"origin",
		"bytes",
		"sha256",
		"symlink"
	] : [
		"path",
		"origin",
		"bytes",
		"sha256"
	]) && zi(t.bytes) && typeof t.sha256 == "string" && Pi.test(t.sha256) && (!n || t.symlink === !0);
}
function Wi(e) {
	let t = Ri(e);
	if (!t || !Bi(t, [
		"schema",
		"algorithm",
		"complete",
		"omitted",
		"files"
	]) || t.schema !== "wall-doctor/rules-manifest@1" || t.algorithm !== "sha256" || typeof t.complete != "boolean" || !zi(t.omitted) || t.complete !== (t.omitted === 0) || !Array.isArray(t.files) || t.files.length > 500) return !1;
	let n;
	for (let e of t.files) {
		if (!Ui(e)) return !1;
		let t = e.path;
		if (n !== void 0 && !(n < t)) return !1;
		n = t;
	}
	return !0;
}
var Gi = [
	"projectKey",
	"manifestSchema",
	"observedSince",
	"lastAt",
	"observations",
	"ruleFiles",
	"events",
	"eventsOmitted",
	"incomplete",
	"definitionChangedAt"
];
function Ki(e) {
	let t = Ri(e);
	if (!t || !Bi(t, Gi) || typeof t.projectKey != "string" || !Tn.test(t.projectKey) || t.manifestSchema !== "wall-doctor/rules-manifest@1" || !Li(t.observedSince) || !Li(t.lastAt) || t.lastAt < t.observedSince || !zi(t.observations) || t.observations < 1 || !zi(t.ruleFiles) || !Array.isArray(t.events) || t.events.length > 20 || !zi(t.eventsOmitted) || typeof t.incomplete != "boolean" || !(t.definitionChangedAt === null || Li(t.definitionChangedAt)) || t.definitionChangedAt !== null && !t.incomplete) return null;
	let n = t.observedSince, r = t.lastAt, i = [];
	for (let e of t.events) {
		let t = Ri(e);
		if (!t || !Bi(t, [
			"path",
			"change",
			"seenAt"
		]) || !Vi(t.path) || !Hi(t.path) || typeof t.change != "string" || !Ni.has(t.change) || !Li(t.seenAt) || !(t.seenAt > n && t.seenAt <= r) || i.length > 0 && t.seenAt < i.at(-1).seenAt) return null;
		i.push({
			path: t.path,
			change: t.change,
			seenAt: t.seenAt
		});
	}
	return {
		projectKey: t.projectKey,
		manifestSchema: ki,
		observedSince: n,
		lastAt: r,
		observations: t.observations,
		ruleFiles: t.ruleFiles,
		events: i,
		eventsOmitted: t.eventsOmitted,
		incomplete: t.incomplete,
		definitionChangedAt: t.definitionChangedAt
	};
}
function qi(e) {
	if (!Array.isArray(e) || e.length > 200) return null;
	let t = [];
	for (let n of e) {
		let e = Ki(n);
		if (!e || t.some((t) => t.projectKey === e.projectKey)) return null;
		t.push(e);
	}
	return t;
}
function Ji(e, t) {
	return t === void 0 ? void 0 : e.find((e) => e.projectKey === t);
}
function Yi(e) {
	if (typeof e != "string") return [];
	try {
		let t = Ri(JSON.parse(e));
		return !t || t.v !== 1 ? [] : qi(t.observations) ?? [];
	} catch {
		return [];
	}
}
var Xi = (e) => JSON.stringify({
	v: 1,
	observations: e
});
function Zi(e) {
	let t = (t, n) => {
		try {
			return e ? t(e) : n;
		} catch {
			return n;
		}
	};
	return {
		load: () => t((e) => Yi(e.getItem(Ai)), []),
		save: (e) => t((t) => t.setItem(Ai, Xi(e)), void 0),
		clear: () => t((e) => e.removeItem(Ai), void 0)
	};
}
var Qi = () => {
	let e = null;
	return {
		load: () => Yi(e),
		save: (t) => {
			e = Xi(t);
		},
		clear: () => {
			e = null;
		}
	};
}, $i = "pattern-count", ea = /^[a-z0-9][a-z0-9._-]{0,63}$/, ta = "kiro-crew-aidlc-wall-doctor.experiments.v1", na = [
	"insufficient-opportunities",
	"harness-changed",
	"checker-changed",
	"ceiling",
	"incomplete-observation",
	"small-effect"
], ra = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, ia = /^[0-9a-f]{64}$/, aa = /^[A-Za-z0-9][A-Za-z0-9._:@+/-]{0,99}$/, oa = /^[a-z0-9][a-z0-9-]{0,63}$/, sa = /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/, ca = (e) => {
	if (typeof e != "string" || !ra.test(e)) return !1;
	let t = new Date(e);
	return !Number.isNaN(t.getTime()) && t.toISOString() === e;
}, z = (e) => typeof e == "object" && e && !Array.isArray(e) ? e : void 0, la = (e) => typeof e == "number" && Number.isSafeInteger(e) && e >= 0, ua = (e, t) => Object.keys(e).length === t.length && t.every((t) => Object.hasOwn(e, t)), da = (e, t) => e === null || typeof e == "number" && Number.isFinite(e) && e >= t && e <= 1, fa = (e) => typeof e == "string" && aa.test(e);
function pa(e) {
	let t = z(e);
	return !t || !ua(t, ["opportunities", "violations"]) || !la(t.opportunities) || !la(t.violations) || t.violations > t.opportunities ? null : {
		opportunities: t.opportunities,
		violations: t.violations
	};
}
var ma = [
	"projectKey",
	"experimentId",
	"frozenAt",
	"rule",
	"checker",
	"harnessHash",
	"model",
	"kiroVersion",
	"thresholds",
	"baseline",
	"post",
	"checkins",
	"lastAt",
	"harnessChangedAt",
	"checkerChangedAt",
	"verdict"
];
function ha(e) {
	let t = z(e);
	if (!t || !ua(t, ma) || typeof t.projectKey != "string" || !Tn.test(t.projectKey) || typeof t.experimentId != "string" || !ea.test(t.experimentId) || !ca(t.frozenAt) || typeof t.harnessHash != "string" || !ia.test(t.harnessHash) || !(t.kiroVersion === null || fa(t.kiroVersion)) || !la(t.checkins) || !(t.lastAt === null || ca(t.lastAt)) || t.checkins === 0 != (t.lastAt === null) || t.lastAt !== null && t.lastAt < t.frozenAt) return null;
	let n = t.frozenAt, r = t.lastAt, i = (e) => e === null || ca(e) && r !== null && e >= n && e <= r;
	if (!i(t.harnessChangedAt) || !i(t.checkerChangedAt)) return null;
	let a = z(t.rule);
	if (!a || !ua(a, ["file", "text"]) || !Vi(a.file) || typeof a.text != "string" || a.text.trim() === "" || a.text.length > 500 || sa.test(a.text)) return null;
	let o = z(t.checker);
	if (!o || !ua(o, [
		"id",
		"version",
		"preset"
	]) || o.id !== "pattern-count" || !la(o.version) || o.version < 1 || !(o.preset === null || typeof o.preset == "string" && oa.test(o.preset))) return null;
	let s = z(t.model);
	if (!s || !ua(s, [
		"id",
		"version",
		"source"
	]) || !(s.source === "unknown" ? s.id === "auto" && s.version === null : s.source === "declared" && fa(s.id) && s.id !== "auto" && (s.version === null || fa(s.version)))) return null;
	let c = z(t.thresholds);
	if (!c || !ua(c, ["minOpportunities", "minDrop"]) || !la(c.minOpportunities) || c.minOpportunities < 1 || typeof c.minDrop != "number" || !Number.isFinite(c.minDrop) || c.minDrop <= 0 || c.minDrop > 1) return null;
	let l = pa(t.baseline), u = pa(t.post);
	if (!l || !u) return null;
	let d = z(t.verdict);
	if (!d || !ua(d, [
		"value",
		"reasons",
		"baselineRate",
		"postRate",
		"drop"
	]) || d.value !== "working" && d.value !== "not-working" && d.value !== "undetermined" || !Array.isArray(d.reasons) || !da(d.baselineRate, 0) || !da(d.postRate, 0) || !da(d.drop, -1)) return null;
	let f = [], p = -1;
	for (let e of d.reasons) {
		let t = na.indexOf(e);
		if (t <= p) return null;
		p = t, f.push(e);
	}
	let m = d.value;
	return m === "undetermined" != f.length > 0 || f.includes("small-effect") && f.length !== 1 || f.includes("harness-changed") !== (t.harnessChangedAt !== null) || f.includes("checker-changed") !== (t.checkerChangedAt !== null) ? null : {
		projectKey: t.projectKey,
		experimentId: t.experimentId,
		frozenAt: n,
		rule: {
			file: a.file,
			text: a.text
		},
		checker: {
			id: $i,
			version: o.version,
			preset: o.preset
		},
		harnessHash: t.harnessHash,
		model: {
			id: s.id,
			version: s.version,
			source: s.source
		},
		kiroVersion: t.kiroVersion,
		thresholds: {
			minOpportunities: c.minOpportunities,
			minDrop: c.minDrop
		},
		baseline: l,
		post: u,
		checkins: t.checkins,
		lastAt: r,
		harnessChangedAt: t.harnessChangedAt,
		checkerChangedAt: t.checkerChangedAt,
		verdict: {
			value: m,
			reasons: f,
			baselineRate: d.baselineRate,
			postRate: d.postRate,
			drop: d.drop
		}
	};
}
function ga(e) {
	if (!Array.isArray(e) || e.length > 4e3) return null;
	let t = [], n = /* @__PURE__ */ new Set();
	for (let r of e) {
		let e = ha(r);
		if (!e) return null;
		let i = `${e.projectKey}/${e.experimentId}`;
		if (n.has(i)) return null;
		n.add(i), t.push(e);
	}
	return t;
}
function _a(e, t) {
	return t === void 0 ? [] : e.filter((e) => e.projectKey === t);
}
var va = (e) => e.slice(0, 10), ya = (e) => e.toFixed(2), ba = (e, t, n) => `${e} ${e === 1 ? t : n}`, xa = (e, t) => `${ba(e.violations, "violation", "violations")} of ${ba(e.opportunities, "opportunity", "opportunities")}${t === null ? "" : ` (violation rate ${ya(t)})`}`;
function Sa(e, t) {
	let n = e.thresholds;
	switch (t) {
		case "insufficient-opportunities": return `${e.post.opportunities} of ${n.minOpportunities} opportunities needed`;
		case "harness-changed": return `the harness changed (first seen in the ${va(e.harnessChangedAt ?? "")} check-in)`;
		case "checker-changed": return `the checker changed (first seen in the ${va(e.checkerChangedAt ?? "")} check-in)`;
		case "ceiling": return e.baseline.opportunities === 0 ? "the baseline had no opportunities, so no drop can be measured (ceiling)" : `the baseline had ${xa(e.baseline, e.verdict.baselineRate)}, below the ${n.minDrop} drop the threshold asks for, so no drop that large is possible (ceiling)`;
		case "incomplete-observation": return "the latest check-in could not measure every scope file";
		case "small-effect": return `the violation rate dropped by ${ya(e.verdict.drop ?? 0)}, less than the ${n.minDrop} threshold (small effect)`;
	}
}
function Ca(e) {
	let t = ba(e.post.opportunities, "opportunity", "opportunities");
	switch (e.verdict.value) {
		case "working": return `Working on this evidence: ${t}, 1 project.`;
		case "not-working": return `Not working on this evidence: ${t}, 1 project. Review the rule; this alone is not a reason to delete it.`;
		case "undetermined": return `Undetermined: ${e.verdict.reasons.map((t) => Sa(e, t)).join("; ")}.`;
	}
}
function wa(e) {
	return `${e.model.source === "unknown" ? "Model: auto (concrete model not recorded)" : `Model: ${e.model.id}${e.model.version ? ` ${e.model.version}` : ""} (declared at freeze, not verified)`}. ${e.kiroVersion === null ? "Kiro version not recorded" : `Kiro ${e.kiroVersion} (declared)`}.`;
}
function Ta(e) {
	return {
		key: `${e.projectKey}/${e.experimentId}`,
		rule: `Rule (${e.rule.file}): "${e.rule.text}"`,
		frozen: `Frozen ${va(e.frozenAt)} · harness ${e.harnessHash.slice(0, 12)} · ${ba(e.checkins, "check-in", "check-ins")} since freeze${e.lastAt ? ` (latest ${va(e.lastAt)})` : ""}`,
		evidence: `Measured (pattern count, checker ${e.checker.preset ?? e.checker.id} v${e.checker.version}).`,
		baseline: `Baseline at freeze: ${xa(e.baseline, e.verdict.baselineRate)}.`,
		post: `Since freeze, in the scope files changed or added: ${xa(e.post, e.verdict.postRate)}.`,
		verdict: Ca(e),
		model: wa(e)
	};
}
function Ea(e, t) {
	let n = _a(e, t);
	return n.length === 0 ? null : n.map(Ta);
}
function Da(e) {
	if (typeof e != "string") return [];
	try {
		let t = z(JSON.parse(e));
		return !t || t.v !== 1 ? [] : ga(t.experiments) ?? [];
	} catch {
		return [];
	}
}
var Oa = (e) => JSON.stringify({
	v: 1,
	experiments: e
});
function ka(e) {
	let t = (t, n) => {
		try {
			return e ? t(e) : n;
		} catch {
			return n;
		}
	};
	return {
		load: () => t((e) => Da(e.getItem(ta)), []),
		save: (e) => t((t) => t.setItem(ta, Oa(e)), void 0),
		clear: () => t((e) => e.removeItem(ta), void 0)
	};
}
var Aa = () => {
	let e = null;
	return {
		load: () => Da(e),
		save: (t) => {
			e = Oa(t);
		},
		clear: () => {
			e = null;
		}
	};
}, ja = "wall-doctor/checkin@1", Ma = "bot-checkin", Na = "WALL_DOCTOR_CHECKIN_LIST", Pa = "WALL_DOCTOR_CHECKIN_LIST_FAILED", Fa = "wall-doctor-checkins-list-", Ia = "kiro-crew-aidlc-wall-doctor.ledger.v1", La = /^\/[A-Za-z0-9._/-]+$/, Ra = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, za = (e) => {
	if (typeof e != "string" || !Ra.test(e)) return !1;
	let t = new Date(e);
	return !Number.isNaN(t.getTime()) && t.toISOString() === e;
}, Ba = (e) => typeof e == "object" && e && !Array.isArray(e) ? e : void 0, Va = (e) => typeof e == "number" && Number.isInteger(e) && e >= 0;
function Ha(e, t) {
	return `checkin:${e}:${t}`;
}
function Ua(e) {
	let t = Ba(e);
	if (!t) return null;
	let n = Object.hasOwn(t, "rules");
	if (Object.keys(t).length !== (n ? 6 : 5) || n && !Wi(t.rules) || t.schema !== "wall-doctor/checkin@1" || t.source !== "bot-checkin" || typeof t.projectKey != "string" || !Tn.test(t.projectKey) || !za(t.recordedAt) || !Ba(t.diagnosis)) return null;
	let r = Ke(`${ge} ${JSON.stringify(t.diagnosis)}`);
	return !r || !za(r.generatedAt) ? null : {
		id: Ha(t.projectKey, r.generatedAt),
		source: Ma,
		projectKey: t.projectKey,
		recordedAt: t.recordedAt,
		diagnosis: r
	};
}
function Wa(e) {
	return {
		schema: ja,
		source: e.source,
		projectKey: e.projectKey,
		recordedAt: e.recordedAt,
		diagnosis: {
			schema: _e,
			...e.diagnosis
		}
	};
}
var Ga = (e, t) => e.diagnosis.generatedAt < t.diagnosis.generatedAt ? 1 : e.diagnosis.generatedAt > t.diagnosis.generatedAt || e.projectKey < t.projectKey ? -1 : +(e.projectKey > t.projectKey);
function Ka(e) {
	let t = e.trim();
	for (let [e, n] of [[Pa, !0], [Na, !1]]) {
		if (!t.startsWith(`${e} {`)) continue;
		let r;
		try {
			r = Ba(JSON.parse(t.slice(e.length + 1)));
		} catch {
			return null;
		}
		if (!r || r.schema !== "wall-doctor/checkin-list@1" || typeof r.nonce != "string") return null;
		if (n) return typeof r.error == "string" ? {
			ok: !1,
			nonce: r.nonce,
			error: r.error
		} : null;
		let i = Ba(r.skipped);
		if (typeof r.area != "string" || !La.test(r.area) || r.area.split("/").includes("..") || r.area.split("/").pop() !== "checkins" || typeof r.exists != "boolean" || !Array.isArray(r.entries) || !i || !Va(i.invalid) || !Va(i.symlink) || !Va(i.oversized) || !Va(r.omitted) || !r.exists && r.entries.length > 0) return null;
		let a = Object.hasOwn(r, "rules") ? qi(r.rules) : [];
		if (!a || !r.exists && a.length > 0) return null;
		let o = Object.hasOwn(r, "experiments") ? ga(r.experiments) : [];
		if (!o) return null;
		let s = /* @__PURE__ */ new Map(), c = 0;
		for (let e of r.entries) {
			let t = Ua(e);
			t ? s.has(t.id) || s.set(t.id, t) : c++;
		}
		return {
			ok: !0,
			nonce: r.nonce,
			list: {
				area: r.area,
				exists: r.exists,
				entries: [...s.values()].sort(Ga),
				skipped: {
					invalid: i.invalid,
					symlink: i.symlink,
					oversized: i.oversized
				},
				omitted: r.omitted,
				dropped: c,
				rules: a,
				experiments: o
			}
		};
	}
	return null;
}
function qa(e, t) {
	let n = new Map(e.map((e) => [e.id, e])), r = /* @__PURE__ */ new Set();
	for (let e of t) n.has(e.id) || (n.set(e.id, e), r.add(e.id));
	let i = /* @__PURE__ */ new Map(), a = [];
	for (let e of [...n.values()].sort(Ga)) {
		let t = i.get(e.projectKey) ?? 0;
		t >= 20 || a.length >= 200 || (i.set(e.projectKey, t + 1), a.push(e));
	}
	return {
		entries: a,
		added: a.filter((e) => r.has(e.id)).length
	};
}
function Ja(e, t) {
	return e.filter((e) => e.projectKey !== t);
}
function Ya(e) {
	if (typeof e != "string") return [];
	try {
		let t = Ba(JSON.parse(e));
		if (!t || t.v !== 1 || !Array.isArray(t.entries)) return [];
		let n = [];
		for (let e of t.entries) {
			let t = Ua(e);
			t && !n.some((e) => e.id === t.id) && n.push(t);
		}
		return qa([], n).entries;
	} catch {
		return [];
	}
}
var Xa = (e) => JSON.stringify({
	v: 1,
	entries: e.map(Wa)
});
function Za(e) {
	let t = (t, n) => {
		try {
			return e ? t(e) : n;
		} catch {
			return n;
		}
	};
	return {
		load: () => t((e) => Ya(e.getItem(Ia)), []),
		save: (e) => t((t) => t.setItem(Ia, Xa(e)), void 0),
		clear: () => t((e) => e.removeItem(Ia), void 0)
	};
}
var Qa = () => {
	let e = null;
	return {
		load: () => Ya(e),
		save: (t) => {
			e = Xa(t);
		},
		clear: () => {
			e = null;
		}
	};
}, $a = "WALL_DOCTOR_WATCH", eo = "WALL_DOCTOR_WATCH_FAILED", to = "WALL_DOCTOR_REMOVE_IMPORT", no = "WALL_DOCTOR_REMOVE_IMPORT_FAILED", ro = /^\/[A-Za-z0-9._/-]+$/, io = /^[A-Za-z0-9_][A-Za-z0-9._-]*-[0-9a-f]{8}$/, ao = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, oo = (e) => e.length > 1 ? e.replace(/\/+$/, "") : e, so = (e) => typeof e == "string" && ro.test(e) && !e.split("/").includes("..") && !e.split("/").includes("."), co = (e) => {
	if (typeof e != "string" || !ao.test(e)) return !1;
	let t = new Date(e);
	return !Number.isNaN(t.getTime()) && t.toISOString() === e;
}, lo = (e) => typeof e == "object" && e && !Array.isArray(e) ? e : void 0, uo = (e, t) => Object.keys(e).length === t.length && t.every((t) => t in e);
function fo(e, t) {
	if (!wn.test(t)) return null;
	let n = ["--nonce", t];
	switch (e.kind) {
		case "watch-add": return so(e.path) && e.path !== "/" && co(e.diagnosedAt) ? {
			script: "watch",
			args: [
				"add",
				oo(e.path),
				"--diagnosed-at",
				e.diagnosedAt,
				...n
			]
		} : null;
		case "watch-set": return Tn.test(e.projectKey) ? {
			script: "watch",
			args: [
				"set",
				e.projectKey,
				"--watched",
				String(e.watched),
				...n
			]
		} : null;
		case "watch-list": return {
			script: "watch",
			args: ["list", ...n]
		};
		case "list-checkins": return {
			script: "list-checkins",
			args: n
		};
		case "remove-import": {
			let t = so(e.path) ? oo(e.path) : "", r = t.split("/");
			return t && r.length >= 3 && r[r.length - 2] === "wall-doctor-imports" && io.test(r[r.length - 1]) ? {
				script: "remove-import",
				args: [t, ...n]
			} : null;
		}
	}
}
function po(e, t, n) {
	let r = fo(t, n);
	return r && so(e) ? `npm --prefix ${oo(e)} run ${r.script} -- ${r.args.join(" ")}` : "";
}
var mo = /* @__PURE__ */ new Set([
	"shell",
	"execute_bash",
	"bash",
	"run_shell",
	"run_command"
]), ho = /[;|&$`<>(){}*?!~'"\\\n\r]/;
function go(e, t, n, r, i) {
	let a = (e) => ({
		approvable: !1,
		reason: e
	}), o = fo(r, i);
	if (!o) return a("The requested command is not valid");
	if (!mo.has(e.trim().toLowerCase())) return a(`Tool "${e}" is not the ${o.script} command`);
	let s = t.trim(), c, l = /^cd\s+(\S+)\s+&&\s+(.*)$/s.exec(s);
	if (l && (c = l[1], s = l[2]), ho.test(s) || c && ho.test(c)) return a("Command contains shell metacharacters");
	let u = s.split(/\s+/), d = 0;
	if (u[d++] !== "npm") return a(`Not the ${o.script} command`);
	let f;
	if (u[d] === "--prefix" && (f = u[d + 1], d += 2), u[d] !== "run" || u[d + 1] !== o.script || u[d + 2] !== "--") return a(`Not the ${o.script} command`);
	d += 3;
	let p = u.slice(d);
	return p.length !== o.args.length || p.some((e, t) => e !== o.args[t]) ? a(`Arguments are not exactly: ${o.script} -- ${o.args.join(" ")}`) : (f !== void 0 || c !== void 0) && (f === void 0 || oo(f) === oo(n)) && (c === void 0 || oo(c) === oo(n)) ? {
		approvable: !0,
		reason: ""
	} : a("Working directory not pinned to the Wall Doctor checkout");
}
var _o = /reject|deny|denied|cancel/i;
function vo(e, t, n, r) {
	let i = !1, a = !1;
	for (let o of e) {
		if (o.role !== "permission") continue;
		let { tool: e, input: s } = T(o);
		if (!go(e, s, t, n, r).approvable) {
			a = !0;
			continue;
		}
		let c = o.meta.resolved;
		c && !(typeof c == "string" && _o.test(c)) && (i = !0);
	}
	return {
		approved: i,
		foreign: a
	};
}
var yo = [
	"projectKey",
	"path",
	"name",
	"source",
	"repoUrl",
	"addedAt",
	"firstDiagnosisAt",
	"watched",
	"optedOutAt"
], bo = /^https:\/\/[A-Za-z0-9.:/_-]+$/;
function xo(e) {
	let t = lo(e);
	return !t || !uo(t, yo) || typeof t.projectKey != "string" || !Tn.test(t.projectKey) || !so(t.path) || typeof t.name != "string" || t.name === "" || t.source !== "import" && t.source !== "manual" || t.repoUrl !== null && (typeof t.repoUrl != "string" || t.source !== "import" || !bo.test(t.repoUrl)) || !co(t.addedAt) || t.firstDiagnosisAt !== null && !co(t.firstDiagnosisAt) || typeof t.watched != "boolean" || (t.watched ? t.optedOutAt !== null : !co(t.optedOutAt)) ? null : {
		projectKey: t.projectKey,
		path: t.path,
		name: t.name,
		source: t.source,
		repoUrl: t.repoUrl,
		addedAt: t.addedAt,
		firstDiagnosisAt: t.firstDiagnosisAt,
		watched: t.watched,
		optedOutAt: t.optedOutAt
	};
}
function So(e) {
	let t = lo(e);
	if (!t || !uo(t, [
		"schema",
		"updatedAt",
		"projects"
	]) || t.schema !== "wall-doctor/watch@1" || !co(t.updatedAt) || !Array.isArray(t.projects)) return null;
	let n = [];
	for (let e of t.projects) {
		let t = xo(e);
		if (!t || n.some((e) => e.projectKey === t.projectKey)) return null;
		n.push(t);
	}
	return {
		updatedAt: t.updatedAt,
		projects: n
	};
}
function Co(e, t, n) {
	let r = e.trim();
	for (let [e, i] of [[n, !0], [t, !1]]) if (r.startsWith(`${e} {`)) try {
		let t = lo(JSON.parse(r.slice(e.length + 1)));
		return t ? {
			failed: i,
			j: t
		} : null;
	} catch {
		return null;
	}
	return null;
}
var wo = /* @__PURE__ */ new Set([
	"add",
	"set",
	"remove",
	"list"
]);
function To(e) {
	let t = Co(e, $a, eo);
	if (!t) return null;
	let { j: n } = t;
	if (n.schema !== "wall-doctor/watch-result@1" || typeof n.nonce != "string") return null;
	if (t.failed) return typeof n.error == "string" ? {
		ok: !1,
		nonce: n.nonce,
		error: n.error
	} : null;
	if (typeof n.action != "string" || !wo.has(n.action) || !so(n.file) || n.file.split("/").pop() !== "watch.json" || typeof n.exists != "boolean" || typeof n.changed != "boolean" || typeof n.projectKey != "string" || (n.action === "list" ? n.projectKey !== "" || n.changed : !Tn.test(n.projectKey))) return null;
	let r = null;
	return n.registry !== null && (r = So(n.registry), !r) || n.exists !== (r !== null) || n.changed && !n.exists ? null : {
		ok: !0,
		nonce: n.nonce,
		result: {
			action: n.action,
			file: n.file,
			exists: n.exists,
			changed: n.changed,
			projectKey: n.projectKey,
			registry: r
		}
	};
}
var Eo = (e) => typeof e == "number" && Number.isInteger(e) && e >= 0;
function Do(e) {
	let t = Co(e, to, no);
	if (!t) return null;
	let { j: n } = t;
	if (n.schema !== "wall-doctor/remove-import@1" || typeof n.nonce != "string") return null;
	if (t.failed) return typeof n.error == "string" ? {
		ok: !1,
		nonce: n.nonce,
		error: n.error
	} : null;
	let r = lo(n.removed);
	return !so(n.area) || n.area.split("/").pop() !== "wall-doctor-imports" || typeof n.projectKey != "string" || !io.test(n.projectKey) || !Tn.test(n.projectKey) || n.path !== `${n.area}/${n.projectKey}` || !r || !uo(r, [
		"importDir",
		"watchEntry",
		"checkins"
	]) || typeof r.importDir != "boolean" || typeof r.watchEntry != "boolean" || !Eo(r.checkins) || n.watchError !== null && (typeof n.watchError != "string" || n.watchError === "" || r.watchEntry) ? null : {
		ok: !0,
		nonce: n.nonce,
		result: {
			area: n.area,
			path: n.path,
			projectKey: n.projectKey,
			removed: {
				importDir: r.importDir,
				watchEntry: r.watchEntry,
				checkins: r.checkins
			},
			watchError: n.watchError
		}
	};
}
function Oo(e) {
	let t = vo(e.rows, e.appDir, e.request, e.nonce);
	if (t.foreign) return { status: "foreign" };
	let n = /* @__PURE__ */ new Map(), r;
	for (let t of e.rows) if (D(t)) for (let i of fe(t)) for (let t of i.split(/\r?\n/)) {
		let i = e.parse(t);
		i && i.nonce === e.nonce && (i.ok ? n.set(JSON.stringify(i.result), i.result) : r ??= i.error);
	}
	if (n.size === 0 && r === void 0) return { status: "none" };
	if (!e.approvedHere && !t.approved) return { status: "not-approved" };
	if (n.size > 1) return { status: "conflict" };
	let i = [...n.values()][0];
	return i === void 0 ? {
		status: "failed",
		error: r
	} : e.matches && !e.matches(i) ? { status: "mismatch" } : {
		status: "adopted",
		result: i
	};
}
// ui/src/bot-watch.ts
var ko = "wall-doctor-watch-", Ao = "wall-doctor-remove-import-", jo = 18e4, Mo = "Command done.", No = "Command rejected.", Po = (e) => e.length > 1 ? e.replace(/\/+$/, "") : e, Fo = (e) => e instanceof Error ? e.message : String(e), Io = (e) => `${e.id}#${e.mid}`, Lo = {
	"watch-add": "It registers the imported project for the wall-doctor Bot's weekly read-only check-in in Wall Doctor's watch registry (~/.wall-doctor/watch.json). It changes nothing in the project and grants no treatment rights.",
	"watch-set": "It sets the project's opt-out flag in Wall Doctor's watch registry (~/.wall-doctor/watch.json). The project and its recorded results stay.",
	"watch-list": "It only prints Wall Doctor's watch registry; it creates, changes and deletes nothing.",
	"list-checkins": "It only lists the Bot's check-in records in Wall Doctor's check-in inbox (~/.wall-doctor/checkins); it creates, changes and deletes nothing.",
	"remove-import": "It deletes the imported project's clone from Wall Doctor's imports area, its check-in records and its watch registry entry. Nothing outside Wall Doctor's area is touched."
}, Ro = {
	"watch-add": "Bot watch registration",
	"watch-set": "Bot watch change",
	"watch-list": "Bot watch state",
	"list-checkins": "Bot check-in listing",
	"remove-import": "Delete"
};
function zo(e, t, n) {
	let r = po(e, t, n);
	return r ? [
		`Wall Doctor ${Ro[t.kind].toLowerCase()}, started from the dashboard. Follow these steps exactly.`,
		"",
		`1. Run exactly this command. ${Lo[t.kind]} It waits for the human's approval in the dashboard.`,
		`   ${r}`,
		`   If it is rejected, do not retry and do not run any other command. Reply "${No}" and stop.`,
		`2. When it has run, reply "${Mo}" and stop. Do not copy or summarize its output.`,
		"",
		"Rules: run no shell command other than this one, and no other tool either: do not read, grep or list anything yourself. Never push, open pull requests or issues, or send anything to any external service."
	].join("\n") : "";
}
var Bo = (e, t) => (n) => {
	let r = t(n);
	return r ? r.ok ? {
		ok: !0,
		nonce: r.nonce,
		result: {
			kind: e,
			result: r.result
		}
	} : r : null;
}, Vo = (e) => {
	let t = Ka(e);
	return t ? t.ok ? {
		ok: !0,
		nonce: t.nonce,
		result: t.list
	} : {
		ok: !1,
		nonce: t.nonce,
		error: t.error
	} : null;
};
function Ho(e) {
	switch (e.kind) {
		case "list-checkins": return Bo("list-checkins", Vo);
		case "remove-import": return Bo("remove-import", Do);
		default: return Bo("watch", To);
	}
}
var Uo = (e) => Po(e).split("/").pop() ?? "";
function Wo(e, t) {
	switch (e.kind) {
		case "list-checkins": return t.kind === "list-checkins";
		case "remove-import": return t.kind === "remove-import" && t.result.path === Po(e.path) && t.result.projectKey === Uo(e.path);
		case "watch-list": return t.kind === "watch" && t.result.action === "list";
		case "watch-set": return t.kind === "watch" && t.result.action === "set" && t.result.projectKey === e.projectKey;
		case "watch-add": return t.kind === "watch" && t.result.action === "add" && t.result.projectKey === Uo(e.path) && (t.result.registry?.projects.some((n) => n.projectKey === t.result.projectKey && n.path === Po(e.path)) ?? !1);
	}
}
function Go(e) {
	let t;
	for (let n of e) {
		if (n.role === "user" || n.role === "permission" || D(n)) continue;
		let e = n.content.trim();
		e === "Command rejected." ? t = "rejected" : e === "Command done." && (t = "done");
	}
	return t;
}
var Ko = (e) => e.phase === "starting" || e.phase === "waiting";
function qo(e) {
	let { gateway: t, slotPrefix: n } = e, r = e.now ?? (() => /* @__PURE__ */ new Date()), i = e.makeNonce ?? En, a = {
		phase: "idle",
		pending: []
	}, o = "", s = !1, c = 0, l = 0, u = !1, d = 0, f = /* @__PURE__ */ new Set(), p = /* @__PURE__ */ new Set(), m = (e) => {
		a = {
			...a,
			...e
		};
		for (let e of p) e();
	}, h = () => a.request ? Ro[a.request.kind] : "Run", g = () => r().getTime() - c >= jo, _ = (e, t) => {
		let n = a.appDir, i = a.request, d = a.slot;
		if (vo(e, n, i, o).foreign && (u = !0), u) return {
			phase: "failed",
			error: `${h()} not used: the session ${d} holds a permission request (pending or decided) for a command other than the pinned one. Reject it in the Crew chat if it is still open.`
		};
		let f = Oo({
			rows: e,
			appDir: n,
			request: i,
			nonce: o,
			approvedHere: s,
			parse: Ho(i),
			matches: (e) => Wo(i, e)
		});
		switch (f.status) {
			case "adopted": return {
				phase: "done",
				output: f.result,
				error: void 0
			};
			case "failed": return {
				phase: "failed",
				error: `${h()} failed: ${f.error}`
			};
			case "conflict": return {
				phase: "failed",
				error: `${h()}: conflicting results in the session; none was used.`
			};
			case "mismatch": return {
				phase: "failed",
				error: `${h()}: the result names another action, project or path than the one requested; it was not used.`
			};
			case "foreign": return {
				phase: "failed",
				error: `${h()} not used.`
			};
		}
		if (t > 0) return c = r().getTime(), l = 0, null;
		let p = Go(e);
		return p === "rejected" ? {
			phase: "failed",
			error: `${h()} rejected.`
		} : p === "done" ? ++l >= 2 ? {
			phase: "failed",
			error: f.status === "not-approved" ? `${h()}: the result in session ${d} was not approved from this page, so it was not used.` : `${h()}: session ${d} finished, but no result from the command was found in its history.`
		} : null : (l = 0, g() ? {
			phase: "failed",
			error: `${h()}: no result appeared in session ${d} within ${jo / 6e4} minutes.`
		} : null);
	}, v = async () => {
		if (!t || a.phase !== "waiting" || !a.slot) return;
		let n = a.slot, r = d, i = () => d === r && a.phase === "waiting" && a.slot === n, s;
		try {
			s = await t.readHistory(n);
		} catch (e) {
			if (!i()) return;
			g() ? m({
				phase: "failed",
				pending: [],
				error: `${h()}: could not read session ${n}: ${Fo(e)}`
			}) : m({ error: `Could not read the session: ${Fo(e)}` });
			return;
		}
		if (!i()) return;
		let c = a.appDir, l = a.request, u = oe(s, n).filter((e) => !f.has(Io(e))).map((e) => ({
			key: Io(e),
			approval: e,
			...go(e.tool, e.input, c, l, o)
		})), p = de(s), v = _(s, u.length);
		v ? (v.phase === "done" && v.output && e.onOutput?.(v.output, l), m({
			stats: p,
			...v,
			pending: v.phase === "failed" ? u.filter((e) => !e.approvable) : []
		})) : m({
			pending: u,
			stats: p
		});
	}, y = async (e, n) => {
		let i = a.pending.find((t) => t.key === e);
		if (!t || !i) m({ error: "That approval is no longer pending." });
		else if (n === "approved" && (!i.approvable || a.phase !== "waiting")) m({ error: `Not approvable from the dashboard: ${i.reason || "the run is over"}` });
		else {
			m({
				deciding: e,
				error: a.phase === "failed" ? a.error : void 0
			});
			try {
				n === "approved" ? await t.approveAction(i.approval) : await t.rejectAction(i.approval);
			} catch (e) {
				m({
					deciding: void 0,
					error: `Decision not sent: ${Fo(e)}`
				});
				return;
			}
			f.add(e), m({
				deciding: void 0,
				pending: a.pending.filter((t) => t.key !== e)
			}), a.phase === "waiting" && (n === "rejected" ? m({
				phase: "failed",
				pending: [],
				error: `${h()} rejected.`
			}) : (s = !0, c = r().getTime(), l = 0, await v()));
		}
	};
	return {
		getState: () => a,
		subscribe(e) {
			return p.add(e), () => p.delete(e);
		},
		async start(e, p) {
			if (!t || Ko(a)) return;
			let h = i(), g = wn.test(h) ? zo(e, p, h) : "", _ = ++d;
			if (o = h, s = !1, u = !1, l = 0, f.clear(), !g) m({
				phase: "failed",
				request: p,
				appDir: void 0,
				slot: void 0,
				pending: [],
				output: void 0,
				stats: void 0,
				error: `${Ro[p.kind]}: the Wall Doctor checkout or the project path is not usable (absolute path of letters, digits and . _ - / only).`
			});
			else {
				m({
					phase: "starting",
					request: p,
					appDir: Po(e),
					slot: void 0,
					pending: [],
					output: void 0,
					stats: void 0,
					error: void 0
				});
				try {
					await t.startSession(`${n}${r().getTime()}`, ee, g, (e) => d !== _ || a.phase !== "starting" ? !1 : (c = r().getTime(), m({
						phase: "waiting",
						slot: e
					}), !0));
				} catch (e) {
					if (d !== _) return;
					let t = e instanceof E ? e.slot : void 0;
					if (t === void 0 || a.slot !== t || e instanceof E && e.status !== void 0) {
						m({
							phase: "failed",
							pending: [],
							error: `${Ro[p.kind]}: session not started: ${Fo(e)}`
						});
						return;
					}
					m({ error: `The prompt's receipt could not be read (${Fo(e)}); following the session.` });
				}
				await v();
			}
		},
		refresh: v,
		approve: (e) => y(e, "approved"),
		reject: (e) => y(e, "rejected")
	};
}
function Jo(e) {
	return yi(e) ? Uo(e) : void 0;
}
function Yo(e) {
	let t = e.ledger ?? Qa(), n = e.rules ?? Qi(), r = e.experiments ?? Aa(), i = e.now ?? (() => /* @__PURE__ */ new Date()), a = /* @__PURE__ */ new Set(), o = 0, s = (e, a) => {
		if (e.kind === "list-checkins") {
			let { entries: a, added: o } = qa(u.ledger, e.result.entries);
			t.save(a);
			let s = [...e.result.rules];
			n.save(s);
			let c = [...e.result.experiments];
			r.save(c), f({
				ledger: a,
				rules: s,
				experiments: c,
				lastListing: {
					at: i().toISOString(),
					exists: e.result.exists,
					listed: e.result.entries.length,
					added: o,
					dropped: e.result.dropped,
					omitted: e.result.omitted,
					skipped: { ...e.result.skipped }
				}
			});
			return;
		}
		if (e.kind === "watch") {
			f({
				watch: {
					loaded: !0,
					registry: e.result.registry
				},
				...a.kind === "watch-add" ? { registeredHere: [...u.registeredHere.filter((e) => e !== Po(a.path)), Po(a.path)] } : {}
			});
			return;
		}
		let s = e.result, c = Ja(u.ledger, s.projectKey);
		t.save(c);
		let l = Ja(u.rules, s.projectKey);
		n.save(l);
		let d = Ja(u.experiments, s.projectKey);
		r.save(d);
		let p = u.watch, m = p.loaded && p.registry && s.removed.watchEntry ? {
			loaded: !0,
			registry: {
				...p.registry,
				projects: p.registry.projects.filter((e) => e.projectKey !== s.projectKey)
			}
		} : p;
		f({
			ledger: c,
			rules: l,
			experiments: d,
			watch: m,
			registeredHere: u.registeredHere.filter((e) => e !== s.path),
			lastRemoval: {
				path: s.path,
				projectKey: s.projectKey,
				name: s.projectKey,
				watchError: s.watchError,
				checkins: s.removed.checkins,
				seq: ++o
			}
		});
	}, c = (t) => qo({
		gateway: e.gateway,
		slotPrefix: t,
		now: i,
		makeNonce: e.makeNonce,
		onOutput: s
	}), l = {
		checkins: c(Fa),
		watch: c(ko),
		remove: c(Ao)
	}, u = {
		ledger: [],
		rules: [],
		experiments: [],
		reattached: !1,
		watch: { loaded: !1 },
		registeredHere: [],
		dismissedOffers: [],
		checkins: l.checkins.getState(),
		watchRun: l.watch.getState(),
		removeRun: l.remove.getState()
	}, d = () => {
		for (let e of a) e();
	}, f = (e) => {
		u = {
			...u,
			...e
		}, d();
	};
	return l.checkins.subscribe(() => f({ checkins: l.checkins.getState() })), l.watch.subscribe(() => f({ watchRun: l.watch.getState() })), l.remove.subscribe(() => f({ removeRun: l.remove.getState() })), {
		getState: () => u,
		subscribe(e) {
			return a.add(e), () => a.delete(e);
		},
		reattach() {
			u.reattached || f({
				ledger: qa(t.load(), u.ledger).entries,
				rules: u.lastListing ? u.rules : n.load(),
				experiments: u.lastListing ? u.experiments : r.load(),
				reattached: !0
			});
		},
		checkForResults: (e) => l.checkins.start(e, { kind: "list-checkins" }),
		loadWatch: (e) => l.watch.start(e, { kind: "watch-list" }),
		setWatched: (e, t, n) => l.watch.start(e, {
			kind: "watch-set",
			projectKey: t,
			watched: n
		}),
		register: (e, t, n) => l.watch.start(e, {
			kind: "watch-add",
			path: t,
			diagnosedAt: n
		}),
		dismissOffer(e) {
			let t = Po(e);
			u.dismissedOffers.includes(t) || f({ dismissedOffers: [...u.dismissedOffers, t] });
		},
		remove: (e, t) => l.remove.start(e, {
			kind: "remove-import",
			path: t
		}),
		async refresh() {
			await Promise.all([
				l.checkins.refresh(),
				l.watch.refresh(),
				l.remove.refresh()
			]);
		},
		runs: l
	};
}
function Xo(e, t) {
	if (!e.loaded || !t) return {
		kind: "not-loaded",
		label: "Bot watch state not loaded in this page. Load it to see it (a read-only listing that waits for your approval)."
	};
	let n = e.registry?.projects.find((e) => e.projectKey === t);
	return n ? n.watched ? {
		kind: "watched",
		label: "Watched by the Bot (weekly check-in).",
		entry: n
	} : {
		kind: "opted-out",
		label: `Opted out of the Bot's weekly check-in${n.optedOutAt ? ` (since ${n.optedOutAt.slice(0, 10)})` : ""}. The project and its results stay.`,
		entry: n
	} : {
		kind: "not-registered",
		label: "Not registered for the Bot's weekly check-in."
	};
}
function Zo(e) {
	if (!e) return null;
	let t = Po(e.path), n = Jo(t), r = e.diagnosis.generatedAt;
	return !n || !fo({
		kind: "watch-add",
		path: t,
		diagnosedAt: r
	}, "0".repeat(32)) ? null : {
		path: t,
		projectKey: n,
		diagnosedAt: r
	};
}
function Qo(e, t) {
	let n = Zo(t);
	return !n || !e.watch.loaded || e.dismissedOffers.includes(n.path) || e.registeredHere.includes(n.path) || Xo(e.watch, n.projectKey).kind !== "not-registered" ? null : n;
}
function $o(e, t) {
	let n = Zo(t);
	if (!n || e.dismissedOffers.includes(n.path) || e.registeredHere.includes(n.path)) return null;
	if (!e.watch.loaded) return {
		kind: "load-watch",
		path: n.path,
		projectKey: n.projectKey,
		label: Xo(e.watch, n.projectKey).label
	};
	let r = Qo(e, t);
	return r ? {
		kind: "offer",
		offer: r
	} : null;
}
function es(e, t, n) {
	return `Delete the imported project ${e}? On the Crew host this removes its clone at ${t}, its Bot check-in records in the check-in inbox and its Bot watch entry. On this dashboard it drops its recorded result${n > 0 ? ` and its ${n} Bot check-in entr${n === 1 ? "y" : "ies"}` : ""}. The original repository is not touched. This cannot be undone.`;
}
function ts(e, t, n) {
	let r = (t) => Jo(t) === e.projectKey;
	return {
		...t && t.projects.some((e) => r(e.path)) ? { list: {
			...t,
			projects: t.projects.filter((e) => !r(e.path))
		} } : {},
		discardLive: n !== void 0 && r(n)
	};
}
function ns(e, t) {
	let n = Jo(t);
	return !n || e.phase === "idle" || !e.config || Jo(e.config.target) !== n ? null : e.phase === "starting" ? "The Live session on this project is starting." : e.pending.length > 0 || e.deciding !== void 0 ? "The Live session on this project is waiting for an approval." : e.diagnosis ? !e.live && e.decisions.some((e) => e.kind === "apply" && e.decision === "approved") ? "An approved treatment on this project may still be running: wait for its result, or Discard the live result first." : null : "The Live session on this project is still diagnosing it: wait for its diagnosis, or Discard the live result first.";
}
function rs(e) {
	return e.watchError === null ? {
		tone: "green",
		text: `Deleted ${e.name}: the clone, its watch entry and ${e.checkins} check-in record(s) were removed.`
	} : {
		tone: "yellow",
		text: `Deleted ${e.name}: the directory was removed, but its watch entry could not be dropped (${e.watchError}). The Bot still sees an entry whose path no longer exists. Fix the registry, then retry the Delete (or run npm run watch -- remove ${e.projectKey} on the host).`
	};
}
// core/definitions.ts
var is = {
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
}, as = "自動テストが無い/回せないと、変更の安全性を担保できず再開後に壊れても気づけない。", os = {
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
		meaning: as
	},
	T2: {
		area: "tests",
		name: "Test files behind the script",
		summary: "A test script exists but no test files were found (or, without package.json, whether test files exist).",
		meaning: as,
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
}, ss = Object.keys(os);
function cs(e) {
	return Object.hasOwn(os, e) ? os[e] : void 0;
}
var ls = {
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
}, us = Object.keys(ls), ds = "t1, t2, ... number the treatment proposals for one target in plan order: missed-rename fixes first, then the tech.md rewrite. The same number can mean a different treatment on another target.", fs = "A treatment runs only after a person approves it, only on a copy of the target, and the copy's build and tests are run afterwards. The target itself is never modified.";
function ps(e) {
	return Object.hasOwn(ls, e) ? ls[e] : void 0;
}
// ui/src/glossary.ts
var ms = /^([A-Z][0-9]+) /;
function hs(e) {
	let t = e.adoption, n = [
		...t.barriers.map((e) => e.id),
		...t.auxiliary.map((e) => e.id),
		...t.kiroFollow.map((e) => e.id),
		...t.construction.notes.flatMap((e) => ms.exec(e)?.[1] ?? [])
	];
	return [...new Set(n)];
}
function gs(e, t = []) {
	let n = /* @__PURE__ */ new Map(), r = (e, t) => {
		n.has(`${e}:${t}`) || n.set(`${e}:${t}`, {
			id: e,
			kind: t,
			def: ps(t)
		});
	};
	for (let t of e.treatment?.proposals ?? []) r(t.id, t.name);
	for (let e of t) r(e.id, e.kind);
	return [...n.values()];
}
function _s(e) {
	let t = new Set(e.map((e) => e.kind));
	return us.filter((e) => !t.has(e)).map((e) => ({
		kind: e,
		def: ps(e)
	}));
}
function vs(e) {
	let t = new Set(hs(e));
	return Object.keys(is).map((e) => ({
		area: e,
		...is[e],
		checks: ss.filter((t) => os[t].area === e).map((e) => ({
			id: e,
			...os[e],
			shown: t.has(e)
		}))
	}));
}
function ys() {
	return ss.flatMap((e) => {
		let t = os[e];
		return t.barrier ? [{
			id: e,
			name: t.name,
			barrier: t.barrier
		}] : [];
	});
}
function bs(e) {
	return cs(e)?.name;
}
function xs(e) {
	let t = cs(e);
	return t ? `${e}: ${t.name}. ${t.summary}` : void 0;
}
function Ss(e, t) {
	let n = ps(t);
	return n ? `${e}: ${n.name}. ${n.summary}` : void 0;
}
// ui/src/theme.tsx
var Cs = "kiro-crew-aidlc-wall-doctor.theme.v1", ws = "halloween";
function Ts(e) {
	if (typeof e != "string") return ws;
	try {
		let t = JSON.parse(e);
		return t === "standard" || t === "halloween" ? t : ws;
	} catch {
		return ws;
	}
}
function Es(e, t = Cs) {
	return {
		load() {
			try {
				return e ? Ts(e.getItem(t)) : ws;
			} catch {
				return ws;
			}
		},
		save(n) {
			try {
				e?.setItem(t, JSON.stringify(n));
			} catch {}
		}
	};
}
var Ds = {
	background: "#0C0718",
	surface: "#1A1230",
	surfaceRaised: "#221834",
	border: "#3A2A5A",
	borderStrong: "#5B3F8C",
	primary: "#7B2CBF",
	primaryHover: "#9145D6",
	pumpkin: "#FF7518",
	pumpkinText: "#FFB877",
	text: "#F3ECFA",
	subText: "#C6B7E0",
	onPrimary: "#FFFFFF",
	onPumpkin: "#0C0718",
	moon: "#F6DFA4",
	header: [
		"#2A1050",
		"#1C0B38",
		"#140A2A"
	],
	fieldBorder: "#7E6AA8"
}, Os = {
	ok: {
		text: "#7CF0B4",
		fill: "#52EBA0",
		subtle: "#173A30",
		border: "#2FA872"
	},
	warn: {
		text: "#FFD970",
		fill: "#F2C94C",
		subtle: "#3A3028",
		border: "#B8932F"
	},
	danger: {
		text: "#FFA3B0",
		fill: "#FF8597",
		subtle: "#401C35",
		border: "#D65A73"
	},
	info: {
		text: "#9ACCFF",
		fill: "#7DBEFF",
		subtle: "#1E2A4A",
		border: "#4F8FD6"
	},
	gray: {
		text: "#B4B0C0",
		fill: "#B4B0C0",
		subtle: "#2A2140",
		border: "#7A7096"
	}
}, B = Ds, V = Os, H = ".wd-root[data-wd-theme=\"halloween\"]";
function ks(e, t) {
	let n = parseInt(e.slice(1), 16);
	return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${t})`;
}
var As = {
	chrome: .96,
	accentSubtle: .22,
	toggleBorder: .75,
	infoTint: .12
}, js = [
	["page", B.background],
	["card", B.surface],
	["raised surface", B.surfaceRaised]
], Ms = B.header.map((e, t) => [`header stop ${t + 1}`, e]), Ns = [
	B.surface,
	As.chrome,
	B.background
];
[
	...[...js, ["mini verdict bar", Ns]].flatMap(([e, t]) => [
		["body text", B.text],
		["muted text", B.subText],
		["accent text (icons, paths)", B.pumpkinText]
	].map(([n, r]) => ({
		kind: "text",
		what: `${n} on ${e}`,
		fg: r,
		bg: t
	}))),
	(B.text, B.primary, As.accentSubtle, B.surface),
	(B.onPrimary, B.primary),
	(B.onPrimary, B.primaryHover),
	...[
		"ok",
		"warn",
		"danger",
		"gray"
	].map((e) => ({
		kind: "text",
		what: `${e} chip text on ${e} chip background`,
		fg: V[e].text,
		bg: V[e].subtle
	})),
	...js.map(([e, t]) => ({
		kind: "text",
		what: `info chip text on info tint over ${e}`,
		fg: V.info.text,
		bg: [
			V.info.fill,
			As.infoTint,
			t
		]
	})),
	...[
		"ok",
		"warn",
		"danger",
		"info",
		"gray"
	].flatMap((e) => js.map(([t, n]) => ({
		kind: "text",
		what: `${e} status text on ${t}`,
		fg: V[e].text,
		bg: n
	}))),
	...Ms.flatMap(([e, t]) => [{
		kind: "text",
		what: `header title on ${e}`,
		fg: B.text,
		bg: t
	}, {
		kind: "text",
		what: `header sub-text on ${e}`,
		fg: B.subText,
		bg: t
	}]),
	(B.onPumpkin, B.pumpkin),
	(B.subText, B.background),
	(B.pumpkin, B.background),
	...Ms.map(([e, t]) => ({
		kind: "indicator",
		what: `toggle track outline on ${e}`,
		fg: [
			B.pumpkin,
			As.toggleBorder,
			B.background
		],
		bg: t
	})),
	...[...js, ...Ms].map(([e, t]) => ({
		kind: "indicator",
		what: `focus ring on ${e}`,
		fg: B.pumpkin,
		bg: t
	})),
	...[
		"ok",
		"warn",
		"danger",
		"gray"
	].map((e) => ({
		kind: "indicator",
		what: `${e} score bar fill on bar track`,
		fg: V[e].fill,
		bg: B.surfaceRaised
	})),
	...[
		"ok",
		"warn",
		"danger",
		"info",
		"gray"
	].flatMap((e) => js.map(([t, n]) => ({
		kind: "indicator",
		what: `${e} chip / card outline on ${t}`,
		fg: V[e].border,
		bg: n
	}))),
	...[...js, ...Ms].map(([e, t]) => ({
		kind: "indicator",
		what: `form field outline on ${e}`,
		fg: B.fieldBorder,
		bg: t
	}))
];
var Ps = `
  --bg:${B.background};--bg-accent:${B.background};--bg-elevated:${B.surfaceRaised};--bg-hover:${B.surfaceRaised};
  --card:${B.surface};--card-fg:${B.text};--card-hl:rgba(243,236,250,.04);
  --panel:${B.background};--panel-strong:${B.surface};--chrome:${ks(B.surface, As.chrome)};
  --text:${B.text};--text-strong:${B.text};--muted:${B.subText};
  --border:${B.border};--border-strong:${B.borderStrong};--border-hover:${B.borderStrong};
  --accent:${B.primary};--accent-fg:${B.onPrimary};--accent-hover:${B.primaryHover};
  --accent-subtle:${ks(B.primary, As.accentSubtle)};--accent-glow:rgba(123,44,191,.4);
  --ring:${B.pumpkin};--wd-accent-text:${B.pumpkinText};--wd-field-border:${B.fieldBorder};
  --ok:${V.ok.fill};--ok-text:${V.ok.text};--ok-subtle:${V.ok.subtle};--wd-ok-border:${V.ok.border};
  --warn:${V.warn.fill};--warn-text:${V.warn.text};--warn-subtle:${V.warn.subtle};--wd-warn-border:${V.warn.border};
  --danger:${V.danger.fill};--danger-text:${V.danger.text};--danger-subtle:${V.danger.subtle};--wd-danger-border:${V.danger.border};
  --info:${V.info.fill};--info-text:${V.info.text};--info-subtle:${V.info.subtle};--wd-info-border:${V.info.border};
  --wd-gray-fg:${V.gray.text};--wd-gray-bg:${V.gray.subtle};--wd-gray-border:${V.gray.border};
  --shadow-sm:0 1px 2px rgba(0,0,0,.45);
  --shadow-md:0 6px 18px rgba(0,0,0,.5),0 0 0 1px rgba(123,44,191,.18);
  background-color:${B.background};color:${B.text};color-scheme:dark;scrollbar-color:${B.borderStrong} transparent;`, Fs = "M32 7 29.5 2 28.5 8C24 7 20 8 17 11 14 7 8 5 1 6c4 3 5 7 5 11 4-2 8-1 10 2 2-3 6-3 9 0 2-2 4-1 5 3l2 4 2-4c1-4 3-5 5-3 3-3 7-3 9 0 2-3 6-4 10-2 0-4 1-8 5-11-7-1-13 1-16 5-3-3-7-4-11.5-3l-1-6z", Is = "M88 0-12 0M88 0-4.4 38.3M88 0 17.3 70.7M88 0 49.7 92.4M88 0 88 100M70 0Q72.8 3 71.4 6.9Q75.1 8.6 75.3 12.7Q79.4 12.9 81.1 16.6Q85 15.2 88 18M52 0Q57.6 6 54.7 13.8Q62.3 17.2 62.5 25.5Q70.8 25.7 74.2 33.3Q82 30.4 88 36M32 0Q40.8 9.4 36.3 21.4Q48 26.8 48.4 39.6Q61.2 40 66.6 51.7Q78.6 47.2 88 56M10 0Q22.2 13.1 15.9 29.8Q32.2 37.3 32.8 55.2Q50.7 55.8 58.2 72.1Q74.9 65.8 88 78", Ls = (e, t) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${t}">${e}</svg>`)}")`, Rs = `
.wd-root .wd-theme{display:inline-flex;align-items:center;gap:8px;margin-left:auto;font-size:12.5px;color:var(--muted);}
.wd-root .wd-theme-seg{display:inline-flex;padding:2px;gap:2px;border:1px solid var(--border);border-radius:999px;background:var(--bg);}
.wd-root .wd-theme-seg>button{appearance:none;border:0;margin:0;background:transparent;color:var(--muted);font:inherit;
  font-size:12.5px;line-height:1.4;padding:3px 11px;border-radius:999px;cursor:pointer;}
.wd-root .wd-theme-seg>button:hover{color:var(--text);}
.wd-root .wd-theme-seg>button[aria-pressed="true"]{background:var(--bg-hover);color:var(--text-strong, var(--text));font-weight:650;cursor:default;}

${H}{${Ps}}
${H} .wd-verdict[data-tone="gray"]{--muted:var(--wd-gray-fg);}
@media (min-width:1680px){${H}{background-image:${Ls(`<path fill="none" stroke="${ks(B.subText, .16)}" stroke-width="1" stroke-linecap="round" transform="matrix(1 0 0 -1 0 88)" d="${Is}"/>`, "0 0 88 88")},${Ls(`<path fill="${ks(B.subText, .1)}" d="${Fs}"/><path fill="${ks(B.subText, .08)}" transform="translate(70 30) scale(.55)" d="${Fs}"/>`, "0 0 106 46")};background-repeat:no-repeat;
  background-position:right 0 bottom 0,right 112px bottom 92px;background-size:132px 132px,92px auto;}}

${H} .wd-header{position:relative;isolation:isolate;overflow:hidden;color:${B.text};margin-bottom:12px;
  background:
    radial-gradient(70% 160% at 100% 0%,rgba(123,44,191,.42) 0%,rgba(123,44,191,0) 62%),
    radial-gradient(45% 120% at 0% 0%,rgba(255,117,24,.10) 0%,rgba(255,117,24,0) 70%),
    linear-gradient(180deg,${B.header[0]} 0%,${B.header[1]} 62%,${B.header[2]} 100%);
  box-shadow:0 10px 24px -14px rgba(123,44,191,.85);}
${H} .wd-header::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;z-index:1;pointer-events:none;
  background:linear-gradient(90deg,rgba(255,117,24,0) 0%,${B.pumpkin} 18%,${B.primary} 70%,rgba(123,44,191,0) 100%);}
${H} .wd-header>:not(.wd-hw-decor){position:relative;z-index:1;background-color:transparent;}
${H} .wd-header .wd-theme{color:${B.subText};}
${H} .wd-header .wd-theme-seg{background:${B.background};border-color:${ks(B.pumpkin, As.toggleBorder)};}
${H} .wd-header .wd-theme-seg>button{color:${B.subText};}
${H} .wd-header .wd-theme-seg>button:hover{color:${B.text};}
${H} .wd-header .wd-theme-seg>button[aria-pressed="true"]{background:${B.pumpkin};color:${B.onPumpkin};font-weight:700;
  box-shadow:0 0 10px rgba(255,117,24,.55);}

${H} .wd-hw-title{display:inline-flex;align-items:center;gap:10px;
  font-family:Georgia,"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",serif;letter-spacing:.045em;}
${H} .wd-hw-pumpkin{display:inline-block;flex:none;width:32px;height:32px;color:${B.pumpkin};
  filter:drop-shadow(0 0 4px rgba(255,117,24,.85)) drop-shadow(0 0 12px rgba(255,117,24,.45));}
${H} .wd-hw-pumpkin>svg{display:block;width:100%;height:100%;}

${H} .wd-hw-decor{position:absolute;inset:0;z-index:0;pointer-events:none;}
${H} .wd-hw-web{position:absolute;top:0;right:0;width:88px;height:88px;color:rgba(198,183,224,.42);}
${H} .wd-hw-moon{position:absolute;top:14px;right:112px;width:34px;height:34px;border-radius:50%;
  background:radial-gradient(circle at 36% 34%,#FFF7E0 0%,${B.moon} 52%,#E2B85E 100%);
  box-shadow:0 0 16px 3px rgba(246,223,164,.38),0 0 42px 10px rgba(246,223,164,.12);}
${H} .wd-hw-bat{position:absolute;color:#07040F;}
${H} .wd-hw-bat-1{top:24px;right:116px;width:26px;}
${H} .wd-hw-bat-2{top:10px;right:168px;width:22px;opacity:.9;}
${H} .wd-hw-bat-3{top:38px;right:212px;width:16px;opacity:.85;}
${H} .wd-hw-bat>svg{display:block;width:100%;height:auto;}
@media (max-width:760px){${H} .wd-hw-moon,${H} .wd-hw-bat{display:none;}${H} .wd-hw-web{width:64px;height:64px;}}
`;
function zs({ theme: e, onChange: t }) {
	let n = (n, r) => /* @__PURE__ */ u("button", {
		type: "button",
		"aria-pressed": e === n,
		onClick: () => {
			e !== n && t(n);
		},
		children: r
	});
	return /* @__PURE__ */ d("div", {
		className: "wd-theme",
		role: "group",
		"aria-label": "Theme",
		children: [/* @__PURE__ */ u("span", {
			"aria-hidden": "true",
			children: "Theme:"
		}), /* @__PURE__ */ d("span", {
			className: "wd-theme-seg",
			"data-testid": "theme-toggle",
			children: [n("standard", "Standard"), n("halloween", "Halloween")]
		})]
	});
}
function Bs() {
	return /* @__PURE__ */ u("span", {
		className: "wd-hw-pumpkin",
		"aria-hidden": "true",
		children: /* @__PURE__ */ d("svg", {
			viewBox: "0 0 32 32",
			focusable: "false",
			children: [/* @__PURE__ */ u("path", {
				fill: "currentColor",
				d: "M15 7.4C14.9 5 15.6 3.1 17.8 2l1 1.2c-1.5 1-1.9 2.4-1.8 4.2z"
			}), /* @__PURE__ */ u("path", {
				fill: "currentColor",
				fillRule: "evenodd",
				d: "M16 7C9 7 3 10.5 3 18s6 11 13 11 13-3.5 13-11S23 7 16 7z\n             M7.4 11.5C5.9 15.5 5.9 21.5 7.4 25.5 6.7 21.5 6.7 15.5 7.4 11.5z\n             M24.6 11.5c1.5 4 1.5 10 0 14 .7-4 .7-10 0-14z\n             M9.5 16l3-3.5 1.5 4z\n             M22.5 16l-3-3.5-1.5 4z\n             M16 17l-1 2h2z\n             M8.5 20c2.5 4.5 12.5 4.5 15 0l-2 1.2-1-.6-1.5 1.4-1.5-1-1.5 1.2-1.5-1.2-1.5 1-1.5-1.4-1 .6z"
			})]
		})
	});
}
function Vs({ children: e }) {
	return /* @__PURE__ */ d("span", {
		className: "wd-hw-title",
		children: [/* @__PURE__ */ u(Bs, {}), /* @__PURE__ */ u("span", { children: e })]
	});
}
function Hs({ n: e }) {
	return /* @__PURE__ */ u("span", {
		className: `wd-hw-bat wd-hw-bat-${e}`,
		children: /* @__PURE__ */ u("svg", {
			viewBox: "0 0 64 28",
			focusable: "false",
			children: /* @__PURE__ */ u("path", {
				fill: "currentColor",
				d: Fs
			})
		})
	});
}
function Us() {
	return /* @__PURE__ */ d("div", {
		className: "wd-hw-decor",
		"aria-hidden": "true",
		children: [
			/* @__PURE__ */ u("span", {
				className: "wd-hw-web",
				children: /* @__PURE__ */ u("svg", {
					viewBox: "0 0 88 88",
					focusable: "false",
					width: "100%",
					height: "100%",
					children: /* @__PURE__ */ u("path", {
						fill: "none",
						stroke: "currentColor",
						strokeWidth: "1",
						strokeLinecap: "round",
						d: Is
					})
				})
			}),
			/* @__PURE__ */ u("span", { className: "wd-hw-moon" }),
			/* @__PURE__ */ u(Hs, { n: 1 }),
			/* @__PURE__ */ u(Hs, { n: 2 }),
			/* @__PURE__ */ u(Hs, { n: 3 })
		]
	});
}
// ui/src/App.tsx
var Ws = "no material (excluded)", Gs = "var(--card)", U = "var(--border)", Ks = "var(--wd-field-border, var(--border))", W = "var(--text)", G = "var(--muted)", K = "var(--mono, ui-monospace, monospace)", qs = (e, t) => `color-mix(in srgb, var(${e}) ${t}%, transparent)`, Js = (e, t, n) => `var(${e}, ${qs(t, n)})`, q = {
	green: {
		fg: "var(--ok-text, var(--ok))",
		bg: "var(--ok-subtle)",
		border: Js("--wd-ok-border", "--ok", 45)
	},
	gray: {
		fg: "var(--wd-gray-fg, var(--muted))",
		bg: "var(--wd-gray-bg, var(--bg-hover))",
		border: "var(--wd-gray-border, var(--border-strong))"
	},
	red: {
		fg: "var(--danger-text, var(--danger))",
		bg: "var(--danger-subtle)",
		border: Js("--wd-danger-border", "--danger", 45)
	},
	yellow: {
		fg: "var(--warn-text, var(--warn))",
		bg: "var(--warn-subtle)",
		border: Js("--wd-warn-border", "--warn", 50)
	},
	slate: {
		fg: "var(--info-text, var(--info))",
		bg: qs("--info", 12),
		border: Js("--wd-info-border", "--info", 40)
	}
}, Ys = {
	green: "text-ok-text",
	yellow: "text-warn-text",
	red: "text-danger-text",
	gray: "text-muted",
	slate: "text-info-text"
}, Xs = {
	green: "var(--ok)",
	yellow: "var(--warn)",
	red: "var(--danger)",
	gray: "var(--wd-gray-fg, var(--muted))"
}, Zs = `
.wd-root{color:${W};display:flex;flex-direction:column;flex:1 1 auto;min-height:0;height:100%;}
.wd-root .wd-header{display:flex;flex-direction:column;flex:none;}
.wd-root .wd-picker-row{padding:0 24px 12px;}
.wd-card{background:${Gs};border:1px solid ${U};border-radius:10px;padding:18px;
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
function Qs({ trust: e }) {
	let t = A[e], n = q[t.tone];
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
function $s({ d: e, big: t }) {
	let n = pt[e.adoption.verdictKey];
	return /* @__PURE__ */ u(J, {
		tone: n.tone,
		symbol: n.symbol,
		big: t,
		children: n.label
	});
}
function ec() {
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
function tc({ d: e }) {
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
var nc = {
	barrier: "M12 3l9 16H3L12 3zM12 10v4M12 17h.01",
	assets: "M4 4h16v16H4zM4 10h16M10 10v10",
	try: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3",
	result: "M5 12l5 5 9-10",
	ref: "M4 19V5M4 19h16M8 15v-4M12 15V8M16 15v-6",
	observe: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"
};
function rc({ n: e, icon: t, title: n, hint: r, children: i }) {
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
					color: "var(--wd-accent-text, var(--accent))"
				},
				children: [/* @__PURE__ */ u(tc, { d: nc[t] }), /* @__PURE__ */ d("h2", {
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
function ic({ value: e, label: t, tone: n }) {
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
function ac(e) {
	let [r, i] = n(!1);
	return t(() => {
		if (!e || typeof IntersectionObserver > "u") return;
		let t = new IntersectionObserver(([e]) => i(!e.isIntersecting), { threshold: 0 });
		return t.observe(e), () => t.disconnect();
	}, [e]), r;
}
function oc({ d: e, visible: t }) {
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
				/* @__PURE__ */ u($s, { d: e }),
				/* @__PURE__ */ u("span", {
					className: "wd-num",
					children: _t(e.adoption)
				}),
				e.adoption.provisional && /* @__PURE__ */ u("span", {
					style: { color: G },
					children: "Provisional (static)"
				})
			]
		})
	});
}
function sc({ d: e, onCards: t }) {
	let n = e.adoption, r = pt[n.verdictKey], i = ht(n);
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
				}), n.provisional && /* @__PURE__ */ u(ec, {})]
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
						colorClass: Ys[r.tone],
						title: r.blurb
					}),
					/* @__PURE__ */ u(c, {
						label: "Barriers blocking adoption",
						value: n.counts.total,
						colorClass: n.counts.total > 0 ? Ys.yellow : void 0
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
								title: xs(e.id),
								children: e.id
							}),
							/* @__PURE__ */ u(J, {
								tone: j[e.remediation].tone,
								children: j[e.remediation].label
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
							" ·",
							" ",
							Xt(e.measurement.targetCommit)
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
function cc({ label: e, name: t, children: n }) {
	return /* @__PURE__ */ d("li", { children: [/* @__PURE__ */ u("span", { children: e }), /* @__PURE__ */ d("div", { children: [/* @__PURE__ */ u("strong", { children: t }), n] })] });
}
function lc({ children: e }) {
	return /* @__PURE__ */ u("h3", {
		style: {
			fontSize: 15,
			margin: "18px 0 4px"
		},
		children: e
	});
}
function uc({ d: e, live: t }) {
	let n = vs(e), r = gs(e, t), i = _s(r);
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
				/* @__PURE__ */ u(lc, { children: "Barrier labels" }),
				/* @__PURE__ */ u(Z, {
					style: { marginTop: 0 },
					children: "Only these checks can raise a barrier that blocks adoption."
				}),
				/* @__PURE__ */ u("ul", {
					className: "wd-gloss",
					"data-testid": "glossary-barriers",
					children: ys().map((e) => /* @__PURE__ */ u(cc, {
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
				/* @__PURE__ */ u(lc, { children: "Check labels" }),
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
							children: e.checks.map((e) => /* @__PURE__ */ d(cc, {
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
				/* @__PURE__ */ u(lc, { children: "Treatment labels" }),
				/* @__PURE__ */ u(Z, {
					style: { marginTop: 0 },
					children: ds
				}),
				/* @__PURE__ */ d("ul", {
					className: "wd-gloss",
					"data-testid": "glossary-treatments",
					children: [r.map((e) => /* @__PURE__ */ u(cc, {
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
					}, `${e.id}:${e.kind}`)), i.map((e) => /* @__PURE__ */ d(cc, {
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
				/* @__PURE__ */ u(Z, { children: fs })
			]
		})
	});
}
function dc({ items: e }) {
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
						color: "var(--wd-accent-text, var(--accent))"
					},
					children: Ht(e)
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
function fc({ b: e, d: t }) {
	let n = j[e.remediation], r = vt(e, t.findings);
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
					title: xs(e.id),
					children: e.id
				}),
				bs(e.id) && /* @__PURE__ */ u("span", {
					style: {
						fontSize: 12.5,
						fontWeight: 600
					},
					children: bs(e.id)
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
		/* @__PURE__ */ u(dc, { items: r })
	] });
}
function pc({ d: e }) {
	let t = e.adoption, n = t.unconfirmed.filter((e) => e.scope === "target"), r = t.unconfirmed.filter((e) => e.scope === "tool");
	return /* @__PURE__ */ d(rc, {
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
			children: t.barriers.map((t) => /* @__PURE__ */ u(fc, {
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
var mc = {
	"as-is": "green",
	convert: "green",
	memory: "yellow",
	kb: "slate",
	manual: "yellow",
	discard: "red"
};
function hc({ x: e }) {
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
			tone: mc[e.displayClass] ?? "gray",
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
function gc({ d: e }) {
	let t = e.adoption, n = yt(t.inventory), r = t.inventory.filter((e) => !e.outOfScope);
	return /* @__PURE__ */ d(rc, {
		n: 2,
		icon: "assets",
		title: "What happens to its assets?",
		hint: "Where each existing asset lands in AI-DLC, and which ones lose their effect on adoption.",
		children: [
			/* @__PURE__ */ u("div", {
				className: "wd-grid",
				style: { gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))" },
				children: v.map((e) => /* @__PURE__ */ u(Y, { children: /* @__PURE__ */ u(ic, {
					value: n[e],
					label: y[e],
					tone: n[e] > 0 ? mc[e] : void 0
				}) }, e))
			}),
			Vt(t.inventory) > 0 && /* @__PURE__ */ d(Z, { children: [Vt(t.inventory), " assets out of scope (not classified)"] }),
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
						] }) }), /* @__PURE__ */ u("tbody", { children: r.map((e, t) => /* @__PURE__ */ u(hc, { x: e }, `${e.path}#${e.section ?? ""}#${t}`)) })]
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
function _c() {
	try {
		return i();
	} catch {
		return null;
	}
}
function Q() {
	try {
		return typeof window < "u" ? window.localStorage : null;
	} catch {
		return null;
	}
}
function vc() {
	let i = _c(), [o] = n(() => Yo({
		gateway: i ? pe(i) : null,
		ledger: Za(Q()),
		rules: Zi(Q()),
		experiments: ka(Q())
	})), s = r(o.subscribe, o.getState, o.getState), c = e(() => {
		o.refresh();
	}, [o]);
	a("approval", c), a("slots", c);
	let l = [
		s.checkins,
		s.watchRun,
		s.removeRun
	].some((e) => e.phase === "starting" || e.phase === "waiting");
	return t(() => {
		if (!l) return;
		let e = setInterval(c, 2e3);
		return () => clearInterval(e);
	}, [l, c]), {
		bot: o,
		state: s
	};
}
function yc(i) {
	let o = _c(), [s] = n(() => ft(o ? pe(o) : null, void 0, rt(Q()))), c = r(s.subscribe, s.getState, s.getState), l = e(() => {
		s.refresh();
	}, [s]);
	return t(() => {
		s.connect().finally(() => i?.reattach());
	}, [s, i]), a("approval", l), a("slots", l), t(() => {
		if (c.phase !== "active") return;
		let e = setInterval(l, 2e3);
		return () => clearInterval(e);
	}, [c.phase, l]), {
		live: s,
		state: c
	};
}
function bc() {
	let i = _c(), [o] = n(() => qr(i ? pe(i) : null, void 0, void 0, Pr(Q()))), [s] = n(() => ar(i ? pe(i) : null, void 0, void 0, Yn(Q()))), c = r(o.subscribe, o.getState, o.getState), l = r(s.subscribe, s.getState, s.getState), u = e(() => {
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
function xc({ label: e, value: t, onChange: n, placeholder: r }) {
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
				border: `1px solid ${Ks}`,
				background: "var(--bg)",
				color: W,
				fontFamily: K,
				fontSize: 12.5
			}
		})]
	});
}
var Sc = {
	"dry-run": "Dry run (read-only: diagnose and list proposals; nothing copied)",
	apply: "Apply treatments to the copy, then measure build and test",
	other: "Unexpected tool action"
};
function Cc({ p: e, state: t, live: n }) {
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
				children: Sc[e.command.kind]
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
var wc = {
	display: "block",
	width: "100%",
	boxSizing: "border-box",
	marginTop: 4,
	padding: "6px 8px",
	borderRadius: 8,
	border: `1px solid ${Ks}`,
	background: "var(--bg)",
	color: W,
	fontFamily: K,
	fontSize: 12.5
}, Tc = [
	"imported",
	"watched",
	"recent"
];
function Ec({ candidates: e, target: t, onPick: n }) {
	let r = li(e, t);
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
			style: wc,
			children: [/* @__PURE__ */ u("option", {
				value: "",
				children: e.length === 0 ? "(no candidates yet: type a path above)" : r ? "Choose another patient…" : "Choose a patient… (or type any path above)"
			}), Tc.map((t) => {
				let n = e.filter((e) => e.group === t);
				return n.length === 0 ? null : /* @__PURE__ */ u("optgroup", {
					label: si[t],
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
function Dc({ imp: e, appDir: t, bot: n }) {
	let r = e.pickerState, i = r.list, a = Hn(i, ""), s = r.phase === "starting" || r.phase === "waiting" || r.deciding !== void 0;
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
					disabled: !t || s,
					children: i ? "Reload imported projects" : "Load imported projects"
				}), /* @__PURE__ */ u("span", { children: t ? a.label : "Enter the Wall Doctor checkout first." })]
			}),
			n && a.options.length > 0 && /* @__PURE__ */ d("div", {
				"data-testid": "import-watch-list",
				style: { marginTop: 10 },
				children: [/* @__PURE__ */ u(X, { children: "Imported projects: Bot watch and Delete" }), a.options.map((e) => /* @__PURE__ */ u(Fc, {
					bp: n,
					appDir: t,
					name: e.name,
					path: e.path
				}, e.path))]
			}),
			n && /* @__PURE__ */ u(Ic, {
				bp: n,
				appDir: t
			}),
			r.pending.map((t) => /* @__PURE__ */ d(Y, {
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
							disabled: r.deciding !== void 0 || !t.approvable,
							children: "Approve"
						}), /* @__PURE__ */ u(o, {
							onClick: () => void e.picker.reject(t.key),
							disabled: r.deciding !== void 0,
							children: "Reject"
						})]
					})
				]
			}, t.key)),
			r.phase === "waiting" && r.pending.length === 0 && /* @__PURE__ */ u(Z, { children: "Waiting for the listing command…" }),
			r.slot && (r.phase === "waiting" || r.phase === "failed") && /* @__PURE__ */ d(Z, { children: [
				"Listing session: ",
				r.slot,
				r.rediscovered ? " (picked up again)" : "",
				r.stats ? ` · last read: ${r.stats.rows} rows, ${r.stats.permissionRows} approval rows (${r.stats.pendingRows} open)` : " · not read yet"
			] }),
			r.error && /* @__PURE__ */ u($, {
				tone: "red",
				children: r.error
			})
		]
	});
}
function Oc({ imp: e, appDir: t }) {
	let [r, i] = n(""), a = e.state, s = pr(r), c = a.phase === "starting" || a.phase === "waiting" || a.deciding !== void 0;
	return /* @__PURE__ */ d("div", {
		style: {
			padding: 10,
			borderRadius: 8,
			border: `1px dashed ${U}`
		},
		children: [
			/* @__PURE__ */ u(xc, {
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
var kc = "Enter the Wall Doctor checkout in the Live session first.", Ac = (e) => e.phase === "starting" || e.phase === "waiting";
function jc({ run: e, s: t, title: n }) {
	return /* @__PURE__ */ d(l, { children: [
		t.pending.map((r) => /* @__PURE__ */ d(Y, {
			style: {
				padding: 12,
				marginTop: 10,
				borderColor: q.yellow.border
			},
			children: [
				/* @__PURE__ */ d(J, {
					tone: "yellow",
					children: [n, ": waiting for approval"]
				}),
				/* @__PURE__ */ u("code", {
					style: {
						display: "block",
						marginTop: 8,
						fontFamily: K,
						fontSize: 12,
						wordBreak: "break-all"
					},
					children: r.approval.input || "(no input shown)"
				}),
				r.approval.decidable ? !r.approvable && /* @__PURE__ */ d($, {
					tone: "red",
					children: [
						"Approve is not offered here: ",
						r.reason,
						"."
					]
				}) : /* @__PURE__ */ u($, {
					tone: "yellow",
					children: "This approval carries no delivery id this page can decide with. Decide it in the Crew chat."
				}),
				/* @__PURE__ */ d("div", {
					style: {
						display: "flex",
						gap: 8,
						marginTop: 10
					},
					children: [/* @__PURE__ */ u(o, {
						onClick: () => void e.approve(r.key),
						disabled: t.deciding !== void 0 || !r.approvable || !r.approval.decidable || t.phase !== "waiting",
						children: "Approve"
					}), /* @__PURE__ */ u(o, {
						onClick: () => void e.reject(r.key),
						disabled: t.deciding !== void 0 || !r.approval.decidable,
						children: "Reject"
					})]
				})
			]
		}, r.key)),
		t.phase === "waiting" && t.pending.length === 0 && /* @__PURE__ */ d(Z, { children: [n, ": waiting for the command…"] }),
		t.slot && (t.phase === "waiting" || t.phase === "failed") && /* @__PURE__ */ d(Z, {
			style: {
				fontFamily: K,
				fontSize: 12
			},
			children: [
				n,
				" session: ",
				t.slot,
				t.stats ? ` · last read: ${t.stats.rows} rows, ${t.stats.permissionRows} approval rows (${t.stats.pendingRows} open)` : " · not read yet"
			]
		}),
		t.error && /* @__PURE__ */ u($, {
			tone: "red",
			children: t.error
		})
	] });
}
function Mc({ bp: e, connected: t }) {
	let n = e.state, r = Ci(n.ledger).length, i = n.lastListing, a = i ? i.dropped + i.skipped.invalid + i.skipped.symlink + i.skipped.oversized : 0;
	return /* @__PURE__ */ d("div", {
		"data-testid": "bot-results-bar",
		style: {
			marginBottom: 16,
			fontSize: 12.5,
			color: G
		},
		children: [/* @__PURE__ */ d("div", {
			style: {
				display: "flex",
				gap: 8,
				alignItems: "center",
				flexWrap: "wrap"
			},
			children: [/* @__PURE__ */ u(o, {
				onClick: () => void e.bot.checkForResults(e.appDir),
				disabled: !t || !e.appDir || Ac(n.checkins),
				children: "Check for Bot results"
			}), /* @__PURE__ */ d("span", { children: [
				n.ledger.length === 0 ? "No Bot check-in results in this dashboard yet." : `${n.ledger.length} Bot check-in result(s) for ${r} project(s) in this dashboard's ledger.`,
				i ? ` Last check: ${i.exists ? `${i.listed} listed, ${i.added} new` : "no check-in inbox on the Crew host yet"}${a > 0 ? `, ${a} skipped as invalid` : ""}${i.omitted > 0 ? `, ${i.omitted} older not listed` : ""}.` : n.ledger.length > 0 ? " Shown from the ledger cache; no listing has run on this load." : "",
				t ? e.appDir ? "" : ` ${kc}` : " The Gateway is not connected."
			] })]
		}), /* @__PURE__ */ u(jc, {
			run: e.bot.runs.checkins,
			s: n.checkins,
			title: "Bot check-in listing (read-only)"
		})]
	});
}
var Nc = {
	"not-loaded": {
		tone: "gray",
		symbol: "?",
		label: "Watch state not loaded"
	},
	watched: {
		tone: "green",
		symbol: "◉",
		label: "Watched by the Bot"
	},
	"opted-out": {
		tone: "slate",
		symbol: "○",
		label: "Opted out"
	},
	"not-registered": {
		tone: "gray",
		symbol: "–",
		label: "Not watched"
	}
};
function Pc({ name: e, path: t, checkins: r, disabled: i, onConfirm: a }) {
	let [s, c] = n(!1);
	return s ? /* @__PURE__ */ d("div", {
		role: "group",
		"aria-label": `Confirm delete of ${e}`,
		style: {
			display: "flex",
			gap: 8,
			alignItems: "center",
			flexWrap: "wrap",
			width: "100%"
		},
		children: [
			/* @__PURE__ */ d("span", {
				style: {
					fontSize: 13,
					color: W
				},
				children: [es(e, t, r), " Confirming starts the delete command, which still waits for your approval."]
			}),
			/* @__PURE__ */ d(o, {
				onClick: () => {
					c(!1), a();
				},
				children: ["Confirm delete of ", e]
			}),
			/* @__PURE__ */ u(o, {
				onClick: () => c(!1),
				children: "Cancel"
			})
		]
	}) : /* @__PURE__ */ u(o, {
		onClick: () => c(!0),
		disabled: i,
		children: "Delete…"
	});
}
function Fc({ bp: e, appDir: t, name: n, path: r }) {
	let i = Jo(r), a = Xo(e.state.watch, i), s = Nc[a.kind], c = Ac(e.state.watchRun), l = i ? e.state.ledger.filter((e) => e.projectKey === i).length : 0, f = ns(e.live, r);
	return /* @__PURE__ */ d("div", {
		"data-testid": "import-watch-row",
		style: {
			display: "flex",
			gap: 8,
			alignItems: "center",
			flexWrap: "wrap",
			padding: "8px 0",
			borderTop: `1px solid ${U}`
		},
		children: [
			/* @__PURE__ */ u("code", {
				style: {
					fontFamily: K,
					fontSize: 12,
					color: W
				},
				children: n
			}),
			/* @__PURE__ */ u(J, {
				tone: s.tone,
				symbol: s.symbol,
				title: a.label,
				children: s.label
			}),
			a.kind === "not-loaded" ? /* @__PURE__ */ u(o, {
				onClick: () => void e.bot.loadWatch(t),
				disabled: !t || c,
				children: "Load watch state"
			}) : i && (a.kind === "watched" || a.kind === "opted-out") && /* @__PURE__ */ u(o, {
				onClick: () => void e.bot.setWatched(t, i, a.kind === "opted-out"),
				disabled: !t || c,
				children: a.kind === "watched" ? "Opt out of Bot watch" : "Opt in to Bot watch"
			}),
			/* @__PURE__ */ u(Pc, {
				name: n,
				path: r,
				checkins: l,
				disabled: !t || f !== null || Ac(e.state.removeRun),
				onConfirm: () => void e.bot.remove(t, r)
			}),
			/* @__PURE__ */ d("span", {
				style: {
					fontSize: 12.5,
					color: G,
					flexBasis: "100%"
				},
				children: [a.label, f ? ` Delete is held back: ${f}` : ""]
			})
		]
	});
}
function Ic({ bp: e, appDir: t }) {
	let n = e.state, r = n.lastRemoval, i = r ? rs(r) : void 0;
	return /* @__PURE__ */ d(l, { children: [
		n.watchRun.request?.kind !== "watch-add" && /* @__PURE__ */ u(jc, {
			run: e.bot.runs.watch,
			s: n.watchRun,
			title: "Bot watch"
		}),
		/* @__PURE__ */ u(jc, {
			run: e.bot.runs.remove,
			s: n.removeRun,
			title: "Delete"
		}),
		r && i && /* @__PURE__ */ d("div", {
			"data-testid": "removal-notice",
			children: [/* @__PURE__ */ u($, {
				tone: i.tone,
				children: i.text
			}), r.watchError !== null && /* @__PURE__ */ u("div", {
				style: { marginTop: 8 },
				children: /* @__PURE__ */ u(o, {
					onClick: () => void e.bot.remove(t, r.path),
					disabled: !t || Ac(n.removeRun),
					children: "Retry the delete (drops the watch entry)"
				})
			})]
		})
	] });
}
function Lc({ bp: e, name: t, path: n }) {
	return /* @__PURE__ */ d(Y, {
		style: { marginBottom: 16 },
		children: [
			/* @__PURE__ */ u(X, { children: "Imported project: Bot watch and Delete" }),
			/* @__PURE__ */ u(Fc, {
				bp: e,
				appDir: e.appDir,
				name: t,
				path: n
			}),
			!e.appDir && /* @__PURE__ */ u(Z, { children: kc }),
			/* @__PURE__ */ u(Ic, {
				bp: e,
				appDir: e.appDir
			})
		]
	});
}
function Rc({ bp: e, recorded: t, loadWatchHere: n = !1 }) {
	let r = $o(e.state, t);
	if (!r || !t) return null;
	let i = e.state.watchRun;
	if (r.kind === "load-watch") {
		if (!n) return null;
		let a = Nc["not-loaded"];
		return /* @__PURE__ */ u("div", {
			"data-testid": "register-offer-not-loaded",
			style: { marginBottom: 16 },
			children: /* @__PURE__ */ d(Y, { children: [
				/* @__PURE__ */ u(X, { children: "Bot watch" }),
				/* @__PURE__ */ d("div", {
					style: {
						display: "flex",
						gap: 8,
						alignItems: "center",
						flexWrap: "wrap"
					},
					children: [
						/* @__PURE__ */ u("code", {
							style: {
								fontFamily: K,
								fontSize: 12,
								color: W
							},
							children: t.name
						}),
						/* @__PURE__ */ u(J, {
							tone: a.tone,
							symbol: a.symbol,
							title: r.label,
							children: a.label
						}),
						/* @__PURE__ */ u(o, {
							onClick: () => void e.bot.loadWatch(e.appDir),
							disabled: !e.appDir || Ac(i),
							children: "Load watch state"
						}),
						/* @__PURE__ */ u("span", {
							style: {
								fontSize: 12.5,
								color: G,
								flexBasis: "100%"
							},
							children: r.label
						})
					]
				}),
				!e.appDir && /* @__PURE__ */ u(Z, { children: kc }),
				i.request?.kind === "watch-list" && /* @__PURE__ */ u(jc, {
					run: e.bot.runs.watch,
					s: i,
					title: "Bot watch"
				})
			] })
		});
	}
	let a = r.offer, s = i.request?.kind === "watch-add" && i.request.path === a.path;
	return /* @__PURE__ */ u("div", {
		"data-testid": "register-offer",
		style: { marginBottom: 16 },
		children: /* @__PURE__ */ d(Y, {
			style: { borderColor: q.green.border },
			children: [
				/* @__PURE__ */ u(X, { children: "Bot watch" }),
				/* @__PURE__ */ d("p", {
					style: {
						margin: 0,
						fontSize: 14
					},
					children: [
						"Register ",
						t.name,
						" for the wall-doctor Bot's weekly read-only check-in? Its results then land here as Bot check-in entries. This grants no treatment rights; you can opt out or delete it later."
					]
				}),
				/* @__PURE__ */ d("div", {
					style: {
						display: "flex",
						gap: 8,
						marginTop: 10
					},
					children: [/* @__PURE__ */ u(o, {
						onClick: () => void e.bot.register(e.appDir, a.path, a.diagnosedAt),
						disabled: !e.appDir || Ac(i),
						children: "Register for Bot watch"
					}), /* @__PURE__ */ u(o, {
						onClick: () => e.bot.dismissOffer(a.path),
						disabled: s && Ac(i),
						children: "Not now"
					})]
				}),
				!e.appDir && /* @__PURE__ */ u(Z, { children: kc }),
				s && /* @__PURE__ */ u(jc, {
					run: e.bot.runs.watch,
					s: i,
					title: "Bot watch registration"
				})
			]
		})
	});
}
function zc({ rows: e }) {
	return /* @__PURE__ */ d("div", {
		"data-testid": "harness-observation-live",
		style: {
			margin: "0 0 12px",
			padding: "8px 12px",
			borderLeft: `3px solid ${U}`,
			fontSize: 13,
			lineHeight: 1.5
		},
		children: [
			/* @__PURE__ */ u(X, { children: "Harness observation (live)" }),
			e.map((e) => /* @__PURE__ */ d("div", {
				style: { margin: "4px 0 10px" },
				children: [
					/* @__PURE__ */ u("p", {
						style: { margin: 0 },
						children: e.rule
					}),
					/* @__PURE__ */ u("p", {
						style: { margin: 0 },
						children: e.frozen
					}),
					/* @__PURE__ */ d("p", {
						style: { margin: 0 },
						children: [
							e.evidence,
							" ",
							e.baseline,
							" ",
							e.post
						]
					}),
					/* @__PURE__ */ u("p", {
						style: { margin: 0 },
						children: /* @__PURE__ */ u("strong", { children: e.verdict })
					}),
					/* @__PURE__ */ u(Z, { children: e.model })
				]
			}, e.key)),
			/* @__PURE__ */ u(Z, { children: "Measured at each weekly Bot check-in against the baseline taken when the rule was frozen; a trend with evidence, not proof of cause. Counts come from a pattern count, which can miss cases." })
		]
	});
}
function Bc({ history: e, rules: t, live: n, currentId: r, onSelect: i }) {
	return e.length === 0 ? null : /* @__PURE__ */ d(Y, {
		style: { marginBottom: 16 },
		children: [
			/* @__PURE__ */ d(X, { children: [
				"Bot check-in history (",
				e.length,
				")"
			] }),
			t && /* @__PURE__ */ u("p", {
				"data-testid": "rules-since",
				style: {
					margin: "0 0 8px",
					fontSize: 13,
					lineHeight: 1.5
				},
				children: Ti(t)
			}),
			n && /* @__PURE__ */ u(zc, { rows: n }),
			/* @__PURE__ */ u("ul", {
				"data-testid": "checkin-history",
				style: {
					margin: 0,
					paddingLeft: 18,
					fontSize: 13,
					lineHeight: 2
				},
				children: e.map((e) => {
					let t = pt[e.diagnosis.verdictKey], n = `${e.diagnosis.generatedAt.slice(0, 10)} · ${t.symbol} ${t.label}`;
					return /* @__PURE__ */ u("li", { children: e.id === r ? /* @__PURE__ */ d("strong", { children: [n, " (shown)"] }) : /* @__PURE__ */ u(o, {
						onClick: () => i(e.id),
						children: n
					}) }, e.id);
				})
			}),
			/* @__PURE__ */ u(Z, { children: "Recorded by the Bot's weekly check-in, newest first. Each opens read-only." })
		]
	});
}
function Vc({ e }) {
	return /* @__PURE__ */ d("span", {
		"data-testid": "checkin-chip",
		style: {
			display: "inline-flex",
			alignItems: "center",
			gap: 6,
			padding: "2px 9px",
			borderRadius: 999,
			border: `1px solid ${q.slate.border}`,
			background: q.slate.bg,
			color: q.slate.fg,
			fontSize: 12,
			fontWeight: 700,
			whiteSpace: "nowrap"
		},
		children: [
			/* @__PURE__ */ u("span", {
				"aria-hidden": "true",
				children: "◷"
			}),
			"Bot check-in · weekly watch · ",
			e.diagnosis.generatedAt.slice(0, 10)
		]
	});
}
function Hc() {
	let e = _c(), [r] = n(() => e ? (t) => e.get(t) : null), [i, a] = n({ status: "checking" });
	return t(() => {
		let e = !0;
		return gi(r).then((t) => {
			e && a(t);
		}), () => {
			e = !1;
		};
	}, [r]), i;
}
function Uc({ label: e, path: t, children: n }) {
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
var Wc = "Wall Doctor checkout on the Crew host";
function Gc({ value: e, detection: t, onChange: n }) {
	let r = /* @__PURE__ */ u(xc, {
		label: Wc,
		placeholder: "/path/to/kiro-crew-aidlc-wall-doctor",
		value: e,
		onChange: n
	});
	return t.status === "found" && e.trim() === t.path ? /* @__PURE__ */ d(Uc, {
		label: Wc,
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
var Kc = "Copy directory (empty or new; treatments run only here)";
function qc({ bound: e, override: t, view: n, onChange: r }) {
	return e ? /* @__PURE__ */ u(Uc, {
		label: Kc,
		path: e,
		children: /* @__PURE__ */ u(Z, {
			style: { marginTop: 4 },
			children: "This session's copy directory."
		})
	}) : t || !n.ok ? /* @__PURE__ */ d("div", { children: [/* @__PURE__ */ u(xc, {
		label: Kc,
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
	})] }) : /* @__PURE__ */ u(Uc, {
		label: Kc,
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
						ei
					]
				}),
				" ",
				"(home directory from ",
				$r[n.home.source],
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
function Jc({ state: e, live: r, imp: i, bot: a }) {
	let [s] = n(() => at(Q())), [c, l] = n(() => ({
		...e.config ?? s.load() ?? {
			appDir: "",
			target: "",
			copyDir: ""
		},
		copyDir: ""
	}));
	t(() => {
		s.save({
			...c,
			copyDir: ""
		});
	}, [s, c]);
	let [f, p] = n(e.config);
	e.config !== f && (p(e.config), e.config && l({
		...e.config,
		copyDir: ""
	}));
	let [m, h] = n(() => ti(/* @__PURE__ */ new Date())), [g, _] = n(e.phase);
	e.phase !== g && (_(e.phase), e.phase === "idle" && h(ti(/* @__PURE__ */ new Date())));
	let v = Hc(), [y, ee] = n(v);
	v !== y && (ee(v), v.status === "found" && !c.appDir.trim() && l((e) => ({
		...e,
		appDir: v.path
	})));
	let [b] = n(() => pi(Q())), [x, S] = n(() => b.load()), C = i?.live, te = i?.picker;
	t(() => {
		if (!C) return;
		let e = C.getState().imported?.path;
		return C.subscribe(() => {
			let t = C.getState(), n = t.imported?.path;
			n && n !== e && (e = n, l((e) => ({
				...e,
				target: n
			})), t.list ? te?.adopt(t.list) : t.appDir && te?.start(t.appDir));
		});
	}, [C, te]);
	let ne = Qr(i?.pickerState.list?.area ?? i?.state.imported?.area, c.appDir), re = ri(c.target, ne, m), ie = e.phase === "idle" ? void 0 : e.config, w = ie ?? {
		appDir: c.appDir.trim(),
		target: c.target.trim(),
		copyDir: ii(c.copyDir, re)
	}, ae = ci({
		imported: i ? Hn(i.pickerState.list, "").options : [],
		appDir: c.appDir,
		recent: x
	}), T = xe(w), oe = w.appDir && w.target && w.copyDir, se = Xe[M(e).status];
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
						tone: se.tone,
						children: se.label
					}),
					/* @__PURE__ */ u(X, { children: "Live treatment (Kiro Crew)" })
				]
			}),
			/* @__PURE__ */ d(Z, { children: [
				"Starts a session run by the ",
				M(e).operator,
				". It diagnoses the patient read-only, prints the adoption diagnosis, and proposes treatments. Every command it wants to run waits here for your decision. Approved treatments run only in the copy directory. The Gateway approval mode must be interactive; this page does not change it."
			] }),
			/* @__PURE__ */ d("div", {
				style: {
					display: "grid",
					gap: 10,
					marginTop: 12
				},
				children: [
					/* @__PURE__ */ u(Gc, {
						value: c.appDir,
						detection: v,
						onChange: (e) => l((t) => ({
							...t,
							appDir: e
						}))
					}),
					/* @__PURE__ */ u(xc, {
						label: "Patient repo (read-only, never modified)",
						placeholder: "/path/to/dead-memo-cli",
						value: c.target,
						onChange: (e) => l({
							...c,
							target: e
						})
					}),
					/* @__PURE__ */ u(Ec, {
						candidates: ae,
						target: c.target,
						onPick: (e) => l((t) => ({
							...t,
							target: e
						}))
					}),
					i && /* @__PURE__ */ u(Dc, {
						imp: i,
						appDir: c.appDir,
						bot: a
					}),
					i && /* @__PURE__ */ u(Oc, {
						imp: i,
						appDir: c.appDir
					}),
					/* @__PURE__ */ u(qc, {
						bound: ie?.copyDir,
						override: c.copyDir,
						view: re,
						onChange: (e) => l((t) => ({
							...t,
							copyDir: e
						}))
					})
				]
			}),
			oe && T.length > 0 && /* @__PURE__ */ u($, {
				tone: "red",
				children: T.join(". ")
			}),
			/* @__PURE__ */ d("div", {
				style: { marginTop: 12 },
				children: [/* @__PURE__ */ u(o, {
					onClick: () => {
						S(b.add(w.target)), r.start(w);
					},
					disabled: !oe || T.length > 0 || e.phase !== "idle",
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
				}) : e.pending.map((t) => /* @__PURE__ */ u(Cc, {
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
function Yc({ d: e, reason: t }) {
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
function Xc({ lt: e }) {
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
	}) : /* @__PURE__ */ u(Jc, {
		state: t,
		live: e.live,
		imp: e.imp,
		bot: e.bot
	});
}
function Zc({ d: e, lt: t }) {
	let n = e.treatment;
	return /* @__PURE__ */ d(rc, {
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
							title: Ss(e.id, e.name),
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
			n && t?.state.connection === "unavailable" && /* @__PURE__ */ u(Yc, {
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
function Qc() {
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
		children: [mt.map((e) => /* @__PURE__ */ d("div", {
			style: {
				display: "flex",
				gap: 10,
				alignItems: "center",
				flexWrap: "wrap"
			},
			children: [/* @__PURE__ */ u(Qs, { trust: e }), /* @__PURE__ */ u("span", {
				style: { color: G },
				children: A[e].meaning
			})]
		}, e)), /* @__PURE__ */ d("div", {
			style: {
				display: "flex",
				gap: 10,
				alignItems: "center",
				flexWrap: "wrap"
			},
			children: [/* @__PURE__ */ u($c, {}), /* @__PURE__ */ u("span", {
				style: { color: G },
				children: kt.meaning
			})]
		})]
	});
}
function $c() {
	return /* @__PURE__ */ u("span", {
		"data-source": "reference",
		title: kt.meaning,
		style: {
			fontSize: 12,
			fontWeight: 600,
			color: G
		},
		children: kt.label
	});
}
function el({ source: e }) {
	return e === "reference" ? /* @__PURE__ */ u($c, {}) : /* @__PURE__ */ u(Qs, { trust: e });
}
function tl({ row: e }) {
	if (!e.direction) return /* @__PURE__ */ u("span", {
		style: { color: G },
		children: e.delta
	});
	let t = q[Tt[e.direction]];
	return /* @__PURE__ */ d("span", {
		"data-direction": e.direction,
		style: { color: t.fg },
		children: [
			/* @__PURE__ */ d("span", {
				"aria-hidden": "true",
				children: [Dt[e.direction], " "]
			}),
			e.delta && /* @__PURE__ */ d("span", {
				className: "wd-num",
				children: [e.delta, " "]
			}),
			Et[e.direction]
		]
	});
}
function nl({ row: e, reasons: t }) {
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
function rl({ rows: e }) {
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
			] }) }), /* @__PURE__ */ u("tbody", { children: At.flatMap((t) => {
				let n = e.filter((e) => e.group === t);
				return n.length === 0 ? [] : [/* @__PURE__ */ u("tr", {
					className: "wd-group",
					children: /* @__PURE__ */ u("td", {
						colSpan: 6,
						children: jt[t]
					})
				}, `g-${t}`), ...n.flatMap((e) => [/* @__PURE__ */ d("tr", {
					"data-source": e.source,
					children: [
						/* @__PURE__ */ u("th", {
							scope: "row",
							children: e.metric
						}),
						/* @__PURE__ */ u("td", { children: /* @__PURE__ */ u(el, { source: e.source }) }),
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
							children: /* @__PURE__ */ u(tl, { row: e })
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
						children: /* @__PURE__ */ u(nl, {
							row: e,
							reasons: e.reasons
						})
					})
				}, `${e.key}-reasons`)] : []])];
			}) })]
		})
	});
}
function il({ r: e }) {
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
			children: [/* @__PURE__ */ u(Qs, { trust: "live" }), /* @__PURE__ */ u(J, {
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
function al({ r: e }) {
	let t = e.result;
	return /* @__PURE__ */ d(Y, {
		style: {
			marginBottom: 14,
			borderStyle: "dashed",
			background: "transparent",
			boxShadow: "none"
		},
		children: [/* @__PURE__ */ u(Qs, { trust: "relayed" }), /* @__PURE__ */ d(Z, { children: [
			"The agent's reply contains a result line for the run you approved (",
			t.applied.join(", ") || "no treatments applied",
			"), but the command's own output was not found in the session history. Its values are not shown here because nothing measured them. Check the session transcript."
		] })]
	});
}
function ol({ d: e, live: t, relayed: n }) {
	let r = e.treatment, i = r?.after, a = Nt(e, t, n);
	return /* @__PURE__ */ d(rc, {
		n: 4,
		icon: "result",
		title: "Did it work?",
		hint: "Before | After | Δ for each value, with its source. ▲ improved, ▼ worse, ◆ changed with no clear direction, = unchanged.",
		children: [
			/* @__PURE__ */ u(Qc, {}),
			t && /* @__PURE__ */ u(il, { r: t }),
			!t && n && /* @__PURE__ */ u(al, { r: n }),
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
							/* @__PURE__ */ u(Qs, { trust: "recorded" }),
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
			a.length > 0 && /* @__PURE__ */ u(rl, { rows: a }),
			r && i && /* @__PURE__ */ u(Z, { children: "Inside the treatment record, the build and test exit codes and, when shown, the adoption verdict and barrier counts are pairs from the same run (pristine copy → treated copy). The adoption verdict comes from the same evaluation as npm run evaluate, re-run on each copy; it is shown even when it did not change, with the reasons the evaluation gives. Barrier counts come from re-running the static diagnosis on the treated copy: they are provisional, and AI-DLC itself was not run. A kind is listed when it is non-zero on either side, and a lower count is better. A barrier that needs a human decision (such as C3) can also drop, because the tech.md rewrite removed the lines it pointed at. That is a static result, not a decision someone made: the treatment report lists the superseded and deleted lines to review. The legacy rows compare the current untreated diagnosis with the recorded outcome. Axes not listed were not re-measured. Exit codes: 0 is success, so a lower code is better." })
		]
	});
}
function sl({ axis: e, score: t }) {
	let n = Bt(t), r = h[e];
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
				"aria-label": zt(r, t),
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
					background: Xs[n === "green" || n === "yellow" || n === "red" ? n : "gray"]
				} })
			}),
			t === null && /* @__PURE__ */ u(Z, {
				style: { fontSize: 12 },
				children: Ws
			})
		]
	});
}
function cl({ d: e }) {
	return /* @__PURE__ */ d(rc, {
		n: 5,
		icon: "ref",
		title: "Reference: legacy scores",
		hint: "Earlier 5-axis score and verdict ('dead project revival' premise). For reference only; the adoption verdict above is the primary judgment.",
		children: [
			/* @__PURE__ */ u("div", {
				className: "wd-grid",
				style: { gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))" },
				children: m.map((t) => /* @__PURE__ */ u(sl, {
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
						/* @__PURE__ */ u(ic, {
							value: e.counts.death,
							label: "death cause"
						}),
						/* @__PURE__ */ u(ic, {
							value: e.counts.sign,
							label: "sign"
						}),
						/* @__PURE__ */ u(ic, {
							value: e.counts.info,
							label: "info"
						}),
						/* @__PURE__ */ u(ic, {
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
									title: xs(e.id),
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
									title: xs(e.id),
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
function ll({ onDiscard: e }) {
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
function ul({ s: e }) {
	let [t, r] = n(""), i = async () => {
		try {
			await navigator.clipboard.writeText(bn(e)), r("Copied as Markdown.");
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
						let t = URL.createObjectURL(new Blob([bn(e)], { type: "text/markdown;charset=utf-8" })), n = document.createElement("a");
						n.href = t, n.download = xn(e), n.click(), setTimeout(() => URL.revokeObjectURL(t), 0), r(`Downloaded ${n.download}.`);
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
function dl({ v: e }) {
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
function fl({ v: e, lt: t, origin: n }) {
	let r = e.diagnosis;
	if (!r) return null;
	let i = Gt(r), a = pt[r.verdictKey], o = ht(i), s = Wt(r);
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
					n ? n.heading : "Live adoption verdict for",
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
					n ? n.chip : /* @__PURE__ */ u(dl, { v: e }),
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
							r.baseline.version,
							" / Target harness:",
							" ",
							r.baseline.harness
						]
					}),
					r.provisional && /* @__PURE__ */ u(ec, {})
				]
			}),
			/* @__PURE__ */ d("div", {
				className: "wd-hero-grid",
				children: [
					/* @__PURE__ */ u(c, {
						className: "wd-verdict",
						"data-tone": a.tone,
						label: "Adoption verdict",
						value: `${a.symbol} ${a.label}`,
						colorClass: Ys[a.tone],
						title: a.blurb
					}),
					/* @__PURE__ */ u(c, {
						label: "Barriers blocking adoption",
						value: r.counts.total,
						colorClass: r.counts.total > 0 ? Ys.yellow : void 0
					}),
					/* @__PURE__ */ u(c, {
						label: "Auto-fixable",
						value: r.counts.auto
					}),
					/* @__PURE__ */ u(c, {
						label: "Need human work",
						value: r.counts.human
					})
				]
			}),
			/* @__PURE__ */ d(Y, {
				style: { marginTop: 12 },
				children: [
					/* @__PURE__ */ d(X, { children: [
						"Decided by (",
						o.length,
						o.length === 1 ? " item" : " items",
						")"
					] }),
					o.length === 0 ? /* @__PURE__ */ u("p", {
						style: {
							margin: 0,
							fontSize: 14
						},
						children: "No blocking barriers and nothing target-specific unconfirmed."
					}) : /* @__PURE__ */ u("ol", {
						className: "wd-drivers",
						children: o.map((e) => e.kind === "barrier" ? /* @__PURE__ */ d("li", { children: [
							/* @__PURE__ */ u(J, {
								tone: "slate",
								children: e.id
							}),
							/* @__PURE__ */ u(J, {
								tone: j[e.remediation].tone,
								children: j[e.remediation].label
							}),
							/* @__PURE__ */ u("span", { children: e.title })
						] }, e.key) : /* @__PURE__ */ d("li", { children: [/* @__PURE__ */ u(J, {
							tone: "gray",
							symbol: "?",
							children: "target-specific unconfirmed"
						}), /* @__PURE__ */ u("span", { children: e.title })] }, e.key))
					}),
					/* @__PURE__ */ u(Z, { children: a.blurb }),
					/* @__PURE__ */ u(Z, { children: "Provisional: static evaluation only. Nothing in the target was built, tested or run to reach this verdict." }),
					/* @__PURE__ */ u("p", {
						"data-testid": "live-provenance",
						style: {
							fontSize: 12.5,
							color: G,
							margin: "12px 0 0",
							fontFamily: K
						},
						children: n ? n.provenance : /* @__PURE__ */ d(l, { children: [
							"Run by the ",
							e.operator,
							" · read from the treat command's own output · diagnosed ",
							r.generatedAt,
							t.state.slot ? ` · session ${t.state.slot}` : ""
						] })
					}),
					r.aidlc.present ? /* @__PURE__ */ d(Z, { children: ["AI-DLC found in target: ", r.aidlc.versions.join(", ")] }) : /* @__PURE__ */ u(Z, { children: "No AI-DLC install found in the target." }),
					/* @__PURE__ */ d("details", {
						style: { marginTop: 12 },
						children: [/* @__PURE__ */ u("summary", { children: "Why this verdict (engine reasons, as printed)" }), /* @__PURE__ */ u("ul", {
							style: {
								fontSize: 13,
								color: W,
								lineHeight: 1.6,
								paddingLeft: 18
							},
							children: r.verdictReasons.map((e) => /* @__PURE__ */ u("li", { children: e }, e))
						})]
					})
				]
			})
		]
	}), /* @__PURE__ */ d(rc, {
		n: 1,
		icon: "barrier",
		title: "What blocks adoption?",
		hint: "Barriers from the live diagnosis, by check id and by who can fix them.",
		children: [
			/* @__PURE__ */ d(Y, { children: [/* @__PURE__ */ u(X, { children: "Barriers by kind" }), s.length === 0 ? /* @__PURE__ */ u("p", {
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
				] }) }), /* @__PURE__ */ u("tbody", { children: s.map((e) => /* @__PURE__ */ d("tr", { children: [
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
				children: r.barriers.map((e) => /* @__PURE__ */ d(Y, { children: [/* @__PURE__ */ d("div", {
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
							tone: j[e.remediation].tone,
							children: j[e.remediation].label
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
function pl({ lt: e }) {
	let t = M(e.state), n = e.state;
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
					children: [/* @__PURE__ */ u(ul, { s: n }), /* @__PURE__ */ u(ll, { onDiscard: () => e.live.discard() })]
				})]
			}),
			e.bot && /* @__PURE__ */ u(Rc, {
				bp: e.bot,
				recorded: xi(n)[0],
				loadWatchHere: !0
			}),
			/* @__PURE__ */ u(fl, {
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
			/* @__PURE__ */ d(rc, {
				n: t.diagnosis ? 2 : 1,
				icon: "try",
				title: "Live session",
				hint: "Start the session, follow its approvals, and see the measured result.",
				children: [
					/* @__PURE__ */ u(Xc, { lt: e }),
					n.live && /* @__PURE__ */ u(il, { r: n.live }),
					!n.live && n.relayed && /* @__PURE__ */ u(al, { r: n.relayed })
				]
			})
		]
	});
}
function ml({ e }) {
	let t = Jt(e);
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
					/* @__PURE__ */ u(Qs, { trust: "recorded" }),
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
function hl({ experiments: e }) {
	return /* @__PURE__ */ d(rc, {
		n: 6,
		icon: "observe",
		title: "Harness observation (recorded experiment)",
		hint: "A rule frozen into a project's harness, the code generated afterwards measured against it by a deterministic checker, and the recorded outcome. Static: recorded outside the app, not run here, and the same for every dataset.",
		children: [
			e.map((e) => /* @__PURE__ */ u(ml, { e }, e.experimentId)),
			/* @__PURE__ */ u(Z, { children: "Live counterpart: a rule frozen on a watched live checkout is measured at each weekly Bot check-in and judged in the \"Harness observation (live)\" block of that project's Bot check-in view." }),
			/* @__PURE__ */ u(Z, { children: "Future work, not in this slice: repeated observation of the rule over time, probe tasks that exercise the rule on purpose, and sampled agent evaluation. This section shows one recorded experiment; it runs nothing." })
		]
	});
}
function gl({ d: e, live: t, relayed: r }) {
	let [i, a] = n(""), s = () => vn(e, {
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
						i.href = n, i.download = Sn(e, {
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
function _l({ options: e, value: t, onSelect: n }) {
	let r = e.filter((e) => e.group === "dataset"), i = e.filter((e) => e.group === "import"), a = e.filter((e) => e.group === "checkin"), o = (e) => /* @__PURE__ */ u("option", {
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
			border: `1px solid ${Ks}`,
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
				children: r.map(o)
			}),
			i.length > 0 && /* @__PURE__ */ u("optgroup", {
				label: "Imported projects",
				children: i.map(o)
			}),
			a.length > 0 && /* @__PURE__ */ u("optgroup", {
				label: "Bot check-ins",
				children: a.map(o)
			})
		]
	});
}
function vl({ entry: e, history: t, rules: n, live: r, lt: i, onSelect: a }) {
	let o = e.diagnosis, s = {
		...M(i.state),
		targetName: o.targetName,
		targetPath: o.target,
		diagnosis: o
	};
	return /* @__PURE__ */ d("div", {
		"data-testid": "recorded-checkin",
		children: [
			/* @__PURE__ */ d(Z, {
				style: { margin: "0 0 16px" },
				children: [
					"Recorded result: ",
					wi(e),
					". The wall-doctor Bot's weekly check-in diagnosed ",
					o.targetName,
					" read-only and wrote this record to the check-in inbox on the Crew host; this dashboard adopted it from a listing. It did not come from a panel session. Read-only here."
				]
			}),
			/* @__PURE__ */ u(Bc, {
				history: t,
				rules: n,
				live: r,
				currentId: e.id,
				onSelect: a
			}),
			/* @__PURE__ */ u(fl, {
				v: s,
				lt: i,
				origin: {
					heading: "Bot check-in adoption verdict for",
					chip: /* @__PURE__ */ u(Vc, { e }),
					provenance: `Recorded by the wall-doctor Bot's weekly check-in (source: ${e.source}), not a panel session · project key ${e.projectKey} · diagnosed ${o.generatedAt} · recorded ${e.recordedAt}`
				}
			})
		]
	});
}
function yl({ r: e, lt: t, bp: n, onSelect: r }) {
	let i = {
		...M(t.state),
		targetName: e.name,
		targetPath: e.path,
		diagnosis: e.diagnosis
	}, a = Jo(e.path), o = Ci(n.state.ledger).find((e) => e[0].projectKey === a) ?? [];
	return /* @__PURE__ */ d("div", {
		"data-testid": "recorded-import",
		children: [
			/* @__PURE__ */ d(Z, {
				style: { margin: "0 0 16px" },
				children: [
					"Recorded result: the adopted Live session diagnosis of the imported project ",
					e.name,
					". Read-only here. Run a new diagnosis or a treatment from the Live session button; Discard there removes this record."
				]
			}),
			/* @__PURE__ */ u(Rc, {
				bp: n,
				recorded: e
			}),
			/* @__PURE__ */ u(Bc, {
				history: o,
				rules: Ji(n.state.rules, a),
				live: Ea(n.state.experiments, a),
				onSelect: r
			}),
			/* @__PURE__ */ u(fl, {
				v: i,
				lt: t
			}),
			/* @__PURE__ */ u(Lc, {
				bp: n,
				name: e.name,
				path: e.path
			})
		]
	});
}
function bl(e, t, n) {
	return e.config?.appDir || t?.appDir.trim() || (n.status === "found" ? n.path : "");
}
function xl() {
	let [e, r] = n(f[0].id), i = vc(), a = yc(i.bot), c = i.state.ledger, m = M(a.state), h = Di(e, f, a.state, c), g = h.kind === "live", _ = h.kind === "dataset" ? h.dataset : f[0], v = bc(), y = Hc(), [ee] = n(() => at(Q())), b = {
		...i,
		appDir: bl(a.state, ee.load(), y),
		live: a.state
	}, x = i.state.lastRemoval, S = v.picker, C = a.live;
	t(() => {
		if (!x) return;
		let e = ts(x, S.getState().list, C.getState().config?.target);
		e.list && S.adopt(e.list), e.discardLive && C.discard();
	}, [
		x,
		S,
		C
	]);
	let [te, ne] = n(null), re = ac(te), [ie] = n(() => Es(Q())), [w, ae] = n(() => ie.load()), T = w === "halloween";
	return /* @__PURE__ */ d("div", {
		className: "wd-root",
		"data-wd-theme": T ? "halloween" : void 0,
		children: [
			/* @__PURE__ */ u("style", { children: Zs }),
			/* @__PURE__ */ u("style", { children: Rs }),
			/* @__PURE__ */ d("div", {
				className: "wd-header",
				children: [
					T && /* @__PURE__ */ u(Us, {}),
					/* @__PURE__ */ u(s, {
						title: T ? /* @__PURE__ */ u(Vs, { children: "AI-DLC Wall Doctor" }) : "AI-DLC Wall Doctor",
						subtitle: h.kind === "live" ? `Live session${m.targetName ? ` on ${m.targetName}` : ""}: barriers, approvals, treatment.` : h.kind === "import" ? `Recorded result for ${h.entry.name}: barriers from its Live session diagnosis.` : h.kind === "checkin" ? `Bot check-in for ${h.entry.diagnosis.targetName}: barriers from the Bot's weekly check-in.` : `Can ${_.targetName} adopt AI-DLC? Barriers, assets, treatment.`
					}),
					/* @__PURE__ */ d("div", {
						className: "wd-picker-row",
						style: {
							display: "flex",
							gap: 8,
							flexWrap: "wrap",
							alignItems: "center"
						},
						children: [/* @__PURE__ */ d("div", {
							style: {
								display: "flex",
								gap: 8,
								flexWrap: "wrap",
								alignItems: "center"
							},
							role: "group",
							"aria-label": "Dataset",
							children: [/* @__PURE__ */ u(_l, {
								options: Ei(f, a.state, c),
								value: Oi(h),
								onSelect: r
							}), /* @__PURE__ */ u(o, {
								onClick: () => r(Ut),
								disabled: g,
								children: m.tabLabel
							})]
						}), /* @__PURE__ */ u(zs, {
							theme: w,
							onChange: (e) => {
								ae(e), ie.save(e);
							}
						})]
					})
				]
			}),
			/* @__PURE__ */ d("div", {
				className: "px-6 pb-8 overflow-y-auto flex-1 min-h-0",
				style: { maxWidth: 1100 },
				children: [/* @__PURE__ */ u(Mc, {
					bp: b,
					connected: a.state.connection === "connected"
				}), h.kind === "live" ? /* @__PURE__ */ u(pl, { lt: {
					...a,
					imp: v,
					bot: b
				} }) : h.kind === "import" ? /* @__PURE__ */ u(yl, {
					r: h.entry,
					lt: a,
					bp: b,
					onSelect: r
				}, h.entry.id) : h.kind === "checkin" ? /* @__PURE__ */ u(vl, {
					entry: h.entry,
					history: h.history,
					rules: Ji(i.state.rules, h.entry.projectKey),
					live: Ea(i.state.experiments, h.entry.projectKey),
					lt: a,
					onSelect: r
				}, h.entry.id) : /* @__PURE__ */ d(l, { children: [
					/* @__PURE__ */ u(oc, {
						d: _,
						visible: re
					}),
					/* @__PURE__ */ d("div", { children: [
						/* @__PURE__ */ u(gl, { d: _ }),
						/* @__PURE__ */ u(sc, {
							d: _,
							onCards: ne
						}),
						/* @__PURE__ */ u(uc, {
							d: _,
							live: []
						}),
						/* @__PURE__ */ u(pc, { d: _ }),
						/* @__PURE__ */ u(gc, { d: _ }),
						/* @__PURE__ */ u(Zc, {
							d: _,
							lt: a
						}),
						/* @__PURE__ */ u(ol, { d: _ }),
						/* @__PURE__ */ u(cl, { d: _ })
					] }, _.id),
					/* @__PURE__ */ u(hl, { experiments: p })
				] })]
			})
		]
	});
}
export { xl as default };
