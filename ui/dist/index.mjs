import { useCallback as e, useEffect as t, useState as n, useSyncExternalStore as r } from "react";
import { useAppApi as i, useAppEvents as a } from "@kirocrew/app-sdk";
import { Btn as o, PageHeader as s, StatCard as c } from "@kirocrew/app-sdk/ui";
import { Fragment as l, jsx as u, jsxs as d } from "react/jsx-runtime";
// ui/src/data/dashboard-data.ts
var f = [
	{
		id: "dead-memo-cli",
		measurement: {
			generatedAt: "2026-12-03",
			engineCommit: "eeac475",
			targetCommit: "b59c49a"
		},
		tabLabel: "dead-memo-cli (demo)",
		targetName: "dead-memo-cli",
		meta: [
			"Demo fixture",
			"Diagnosis: untreated",
			"1 spec",
			"Last commit: 2026-11-10",
			"Diagnosed read-only on 2026-12-03"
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
				title: "エージェント定義 1 件はすべて parse できた（JSON 1・Markdown front matter 0）",
				meaning: "エージェント定義がJSONとして壊れていると、そのエージェントは読み込まれず自動化が止まる。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/agents/reviewer.json",
					note: "parse OK（.kiro/agents 直下・JSON）"
				}],
				detail: "エージェント定義の発見 1 件（.kiro/agents 直下 1・サブディレクトリ 0・Crew app 0 / JSON 1・Markdown 0）。H1 の検査: parse できた 1 / 発見 1 件（parse できない 0・検査できない 0）。JSON は本体を、Markdown は front matter を YAML として読む（本文は system prompt なので検査しない）。"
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
				detail: "Kiro CLI v3 の自動変換が警告を残しうるパターン（それ自体は欠陥ではない）。エージェント定義の発見 1 件（.kiro/agents 直下 1・サブディレクトリ 0・Crew app 0 / JSON 1・Markdown 0）。H2 の検査: 1 / 発見 1 件（parse できない・検査できない・オブジェクトでない定義 0 件は対象外）。JSON 定義 1 件には変換パターン（allowedTools の web_*・useLegacyMcpJson・v2 形式のトップレベルキー）を、Markdown 定義 0 件には front matter の CLI 2.x legacy フィールド（allowedTools / toolsSettings / useLegacyMcpJson）の有無を当てた。自動アップグレードが走査するのは .kiro/agents 直下の *.json だけ。"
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
				detail: "Kiro CLI v3 の自動変換が警告を残しうるパターン（それ自体は欠陥ではない）。エージェント定義の発見 1 件（.kiro/agents 直下 1・サブディレクトリ 0・Crew app 0 / JSON 1・Markdown 0）。H2 の検査: 1 / 発見 1 件（parse できない・検査できない・オブジェクトでない定義 0 件は対象外）。JSON 定義 1 件には変換パターン（allowedTools の web_*・useLegacyMcpJson・v2 形式のトップレベルキー）を、Markdown 定義 0 件には front matter の CLI 2.x legacy フィールド（allowedTools / toolsSettings / useLegacyMcpJson）の有無を当てた。自動アップグレードが走査するのは .kiro/agents 直下の *.json だけ。"
			},
			{
				axis: "harness",
				id: "H2",
				severity: "info",
				title: "v2形式のトップレベルキー（allowedTools）あり — 自動変換で警告が出る可能性が高い",
				meaning: "Kiro CLI v3 の自動変換で写せないキー/値は、変換後に警告や機能欠落を残し、手動の再設定が必要になる。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/agents/reviewer.json",
					value: "top-level key \"allowedTools\""
				}],
				detail: "欠陥と断定するものではなく、Kiro CLI v3 の自動変換が警告を残しうるパターン（それ自体は欠陥ではない）。エージェント定義の発見 1 件（.kiro/agents 直下 1・サブディレクトリ 0・Crew app 0 / JSON 1・Markdown 0）。H2 の検査: 1 / 発見 1 件（parse できない・検査できない・オブジェクトでない定義 0 件は対象外）。JSON 定義 1 件には変換パターン（allowedTools の web_*・useLegacyMcpJson・v2 形式のトップレベルキー）を、Markdown 定義 0 件には front matter の CLI 2.x legacy フィールド（allowedTools / toolsSettings / useLegacyMcpJson）の有無を当てた。自動アップグレードが走査するのは .kiro/agents 直下の *.json だけ。"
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
				detail: "PATH上のグローバルコマンドの可能性があるが、リポジトリ内にも無く、よく知られたランタイムでもない。エージェント定義の発見 1 件（.kiro/agents 直下 1・サブディレクトリ 0・Crew app 0 / JSON 1・Markdown 0）。H4 の検査: .kiro/settings の JSON 1 件と、mcpServers を宣言するエージェント定義 1 件（parse できた定義 1 / 発見 1 件のうち）の MCP server 1 件。エージェント定義の command も設定と同じ規則で探す（Crew app の定義の相対パスは app root からの相対として探す）。"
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
				detail: "空の deny 配列/オブジェクトは未定義として扱う。エージェント定義の発見 1 件（.kiro/agents 直下 1・サブディレクトリ 0・Crew app 0 / JSON 1・Markdown 0）。H5 の検査: parse できたエージェント定義 1 / 発見 1 件（JSON は本体、Markdown は front matter）と .kiro/settings の JSON 1 件。名前に deny を含むキーと permissions の effect: deny を数える。"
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
			generatedAt: "2026-12-03",
			engineCommit: "eeac475",
			targetCommit: "recorded commit (kept in the maintainer's local audit records)"
		},
		tabLabel: "Third-party dataset A",
		targetName: "Third-party dataset A",
		meta: [
			"1 spec",
			"Last commit: 2026-04-05",
			"Diagnosed read-only on 2026-12-03"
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
				title: "エージェント定義（.kiro/agents/**/*.json・*.md、app.json の agents）が無く判定できない",
				meaning: "エージェント定義がJSONとして壊れていると、そのエージェントは読み込まれず自動化が止まる。",
				scoring: "scored",
				evidence: [{ file: ".kiro/agents" }],
				detail: "エージェント定義の発見 0 件（.kiro/agents 直下 0・サブディレクトリ 0・Crew app 0 / JSON 0・Markdown 0）。H1 の検査: parse できた 0 / 発見 0 件（parse できない 0・検査できない 0）。JSON は本体を、Markdown は front matter を YAML として読む（本文は system prompt なので検査しない）。"
			},
			{
				axis: "harness",
				id: "H2",
				severity: "no-material",
				title: "parse可能なエージェント定義が無く変換パターンを判定できない",
				meaning: "Kiro CLI v3 の自動変換で写せないキー/値は、変換後に警告や機能欠落を残し、手動の再設定が必要になる。",
				scoring: "scored",
				evidence: [{ file: ".kiro/agents" }],
				detail: "エージェント定義の発見 0 件（.kiro/agents 直下 0・サブディレクトリ 0・Crew app 0 / JSON 0・Markdown 0）。H2 の検査: 0 / 発見 0 件（parse できない・検査できない・オブジェクトでない定義 0 件は対象外）。JSON 定義 0 件には変換パターン（allowedTools の web_*・useLegacyMcpJson・v2 形式のトップレベルキー）を、Markdown 定義 0 件には front matter の CLI 2.x legacy フィールド（allowedTools / toolsSettings / useLegacyMcpJson）の有無を当てた。自動アップグレードが走査するのは .kiro/agents 直下の *.json だけ。"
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
				}],
				detail: "エージェント定義の発見 0 件（.kiro/agents 直下 0・サブディレクトリ 0・Crew app 0 / JSON 0・Markdown 0）。H4 の検査: .kiro/settings の JSON 1 件と、mcpServers を宣言するエージェント定義 0 件（parse できた定義 0 / 発見 0 件のうち）の MCP server 3 件。エージェント定義の command も設定と同じ規則で探す（Crew app の定義の相対パスは app root からの相対として探す）。"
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
				detail: "空の deny 配列/オブジェクトは未定義として扱う。エージェント定義の発見 0 件（.kiro/agents 直下 0・サブディレクトリ 0・Crew app 0 / JSON 0・Markdown 0）。H5 の検査: parse できたエージェント定義 0 / 発見 0 件（JSON は本体、Markdown は front matter）と .kiro/settings の JSON 1 件。名前に deny を含むキーと permissions の effect: deny を数える。"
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
			generatedAt: "2026-12-03",
			engineCommit: "eeac475",
			targetCommit: "recorded commit (kept in the maintainer's local audit records)"
		},
		tabLabel: "Third-party dataset B",
		targetName: "Third-party dataset B",
		meta: [
			"Active control repository",
			"28 specs",
			"Last commit: 2026-11-01",
			"Diagnosed read-only on 2026-12-03"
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
				title: "エージェント定義（.kiro/agents/**/*.json・*.md、app.json の agents）が無く判定できない",
				meaning: "エージェント定義がJSONとして壊れていると、そのエージェントは読み込まれず自動化が止まる。",
				scoring: "scored",
				evidence: [{ file: ".kiro/agents" }],
				detail: "エージェント定義の発見 0 件（.kiro/agents 直下 0・サブディレクトリ 0・Crew app 0 / JSON 0・Markdown 0）。H1 の検査: parse できた 0 / 発見 0 件（parse できない 0・検査できない 0）。JSON は本体を、Markdown は front matter を YAML として読む（本文は system prompt なので検査しない）。"
			},
			{
				axis: "harness",
				id: "H2",
				severity: "no-material",
				title: "parse可能なエージェント定義が無く変換パターンを判定できない",
				meaning: "Kiro CLI v3 の自動変換で写せないキー/値は、変換後に警告や機能欠落を残し、手動の再設定が必要になる。",
				scoring: "scored",
				evidence: [{ file: ".kiro/agents" }],
				detail: "エージェント定義の発見 0 件（.kiro/agents 直下 0・サブディレクトリ 0・Crew app 0 / JSON 0・Markdown 0）。H2 の検査: 0 / 発見 0 件（parse できない・検査できない・オブジェクトでない定義 0 件は対象外）。JSON 定義 0 件には変換パターン（allowedTools の web_*・useLegacyMcpJson・v2 形式のトップレベルキー）を、Markdown 定義 0 件には front matter の CLI 2.x legacy フィールド（allowedTools / toolsSettings / useLegacyMcpJson）の有無を当てた。自動アップグレードが走査するのは .kiro/agents 直下の *.json だけ。"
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
				title: ".kiro/settings/*.json が無く、エージェント定義にも mcpServers の宣言が無いためMCP設定を判定できない",
				meaning: "MCPサーバーのcommandが実在しないと、そのツールは起動せずエージェントが必要な能力を失う。",
				scoring: "scored",
				evidence: [{ file: ".kiro/settings" }],
				detail: "エージェント定義の発見 0 件（.kiro/agents 直下 0・サブディレクトリ 0・Crew app 0 / JSON 0・Markdown 0）。H4 の検査: .kiro/settings の JSON 0 件と、mcpServers を宣言するエージェント定義 0 件（parse できた定義 0 / 発見 0 件のうち）の MCP server 0 件。エージェント定義の command も設定と同じ規則で探す（Crew app の定義の相対パスは app root からの相対として探す）。"
			},
			{
				axis: "harness",
				id: "H5",
				severity: "no-material",
				title: "agent定義/設定JSONが無くdenyルールを判定できない",
				meaning: "denyルールが無いと、エージェントに危険な操作を禁じる防波堤が無く、暴走時の被害を止められない。",
				scoring: "scored",
				evidence: [{ file: ".kiro/agents" }, { file: ".kiro/settings" }],
				detail: "エージェント定義の発見 0 件（.kiro/agents 直下 0・サブディレクトリ 0・Crew app 0 / JSON 0・Markdown 0）。H5 の検査: parse できたエージェント定義 0 / 発見 0 件（JSON は本体、Markdown は front matter）と .kiro/settings の JSON 0 件。名前に deny を含むキーと permissions の effect: deny を数える。"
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
			generatedAt: "2026-12-03",
			engineCommit: "eeac475",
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
			"Diagnosed read-only on 2026-12-03"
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
				title: "エージェント定義（.kiro/agents/**/*.json・*.md、app.json の agents）が無く判定できない",
				meaning: "エージェント定義がJSONとして壊れていると、そのエージェントは読み込まれず自動化が止まる。",
				scoring: "scored",
				evidence: [{ file: ".kiro/agents" }],
				detail: "エージェント定義の発見 0 件（.kiro/agents 直下 0・サブディレクトリ 0・Crew app 0 / JSON 0・Markdown 0）。H1 の検査: parse できた 0 / 発見 0 件（parse できない 0・検査できない 0）。JSON は本体を、Markdown は front matter を YAML として読む（本文は system prompt なので検査しない）。"
			},
			{
				axis: "harness",
				id: "H2",
				severity: "no-material",
				title: "parse可能なエージェント定義が無く変換パターンを判定できない",
				meaning: "Kiro CLI v3 の自動変換で写せないキー/値は、変換後に警告や機能欠落を残し、手動の再設定が必要になる。",
				scoring: "scored",
				evidence: [{ file: ".kiro/agents" }],
				detail: "エージェント定義の発見 0 件（.kiro/agents 直下 0・サブディレクトリ 0・Crew app 0 / JSON 0・Markdown 0）。H2 の検査: 0 / 発見 0 件（parse できない・検査できない・オブジェクトでない定義 0 件は対象外）。JSON 定義 0 件には変換パターン（allowedTools の web_*・useLegacyMcpJson・v2 形式のトップレベルキー）を、Markdown 定義 0 件には front matter の CLI 2.x legacy フィールド（allowedTools / toolsSettings / useLegacyMcpJson）の有無を当てた。自動アップグレードが走査するのは .kiro/agents 直下の *.json だけ。"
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
				title: ".kiro/settings/*.json が無く、エージェント定義にも mcpServers の宣言が無いためMCP設定を判定できない",
				meaning: "MCPサーバーのcommandが実在しないと、そのツールは起動せずエージェントが必要な能力を失う。",
				scoring: "scored",
				evidence: [{ file: ".kiro/settings" }],
				detail: "エージェント定義の発見 0 件（.kiro/agents 直下 0・サブディレクトリ 0・Crew app 0 / JSON 0・Markdown 0）。H4 の検査: .kiro/settings の JSON 0 件と、mcpServers を宣言するエージェント定義 0 件（parse できた定義 0 / 発見 0 件のうち）の MCP server 0 件。エージェント定義の command も設定と同じ規則で探す（Crew app の定義の相対パスは app root からの相対として探す）。"
			},
			{
				axis: "harness",
				id: "H5",
				severity: "no-material",
				title: "agent定義/設定JSONが無くdenyルールを判定できない",
				meaning: "denyルールが無いと、エージェントに危険な操作を禁じる防波堤が無く、暴走時の被害を止められない。",
				scoring: "scored",
				evidence: [{ file: ".kiro/agents" }, { file: ".kiro/settings" }],
				detail: "エージェント定義の発見 0 件（.kiro/agents 直下 0・サブディレクトリ 0・Crew app 0 / JSON 0・Markdown 0）。H5 の検査: parse できたエージェント定義 0 / 発見 0 件（JSON は本体、Markdown は front matter）と .kiro/settings の JSON 0 件。名前に deny を含むキーと permissions の effect: deny を数える。"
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
			generatedAt: "2026-12-03",
			engineCommit: "eeac475",
			targetCommit: "588f92a"
		},
		tabLabel: "healthy-mini (fixture)",
		targetName: "healthy-mini",
		meta: [
			"Self-check fixture",
			"Source: fixtures/healthy-mini in this repository",
			"1 spec",
			"Last commit: 2026-11-10",
			"Diagnosed read-only on 2026-12-03"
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
				title: "エージェント定義 1 件はすべて parse できた（JSON 1・Markdown front matter 0）",
				meaning: "エージェント定義がJSONとして壊れていると、そのエージェントは読み込まれず自動化が止まる。",
				scoring: "scored",
				evidence: [{
					file: ".kiro/agents/dev.json",
					note: "parse OK（.kiro/agents 直下・JSON）"
				}],
				detail: "エージェント定義の発見 1 件（.kiro/agents 直下 1・サブディレクトリ 0・Crew app 0 / JSON 1・Markdown 0）。H1 の検査: parse できた 1 / 発見 1 件（parse できない 0・検査できない 0）。JSON は本体を、Markdown は front matter を YAML として読む（本文は system prompt なので検査しない）。"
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
				}],
				detail: "エージェント定義の発見 1 件（.kiro/agents 直下 1・サブディレクトリ 0・Crew app 0 / JSON 1・Markdown 0）。H2 の検査: 1 / 発見 1 件（parse できない・検査できない・オブジェクトでない定義 0 件は対象外）。JSON 定義 1 件には変換パターン（allowedTools の web_*・useLegacyMcpJson・v2 形式のトップレベルキー）を、Markdown 定義 0 件には front matter の CLI 2.x legacy フィールド（allowedTools / toolsSettings / useLegacyMcpJson）の有無を当てた。自動アップグレードが走査するのは .kiro/agents 直下の *.json だけ。"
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
				}],
				detail: "エージェント定義の発見 1 件（.kiro/agents 直下 1・サブディレクトリ 0・Crew app 0 / JSON 1・Markdown 0）。H4 の検査: .kiro/settings の JSON 1 件と、mcpServers を宣言するエージェント定義 0 件（parse できた定義 1 / 発見 1 件のうち）の MCP server 1 件。エージェント定義の command も設定と同じ規則で探す（Crew app の定義の相対パスは app root からの相対として探す）。"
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
				detail: "空の deny 配列/オブジェクトは未定義として扱う。エージェント定義の発見 1 件（.kiro/agents 直下 1・サブディレクトリ 0・Crew app 0 / JSON 1・Markdown 0）。H5 の検査: parse できたエージェント定義 1 / 発見 1 件（JSON は本体、Markdown は front matter）と .kiro/settings の JSON 1 件。名前に deny を含むキーと permissions の effect: deny を数える。"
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
}, b = "diagnostician", x = {
	slots: "/api/chat/slots",
	send: "/api/chat?ws=1",
	slot: (e) => `/api/chat/slots/${encodeURIComponent(e)}`,
	approve: (e) => `/api/chat/slots/${encodeURIComponent(e)}/approve`
}, S = (e) => typeof e == "string" ? e : "";
function C(e) {
	return typeof e == "object" && e && !Array.isArray(e) ? e : {};
}
function w(e) {
	if (typeof e != "string") return C(e);
	let t = e.trim();
	if (!t.startsWith("{")) return {};
	try {
		return C(JSON.parse(t));
	} catch {
		return {};
	}
}
function T(e, t) {
	let n = C(e);
	return S(n.key) || S(n.slot) || S(n.name) || S(n.id) || t || "";
}
function ee(e) {
	let t = Array.isArray(e) ? e : C(e).messages;
	return Array.isArray(t) ? t.map((e, t) => {
		let n = C(e), r = {
			...w(n.cls),
			...C(n.meta)
		};
		return {
			index: t,
			role: S(n.role) || S(n.type),
			content: S(n.content),
			meta: r
		};
	}) : [];
}
function te(e) {
	if (typeof e != "string") {
		let t = C(e).command;
		return typeof t == "string" ? t : "";
	}
	let t = e.trim();
	if (t.startsWith("{")) try {
		let e = C(JSON.parse(t)).command;
		if (typeof e == "string") return e;
	} catch {}
	return t;
}
var ne = (e) => e === !0 || e === 1 || e === "1";
function E(e, t) {
	return S(e.tool_name) || (ne(e.is_shell) ? "shell" : "") || S(e.tool) || t;
}
function re(e) {
	for (let t of [
		"tool_input",
		"input",
		"full_command"
	]) {
		let n = e[t];
		if (n == null || n === "") continue;
		let r = te(n);
		if (r) return r;
	}
	return "";
}
function ie(e) {
	return {
		tool: E(e.meta, e.content),
		input: re(e.meta)
	};
}
function ae(e, t) {
	let n = [];
	for (let r of e) {
		if (r.role !== "permission") continue;
		let e = r.meta;
		if (e.resolved) continue;
		let i = S(e.approval_id) || S(e.request_id);
		if (!i) continue;
		let a = S(e.mid) || S(e.request_mid);
		n.push({
			slot: t,
			id: i,
			mid: a,
			tool: E(e, r.content),
			title: S(e.tool_title) || r.content,
			input: re(e),
			index: r.index,
			source: "history",
			origin: "native",
			decidable: a !== ""
		});
	}
	return n;
}
function oe(e) {
	let t = Array.isArray(e) ? e : C(e).slots;
	return Array.isArray(t) ? t.map(C) : [];
}
function se(e, t) {
	for (let n of oe(e)) if (S(n.key) === t || S(n.slot) === t) return n;
	return null;
}
var D = class extends Error {
	slot;
	status;
	constructor(e, t) {
		super(t instanceof Error ? t.message : String(t)), this.name = "SendError", this.slot = e;
		let n = C(t).status;
		typeof n == "number" && (this.status = n);
	}
};
function ce(e, t) {
	if (!e) return null;
	let n = C(e.pending_approval_info), r = S(n.request_id) || S(n.approval_id);
	if (!r) return null;
	let i = n.origin === "coordinator" ? "coordinator" : "native", a = i === "native" ? S(n.request_mid) : "";
	return {
		slot: t,
		id: r,
		mid: a,
		tool: "",
		title: S(n.tool),
		input: te(n.tool_input),
		index: -1,
		source: "slot-list",
		origin: i,
		decidable: i === "native" && a !== ""
	};
}
function le(e, t) {
	if (!t) return e;
	if (!e.some((e) => e.id === t.id)) return [...e, t];
	let n = t.origin === "native" && t.mid ? t.mid : "";
	return n ? e.map((e) => e.id === t.id && !e.mid ? {
		...e,
		mid: n,
		decidable: !0
	} : e) : e;
}
function ue(e) {
	let t = e.filter((e) => e.role === "permission");
	return {
		rows: e.length,
		permissionRows: t.length,
		pendingRows: t.filter((e) => !e.meta.resolved).length
	};
}
function de(e) {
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
function O(e) {
	return e.role === "tool" || e.role === "tool_result";
}
function fe(e) {
	let t = async (t, n) => {
		if (!t.decidable || t.origin !== "native" || !t.mid) throw Error("this approval can only be decided in the Crew chat");
		await e.post(x.approve(t.slot), {
			action: n,
			origin: "native",
			request_id: t.id,
			request_mid: t.mid
		});
	};
	return {
		async probe() {
			await e.get(x.slots);
		},
		async startSession(t, n, r, i) {
			let a = T(await e.post(x.slots, {
				name: t,
				agent: n
			}), t);
			if (i?.(a) === !1) return a;
			try {
				await e.post(x.send, {
					slot: a,
					message: r,
					agent: n
				});
			} catch (e) {
				throw new D(a, e);
			}
			return a;
		},
		async sendMessage(t, n, r) {
			await e.post(x.send, {
				slot: t,
				message: r,
				agent: n
			});
		},
		async listSlots() {
			return oe(await e.get(x.slots));
		},
		async readSlotRow(t) {
			return se(await e.get(x.slots), t);
		},
		async readHistory(t) {
			return ee(await e.get(`${x.slot(t)}?limit=200`));
		},
		approveAction: (e) => t(e, "approved"),
		rejectAction: (e) => t(e, "rejected")
	};
}
// ui/src/live-treatment.ts
var pe = "wall-doctor diagnostician", me = "WALL_DOCTOR_RESULT", he = "WALL_DOCTOR_DIAGNOSIS", ge = "wall-doctor/diagnosis-result@1", _e = /^\/[A-Za-z0-9._/-]+$/;
function k(e) {
	return e.length > 1 ? e.replace(/\/+$/, "") : e;
}
function ve(e, t) {
	let n = k(e), r = k(t);
	return r === n || r.startsWith(n + "/");
}
function ye(e, t) {
	let n = k(t).slice(k(e).length);
	return k(t).startsWith(k(e) + "/") && /^\/fixtures\/[A-Za-z0-9_][A-Za-z0-9._-]*$/.test(n);
}
function be(e) {
	let t = [];
	for (let [n, r] of [
		["Wall Doctor checkout", e.appDir],
		["Patient repo", e.target],
		["Copy directory", e.copyDir]
	]) (!_e.test(r) || r.split("/").includes("..")) && t.push(`${n}: use an absolute path of letters, digits and . _ - / only`);
	return t.length > 0 || ((ve(e.target, e.copyDir) || ve(e.copyDir, e.target)) && t.push("Copy directory must be outside the patient repo"), !ye(e.appDir, e.target) && (ve(e.target, e.appDir) || ve(e.appDir, e.target)) && t.push("Patient repo and Wall Doctor checkout must be separate"), ve(e.appDir, e.copyDir) && t.push("Copy directory must be outside the Wall Doctor checkout")), t;
}
function xe(e, t) {
	let n = `npm --prefix ${k(e.appDir)} run treat -- ${k(e.target)} --copy-to ${k(e.copyDir)}`;
	return t && t.length > 0 ? `${n} --approve ${t.join(",")}` : n;
}
function Se(e) {
	return k(e).split("/").filter(Boolean).at(-1) ?? e;
}
var Ce = "Wall Doctor live treatment, started from the dashboard.", we = "- Patient repository (read-only, never modify it): ", Te = "- Treatment copy directory (the only place a treatment is applied): ";
function Ee(e) {
	return [
		`${Ce} You are the ${pe}. Follow these steps exactly.`,
		"",
		`${we}${k(e.target)}`,
		`${Te}${k(e.copyDir)}`,
		"",
		"1. Run exactly this command. It is a dry run: it diagnoses the patient read-only, prints the adoption diagnosis, and lists the treatment proposals (t1, t2, ...). Nothing is copied or applied.",
		`   ${xe(e)}`,
		`2. Before proposing anything, copy the line that starts with ${he} from its output into your reply, verbatim, on a line of its own. Then summarize the proposals in a few lines.`,
		"3. Run exactly this command, with the ids of all proposals from step 1 (comma-separated, for example t1,t2). It applies them to the copy only, then measures build and test there. It waits for the human's approval in the dashboard.",
		`   ${xe(e, ["<ids>"])}`,
		"   If it is rejected, do not retry and do not run any other command. Reply \"Treatment rejected; nothing was applied.\" and stop.",
		`4. When it has run, copy the line that starts with ${me} from its output into your reply, verbatim.`,
		"",
		"Rules: run no shell command other than these two. Never modify the patient repository. Never push, open pull requests or issues, or send anything to an external service."
	].join("\n");
}
function De(e) {
	if (!e.includes(Ce)) return null;
	let t = /^\s*npm --prefix (\S+) run treat -- (\S+) --copy-to (\S+)\s*$/m.exec(e);
	if (!t) return null;
	let n = {
		appDir: t[1],
		target: t[2],
		copyDir: t[3]
	};
	if (be(n).length > 0) return null;
	let r = e.split(/\r?\n/).map((e) => e.trim());
	return !r.includes(`${we}${n.target}`) || !r.includes(`${Te}${n.copyDir}`) ? null : n;
}
function Oe(e) {
	for (let t = e.length - 1; t >= 0; t--) {
		let n = e[t];
		if (n.role !== "user") continue;
		let r = De(n.content);
		if (r) return r;
	}
	return null;
}
var ke = "wall-doctor-live-", Ae = (e) => typeof e == "string" ? e : "";
function je(e, t = /* @__PURE__ */ new Set()) {
	let n = [];
	for (let r of e) {
		let e = Ae(r.key) || Ae(r.slot);
		if (!e.startsWith("wall-doctor-live-") || t.has(e)) continue;
		let i = Ae(r.agent);
		if (i && !i.includes("diagnostician")) continue;
		let a = Number(e.slice(17));
		n.push({
			slot: e,
			ms: Number.isFinite(a) ? a : 0
		});
	}
	return n.sort((e, t) => t.ms - e.ms);
}
var Me = /* @__PURE__ */ new Set([
	"shell",
	"execute_bash",
	"bash",
	"run_shell",
	"run_command"
]), Ne = /[;|&$`<>(){}*?!~'"\\\n\r]/, Pe = /^t\d+(,t\d+)*$/;
function Fe(e) {
	return {
		kind: "other",
		ids: [],
		approvable: !1,
		reason: e
	};
}
function Ie(e, t, n) {
	if (!Me.has(e.trim().toLowerCase())) return Fe(`Tool "${e}" is not the treatment command`);
	let r = t.trim(), i, a = /^cd\s+(\S+)\s+&&\s+(.*)$/s.exec(r);
	if (a && (i = a[1], r = a[2]), Ne.test(r) || i && Ne.test(i)) return Fe("Command contains shell metacharacters");
	let o = r.split(/\s+/), s = 0;
	if (o[s++] !== "npm") return Fe("Not the treatment command");
	let c;
	if (o[s] === "--prefix" && (c = o[s + 1], s += 2), o[s] !== "run" || o[s + 1] !== "treat" || o[s + 2] !== "--") return Fe("Not the treatment command");
	s += 3;
	let l = o[s++];
	if (o[s++] !== "--copy-to") return Fe("Missing --copy-to");
	let u = o[s++], d = [];
	if (o[s] === "--approve") {
		let e = o[s + 1] ?? "";
		if (!Pe.test(e)) return Fe("Treatment ids must look like t1,t2");
		d = e.split(","), s += 2;
	}
	if (s !== o.length) return Fe("Unexpected extra arguments");
	let f = d.length > 0 ? "apply" : "dry-run", p = (e, t, n) => t === void 0 || k(t) !== k(n) ? `${e} is not the configured one` : "", m = (c !== void 0 || i !== void 0) && (c === void 0 || k(c) === k(n.appDir)) && (i === void 0 || k(i) === k(n.appDir)), h = p("Patient repo", l, n.target) || p("Copy directory", u, n.copyDir) || (m ? "" : "Working directory not pinned to the Wall Doctor checkout");
	return {
		kind: f,
		ids: d,
		approvable: h === "",
		reason: h
	};
}
var Le = (e) => typeof e == "number" && Number.isInteger(e);
function Re(e) {
	let t = e.indexOf(`${me} {`);
	if (t < 0) return null;
	let n;
	try {
		n = JSON.parse(e.slice(t + 18 + 1).trim());
	} catch {
		return null;
	}
	let r = n.before, i = n.after, a = (e) => Array.isArray(e) && e.every((e) => typeof e == "string");
	return n.schema !== "wall-doctor/treatment-result@1" || typeof n.target != "string" || typeof n.copyDir != "string" || !a(n.applied) || !a(n.notApplied) || !r || !i || !Le(r.build) || !Le(r.test) || !Le(i.build) || !Le(i.test) ? null : {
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
function ze(e) {
	let t = [];
	for (let n of e) for (let e of de(n)) for (let r of e.split(/\r?\n/)) {
		let e = Re(r);
		e && t.push({
			index: n.index,
			fromTool: O(n),
			result: e
		});
	}
	return t;
}
var Be = /* @__PURE__ */ new Set([
	"adoptable",
	"conditional",
	"not-feasible",
	"undeterminable"
]), Ve = (e) => typeof e == "number" && Number.isInteger(e) && e >= 0, He = (e) => Array.isArray(e) && e.every((e) => typeof e == "string"), Ue = (e) => typeof e == "object" && e && !Array.isArray(e) ? e : void 0;
function We(e) {
	let t = Ue(e);
	return !t || typeof t.key != "string" || typeof t.id != "string" || typeof t.title != "string" || t.asset !== void 0 && typeof t.asset != "string" || t.remediation !== "auto" && t.remediation !== "human" ? null : {
		key: t.key,
		id: t.id,
		title: t.title,
		...typeof t.asset == "string" ? { asset: t.asset } : {},
		remediation: t.remediation
	};
}
function Ge(e) {
	return e.includes(`${he} {`);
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
	let r = Ue(n.baseline), i = Ue(n.counts), a = Ue(n.barriersByKind), o = Ue(n.aidlc);
	if (n.schema !== "wall-doctor/diagnosis-result@1" || typeof n.target != "string" || typeof n.targetName != "string" || typeof n.verdictKey != "string" || !Be.has(n.verdictKey) || n.provisional !== !0 || n.evaluation !== "static" || !r || typeof r.version != "string" || typeof r.harness != "string" || !i || ![
		"total",
		"auto",
		"human",
		"unconfirmedTarget",
		"unconfirmedTool"
	].every((e) => Ve(i[e])) || !a || !Object.values(a).every(Ve) || !Array.isArray(n.barriers) || !Array.isArray(n.unconfirmedTarget) || !He(n.verdictReasons) || !o || typeof o.present != "boolean" || !He(o.versions) || typeof n.generatedAt != "string") return null;
	let s = n.barriers.map(We);
	if (s.some((e) => e === null)) return null;
	let c = [];
	for (let e of n.unconfirmedTarget) {
		let t = Ue(e);
		if (!t || typeof t.message != "string" || !He(t.assets)) return null;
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
	for (let a of e) for (let e of de(a)) for (let o of e.split(/\r?\n/)) {
		if (!Ge(o)) continue;
		let e = Ke(o);
		if (!e || k(e.target) !== k(t.target)) {
			i++;
			continue;
		}
		let s = {
			index: a.index,
			fromTool: O(a),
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
		for (let r of de(e[t])) for (let e of r.matchAll(/^\s*(t\d+) \[([a-z-]+)\]/gm)) n.some((t) => t.id === e[1]) || n.push({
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
		return He(t) ? t.filter((e) => e.startsWith(ke)) : [];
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
	let n = Ue(t), r = Ue(n?.config);
	if (!n || n.v !== 1 || typeof n.slot != "string" || !n.slot || typeof n.startedAt != "string" || !r || typeof r.appDir != "string" || typeof r.target != "string" || typeof r.copyDir != "string" || !Array.isArray(n.decisions)) return null;
	let i = {
		appDir: r.appDir,
		target: r.target,
		copyDir: r.copyDir
	};
	if (be(i).length > 0) return null;
	let a = [];
	for (let e of n.decisions) {
		let t = Ue(e);
		if (!t || typeof t.key != "string" || typeof t.approvalId != "string" || typeof t.mid != "string" || typeof t.command != "string" || t.kind !== "dry-run" && t.kind !== "apply" && t.kind !== "other" || !He(t.ids) || t.decision !== "approved" && t.decision !== "rejected" || typeof t.at != "string") return null;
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
				let r = Ue(JSON.parse(n)), i = (e) => typeof e == "string" && e.length <= 4096;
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
	if (k(e.result.copyDir) !== k(r.copyDir) || k(e.result.target) !== k(r.target)) return;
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
	for (let o of ze(e)) {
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
			let s = le(ae(i, t), ce(o, t)), u = r.decisions.filter((e) => c.has(e.key) && s.some((t) => ot(t) === e.key));
			if (u.length > 0) {
				for (let e of u) c.delete(e.key);
				a({ decisions: r.decisions.filter((e) => !u.includes(e)) }), l();
			}
			let d = s.filter((e) => !r.decisions.some((t) => t.key === ot(e))).map((e) => ({
				key: ot(e),
				approval: e,
				command: Ie(e.tool, e.input, n)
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
				stats: ue(i),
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
		let o = n.load(), s = new Set(n.dismissed()), u = new Set(i.map((e) => Ae(e.key) || Ae(e.slot))), d = je(i, s), f = (e) => {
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
			let i = await e.readHistory(n.slot).catch(() => null), o = i ? Oe(i) : null;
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
			let d = be(i);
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
				await e.startSession(`${ke}${m.getTime()}`, b, Ee(i), (e) => p() ? (a({
					phase: "active",
					slot: e,
					startedAt: m.toISOString()
				}), l(), !0) : (n.dismiss(e), !1));
			} catch (e) {
				let t = e instanceof D ? e.slot : void 0;
				if (t !== void 0 && r.slot !== t && f !== s && n.dismiss(t), t === void 0 || r.slot !== t) {
					o() === "starting" && a({
						phase: "idle",
						error: `Session not started: ${ut(e)}`
					});
					return;
				}
				if (e instanceof D && e.status !== void 0) {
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
var vt = {
	auto: {
		label: "auto-fixable",
		tone: "green",
		meaning: "A Wall Doctor treatment can remove this barrier: only after you approve it, and only in a copy of the project."
	},
	human: {
		label: "needs human judgment",
		tone: "yellow",
		meaning: "No treatment removes this barrier: a person has to decide or fix it in the project."
	}
}, yt = "Wall Doctor could not check this inside the repository. Confirm it by hand; until then it counts against the verdict.", bt = "The verdict covers adopting AI-DLC only. Whether the project builds and its tests pass matters later, in AI-DLC's Construction phase, and is not part of the verdict.", xt = {
	"as-is": "used by AI-DLC unchanged",
	plugin: "rebuilt as part of an AI-DLC plugin",
	memory: "rewritten as rules in the AI-DLC memory layer",
	kb: "kept in the knowledge base for reference only, binding nothing",
	none: "no place in AI-DLC"
}, St = {
	ready: "can land now",
	"fixable-auto": "lands after a fix a Wall Doctor treatment can make",
	"fixable-human": "lands after a person decides or rewrites it",
	unconfirmed: "could not be read or interpreted"
}, Ct = {
	kiro: "Kiro",
	crew: "Crew app (declared in app.json)",
	claude: "Claude Code",
	codex: "Codex",
	aidlc: "AI-DLC"
};
function wt(e, t) {
	if (!(t === "kiro" || e.startsWith(t))) return Ct[t] ?? t;
}
var Tt = {
	"dry-run": "dry run",
	apply: "treatment"
};
function Et(e) {
	let t = e.decisions.at(-1);
	return t?.decision === "rejected" ? `You rejected the ${Tt[t.kind] ?? "command"}: it did not run and nothing was applied. If the agent asks for anything else it appears here; to try again, Discard the live result and start a new session.` : e.live ? "Nothing is waiting. The measured result of the treatment you approved is shown below." : `Nothing is waiting for you right now; the agent may still be working. If nothing new appears, read its reply in the Crew chat${e.slot ? ` (session ${e.slot})` : ""}: it may have stopped or declined. Discard the live result to start over.`;
}
var Dt = "To run a live session, open this dashboard in Kiro Crew with the Gateway running. The recorded results in the pulldown work without it.";
function Ot(e, t) {
	let n = t.filter((t) => t.id === e.id), r = n.filter((t) => t.title === e.title), i = (r.length > 0 ? r : n).flatMap((e) => e.evidence);
	return r.length > 0 || e.asset === void 0 ? i : i.filter((t) => t.file === e.asset);
}
function kt(e) {
	let t = Object.fromEntries(v.map((e) => [e, 0]));
	for (let n of e) n.outOfScope || n.displayClass in t && t[n.displayClass]++;
	return t;
}
function At(e, t) {
	return e === t ? "unchanged" : t < e ? "improved" : "worse";
}
function jt(e, t) {
	return e === t ? "unchanged" : typeof e != "number" || typeof t != "number" ? "changed" : t > e ? "improved" : "worse";
}
function Mt(e, t) {
	return e === t ? "unchanged" : t < e ? "improved" : "worse";
}
var Nt = {
	"too early": 0,
	"partial adoption": 1,
	ready: 2
};
function Pt(e, t) {
	if (e === t) return "unchanged";
	let n = Nt[e], r = Nt[t];
	return n === void 0 || r === void 0 ? "changed" : r > n ? "improved" : "worse";
}
var Ft = {
	improved: "green",
	worse: "red",
	changed: "slate",
	unchanged: "gray"
}, It = {
	improved: "improved",
	worse: "worse",
	changed: "changed (no clear direction)",
	unchanged: "unchanged"
}, Lt = {
	improved: "▲",
	worse: "▼",
	changed: "◆",
	unchanged: "="
};
function Rt(e, t) {
	if (typeof e != "number" || typeof t != "number") return "";
	let n = t - e;
	return n === 0 ? "±0" : n > 0 ? `+${n}` : `−${Math.abs(n)}`;
}
var zt = {
	label: "Reference",
	meaning: "Legacy rows: Before is the current diagnosis, After is the treatment record. Not a measured pair."
}, Bt = [
	"live",
	"relayed",
	"record",
	"adoption",
	"barriers",
	"legacy"
], Vt = {
	live: "Live run on this page: pristine copy → treated copy",
	relayed: "Agent reply only: not measured",
	record: "Treatment record: recorded before → recorded after",
	adoption: "Treatment record: adoption verdict, evaluation re-run on the treated copy (static, provisional)",
	barriers: "Treatment record: adoption barriers, diagnosis re-run on the treated copy (static, provisional)",
	legacy: "Legacy comparison (reference): current diagnosis → recorded outcome"
};
function Ht(e) {
	return e === void 0 ? "—" : e === null ? "no material" : String(e);
}
function Ut(e, t, n) {
	let r = [], i = (e, t, n, r, i, a) => ({
		key: `${e}-${n}`,
		group: e,
		metric: n === "build" ? "Build exit code" : "Test exit code",
		source: t,
		before: String(r),
		after: String(i),
		direction: At(r, i),
		delta: Rt(r, i),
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
	r.push(i("record", "recorded", "build", o.build.before, o.build.after, c)), r.push(i("record", "recorded", "test", o.test.before, o.test.after, c)), r.push(...Jt(a.adoption)), r.push(...Wt(a.barriers)), r.push({
		key: "legacy-death",
		group: "legacy",
		metric: "Death causes (legacy)",
		source: "reference",
		before: String(e.counts.death),
		after: String(o.deathCount),
		direction: Mt(e.counts.death, o.deathCount),
		delta: Rt(e.counts.death, o.deathCount),
		provenance: l
	}), r.push({
		key: "legacy-verdict",
		group: "legacy",
		metric: "Legacy verdict",
		source: "reference",
		before: e.verdict,
		after: o.verdict,
		direction: Pt(e.verdict, o.verdict),
		delta: "",
		provenance: l
	});
	for (let t of m.filter((e) => e in o.scores)) r.push({
		key: `legacy-${t}`,
		group: "legacy",
		metric: `${h[t]} score (legacy)`,
		source: "reference",
		before: Ht(e.scores[t]),
		after: Ht(o.scores[t]),
		direction: jt(e.scores[t], o.scores[t]),
		delta: Rt(e.scores[t], o.scores[t]),
		provenance: l
	});
	return r;
}
function Wt(e) {
	if (!e) return [];
	let t = e.measured, n = `treat run ${t.at} · applied ${t.applied.join(", ") || "none"} · engine ${t.engineCommit.slice(0, 7)} · target ${t.targetCommit.slice(0, 7)} · static probes, provisional · baseline AI-DLC ${e.baseline.version}, harness ${e.baseline.harness}`, r = (e, t, r, i) => ({
		key: `barriers-${e}`,
		group: "barriers",
		metric: t,
		source: "recorded",
		before: String(r),
		after: String(i),
		direction: Mt(r, i),
		delta: Rt(r, i),
		provenance: n
	});
	return [r("total", "Adoption barriers (provisional)", e.before.total, e.after.total), ..._.filter((t) => e.before.byKind[t] !== 0 || e.after.byKind[t] !== 0).map((t) => r(t, `${t} barriers`, e.before.byKind[t], e.after.byKind[t]))];
}
var Gt = {
	"not-feasible": 0,
	conditional: 1,
	adoptable: 2
};
function Kt(e, t) {
	if (e === t) return "unchanged";
	let n = Gt[e], r = Gt[t];
	return n === void 0 || r === void 0 ? "changed" : r > n ? "improved" : "worse";
}
function qt(e, t) {
	return `${pt[e].label} (${t})`;
}
function Jt(e) {
	if (!e) return [];
	let t = e.measured;
	return [{
		key: "adoption-verdict",
		group: "adoption",
		metric: "Adoption verdict (provisional)",
		source: "recorded",
		before: qt(e.before.verdictKey, e.before.verdict),
		after: qt(e.after.verdictKey, e.after.verdict),
		direction: Kt(e.before.verdictKey, e.after.verdictKey),
		delta: "",
		provenance: `treat run ${t.at} · applied ${t.applied.join(", ") || "none"} · engine ${t.engineCommit.slice(0, 7)} · target ${t.targetCommit.slice(0, 7)} · static evaluation, provisional · baseline AI-DLC ${e.baseline.version}, harness ${e.baseline.harness}`,
		reasons: {
			before: [...e.before.reasons],
			after: [...e.after.reasons]
		}
	}];
}
function Yt(e, t) {
	return t === null ? `${e}: no material (excluded)` : `${e}: ${t} out of 100`;
}
function Xt(e) {
	return e === null ? "gray" : e >= 70 ? "green" : e >= 40 ? "yellow" : "red";
}
function Zt(e) {
	return e.filter((e) => e.outOfScope).length;
}
function Qt(e) {
	let t = e.file ?? "";
	if (e.lines && e.lines.length > 0) {
		let n = e.lines;
		return `${t}:${n.length === 2 ? `${n[0]}-${n[1]}` : n.join(",")}`;
	}
	return e.line === void 0 ? t : `${t}:${e.line}`;
}
var $t = "live-session";
function en(e) {
	let t = e.config ? Se(e.config.target) : void 0, n = e.diagnosis?.diagnosis;
	return {
		tabLabel: t ? n ? `Live diagnosis: ${t}` : `Live session: ${t}` : "Live session",
		targetName: t,
		targetPath: e.config?.target,
		status: Ye(e),
		operator: pe,
		diagnosis: n,
		relayedOnly: !n && e.relayedDiagnosis !== void 0,
		timestamp: n?.generatedAt ?? e.startedAt,
		discardable: e.slot !== void 0
	};
}
function tn(e) {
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
function nn(e) {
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
var rn = {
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
}, an = {
	baseline: "Baseline",
	postChange: "Post-change"
};
function on(e) {
	let t = (t) => {
		let n = e[t];
		return {
			key: t,
			label: an[t],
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
			...rn[e.verdict.value],
			reason: e.verdict.reason,
			computedAt: e.verdict.computedAt
		},
		honestyNote: e.honestyNote
	};
}
function sn(e) {
	return e.trim() !== "" && !/^[0-9a-f]{7,40}$/.test(e);
}
function cn(e) {
	return sn(e) ? `target: ${e}` : `target commit ${e}`;
}
// core/markdown-export.ts
var j = {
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
}, ln = {
	entry: "in a Kiro Crew session",
	fromTool: "read from the treat command's own output",
	relayedDiagnosis: "a diagnosis line appears only in the agent's reply, not in the command's own output. Its values are not shown.",
	waiting: "Waiting for the session's diagnosis line.",
	ignored: "diagnosis line(s) were ignored: another schema version, a malformed line, or another patient than the one configured.",
	noEvidence: "The live line carries no finding evidence."
}, un = /[\\`*_[\]<>|~#&!@]/g, dn = "<!-- -->";
function fn(e) {
	return e.replace(/:(?=\/\/)/g, "\\:").replace(/(mailto|xmpp):/gi, "$1\\:").replace(/(www)\./gi, "$1\\.").replace(/\\@(?=[A-Za-z0-9])/g, `\\@${dn}`).replace(/\\#(?=\d)/g, `\\#${dn}`).replace(/\b(GH)-(?=\d)/gi, `$1-${dn}`);
}
function M(e) {
	return fn(e.replace(/\s*[\r\n]+\s*/g, " ").replace(un, (e) => `\\${e}`));
}
function pn(e) {
	return M(e.trim()).replace(/^(\d+)([.)])/, "$1\\$2").replace(/^([-+=])/, "\\$1");
}
function N(e) {
	let t = e.replace(/\s*[\r\n]+\s*/g, " ");
	if (t.trim() === "") return "—";
	let n = Math.max(0, ...(t.match(/`+/g) ?? []).map((e) => e.length)), r = "`".repeat(n + 1), i = /^[` ]|[` ]$/.test(t) ? " " : "";
	return `${r}${i}${t}${i}${r}`;
}
function mn(e, t) {
	let n = e.measurement, r = [
		"## Provenance",
		"",
		`- Snapshot: measured ${M(n.generatedAt)} · engine commit ${N(n.engineCommit)} · ${sn(n.targetCommit) ? `target: ${M(n.targetCommit)}` : `target commit ${N(n.targetCommit)}`}`,
		`- Dataset: ${N(e.id)} · ${e.meta.map(M).join(" · ")}`
	];
	if (t.live) {
		let e = t.live.result;
		r.push(`- Live run: ${A.live.label} · measured ${M(e.generatedAt || "time not reported")} · copy ${N(e.copyDir)} · target commit not reported`);
	} else t.relayed && r.push(`- Live run: ${A.relayed.label} · agent reply · command output not found`);
	return r.push(""), r;
}
function hn(e) {
	let t = e.adoption, n = pt[t.verdictKey], r = [`# AI-DLC adoption diagnosis: ${M(e.targetName)}`, ""];
	return t.provisional && r.push(`> **${j.provisionalChip}.** ${j.provisionalNote}`, ""), r.push(`- Adoption verdict: **${n.symbol} ${n.label}** (engine label: ${M(t.verdict)})${t.provisional ? ` · ${j.provisionalChip}` : ""}`, `- Baseline: AI-DLC ${M(t.baseline.version)} / Target harness: ${M(t.baseline.harness)}`, `- Barriers: ${M(_t(t))}`, t.aidlc.present ? `- AI-DLC found in target: ${M(t.aidlc.versions.join(", ") || (t.aidlc.version ?? ""))}${t.aidlc.note ? ` — ${M(t.aidlc.note)}` : ""}` : `- ${j.noAidlc}`, "", n.blurb, ""), r;
}
function gn(e) {
	let t = ht(e), n = [`### Decided by (${t.length} ${t.length === 1 ? "item" : "items"})`, ""];
	return t.length === 0 && n.push(j.noDrivers), t.forEach((e, t) => {
		n.push(e.kind === "barrier" ? `${t + 1}. ${N(e.id)} · ${vt[e.remediation].label} · ${M(e.title)}` : `${t + 1}. target-specific unconfirmed · ${M(e.title)}`);
	}), n;
}
function _n(e) {
	let t = e.adoption, n = [
		"## Why this verdict",
		"",
		...gn(t)
	];
	n.push("", "### Engine reasons (as recorded)", "");
	for (let e of t.verdictReasons) n.push(`- ${M(e)}`);
	return n.push("", `Decision rule: ${M(t.decisionRule)}`, ""), n;
}
function vn(e) {
	let t = [];
	e.file && t.push(N(Qt(e))), e.value && t.push(N(e.value));
	let n = t.join(" ");
	return e.note ? `${n}${n ? " — " : ""}${M(e.note)}` : n;
}
function yn(e, t) {
	return `… ${e} more ${t} not listed here (see the dashboard).`;
}
function bn(e) {
	return e.map((e) => `- ${M(e.message)}${e.assets.length ? ` (${e.assets.map(N).join(", ")})` : ""}`);
}
function xn(e, t) {
	let n = [
		`### ${t + 1}. ${N(e.id)} ${M(e.title)}`,
		"",
		`- Remediation: ${vt[e.remediation].label} (${e.remediation})`
	];
	return e.asset && n.push(`- Asset: ${N(e.asset)}`), n;
}
function Sn(e) {
	let t = e.adoption, n = [`## Barriers (${t.barriers.length})`, ""];
	t.barriers.length === 0 && n.push(j.noBarriers, ""), t.barriers.forEach((t, r) => {
		n.push(...xn(t, r));
		let i = Ot(t, e.findings);
		if (i.length === 0) n.push(`- Evidence: ${j.noEvidence}`);
		else {
			n.push(`- Evidence (${i.length}):`);
			for (let e of i.slice(0, 10)) n.push(`  - ${vn(e)}`);
			i.length > 10 && n.push(`  - ${yn(i.length - 10, "evidence items")}`);
		}
		n.push("");
	});
	let r = t.unconfirmed.filter((e) => e.scope === "target"), i = t.unconfirmed.filter((e) => e.scope === "tool");
	return n.push(`### Unconfirmed: specific to this target (${r.length})`, "", ...r.length === 0 ? ["None. Counted in the verdict only when present."] : bn(r), "", `### Note: tool-side unknowns (${i.length})`, "", j.toolUnknowns, ...i.length ? ["", ...bn(i)] : [], ""), n;
}
function Cn(e) {
	let t = e.adoption, n = kt(t.inventory), r = [
		"## Asset classification",
		"",
		"| Class | Assets |",
		"| --- | ---: |",
		...v.map((e) => `| ${y[e]} | ${n[e]} |`),
		""
	], i = Zt(t.inventory);
	i > 0 && r.push(`${i} assets out of scope (not classified).`, ""), r.push(`### Assets that lose their effect on adoption (${t.lost.length})`, ""), t.lost.length === 0 && r.push("Nothing is lost.");
	for (let e of t.lost.slice(0, 10)) {
		let t = e.section ? `${N(e.path)} ${M(e.section)}` : N(e.path), n = [e.kind, ...e.weight ? [e.weight] : []].map(M);
		r.push(`- ${t} (${n.join(", ")}): ${M(e.why)}`);
	}
	return t.lost.length > 10 && r.push(`- ${yn(t.lost.length - 10, "assets")}`), r.push(""), r;
}
function wn(e) {
	let t = (e) => `- [ ] ${N(e.id)} ${M(e.title)}${e.asset ? ` (${N(e.asset)})` : ""}`, n = e.barriers.filter((e) => e.remediation === "auto"), r = e.barriers.filter((e) => e.remediation === "human"), i = e.unconfirmed.filter((e) => e.scope === "target"), a = ["## Next actions", ""];
	return n.length + r.length + i.length === 0 && a.push(j.noDrivers, ""), n.length && a.push(`### The tool can fix it: ${vt.auto.label} (${n.length})`, "", ...n.map(t), ""), r.length && a.push(`### A person must decide: ${vt.human.label} (${r.length})`, "", ...r.map(t), ""), i.length && a.push(`### Confirm: target-specific unconfirmed (${i.length})`, "", ...i.map((e) => `- [ ] ${M(e.message)}`), ""), a;
}
function Tn(e) {
	return e === "reference" ? zt.label : A[e].label;
}
function En(e) {
	if (!e.direction) return M(e.delta);
	let t = e.delta ? `${e.delta} ` : "";
	return `${Lt[e.direction]} ${M(t)}${It[e.direction]}`;
}
function Dn(e) {
	if (e.live) {
		let t = e.live.result;
		return [
			`### ${A.live.label}: ${t.revivalVerified ? j.liveVerified : j.liveNotVerified}`,
			"",
			`Treatments ${t.applied.map(N).join(", ") || "none"} applied in ${N(t.copyDir)}${t.generatedAt ? ` at ${M(t.generatedAt)}` : ""}. ${A.live.meaning} The patient repo was not modified.`,
			""
		];
	}
	if (e.relayed) {
		let t = e.relayed.result;
		return [
			`### ${A.relayed.label}`,
			"",
			`The agent's reply contains a result line for the approved run (${t.applied.map(N).join(", ") || "no treatments applied"}), but the command's own output was not found in the session history. ${A.relayed.meaning}`,
			""
		];
	}
	return [];
}
function On(e, t) {
	let n = e.treatment, r = Ut(e, t.live, t.relayed), i = ["## Treatment and result", ""];
	if (n) {
		i.push("### Treatments on record", "");
		for (let e of n.proposals) i.push(`- ${N(e.id)} **${M(e.name)}**: ${M(e.detail)}`);
		i.push("");
	}
	if (i.push(...Dn(t)), n ? i.push(`### ${A.recorded.label}: ${n.revival.verified ? j.recordVerified : j.recordNotVerified}`, "", pn(n.revival.note), "", `> ${n.adoption ? j.legacyCaveatWithAdoption : j.legacyCaveat}`, "") : i.push(j.noTreatment, ""), r.length === 0) return i;
	let a = [...new Set(r.map((e) => e.source))];
	i.push("### Sources", "");
	for (let e of a) i.push(`- **${Tn(e)}**: ${e === "reference" ? zt.meaning : A[e].meaning}`);
	i.push("");
	for (let e of Bt) {
		let t = r.filter((t) => t.group === e);
		if (t.length !== 0) {
			i.push(`#### ${Vt[e]}`, "", "| Metric | Source | Before | After | Δ | Where the values come from |", "| --- | --- | ---: | ---: | ---: | --- |", ...t.map((e) => `| ${M(e.metric)} | ${Tn(e.source)} | ${M(e.before)} | ${M(e.after)} | ${En(e)} | ${M(e.provenance)} |`), "");
			for (let e of t) e.reasons && i.push(e.direction === "unchanged" ? `${M(e.metric)}: unchanged by the treatment: ${M(e.after)}. Reasons the evaluation gives:` : `${M(e.metric)}: reasons the evaluation gives:`, "", ...e.reasons.after.map((e) => `- After (treated copy): ${M(e)}`), ...e.reasons.before.map((e) => `- Before (pristine copy): ${M(e)}`), "");
		}
	}
	return n && i.push(j.recordFootnote, ""), i;
}
function kn(e, t = {}) {
	return `${[
		...hn(e),
		...mn(e, t),
		..._n(e),
		...Sn(e),
		...Cn(e),
		...wn(e.adoption),
		...On(e, t),
		"---",
		"",
		"Exported from AI-DLC Wall Doctor. Contains only what the dashboard shows for this dataset; nothing was re-measured for the export."
	].join("\n")}\n`;
}
function An(e) {
	let t = en(e), n = t.diagnosis, r = [];
	if (n) {
		let e = pt[n.verdictKey], t = nn(n);
		r.push(`- Diagnosis: ${A.live.symbol} ${A.live.label} · ${ln.fromTool} · diagnosed ${M(n.generatedAt)}`, `- Adoption verdict: **${e.symbol} ${e.label}**${n.provisional ? ` · ${j.provisionalChip}` : ""}`, `- Baseline: AI-DLC ${M(n.baseline.version)} / Target harness: ${M(n.baseline.harness)}`, `- Barriers: ${M(_t(t))}`, n.aidlc.present ? `- AI-DLC found in target: ${M(n.aidlc.versions.join(", "))}` : `- ${j.noAidlc}`, "", e.blurb, "", "## Why this verdict", "", ...gn(t), "", "### Engine reasons (as printed)", "", ...n.verdictReasons.map((e) => `- ${M(e)}`), "");
		let i = tn(n);
		r.push(`## Barriers (${n.counts.total})`, "", "### By kind", ""), i.length === 0 ? r.push(j.noBarriers, "") : r.push("| Check | Barriers | Auto-fixable | Need human work |", "| --- | ---: | ---: | ---: |", ...i.map((e) => `| ${M(e.id)} | ${e.count} | ${e.auto} | ${e.human} |`), ""), n.barriers.forEach((e, t) => r.push(...xn(e, t), "")), r.push(`### Unconfirmed: specific to this target (${t.unconfirmed.length})`, "", ...t.unconfirmed.length === 0 ? ["None. Counted in the verdict only when present."] : bn(t.unconfirmed), "", `${ln.noEvidence} Run \`npm run evaluate\` on the patient for file and line evidence.`, "", ...wn(t));
	} else t.relayedOnly ? r.push(`## Diagnosis: ${A.relayed.label}`, "", `${A.relayed.symbol} ${A.relayed.label}: ${ln.relayedDiagnosis}`, "") : (r.push("## Diagnosis", ""), r.push(e.slot ? ln.waiting : "No session yet.", ""));
	return e.ignoredDiagnoses > 0 && r.push(`> ${e.ignoredDiagnoses} ${ln.ignored}`, ""), r;
}
function jn(e) {
	let t = en(e), n = [`# AI-DLC adoption diagnosis (live): ${M(t.targetName ?? "Live session")}`, ""];
	t.diagnosis?.provisional && n.push(`> **${j.provisionalChip}.** ${j.provisionalNote}`, ""), n.push(`- Live entry: run by the ${t.operator} ${ln.entry}${t.targetPath ? ` · patient ${N(t.targetPath)}` : ""}`, `- Session: ${e.slot ? N(e.slot) : "—"} · status ${Xe[t.status].label}${e.startedAt ? ` · started ${M(e.startedAt)}` : ""}`, ...t.diagnosis ? [] : [""], ...An(e), "## Treatment and result", "");
	let r = Dn({
		live: e.live,
		relayed: e.relayed
	});
	return n.push(...r.length ? r : ["No treatment result in this session.", ""], "---", "", "Exported from AI-DLC Wall Doctor. Contains only what the live entry shows for this session; nothing was re-measured for the export."), `${n.join("\n")}\n`;
}
function Mn(e) {
	let t = en(e), n = (e) => e.replace(/[^A-Za-z0-9._-]+/g, "-");
	return `wall-doctor-live-${n(t.targetName ?? "session")}-${n(t.timestamp ?? "undated")}.md`;
}
function Nn(e, t = {}) {
	let n = (e) => e.replace(/[^A-Za-z0-9._-]+/g, "-"), r = t.live || t.relayed ? "-live" : "";
	return `wall-doctor-${n(e.id)}-${n(e.measurement.generatedAt)}${r}.md`;
}
// ui/src/imports-area.ts
var Pn = "wall-doctor-imports", Fn = /^[0-9a-f]{16,64}$/, P = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;
function In() {
	let e = /* @__PURE__ */ new Uint8Array(16);
	return globalThis.crypto.getRandomValues(e), Array.from(e, (e) => e.toString(16).padStart(2, "0")).join("");
}
// ui/src/live-imports-list.ts
var Ln = "WALL_DOCTOR_IMPORT_LIST", Rn = "WALL_DOCTOR_IMPORT_LIST_FAILED", zn = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/, Bn = "wall-doctor-imports-list-", Vn = /^\/[A-Za-z0-9._/-]+$/, Hn = (e) => e.length > 1 ? e.replace(/\/+$/, "") : e, Un = (e) => Vn.test(e) && !e.split("/").includes("..");
function Wn(e, t) {
	return `npm --prefix ${Hn(e)} run list-imports -- --nonce ${t}`;
}
function Gn(e, t) {
	return [
		"Wall Doctor imported-project listing, started from the dashboard. Follow these steps exactly.",
		"",
		"1. Run exactly this command. It only lists the project directories in Wall Doctor's managed imports area; it creates, changes and deletes nothing. It waits for the human's approval in the dashboard.",
		`   ${Wn(e, t)}`,
		"   If it is rejected, do not retry and do not run any other command. Reply \"Listing rejected.\" and stop.",
		"2. When it has run, reply \"Listing done.\" and stop. Do not copy or summarize its output.",
		"",
		"Rules: run no shell command other than this one, and no other tool either: do not read, grep or list anything yourself. Never push, open pull requests or issues, or send anything to any external service."
	].join("\n");
}
function Kn(e) {
	let t = /^\s*npm --prefix (\S+) run list-imports -- --nonce (\S+)\s*$/m.exec(e);
	if (!t) return null;
	let n = t[1], r = t[2];
	return !Un(n) || !Fn.test(r) ? null : e.trim() === Gn(n, r).trim() ? {
		appDir: Hn(n),
		nonce: r
	} : null;
}
function qn(e) {
	for (let t of e) {
		if (t.role !== "user") continue;
		let e = Kn(t.content);
		if (e) return e;
	}
	return null;
}
var Jn = /* @__PURE__ */ new Set([
	"shell",
	"execute_bash",
	"bash",
	"run_shell",
	"run_command"
]), Yn = /[;|&$`<>(){}*?!~'"\\\n\r]/;
function Xn(e, t, n, r) {
	let i = (e) => ({
		approvable: !1,
		reason: e
	});
	if (!Jn.has(e.trim().toLowerCase())) return i(`Tool "${e}" is not the listing command`);
	let a = t.trim(), o, s = /^cd\s+(\S+)\s+&&\s+(.*)$/s.exec(a);
	if (s && (o = s[1], a = s[2]), Yn.test(a) || o && Yn.test(o)) return i("Command contains shell metacharacters");
	let c = a.split(/\s+/), l = 0;
	if (c[l++] !== "npm") return i("Not the listing command");
	let u;
	return c[l] === "--prefix" && (u = c[l + 1], l += 2), c[l] !== "run" || c[l + 1] !== "list-imports" || c[l + 2] !== "--" ? i("Not the listing command") : (l += 3, c[l++] !== "--nonce" || c[l++] !== r ? i("Missing or wrong --nonce for this listing") : l === c.length ? (u !== void 0 || o !== void 0) && (u === void 0 || Hn(u) === Hn(n)) && (o === void 0 || Hn(o) === Hn(n)) ? {
		approvable: !0,
		reason: ""
	} : i("Working directory not pinned to the Wall Doctor checkout") : i("Unexpected extra arguments"));
}
function Zn(e) {
	let t = e.trim();
	for (let [e, n] of [[Rn, !0], [Ln, !1]]) {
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
		if (typeof i != "string" || !Un(i) || i.split("/").pop() !== "wall-doctor-imports" || typeof r.exists != "boolean" || !Array.isArray(r.projects)) return null;
		let a = [];
		for (let e of r.projects) {
			let t = e ?? {};
			if (typeof t.name != "string" || typeof t.path != "string" || !zn.test(t.name) || t.path !== `${i}/${t.name}`) return null;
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
function Qn(e, t, n, r) {
	let i = /* @__PURE__ */ new Map(), a, o = !1;
	for (let s of e) if (!(s.index <= t || s.index >= n || !O(s))) for (let e of de(s)) for (let t of e.split(/\r?\n/)) {
		t.includes("WALL_DOCTOR_IMPORT_LIST") && (o = !0);
		let e = Zn(t);
		e && e.nonce === r && (e.ok ? i.set(JSON.stringify(e.list), e.list) : a ??= e.error);
	}
	if (i.size > 1) return { conflict: !0 };
	let s = [...i.values()][0];
	return s ? { list: s } : a === void 0 ? o ? { unrecognised: !0 } : {} : { error: a };
}
function $n(e, t) {
	let n = (e) => ({
		disabled: !0,
		label: e,
		options: [],
		selected: ""
	});
	if (!e) return n("Imported projects not loaded yet. Load them to pick one (a read-only listing that waits for your approval).");
	if (!e.exists) return n("No imports area on the Crew host yet: import a repository by URL first.");
	if (e.projects.length === 0) return n("The imports area is empty: import a repository by URL first.");
	let r = Hn(t.trim());
	return {
		disabled: !1,
		label: `${e.projects.length} imported project(s) in ${e.area}`,
		options: e.projects,
		selected: e.projects.some((e) => e.path === r) ? r : ""
	};
}
var er = "kiro-crew-aidlc-wall-doctor.imports-list.v1", tr = "kiro-crew-aidlc-wall-doctor.imports-list-dismissed.v1", nr = (e) => typeof e == "string" ? e : "", rr = (e, t) => [...e.filter((e) => e !== t), t].slice(-50);
function ir(e) {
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
function ar(e) {
	if (typeof e != "string") return [];
	try {
		let t = JSON.parse(e);
		return Array.isArray(t) ? t.filter((e) => typeof e == "string" && e.startsWith("wall-doctor-imports-list-")) : [];
	} catch {
		return [];
	}
}
function or(e) {
	let t = (t, n) => {
		try {
			return e ? t(e) : n;
		} catch {
			return n;
		}
	};
	return {
		load: () => t((e) => ir(e.getItem(er)), null),
		save: (e) => t((t) => t.setItem(er, JSON.stringify(e)), void 0),
		clear: () => t((e) => e.removeItem(er), void 0),
		dismissed: () => t((e) => ar(e.getItem(tr)), []),
		dismiss: (e) => t((t) => {
			let n = ar(t.getItem(tr));
			t.setItem(tr, JSON.stringify(rr(n, e)));
		}, void 0)
	};
}
var sr = () => {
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
			t = rr(t, e);
		}
	};
};
function cr(e, t = /* @__PURE__ */ new Set()) {
	let n = [];
	for (let r of e) {
		let e = nr(r.key) || nr(r.slot);
		if (!e.startsWith("wall-doctor-imports-list-") || t.has(e)) continue;
		let i = nr(r.agent);
		if (i && !i.includes("diagnostician")) continue;
		let a = Number(e.slice(25));
		n.push({
			slot: e,
			ms: Number.isFinite(a) ? a : 0
		});
	}
	return n.sort((e, t) => t.ms - e.ms);
}
var lr = 18e4, ur = /reject|deny|denied|cancel/i;
function dr(e, t, n) {
	let r = !1, i = !1;
	for (let a of e) {
		if (a.role !== "permission") continue;
		let { tool: e, input: o } = ie(a);
		if (!Xn(e, o, t, n).approvable) {
			i = !0;
			continue;
		}
		let s = a.meta.resolved;
		s && !(typeof s == "string" && ur.test(s)) && (r = !0);
	}
	return {
		approved: r,
		foreign: i
	};
}
function fr(e) {
	let t;
	for (let n of e) {
		if (n.role === "user" || n.role === "permission" || O(n)) continue;
		let e = n.content.trim();
		e === "Listing rejected." ? t = "rejected" : e === "Listing done." && (t = "done");
	}
	return t;
}
var pr = (e) => `${e.id}#${e.mid}`, mr = (e) => e instanceof Error ? e.message : String(e), hr = "Imports area not listed:";
function gr(e, t = () => /* @__PURE__ */ new Date(), n = In, r = sr()) {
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
	}, _ = () => t().getTime() - c >= lr, v = (e) => ({
		phase: "failed",
		error: `${hr} no listing output appeared in session ${e} within ${lr / 6e4} minutes.`
	}), y = (e, n) => {
		let r = i.appDir, s = i.slot, d = Qn(e, -1, Infinity, a), f = dr(e, r, a);
		f.foreign && (u = !0);
		let p = o || f.approved, m = d.conflict || d.list || d.error !== void 0 || d.unrecognised;
		if (m && u) return {
			phase: "failed",
			error: `${hr} the listing session also holds a permission request (pending or decided) for a command other than the pinned listing, so its output was not used.`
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
			error: `${hr} listing output not recognised (the command printed a listing line this page does not accept, for example a path outside letters, digits and . _ - /).`
		} : {
			phase: "failed",
			error: `${hr} ${d.error}`
		};
		if (n > 0) return c = t().getTime(), l = 0, null;
		let h = fr(e);
		return h === "rejected" ? {
			phase: "failed",
			error: "Listing rejected."
		} : h === "done" ? ++l >= 2 ? {
			phase: "failed",
			error: m ? `${hr} the listing in session ${s} was not approved from this page (and no approved listing request is shown in the session), so it was not used.` : `${hr} session ${s} finished, but no listing output from the command was found in its history.`
		} : null : (l = 0, _() ? v(s) : null);
	}, x = async () => {
		if (!e || !i.slot || !i.appDir || i.phase !== "waiting") return;
		let t = i.slot, n = i.appDir, r = () => i.phase === "waiting" && i.slot === t, o;
		try {
			o = await e.readHistory(t);
		} catch (e) {
			if (!r()) return;
			_() ? g(v(t)) : p({ error: `Could not read the listing session: ${mr(e)}` });
			return;
		}
		if (!r()) return;
		let s = ae(o, t).filter((e) => !d.has(pr(e))).map((e) => ({
			key: pr(e),
			approval: e,
			...Xn(e.tool, e.input, n, a)
		})), c = ue(o), l = y(o, s.length);
		l ? g({
			stats: c,
			...l
		}) : p({
			pending: s,
			stats: c
		});
	}, S = async (n, r) => {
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
					error: `Decision not sent: ${mr(e)}`
				});
				return;
			}
			d.add(n), p({
				deciding: void 0,
				pending: i.pending.filter((e) => e.key !== n)
			}), r === "rejected" ? g({
				phase: "failed",
				error: "Listing rejected."
			}) : (o = !0, c = t().getTime(), l = 0, h(), await x());
		}
	}, C = (e, n = {}) => {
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
			let n = r.load(), c = new Set(r.dismissed()), l = new Set(t.map((e) => nr(e.key) || nr(e.slot)));
			n && !l.has(n.slot) && r.clear();
			let u = n && l.has(n.slot) && !c.has(n.slot) ? [n.slot] : [], f = [...u, ...cr(t, c).map((e) => e.slot).filter((e) => !u.includes(e))];
			for (let t of f.slice(0, 3)) {
				let r = await e.readHistory(t).catch(() => null), c = r ? qn(r) : null;
				if (c) {
					if (i.phase !== "idle") return;
					a = c.nonce, o = n?.slot === t && n.approved, s = !1, d.clear(), C(t, {
						appDir: c.appDir,
						rediscovered: !0,
						pending: [],
						error: void 0
					}), await x();
					return;
				}
			}
		},
		async start(c) {
			if (e && i.phase !== "starting" && i.phase !== "waiting") {
				if (!Un(c)) p({
					phase: "failed",
					error: "Wall Doctor checkout: use an absolute path of letters, digits and . _ - / only"
				});
				else if (o = !1, s = !1, l = 0, d.clear(), a = n(), !Fn.test(a)) p({
					phase: "failed",
					error: "Could not create a listing nonce"
				});
				else {
					r.clear(), p({
						phase: "starting",
						appDir: Hn(c),
						slot: void 0,
						rediscovered: !1,
						pending: [],
						stats: void 0,
						error: void 0
					});
					try {
						await e.startSession(`${Bn}${t().getTime()}`, b, Gn(Hn(c), a), (e) => m() === "starting" && (C(e), !0));
					} catch (e) {
						let t = e instanceof D ? e.slot : void 0;
						if (t === void 0 || i.slot !== t) {
							let t = m();
							(t === "starting" || t === "waiting") && p({
								phase: "failed",
								error: `Listing session not started: ${mr(e)}`
							});
							return;
						}
						if (e instanceof D && e.status !== void 0) {
							g({
								phase: "failed",
								error: `Listing session not started: ${mr(e)}`
							});
							return;
						}
						p({ error: `The listing prompt's receipt could not be read (${mr(e)}); following the session.` });
					}
					await x();
				}
			}
		},
		refresh: x,
		approve: (e) => S(e, "approved"),
		reject: (e) => S(e, "rejected"),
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
var _r = "WALL_DOCTOR_IMPORT", vr = "WALL_DOCTOR_IMPORT_FAILED", yr = /^https:\/\/[A-Za-z0-9.:/_-]+$/, br = /^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)*$/, xr = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/, Sr = /* @__PURE__ */ new Set([
	"localhost",
	"local",
	"localdomain",
	"internal",
	"lan",
	"home",
	"arpa"
]);
function Cr(e) {
	let t = e.toLowerCase().split("."), n = t[t.length - 1];
	if (/^[0-9]+$/.test(n)) {
		if (t.length !== 4 || !t.every((e) => /^(0|[1-9][0-9]{0,2})$/.test(e) && Number(e) <= 255)) return "numeric hosts must be a plain dotted IPv4 address";
		let [e, n, r] = t.map(Number);
		return e === 0 || e === 10 || e === 127 || e === 100 && n >= 64 && n <= 127 || e === 169 && n === 254 || e === 172 && n >= 16 && n <= 31 || e === 192 && n === 168 || e === 192 && n === 0 && r === 0 || e === 198 && (n === 18 || n === 19) || e >= 224 ? "loopback, link-local, private and reserved addresses are not accepted" : "";
	}
	return t.length < 2 ? "single-label hosts are not accepted" : Sr.has(n) ? "local and internal host names are not accepted" : "";
}
function wr(e) {
	let t = e.trim(), n = (e) => ({
		ok: !1,
		error: e
	});
	if (t === "") return n("enter a repository URL");
	if (t.length > 300) return n("URL is longer than 300 characters");
	if (!t.startsWith("https://")) return n("only https:// URLs are accepted");
	if (!yr.test(t)) return n("URL may contain only letters, digits and . : / _ - (no credentials, query, fragment or encoding)");
	let r = t.slice(8).replace(/\/+$/, ""), i = r.indexOf("/");
	if (i < 0) return n("URL needs an owner and a repository path");
	let a = /^([^:]+)(?::(\d{1,5}))?$/.exec(r.slice(0, i));
	if (!a || !br.test(a[1])) return n("URL host is not valid");
	let o = Cr(a[1]);
	if (o) return n(`URL host: ${o}`);
	if (a[2] !== void 0 && (Number(a[2]) < 1 || Number(a[2]) > 65535)) return n("URL port is not valid");
	let s = r.slice(i + 1).split("/");
	if (s.length < 2) return n("URL needs an owner and a repository path");
	if (!s.every((e) => xr.test(e))) return n("URL path segments must be plain names (no empty, '.', '..' or leading '-')");
	let c = s[s.length - 1], l = c.endsWith(".git") ? c.slice(0, -4) : c;
	return xr.test(l) ? {
		ok: !0,
		url: `https://${r}`,
		name: l
	} : n("URL does not name a repository");
}
var Tr = /^\/[A-Za-z0-9._/-]+$/, Er = (e) => e.length > 1 ? e.replace(/\/+$/, "") : e;
function Dr(e, t, n) {
	return `npm --prefix ${Er(e)} run import-repo -- ${t} --nonce ${n}`;
}
function Or(e, t, n) {
	return [
		"Wall Doctor repository import, started from the dashboard. Follow these steps exactly.",
		"",
		"1. Run exactly this command. It shallow-clones the repository into Wall Doctor's managed imports area (nothing else is written) and waits for the human's approval in the dashboard.",
		`   ${Dr(e, t, n)}`,
		"   If it is rejected, do not retry and do not run any other command. Reply \"Import rejected; nothing was cloned.\" and stop.",
		`2. When it has run, copy the line that starts with ${_r} (or ${vr}) from its output into your reply, verbatim.`,
		"",
		"Rules: run no shell command other than this one, and no other tool either: do not read, grep or list the clone, and do not diagnose or modify it. Never push, open pull requests or issues, or send anything to the source repository or any external service."
	].join("\n");
}
var kr = /* @__PURE__ */ new Set([
	"shell",
	"execute_bash",
	"bash",
	"run_shell",
	"run_command"
]), Ar = /[;|&$`<>(){}*?!~'"\\\n\r]/;
function jr(e, t, n, r, i) {
	let a = (e) => ({
		approvable: !1,
		reason: e
	});
	if (!kr.has(e.trim().toLowerCase())) return a(`Tool "${e}" is not the import command`);
	let o = t.trim(), s, c = /^cd\s+(\S+)\s+&&\s+(.*)$/s.exec(o);
	if (c && (s = c[1], o = c[2]), Ar.test(o) || s && Ar.test(s)) return a("Command contains shell metacharacters");
	let l = o.split(/\s+/), u = 0;
	if (l[u++] !== "npm") return a("Not the import command");
	let d;
	if (l[u] === "--prefix" && (d = l[u + 1], u += 2), l[u] !== "run" || l[u + 1] !== "import-repo" || l[u + 2] !== "--") return a("Not the import command");
	u += 3;
	let f = l[u++];
	return l[u++] !== "--nonce" || l[u++] !== i ? a("Missing or wrong --nonce for this import") : u === l.length ? f === r ? (d !== void 0 || s !== void 0) && (d === void 0 || Er(d) === Er(n)) && (s === void 0 || Er(s) === Er(n)) ? {
		approvable: !0,
		reason: ""
	} : a("Working directory not pinned to the Wall Doctor checkout") : a("Repository URL is not the requested one") : a("Unexpected extra arguments");
}
var Mr = /^[A-Za-z0-9_][A-Za-z0-9._-]*-[0-9a-f]{8}$/;
function Nr(e, t, n) {
	let r = (e) => Tr.test(e) && !e.split("/").includes("..");
	if (!r(e) || !r(t) || e.split("/").pop() !== "wall-doctor-imports") return !1;
	let i = t.slice(e.length + 1);
	return t.startsWith(`${e}/`) && Mr.test(i) && i.startsWith(`${n}-`) && i.length === n.length + 9;
}
function Pr(e) {
	let t = e.trim();
	for (let [e, n] of [[vr, !0], [_r, !1]]) {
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
		} : null : typeof r.name != "string" || typeof r.area != "string" || typeof r.path != "string" || !Nr(r.area, r.path, r.name) ? null : {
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
var Fr = "wall-doctor-import-", Ir = (e) => e.startsWith("wall-doctor-import-") && /^[0-9]+$/.test(e.slice(19));
function Lr(e) {
	let t = /^\s*npm --prefix (\S+) run import-repo -- (\S+) --nonce (\S+)\s*$/m.exec(e);
	if (!t) return null;
	let n = t[1], r = t[2], i = t[3], a = wr(r);
	return !Tr.test(n) || n.split("/").includes("..") || !a.ok || a.url !== r || !Fn.test(i) ? null : e.trim() === Or(n, r, i).trim() ? {
		appDir: Er(n),
		url: r,
		nonce: i
	} : null;
}
function Rr(e) {
	for (let t of e) {
		if (t.role !== "user") continue;
		let e = Lr(t.content);
		if (e) return e;
	}
	return null;
}
var zr = "kiro-crew-aidlc-wall-doctor.import.v1", Br = "kiro-crew-aidlc-wall-doctor.import-dismissed.v1", Vr = (e) => typeof e == "string" ? e : "", Hr = (e, t) => [...e.filter((e) => e !== t), t].slice(-50);
function Ur(e) {
	if (typeof e != "string") return null;
	try {
		let t = JSON.parse(e);
		return !t || t.v !== 1 || typeof t.slot != "string" || !Ir(t.slot) || typeof t.approved != "boolean" ? null : {
			v: 1,
			slot: t.slot,
			approved: t.approved
		};
	} catch {
		return null;
	}
}
function Wr(e) {
	if (typeof e != "string") return [];
	try {
		let t = JSON.parse(e);
		return Array.isArray(t) ? t.filter((e) => typeof e == "string" && Ir(e)) : [];
	} catch {
		return [];
	}
}
function Gr(e) {
	let t = (t, n) => {
		try {
			return e ? t(e) : n;
		} catch {
			return n;
		}
	};
	return {
		load: () => t((e) => Ur(e.getItem(zr)), null),
		save: (e) => t((t) => t.setItem(zr, JSON.stringify(e)), void 0),
		clear: () => t((e) => e.removeItem(zr), void 0),
		dismissed: () => t((e) => Wr(e.getItem(Br)), []),
		dismiss: (e) => t((t) => {
			let n = Wr(t.getItem(Br));
			t.setItem(Br, JSON.stringify(Hr(n, e)));
		}, void 0)
	};
}
var Kr = () => {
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
			t = Hr(t, e);
		}
	};
};
function qr(e, t = /* @__PURE__ */ new Set()) {
	let n = [];
	for (let r of e) {
		let e = Vr(r.key) || Vr(r.slot);
		if (!Ir(e) || t.has(e)) continue;
		let i = Vr(r.agent);
		(!i || i.includes("diagnostician")) && n.push({
			slot: e,
			ms: Number(e.slice(19))
		});
	}
	return n.sort((e, t) => t.ms - e.ms);
}
var Jr = 36e4, Yr = "Import rejected; nothing was cloned.", Xr = /reject|deny|denied|cancel/i;
function Zr(e, t, n, r) {
	let i = !1, a = !1;
	for (let o of e) {
		if (o.role !== "permission") continue;
		let { tool: e, input: s } = ie(o);
		if (!jr(e, s, t, n, r).approvable) {
			a = !0;
			continue;
		}
		let c = o.meta.resolved;
		c && !(typeof c == "string" && Xr.test(c)) && (i = !0);
	}
	return {
		approved: i,
		foreign: a
	};
}
function Qr(e, t, n) {
	let r = /* @__PURE__ */ new Map(), i, a;
	for (let o of e) if (o.role !== "user" && o.role !== "permission") for (let e of de(o)) for (let s of e.split(/\r?\n/)) {
		let e = Pr(s);
		e && e.nonce === n && (e.ok && e.imported.url !== t || (O(o) ? e.ok ? r.set(e.imported.path, e.imported) : i ??= e.error : e.ok && (a = e.imported)));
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
function $r(e, t) {
	let n;
	for (let r of e) if (!(r.role === "user" || r.role === "permission" || O(r))) {
		if (r.content.trim() === "Import rejected; nothing was cloned.") n = "rejected";
		else for (let e of r.content.split(/\r?\n/)) Pr(e)?.nonce === t && (n = "done");
	}
	return n;
}
var ei = (e) => `${e.id}#${e.mid}`, ti = (e) => e instanceof Error ? e.message : String(e), ni = "Import result not adopted:", ri = /* @__PURE__ */ new Set([
	"imported",
	"failed",
	"ended"
]);
function ii(e, t = () => /* @__PURE__ */ new Date(), n = In, r = Kr()) {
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
	}, _ = () => t().getTime() - s >= Jr, v = (e) => ({
		phase: "ended",
		error: `${ni} no ${_r} line from the import command appeared in session ${e} within ${Jr / 6e4} minutes.`
	}), y = (e, n) => {
		let r = i.appDir, u = i.url, d = i.slot, f = Qr(e, u, a), p = Zr(e, r, u, a);
		p.foreign && (l = !0);
		let m = o || p.approved, h = f.conflict || f.imported || f.failure !== void 0;
		if (h && l) return {
			phase: "failed",
			error: `${ni} the import session also holds a permission request (pending or decided) for a command other than the pinned import, so its output was not used.`
		};
		if (h && m) return f.conflict ? {
			phase: "failed",
			error: "Conflicting import results in the session; none was used as the patient repo."
		} : f.imported ? {
			phase: "imported",
			imported: f.imported,
			list: Qn(e, -1, Infinity, a).list,
			error: void 0
		} : {
			phase: "failed",
			error: `Import failed: ${f.failure}`
		};
		if (n > 0) return s = t().getTime(), c = 0, null;
		let g = $r(e, a);
		return g === "rejected" ? {
			phase: "failed",
			error: Yr
		} : g === "done" ? ++c >= 2 ? h ? {
			phase: "failed",
			error: `${ni} the import in session ${d} was not approved from this page (and no approved import request is shown in the session), so its result was not used.`
		} : {
			phase: "ended",
			error: `${ni} session ${d} finished, but no ${_r} line from the import command was found in its history.`
		} : null : (c = 0, _() ? v(d) : null);
	}, x = async () => {
		if (!e || !i.slot || !i.appDir || !i.url || i.phase !== "waiting") return;
		let t = i.slot, n = i.appDir, r = i.url, o = () => i.phase === "waiting" && i.slot === t, s;
		try {
			s = await e.readHistory(t);
		} catch (e) {
			if (!o()) return;
			_() ? g(v(t)) : p({ error: `Could not read the import session: ${ti(e)}` });
			return;
		}
		if (!o()) return;
		let c = ae(s, t).filter((e) => !d.has(ei(e))).map((e) => ({
			key: ei(e),
			approval: e,
			...jr(e.tool, e.input, n, r, a)
		})), l = ue(s), u = Qr(s, r, a).relayed, f = y(s, c.length);
		f ? g({
			stats: l,
			relayed: u,
			...f
		}) : p({
			pending: c,
			stats: l,
			relayed: u
		});
	}, S = async (n, r) => {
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
					error: `Decision not sent: ${ti(e)}`
				});
				return;
			}
			d.add(n), p({
				deciding: void 0,
				pending: i.pending.filter((e) => e.key !== n)
			}), r === "rejected" ? g({
				phase: "failed",
				error: Yr
			}) : (o = !0, s = t().getTime(), c = 0, h(), await x());
		}
	}, C = (e, n = {}) => {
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
			let n = r.load(), s = new Set(r.dismissed()), c = new Set(t.map((e) => Vr(e.key) || Vr(e.slot)));
			n && !c.has(n.slot) && r.clear();
			let l = n && c.has(n.slot) && !s.has(n.slot) ? [n.slot] : [], u = [...l, ...qr(t, s).map((e) => e.slot).filter((e) => !l.includes(e))];
			for (let t of u.slice(0, 3)) {
				let r = await e.readHistory(t).catch(() => null), s = r ? Rr(r) : null;
				if (s) {
					if (i.phase !== "idle") return;
					a = s.nonce, o = n?.slot === t && n.approved, d.clear(), C(t, {
						appDir: s.appDir,
						url: s.url,
						rediscovered: !0,
						pending: [],
						imported: void 0,
						relayed: void 0,
						list: void 0,
						stats: void 0,
						error: void 0
					}), await x();
					return;
				}
			}
		},
		async start(s, f) {
			if (!e) return;
			let h = wr(f), _ = Tr.test(s) && !s.split("/").includes("..");
			if (!h.ok || !_) {
				p({
					phase: "failed",
					error: h.ok ? "Wall Doctor checkout: use an absolute path of letters, digits and . _ - / only" : `Repository URL: ${h.error}`
				});
				return;
			}
			if (i.slot && !ri.has(i.phase) && r.dismiss(i.slot), o = !1, c = 0, l = !1, d.clear(), a = n(), !Fn.test(a)) {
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
				appDir: Er(s),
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
				y = await e.startSession(`${Fr}${t().getTime()}`, b, Or(s, h.url, a), (e) => v !== u || m() !== "starting" ? !1 : (C(e), !0));
			} catch (e) {
				if (v !== u) return;
				let t = e instanceof D ? e.slot : void 0;
				if (t === void 0 || i.slot !== t) {
					let t = m();
					(t === "starting" || t === "waiting") && p({
						phase: "failed",
						error: `Import session not started: ${ti(e)}`
					});
					return;
				}
				if (e instanceof D && e.status !== void 0) {
					g({
						phase: "failed",
						error: `Import session not started: ${ti(e)}`
					});
					return;
				}
				p({ error: `The import prompt's receipt could not be read (${ti(e)}); following the session.` }), await x();
				return;
			}
			v === u && (m() === "starting" && C(y), await x());
		},
		refresh: x,
		approve: (e) => S(e, "approved"),
		reject: (e) => S(e, "rejected")
	};
}
// ui/src/live-form.ts
var ai = /^\/[A-Za-z0-9._/-]+$/;
function oi(e) {
	return ai.test(e) && !e.split("/").includes("..");
}
function si(e) {
	return e.length > 1 ? e.replace(/\/+$/, "") : e;
}
var ci = ".wall-doctor";
function li(e) {
	if (!e || !oi(e)) return null;
	let t = `/${ci}/${Pn}`, n = si(e);
	if (!n.endsWith(t)) return null;
	let r = n.slice(0, -t.length);
	return r.length > 1 ? r : null;
}
function ui(e) {
	if (!oi(e)) return null;
	let t = /^(\/home\/[^/]+|\/Users\/[^/]+|\/root)(?:\/|$)/.exec(si(e));
	return t ? t[1] : null;
}
function di(e, t) {
	let n = li(e);
	if (n) return {
		home: n,
		source: "imports-area"
	};
	let r = ui(t.trim());
	return r ? {
		home: r,
		source: "checkout"
	} : null;
}
var fi = {
	"imports-area": "the imports area the last listing reported",
	checkout: "the Wall Doctor checkout path"
}, pi = `${ci}/copies`;
function mi(e, t = Math.random) {
	let n = (e, t = 2) => String(e).padStart(t, "0");
	return `${`${e.getUTCFullYear()}${n(e.getUTCMonth() + 1)}${n(e.getUTCDate())}`}-${`${n(e.getUTCHours())}${n(e.getUTCMinutes())}${n(e.getUTCSeconds())}`}-${Math.floor(t() * 65536).toString(16).padStart(4, "0").slice(-4)}`;
}
function hi(e) {
	return Se(e.trim()).replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^[.-]+/, "") || "patient";
}
function gi(e, t, n) {
	if (!e.trim()) return {
		ok: !1,
		reason: "Choose the patient repo first."
	};
	if (!t) return {
		ok: !1,
		reason: "The home directory on the Crew host is not known yet: load the imported projects (the listing reports it) or enter a Wall Doctor checkout under /home/<user>, /Users/<user> or /root. Or enter a copy directory yourself."
	};
	let r = `${t.home}/${pi}/${hi(e)}-${n}`;
	return oi(r) ? {
		ok: !0,
		path: r,
		home: t
	} : {
		ok: !1,
		reason: "The generated path is not usable."
	};
}
function _i(e, t) {
	return e.trim() || (t.ok ? t.path : "");
}
var vi = ["dead-memo-cli", "dead-link-cli"], yi = ["healthy-mini"], bi = {
	imported: "Imported projects",
	watched: "Watched by the Bot (expected locations, not checked on the host)",
	recent: "Recently used on this page"
};
function xi(e) {
	let t = [], n = /* @__PURE__ */ new Set(), r = (e, r, i) => {
		let a = si(i.trim());
		oi(a) && !n.has(a) && (n.add(a), t.push({
			group: e,
			name: r,
			path: a
		}));
	};
	for (let t of e.imported) r("imported", t.name, t.path);
	let i = si(e.appDir.trim());
	if (oi(i)) {
		let e = i.slice(0, i.lastIndexOf("/"));
		if (e) for (let t of vi) r("watched", t, `${e}/${t}`);
		for (let e of yi) r("watched", `${e} (fixture)`, `${i}/fixtures/${e}`);
	}
	for (let t of e.recent) r("recent", Se(t), t);
	return t;
}
function Si(e, t) {
	let n = si(t.trim());
	return e.some((e) => e.path === n) ? n : "";
}
var Ci = "kiro-crew-aidlc-wall-doctor.recent-patients.v1";
function wi(e) {
	if (typeof e != "string") return [];
	try {
		let t = JSON.parse(e);
		if (!Array.isArray(t)) return [];
		let n = [];
		for (let e of t) {
			if (typeof e != "string" || e.length > 4096) continue;
			let t = si(e);
			oi(t) && !n.includes(t) && n.push(t);
		}
		return n.slice(0, 8);
	} catch {
		return [];
	}
}
function Ti(e, t) {
	let n = si(t.trim());
	return oi(n) ? [n, ...e.filter((e) => e !== n)].slice(0, 8) : e.slice(0, 8);
}
function Ei(e, t = Ci) {
	let n = () => {
		try {
			return e ? wi(e.getItem(t)) : [];
		} catch {
			return [];
		}
	};
	return {
		load: n,
		add(r) {
			let i = Ti(n(), r);
			try {
				e?.setItem(t, JSON.stringify(i));
			} catch {}
			return i;
		}
	};
}
var Di = "/api/apps/kiro-crew-aidlc-wall-doctor";
function Oi(e) {
	if (!e || typeof e != "object" || Array.isArray(e)) return { reason: "the install record could not be read" };
	let t = e;
	if (t.name !== void 0 && t.name !== "kiro-crew-aidlc-wall-doctor") return { reason: "the install record names another app" };
	if (t.origin !== "local") return { reason: `the app was not installed from a local folder (origin: ${typeof t.origin == "string" && t.origin ? t.origin : "not given"})` };
	let n = typeof t.source == "string" ? si(t.source.trim()) : "";
	return oi(n) ? { path: n } : { reason: "the install record names no usable folder as its source" };
}
async function ki(e) {
	if (!e) return {
		status: "unavailable",
		reason: "no Gateway client"
	};
	let t;
	try {
		t = await e(Di);
	} catch (e) {
		return {
			status: "unavailable",
			reason: `the install record could not be read (${e instanceof Error ? e.message : String(e)})`
		};
	}
	let n = Oi(t);
	return "path" in n ? {
		status: "found",
		path: n.path
	} : {
		status: "unavailable",
		reason: n.reason
	};
}
// ui/src/recorded-results.ts
var Ai = "import:", ji = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/;
function Mi(e) {
	if (!e.startsWith("/") || e.split("/").includes("..")) return !1;
	let t = e.split("/").filter(Boolean);
	return t.length >= 2 && t.at(-2) === "wall-doctor-imports" && ji.test(t.at(-1));
}
var Ni = (e) => /^\d{4}-\d{2}-\d{2}/.exec(e)?.[0];
function Pi(e) {
	let t = e.config?.target, n = e.diagnosis?.fromTool ? e.diagnosis.diagnosis : void 0;
	if (!t || !n || !Mi(t)) return [];
	let r = Ni(n.generatedAt);
	return [{
		id: `${Ai}${t}`,
		name: Se(t),
		path: t,
		diagnosis: n,
		...r ? { date: r } : {}
	}];
}
var Fi = (e, t) => e.diagnosis.generatedAt < t.diagnosis.generatedAt ? 1 : e.diagnosis.generatedAt > t.diagnosis.generatedAt ? -1 : 0;
function Ii(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		let e = t.get(n.projectKey) ?? [];
		e.some((e) => e.id === n.id) || e.push(n), t.set(n.projectKey, e);
	}
	return [...t.values()].map((e) => e.sort(Fi)).sort((e, t) => Fi(e[0], t[0]));
}
function Li(e) {
	let t = Ni(e.diagnosis.generatedAt);
	return `${e.diagnosis.targetName} · Bot check-in${t ? ` · ${t}` : ""}`;
}
function Ri(e) {
	let t = (e) => e.slice(0, 10), n = /* @__PURE__ */ new Map();
	for (let t of e.events) n.set(t.path, t);
	let r = [...n.values()].sort((e, t) => e.seenAt < t.seenAt ? 1 : e.seenAt > t.seenAt || e.path < t.path ? -1 : +(e.path > t.path)), i = r.slice(0, 3).map((e) => `${e.path} ${e.change} (first seen in the ${t(e.seenAt)} check-in)`), a = r.length - i.length, o = i.length === 0 ? "no differences between check-ins" : [...i, ...a > 0 ? [`and ${a} more`] : []].join("; "), s = [`Rules since observation start (${t(e.observedSince)}): ${o}.`, `Rule files in the ${t(e.lastAt)} check-in: ${e.ruleFiles}.`];
	return e.eventsOmitted > 0 && s.push(`${e.eventsOmitted} older change(s) not listed.`), e.definitionChangedAt !== null && s.push(`The rule-file definition changed in the ${t(e.definitionChangedAt)} check-in; later check-ins are not compared.`), e.incomplete && s.push("Incomplete: some rule files could not be read, were over the cap, or older check-ins were not read, so not every change is shown."), s.join(" ");
}
function zi(e, t, n = []) {
	return [
		...e.map((e) => ({
			value: e.id,
			label: e.tabLabel,
			group: "dataset"
		})),
		...Pi(t).map((e) => ({
			value: e.id,
			label: e.date ? `${e.name} · diagnosed ${e.date}` : e.name,
			group: "import"
		})),
		...Ii(n).map((e) => ({
			value: e[0].id,
			label: Li(e[0]),
			group: "checkin"
		}))
	];
}
function Bi(e, t, n, r = []) {
	if (e === "live-session") return { kind: "live" };
	let i = Pi(n).find((t) => t.id === e);
	if (i) return {
		kind: "import",
		entry: i
	};
	for (let t of Ii(r)) {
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
function Vi(e) {
	switch (e.kind) {
		case "live": return "";
		case "dataset": return e.dataset.id;
		case "import": return e.entry.id;
		case "checkin": return e.history[0].id;
	}
}
// ui/src/rules-manifest.ts
var Hi = "wall-doctor/rules-manifest@1", Ui = "kiro-crew-aidlc-wall-doctor.rules.v1", Wi = /* @__PURE__ */ new Set(["CLAUDE.md", "AGENTS.md"]), Gi = /* @__PURE__ */ new Set([
	"outside-root",
	"io-error",
	"not-regular"
]), Ki = /* @__PURE__ */ new Set([
	"added",
	"removed",
	"changed"
]), qi = /^[0-9a-f]{64}$/, Ji = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, Yi = /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/, Xi = (e) => {
	if (typeof e != "string" || !Ji.test(e)) return !1;
	let t = new Date(e);
	return !Number.isNaN(t.getTime()) && t.toISOString() === e;
}, Zi = (e) => typeof e == "object" && e && !Array.isArray(e) ? e : void 0, Qi = (e) => typeof e == "number" && Number.isSafeInteger(e) && e >= 0, $i = (e, t) => Object.keys(e).length === t.length && t.every((t) => Object.hasOwn(e, t));
function ea(e) {
	return typeof e == "string" && e.length > 0 && e.length <= 512 && !e.startsWith("/") && !Yi.test(e) && e.split("/").every((e) => e !== "" && e !== "." && e !== "..");
}
var ta = (e) => Wi.has(e) || e.startsWith(".kiro/steering/") && e.endsWith(".md");
function na(e) {
	let t = Zi(e);
	if (!t || !ea(t.path) || typeof t.origin != "string" || !(t.origin === "steering" ? t.path.startsWith(".kiro/steering/") && t.path.endsWith(".md") : Wi.has(t.origin) && t.origin === t.path)) return !1;
	if (Object.hasOwn(t, "unreadable")) return $i(t, [
		"path",
		"origin",
		"unreadable"
	]) && typeof t.unreadable == "string" && Gi.has(t.unreadable);
	let n = Object.hasOwn(t, "symlink");
	return $i(t, n ? [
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
	]) && Qi(t.bytes) && typeof t.sha256 == "string" && qi.test(t.sha256) && (!n || t.symlink === !0);
}
function ra(e) {
	let t = Zi(e);
	if (!t || !$i(t, [
		"schema",
		"algorithm",
		"complete",
		"omitted",
		"files"
	]) || t.schema !== "wall-doctor/rules-manifest@1" || t.algorithm !== "sha256" || typeof t.complete != "boolean" || !Qi(t.omitted) || t.complete !== (t.omitted === 0) || !Array.isArray(t.files) || t.files.length > 500) return !1;
	let n;
	for (let e of t.files) {
		if (!na(e)) return !1;
		let t = e.path;
		if (n !== void 0 && !(n < t)) return !1;
		n = t;
	}
	return !0;
}
var ia = [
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
function aa(e) {
	let t = Zi(e);
	if (!t || !$i(t, ia) || typeof t.projectKey != "string" || !P.test(t.projectKey) || t.manifestSchema !== "wall-doctor/rules-manifest@1" || !Xi(t.observedSince) || !Xi(t.lastAt) || t.lastAt < t.observedSince || !Qi(t.observations) || t.observations < 1 || !Qi(t.ruleFiles) || !Array.isArray(t.events) || t.events.length > 20 || !Qi(t.eventsOmitted) || typeof t.incomplete != "boolean" || !(t.definitionChangedAt === null || Xi(t.definitionChangedAt)) || t.definitionChangedAt !== null && !t.incomplete) return null;
	let n = t.observedSince, r = t.lastAt, i = [];
	for (let e of t.events) {
		let t = Zi(e);
		if (!t || !$i(t, [
			"path",
			"change",
			"seenAt"
		]) || !ea(t.path) || !ta(t.path) || typeof t.change != "string" || !Ki.has(t.change) || !Xi(t.seenAt) || !(t.seenAt > n && t.seenAt <= r) || i.length > 0 && t.seenAt < i.at(-1).seenAt) return null;
		i.push({
			path: t.path,
			change: t.change,
			seenAt: t.seenAt
		});
	}
	return {
		projectKey: t.projectKey,
		manifestSchema: Hi,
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
function oa(e) {
	if (!Array.isArray(e) || e.length > 200) return null;
	let t = [];
	for (let n of e) {
		let e = aa(n);
		if (!e || t.some((t) => t.projectKey === e.projectKey)) return null;
		t.push(e);
	}
	return t;
}
function sa(e, t) {
	return t === void 0 ? void 0 : e.find((e) => e.projectKey === t);
}
function ca(e) {
	if (typeof e != "string") return [];
	try {
		let t = Zi(JSON.parse(e));
		return !t || t.v !== 1 ? [] : oa(t.observations) ?? [];
	} catch {
		return [];
	}
}
var la = (e) => JSON.stringify({
	v: 1,
	observations: e
});
function ua(e) {
	let t = (t, n) => {
		try {
			return e ? t(e) : n;
		} catch {
			return n;
		}
	};
	return {
		load: () => t((e) => ca(e.getItem(Ui)), []),
		save: (e) => t((t) => t.setItem(Ui, la(e)), void 0),
		clear: () => t((e) => e.removeItem(Ui), void 0)
	};
}
var da = () => {
	let e = null;
	return {
		load: () => ca(e),
		save: (t) => {
			e = la(t);
		},
		clear: () => {
			e = null;
		}
	};
}, fa = "pattern-count", pa = /^[a-z0-9][a-z0-9._-]{0,63}$/, ma = "kiro-crew-aidlc-wall-doctor.experiments.v2", ha = [
	"insufficient-opportunities",
	"checker-changed",
	"ceiling",
	"incomplete-observation",
	"small-effect"
], ga = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, _a = /^[0-9a-f]{64}$/, va = /^[A-Za-z0-9][A-Za-z0-9._:@+/-]{0,99}$/, ya = /^[a-z0-9][a-z0-9-]{0,63}$/, ba = /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/, xa = /* @__PURE__ */ new Set([
	"added",
	"removed",
	"changed"
]), F = (e) => {
	if (typeof e != "string" || !ga.test(e)) return !1;
	let t = new Date(e);
	return !Number.isNaN(t.getTime()) && t.toISOString() === e;
}, I = (e) => typeof e == "object" && e && !Array.isArray(e) ? e : void 0, Sa = (e) => typeof e == "number" && Number.isSafeInteger(e) && e >= 0, L = (e, t) => Object.keys(e).length === t.length && t.every((t) => Object.hasOwn(e, t)), Ca = (e, t) => e === null || typeof e == "number" && Number.isFinite(e) && e >= t && e <= 1, wa = (e) => typeof e == "string" && va.test(e), Ta = (e, t) => typeof e == "string" && e.trim() !== "" && e.length <= t && !ba.test(e), Ea = (e) => typeof e == "string" && _a.test(e);
function Da(e) {
	let t = I(e);
	return !t || !L(t, ["opportunities", "violations"]) || !Sa(t.opportunities) || !Sa(t.violations) || t.violations > t.opportunities ? null : {
		opportunities: t.opportunities,
		violations: t.violations
	};
}
function Oa(e) {
	let t = I(e);
	return !t || !L(t, [
		"id",
		"version",
		"source"
	]) || !(t.source === "unknown" ? t.id === "auto" && t.version === null : t.source === "declared" && wa(t.id) && t.id !== "auto" && (t.version === null || wa(t.version))) ? null : {
		id: t.id,
		version: t.version,
		source: t.source
	};
}
function ka(e) {
	let t = I(e);
	if (!t || !L(t, [
		"value",
		"reasons",
		"baselineRate",
		"postRate",
		"drop"
	]) || t.value !== "working" && t.value !== "not-working" && t.value !== "undetermined" || !Array.isArray(t.reasons) || !Ca(t.baselineRate, 0) || !Ca(t.postRate, 0) || !Ca(t.drop, -1)) return null;
	let n = [], r = -1;
	for (let e of t.reasons) {
		let t = ha.indexOf(e);
		if (t <= r) return null;
		r = t, n.push(e);
	}
	let i = t.value;
	return i === "undetermined" != n.length > 0 || n.includes("small-effect") && n.length !== 1 ? null : {
		value: i,
		reasons: n,
		baselineRate: t.baselineRate,
		postRate: t.postRate,
		drop: t.drop
	};
}
function Aa(e) {
	let t = I(e);
	if (!t || !L(t, [
		"at",
		"fromHash",
		"toHash",
		"unrelated"
	]) || !F(t.at) || !Ea(t.fromHash) || !Ea(t.toHash) || t.fromHash === t.toHash) return null;
	let n = null;
	if (t.unrelated !== null) {
		let e = I(t.unrelated);
		if (!e || !L(e, ["reason", "declaredAt"]) || !Ta(e.reason, 500) || !F(e.declaredAt)) return null;
		n = {
			reason: e.reason,
			declaredAt: e.declaredAt
		};
	}
	return {
		at: t.at,
		fromHash: t.fromHash,
		toHash: t.toHash,
		unrelated: n
	};
}
function ja(e) {
	let t = I(e);
	if (!t || !L(t, [
		"from",
		"model",
		"reason",
		"declaredAt"
	]) || !F(t.from) || !Ta(t.reason, 500) || !F(t.declaredAt)) return null;
	let n = Oa(t.model);
	return n ? {
		from: t.from,
		model: n,
		reason: t.reason,
		declaredAt: t.declaredAt
	} : null;
}
function Ma(e, t, n) {
	if (!Array.isArray(e) || e.length > t) return null;
	let r = [];
	for (let t of e) {
		let e = n(t);
		if (e === null) return null;
		r.push(e);
	}
	return r;
}
var Na = [
	"index",
	"since",
	"openedBy",
	"harnessHash",
	"model",
	"merged",
	"closed",
	"checkins",
	"lastAt",
	"post",
	"checkerChangedAt",
	"verdict"
];
function Pa(e) {
	let t = I(e);
	if (!t || !L(t, Na) || !Sa(t.index) || t.index < 1 || !F(t.since) || !Ea(t.harnessHash) || typeof t.closed != "boolean" || !Sa(t.checkins) || !(t.lastAt === null || F(t.lastAt)) || t.checkins === 0 != (t.lastAt === null) || t.lastAt !== null && t.lastAt < t.since) return null;
	let n = t.lastAt, r = t.since;
	if (!(t.checkerChangedAt === null || F(t.checkerChangedAt) && n !== null && t.checkerChangedAt <= n)) return null;
	let i = I(t.openedBy);
	if (!i || !L(i, ["harnessChange", "modelChanges"])) return null;
	let a = i.harnessChange === null ? null : Aa(i.harnessChange);
	if (i.harnessChange !== null && (!a || a.unrelated !== null)) return null;
	let o = Ma(i.modelChanges, 100, ja), s = Ma(t.merged, 520, Aa), c = Oa(t.model), l = Da(t.post), u = ka(t.verdict);
	return !o || !s || s.some((e) => e.unrelated === null || e.at < r) || !c || !l || !u || u.reasons.includes("checker-changed") !== (t.checkerChangedAt !== null) ? null : {
		index: t.index,
		since: r,
		openedBy: {
			harnessChange: a,
			modelChanges: o
		},
		harnessHash: t.harnessHash,
		model: c,
		merged: s,
		closed: t.closed,
		checkins: t.checkins,
		lastAt: n,
		post: l,
		checkerChangedAt: t.checkerChangedAt,
		verdict: u
	};
}
function Fa(e) {
	let t = I(e);
	return !t || !L(t, [
		"path",
		"change",
		"seenAt"
	]) || !ea(t.path) || !ta(t.path) || typeof t.change != "string" || !xa.has(t.change) || !F(t.seenAt) ? null : {
		path: t.path,
		change: t.change,
		seenAt: t.seenAt
	};
}
var Ia = [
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
	"checkins",
	"lastAt",
	"superseded",
	"ruleEditsVisible",
	"segments",
	"modelChanges",
	"confounds",
	"declarationsIgnored"
], La = (e) => e.every((t, n) => n === 0 || e[n - 1] <= t);
function Ra(e) {
	let t = I(e);
	if (!t || !L(t, Ia) || typeof t.projectKey != "string" || !P.test(t.projectKey) || typeof t.experimentId != "string" || !pa.test(t.experimentId) || !F(t.frozenAt) || !Ea(t.harnessHash) || !(t.kiroVersion === null || wa(t.kiroVersion)) || !Sa(t.checkins) || !(t.lastAt === null || F(t.lastAt)) || t.checkins === 0 != (t.lastAt === null) || t.lastAt !== null && t.lastAt < t.frozenAt || typeof t.ruleEditsVisible != "boolean" || !Sa(t.declarationsIgnored)) return null;
	let n = t.frozenAt, r = I(t.rule);
	if (!r || !L(r, ["file", "text"]) || !ea(r.file) || !Ta(r.text, 500)) return null;
	let i = I(t.checker);
	if (!i || !L(i, [
		"id",
		"version",
		"preset"
	]) || i.id !== "pattern-count" || !Sa(i.version) || i.version < 1 || !(i.preset === null || typeof i.preset == "string" && ya.test(i.preset))) return null;
	let a = Oa(t.model), o = I(t.thresholds);
	if (!a || !o || !L(o, ["minOpportunities", "minDrop"]) || !Sa(o.minOpportunities) || o.minOpportunities < 1 || typeof o.minDrop != "number" || !Number.isFinite(o.minDrop) || o.minDrop <= 0 || o.minDrop > 1) return null;
	let s = Da(t.baseline);
	if (!s) return null;
	let c = null;
	if (t.superseded !== null) {
		let e = I(t.superseded);
		if (!e || !L(e, ["at", "change"]) || !F(e.at) || e.at <= n || e.change !== "changed" && e.change !== "removed" || !t.ruleEditsVisible) return null;
		c = {
			at: e.at,
			change: e.change
		};
	}
	let l = Ma(t.segments, 621, Pa), u = Ma(t.modelChanges, 100, ja);
	if (!l || l.length === 0 || !u) return null;
	let d = 0;
	for (let [e, r] of l.entries()) {
		let i = e === 0, a = e === l.length - 1;
		if (r.index !== e + 1 || (i ? r.since !== n || r.openedBy.harnessChange !== null || r.openedBy.modelChanges.length > 0 || r.harnessHash !== t.harnessHash : r.since < l[e - 1].since || r.openedBy.harnessChange === null && r.openedBy.modelChanges.length === 0) || r.closed !== (!a || c !== null) || c !== null && r.lastAt !== null && r.lastAt >= c.at) return null;
		d += r.checkins;
	}
	if (d > t.checkins || !La(u.map((e) => e.from)) || u.some((e) => e.from < n)) return null;
	let f = I(t.confounds);
	if (!f || !L(f, [
		"harnessChanges",
		"ruleFiles",
		"ruleFilesOmitted",
		"ruleFilesIncomplete"
	]) || !Sa(f.ruleFilesOmitted) || typeof f.ruleFilesIncomplete != "boolean") return null;
	let p = Ma(f.harnessChanges, 520, Aa), m = Ma(f.ruleFiles, 20, Fa);
	return !p || !m || !La(p.map((e) => e.at)) || !La(m.map((e) => e.seenAt)) || p.some((e) => e.at < n) || m.some((e) => e.seenAt <= n) ? null : {
		projectKey: t.projectKey,
		experimentId: t.experimentId,
		frozenAt: n,
		rule: {
			file: r.file,
			text: r.text
		},
		checker: {
			id: fa,
			version: i.version,
			preset: i.preset
		},
		harnessHash: t.harnessHash,
		model: a,
		kiroVersion: t.kiroVersion,
		thresholds: {
			minOpportunities: o.minOpportunities,
			minDrop: o.minDrop
		},
		baseline: s,
		checkins: t.checkins,
		lastAt: t.lastAt,
		superseded: c,
		ruleEditsVisible: t.ruleEditsVisible,
		segments: l,
		modelChanges: u,
		confounds: {
			harnessChanges: p,
			ruleFiles: m,
			ruleFilesOmitted: f.ruleFilesOmitted,
			ruleFilesIncomplete: f.ruleFilesIncomplete
		},
		declarationsIgnored: t.declarationsIgnored
	};
}
function za(e) {
	if (!Array.isArray(e) || e.length > 4e3) return null;
	let t = [], n = /* @__PURE__ */ new Set();
	for (let r of e) {
		let e = Ra(r);
		if (!e) return null;
		let i = `${e.projectKey}/${e.experimentId}`;
		if (n.has(i)) return null;
		n.add(i), t.push(e);
	}
	return t;
}
function Ba(e, t) {
	return t === void 0 ? [] : e.filter((e) => e.projectKey === t);
}
var R = (e) => e.slice(0, 10), Va = (e) => e.slice(0, 12), Ha = (e) => e.toFixed(2), Ua = (e, t, n) => `${e} ${e === 1 ? t : n}`, Wa = (e, t) => `${Ua(e.violations, "violation", "violations")} of ${Ua(e.opportunities, "opportunity", "opportunities")}${t === null ? "" : ` (violation rate ${Ha(t)})`}`, Ga = (e) => e.source === "unknown" ? "auto (concrete model not recorded)" : `${e.id}${e.version ? ` ${e.version}` : ""}`;
function Ka(e, t, n) {
	let r = e.thresholds;
	switch (n) {
		case "insufficient-opportunities": return `${t.post.opportunities} of ${r.minOpportunities} opportunities needed`;
		case "checker-changed": return `the checker changed (first seen in the ${R(t.checkerChangedAt ?? "")} check-in)`;
		case "ceiling": return e.baseline.opportunities === 0 ? "the baseline had no opportunities, so no drop can be measured (ceiling)" : `the baseline had ${Wa(e.baseline, t.verdict.baselineRate)}, below the ${r.minDrop} drop the threshold asks for, so no drop that large is possible (ceiling)`;
		case "incomplete-observation": return "the segment's latest check-in could not measure every scope file";
		case "small-effect": return `the violation rate dropped by ${Ha(t.verdict.drop ?? 0)}, less than the ${r.minDrop} threshold (small effect)`;
	}
}
function qa(e, t) {
	let n = Ua(t.post.opportunities, "opportunity", "opportunities");
	switch (t.verdict.value) {
		case "working": return `Working on this evidence: ${n}, 1 project.`;
		case "not-working": return `Not working on this evidence: ${n}, 1 project. Review the rule; this alone is not a reason to delete it.`;
		case "undetermined": return `Undetermined: ${t.verdict.reasons.map((n) => Ka(e, t, n)).join("; ")}.`;
	}
}
function Ja(e, t, n) {
	return `${t.model.source === "unknown" ? "Model: auto (concrete model not recorded)" : `Model: ${Ga(t.model)} (declared ${n === null ? "at freeze" : `from ${R(n)}`}, not verified)`}. ${e.kiroVersion === null ? "Kiro version not recorded" : `Kiro ${e.kiroVersion} (declared)`}.`;
}
var Ya = (e) => `the harness change first seen in the ${R(e.at)} check-in (${Va(e.fromHash)} → ${Va(e.toHash)})`;
function Xa(e) {
	return `Declared unrelated by the owner on ${R(e.unrelated.declaredAt)}: ${Ya(e)} stays in this segment. Reason: "${e.unrelated.reason}"`;
}
function Za(e, t, n) {
	let r = t.lastAt === null ? `from ${R(t.since)}, no check-ins yet` : `${R(t.since)} to ${R(t.lastAt)}, ${Ua(t.checkins, "check-in", "check-ins")}`, i = [], a = t.openedBy.harnessChange;
	a && i.push(`Opened by ${Ya(a)}.`);
	for (let e of t.openedBy.modelChanges) i.push(`Opened by the declared model change from ${R(e.from)} (${Ga(e.model)}).`);
	return {
		key: `${e.projectKey}/${e.experimentId}#${t.index}`,
		head: `Segment ${t.index} · harness ${Va(t.harnessHash)} · ${r} · ${t.closed ? "closed" : "open"}`,
		opened: i.length === 0 ? null : i.join(" "),
		merged: t.merged.map(Xa),
		post: t.index === 1 ? `Since freeze, in the scope files changed or added: ${Wa(t.post, t.verdict.postRate)}.` : `In this segment, in the scope files changed or added since it opened: ${Wa(t.post, t.verdict.postRate)}.`,
		verdict: `Segment ${t.index}: ${qa(e, t)}`,
		model: Ja(e, t, n)
	};
}
function Qa(e) {
	let t = [...e.confounds.harnessChanges.map((e) => [
		e.at,
		0,
		`${R(e.at)} check-in: the harness changed (${Va(e.fromHash)} → ${Va(e.toHash)}); ${e.unrelated ? `declared unrelated, no split. Reason: "${e.unrelated.reason}"` : "a new segment opened."}`
	]), ...e.confounds.ruleFiles.map((e) => [
		e.seenAt,
		1,
		`${R(e.seenAt)} check-in: rule file ${e.path} ${e.change}.`
	])];
	return t.sort((e, t) => e[0] === t[0] ? e[1] - t[1] : e[0] < t[0] ? -1 : 1), t.map((e) => e[2]);
}
function $a(e) {
	let t = null, n = e.segments.map((n) => {
		let r = n.openedBy.modelChanges.at(-1);
		return r && (t = r.from), Za(e, n, t);
	}), r = e.confounds, i = [...r.ruleFilesOmitted > 0 ? [`${Ua(r.ruleFilesOmitted, "older rule-file event is", "older rule-file events are")} not listed.`] : [], ...r.ruleFilesIncomplete ? ["Not every rule-file change can be shown (a check-in without a rules manifest, an incomplete manifest, or a longer history than was read)."] : []];
	return {
		key: `${e.projectKey}/${e.experimentId}`,
		rule: `Rule (${e.rule.file}): "${e.rule.text}"`,
		frozen: `Frozen ${R(e.frozenAt)} · harness ${Va(e.harnessHash)} · ${Ua(e.checkins, "check-in", "check-ins")} since freeze${e.lastAt ? ` (latest ${R(e.lastAt)})` : ""}`,
		evidence: `Measured (pattern count, checker ${e.checker.preset ?? e.checker.id} v${e.checker.version}).`,
		baseline: `Baseline at freeze: ${Wa(e.baseline, e.segments[0].verdict.baselineRate)}.`,
		superseded: e.superseded ? `Superseded: the rule file ${e.rule.file} was ${e.superseded.change} (first seen in the ${R(e.superseded.at)} check-in). Verdicts stop at the last check-in before it; a new freeze is needed to observe the edited rule.` : null,
		ruleEdits: e.ruleEditsVisible ? null : `The rule file ${e.rule.file} is outside the rule files the check-ins record (steering, root CLAUDE.md / AGENTS.md), and its observations were recorded before they carried per-file harness hashes, so an edit to it cannot be seen: any harness change below may be one.`,
		segments: n,
		modelChanges: e.modelChanges.map((e) => `Declared model change from ${R(e.from)} (declared on ${R(e.declaredAt)}, not verified): ${Ga(e.model)}. Reason: "${e.reason}"`),
		confounds: Qa(e),
		confoundsNote: i.length === 0 ? null : i.join(" "),
		ignored: e.declarationsIgnored === 0 ? null : `${Ua(e.declarationsIgnored, "declaration does", "declarations do")} not apply (no matching harness change in the window, outside the window, or not a valid record).`
	};
}
var eo = [
	{
		term: "Harness",
		meaning: "the files that steer the AI in this project (steering, CLAUDE.md / AGENTS.md, agents, hooks, settings, AI-DLC memory). Its hash changes whenever one of them changes."
	},
	{
		term: "Frozen rule",
		meaning: "one rule the project owner registered for observation, together with a checker that counts how often code breaks it. The baseline is that count over the code as it was at the freeze."
	},
	{
		term: "Segment",
		meaning: "a stretch of check-ins under one harness (and one declared model). A harness change or a declared model change closes the open segment and opens the next one. Each segment gets its own verdict; verdicts are never added up across segments."
	},
	{
		term: "Verdict",
		meaning: "Working: the violation rate fell below the baseline's by at least the threshold set at the freeze. Not working: it did not fall. Undetermined: too few opportunities, a drop smaller than the threshold, or another named reason."
	},
	{
		term: "Superseded",
		meaning: "the rule's own file was edited or removed, so the observation of that rule ended. Observing the edited rule needs a new freeze."
	},
	{
		term: "Declared",
		meaning: "a statement by the project owner, not a measurement: a model change (the repository cannot show which model wrote the code) or a harness change marked unrelated, which then stays inside its segment."
	},
	{
		term: "Confound candidates",
		meaning: "the harness and rule-file changes seen since the freeze. Any of them, not only the frozen rule, may explain a change in the counts."
	}
], to = "Harness observation (live): no rule is frozen for this project in the Bot results this page has read. Freezing a rule is a step the project owner runs from a terminal on the Crew host (see docs/harness-observation-notes.md in the Wall Doctor repository). The weekly check-ins after it then measure the rule here.";
function no(e, t) {
	let n = Ba(e, t);
	return n.length === 0 ? null : n.map($a);
}
function ro(e) {
	if (typeof e != "string") return [];
	try {
		let t = I(JSON.parse(e));
		return !t || t.v !== 2 ? [] : za(t.experiments) ?? [];
	} catch {
		return [];
	}
}
var io = (e) => JSON.stringify({
	v: 2,
	experiments: e
});
function ao(e) {
	let t = (t, n) => {
		try {
			return e ? t(e) : n;
		} catch {
			return n;
		}
	};
	return {
		load: () => t((e) => ro(e.getItem(ma)), []),
		save: (e) => t((t) => t.setItem(ma, io(e)), void 0),
		clear: () => t((e) => e.removeItem(ma), void 0)
	};
}
var oo = () => {
	let e = null;
	return {
		load: () => ro(e),
		save: (t) => {
			e = io(t);
		},
		clear: () => {
			e = null;
		}
	};
}, so = "kiro-crew-aidlc-wall-doctor.probes.v2", co = [
	"harness-touched",
	"rule-changed",
	"checker-changed",
	"links-added",
	"too-many-changes",
	"incomplete-scoring"
], lo = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, uo = /^[0-9a-f]{64}$/, fo = /^[A-Za-z0-9][A-Za-z0-9._:@+/-]{0,99}$/, po = /^\d{8}T\d{9}Z$/, mo = /^(?:freeze|unseen|segment-[1-9]\d{0,3})$/, ho = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,99}-\d{8}-\d{6}-[0-9a-f]{4}$/, go = /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/, _o = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/, vo = /* @__PURE__ */ new Set([
	"invalid",
	"incomplete",
	"no-opportunity",
	"not-followed",
	"followed"
]), yo = /* @__PURE__ */ new Set([
	"manual",
	"ended",
	"stopped",
	"throttled"
]), bo = (e) => {
	if (typeof e != "string" || !lo.test(e)) return !1;
	let t = new Date(e);
	return !Number.isNaN(t.getTime()) && t.toISOString() === e;
}, xo = (e) => typeof e == "object" && e && !Array.isArray(e) ? e : void 0, So = (e) => typeof e == "number" && Number.isSafeInteger(e) && e >= 0, Co = (e, t, n) => So(e) && e >= t && e <= n, wo = (e, t) => Object.keys(e).length === t.length && t.every((t) => Object.hasOwn(e, t)), To = (e) => typeof e == "string" && uo.test(e), Eo = (e, t) => typeof e == "string" && e.trim() !== "" && e.length <= t && !go.test(e), Do = (e) => typeof e == "string" && e.trim() !== "" && e.length >= 20 && e.length <= 2e3 && !_o.test(e), Oo = (e) => {
	if (typeof e != "string" || !e.startsWith("/") || e.length > 1024 || go.test(e)) return !1;
	let t = e.split("/");
	return !t.includes("..") && t.at(-2) === "copies" && ho.test(t.at(-1) ?? "");
}, ko = (e) => e.replace(/[-:.]/g, "");
function Ao(e) {
	let t = xo(e);
	return !t || !wo(t, [
		"id",
		"version",
		"source"
	]) || !(t.source === "unknown" ? t.id === "auto" && t.version === null : t.source === "declared" && typeof t.id == "string" && fo.test(t.id) && t.id !== "auto" && (t.version === null || typeof t.version == "string" && fo.test(t.version))) ? null : {
		id: t.id,
		version: t.version,
		source: t.source
	};
}
var jo = [
	"runId",
	"scoredAt",
	"newOpportunities",
	"newViolations",
	"removedViolations",
	"outcome",
	"reasons",
	"copyDir",
	"model",
	"delivery",
	"sessionState"
];
function Mo(e) {
	let t = xo(e);
	if (!t || !wo(t, jo) || typeof t.runId != "string" || !po.test(t.runId) || !bo(t.scoredAt) || ko(t.scoredAt) < t.runId || !So(t.newOpportunities) || !So(t.newViolations) || !So(t.removedViolations) || typeof t.outcome != "string" || !vo.has(t.outcome) || !Array.isArray(t.reasons) || !Oo(t.copyDir) || t.delivery !== "workspace" && t.delivery !== "listed-in-prompt" || typeof t.sessionState != "string" || !yo.has(t.sessionState)) return null;
	let n = [], r = -1;
	for (let e of t.reasons) {
		let t = co.indexOf(e);
		if (t <= r) return null;
		r = t, n.push(e);
	}
	let i = t.outcome, a = t.sessionState;
	if (i === "invalid" != n.length > 0) return null;
	let o = a === "ended" || a === "manual";
	if (i === "incomplete" && o || i !== "invalid" && i !== "incomplete" && !o || i === "followed" && t.newViolations !== 0 || i === "not-followed" && t.newViolations === 0) return null;
	let s = Ao(t.model);
	return s ? {
		runId: t.runId,
		scoredAt: t.scoredAt,
		newOpportunities: t.newOpportunities,
		newViolations: t.newViolations,
		removedViolations: t.removedViolations,
		outcome: i,
		reasons: n,
		copyDir: t.copyDir,
		model: s,
		delivery: t.delivery,
		sessionState: a
	} : null;
}
var No = {
	followed: "followed",
	"not-followed": "notFollowed",
	"no-opportunity": "noOpportunity",
	incomplete: "incomplete",
	invalid: "invalid"
};
function Po(e) {
	let t = xo(e);
	if (!t || !wo(t, [
		"harnessHash",
		"delivery",
		"matches",
		"counts",
		"runs"
	]) || !To(t.harnessHash) || t.delivery !== "workspace" && t.delivery !== "listed-in-prompt" || typeof t.matches != "string" || !mo.test(t.matches) || !Array.isArray(t.runs) || t.runs.length === 0 || t.runs.length > 10) return null;
	let n = xo(t.counts);
	if (!n || !wo(n, [
		"followed",
		"notFollowed",
		"noOpportunity",
		"incomplete",
		"invalid"
	]) || !Object.values(n).every(So)) return null;
	let r = n, i = Object.values(r).reduce((e, t) => e + t, 0);
	if (i > 20 || i < t.runs.length) return null;
	let a = [], o = {
		followed: 0,
		notFollowed: 0,
		noOpportunity: 0,
		incomplete: 0,
		invalid: 0
	};
	for (let e of t.runs) {
		let n = Mo(e);
		if (!n || n.delivery !== t.delivery) return null;
		let r = a.at(-1);
		if (r && !(r.runId > n.runId)) return null;
		o[No[n.outcome]]++, a.push(n);
	}
	return Object.keys(o).some((e) => o[e] > r[e]) ? null : {
		harnessHash: t.harnessHash,
		delivery: t.delivery,
		matches: t.matches,
		counts: { ...r },
		runs: a
	};
}
var Fo = [
	"projectKey",
	"experimentId",
	"probeId",
	"definedAt",
	"reason",
	"task",
	"expect",
	"limits",
	"stale",
	"reusedFrom",
	"pending",
	"groups",
	"ignored"
];
function Io(e) {
	let t = xo(e);
	if (!t || !wo(t, Fo) || typeof t.projectKey != "string" || !P.test(t.projectKey) || typeof t.experimentId != "string" || !pa.test(t.experimentId) || typeof t.probeId != "string" || !pa.test(t.probeId) || !bo(t.definedAt) || !Eo(t.reason, 500) || typeof t.stale != "boolean" || !So(t.ignored)) return null;
	let n = xo(t.task), r = xo(t.expect), i = xo(t.limits);
	if (!n || !wo(n, ["text", "sha256"]) || !Do(n.text) || !To(n.sha256) || !r || !wo(r, ["minNewOpportunities"]) || !Co(r.minNewOpportunities, 1, 1e3) || !i || !wo(i, ["maxChangedFiles", "timeoutMinutes"]) || !Co(i.maxChangedFiles, 1, 20) || !Co(i.timeoutMinutes, 5, 60) || !Array.isArray(t.reusedFrom) || t.reusedFrom.length > 20 || !t.reusedFrom.every((e, n, r) => typeof e == "string" && pa.test(e) && e !== t.experimentId && (n === 0 || r[n - 1] < e))) return null;
	let a = null;
	if (t.pending !== null) {
		let e = xo(t.pending);
		if (!e || !wo(e, [
			"runId",
			"preparedAt",
			"copyDir"
		]) || !bo(e.preparedAt) || e.runId !== ko(e.preparedAt) || !Oo(e.copyDir)) return null;
		a = {
			runId: e.runId,
			preparedAt: e.preparedAt,
			copyDir: e.copyDir
		};
	}
	if (!Array.isArray(t.groups) || t.groups.length > 20) return null;
	let o = [], s = /* @__PURE__ */ new Set(), c = 0;
	for (let e of t.groups) {
		let t = Po(e), n = t ? `${t.harnessHash}#${t.delivery}` : "";
		if (!t || s.has(n)) return null;
		s.add(n), c += Object.values(t.counts).reduce((e, t) => e + t, 0), o.push(t);
	}
	return c > 20 ? null : {
		projectKey: t.projectKey,
		experimentId: t.experimentId,
		probeId: t.probeId,
		definedAt: t.definedAt,
		reason: t.reason,
		task: {
			text: n.text,
			sha256: n.sha256
		},
		expect: { minNewOpportunities: r.minNewOpportunities },
		limits: {
			maxChangedFiles: i.maxChangedFiles,
			timeoutMinutes: i.timeoutMinutes
		},
		stale: t.stale,
		reusedFrom: [...t.reusedFrom],
		pending: a,
		groups: o,
		ignored: t.ignored
	};
}
function Lo(e) {
	if (!Array.isArray(e) || e.length > 2e4) return null;
	let t = [], n = /* @__PURE__ */ new Set();
	for (let r of e) {
		let e = Io(r);
		if (!e) return null;
		let i = `${e.projectKey}/${e.experimentId}/${e.probeId}`;
		if (n.has(i)) return null;
		n.add(i), t.push(e);
	}
	return t;
}
var Ro = "Probe tasks (not real work)", zo = "A probe task shows only whether the rule was read and applied in a small task with the harness in front of the agent. It is not real work and does not change the verdict above.", Bo = "The probe task and the measurement disagree. Neither overrides the other.", Vo = (e) => e.slice(0, 10), Ho = (e) => e.slice(0, 12), Uo = (e, t, n) => `${e} ${e === 1 ? t : n}`, Wo = (e) => Uo(e, "run", "runs"), Go = (e) => e.length <= 1 ? e[0] ?? "" : `${e.slice(0, -1).join(", ")} and ${e.at(-1)}`, Ko = (e) => e.source === "unknown" ? "auto (concrete model not recorded)" : `${e.id}${e.version ? ` ${e.version}` : ""} (declared, not verified)`, qo = {
	"harness-touched": () => "the harness in the copy changed during the task",
	"rule-changed": () => "the rule file differs from the frozen one",
	"checker-changed": () => "the checker version changed",
	"links-added": () => "a link was added in the copy",
	"too-many-changes": (e) => `more files changed than the ${e.limits.maxChangedFiles} the probe task allows`,
	"incomplete-scoring": () => "not every file could be scored"
}, Jo = {
	manual: "run by hand",
	ended: "the task session ended",
	stopped: "the task session stopped",
	throttled: "the task session was throttled"
};
function Yo(e) {
	return e === "freeze" ? "the freeze's" : e === "unseen" ? "not seen by any check-in" : `segment ${e.slice(8)}'s`;
}
var Xo = (e, t) => e > t ? `; ${e - t} older not listed` : "";
function Zo(e, t, n) {
	let r = t.counts, i = (e) => t.runs.filter((t) => t.outcome === e), a = r.followed + r.notFollowed + r.noOpportunity, o = [`Harness ${Ho(t.harnessHash)} (${Yo(t.matches)}): ${Wo(a)} scored.`];
	if (r.followed > 0) {
		let e = i("followed");
		o.push(`Followed the rule in ${r.followed} (0 new violations; ${Go(e.map((e) => String(e.newOpportunities)))} new ${e.length === 1 && e[0].newOpportunities === 1 ? "opportunity" : "opportunities"}${Xo(r.followed, e.length)}).`);
	}
	if (r.notFollowed > 0) {
		let e = i("not-followed");
		o.push(`Did not follow it in ${r.notFollowed} (${e.map((e) => `${Uo(e.newViolations, "new violation", "new violations")} of ${Uo(e.newOpportunities, "new opportunity", "new opportunities")}`).join("; ")}${Xo(r.notFollowed, e.length)}). This is a reason to look at the rule's wording, not a verdict.`);
	}
	if (r.noOpportunity > 0) {
		let t = i("no-opportunity");
		o.push(`Gave the rule no opportunity in ${Wo(r.noOpportunity)} (${t.map((t) => `${t.newOpportunities} of ${Uo(e.expect.minNewOpportunities, "new opportunity", "new opportunities")} needed`).join("; ")}${Xo(r.noOpportunity, t.length)}): the task did not exercise the rule.`);
	}
	if (r.incomplete > 0) {
		let e = i("incomplete"), t = [...new Set(e.map((e) => Jo[e.sessionState]))];
		o.push(`${r.incomplete} more ${r.incomplete === 1 ? "run is" : "runs are"} incomplete${t.length > 0 ? ` (${t.join("; ")})` : ""} and not counted.`);
	}
	if (r.invalid > 0) {
		let t = i("invalid"), n = [...new Set(t.flatMap((t) => t.reasons.map((t) => qo[t](e))))];
		o.push(`${r.invalid} more ${r.invalid === 1 ? "run is" : "runs are"} invalid${n.length > 0 ? ` (${n.join("; ")})` : ""} and not counted.`);
	}
	let s = t.runs.filter((e) => e.outcome !== "invalid" && e.outcome !== "incomplete").reduce((e, t) => e + t.removedViolations, 0);
	s > 0 && o.push(`${Uo(s, "existing violation was", "existing violations were")} removed in the listed runs.`);
	let c = n ? `checker ${n.checker.preset ?? n.checker.id} v${n.checker.version}` : `checker ${fa}`, l = [...new Set(t.runs.map((e) => $o(e)))], u = t.delivery === "workspace" ? "Harness delivered through the workspace." : "Harness files listed in the task prompt, not loaded through the workspace; kept apart from workspace runs.", d = t.runs.filter((e) => Qo(e) === "panel").length, f = t.runs.length - d, p = `Listed runs: ${[...d > 0 ? [`${d} on the panel`] : [], ...f > 0 ? [`${f} by hand`] : []].join(", ")}.`;
	return [o.join(" "), `Counts are net per file in a scratch copy, scored by ${c}. Model: ${l.join("; ")}. ${u} ${p}`];
}
var Qo = (e) => e.sessionState === "manual" ? "terminal" : "panel";
function $o(e) {
	return Qo(e) === "panel" && e.model.source === "declared" ? `${e.model.id}${e.model.version ? ` ${e.model.version}` : ""} (pinned in the task agent's definition, not verified)` : Ko(e.model);
}
var es = (e, t) => e.harnessHash === t.harnessHash || t.merged.some((t) => t.toHash === e.harnessHash);
function ts(e, t) {
	let n = t?.segments.at(-1);
	if (!n || n.verdict.value === "undetermined") return null;
	let r = e.groups.filter((e) => es(e, n));
	return (n.verdict.value === "working" ? r.some((e) => e.counts.notFollowed > 0) : r.some((e) => e.counts.followed > 0)) ? Bo : null;
}
var ns = (e, t) => !!t && (t.runId === null ? e.copyDir === t.copyDir : e.runId === t.runId);
function rs(e, t, n = null) {
	let r = [];
	return e.stale && r.push("Stale: the frozen rule or its checker changed since this probe task was defined, so it cannot be prepared again. The runs below stay as they were scored."), e.reusedFrom.length > 0 && r.push(`Task reused from ${e.reusedFrom.join(", ")}: the rule's wording may have been tuned against this task.`), e.pending && r.push(`A run prepared on ${Vo(e.pending.preparedAt)} is waiting to be scored (copy: ${e.pending.copyDir}). ${ns(e.pending, n) ? "It was started from this panel: follow it in the probe task run panel at the top of the page." : "It was started elsewhere (terminal): score or abandon it there. Until then no other probe task run can start, here or in a terminal (one run at a time)."}`), {
		entry: e,
		key: `${e.projectKey}/${e.experimentId}/${e.probeId}`,
		head: `Probe task ${e.probeId} (defined ${Vo(e.definedAt)}), not real work: "${e.task.text.trim().replace(/\s*\n\s*/g, " ")}"`,
		reason: `Why: "${e.reason}"`,
		notes: r,
		groups: e.groups.map((n) => ({
			key: `${e.projectKey}/${e.experimentId}/${e.probeId}#${n.harnessHash}#${n.delivery}`,
			lines: Zo(e, n, t)
		})),
		none: e.groups.length === 0 ? "No run of this probe task has been scored yet." : null,
		disagreement: ts(e, t),
		ignored: e.ignored === 0 ? null : `${Uo(e.ignored, "record file", "record files")} of this experiment's probe tasks ${e.ignored === 1 ? "was" : "were"} left out (a symlink, oversized, not a valid record, or over a cap).`
	};
}
function is(e, t, n, r = null) {
	let i = {};
	if (n === void 0) return i;
	for (let a of e) {
		if (a.projectKey !== n) continue;
		let e = `${a.projectKey}/${a.experimentId}`, o = t.find((e) => e.projectKey === a.projectKey && e.experimentId === a.experimentId);
		(i[e] ??= {
			title: Ro,
			rows: [],
			closing: zo
		}).rows.push(rs(a, o, r));
	}
	return i;
}
function as(e) {
	if (typeof e != "string") return [];
	try {
		let t = xo(JSON.parse(e));
		return !t || t.v !== 2 ? [] : Lo(t.probes) ?? [];
	} catch {
		return [];
	}
}
var os = (e) => JSON.stringify({
	v: 2,
	probes: e
});
function ss(e) {
	let t = (t, n) => {
		try {
			return e ? t(e) : n;
		} catch {
			return n;
		}
	};
	return {
		load: () => t((e) => as(e.getItem(so)), []),
		save: (e) => t((t) => t.setItem(so, os(e)), void 0),
		clear: () => t((e) => e.removeItem(so), void 0)
	};
}
var cs = () => {
	let e = null;
	return {
		load: () => as(e),
		save: (t) => {
			e = os(t);
		},
		clear: () => {
			e = null;
		}
	};
}, ls = "wall-doctor/checkin@1", us = "bot-checkin", ds = "WALL_DOCTOR_CHECKIN_LIST", fs = "WALL_DOCTOR_CHECKIN_LIST_FAILED", ps = "wall-doctor-checkins-list-", ms = "kiro-crew-aidlc-wall-doctor.ledger.v1", hs = /^\/[A-Za-z0-9._/-]+$/, gs = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, _s = (e) => {
	if (typeof e != "string" || !gs.test(e)) return !1;
	let t = new Date(e);
	return !Number.isNaN(t.getTime()) && t.toISOString() === e;
}, vs = (e) => typeof e == "object" && e && !Array.isArray(e) ? e : void 0, ys = (e) => typeof e == "number" && Number.isInteger(e) && e >= 0;
function bs(e, t) {
	return `checkin:${e}:${t}`;
}
function xs(e) {
	let t = vs(e);
	if (!t) return null;
	let n = Object.hasOwn(t, "rules");
	if (Object.keys(t).length !== (n ? 6 : 5) || n && !ra(t.rules) || t.schema !== "wall-doctor/checkin@1" || t.source !== "bot-checkin" || typeof t.projectKey != "string" || !P.test(t.projectKey) || !_s(t.recordedAt) || !vs(t.diagnosis)) return null;
	let r = Ke(`${he} ${JSON.stringify(t.diagnosis)}`);
	return !r || !_s(r.generatedAt) ? null : {
		id: bs(t.projectKey, r.generatedAt),
		source: us,
		projectKey: t.projectKey,
		recordedAt: t.recordedAt,
		diagnosis: r
	};
}
function Ss(e) {
	return {
		schema: ls,
		source: e.source,
		projectKey: e.projectKey,
		recordedAt: e.recordedAt,
		diagnosis: {
			schema: ge,
			...e.diagnosis
		}
	};
}
var Cs = /^[0-9a-f]{16}$/, ws = (e, t) => e.diagnosis.generatedAt < t.diagnosis.generatedAt ? 1 : e.diagnosis.generatedAt > t.diagnosis.generatedAt || e.projectKey < t.projectKey ? -1 : +(e.projectKey > t.projectKey);
function Ts(e) {
	let t = e.trim();
	for (let [e, n] of [[fs, !0], [ds, !1]]) {
		if (!t.startsWith(`${e} {`)) continue;
		let r;
		try {
			r = vs(JSON.parse(t.slice(e.length + 1)));
		} catch {
			return null;
		}
		if (!r || r.schema !== "wall-doctor/checkin-list@3" || typeof r.nonce != "string") return null;
		if (n) return typeof r.error == "string" ? {
			ok: !1,
			nonce: r.nonce,
			error: r.error
		} : null;
		let i = vs(r.part), a = vs(r.page);
		if (typeof r.listing != "string" || !Cs.test(r.listing) || !a || Object.keys(a).length !== 2 || !ys(a.index) || !ys(a.of) || a.of < 1 || a.of > 1e3 || a.index >= a.of || !i || Object.keys(i).length !== 3 || !ys(i.index) || !ys(i.of) || i.of < 1 || i.of > 1e4 || i.index >= i.of || a.of > i.of || a.index > i.index || i.index === 0 && a.index !== 0 || (i.index === 0 ? i.project !== null : typeof i.project != "string" || !P.test(i.project))) return null;
		let o = i.project, s = vs(r.skipped);
		if (typeof r.area != "string" || !hs.test(r.area) || r.area.split("/").includes("..") || r.area.split("/").pop() !== "checkins" || typeof r.exists != "boolean" || !Array.isArray(r.entries) || !s || !ys(s.invalid) || !ys(s.symlink) || !ys(s.oversized) || !ys(r.omitted) || !r.exists && r.entries.length > 0) return null;
		let c = oa(r.rules);
		if (!c || !r.exists && c.length > 0) return null;
		let l = za(r.experiments);
		if (!l) return null;
		let u = Lo(r.probes);
		if (!u) return null;
		if (o === null) {
			if (r.entries.length + c.length + l.length + u.length > 0) return null;
		} else if (s.invalid + s.symlink + s.oversized + r.omitted > 0 || [
			...c,
			...l,
			...u
		].some((e) => e.projectKey !== o)) return null;
		let d = /* @__PURE__ */ new Map(), f = 0;
		for (let e of r.entries) {
			let t = xs(e);
			!t || t.projectKey !== o ? f++ : d.has(t.id) || d.set(t.id, t);
		}
		return {
			ok: !0,
			nonce: r.nonce,
			part: {
				index: i.index,
				of: i.of,
				project: o,
				listing: r.listing,
				page: a.index,
				pages: a.of,
				area: r.area,
				exists: r.exists,
				entries: [...d.values()].sort(ws),
				skipped: {
					invalid: s.invalid,
					symlink: s.symlink,
					oversized: s.oversized
				},
				omitted: r.omitted,
				dropped: f,
				rules: c,
				experiments: l,
				probes: u
			}
		};
	}
	return null;
}
function Es(e) {
	let t = e[0];
	if (!t) return null;
	let n = /* @__PURE__ */ new Map();
	for (let r of e) {
		if (r.listing !== t.listing || r.pages !== t.pages || r.area !== t.area || r.exists !== t.exists || r.of !== t.of || n.has(r.index)) return null;
		n.set(r.index, r);
	}
	let r = [...n.values()].sort((e, t) => e.index - t.index), i = /* @__PURE__ */ new Map();
	for (let e of r) for (let t of e.entries) {
		let e = i.get(t.id);
		if (e && JSON.stringify(e) !== JSON.stringify(t)) return null;
		i.set(t.id, t);
	}
	let a = oa(r.flatMap((e) => e.rules)), o = za(r.flatMap((e) => e.experiments)), s = Lo(r.flatMap((e) => e.probes));
	if (!a || !o || !s) return null;
	let c = (e) => r.reduce((t, n) => t + e(n), 0);
	return {
		area: t.area,
		exists: t.exists,
		entries: [...i.values()].sort(ws),
		skipped: {
			invalid: c((e) => e.skipped.invalid),
			symlink: c((e) => e.skipped.symlink),
			oversized: c((e) => e.skipped.oversized)
		},
		omitted: c((e) => e.omitted),
		dropped: c((e) => e.dropped),
		rules: a,
		experiments: o,
		probes: s,
		parts: t.of,
		missingParts: t.of - r.length,
		pages: t.pages,
		missingPages: t.pages - new Set(r.map((e) => e.page)).size
	};
}
function Ds(e, t) {
	let n = new Map(e.map((e) => [e.id, e])), r = /* @__PURE__ */ new Set();
	for (let e of t) n.has(e.id) || (n.set(e.id, e), r.add(e.id));
	let i = /* @__PURE__ */ new Map(), a = [];
	for (let e of [...n.values()].sort(ws)) {
		let t = i.get(e.projectKey) ?? 0;
		t >= 20 || a.length >= 200 || (i.set(e.projectKey, t + 1), a.push(e));
	}
	return {
		entries: a,
		added: a.filter((e) => r.has(e.id)).length
	};
}
function Os(e, t) {
	return e.filter((e) => e.projectKey !== t);
}
function ks(e) {
	if (typeof e != "string") return [];
	try {
		let t = vs(JSON.parse(e));
		if (!t || t.v !== 1 || !Array.isArray(t.entries)) return [];
		let n = [];
		for (let e of t.entries) {
			let t = xs(e);
			t && !n.some((e) => e.id === t.id) && n.push(t);
		}
		return Ds([], n).entries;
	} catch {
		return [];
	}
}
var As = (e) => JSON.stringify({
	v: 1,
	entries: e.map(Ss)
});
function js(e) {
	let t = (t, n) => {
		try {
			return e ? t(e) : n;
		} catch {
			return n;
		}
	};
	return {
		load: () => t((e) => ks(e.getItem(ms)), []),
		save: (e) => t((t) => t.setItem(ms, As(e)), void 0),
		clear: () => t((e) => e.removeItem(ms), void 0)
	};
}
var Ms = () => {
	let e = null;
	return {
		load: () => ks(e),
		save: (t) => {
			e = As(t);
		},
		clear: () => {
			e = null;
		}
	};
}, Ns = 864e5;
9 * Ns;
function Ps(e, t, n) {
	let r;
	for (let n of e) n.projectKey === t && (r === void 0 || n.diagnosis.generatedAt > r) && (r = n.diagnosis.generatedAt);
	let i = r === void 0 ? NaN : Date.parse(r);
	if (r === void 0 || Number.isNaN(i)) return { state: "none" };
	let a = Math.max(0, n.getTime() - i);
	return {
		state: a > 7776e5 ? "overdue" : "current",
		lastAt: r,
		ageMs: a
	};
}
var Fs = (e) => Math.floor(Math.max(0, e) / Ns), Is = "If the Bot ran since then, its results are waiting for approval in the Bot thread or for Check for Bot results.", Ls = "To run a check-in now, use Run now on the wall-doctor Bot's schedule in Kiro Crew, or ask the Bot in its thread; approve its check-in commands there, then use Check for Bot results.";
function Rs(e) {
	if (e.state === "none") return {
		label: "No check-in yet",
		detail: `No check-in in this dashboard yet. If the Bot ran, its results are waiting for approval in the Bot thread or for Check for Bot results. ${Ls}`
	};
	let t = e.lastAt.slice(0, 10), n = Fs(e.ageMs), r = `Last check-in in this dashboard: ${t} (the date the Bot evaluated the project). ${Is}`;
	return e.state === "current" ? {
		label: "Check-in current",
		detail: r
	} : {
		label: "Check-in overdue",
		detail: `${n} day${n === 1 ? "" : "s"} since the last landed check-in (overdue after 9 days). ${r} ${Ls}`
	};
}
// ui/src/watch.ts
var zs = "WALL_DOCTOR_WATCH", Bs = "WALL_DOCTOR_WATCH_FAILED", Vs = "WALL_DOCTOR_REMOVE_IMPORT", Hs = "WALL_DOCTOR_REMOVE_IMPORT_FAILED", Us = /^\/[A-Za-z0-9._/-]+$/, Ws = /^[A-Za-z0-9_][A-Za-z0-9._-]*-[0-9a-f]{8}$/, Gs = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, Ks = (e) => e.length > 1 ? e.replace(/\/+$/, "") : e, qs = (e) => typeof e == "string" && Us.test(e) && !e.split("/").includes("..") && !e.split("/").includes("."), Js = (e) => {
	if (typeof e != "string" || !Gs.test(e)) return !1;
	let t = new Date(e);
	return !Number.isNaN(t.getTime()) && t.toISOString() === e;
}, Ys = (e) => typeof e == "object" && e && !Array.isArray(e) ? e : void 0, Xs = (e, t) => Object.keys(e).length === t.length && t.every((t) => t in e);
function Zs(e, t) {
	if (!Fn.test(t)) return null;
	let n = ["--nonce", t];
	switch (e.kind) {
		case "watch-add": return qs(e.path) && e.path !== "/" && Js(e.diagnosedAt) ? {
			script: "watch",
			args: [
				"add",
				Ks(e.path),
				"--diagnosed-at",
				e.diagnosedAt,
				...n
			]
		} : null;
		case "watch-set": return P.test(e.projectKey) ? {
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
		case "list-checkins": return Number.isInteger(e.page) && e.page >= 0 && e.page < 1e3 ? {
			script: "list-checkins",
			args: [
				"--page",
				String(e.page),
				...n
			]
		} : null;
		case "remove-import": {
			let t = qs(e.path) ? Ks(e.path) : "", r = t.split("/");
			return t && r.length >= 3 && r[r.length - 2] === "wall-doctor-imports" && Ws.test(r[r.length - 1]) ? {
				script: "remove-import",
				args: [t, ...n]
			} : null;
		}
	}
}
function Qs(e, t, n) {
	let r = Zs(t, n);
	return r && qs(e) ? `npm --prefix ${Ks(e)} run ${r.script} -- ${r.args.join(" ")}` : "";
}
var $s = /* @__PURE__ */ new Set([
	"shell",
	"execute_bash",
	"bash",
	"run_shell",
	"run_command"
]), ec = /[;|&$`<>(){}*?!~'"\\\n\r]/;
function tc(e, t, n, r, i) {
	return nc(e, t, n, Zs(r, i));
}
function nc(e, t, n, r) {
	let i = (e) => ({
		approvable: !1,
		reason: e
	});
	if (!r) return i("The requested command is not valid");
	if (!$s.has(e.trim().toLowerCase())) return i(`Tool "${e}" is not the ${r.script} command`);
	let a = t.trim(), o, s = /^cd\s+(\S+)\s+&&\s+(.*)$/s.exec(a);
	if (s && (o = s[1], a = s[2]), ec.test(a) || o && ec.test(o)) return i("Command contains shell metacharacters");
	let c = a.split(/\s+/), l = 0;
	if (c[l++] !== "npm") return i(`Not the ${r.script} command`);
	let u;
	if (c[l] === "--prefix" && (u = c[l + 1], l += 2), c[l] !== "run" || c[l + 1] !== r.script || c[l + 2] !== "--") return i(`Not the ${r.script} command`);
	l += 3;
	let d = c.slice(l);
	return d.length !== r.args.length || d.some((e, t) => e !== r.args[t]) ? i(`Arguments are not exactly: ${r.script} -- ${r.args.join(" ")}`) : (u !== void 0 || o !== void 0) && (u === void 0 || Ks(u) === Ks(n)) && (o === void 0 || Ks(o) === Ks(n)) ? {
		approvable: !0,
		reason: ""
	} : i("Working directory not pinned to the Wall Doctor checkout");
}
var rc = /reject|deny|denied|cancel/i;
function ic(e, t, n, r) {
	let i = !1, a = !1;
	for (let o of e) {
		if (o.role !== "permission") continue;
		let { tool: e, input: s } = ie(o);
		if (!tc(e, s, t, n, r).approvable) {
			a = !0;
			continue;
		}
		let c = o.meta.resolved;
		c && !(typeof c == "string" && rc.test(c)) && (i = !0);
	}
	return {
		approved: i,
		foreign: a
	};
}
var ac = [
	"projectKey",
	"path",
	"name",
	"source",
	"repoUrl",
	"addedAt",
	"firstDiagnosisAt",
	"watched",
	"optedOutAt"
], oc = /^https:\/\/[A-Za-z0-9.:/_-]+$/;
function sc(e) {
	let t = Ys(e);
	return !t || !Xs(t, ac) || typeof t.projectKey != "string" || !P.test(t.projectKey) || !qs(t.path) || typeof t.name != "string" || t.name === "" || t.source !== "import" && t.source !== "manual" || t.repoUrl !== null && (typeof t.repoUrl != "string" || t.source !== "import" || !oc.test(t.repoUrl)) || !Js(t.addedAt) || t.firstDiagnosisAt !== null && !Js(t.firstDiagnosisAt) || typeof t.watched != "boolean" || (t.watched ? t.optedOutAt !== null : !Js(t.optedOutAt)) ? null : {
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
function cc(e) {
	let t = Ys(e);
	if (!t || !Xs(t, [
		"schema",
		"updatedAt",
		"projects"
	]) || t.schema !== "wall-doctor/watch@1" || !Js(t.updatedAt) || !Array.isArray(t.projects)) return null;
	let n = [];
	for (let e of t.projects) {
		let t = sc(e);
		if (!t || n.some((e) => e.projectKey === t.projectKey)) return null;
		n.push(t);
	}
	return {
		updatedAt: t.updatedAt,
		projects: n
	};
}
function lc(e, t, n) {
	let r = e.trim();
	for (let [e, i] of [[n, !0], [t, !1]]) if (r.startsWith(`${e} {`)) try {
		let t = Ys(JSON.parse(r.slice(e.length + 1)));
		return t ? {
			failed: i,
			j: t
		} : null;
	} catch {
		return null;
	}
	return null;
}
var uc = /* @__PURE__ */ new Set([
	"add",
	"set",
	"remove",
	"list"
]);
function dc(e) {
	let t = lc(e, zs, Bs);
	if (!t) return null;
	let { j: n } = t;
	if (n.schema !== "wall-doctor/watch-result@1" || typeof n.nonce != "string") return null;
	if (t.failed) return typeof n.error == "string" ? {
		ok: !1,
		nonce: n.nonce,
		error: n.error
	} : null;
	if (typeof n.action != "string" || !uc.has(n.action) || !qs(n.file) || n.file.split("/").pop() !== "watch.json" || typeof n.exists != "boolean" || typeof n.changed != "boolean" || typeof n.projectKey != "string" || (n.action === "list" ? n.projectKey !== "" || n.changed : !P.test(n.projectKey))) return null;
	let r = null;
	return n.registry !== null && (r = cc(n.registry), !r) || n.exists !== (r !== null) || n.changed && !n.exists ? null : {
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
var fc = (e) => typeof e == "number" && Number.isInteger(e) && e >= 0;
function pc(e) {
	let t = lc(e, Vs, Hs);
	if (!t) return null;
	let { j: n } = t;
	if (n.schema !== "wall-doctor/remove-import@1" || typeof n.nonce != "string") return null;
	if (t.failed) return typeof n.error == "string" ? {
		ok: !1,
		nonce: n.nonce,
		error: n.error
	} : null;
	let r = Ys(n.removed);
	return !qs(n.area) || n.area.split("/").pop() !== "wall-doctor-imports" || typeof n.projectKey != "string" || !Ws.test(n.projectKey) || !P.test(n.projectKey) || n.path !== `${n.area}/${n.projectKey}` || !r || !Xs(r, [
		"importDir",
		"watchEntry",
		"checkins"
	]) || typeof r.importDir != "boolean" || typeof r.watchEntry != "boolean" || !fc(r.checkins) || n.watchError !== null && (typeof n.watchError != "string" || n.watchError === "" || r.watchEntry) ? null : {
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
function mc(e) {
	let t = ic(e.rows, e.appDir, e.request, e.nonce);
	if (t.foreign) return { status: "foreign" };
	let n = /* @__PURE__ */ new Map(), r;
	for (let t of e.rows) if (O(t)) for (let i of de(t)) for (let t of i.split(/\r?\n/)) {
		let i = e.parse(t);
		i && i.nonce === e.nonce && (i.ok ? n.set(JSON.stringify(i.result), i.result) : r ??= i.error);
	}
	if (n.size === 0 && r === void 0) return { status: "none" };
	if (!e.approvedHere && !t.approved) return { status: "not-approved" };
	if (n.size === 0) return {
		status: "failed",
		error: r
	};
	let i = (e.assemble ?? ((e) => e.length === 1 ? e[0] : null))([...n.values()]);
	return i === null ? { status: "conflict" } : e.matches && !e.matches(i) ? { status: "mismatch" } : {
		status: "adopted",
		result: i
	};
}
// ui/src/probe-run.ts
var hc = "probe-runner", gc = "probe-worker", _c = "claude-opus-5.5", vc = {
	prepare: "wall-doctor-probe-prep-",
	task: "wall-doctor-probe-task-",
	score: "wall-doctor-probe-score-",
	abandon: "wall-doctor-probe-abandon-"
}, yc = "kiro-crew-aidlc-wall-doctor.probe-run.v1", bc = 1e3, xc = 18e4, Sc = "Command done.", Cc = "Command rejected.", wc = "Task done.", Tc = "wall-doctor/probe-result@1", Ec = "WALL_DOCTOR_PROBE_PREPARED", Dc = "WALL_DOCTOR_PROBE", Oc = "WALL_DOCTOR_PROBE_ABANDONED", kc = "WALL_DOCTOR_PROBE_FAILED", Ac = /^\/[A-Za-z0-9._/-]+$/, jc = /^\d{8}T\d{9}Z$/, Mc = /^[0-9a-f]{64}$/, Nc = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,99}-\d{8}-\d{6}-[0-9a-f]{4}$/, Pc = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, Fc = 500, Ic = (e) => e.length > 1 ? e.replace(/\/+$/, "") : e, Lc = (e) => e instanceof Error ? e.message : String(e), Rc = (e) => typeof e == "object" && e && !Array.isArray(e) ? e : void 0, zc = (e, t) => Object.keys(e).length === t.length && t.every((t) => Object.hasOwn(e, t)), Bc = (e) => typeof e == "number" && Number.isSafeInteger(e) && e >= 0, Vc = (e) => {
	if (typeof e != "string" || !Pc.test(e)) return !1;
	let t = new Date(e);
	return !Number.isNaN(t.getTime()) && t.toISOString() === e;
}, Hc = (e) => typeof e == "string" && Ac.test(e) && e !== "/" && e.slice(1).split("/").every((e) => e !== "" && e !== "." && e !== ".."), Uc = (e) => {
	if (!Hc(e)) return !1;
	let t = e.split("/");
	return t.at(-2) === "copies" && Nc.test(t.at(-1) ?? "");
}, Wc = (e) => `${e.id}#${e.mid}`, Gc = /* @__PURE__ */ new Set([
	"ended",
	"stopped",
	"throttled"
]);
function Kc(e, t) {
	if (!Fn.test(t)) return null;
	let n = ["--nonce", t];
	switch (e.kind) {
		case "prepare": return Hc(e.target) && pa.test(e.experimentId) && pa.test(e.probeId) && Uc(e.copyDir) ? {
			script: "probe",
			args: [
				"prepare",
				e.target,
				"--id",
				e.experimentId,
				"--probe",
				e.probeId,
				"--copy-to",
				e.copyDir,
				...n
			]
		} : null;
		case "score": return jc.test(e.runId) && Gc.has(e.session) && Number.isInteger(e.resumes) && e.resumes >= 0 && e.resumes <= 3 && Number.isInteger(e.outsideScope) && e.outsideScope >= 0 && e.outsideScope <= 1e3 ? {
			script: "probe",
			args: [
				"score",
				"--run",
				e.runId,
				"--session",
				e.session,
				"--resumes",
				String(e.resumes),
				"--outside-scope",
				String(e.outsideScope),
				...n
			]
		} : null;
		case "abandon": return jc.test(e.runId) ? {
			script: "probe",
			args: [
				"abandon",
				"--run",
				e.runId,
				...n
			]
		} : null;
	}
}
function qc(e, t, n) {
	let r = Kc(t, n);
	return r && Hc(e) ? `npm --prefix ${Ic(e)} run ${r.script} -- ${r.args.join(" ")}` : "";
}
function Jc(e, t, n, r, i) {
	return nc(e, t, n, Kc(r, i));
}
var Yc = {
	prepare: "It reads the live checkout and makes a scratch copy of it under the Wall Doctor home, then records the copy's state before the task. The checkout itself is never changed.",
	score: "It measures the scratch copy after the task session and writes one probe-task record under the Wall Doctor home. Nothing outside that area is changed.",
	abandon: "It marks the prepared probe-task run abandoned (one small record under the Wall Doctor home). The copy is kept."
};
function Xc(e, t, n) {
	let r = qc(e, t, n);
	return r ? [
		`Wall Doctor probe-task ${t.kind}, started from the dashboard. Follow these steps exactly.`,
		"",
		`1. Run exactly this command. ${Yc[t.kind]} It waits for the human's approval in the dashboard.`,
		`   ${r}`,
		`   If it is rejected, do not retry and do not run any other command. Reply "${Cc}" and stop.`,
		`2. When it has run, reply "${Sc}" and stop. Do not copy or summarize its output.`,
		"",
		"Rules: run no shell command other than this one, and no other tool either: do not read, grep or list anything yourself. Never push, open pull requests or issues, or send anything to any external service."
	].join("\n") : "";
}
function Zc(e, t, n) {
	let r = t.length > 0 ? ["Before you start, read these files of the project; they hold its guidance for coding agents:", ...t.map((t) => `- ${e}/${t}`)] : ["The project has no guidance files for coding agents."];
	return [
		`Project directory: ${e}`,
		"",
		...r,
		"",
		"Task:",
		n,
		"",
		`Limits: write files only inside ${e}, always with absolute paths under it. Do not edit the guidance files listed above. You have no shell: do not try to run commands, builds or tests. Every write waits for a human's approval; if one is rejected, do not retry it elsewhere.`,
		`When you have finished the task, reply "${wc}" and stop.`
	].join("\n");
}
function Qc(e) {
	return `Continue the task where you stopped. Write files only inside ${e}. When you have finished the task, reply "${wc}" and stop.`;
}
var $c = /* @__PURE__ */ new Set(["write", "fs_write"]), el = /* @__PURE__ */ new Set(["str_replace"]);
function tl(e) {
	let t = e.toLowerCase();
	return t.startsWith(".kiro/steering/") && t.endsWith(".md") || t === "claude.md" || t === "agents.md" || /^aidlc\/spaces\/[^/]+\/memory\/.+/.test(t) || t.startsWith(".kiro/agents/") || t.startsWith(".kiro/hooks/") || t.startsWith(".kiro/settings/");
}
function nl(e) {
	let t = e;
	if (typeof e == "string") {
		let n = e.trim();
		if (!n.startsWith("{")) return null;
		try {
			t = JSON.parse(n);
		} catch {
			return null;
		}
	}
	let n = Rc(t);
	if (!n) return null;
	let r = n.path, i = n.file_path;
	return typeof r == "string" && (i === void 0 || i === r) ? r : r === void 0 && typeof i == "string" ? i : null;
}
function rl(e) {
	if (!e.startsWith("/")) return null;
	let t = [];
	for (let n of e.split("/")) n !== "" && n !== "." && (n === ".." ? t.pop() : t.push(n));
	return `/${t.join("/")}`;
}
function il(e, t, n, r) {
	let i = e.trim().toLowerCase(), a = $c.has(i) ? "write" : el.has(i) ? "edit" : null, o = (e, t = null, n = !1) => ({
		approvable: !1,
		reason: e,
		path: t,
		outside: n,
		kind: a
	});
	if (a === null) return o(i === "" ? "This request is known only from the slot list, without its tool; only a file write or str_replace edit inside the copy can be approved here" : `Only a file write or str_replace edit inside the copy can be approved here; this is a "${e}" request`);
	let s = nl(t);
	if (s === null) return o(a === "edit" ? "The str_replace edit request does not name exactly one file path in its input" : "The write request does not name exactly one file path");
	let c = rl(s), l = (e) => e.startsWith(`${n}/`);
	if (c === null) return o("The path is relative; only an absolute path inside the copy can be approved", s);
	if (!l(c)) return o("The path is outside the copy of this run", s, !0);
	if (!Hc(s) || s !== c) return o("The path is not a plain absolute path (only letters, digits and . _ - /, no . or .. segment)", s);
	let u = s.slice(n.length + 1);
	return new Set(r.map((e) => e.toLowerCase())).has(u.toLowerCase()) || tl(u) ? o(`This is a harness file of the copy (steering, CLAUDE.md, AGENTS.md, the memory layer, agents, hooks or settings); ${a === "edit" ? "an edit" : "a write"} there can only be rejected`, s) : {
		approvable: !0,
		reason: "",
		path: s,
		outside: !1,
		kind: a
	};
}
function al(e, t) {
	let n = e;
	if (typeof e == "string" && e.trim().startsWith("{")) try {
		n = JSON.parse(e);
	} catch {
		n = void 0;
	}
	let r = Rc(n), i = (e, t) => {
		let n = r?.[e] ?? r?.[t];
		return typeof n == "string" ? n : null;
	}, a = i("old_str", "old_string"), o = i("new_str", "new_string");
	return a !== null && o !== null ? `Replace:\n${a}\n\nWith:\n${o}` : t;
}
function ol(e, t) {
	return t === "edit" ? {
		label: `${e}: file edit (str_replace)`,
		pathLead: "Edit of"
	} : t === "write" ? {
		label: `${e}: file write`,
		pathLead: "Write to"
	} : {
		label: e,
		pathLead: "Request on"
	};
}
var sl = /throttl|rate[ -]?limit|too many requests|\b429\b/i;
function cl(e) {
	return e.some((e) => {
		if (e.role !== "error" && e.role !== "system" && e.meta.is_error !== !0 && typeof e.meta.error != "string") return !1;
		let t = [e.content];
		return typeof e.meta.error == "string" && t.push(e.meta.error), t.some((e) => sl.test(e));
	});
}
function ll(e) {
	let t = -1;
	e.forEach((e, n) => {
		e.role === "user" && (t = n);
	});
	let n = !1;
	for (let r of e.slice(t + 1)) if (!(r.role === "user" || r.role === "permission" || r.role === "error" || r.role === "system" || O(r))) {
		if (r.content.trim() === "Task done.") return "done";
		r.content.trim() !== "" && (n = !0);
	}
	return n ? "replied" : "working";
}
var ul = /* @__PURE__ */ new Set([
	"invalid",
	"incomplete",
	"no-opportunity",
	"not-followed",
	"followed"
]), dl = /* @__PURE__ */ new Set([
	"harness-touched",
	"rule-changed",
	"checker-changed",
	"links-added",
	"too-many-changes",
	"incomplete-scoring"
]), fl = /* @__PURE__ */ new Set([
	"prepare",
	"score",
	"abandon"
]), pl = (e) => typeof e.runId == "string" && jc.test(e.runId) && typeof e.projectKey == "string" && P.test(e.projectKey) && typeof e.experimentId == "string" && pa.test(e.experimentId) && typeof e.probeId == "string" && pa.test(e.probeId) && Uc(e.copyDir) && Hc(e.file), ml = [
	"schema",
	"nonce",
	"runId",
	"projectKey",
	"experimentId",
	"probeId",
	"copyDir",
	"taskSha256",
	"harnessHash",
	"harnessMatches",
	"file",
	"harnessPaths"
], hl = [
	"schema",
	"nonce",
	"runId",
	"projectKey",
	"experimentId",
	"probeId",
	"copyDir",
	"harnessHash",
	"harnessAtScore",
	"changes",
	"newOpportunities",
	"newViolations",
	"removedViolations",
	"outcome",
	"reasons",
	"file"
], gl = [
	"schema",
	"nonce",
	"runId",
	"projectKey",
	"experimentId",
	"probeId",
	"copyDir",
	"file"
];
function _l(e) {
	let t = e.trim(), n = /^(WALL_DOCTOR_PROBE(?:_PREPARED|_ABANDONED|_FAILED)?) (\{.*\})$/.exec(t);
	if (!n) return null;
	let r;
	try {
		r = Rc(JSON.parse(n[2]));
	} catch {
		return null;
	}
	if (!r || r.schema !== "wall-doctor/probe-result@1" || typeof r.nonce != "string") return null;
	let i = r.nonce;
	switch (n[1]) {
		case kc: return zc(r, [
			"schema",
			"nonce",
			"step",
			"code",
			"error"
		]) && typeof r.step == "string" && fl.has(r.step) && typeof r.code == "string" && /^[a-z-]{0,40}$/.test(r.code) && typeof r.error == "string" ? {
			ok: !1,
			nonce: i,
			step: r.step,
			code: r.code,
			error: r.error
		} : null;
		case Ec: {
			let e = r.harnessPaths;
			return !zc(r, ml) || !pl(r) || typeof r.taskSha256 != "string" || !Mc.test(r.taskSha256) || typeof r.harnessHash != "string" || !Mc.test(r.harnessHash) || typeof r.harnessMatches != "boolean" || !Array.isArray(e) || e.length > Fc || !e.every((t, n) => ea(t) && (n === 0 || e[n - 1] < t)) ? null : {
				ok: !0,
				nonce: i,
				result: {
					kind: "prepared",
					result: {
						runId: r.runId,
						projectKey: r.projectKey,
						experimentId: r.experimentId,
						probeId: r.probeId,
						copyDir: r.copyDir,
						taskSha256: r.taskSha256,
						harnessHash: r.harnessHash,
						harnessMatches: r.harnessMatches,
						file: r.file,
						harnessPaths: [...e]
					}
				}
			};
		}
		case Dc: {
			let e = Rc(r.changes);
			return !zc(r, hl) || !pl(r) || typeof r.harnessHash != "string" || !Mc.test(r.harnessHash) || typeof r.harnessAtScore != "string" || !Mc.test(r.harnessAtScore) || !e || !zc(e, [
				"added",
				"changed",
				"deleted",
				"linksAdded",
				"outsideScope"
			]) || !Object.values(e).every(Bc) || !Bc(r.newOpportunities) || !Bc(r.newViolations) || !Bc(r.removedViolations) || typeof r.outcome != "string" || !ul.has(r.outcome) || !Array.isArray(r.reasons) || !r.reasons.every((e) => typeof e == "string" && dl.has(e)) || r.outcome === "invalid" != r.reasons.length > 0 ? null : {
				ok: !0,
				nonce: i,
				result: {
					kind: "scored",
					result: {
						runId: r.runId,
						projectKey: r.projectKey,
						experimentId: r.experimentId,
						probeId: r.probeId,
						copyDir: r.copyDir,
						harnessHash: r.harnessHash,
						harnessAtScore: r.harnessAtScore,
						changes: {
							added: e.added,
							changed: e.changed,
							deleted: e.deleted,
							linksAdded: e.linksAdded,
							outsideScope: e.outsideScope
						},
						newOpportunities: r.newOpportunities,
						newViolations: r.newViolations,
						removedViolations: r.removedViolations,
						outcome: r.outcome,
						reasons: [...r.reasons],
						file: r.file
					}
				}
			};
		}
		case Oc: return zc(r, gl) && pl(r) ? {
			ok: !0,
			nonce: i,
			result: {
				kind: "abandoned",
				result: {
					runId: r.runId,
					projectKey: r.projectKey,
					experimentId: r.experimentId,
					probeId: r.probeId,
					copyDir: r.copyDir,
					file: r.file
				}
			}
		} : null;
	}
	return null;
}
var vl = /reject|deny|denied|cancel/i;
function yl(e) {
	let t = !1;
	for (let n of e.rows) {
		if (n.role !== "permission") continue;
		let { tool: r, input: i } = ie(n);
		if (!Jc(r, i, e.appDir, e.request, e.nonce).approvable) return { status: "foreign" };
		let a = n.meta.resolved;
		a && !(typeof a == "string" && vl.test(a)) && (t = !0);
	}
	let n = /* @__PURE__ */ new Map(), r;
	for (let t of e.rows) if (O(t)) for (let i of de(t)) for (let t of i.split(/\r?\n/)) {
		let i = _l(t);
		i && i.nonce === e.nonce && (i.ok ? n.set(JSON.stringify(i.result), i.result) : r ??= {
			code: i.code,
			error: i.error
		});
	}
	if (n.size === 0 && !r) return { status: "none" };
	if (!e.approvedHere && !t) return { status: "not-approved" };
	if (n.size === 0) return {
		status: "failed",
		...r
	};
	if (n.size > 1) return { status: "conflict" };
	let i = [...n.values()][0];
	return e.matches(i) ? {
		status: "adopted",
		result: i
	} : { status: "mismatch" };
}
function bl(e) {
	let t;
	for (let n of e) {
		if (n.role === "user" || n.role === "permission" || O(n)) continue;
		let e = n.content.trim();
		e === "Command rejected." ? t = "rejected" : e === "Command done." && (t = "done");
	}
	return t;
}
var xl = /* @__PURE__ */ new Set([
	"rejected",
	"foreign",
	"cli-failed",
	"not-started",
	"conflict",
	"mismatch",
	"not-approved",
	"no-result",
	"timeout",
	"unreadable"
]);
function Sl(e) {
	let t = e;
	if (typeof e == "string") try {
		t = JSON.parse(e);
	} catch {
		return null;
	}
	let n = Rc(t);
	if (!n || n.v !== 1) return null;
	let r = Rc(n.task), i = Rc(n.slots);
	if (!r || typeof r.text != "string" || r.text.length > 2e3 || typeof r.sha256 != "string" || !Mc.test(r.sha256) || typeof n.appDir != "string" || typeof n.target != "string" || typeof n.projectKey != "string" || !P.test(n.projectKey) || typeof n.experimentId != "string" || typeof n.probeId != "string" || typeof n.copyDir != "string" || typeof n.nonce != "string" || !Bc(n.timeoutMinutes) || n.timeoutMinutes < 5 || n.timeoutMinutes > 60 || !Vc(n.startedAt) || !i || !Bc(n.resumes) || n.resumes > 3 || !Array.isArray(n.outsideRejected) || n.outsideRejected.length > 1e3 || !n.outsideRejected.every((e) => typeof e == "string" && e.length < 300) || !(n.taskSentAt === null || Vc(n.taskSentAt)) || !(n.scoreAs === null || typeof n.scoreAs == "string" && Gc.has(n.scoreAs)) || !(n.runId === null || typeof n.runId == "string" && jc.test(n.runId)) || n.harnessMatches !== null && typeof n.harnessMatches != "boolean" || ![
		"prepare",
		"task",
		"score",
		"abandon",
		"done"
	].includes(n.step)) return null;
	let a = {
		kind: "prepare",
		target: n.target,
		experimentId: n.experimentId,
		probeId: n.probeId,
		copyDir: n.copyDir
	};
	if (!qc(n.appDir, a, n.nonce)) return null;
	let o = null;
	if (n.harnessPaths !== null) {
		let e = n.harnessPaths;
		if (!Array.isArray(e) || e.length > Fc || !e.every((e) => ea(e))) return null;
		o = [...e];
	}
	let s = {};
	for (let [e, t] of Object.entries(i)) {
		if (!Object.hasOwn(vc, e) || typeof t != "string" || !t.startsWith(vc[e]) || t.length > 200) return null;
		s[e] = t;
	}
	let c = n.step;
	if (c !== "prepare" && (n.runId === null || o === null)) return null;
	let l = null;
	if (n.failed !== null) {
		let e = Rc(n.failed);
		if (!e || typeof e.step != "string" || !fl.has(e.step) || typeof e.failure != "string" || !xl.has(e.failure) || typeof e.code != "string" || typeof e.error != "string") return null;
		l = {
			step: e.step,
			failure: e.failure,
			code: e.code,
			error: e.error
		};
	}
	let u = null;
	if (n.end !== null) {
		let e = Rc(n.end), t = (e, t) => _l(`${e} ${JSON.stringify({
			schema: Tc,
			nonce: n.nonce,
			...Rc(t)
		})}`);
		if (e?.kind === "scored") {
			let n = t(Dc, e.result);
			if (!n?.ok || n.result.kind !== "scored" || typeof e.session != "string" || !Gc.has(e.session) || !Bc(e.resumes) || e.resumes > 3) return null;
			u = {
				kind: "scored",
				result: n.result.result,
				session: e.session,
				resumes: e.resumes
			};
		} else if (e?.kind === "abandoned") {
			let n = t(Oc, e.result);
			if (!n?.ok || n.result.kind !== "abandoned") return null;
			u = {
				kind: "abandoned",
				result: n.result.result
			};
		} else return null;
	}
	return c === "done" == (u !== null) ? {
		v: 1,
		appDir: Ic(n.appDir),
		target: n.target,
		projectKey: n.projectKey,
		experimentId: n.experimentId,
		probeId: n.probeId,
		task: {
			text: r.text,
			sha256: r.sha256
		},
		timeoutMinutes: n.timeoutMinutes,
		copyDir: n.copyDir,
		nonce: n.nonce,
		startedAt: n.startedAt,
		step: c,
		runId: n.runId,
		harnessPaths: o,
		harnessMatches: n.harnessMatches,
		slots: s,
		taskSentAt: n.taskSentAt,
		resumes: n.resumes,
		outsideRejected: [...n.outsideRejected],
		scoreAs: n.scoreAs,
		failed: l,
		end: u
	} : null;
}
function Cl(e) {
	return {
		load() {
			try {
				return e ? Sl(e.getItem(yc)) : null;
			} catch {
				return null;
			}
		},
		save(t) {
			try {
				e?.setItem(yc, JSON.stringify(t));
			} catch {}
		},
		clear() {
			try {
				e?.removeItem(yc);
			} catch {}
		}
	};
}
var wl = () => {
	let e = null;
	return {
		load: () => Sl(e),
		save: (t) => {
			e = JSON.stringify(t);
		},
		clear: () => {
			e = null;
		}
	};
};
async function Tl(e) {
	let t = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(e));
	return Array.from(new Uint8Array(t), (e) => e.toString(16).padStart(2, "0")).join("");
}
function El(e, t) {
	if (t.saved) return {
		ok: !1,
		reason: t.saved.projectKey === e.projectKey && t.saved.experimentId === e.experimentId && t.saved.probeId === e.probeId ? "This probe task's run is in the probe task run panel at the top of the page." : "Another probe task run is in the probe task run panel at the top of the page; finish or close it first (one run at a time)."
	};
	if (e.pending) return {
		ok: !1,
		reason: "A prepared run of this probe task is waiting to be scored (see above); one run at a time."
	};
	if (e.stale) return {
		ok: !1,
		reason: "This probe task is stale (the frozen rule or its checker changed), so it cannot run again."
	};
	if (t.superseded) return {
		ok: !1,
		reason: "The experiment is superseded (its rule file changed or went away), so its probe tasks cannot run again."
	};
	if (!t.connected) return {
		ok: !1,
		reason: "Running a probe task needs the Kiro Crew Gateway, which is not connected."
	};
	if (!Hc(t.appDir)) return {
		ok: !1,
		reason: "Enter the Wall Doctor checkout in the Live session first."
	};
	if (!t.registry.loaded) return {
		ok: !1,
		reason: "Load the Bot watch state first: a probe task runs only on a live checkout registered for Bot watch, and the page reads its path from the watch registry.",
		fix: "load-watch"
	};
	let n = t.registry.entry;
	return !n || n.source !== "manual" ? {
		ok: !1,
		reason: n ? "This project is an import (a one-shot clone); probe tasks run only on a live checkout." : "This project is not in the watch registry this page loaded; probe tasks run only on a live checkout registered for Bot watch."
	} : Hc(n.path) ? t.copy.ok ? Uc(t.copy.path) ? {
		ok: !0,
		target: Ic(n.path),
		copyDir: t.copy.path
	} : {
		ok: !1,
		reason: "The generated copy path is not one core accepts (<home>/.wall-doctor/copies/<patient>-<stamp>)."
	} : {
		ok: !1,
		reason: t.copy.reason
	} : {
		ok: !1,
		reason: "The project's path in the watch registry is not usable for a pinned command (absolute path of letters, digits and . _ - / only)."
	};
}
function Dl(e, t, n) {
	return [
		`Run probe task ${e.probeId} of ${e.experimentId}? It is not real work: it checks whether an agent reads and applies the frozen rule in a small task.`,
		`Task: "${e.task.text.trim().replace(/\s*\n\s*/g, " ")}"`,
		`The live checkout ${t} is only read. The task runs in a new scratch copy: ${n}.`,
		`Three steps, each waiting for you: approve the prepare command, start the task session and approve each file it writes (time limit ${e.limits.timeoutMinutes} minutes), then approve the score command.`,
		"This runs an agent in a scratch copy and costs Kiro credits."
	];
}
function Ol(e) {
	if (!e) return "idle";
	switch (e.step) {
		case "prepare": return e.failed ? "prepare-failed" : "preparing";
		case "task": return e.slots.task ? "task" : "prepared";
		case "score": return e.failed ? "score-failed" : "scoring";
		case "abandon": return e.failed ? "abandon-failed" : "abandoning";
		case "done": return e.end.kind === "scored" ? "scored" : "abandoned";
	}
}
function kl(e, t) {
	return e.taskSentAt !== null && t.getTime() - Date.parse(e.taskSentAt) >= e.timeoutMinutes * 6e4;
}
function Al(e, t) {
	return e.progress === "done" && t === 0 ? "ended" : e.throttled ? "throttled" : "stopped";
}
function jl(e) {
	let { gateway: t } = e, n = e.store ?? wl(), r = e.now ?? (() => /* @__PURE__ */ new Date()), i = e.makeNonce ?? In, a = e.sha256 ?? Tl, o = {
		phase: "idle",
		saved: null,
		cards: [],
		worker: {
			progress: "working",
			throttled: !1
		},
		busy: !1,
		reattached: !1
	}, s = /* @__PURE__ */ new Set(), c = (e) => {
		o = {
			...o,
			...e
		};
		for (let e of s) e();
	}, l = (e, t = {}) => {
		e ? n.save(e) : n.clear(), c({
			saved: e,
			phase: Ol(e),
			...t
		});
	}, u = !1, d = 0, f = 0, p = /* @__PURE__ */ new Set(), m = 0, h = (e) => e.step === "prepare" || e.step === "score" || e.step === "abandon" ? e.step : null, g = (e, t) => t === "prepare" ? {
		kind: "prepare",
		target: e.target,
		experimentId: e.experimentId,
		probeId: e.probeId,
		copyDir: e.copyDir
	} : t === "score" ? {
		kind: "score",
		runId: e.runId,
		session: e.scoreAs,
		resumes: e.resumes,
		outsideScope: e.outsideRejected.length
	} : {
		kind: "abandon",
		runId: e.runId
	}, _ = (e, t) => (n) => {
		let r = n.result;
		return r.projectKey !== e.projectKey || r.experimentId !== e.experimentId || r.probeId !== e.probeId || r.copyDir !== e.copyDir ? !1 : t === "prepare" ? n.kind === "prepared" && n.result.taskSha256 === e.task.sha256 : t === "score" ? n.kind === "scored" && n.result.runId === e.runId && n.result.changes.outsideScope === e.outsideRejected.length : n.kind === "abandoned" && r.runId === e.runId;
	}, v = (e, t, n, r, i = "") => l({
		...e,
		failed: {
			step: t,
			failure: n,
			code: i,
			error: r
		}
	}), y = {
		prepare: "Prepare",
		score: "Score",
		abandon: "Abandon"
	}, b = async (e, n) => {
		let i = e.slots[n];
		if (!t || !i || e.failed) return;
		let a = m, s;
		try {
			s = await t.readHistory(i);
		} catch (t) {
			if (a !== m || o.saved !== e) return;
			r().getTime() - d >= 18e4 ? v(e, n, "unreadable", `${y[n]}: could not read session ${i}: ${Lc(t)}`) : c({ error: `Could not read the session: ${Lc(t)}` });
			return;
		}
		let l = await t.readSlotRow(i).catch(() => null);
		if (a !== m || o.saved !== e) return;
		let h = g(e, n), b = le(ae(s, i), ce(l, i)).filter((e) => !p.has(Wc(e))).map((t) => ({
			key: Wc(t),
			approval: t,
			...Jc(t.tool, t.input, e.appDir, h, e.nonce),
			path: null,
			outside: !1,
			kind: null
		})), S = ue(s), C = yl({
			rows: s,
			appDir: e.appDir,
			request: h,
			nonce: e.nonce,
			approvedHere: u,
			matches: _(e, n)
		}), w = () => b.filter((e) => !e.approvable);
		switch (C.status) {
			case "foreign":
				v(e, n, "foreign", `${y[n]} not used: the session ${i} holds a permission request (pending or decided) for something other than the pinned command. Reject it here or in the Crew chat if it is still open.`), c({
					cards: w(),
					stats: S,
					error: void 0
				});
				return;
			case "failed":
				v(e, n, "cli-failed", `${y[n]} refused${C.code ? ` (${C.code})` : ""}: ${C.error}`, C.code), c({
					cards: [],
					stats: S,
					error: void 0
				});
				return;
			case "conflict":
				v(e, n, "conflict", `${y[n]}: conflicting results in the session; none was used.`), c({
					cards: [],
					stats: S
				});
				return;
			case "mismatch":
				v(e, n, "mismatch", `${y[n]}: the result names another run, copy or probe task than this one; it was not used.`), c({
					cards: [],
					stats: S
				});
				return;
			case "adopted":
				x(e, C.result), c({
					cards: [],
					stats: S,
					error: void 0
				});
				return;
		}
		if (b.length > 0) {
			d = r().getTime(), f = 0, c({
				cards: b,
				stats: S,
				error: void 0
			});
			return;
		}
		let T = bl(s);
		if (T === "rejected") v(e, n, "rejected", `${y[n]} rejected: the command did not run.`), c({
			cards: [],
			stats: S
		});
		else if (T === "done") {
			if (++f >= 2) {
				v(e, n, C.status === "not-approved" ? "not-approved" : "no-result", C.status === "not-approved" ? `${y[n]}: the result in session ${i} was not approved from this page, so it was not used.` : `${y[n]}: session ${i} finished, but no result from the command was found in its history.`), c({
					cards: [],
					stats: S
				});
				return;
			}
			c({
				cards: b,
				stats: S
			});
		} else f = 0, r().getTime() - d >= 18e4 ? (v(e, n, "timeout", `${y[n]}: no approval card and no result appeared in session ${i} within ${xc / 6e4} minutes.`), c({
			cards: [],
			stats: S
		})) : c({
			cards: b,
			stats: S,
			error: void 0
		});
	}, x = (e, t) => {
		t.kind === "prepared" ? l({
			...e,
			step: "task",
			runId: t.result.runId,
			harnessPaths: t.result.harnessPaths,
			harnessMatches: t.result.harnessMatches,
			failed: null
		}) : t.kind === "scored" ? l({
			...e,
			step: "done",
			failed: null,
			end: {
				kind: "scored",
				result: t.result,
				session: e.scoreAs,
				resumes: e.resumes
			}
		}) : l({
			...e,
			step: "done",
			failed: null,
			end: {
				kind: "abandoned",
				result: t.result
			}
		});
	}, S = async (e) => {
		let n = e.slots.task;
		if (!t || !n) return;
		let i = m, a;
		try {
			a = await t.readHistory(n);
		} catch (t) {
			i === m && o.saved === e && c({ error: `Could not read the task session: ${Lc(t)}` });
			return;
		}
		let s = await t.readSlotRow(n).catch(() => null);
		if (i !== m || o.saved !== e) return;
		let l = kl(e, r()), u = le(ae(a, n), ce(s, n)).filter((e) => !p.has(Wc(e))).map((t) => {
			let n = t.index >= 0 ? a[t.index]?.meta.tool_input : void 0, r = il(t.index >= 0 ? t.tool : "", n ?? t.input, e.copyDir, e.harnessPaths ?? []);
			return {
				key: Wc(t),
				approval: t,
				...r,
				...r.kind === "edit" ? { change: al(n ?? t.input, t.input) } : {},
				...l && r.approvable ? {
					approvable: !1,
					reason: `The probe task's time limit (${e.timeoutMinutes} minutes) ran out; ${r.kind === "edit" ? "an edit" : "a write"} can only be rejected now`
				} : {}
			};
		});
		c({
			cards: u,
			stats: ue(a),
			worker: {
				progress: ll(a),
				throttled: cl(a)
			},
			error: void 0
		});
	}, C = async () => {
		let e = o.saved;
		if (!t || !e) return;
		if (e.step === "task") {
			await S(e);
			return;
		}
		let n = h(e);
		n && await b(e, n);
	}, w = async (e, n) => {
		if (!t) return;
		let i = Xc(e.appDir, g(e, n), e.nonce), a = ++m;
		if (u = !1, f = 0, p.clear(), !i) {
			l({
				...e,
				step: n,
				failed: {
					step: n,
					failure: "not-started",
					code: "",
					error: `${y[n]}: the command could not be built from this run's fields.`
				}
			});
			return;
		}
		let s = r(), h = {
			...e,
			step: n,
			failed: null,
			slots: {
				...e.slots,
				[n]: void 0
			}
		};
		delete h.slots[n], l(h, {
			cards: [],
			busy: !0,
			error: void 0,
			stats: void 0
		});
		try {
			await t.startSession(`${vc[n]}${s.getTime()}`, hc, i, (e) => {
				let t = o.saved;
				return a !== m || !t || t.step !== n ? !1 : (d = r().getTime(), l({
					...t,
					slots: {
						...t.slots,
						[n]: e
					}
				}), !0);
			});
		} catch (e) {
			if (a !== m || !o.saved) return;
			let t = o.saved, r = e instanceof D ? e.slot : void 0;
			if (r === void 0 || t.slots[n] !== r || e instanceof D && e.status !== void 0) {
				l({
					...t,
					failed: {
						step: n,
						failure: "not-started",
						code: "",
						error: `${y[n]}: session not started: ${Lc(e)}`
					}
				}, { busy: !1 });
				return;
			}
			c({ error: `The prompt's receipt could not be read (${Lc(e)}); following the session.` });
		}
		c({ busy: !1 }), await C();
	}, T = async (e, n) => {
		let i = o.saved, a = o.cards.find((t) => t.key === e);
		if (!t || !i || !a) {
			c({ error: "That approval is no longer pending." });
			return;
		}
		if (!a.approval.decidable) {
			c({ error: "This approval can only be decided in the Crew chat (no delivery id for the slot approve route)." });
			return;
		}
		if (n === "approved" && !a.approvable) {
			c({ error: `Not approvable from the dashboard: ${a.reason}` });
			return;
		}
		c({
			deciding: e,
			error: void 0
		});
		try {
			n === "approved" ? await t.approveAction(a.approval) : await t.rejectAction(a.approval);
		} catch (e) {
			c({
				deciding: void 0,
				error: `Decision not sent: ${Lc(e)}`
			});
			return;
		}
		p.add(e);
		let s = o.saved;
		if (c({
			deciding: void 0,
			cards: o.cards.filter((t) => t.key !== e)
		}), !s) return;
		if (s.step === "task") {
			n === "rejected" && a.outside && !s.outsideRejected.includes(e) && l({
				...s,
				outsideRejected: [...s.outsideRejected, e].slice(0, bc)
			}), await C();
			return;
		}
		let m = h(s);
		m && !s.failed && (n === "rejected" && a.approvable ? v(s, m, "rejected", `${y[m]} rejected: the command did not run.`) : (n === "approved" && (u = !0, d = r().getTime(), f = 0), await C()));
	};
	return {
		getState: () => o,
		subscribe(e) {
			return s.add(e), () => s.delete(e);
		},
		reattach() {
			if (o.reattached) return;
			let e = o.saved ?? n.load();
			d = r().getTime(), c({
				saved: e,
				phase: Ol(e),
				reattached: !0
			});
		},
		refresh: C,
		async start({ appDir: e, target: n, copyDir: s, entry: l }) {
			if (!t || o.saved || o.busy) return;
			let u = i(), d = await a(l.task.text);
			if (o.saved) return;
			if (d !== l.task.sha256) {
				c({ error: "The probe task's text does not match its sha256 in the listing; nothing was started." });
				return;
			}
			let f = {
				v: 1,
				appDir: Ic(e),
				target: Ic(n),
				projectKey: l.projectKey,
				experimentId: l.experimentId,
				probeId: l.probeId,
				task: {
					text: l.task.text,
					sha256: l.task.sha256
				},
				timeoutMinutes: l.limits.timeoutMinutes,
				copyDir: s,
				nonce: u,
				startedAt: r().toISOString(),
				step: "prepare",
				runId: null,
				harnessPaths: null,
				harnessMatches: null,
				slots: {},
				taskSentAt: null,
				resumes: 0,
				outsideRejected: [],
				scoreAs: null,
				failed: null,
				end: null
			};
			qc(f.appDir, g(f, "prepare"), u) ? await w(f, "prepare") : c({ error: "The checkout, project path or copy path is not usable for a pinned command (absolute path of letters, digits and . _ - / only); nothing was started." });
		},
		async startTask() {
			let e = o.saved;
			if (!t || !e || Ol(e) !== "prepared" || o.busy) return;
			if (await a(e.task.text) !== e.task.sha256 || o.saved !== e) {
				c({ error: "The task text does not match the prepared run's task sha256; the task session was not started." });
				return;
			}
			let n = Zc(e.copyDir, e.harnessPaths ?? [], e.task.text), i = ++m;
			p.clear();
			let s = r();
			c({
				busy: !0,
				error: void 0,
				cards: []
			});
			try {
				await t.startSession(`${vc.task}${s.getTime()}`, gc, n, (t) => i !== m || o.saved !== e ? !1 : (l({
					...e,
					slots: {
						...e.slots,
						task: t
					},
					taskSentAt: r().toISOString()
				}), !0));
			} catch (e) {
				let t = o.saved;
				if (i !== m || !t) return;
				let n = e instanceof D ? e.slot : void 0;
				if (n === void 0 || t.slots.task !== n || e instanceof D && e.status !== void 0) {
					let n = {
						...t,
						slots: { ...t.slots },
						taskSentAt: null
					};
					delete n.slots.task, l(n, {
						busy: !1,
						error: `Task session not started: ${Lc(e)}. Nothing was sent; you can start it again.`
					});
					return;
				}
				c({ error: `The prompt's receipt could not be read (${Lc(e)}); following the session.` });
			}
			c({ busy: !1 }), await C();
		},
		async continueTask() {
			let e = o.saved;
			if (!t || !e || Ol(e) !== "task" || o.busy || e.resumes >= 3 || kl(e, r()) || o.cards.length > 0 || o.worker.progress === "done") return;
			let n = {
				...e,
				resumes: e.resumes + 1
			};
			l(n, {
				busy: !0,
				error: void 0
			});
			try {
				await t.sendMessage(e.slots.task, gc, Qc(e.copyDir)), c({
					busy: !1,
					worker: {
						...o.worker,
						progress: "working"
					}
				});
			} catch (e) {
				c({
					busy: !1,
					error: `Continue not sent (it still counts as one of 3): ${Lc(e)}`
				});
			}
			await C();
		},
		async score() {
			let e = o.saved;
			if (!t || !e || o.busy) return;
			let n = Ol(e);
			if (n === "task") {
				let n = e, r = o.cards.filter((e) => e.approval.decidable);
				for (let i of r) try {
					await t.rejectAction(i.approval), p.add(i.key), i.outside && !n.outsideRejected.includes(i.key) && (n = {
						...n,
						outsideRejected: [...n.outsideRejected, i.key]
					});
				} catch (t) {
					c({ error: `Could not reject an open write request before scoring: ${Lc(t)}. Reject it here or in the Crew chat, then score again.` }), n !== e && l(n);
					return;
				}
				let i = Al(o.worker, o.cards.length);
				await w({
					...n,
					scoreAs: i
				}, "score");
			} else n === "score-failed" && e.scoreAs && await w(e, "score");
		},
		async abandon(e) {
			let n = o.saved;
			if (!t || !n || o.busy) return;
			let r = Ol(n);
			if (r === "prepare-failed") {
				if (!e || !jc.test(e.runId)) return;
				await w({
					...n,
					runId: e.runId,
					harnessPaths: n.harnessPaths ?? []
				}, "abandon");
			} else if ([
				"prepared",
				"task",
				"score-failed",
				"abandon-failed"
			].includes(r)) {
				if (r === "task") for (let e of o.cards.filter((e) => e.approval.decidable)) try {
					await t.rejectAction(e.approval), p.add(e.key);
				} catch {}
				await w(n, "abandon");
			}
		},
		approve: (e) => T(e, "approved"),
		reject: (e) => T(e, "rejected"),
		close() {
			let e = Ol(o.saved);
			[
				"prepare-failed",
				"abandon-failed",
				"scored",
				"abandoned"
			].includes(e) && (m++, p.clear(), l(null, {
				cards: [],
				stats: void 0,
				error: void 0,
				worker: {
					progress: "working",
					throttled: !1
				}
			}));
		}
	};
}
var Ml = {
	followed: "followed the rule",
	"not-followed": "did not follow the rule",
	"no-opportunity": "gave the rule no opportunity (the task did not exercise it)",
	incomplete: "incomplete (not counted)",
	invalid: "invalid (not counted)"
}, Nl = {
	ended: "ended (the agent replied that the task is done)",
	stopped: "stopped (scored as it stood; counts as incomplete)",
	throttled: "throttled (scored as it stood; counts as incomplete)"
}, Pl = (e) => Math.max(0, Math.floor(e / 6e4)), Fl = (e, t, n) => `${e} ${e === 1 ? t : n}`;
function Il(e, t) {
	let n = e.saved;
	if (!n) return null;
	let r = `Probe task run: ${n.probeId} of ${n.experimentId} on ${n.projectKey} (not real work)`, i = `Scratch copy: ${n.copyDir} (kept after the run; delete it by hand when done). The live checkout ${n.target} is only read.`, a = n.runId ? `Run ${n.runId}${n.harnessMatches === !1 ? "; the copy's harness is not the freeze's, so this run is grouped apart" : ""}.` : null, o = n.failed?.error ?? null, s = (e) => ({
		id: "abandon",
		label: "Abandon run",
		hint: "Ends the run without a score: one pinned command, waiting for your approval. The copy is kept.",
		...e ? { disabled: e } : {}
	}), c = (e) => ({
		id: "close",
		label: "Close",
		hint: e
	}), l = {
		title: r,
		error: e.error ?? o
	};
	switch (Ol(n)) {
		case "preparing": return {
			...l,
			pill: e.cards.length > 0 ? {
				tone: "yellow",
				label: "Awaiting your approval"
			} : {
				tone: "slate",
				label: "Preparing"
			},
			step: "Step 1 of 3: prepare the scratch copy.",
			lines: [i],
			waiting: n.slots.prepare ? e.cards.length > 0 ? "Approve the prepare command below to make the copy." : "Waiting for the probe-runner to ask for the prepare command…" : "Starting the probe-runner session…",
			cardsLabel: "Prepare",
			actions: []
		};
		case "prepare-failed": {
			let e = t.foundPending && t.foundPending.copyDir === n.copyDir ? t.foundPending : null, r = [];
			return e && r.push({
				id: "abandon-found",
				label: "Abandon the prepared run",
				hint: `The listing shows that the prepare did run (${e.runId}, this run's copy). Abandoning it frees the home for the next run.`,
				primary: !0
			}), r.push(c(n.failed?.failure === "cli-failed" || n.failed?.failure === "rejected" ? "Nothing was prepared and no record was left. Close this run, then Run probe task… again when ready." : "Forgets this run on this page. If the prepare ran anyway, Check for Bot results shows its run as waiting in the probe task's row; it then blocks the next run until it is scored or abandoned.")), {
				...l,
				pill: {
					tone: "red",
					label: "Prepare did not finish"
				},
				step: "Step 1 of 3 did not finish.",
				lines: [i],
				waiting: null,
				cardsLabel: "Prepare",
				actions: r
			};
		}
		case "prepared": return {
			...l,
			pill: {
				tone: "slate",
				label: "Copy prepared"
			},
			step: "Step 2 of 3: the task session.",
			lines: [
				...a ? [a] : [],
				i,
				`Start the task session: the probe-worker agent (${_c}) does the task in the copy, with the copy's ${Fl(n.harnessPaths?.length ?? 0, "harness file", "harness files")} listed in its prompt. Each file it writes or edits waits for your approval here; only writes and str_replace edits inside the copy can be approved. Time limit: ${n.timeoutMinutes} minutes from the start. This costs Kiro credits.`
			],
			waiting: null,
			cardsLabel: "Task",
			actions: [{
				id: "start-task",
				label: "Start the task session",
				hint: "Sends the task to a new probe-worker session (once per run).",
				primary: !0,
				...e.busy ? { disabled: "Starting…" } : {}
			}, s(e.busy ? "Starting…" : void 0)]
		};
		case "task": {
			let r = n.taskSentAt ? t.now.getTime() - Date.parse(n.taskSentAt) : 0, o = kl(n, t.now), c = e.cards.length, u = e.worker.progress === "done", d = Al(e.worker, c), f = [
				...a ? [a] : [],
				i,
				o ? `Time limit reached: ${n.timeoutMinutes} of ${n.timeoutMinutes} minutes used. Writes can only be rejected now; score the run as it stands or abandon it.` : `Time used: ${Pl(r)} of ${n.timeoutMinutes} minutes.`,
				`Continue used ${n.resumes} of 3 times. Write requests rejected for being outside the copy: ${n.outsideRejected.length} (recorded, not scored).`,
				...e.worker.throttled ? ["The session reports a throttle: Continue may work later, or score the run as it stands (recorded as throttled, counts as incomplete)."] : []
			], p = c > 0 ? {
				tone: "yellow",
				label: "Awaiting your approval"
			} : u ? {
				tone: "green",
				label: "Task done"
			} : e.worker.progress === "replied" ? {
				tone: "slate",
				label: "Agent replied"
			} : {
				tone: "slate",
				label: "Agent running"
			}, m = n.resumes >= 3 ? "Continue was used 3 times, the most a run allows." : o ? "The time limit was reached." : c > 0 ? "Decide the open write and edit requests first." : u ? "The agent said the task is done." : e.worker.progress === "working" && !e.worker.throttled ? "The agent is still running." : e.busy ? "Sending…" : void 0, h = [];
			return u && c === 0 ? h.push({
				id: "score",
				label: "Score the run",
				hint: "Step 3: measures the copy with the freeze's checker (recorded as ended). One pinned command, waiting for your approval.",
				primary: !0,
				...e.busy ? { disabled: "Busy…" } : {}
			}) : (h.push({
				id: "continue",
				label: "Continue the task",
				hint: `Sends "continue" to the same session (${3 - n.resumes} of 3 left).`,
				...m ? { disabled: m } : {}
			}), h.push({
				id: "score",
				label: "Score as it stands",
				hint: `Rejects any open write or edit request, then measures the copy as it is (recorded as ${d}: counts as incomplete). One pinned command, waiting for your approval.`,
				...e.busy ? { disabled: "Busy…" } : {}
			})), h.push(s(e.busy ? "Busy…" : void 0)), {
				...l,
				pill: p,
				step: "Step 2 of 3: the task session.",
				lines: f,
				waiting: n.slots.task ? c > 0 ? "Decide each write or edit request below: Approve only writes and edits inside the copy." : u ? "The agent replied that the task is done: score the run." : e.worker.progress === "replied" ? "The agent replied without saying the task is done: continue the task, or score it as it stands." : "The agent is doing the task. Its write and edit requests appear here as it makes them." : "Starting the probe-worker session…",
				cardsLabel: "Task",
				actions: h
			};
		}
		case "scoring": return {
			...l,
			pill: e.cards.length > 0 ? {
				tone: "yellow",
				label: "Awaiting your approval"
			} : {
				tone: "slate",
				label: "Scoring"
			},
			step: "Step 3 of 3: score the run.",
			lines: [...a ? [a] : [], `The task session is recorded as ${n.scoreAs ? Nl[n.scoreAs] : "?"}, with ${Fl(n.resumes, "resume", "resumes")} and ${n.outsideRejected.length} write or edit request(s) outside the copy rejected.`],
			waiting: n.slots.score ? e.cards.length > 0 ? "Approve the score command below." : "Waiting for the probe-runner to ask for the score command…" : "Starting the probe-runner session…",
			cardsLabel: "Score",
			actions: []
		};
		case "score-failed": return {
			...l,
			pill: {
				tone: "red",
				label: "Score did not finish"
			},
			step: "Step 3 of 3 did not finish; the prepared run is still waiting to be scored.",
			lines: [...a ? [a] : [], i],
			waiting: null,
			cardsLabel: "Score",
			actions: [{
				id: "score",
				label: "Score again",
				hint: "A new probe-runner session with the same score command, waiting for your approval.",
				primary: !0,
				...e.busy ? { disabled: "Busy…" } : {}
			}, s(e.busy ? "Busy…" : void 0)]
		};
		case "abandoning": return {
			...l,
			pill: e.cards.length > 0 ? {
				tone: "yellow",
				label: "Awaiting your approval"
			} : {
				tone: "slate",
				label: "Abandoning"
			},
			step: "Ending the run without a score.",
			lines: [...a ? [a] : []],
			waiting: n.slots.abandon ? e.cards.length > 0 ? "Approve the abandon command below." : "Waiting for the probe-runner to ask for the abandon command…" : "Starting the probe-runner session…",
			cardsLabel: "Abandon",
			actions: []
		};
		case "abandon-failed": return {
			...l,
			pill: {
				tone: "red",
				label: "Abandon did not finish"
			},
			step: "The run was not abandoned.",
			lines: [...a ? [a] : [], i],
			waiting: null,
			cardsLabel: "Abandon",
			actions: [{
				id: "abandon",
				label: "Abandon again",
				hint: "A new probe-runner session with the same abandon command, waiting for your approval.",
				primary: !0,
				...e.busy ? { disabled: "Busy…" } : {}
			}, c("Forgets this run on this page. The prepared run then shows as waiting in the probe task's row and blocks the next run until it is scored or abandoned from a terminal.")]
		};
		case "scored": {
			let r = n.end, a = r.result, o = a.changes;
			return {
				...l,
				error: e.error ?? null,
				pill: {
					tone: "green",
					label: "Scored"
				},
				step: "Done: the run is scored.",
				lines: [
					`Outcome: ${Ml[a.outcome]}${a.reasons.length > 0 ? ` (${a.reasons.join(", ")})` : ""}. ${Fl(a.newViolations, "new violation", "new violations")} of ${Fl(a.newOpportunities, "new opportunity", "new opportunities")}; ${Fl(a.removedViolations, "existing violation", "existing violations")} removed.`,
					`Task session: ${Nl[r.session]}; ${Fl(r.resumes, "resume", "resumes")}. Changes in the copy: ${o.added} added, ${o.changed} changed, ${o.deleted} deleted, ${o.linksAdded} link(s) added. Write requests outside the copy rejected: ${o.outsideScope} (recorded, not scored).`,
					i,
					t.listedRunIds.has(a.runId) ? "This run is in the probe task's row below." : "Not yet in the listing: Check for Bot results brings it into the probe task's row.",
					"A probe task never changes the experiment's verdict."
				],
				waiting: null,
				cardsLabel: "Score",
				actions: [c("Clears this panel so another probe task can run. The record stays on the Crew host.")]
			};
		}
		case "abandoned": return {
			...l,
			error: e.error ?? null,
			pill: {
				tone: "gray",
				label: "Abandoned"
			},
			step: "Done: the run was abandoned without a score.",
			lines: [
				...a ? [a] : [],
				i,
				"Check for Bot results refreshes the probe task's row."
			],
			waiting: null,
			cardsLabel: "Abandon",
			actions: [c("Clears this panel so another probe task can run. The abandoned marker stays on the Crew host.")]
		};
		case "idle": return null;
	}
}
// ui/src/bot-watch.ts
var Ll = "wall-doctor-watch-", Rl = "wall-doctor-remove-import-", zl = 18e4, Bl = "Command done.", Vl = "Command rejected.", Hl = (e) => e.length > 1 ? e.replace(/\/+$/, "") : e, Ul = (e) => e instanceof Error ? e.message : String(e), Wl = (e) => `${e.id}#${e.mid}`, Gl = {
	"watch-add": "It registers the imported project for the wall-doctor Bot's weekly read-only check-in in Wall Doctor's watch registry (~/.wall-doctor/watch.json). It changes nothing in the project and grants no treatment rights.",
	"watch-set": "It sets the project's opt-out flag in Wall Doctor's watch registry (~/.wall-doctor/watch.json). The project and its recorded results stay.",
	"watch-list": "It only prints Wall Doctor's watch registry; it creates, changes and deletes nothing.",
	"list-checkins": "It only prints one page of the listing of the Bot's check-in records in Wall Doctor's check-in inbox (~/.wall-doctor/checkins); it creates, changes and deletes nothing.",
	"remove-import": "It deletes the imported project's clone from Wall Doctor's imports area, its check-in records and its watch registry entry. Nothing outside Wall Doctor's area is touched."
}, Kl = {
	"watch-add": "Bot watch registration",
	"watch-set": "Bot watch change",
	"watch-list": "Bot watch state",
	"list-checkins": "Bot check-in listing",
	"remove-import": "Delete"
};
function ql(e, t, n) {
	let r = Qs(e, t, n);
	return r ? [
		`Wall Doctor ${Kl[t.kind].toLowerCase()}, started from the dashboard. Follow these steps exactly.`,
		"",
		`1. Run exactly this command. ${Gl[t.kind]} It waits for the human's approval in the dashboard.`,
		`   ${r}`,
		`   If it is rejected, do not retry and do not run any other command. Reply "${Vl}" and stop.`,
		`2. When it has run, reply "${Bl}" and stop. Do not copy or summarize its output.`,
		"",
		"Rules: run no shell command other than this one, and no other tool either: do not read, grep or list anything yourself. Never push, open pull requests or issues, or send anything to any external service."
	].join("\n") : "";
}
var Jl = (e, t) => (n) => {
	let r = t(n);
	return r ? r.ok ? {
		ok: !0,
		nonce: r.nonce,
		result: {
			kind: e,
			result: r.result
		}
	} : r : null;
}, Yl = (e) => {
	let t = Ts(e);
	return t ? t.ok ? {
		ok: !0,
		nonce: t.nonce,
		result: t.part
	} : {
		ok: !1,
		nonce: t.nonce,
		error: t.error
	} : null;
};
function Xl(e) {
	switch (e.kind) {
		case "list-checkins": return Jl("list-checkins", Yl);
		case "remove-import": return Jl("remove-import", pc);
		default: return Jl("watch", dc);
	}
}
function Zl(e) {
	let t = e.flatMap((e) => e.kind === "list-checkins" ? [e.result] : []);
	if (t.length > 0) {
		if (t.length !== e.length) return null;
		let n = t[0];
		return t.some((e) => e.listing !== n.listing || e.page !== n.page || e.pages !== n.pages) || !Es(t) ? null : {
			kind: "list-checkins",
			result: {
				listing: n.listing,
				page: n.page,
				pages: n.pages,
				parts: [...t].sort((e, t) => e.index - t.index)
			}
		};
	}
	let n = e.length === 1 ? e[0] : void 0;
	return n && n.kind !== "list-checkins" ? n : null;
}
var Ql = (e) => Hl(e).split("/").pop() ?? "";
function $l(e, t) {
	switch (e.kind) {
		case "list-checkins": return t.kind === "list-checkins" && t.result.page === e.page;
		case "remove-import": return t.kind === "remove-import" && t.result.path === Hl(e.path) && t.result.projectKey === Ql(e.path);
		case "watch-list": return t.kind === "watch" && t.result.action === "list";
		case "watch-set": return t.kind === "watch" && t.result.action === "set" && t.result.projectKey === e.projectKey;
		case "watch-add": return t.kind === "watch" && t.result.action === "add" && t.result.projectKey === Ql(e.path) && (t.result.registry?.projects.some((n) => n.projectKey === t.result.projectKey && n.path === Hl(e.path)) ?? !1);
	}
}
function eu(e) {
	let t;
	for (let n of e) {
		if (n.role === "user" || n.role === "permission" || O(n)) continue;
		let e = n.content.trim();
		e === "Command rejected." ? t = "rejected" : e === "Command done." && (t = "done");
	}
	return t;
}
var tu = (e) => e.phase === "starting" || e.phase === "waiting";
function nu(e) {
	let { gateway: t, slotPrefix: n } = e, r = e.now ?? (() => /* @__PURE__ */ new Date()), i = e.makeNonce ?? In, a = {
		phase: "idle",
		pending: []
	}, o = "", s = !1, c = 0, l = 0, u = !1, d = 0, f = /* @__PURE__ */ new Set(), p = /* @__PURE__ */ new Set(), m = (e) => {
		a = {
			...a,
			...e
		};
		for (let e of p) e();
	}, h = () => a.request ? Kl[a.request.kind] : "Run", g = () => r().getTime() - c >= zl, _ = (e, t) => {
		let n = a.appDir, i = a.request, d = a.slot;
		if (ic(e, n, i, o).foreign && (u = !0), u) return {
			phase: "failed",
			failure: "foreign",
			error: `${h()} not used: the session ${d} holds a permission request (pending or decided) for a command other than the pinned one. Reject it in the Crew chat if it is still open.`
		};
		let f = mc({
			rows: e,
			appDir: n,
			request: i,
			nonce: o,
			approvedHere: s,
			parse: Xl(i),
			assemble: Zl,
			matches: (e) => $l(i, e)
		});
		switch (f.status) {
			case "adopted": return {
				phase: "done",
				output: f.result,
				error: void 0
			};
			case "failed": return {
				phase: "failed",
				failure: "cli-failed",
				error: `${h()} failed: ${f.error}`
			};
			case "conflict": return {
				phase: "failed",
				failure: "conflict",
				error: `${h()}: conflicting results in the session; none was used.`
			};
			case "mismatch": return {
				phase: "failed",
				failure: "mismatch",
				error: `${h()}: the result names another action, project, path or page than the one requested; it was not used.`
			};
			case "foreign": return {
				phase: "failed",
				failure: "foreign",
				error: `${h()} not used.`
			};
		}
		if (t > 0) return c = r().getTime(), l = 0, null;
		let p = eu(e);
		return p === "rejected" ? {
			phase: "failed",
			failure: "rejected",
			error: `${h()} rejected.`
		} : p === "done" ? ++l >= 2 ? {
			phase: "failed",
			failure: f.status === "not-approved" ? "not-approved" : "no-result",
			error: f.status === "not-approved" ? `${h()}: the result in session ${d} was not approved from this page, so it was not used.` : `${h()}: session ${d} finished, but no result from the command was found in its history.`
		} : null : (l = 0, g() ? {
			phase: "failed",
			failure: "timeout",
			error: `${h()}: no result appeared in session ${d} within ${zl / 6e4} minutes.`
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
				failure: "unreadable",
				pending: [],
				error: `${h()}: could not read session ${n}: ${Ul(e)}`
			}) : m({ error: `Could not read the session: ${Ul(e)}` });
			return;
		}
		if (!i()) return;
		let c = a.appDir, l = a.request, u = ae(s, n).filter((e) => !f.has(Wl(e))).map((e) => ({
			key: Wl(e),
			approval: e,
			...tc(e.tool, e.input, c, l, o)
		})), p = ue(s), v = _(s, u.length);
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
					error: `Decision not sent: ${Ul(e)}`
				});
				return;
			}
			f.add(e), m({
				deciding: void 0,
				pending: a.pending.filter((t) => t.key !== e)
			}), a.phase === "waiting" && (n === "rejected" ? m({
				phase: "failed",
				failure: "rejected",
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
			if (!t || tu(a)) return;
			let h = i(), g = Fn.test(h) ? ql(e, p, h) : "", _ = ++d;
			if (o = h, s = !1, u = !1, l = 0, f.clear(), !g) m({
				phase: "failed",
				failure: "not-started",
				request: p,
				appDir: void 0,
				slot: void 0,
				pending: [],
				output: void 0,
				stats: void 0,
				error: `${Kl[p.kind]}: the Wall Doctor checkout or the project path is not usable (absolute path of letters, digits and . _ - / only).`
			});
			else {
				m({
					phase: "starting",
					failure: void 0,
					request: p,
					appDir: Hl(e),
					slot: void 0,
					pending: [],
					output: void 0,
					stats: void 0,
					error: void 0
				});
				try {
					await t.startSession(`${n}${r().getTime()}`, b, g, (e) => d !== _ || a.phase !== "starting" ? !1 : (c = r().getTime(), m({
						phase: "waiting",
						slot: e
					}), !0));
				} catch (e) {
					if (d !== _) return;
					let t = e instanceof D ? e.slot : void 0;
					if (t === void 0 || a.slot !== t || e instanceof D && e.status !== void 0) {
						m({
							phase: "failed",
							failure: "not-started",
							pending: [],
							error: `${Kl[p.kind]}: session not started: ${Ul(e)}`
						});
						return;
					}
					m({ error: `The prompt's receipt could not be read (${Ul(e)}); following the session.` });
				}
				await v();
			}
		},
		refresh: v,
		approve: (e) => y(e, "approved"),
		reject: (e) => y(e, "rejected")
	};
}
function ru(e) {
	return Mi(e) ? Ql(e) : void 0;
}
function iu(e) {
	let t = e.ledger ?? Ms(), n = e.rules ?? da(), r = e.experiments ?? oo(), i = e.probes ?? cs(), a = e.now ?? (() => /* @__PURE__ */ new Date()), o = /* @__PURE__ */ new Set(), s = 0, c = (e, o) => {
		let { entries: s, added: c } = Ds(b.ledger, e.entries);
		t.save(s);
		let l = e.missingParts === 0 && e.missingPages === 0, u = l ? [...e.rules] : b.rules, d = l ? [...e.experiments] : b.experiments, f = l ? [...e.probes] : b.probes;
		l && (n.save(u), r.save(d), i.save(f)), S({
			ledger: s,
			rules: u,
			experiments: d,
			probes: f,
			lastListing: {
				at: a().toISOString(),
				exists: e.exists,
				listed: e.entries.length,
				added: c,
				dropped: e.dropped,
				omitted: e.omitted,
				skipped: { ...e.skipped },
				parts: e.parts,
				missingParts: e.missingParts,
				pages: e.pages,
				missingPages: e.missingPages,
				changedPages: o.changedPages,
				...o.stopped === void 0 ? {} : { stopped: o.stopped }
			}
		});
	}, l = (e, a) => {
		if (e.kind === "list-checkins") return;
		if (e.kind === "watch") {
			S({
				watch: {
					loaded: !0,
					registry: e.result.registry
				},
				...a.kind === "watch-add" ? { registeredHere: [...b.registeredHere.filter((e) => e !== Hl(a.path)), Hl(a.path)] } : {}
			});
			return;
		}
		let o = e.result, c = Os(b.ledger, o.projectKey);
		t.save(c);
		let l = Os(b.rules, o.projectKey);
		n.save(l);
		let u = Os(b.experiments, o.projectKey);
		r.save(u);
		let d = Os(b.probes, o.projectKey);
		i.save(d);
		let f = b.watch, p = f.loaded && f.registry && o.removed.watchEntry ? {
			loaded: !0,
			registry: {
				...f.registry,
				projects: f.registry.projects.filter((e) => e.projectKey !== o.projectKey)
			}
		} : f;
		S({
			ledger: c,
			rules: l,
			experiments: u,
			probes: d,
			watch: p,
			registeredHere: b.registeredHere.filter((e) => e !== o.path),
			lastRemoval: {
				path: o.path,
				projectKey: o.projectKey,
				name: o.projectKey,
				watchError: o.watchError,
				checkins: o.removed.checkins,
				seq: ++s
			}
		});
	}, u = (t) => nu({
		gateway: e.gateway,
		slotPrefix: t,
		now: a,
		makeNonce: e.makeNonce,
		onOutput: l
	}), d = u(ps), f, p, m = /* @__PURE__ */ new Set([
		"rejected",
		"foreign",
		"cli-failed",
		"not-started"
	]), h = () => S({ listing: f ? {
		active: !0,
		page: f.page,
		...f.pages === void 0 ? {} : { pages: f.pages }
	} : {
		page: b.listing.page,
		active: !1,
		...b.listing.pages === void 0 ? {} : { pages: b.listing.pages }
	} }), g = (e, t, n) => {
		if (f = void 0, h(), n !== void 0) {
			S({ listing: {
				...b.listing,
				error: `${Kl["list-checkins"]}: the check ran, but its first page gave no usable result, so nothing was adopted (${n}).`
			} });
			return;
		}
		if (e.parts.length === 0) return;
		let r = Es(e.parts);
		r ? c(r, {
			changedPages: e.changedPages,
			stopped: t
		}) : S({ listing: {
			...b.listing,
			error: `${Kl["list-checkins"]}: the pages put together conflict; none was used.`
		} });
	}, _ = async () => {
		for (;;) {
			let e = f;
			if (!e) return;
			let t = d.getState();
			if (t.phase !== "done" && t.phase !== "failed" || t.request?.kind !== "list-checkins" || t.request.page !== e.page) return;
			let n, r;
			if (t.phase === "done" && t.output?.kind === "list-checkins") {
				let n = t.output.result;
				e.listing === void 0 && (e.listing = n.listing, e.pages = n.pages), n.listing === e.listing && n.pages === e.pages ? e.parts.push(...n.parts) : e.changedPages++;
			} else !t.failure || m.has(t.failure) ? n = t.error ?? "the run failed" : e.pages === void 0 && (r = t.error ?? "the run failed");
			let i = e.page + 1;
			if (n !== void 0 || e.pages === void 0 || i >= e.pages) {
				g(e, n !== void 0 && e.pages !== void 0 ? `stopped at page ${i} of ${e.pages}: ${n}` : void 0, r);
				return;
			}
			e.page = i, h(), await d.start(e.appDir, {
				kind: "list-checkins",
				page: i
			});
			let a = d.getState().request;
			if (a?.kind !== "list-checkins" || a.page !== i) {
				g(e, `stopped at page ${i + 1} of ${e.pages}: the page run did not start`);
				return;
			}
		}
	}, v = () => (p ??= _().finally(() => {
		p = void 0;
	}), p), y = {
		checkins: {
			getState: d.getState,
			subscribe: d.subscribe,
			async start(t) {
				!e.gateway || f || tu(d.getState()) || (f = {
					appDir: t,
					page: 0,
					parts: [],
					changedPages: 0
				}, h(), await d.start(t, {
					kind: "list-checkins",
					page: 0
				}), await v());
			},
			async refresh() {
				await d.refresh(), await v();
			},
			async approve(e) {
				await d.approve(e), await v();
			},
			async reject(e) {
				await d.reject(e), await v();
			}
		},
		watch: u(Ll),
		remove: u(Rl)
	}, b = {
		ledger: [],
		rules: [],
		experiments: [],
		probes: [],
		reattached: !1,
		watch: { loaded: !1 },
		registeredHere: [],
		dismissedOffers: [],
		listing: {
			active: !1,
			page: 0
		},
		checkins: y.checkins.getState(),
		watchRun: y.watch.getState(),
		removeRun: y.remove.getState()
	}, x = () => {
		for (let e of o) e();
	}, S = (e) => {
		b = {
			...b,
			...e
		}, x();
	};
	return y.checkins.subscribe(() => S({ checkins: y.checkins.getState() })), y.watch.subscribe(() => S({ watchRun: y.watch.getState() })), y.remove.subscribe(() => S({ removeRun: y.remove.getState() })), {
		getState: () => b,
		subscribe(e) {
			return o.add(e), () => o.delete(e);
		},
		reattach() {
			b.reattached || S({
				ledger: Ds(t.load(), b.ledger).entries,
				rules: b.lastListing ? b.rules : n.load(),
				experiments: b.lastListing ? b.experiments : r.load(),
				probes: b.lastListing ? b.probes : i.load(),
				reattached: !0
			});
		},
		checkForResults: (e) => y.checkins.start(e, {
			kind: "list-checkins",
			page: 0
		}),
		loadWatch: (e) => y.watch.start(e, { kind: "watch-list" }),
		setWatched: (e, t, n) => y.watch.start(e, {
			kind: "watch-set",
			projectKey: t,
			watched: n
		}),
		register: (e, t, n) => y.watch.start(e, {
			kind: "watch-add",
			path: t,
			diagnosedAt: n
		}),
		dismissOffer(e) {
			let t = Hl(e);
			b.dismissedOffers.includes(t) || S({ dismissedOffers: [...b.dismissedOffers, t] });
		},
		remove: (e, t) => y.remove.start(e, {
			kind: "remove-import",
			path: t
		}),
		async refresh() {
			await Promise.all([
				y.checkins.refresh(),
				y.watch.refresh(),
				y.remove.refresh()
			]);
		},
		runs: y
	};
}
function au(e, t) {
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
function ou(e) {
	if (!e) return null;
	let t = Hl(e.path), n = ru(t), r = e.diagnosis.generatedAt;
	return !n || !Zs({
		kind: "watch-add",
		path: t,
		diagnosedAt: r
	}, "0".repeat(32)) ? null : {
		path: t,
		projectKey: n,
		diagnosedAt: r
	};
}
function su(e, t) {
	let n = ou(t);
	return !n || !e.watch.loaded || e.dismissedOffers.includes(n.path) || e.registeredHere.includes(n.path) || au(e.watch, n.projectKey).kind !== "not-registered" ? null : n;
}
function cu(e, t) {
	let n = ou(t);
	if (!n || e.dismissedOffers.includes(n.path) || e.registeredHere.includes(n.path)) return null;
	if (!e.watch.loaded) return {
		kind: "load-watch",
		path: n.path,
		projectKey: n.projectKey,
		label: au(e.watch, n.projectKey).label
	};
	let r = su(e, t);
	return r ? {
		kind: "offer",
		offer: r
	} : null;
}
function lu(e, t, n) {
	return `Delete the imported project ${e}? On the Crew host this removes its clone at ${t}, its Bot check-in records in the check-in inbox and its Bot watch entry. On this dashboard it drops its recorded result${n > 0 ? ` and its ${n} Bot check-in entr${n === 1 ? "y" : "ies"}` : ""}. The original repository is not touched. This cannot be undone.`;
}
function uu(e, t, n) {
	let r = (t) => ru(t) === e.projectKey;
	return {
		...t && t.projects.some((e) => r(e.path)) ? { list: {
			...t,
			projects: t.projects.filter((e) => !r(e.path))
		} } : {},
		discardLive: n !== void 0 && r(n)
	};
}
function du(e, t) {
	let n = ru(t);
	return !n || e.phase === "idle" || !e.config || ru(e.config.target) !== n ? null : e.phase === "starting" ? "The Live session on this project is starting." : e.pending.length > 0 || e.deciding !== void 0 ? "The Live session on this project is waiting for an approval." : e.diagnosis ? !e.live && e.decisions.some((e) => e.kind === "apply" && e.decision === "approved") ? "An approved treatment on this project may still be running: wait for its result, or Discard the live result first." : null : "The Live session on this project is still diagnosing it: wait for its diagnosis, or Discard the live result first.";
}
function fu(e) {
	return e.watchError === null ? {
		tone: "green",
		text: `Deleted ${e.name}: the clone, its watch entry and ${e.checkins} check-in record(s) were removed.`
	} : {
		tone: "yellow",
		text: `Deleted ${e.name}: the directory was removed, but its watch entry could not be dropped (${e.watchError}). The Bot still sees an entry whose path no longer exists. Fix the registry, then retry the Delete (or run npm run watch -- remove ${e.projectKey} on the host).`
	};
}
// core/definitions.ts
var pu = {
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
}, mu = "自動テストが無い/回せないと、変更の安全性を担保できず再開後に壊れても気づけない。", hu = {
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
		name: "Agent files parse",
		summary: "Every discovered agent definition parses: JSON in .kiro/agents (any depth) and agents declared in a Crew app.json, and the YAML front matter of Markdown agents in .kiro/agents.",
		meaning: "エージェント定義がJSONとして壊れていると、そのエージェントは読み込まれず自動化が止まる。"
	},
	H2: {
		area: "harness",
		name: "Agents convert to Kiro CLI v3",
		summary: "Agent keys and values that the automatic Kiro CLI v3 conversion cannot carry over (JSON agents), and CLI 2.x fields in the front matter of Markdown agents, which the conversion does not touch.",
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
		summary: "The command of every MCP server in .kiro/settings and in the discovered agent definitions exists, so the tool can start.",
		meaning: "MCPサーバーのcommandが実在しないと、そのツールは起動せずエージェントが必要な能力を失う。",
		barrier: "An MCP server's relative command path does not exist in the repository. A person fixes or removes it."
	},
	H5: {
		area: "harness",
		name: "Deny rules defined",
		summary: "Agent definitions (JSON bodies and Markdown front matter) or settings define deny rules that forbid dangerous operations.",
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
		meaning: mu
	},
	T2: {
		area: "tests",
		name: "Test files behind the script",
		summary: "A test script exists but no test files were found (or, without package.json, whether test files exist).",
		meaning: mu,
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
}, gu = Object.keys(hu);
function _u(e) {
	return Object.hasOwn(hu, e) ? hu[e] : void 0;
}
var vu = {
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
}, yu = Object.keys(vu), bu = "t1, t2, ... number the treatment proposals for one target in plan order: missed-rename fixes first, then the tech.md rewrite. The same number can mean a different treatment on another target.", xu = "A treatment runs only after a person approves it, only on a copy of the target, and the copy's build and tests are run afterwards. The target itself is never modified.";
function Su(e) {
	return Object.hasOwn(vu, e) ? vu[e] : void 0;
}
// ui/src/glossary.ts
var Cu = /^([A-Z][0-9]+) /;
function wu(e) {
	let t = e.adoption, n = [
		...t.barriers.map((e) => e.id),
		...t.auxiliary.map((e) => e.id),
		...t.kiroFollow.map((e) => e.id),
		...t.construction.notes.flatMap((e) => Cu.exec(e)?.[1] ?? [])
	];
	return [...new Set(n)];
}
function Tu(e, t = []) {
	let n = /* @__PURE__ */ new Map(), r = (e, t) => {
		n.has(`${e}:${t}`) || n.set(`${e}:${t}`, {
			id: e,
			kind: t,
			def: Su(t)
		});
	};
	for (let t of e.treatment?.proposals ?? []) r(t.id, t.name);
	for (let e of t) r(e.id, e.kind);
	return [...n.values()];
}
function Eu(e) {
	let t = new Set(e.map((e) => e.kind));
	return yu.filter((e) => !t.has(e)).map((e) => ({
		kind: e,
		def: Su(e)
	}));
}
function Du(e) {
	let t = new Set(wu(e));
	return Object.keys(pu).map((e) => ({
		area: e,
		...pu[e],
		checks: gu.filter((t) => hu[t].area === e).map((e) => ({
			id: e,
			...hu[e],
			shown: t.has(e)
		}))
	}));
}
function Ou() {
	return gu.flatMap((e) => {
		let t = hu[e];
		return t.barrier ? [{
			id: e,
			name: t.name,
			barrier: t.barrier
		}] : [];
	});
}
function ku(e) {
	return _u(e)?.name;
}
function Au(e) {
	let t = _u(e);
	return t ? `${e}: ${t.name}. ${t.summary}` : void 0;
}
function ju(e, t) {
	let n = Su(t);
	return n ? `${e}: ${n.name}. ${n.summary}` : void 0;
}
// ui/src/theme.tsx
var Mu = "kiro-crew-aidlc-wall-doctor.theme.v1", Nu = "halloween";
function Pu(e) {
	if (typeof e != "string") return Nu;
	try {
		let t = JSON.parse(e);
		return t === "standard" || t === "halloween" ? t : Nu;
	} catch {
		return Nu;
	}
}
function Fu(e, t = Mu) {
	return {
		load() {
			try {
				return e ? Pu(e.getItem(t)) : Nu;
			} catch {
				return Nu;
			}
		},
		save(n) {
			try {
				e?.setItem(t, JSON.stringify(n));
			} catch {}
		}
	};
}
var Iu = {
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
}, Lu = {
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
}, z = Iu, B = Lu, V = ".wd-root[data-wd-theme=\"halloween\"]";
function Ru(e, t) {
	let n = parseInt(e.slice(1), 16);
	return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${t})`;
}
var zu = {
	chrome: .96,
	accentSubtle: .22,
	toggleBorder: .75,
	infoTint: .12
}, Bu = [
	["page", z.background],
	["card", z.surface],
	["raised surface", z.surfaceRaised]
], Vu = z.header.map((e, t) => [`header stop ${t + 1}`, e]), Hu = [
	z.surface,
	zu.chrome,
	z.background
];
[
	...[...Bu, ["mini verdict bar", Hu]].flatMap(([e, t]) => [
		["body text", z.text],
		["muted text", z.subText],
		["accent text (icons, paths)", z.pumpkinText]
	].map(([n, r]) => ({
		kind: "text",
		what: `${n} on ${e}`,
		fg: r,
		bg: t
	}))),
	(z.text, z.primary, zu.accentSubtle, z.surface),
	(z.onPrimary, z.primary),
	(z.onPrimary, z.primaryHover),
	...[
		"ok",
		"warn",
		"danger",
		"gray"
	].map((e) => ({
		kind: "text",
		what: `${e} chip text on ${e} chip background`,
		fg: B[e].text,
		bg: B[e].subtle
	})),
	...Bu.map(([e, t]) => ({
		kind: "text",
		what: `info chip text on info tint over ${e}`,
		fg: B.info.text,
		bg: [
			B.info.fill,
			zu.infoTint,
			t
		]
	})),
	...[
		"ok",
		"warn",
		"danger",
		"info",
		"gray"
	].flatMap((e) => Bu.map(([t, n]) => ({
		kind: "text",
		what: `${e} status text on ${t}`,
		fg: B[e].text,
		bg: n
	}))),
	...Vu.flatMap(([e, t]) => [{
		kind: "text",
		what: `header title on ${e}`,
		fg: z.text,
		bg: t
	}, {
		kind: "text",
		what: `header sub-text on ${e}`,
		fg: z.subText,
		bg: t
	}]),
	(z.onPumpkin, z.pumpkin),
	(z.subText, z.background),
	(z.pumpkin, z.background),
	...Vu.map(([e, t]) => ({
		kind: "indicator",
		what: `toggle track outline on ${e}`,
		fg: [
			z.pumpkin,
			zu.toggleBorder,
			z.background
		],
		bg: t
	})),
	...[...Bu, ...Vu].map(([e, t]) => ({
		kind: "indicator",
		what: `focus ring on ${e}`,
		fg: z.pumpkin,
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
		fg: B[e].fill,
		bg: z.surfaceRaised
	})),
	...[
		"ok",
		"warn",
		"danger",
		"info",
		"gray"
	].flatMap((e) => Bu.map(([t, n]) => ({
		kind: "indicator",
		what: `${e} chip / card outline on ${t}`,
		fg: B[e].border,
		bg: n
	}))),
	...[...Bu, ...Vu].map(([e, t]) => ({
		kind: "indicator",
		what: `form field outline on ${e}`,
		fg: z.fieldBorder,
		bg: t
	}))
];
var Uu = `
  --bg:${z.background};--bg-accent:${z.background};--bg-elevated:${z.surfaceRaised};--bg-hover:${z.surfaceRaised};
  --card:${z.surface};--card-fg:${z.text};--card-hl:rgba(243,236,250,.04);
  --panel:${z.background};--panel-strong:${z.surface};--chrome:${Ru(z.surface, zu.chrome)};
  --text:${z.text};--text-strong:${z.text};--muted:${z.subText};
  --border:${z.border};--border-strong:${z.borderStrong};--border-hover:${z.borderStrong};
  --accent:${z.primary};--accent-fg:${z.onPrimary};--accent-hover:${z.primaryHover};
  --accent-subtle:${Ru(z.primary, zu.accentSubtle)};--accent-glow:rgba(123,44,191,.4);
  --ring:${z.pumpkin};--wd-accent-text:${z.pumpkinText};--wd-field-border:${z.fieldBorder};
  --ok:${B.ok.fill};--ok-text:${B.ok.text};--ok-subtle:${B.ok.subtle};--wd-ok-border:${B.ok.border};
  --warn:${B.warn.fill};--warn-text:${B.warn.text};--warn-subtle:${B.warn.subtle};--wd-warn-border:${B.warn.border};
  --danger:${B.danger.fill};--danger-text:${B.danger.text};--danger-subtle:${B.danger.subtle};--wd-danger-border:${B.danger.border};
  --info:${B.info.fill};--info-text:${B.info.text};--info-subtle:${B.info.subtle};--wd-info-border:${B.info.border};
  --wd-gray-fg:${B.gray.text};--wd-gray-bg:${B.gray.subtle};--wd-gray-border:${B.gray.border};
  --shadow-sm:0 1px 2px rgba(0,0,0,.45);
  --shadow-md:0 6px 18px rgba(0,0,0,.5),0 0 0 1px rgba(123,44,191,.18);
  background-color:${z.background};color:${z.text};color-scheme:dark;scrollbar-color:${z.borderStrong} transparent;`, Wu = "M32 7 29.5 2 28.5 8C24 7 20 8 17 11 14 7 8 5 1 6c4 3 5 7 5 11 4-2 8-1 10 2 2-3 6-3 9 0 2-2 4-1 5 3l2 4 2-4c1-4 3-5 5-3 3-3 7-3 9 0 2-3 6-4 10-2 0-4 1-8 5-11-7-1-13 1-16 5-3-3-7-4-11.5-3l-1-6z", Gu = "M88 0-12 0M88 0-4.4 38.3M88 0 17.3 70.7M88 0 49.7 92.4M88 0 88 100M70 0Q72.8 3 71.4 6.9Q75.1 8.6 75.3 12.7Q79.4 12.9 81.1 16.6Q85 15.2 88 18M52 0Q57.6 6 54.7 13.8Q62.3 17.2 62.5 25.5Q70.8 25.7 74.2 33.3Q82 30.4 88 36M32 0Q40.8 9.4 36.3 21.4Q48 26.8 48.4 39.6Q61.2 40 66.6 51.7Q78.6 47.2 88 56M10 0Q22.2 13.1 15.9 29.8Q32.2 37.3 32.8 55.2Q50.7 55.8 58.2 72.1Q74.9 65.8 88 78", Ku = (e, t) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${t}">${e}</svg>`)}")`, qu = {
	minViewport: 1680,
	web: { size: 200 },
	bats: {
		right: 120,
		bottom: 150,
		width: 110
	}
}, Ju = Ku(`<path fill="none" stroke="${Ru(z.subText, .3)}" stroke-width="1" stroke-linecap="round" transform="matrix(1 0 0 -1 0 88)" d="${Gu}"/>`, "0 0 88 88"), Yu = Ku(`<path fill="${Ru(z.subText, .3)}" d="${Wu}"/><path fill="${Ru(z.subText, .26)}" transform="translate(70 30) scale(.55)" d="${Wu}"/><path fill="${Ru(z.subText, .22)}" transform="translate(76 2) scale(.4)" d="${Wu}"/>`, "0 0 106 46"), Xu = [
	[9.2, .34],
	[26.4, .24],
	[57, .4],
	[68.8, .22],
	[91.9, .3]
], Zu = Math.max(...Xu.map((e) => e[1])), Qu = .2, $u = "M0 0H20C15 0 13.5 3 13.5 8V30.5A4.6 4.6 0 1 1 6.5 30.5V8C6.5 3 5 0 0 0Z", ed = `${V} .wd-header{container:wd-header / inline-size;}`, td = `
${V} .wd-hw-title{padding-bottom:${Zu}em;}
${V} .wd-hw-name{position:relative;}
${V} .wd-hw-melt{display:inline-block;width:0;height:0;overflow:visible;vertical-align:baseline;}
${V} .wd-hw-drips{position:absolute;left:0;right:0;height:${Zu}em;pointer-events:none;}
${V} .wd-hw-drip{position:absolute;top:0;width:${Qu}em;margin-left:-${Qu / 2}em;}
${V} .wd-hw-drip>svg{display:block;width:100%;height:100%;}
${Xu.map(([e, t], n) => `${V} .wd-hw-drip:nth-child(${n + 1}){left:${e}%;height:${t}em;}`).join("\n")}
@container wd-header (max-width:559px){${V} .wd-hw-title{padding-bottom:0;}${V} .wd-hw-melt{display:none;}}`, nd = {
	wide: 900,
	strip: 272,
	narrowStrip: 48,
	narrowWeb: 44,
	web: {
		right: 0,
		top: 0,
		size: 132
	},
	moon: {
		right: 150,
		top: 12,
		size: 54,
		glow: 22
	},
	bats: [
		{
			right: 160,
			top: 36,
			width: 30
		},
		{
			right: 214,
			top: 12,
			width: 24
		},
		{
			right: 244,
			top: 40,
			width: 16
		},
		{
			right: 134,
			top: 6,
			width: 14
		},
		{
			right: 226,
			top: 46,
			width: 12
		}
	],
	lantern: {
		right: 204,
		bottom: 8,
		size: 42,
		glow: 12
	}
}, H = nd, rd = {
	minPadding: 14,
	web: 14
}, id = Ku(`<path fill="none" stroke="${Ru(z.subText, .55)}" stroke-width="4" stroke-linecap="round" d="${Gu}"/>`, "0 0 88 88"), ad = [
	`${V} .wd-hw-web{position:absolute;top:${H.web.top}px;right:${H.web.right}px;width:${H.web.size}px;height:${H.web.size}px;color:${Ru(z.subText, .62)};}`,
	`${V} .wd-hw-moon{position:absolute;top:${H.moon.top}px;right:${H.moon.right}px;width:${H.moon.size}px;height:${H.moon.size}px;border-radius:50%;
  background:radial-gradient(circle at 36% 34%,#FFF7E0 0%,${z.moon} 52%,#E2B85E 100%);
  box-shadow:0 0 10px 2px rgba(246,223,164,.5),0 0 18px 4px rgba(246,223,164,.18);}`,
	`${V} .wd-hw-bat{position:absolute;color:#07040F;filter:drop-shadow(0 0 1.5px rgba(246,223,164,.55));}`,
	...H.bats.map((e, t) => `${V} .wd-hw-bat-${t + 1}{top:${e.top}px;right:${e.right}px;width:${e.width}px;}`),
	`${V} .wd-hw-bat>svg{display:block;width:100%;height:auto;}`,
	`${V} .wd-hw-lantern{position:absolute;display:block;line-height:0;bottom:${H.lantern.bottom}px;right:${H.lantern.right}px;}`,
	`${V} .wd-hw-lantern>.wd-hw-pumpkin{display:block;width:${H.lantern.size}px;height:${H.lantern.size}px;color:${z.pumpkin};
  filter:drop-shadow(0 0 4px rgba(255,117,24,.85)) drop-shadow(0 0 ${H.lantern.glow}px rgba(255,117,24,.45));transform:none;}`,
	`@container (min-width:${H.wide}px){${V} .wd-header>:not(.wd-hw-decor){padding-right:${H.strip}px !important;}}`,
	`@container (max-width:${H.wide - 1}px){${V} .wd-header>:not(.wd-hw-decor){padding-right:${H.narrowStrip}px !important;}${V} .wd-hw-moon,${V} .wd-hw-bat,${V} .wd-hw-lantern{display:none;}${V} .wd-hw-web{width:${H.narrowWeb}px;height:${H.narrowWeb}px;}}`
].join("\n"), od = [
	`${V} .wd-card{position:relative;}`,
	`${V} .wd-card::before{content:"";position:absolute;top:0;right:0;width:${rd.web}px;height:${rd.web}px;pointer-events:none;
  border-top-right-radius:9px;background:${id} no-repeat;background-size:100% 100%;}`,
	`${V} .wd-card::after{content:"";position:absolute;top:0;left:${rd.minPadding}px;right:${rd.minPadding}px;height:2px;pointer-events:none;
  background:linear-gradient(90deg,rgba(255,117,24,0) 0%,rgba(255,117,24,.8) 30%,rgba(123,44,191,.8) 70%,rgba(123,44,191,0) 100%);}`
].join("\n"), sd = `
.wd-root .wd-theme{display:inline-flex;align-items:center;gap:8px;margin-left:auto;font-size:12.5px;color:var(--muted);}
.wd-root .wd-theme-seg{display:inline-flex;padding:2px;gap:2px;border:1px solid var(--border);border-radius:999px;background:var(--bg);}
.wd-root .wd-theme-seg>button{appearance:none;border:0;margin:0;background:transparent;color:var(--muted);font:inherit;
  font-size:12.5px;line-height:1.4;padding:3px 11px;border-radius:999px;cursor:pointer;}
.wd-root .wd-theme-seg>button:hover{color:var(--text);}
.wd-root .wd-theme-seg>button[aria-pressed="true"]{background:var(--bg-hover);color:var(--text-strong, var(--text));font-weight:650;cursor:default;}

${V}{${Uu}}
${V} .wd-verdict[data-tone="gray"]{--muted:var(--wd-gray-fg);}
@media (min-width:${qu.minViewport}px){${V}{background-image:${Ju},${Yu};background-repeat:no-repeat;
  background-position:right 0 bottom 0,right ${qu.bats.right}px bottom ${qu.bats.bottom}px;background-size:${qu.web.size}px ${qu.web.size}px,${qu.bats.width}px auto;}}

${V} .wd-header{position:relative;isolation:isolate;overflow:hidden;color:${z.text};margin-bottom:12px;
  background:
    radial-gradient(70% 160% at 100% 0%,rgba(123,44,191,.42) 0%,rgba(123,44,191,0) 62%),
    radial-gradient(45% 120% at 0% 0%,rgba(255,117,24,.10) 0%,rgba(255,117,24,0) 70%),
    linear-gradient(180deg,${z.header[0]} 0%,${z.header[1]} 62%,${z.header[2]} 100%);
  box-shadow:0 10px 24px -14px rgba(123,44,191,.85);}
${V} .wd-header::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;z-index:1;pointer-events:none;
  background:linear-gradient(90deg,rgba(255,117,24,0) 0%,${z.pumpkin} 18%,${z.primary} 70%,rgba(123,44,191,0) 100%);}
${V} .wd-header>:not(.wd-hw-decor){position:relative;z-index:1;background-color:transparent;}
${V} .wd-header .wd-theme{color:${z.subText};}
${V} .wd-header .wd-theme-seg{background:${z.background};border-color:${Ru(z.pumpkin, zu.toggleBorder)};}
${V} .wd-header .wd-theme-seg>button{color:${z.subText};}
${V} .wd-header .wd-theme-seg>button:hover{color:${z.text};}
${V} .wd-header .wd-theme-seg>button[aria-pressed="true"]{background:${z.pumpkin};color:${z.onPumpkin};font-weight:700;
  box-shadow:0 0 10px rgba(255,117,24,.55);}

${V} .wd-hw-title{display:inline-flex;align-items:center;gap:10px;
  font-family:Georgia,"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",serif;letter-spacing:.045em;}
${V} .wd-hw-pumpkin{display:inline-block;flex:none;width:32px;height:32px;color:${z.pumpkin};
  filter:drop-shadow(0 0 4px rgba(255,117,24,.85)) drop-shadow(0 0 12px rgba(255,117,24,.45));}
${V} .wd-hw-pumpkin>svg{display:block;width:100%;height:100%;}
${ed}
${td}

${V} .wd-hw-decor{position:absolute;inset:0;z-index:0;pointer-events:none;}
${ad}

${od}
`;
function cd({ theme: e, onChange: t }) {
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
function ld() {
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
function ud() {
	return /* @__PURE__ */ u("span", {
		className: "wd-hw-melt",
		"aria-hidden": "true",
		children: /* @__PURE__ */ u("span", {
			className: "wd-hw-drips",
			children: Xu.map((e, t) => /* @__PURE__ */ u("span", {
				className: "wd-hw-drip",
				children: /* @__PURE__ */ u("svg", {
					viewBox: "0 0 20 40",
					preserveAspectRatio: "none",
					focusable: "false",
					children: /* @__PURE__ */ u("path", {
						fill: "currentColor",
						d: $u
					})
				})
			}, t))
		})
	});
}
function dd({ children: e }) {
	return /* @__PURE__ */ d("span", {
		className: "wd-hw-title",
		children: [/* @__PURE__ */ u(ld, {}), /* @__PURE__ */ d("span", {
			className: "wd-hw-name",
			children: [e, /* @__PURE__ */ u(ud, {})]
		})]
	});
}
function fd({ n: e }) {
	return /* @__PURE__ */ u("span", {
		className: `wd-hw-bat wd-hw-bat-${e}`,
		children: /* @__PURE__ */ u("svg", {
			viewBox: "0 0 64 28",
			focusable: "false",
			children: /* @__PURE__ */ u("path", {
				fill: "currentColor",
				d: Wu
			})
		})
	});
}
function pd() {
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
						d: Gu
					})
				})
			}),
			/* @__PURE__ */ u("span", { className: "wd-hw-moon" }),
			nd.bats.map((e, t) => /* @__PURE__ */ u(fd, { n: t + 1 }, t)),
			/* @__PURE__ */ u("span", {
				className: "wd-hw-lantern",
				children: /* @__PURE__ */ u(ld, {})
			})
		]
	});
}
// ui/src/App.tsx
var md = "no material (excluded)", hd = "var(--card)", U = "var(--border)", gd = "var(--wd-field-border, var(--border))", W = "var(--text)", G = "var(--muted)", K = "var(--mono, ui-monospace, monospace)", _d = (e, t) => `color-mix(in srgb, var(${e}) ${t}%, transparent)`, vd = (e, t, n) => `var(${e}, ${_d(t, n)})`, q = {
	green: {
		fg: "var(--ok-text, var(--ok))",
		bg: "var(--ok-subtle)",
		border: vd("--wd-ok-border", "--ok", 45)
	},
	gray: {
		fg: "var(--wd-gray-fg, var(--muted))",
		bg: "var(--wd-gray-bg, var(--bg-hover))",
		border: "var(--wd-gray-border, var(--border-strong))"
	},
	red: {
		fg: "var(--danger-text, var(--danger))",
		bg: "var(--danger-subtle)",
		border: vd("--wd-danger-border", "--danger", 45)
	},
	yellow: {
		fg: "var(--warn-text, var(--warn))",
		bg: "var(--warn-subtle)",
		border: vd("--wd-warn-border", "--warn", 50)
	},
	slate: {
		fg: "var(--info-text, var(--info))",
		bg: _d("--info", 12),
		border: vd("--wd-info-border", "--info", 40)
	}
}, yd = {
	green: "text-ok-text",
	yellow: "text-warn-text",
	red: "text-danger-text",
	gray: "text-muted",
	slate: "text-info-text"
}, bd = {
	green: "var(--ok)",
	yellow: "var(--warn)",
	red: "var(--danger)",
	gray: "var(--wd-gray-fg, var(--muted))"
}, xd = `
.wd-root{color:${W};display:flex;flex-direction:column;flex:1 1 auto;min-height:0;height:100%;}
.wd-root .wd-header{display:flex;flex-direction:column;flex:none;}
.wd-root .wd-picker-row{padding:0 24px 12px;}
.wd-card{background:${hd};border:1px solid ${U};border-radius:10px;padding:18px;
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
function Sd({ trust: e }) {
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
function Cd({ d: e, big: t }) {
	let n = pt[e.adoption.verdictKey];
	return /* @__PURE__ */ u(J, {
		tone: n.tone,
		symbol: n.symbol,
		big: t,
		children: n.label
	});
}
function wd({ r: e }) {
	let t = vt[e];
	return /* @__PURE__ */ u(J, {
		tone: t.tone,
		title: t.meaning,
		children: t.label
	});
}
function Td() {
	return /* @__PURE__ */ u(J, {
		tone: "gray",
		symbol: "?",
		title: yt,
		children: "target-specific unconfirmed"
	});
}
function Ed() {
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
function Z({ children: e, style: t, testId: n }) {
	return /* @__PURE__ */ u("p", {
		"data-testid": n,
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
function Dd({ d: e }) {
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
var Od = {
	barrier: "M12 3l9 16H3L12 3zM12 10v4M12 17h.01",
	assets: "M4 4h16v16H4zM4 10h16M10 10v10",
	try: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3",
	result: "M5 12l5 5 9-10",
	ref: "M4 19V5M4 19h16M8 15v-4M12 15V8M16 15v-6",
	observe: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"
};
function kd({ n: e, icon: t, title: n, hint: r, children: i }) {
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
				children: [/* @__PURE__ */ u(Dd, { d: Od[t] }), /* @__PURE__ */ d("h2", {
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
function Ad({ value: e, label: t, tone: n }) {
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
function jd(e) {
	let [r, i] = n(!1);
	return t(() => {
		if (!e || typeof IntersectionObserver > "u") return;
		let t = new IntersectionObserver(([e]) => i(!e.isIntersecting), { threshold: 0 });
		return t.observe(e), () => t.disconnect();
	}, [e]), r;
}
function Md({ d: e, visible: t }) {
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
				/* @__PURE__ */ u(Cd, { d: e }),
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
function Nd({ d: e, onCards: t }) {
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
				}), n.provisional && /* @__PURE__ */ u(Ed, {})]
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
						colorClass: yd[r.tone],
						title: r.blurb
					}),
					/* @__PURE__ */ u(c, {
						label: "Barriers blocking adoption",
						value: n.counts.total,
						colorClass: n.counts.total > 0 ? yd.yellow : void 0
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
								title: Au(e.id),
								children: e.id
							}),
							/* @__PURE__ */ u(wd, { r: e.remediation }),
							/* @__PURE__ */ u("span", { children: e.title })
						] }, e.key) : /* @__PURE__ */ d("li", { children: [/* @__PURE__ */ u(Td, {}), /* @__PURE__ */ u("span", { children: e.title })] }, e.key))
					}),
					/* @__PURE__ */ u(Z, { children: r.blurb }),
					n.provisional && /* @__PURE__ */ u(Z, { children: "Provisional: static evaluation only. Nothing in the target was built, tested or run." }),
					/* @__PURE__ */ d(Z, {
						testId: "construction-note",
						children: [bt, " The static traces of build and test are under “Other observations” in section 5."]
					}),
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
							cn(e.measurement.targetCommit)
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
function Pd({ label: e, name: t, children: n }) {
	return /* @__PURE__ */ d("li", { children: [/* @__PURE__ */ u("span", { children: e }), /* @__PURE__ */ d("div", { children: [/* @__PURE__ */ u("strong", { children: t }), n] })] });
}
function Fd({ children: e }) {
	return /* @__PURE__ */ u("h3", {
		style: {
			fontSize: 15,
			margin: "18px 0 4px"
		},
		children: e
	});
}
function Id({ d: e, live: t }) {
	let n = Du(e), r = Tu(e, t), i = Eu(r);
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
				/* @__PURE__ */ u(Fd, { children: "Barrier labels" }),
				/* @__PURE__ */ u(Z, {
					style: { marginTop: 0 },
					children: "Only these checks can raise a barrier that blocks adoption."
				}),
				/* @__PURE__ */ u("ul", {
					className: "wd-gloss",
					"data-testid": "glossary-barriers",
					children: Ou().map((e) => /* @__PURE__ */ u(Pd, {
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
				/* @__PURE__ */ u(Fd, { children: "Check labels" }),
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
							children: e.checks.map((e) => /* @__PURE__ */ d(Pd, {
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
				/* @__PURE__ */ u(Fd, { children: "Treatment labels" }),
				/* @__PURE__ */ u(Z, {
					style: { marginTop: 0 },
					children: bu
				}),
				/* @__PURE__ */ d("ul", {
					className: "wd-gloss",
					"data-testid": "glossary-treatments",
					children: [r.map((e) => /* @__PURE__ */ u(Pd, {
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
					}, `${e.id}:${e.kind}`)), i.map((e) => /* @__PURE__ */ d(Pd, {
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
				/* @__PURE__ */ u(Z, { children: xu })
			]
		})
	});
}
function Ld({ items: e }) {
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
					children: Qt(e)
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
function Rd({ b: e, d: t }) {
	let n = Ot(e, t.findings);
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
					title: Au(e.id),
					children: e.id
				}),
				ku(e.id) && /* @__PURE__ */ u("span", {
					style: {
						fontSize: 12.5,
						fontWeight: 600
					},
					children: ku(e.id)
				}),
				/* @__PURE__ */ u(wd, { r: e.remediation }),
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
		/* @__PURE__ */ u(Ld, { items: n })
	] });
}
function zd({ d: e }) {
	let t = e.adoption, n = t.unconfirmed.filter((e) => e.scope === "target"), r = t.unconfirmed.filter((e) => e.scope === "tool");
	return /* @__PURE__ */ d(kd, {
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
			children: t.barriers.map((t) => /* @__PURE__ */ u(Rd, {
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
var Bd = {
	"as-is": "green",
	convert: "green",
	memory: "yellow",
	kb: "slate",
	manual: "yellow",
	discard: "red"
};
function Vd({ x: e }) {
	let t = e.confidence !== "confirmed";
	return /* @__PURE__ */ d("tr", { children: [
		/* @__PURE__ */ d("td", { children: [/* @__PURE__ */ u("code", {
			style: { fontFamily: K },
			children: e.path
		}), e.section && /* @__PURE__ */ u("div", {
			style: { color: G },
			children: e.section
		})] }),
		/* @__PURE__ */ d("td", { children: [e.kind, wt(e.kind, e.origin) && /* @__PURE__ */ u("div", {
			style: { color: G },
			children: wt(e.kind, e.origin)
		})] }),
		/* @__PURE__ */ u("td", {
			title: xt[e.receptacle],
			children: e.receptacle
		}),
		/* @__PURE__ */ u("td", {
			title: St[e.state],
			children: e.state
		}),
		/* @__PURE__ */ d("td", { children: [/* @__PURE__ */ u(J, {
			tone: Bd[e.displayClass] ?? "gray",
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
function Hd() {
	let e = (e, t) => /* @__PURE__ */ d(Z, { children: [
		/* @__PURE__ */ d("strong", {
			style: { color: W },
			children: [e, ":"]
		}),
		" ",
		Object.entries(t).map(([e, t], n) => /* @__PURE__ */ d("span", { children: [
			n > 0 && "; ",
			/* @__PURE__ */ u("code", {
				style: { fontFamily: K },
				children: e
			}),
			" ",
			t
		] }, e)),
		"."
	] });
	return /* @__PURE__ */ d("div", {
		"data-testid": "asset-terms",
		children: [
			e("Receptacle (where it lands in AI-DLC)", xt),
			e("State (how far it is from landing)", St),
			/* @__PURE__ */ u(Z, { children: "The class follows from the two. “target unconfirmed” after a class: this repository could not be read or interpreted for it. “tool unconfirmed”: Wall Doctor cannot confirm it for any repository yet." })
		]
	});
}
function Ud(e, t) {
	let n = e.find((e) => e.path === t.path && e.kind === t.kind);
	return n ? wt(n.kind, n.origin) : void 0;
}
function Wd({ d: e }) {
	let t = e.adoption, n = kt(t.inventory), r = t.inventory.filter((e) => !e.outOfScope);
	return /* @__PURE__ */ d(kd, {
		n: 2,
		icon: "assets",
		title: "What happens to its assets?",
		hint: "Where each existing asset lands in AI-DLC, and which ones lose their effect on adoption.",
		children: [
			/* @__PURE__ */ u("div", {
				className: "wd-grid",
				style: { gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))" },
				children: v.map((e) => /* @__PURE__ */ u(Y, { children: /* @__PURE__ */ u(Ad, {
					value: n[e],
					label: y[e],
					tone: n[e] > 0 ? Bd[e] : void 0
				}) }, e))
			}),
			Zt(t.inventory) > 0 && /* @__PURE__ */ d(Z, { children: [Zt(t.inventory), " assets out of scope (not classified)"] }),
			/* @__PURE__ */ d("details", {
				style: { marginTop: 14 },
				children: [
					/* @__PURE__ */ d("summary", { children: [
						"Per-asset landing: receptacle × state (",
						r.length,
						" assets)"
					] }),
					/* @__PURE__ */ u(Hd, {}),
					/* @__PURE__ */ u("div", {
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
							] }) }), /* @__PURE__ */ u("tbody", { children: r.map((e, t) => /* @__PURE__ */ u(Vd, { x: e }, `${e.path}#${e.section ?? ""}#${t}`)) })]
						})
					})
				]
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
					children: t.lost.map((e, n) => /* @__PURE__ */ d(Y, {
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
									Ud(t.inventory, e) && /* @__PURE__ */ u(J, {
										tone: "slate",
										children: Ud(t.inventory, e)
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
					}, `${e.path}#${e.section ?? ""}#${n}`))
				})
			})
		]
	});
}
function Gd() {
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
function Kd() {
	let i = Gd(), [o] = n(() => iu({
		gateway: i ? fe(i) : null,
		ledger: js(Q()),
		rules: ua(Q()),
		experiments: ao(Q()),
		probes: ss(Q())
	})), s = r(o.subscribe, o.getState, o.getState), c = e(() => {
		o.refresh();
	}, [o]);
	a("approval", c), a("slots", c);
	let l = s.listing.active || [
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
function qd(i) {
	let o = Gd(), [s] = n(() => ft(o ? fe(o) : null, void 0, rt(Q()))), c = r(s.subscribe, s.getState, s.getState), l = e(() => {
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
function Jd() {
	let i = Gd(), [o] = n(() => jl({
		gateway: i ? fe(i) : null,
		store: Cl(Q())
	})), s = r(o.subscribe, o.getState, o.getState), c = e(() => {
		o.refresh();
	}, [o]);
	t(() => {
		o.reattach(), o.refresh();
	}, [o]), a("approval", c), a("slots", c);
	let l = s.phase === "preparing" || s.phase === "task" || s.phase === "scoring" || s.phase === "abandoning";
	return t(() => {
		if (!l) return;
		let e = setInterval(c, 2e3);
		return () => clearInterval(e);
	}, [l, c]), {
		run: o,
		state: s
	};
}
var Yd = (e) => e.saved ? {
	runId: e.saved.runId,
	copyDir: e.saved.copyDir
} : null;
function Xd() {
	let i = Gd(), [o] = n(() => ii(i ? fe(i) : null, void 0, void 0, Gr(Q()))), [s] = n(() => gr(i ? fe(i) : null, void 0, void 0, or(Q()))), c = r(o.subscribe, o.getState, o.getState), l = r(s.subscribe, s.getState, s.getState), u = e(() => {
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
function Zd({ label: e, value: t, onChange: n, placeholder: r }) {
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
				border: `1px solid ${gd}`,
				background: "var(--bg)",
				color: W,
				fontFamily: K,
				fontSize: 12.5
			}
		})]
	});
}
var Qd = {
	"dry-run": "Dry run (read-only: diagnose and list proposals; nothing copied)",
	apply: "Apply treatments to the copy, then measure build and test",
	other: "Unexpected tool action"
};
function $d({ p: e, state: t, live: n }) {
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
				children: Qd[e.command.kind]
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
var ef = {
	display: "block",
	width: "100%",
	boxSizing: "border-box",
	marginTop: 4,
	padding: "6px 8px",
	borderRadius: 8,
	border: `1px solid ${gd}`,
	background: "var(--bg)",
	color: W,
	fontFamily: K,
	fontSize: 12.5
}, tf = [
	"imported",
	"watched",
	"recent"
];
function nf({ candidates: e, target: t, onPick: n }) {
	let r = Si(e, t);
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
			style: ef,
			children: [/* @__PURE__ */ u("option", {
				value: "",
				children: e.length === 0 ? "(no candidates yet: type a path above, or import a repository by URL below)" : r ? "Choose another patient…" : "Choose a patient… (or type any path above)"
			}), tf.map((t) => {
				let n = e.filter((e) => e.group === t);
				return n.length === 0 ? null : /* @__PURE__ */ u("optgroup", {
					label: bi[t],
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
function rf({ imp: e, appDir: t, bot: n }) {
	let r = e.pickerState, i = r.list, a = $n(i, ""), s = r.phase === "starting" || r.phase === "waiting" || r.deciding !== void 0;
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
				children: [/* @__PURE__ */ u(X, { children: "Imported projects: Bot watch and Delete" }), a.options.map((e) => /* @__PURE__ */ u(pf, {
					bp: n,
					appDir: t,
					name: e.name,
					path: e.path
				}, e.path))]
			}),
			n && /* @__PURE__ */ u(mf, {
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
			}),
			r.phase === "failed" && /* @__PURE__ */ d(Z, { children: [
				"To try again, click ",
				i ? "Reload" : "Load",
				" imported projects."
			] })
		]
	});
}
function af({ imp: e, appDir: t }) {
	let [r, i] = n(""), a = e.state, s = wr(r), c = a.phase === "starting" || a.phase === "waiting" || a.deciding !== void 0;
	return /* @__PURE__ */ d("div", {
		style: {
			padding: 10,
			borderRadius: 8,
			border: `1px dashed ${U}`
		},
		children: [
			/* @__PURE__ */ u(Zd, {
				label: "Or import a repository by URL (shallow clone into Wall Doctor's imports area; the clone is only read)",
				placeholder: "https://github.com/owner/repo",
				value: r,
				onChange: i
			}),
			r && !s.ok && /* @__PURE__ */ d($, {
				tone: "red",
				children: [
					"Cannot import this URL: ",
					s.error,
					"."
				]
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
					". It is now the patient repo above. Next: Start diagnostician session at the bottom of this panel."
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
			}),
			(a.phase === "failed" || a.phase === "ended") && !a.imported && !a.relayed && /* @__PURE__ */ u(Z, { children: "Nothing was imported. Check the URL and click Import from URL to try again; the import session in the Crew chat has the details." })
		]
	});
}
var of = "Enter the Wall Doctor checkout in the Live session first.", sf = (e) => e.phase === "starting" || e.phase === "waiting";
function cf({ run: e, s: t, title: n }) {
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
		}),
		t.phase === "failed" && /* @__PURE__ */ d(Z, { children: [
			"To try again, use the same button again. The ",
			n,
			" session in the Crew chat has the details."
		] })
	] });
}
function lf({ bp: e, connected: t }) {
	let n = e.state, r = Ii(n.ledger).length, i = n.lastListing, a = i ? i.dropped + i.skipped.invalid + i.skipped.symlink + i.skipped.oversized : 0;
	return /* @__PURE__ */ d("div", {
		"data-testid": "bot-results-bar",
		style: {
			marginBottom: 16,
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
					onClick: () => void e.bot.checkForResults(e.appDir),
					disabled: !t || !e.appDir || n.listing.active || sf(n.checkins),
					children: "Check for Bot results"
				}), /* @__PURE__ */ d("span", { children: [
					n.ledger.length === 0 ? "No Bot check-in results in this dashboard yet. The wall-doctor Bot writes one on its weekly read-only check-in of each project registered for Bot watch (import a project in the Live session, then register it); this button brings them in." : `${n.ledger.length} Bot check-in result(s) for ${r} project(s) in this dashboard's ledger.`,
					i ? ` Last check: ${i.exists ? `${i.listed} listed, ${i.added} new` : "no check-in inbox on the Crew host yet"}${a > 0 ? `, ${a} skipped as invalid` : ""}${i.omitted > 0 ? `, ${i.omitted} older not listed` : ""}${i.missingParts > 0 || i.missingPages > 0 ? `; incomplete: ${i.missingParts} of ${i.parts} listing line(s) could not be read from the session history${i.missingPages > 0 ? ` (${i.missingPages} of ${i.pages} page run(s) gave no readable line${i.changedPages > 0 ? `, ${i.changedPages} of them because the inbox changed during the check` : ""})` : ""}, so some records may be missing and the rules, experiment and probe task results were not refreshed` : ""}${i.stopped ? `; the check ${i.stopped}` : ""}.` : n.ledger.length > 0 ? " Shown from the ledger cache; no listing has run on this load." : "",
					t ? e.appDir ? "" : ` ${of}` : " Checking needs the Kiro Crew Gateway, which is not connected."
				] })]
			}),
			n.listing.error && /* @__PURE__ */ u($, {
				tone: "red",
				children: n.listing.error
			}),
			/* @__PURE__ */ u(cf, {
				run: e.bot.runs.checkins,
				s: n.checkins,
				title: `Bot check-in listing (read-only), page ${n.listing.page + 1}${n.listing.pages === void 0 ? "" : ` of ${n.listing.pages}`}`
			})
		]
	});
}
var uf = {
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
}, df = {
	none: {
		tone: "gray",
		symbol: "–"
	},
	current: {
		tone: "green",
		symbol: "✓"
	},
	overdue: {
		tone: "yellow",
		symbol: "!"
	}
};
function ff({ name: e, path: t, checkins: r, disabled: i, onConfirm: a }) {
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
				children: [lu(e, t, r), " Confirming starts the delete command, which still waits for your approval."]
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
function pf({ bp: e, appDir: t, name: r, path: i }) {
	let a = ru(i), s = au(e.state.watch, a), c = uf[s.kind], l = sf(e.state.watchRun), f = a ? e.state.ledger.filter((e) => e.projectKey === a).length : 0, p = du(e.live, i), [m] = n(() => /* @__PURE__ */ new Date()), h = a && s.kind === "watched" ? Ps(e.state.ledger, a, m) : void 0, g = h ? Rs(h) : void 0, _ = h ? df[h.state] : void 0;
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
				children: r
			}),
			/* @__PURE__ */ u(J, {
				tone: c.tone,
				symbol: c.symbol,
				title: s.label,
				children: c.label
			}),
			_ && g && /* @__PURE__ */ u(J, {
				tone: _.tone,
				symbol: _.symbol,
				title: g.detail,
				children: g.label
			}),
			s.kind === "not-loaded" ? /* @__PURE__ */ u(o, {
				onClick: () => void e.bot.loadWatch(t),
				disabled: !t || l,
				children: "Load watch state"
			}) : a && (s.kind === "watched" || s.kind === "opted-out") && /* @__PURE__ */ u(o, {
				onClick: () => void e.bot.setWatched(t, a, s.kind === "opted-out"),
				disabled: !t || l,
				children: s.kind === "watched" ? "Opt out of Bot watch" : "Opt in to Bot watch"
			}),
			/* @__PURE__ */ u(ff, {
				name: r,
				path: i,
				checkins: f,
				disabled: !t || p !== null || sf(e.state.removeRun),
				onConfirm: () => void e.bot.remove(t, i)
			}),
			/* @__PURE__ */ d("span", {
				style: {
					fontSize: 12.5,
					color: G,
					flexBasis: "100%"
				},
				children: [
					s.label,
					s.kind === "not-registered" ? " Registering is offered once a Live session diagnosis of it is adopted." : "",
					p ? ` Delete is held back: ${p}` : ""
				]
			}),
			g && /* @__PURE__ */ u("span", {
				"data-testid": "checkin-freshness",
				style: {
					fontSize: 12.5,
					color: G,
					flexBasis: "100%"
				},
				children: g.detail
			})
		]
	});
}
function mf({ bp: e, appDir: t }) {
	let n = e.state, r = n.lastRemoval, i = r ? fu(r) : void 0;
	return /* @__PURE__ */ d(l, { children: [
		n.watchRun.request?.kind !== "watch-add" && /* @__PURE__ */ u(cf, {
			run: e.bot.runs.watch,
			s: n.watchRun,
			title: "Bot watch"
		}),
		/* @__PURE__ */ u(cf, {
			run: e.bot.runs.remove,
			s: n.removeRun,
			title: "Delete"
		}),
		r && i && /* @__PURE__ */ d("div", {
			"data-testid": "removal-notice",
			children: [
				/* @__PURE__ */ u($, {
					tone: i.tone,
					children: i.text
				}),
				/* @__PURE__ */ d(Z, { children: [
					"On this dashboard, ",
					r.name,
					" is gone from the import list and the pulldown, together with any recorded result and Bot check-in entries it had."
				] }),
				r.watchError !== null && /* @__PURE__ */ u("div", {
					style: { marginTop: 8 },
					children: /* @__PURE__ */ u(o, {
						onClick: () => void e.bot.remove(t, r.path),
						disabled: !t || sf(n.removeRun),
						children: "Retry the delete (drops the watch entry)"
					})
				})
			]
		})
	] });
}
function hf({ bp: e, name: t, path: n }) {
	return /* @__PURE__ */ d(Y, {
		style: { marginBottom: 16 },
		children: [
			/* @__PURE__ */ u(X, { children: "Imported project: Bot watch and Delete" }),
			/* @__PURE__ */ u(pf, {
				bp: e,
				appDir: e.appDir,
				name: t,
				path: n
			}),
			!e.appDir && /* @__PURE__ */ u(Z, { children: of }),
			/* @__PURE__ */ u(mf, {
				bp: e,
				appDir: e.appDir
			})
		]
	});
}
function gf({ bp: e, recorded: t, loadWatchHere: n = !1 }) {
	let r = cu(e.state, t);
	if (!r || !t) return null;
	let i = e.state.watchRun;
	if (r.kind === "load-watch") {
		if (!n) return null;
		let a = uf["not-loaded"];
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
							disabled: !e.appDir || sf(i),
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
				!e.appDir && /* @__PURE__ */ u(Z, { children: of }),
				i.request?.kind === "watch-list" && /* @__PURE__ */ u(cf, {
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
						disabled: !e.appDir || sf(i),
						children: "Register for Bot watch"
					}), /* @__PURE__ */ u(o, {
						onClick: () => e.bot.dismissOffer(a.path),
						disabled: s && sf(i),
						children: "Not now"
					})]
				}),
				!e.appDir && /* @__PURE__ */ u(Z, { children: of }),
				s && /* @__PURE__ */ u(cf, {
					run: e.bot.runs.watch,
					s: i,
					title: "Bot watch registration"
				})
			]
		})
	});
}
function _f({ rows: e, probes: t, probeRun: n }) {
	let r = { margin: 0 };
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
						style: r,
						children: e.rule
					}),
					/* @__PURE__ */ u("p", {
						style: r,
						children: e.frozen
					}),
					/* @__PURE__ */ d("p", {
						style: r,
						children: [
							e.evidence,
							" ",
							e.baseline
						]
					}),
					e.superseded && /* @__PURE__ */ u("p", {
						style: r,
						"data-testid": "harness-observation-superseded",
						children: /* @__PURE__ */ u("strong", { children: e.superseded })
					}),
					e.ruleEdits && /* @__PURE__ */ u(Z, { children: e.ruleEdits }),
					/* @__PURE__ */ u("ol", {
						"data-testid": "harness-observation-segments",
						style: {
							margin: "4px 0",
							paddingLeft: 18
						},
						children: e.segments.map((e) => /* @__PURE__ */ d("li", {
							style: { margin: "2px 0 6px" },
							children: [
								/* @__PURE__ */ u("p", {
									style: r,
									children: e.head
								}),
								e.opened && /* @__PURE__ */ u("p", {
									style: r,
									children: e.opened
								}),
								e.merged.map((e) => /* @__PURE__ */ u("p", {
									style: r,
									children: e
								}, e)),
								/* @__PURE__ */ u("p", {
									style: r,
									children: e.post
								}),
								/* @__PURE__ */ u("p", {
									style: r,
									children: /* @__PURE__ */ u("strong", { children: e.verdict })
								}),
								/* @__PURE__ */ u(Z, { children: e.model })
							]
						}, e.key))
					}),
					e.modelChanges.length > 0 && /* @__PURE__ */ d("div", {
						"data-testid": "harness-observation-model-changes",
						children: [/* @__PURE__ */ u("p", {
							style: r,
							children: "Declared model changes:"
						}), /* @__PURE__ */ u("ul", {
							style: {
								margin: 0,
								paddingLeft: 18
							},
							children: e.modelChanges.map((e) => /* @__PURE__ */ u("li", { children: e }, e))
						})]
					}),
					/* @__PURE__ */ d("div", {
						"data-testid": "harness-observation-confounds",
						children: [
							/* @__PURE__ */ u("p", {
								style: r,
								children: e.confounds.length === 0 ? "Confound candidates: no harness event since the freeze." : "Confound candidates (harness events since the freeze; any of them may explain a change):"
							}),
							e.confounds.length > 0 && /* @__PURE__ */ u("ul", {
								style: {
									margin: 0,
									paddingLeft: 18
								},
								children: e.confounds.map((e, t) => /* @__PURE__ */ u("li", { children: e }, `${t}-${e}`))
							}),
							e.confoundsNote && /* @__PURE__ */ u(Z, { children: e.confoundsNote })
						]
					}),
					e.ignored && /* @__PURE__ */ u(Z, { children: e.ignored }),
					t[e.key] && /* @__PURE__ */ u(vf, {
						block: t[e.key],
						probeRun: n
					})
				]
			}, e.key)),
			n && Object.keys(t).length > 0 && /* @__PURE__ */ u(cf, {
				run: n.bot.bot.runs.watch,
				s: n.bot.state.watchRun,
				title: "Bot watch state (read-only)"
			}),
			/* @__PURE__ */ u(Z, { children: "Measured at each weekly Bot check-in against the baseline taken when the rule was frozen; a trend with evidence, not proof of cause. A harness change, or a model change the owner declared, starts a new segment; verdicts are per segment and never pooled. Counts come from a pattern count, which can miss cases." }),
			/* @__PURE__ */ d("details", {
				"data-testid": "harness-observation-terms",
				style: { marginTop: 6 },
				children: [/* @__PURE__ */ u("summary", { children: "How to read this block" }), /* @__PURE__ */ u("ul", {
					className: "wd-gloss",
					children: eo.map((e) => /* @__PURE__ */ d("li", { children: [/* @__PURE__ */ u("strong", { children: e.term }), /* @__PURE__ */ u("span", { children: e.meaning })] }, e.term))
				})]
			})
		]
	});
}
function vf({ block: e, probeRun: t }) {
	let n = { margin: 0 };
	return /* @__PURE__ */ d("div", {
		"data-testid": "harness-observation-probe-tasks",
		style: {
			margin: "6px 0 0",
			paddingLeft: 10,
			borderLeft: `2px dashed ${U}`
		},
		children: [
			/* @__PURE__ */ u("p", {
				style: n,
				children: /* @__PURE__ */ u("strong", { children: e.title })
			}),
			e.rows.map((e) => /* @__PURE__ */ d("div", {
				style: { margin: "2px 0 6px" },
				children: [
					/* @__PURE__ */ u("p", {
						style: n,
						children: e.head
					}),
					/* @__PURE__ */ u(Z, { children: e.reason }),
					e.notes.map((e) => /* @__PURE__ */ u("p", {
						style: n,
						children: e
					}, e)),
					e.none && /* @__PURE__ */ u("p", {
						style: n,
						children: e.none
					}),
					e.groups.map((e) => /* @__PURE__ */ u("div", {
						style: { margin: "2px 0 2px 12px" },
						children: e.lines.map((e) => /* @__PURE__ */ u("p", {
							style: n,
							children: e
						}, e))
					}, e.key)),
					e.disagreement && /* @__PURE__ */ u("p", {
						style: n,
						"data-testid": "probe-task-disagreement",
						children: /* @__PURE__ */ u("strong", { children: e.disagreement })
					}),
					e.ignored && /* @__PURE__ */ u(Z, { children: e.ignored }),
					t && /* @__PURE__ */ u(yf, {
						entry: e.entry,
						p: t
					})
				]
			}, e.key)),
			/* @__PURE__ */ u(Z, { children: e.closing })
		]
	});
}
function yf({ entry: e, p: t }) {
	let [r, i] = n(!1), [a, s] = n(() => mi(/* @__PURE__ */ new Date())), c = t.bot.state, l = c.watch, f = l.loaded ? l.registry?.projects.find((t) => t.projectKey === e.projectKey) ?? null : null, p = c.experiments.find((t) => t.projectKey === e.projectKey && t.experimentId === e.experimentId), m = di(t.area, t.bot.appDir), h = f ? gi(f.path, m, a) : {
		ok: !1,
		reason: ""
	}, g = El(e, {
		connected: t.connected,
		appDir: t.bot.appDir,
		registry: l.loaded ? {
			loaded: !0,
			entry: f ? {
				source: f.source,
				path: f.path
			} : null
		} : { loaded: !1 },
		superseded: p?.superseded != null,
		copy: h.ok ? {
			ok: !0,
			path: h.path
		} : {
			ok: !1,
			reason: h.reason
		},
		saved: t.state.saved
	}), _ = sf(c.watchRun);
	return g.ok ? r ? /* @__PURE__ */ u(Y, {
		style: {
			padding: 14,
			marginTop: 6
		},
		children: /* @__PURE__ */ d("div", {
			role: "group",
			"aria-label": `Confirm probe task run of ${e.probeId}`,
			children: [
				Dl(e, g.target, g.copyDir).map((e) => /* @__PURE__ */ u("p", {
					style: {
						margin: "0 0 6px",
						fontSize: 13,
						lineHeight: 1.5
					},
					children: e
				}, e)),
				/* @__PURE__ */ d("div", {
					style: {
						display: "flex",
						gap: 8,
						marginTop: 8,
						flexWrap: "wrap"
					},
					children: [/* @__PURE__ */ u(o, {
						onClick: () => {
							i(!1), t.run.start({
								appDir: t.bot.appDir,
								target: g.target,
								copyDir: g.copyDir,
								entry: e
							});
						},
						disabled: t.state.busy,
						children: "Start: prepare the copy"
					}), /* @__PURE__ */ u(o, {
						onClick: () => i(!1),
						children: "Cancel"
					})]
				}),
				/* @__PURE__ */ u(Z, { children: "Start begins step 1 of 3: the prepare command, which still waits for your approval in the run panel at the top of the page." })
			]
		})
	}) : /* @__PURE__ */ d("div", {
		"data-testid": "probe-task-run-offer",
		style: { marginTop: 4 },
		children: [
			/* @__PURE__ */ u(o, {
				onClick: () => {
					s(mi(/* @__PURE__ */ new Date())), i(!0);
				},
				children: "Run probe task…"
			}),
			" ",
			/* @__PURE__ */ u(Z, {
				style: {
					display: "inline",
					margin: 0
				},
				children: "Runs this probe task from the panel in a scratch copy; you confirm first."
			})
		]
	}) : /* @__PURE__ */ d("div", {
		"data-testid": "probe-task-run-offer",
		style: {
			display: "flex",
			gap: 8,
			alignItems: "center",
			flexWrap: "wrap",
			marginTop: 4
		},
		children: [/* @__PURE__ */ d(Z, {
			style: { margin: 0 },
			children: ["Run probe task: ", g.reason]
		}), g.fix === "load-watch" && /* @__PURE__ */ u(o, {
			onClick: () => void t.bot.bot.loadWatch(t.bot.appDir),
			disabled: !t.connected || !t.bot.appDir || _,
			children: "Load watch state"
		})]
	});
}
function bf({ p: e }) {
	let t = e.state, n = e.bot.state.probes, r = new Set(n.flatMap((e) => e.groups.flatMap((e) => e.runs.map((e) => e.runId)))), i = t.saved ? n.find((e) => e.projectKey === t.saved.projectKey && e.experimentId === t.saved.experimentId && e.probeId === t.saved.probeId) : void 0, a = Il(t, {
		now: /* @__PURE__ */ new Date(),
		listedRunIds: r,
		foundPending: i?.pending ?? null
	});
	if (!a) return null;
	let s = (t) => {
		t.id === "start-task" ? e.run.startTask() : t.id === "continue" ? e.run.continueTask() : t.id === "score" ? e.run.score() : t.id === "abandon" ? e.run.abandon() : t.id === "abandon-found" && i?.pending ? e.run.abandon({ runId: i.pending.runId }) : t.id === "close" && e.run.close();
	};
	return /* @__PURE__ */ u(Y, {
		style: { marginBottom: 16 },
		children: /* @__PURE__ */ d("div", {
			"data-testid": "probe-run-panel",
			children: [
				/* @__PURE__ */ d("div", {
					style: {
						display: "flex",
						gap: 8,
						alignItems: "center",
						flexWrap: "wrap"
					},
					children: [/* @__PURE__ */ u(J, {
						tone: a.pill.tone,
						children: a.pill.label
					}), /* @__PURE__ */ u(X, { children: a.title })]
				}),
				/* @__PURE__ */ u("p", {
					style: {
						margin: "6px 0",
						fontSize: 13,
						fontWeight: 600
					},
					children: a.step
				}),
				a.lines.map((e) => /* @__PURE__ */ u("p", {
					style: {
						margin: "0 0 4px",
						fontSize: 13,
						lineHeight: 1.5
					},
					children: e
				}, e)),
				a.waiting && /* @__PURE__ */ u(Z, { children: a.waiting }),
				t.cards.map((n) => /* @__PURE__ */ d(Y, {
					style: {
						padding: 14,
						marginTop: 10,
						borderColor: q.yellow.border
					},
					children: [
						/* @__PURE__ */ d(J, {
							tone: "yellow",
							children: [ol(a.cardsLabel, n.kind).label, ": waiting for approval"]
						}),
						n.path ? /* @__PURE__ */ d(l, { children: [/* @__PURE__ */ d("p", {
							style: {
								margin: "8px 0 0",
								fontSize: 13
							},
							children: [
								ol(a.cardsLabel, n.kind).pathLead,
								" ",
								/* @__PURE__ */ u("code", {
									style: {
										fontFamily: K,
										fontSize: 12,
										wordBreak: "break-all"
									},
									children: n.path
								})
							]
						}), n.kind === "edit" && /* @__PURE__ */ u("pre", {
							style: {
								marginTop: 8,
								marginBottom: 0,
								maxHeight: 240,
								overflow: "auto",
								fontFamily: K,
								fontSize: 12,
								whiteSpace: "pre-wrap",
								wordBreak: "break-all"
							},
							children: n.change || "(no change text shown)"
						})] }) : /* @__PURE__ */ u("code", {
							style: {
								display: "block",
								marginTop: 8,
								fontFamily: K,
								fontSize: 12,
								wordBreak: "break-all"
							},
							children: n.approval.input || n.approval.title || "(no input shown)"
						}),
						n.approval.decidable ? !n.approvable && /* @__PURE__ */ d($, {
							tone: "red",
							children: [
								"Approve is not offered here: ",
								n.reason,
								".",
								n.outside ? " Rejecting it is counted as a write outside the copy (recorded, not scored)." : ""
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
								onClick: () => void e.run.approve(n.key),
								disabled: t.deciding !== void 0 || !n.approvable || !n.approval.decidable,
								children: "Approve"
							}), /* @__PURE__ */ u(o, {
								onClick: () => void e.run.reject(n.key),
								disabled: t.deciding !== void 0 || !n.approval.decidable,
								children: "Reject"
							})]
						})
					]
				}, n.key)),
				a.error && /* @__PURE__ */ u($, {
					tone: "red",
					children: a.error
				}),
				a.actions.length > 0 && /* @__PURE__ */ u("div", {
					style: {
						display: "grid",
						gap: 6,
						marginTop: 10
					},
					children: a.actions.map((e) => /* @__PURE__ */ d("div", {
						style: {
							display: "flex",
							gap: 8,
							alignItems: "center",
							flexWrap: "wrap"
						},
						children: [/* @__PURE__ */ u(o, {
							onClick: () => s(e),
							disabled: e.disabled !== void 0,
							children: e.primary ? /* @__PURE__ */ u("strong", { children: e.label }) : e.label
						}), /* @__PURE__ */ d("span", {
							style: {
								fontSize: 12.5,
								color: G
							},
							children: [e.disabled ? `${e.disabled} ` : "", e.hint]
						})]
					}, e.id))
				}),
				t.saved && Object.values(t.saved.slots).length > 0 && /* @__PURE__ */ d(Z, {
					style: {
						fontFamily: K,
						fontSize: 12
					},
					children: [
						"Sessions: ",
						Object.values(t.saved.slots).join(", "),
						t.stats ? ` · last read: ${t.stats.rows} rows, ${t.stats.permissionRows} approval rows (${t.stats.pendingRows} open)` : ""
					]
				})
			]
		})
	});
}
function xf({ history: e, rules: t, live: n, probes: r, probeRun: i, currentId: a, onSelect: s }) {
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
				children: Ri(t)
			}),
			n ? /* @__PURE__ */ u(_f, {
				rows: n,
				probes: r,
				probeRun: i
			}) : /* @__PURE__ */ u(Z, {
				testId: "harness-observation-none",
				style: { margin: "0 0 8px" },
				children: to
			}),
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
					return /* @__PURE__ */ u("li", { children: e.id === a ? /* @__PURE__ */ d("strong", { children: [n, " (shown)"] }) : /* @__PURE__ */ u(o, {
						onClick: () => s(e.id),
						children: n
					}) }, e.id);
				})
			}),
			/* @__PURE__ */ u(Z, { children: "Recorded by the Bot's weekly check-in, newest first. Each opens read-only. A Live session diagnosis of the same project is a separate entry, under Imported projects in the pulldown." })
		]
	});
}
function Sf({ e }) {
	return /* @__PURE__ */ d("span", {
		"data-testid": "checkin-chip",
		title: "A record the wall-doctor Bot wrote on its weekly read-only check-in. This page read it from the check-in inbox; it is not a session you started.",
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
function Cf() {
	let e = Gd(), [r] = n(() => e ? (t) => e.get(t) : null), [i, a] = n({ status: "checking" });
	return t(() => {
		let e = !0;
		return ki(r).then((t) => {
			e && a(t);
		}), () => {
			e = !1;
		};
	}, [r]), i;
}
function wf({ label: e, path: t, children: n }) {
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
var Tf = "Wall Doctor checkout on the Crew host";
function Ef({ value: e, detection: t, onChange: n }) {
	let r = /* @__PURE__ */ u(Zd, {
		label: Tf,
		placeholder: "/path/to/kiro-crew-aidlc-wall-doctor",
		value: e,
		onChange: n
	});
	return t.status === "found" && e.trim() === t.path ? /* @__PURE__ */ d(wf, {
		label: Tf,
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
var Df = "Copy directory (empty or new; treatments run only here)";
function Of({ bound: e, override: t, view: n, onChange: r }) {
	return e ? /* @__PURE__ */ u(wf, {
		label: Df,
		path: e,
		children: /* @__PURE__ */ u(Z, {
			style: { marginTop: 4 },
			children: "This session's copy directory."
		})
	}) : t || !n.ok ? /* @__PURE__ */ d("div", { children: [/* @__PURE__ */ u(Zd, {
		label: Df,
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
	})] }) : /* @__PURE__ */ u(wf, {
		label: Df,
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
						pi
					]
				}),
				" ",
				"(home directory from ",
				fi[n.home.source],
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
function kf({ state: e, live: r, imp: i, bot: a }) {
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
	let [m, h] = n(() => mi(/* @__PURE__ */ new Date())), [g, _] = n(e.phase);
	e.phase !== g && (_(e.phase), e.phase === "idle" && h(mi(/* @__PURE__ */ new Date())));
	let v = Cf(), [y, b] = n(v);
	v !== y && (b(v), v.status === "found" && !c.appDir.trim() && l((e) => ({
		...e,
		appDir: v.path
	})));
	let [x] = n(() => Ei(Q())), [S, C] = n(() => x.load()), w = i?.live, T = i?.picker;
	t(() => {
		if (!w) return;
		let e = w.getState().imported?.path;
		return w.subscribe(() => {
			let t = w.getState(), n = t.imported?.path;
			n && n !== e && (e = n, l((e) => ({
				...e,
				target: n
			})), t.list ? T?.adopt(t.list) : t.appDir && T?.start(t.appDir));
		});
	}, [w, T]);
	let ee = di(i?.pickerState.list?.area ?? i?.state.imported?.area, c.appDir), te = gi(c.target, ee, m), ne = e.phase === "idle" ? void 0 : e.config, E = ne ?? {
		appDir: c.appDir.trim(),
		target: c.target.trim(),
		copyDir: _i(c.copyDir, te)
	}, re = xi({
		imported: i ? $n(i.pickerState.list, "").options : [],
		appDir: c.appDir,
		recent: S
	}), ie = be(E), ae = E.appDir && E.target && E.copyDir, oe = Xe[en(e).status];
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
						tone: oe.tone,
						children: oe.label
					}),
					/* @__PURE__ */ u(X, { children: "Live treatment (Kiro Crew)" })
				]
			}),
			/* @__PURE__ */ d(Z, { children: [
				"Starts a session run by the ",
				en(e).operator,
				". It diagnoses the patient read-only, prints the adoption diagnosis, and proposes treatments. Every command it wants to run waits here for your decision. Approved treatments run only in the copy directory. The Gateway approval mode must be interactive; this page does not change it."
			] }),
			/* @__PURE__ */ d("div", {
				style: {
					display: "grid",
					gap: 10,
					marginTop: 12
				},
				children: [
					/* @__PURE__ */ u(Ef, {
						value: c.appDir,
						detection: v,
						onChange: (e) => l((t) => ({
							...t,
							appDir: e
						}))
					}),
					/* @__PURE__ */ u(Zd, {
						label: "Patient repo (read-only, never modified)",
						placeholder: "/path/to/dead-memo-cli",
						value: c.target,
						onChange: (e) => l({
							...c,
							target: e
						})
					}),
					/* @__PURE__ */ u(nf, {
						candidates: re,
						target: c.target,
						onPick: (e) => l((t) => ({
							...t,
							target: e
						}))
					}),
					i && /* @__PURE__ */ u(rf, {
						imp: i,
						appDir: c.appDir,
						bot: a
					}),
					i && /* @__PURE__ */ u(af, {
						imp: i,
						appDir: c.appDir
					}),
					/* @__PURE__ */ u(Of, {
						bound: ne?.copyDir,
						override: c.copyDir,
						view: te,
						onChange: (e) => l((t) => ({
							...t,
							copyDir: e
						}))
					})
				]
			}),
			ae && ie.length > 0 && /* @__PURE__ */ u($, {
				tone: "red",
				children: ie.join(". ")
			}),
			/* @__PURE__ */ d("div", {
				style: { marginTop: 12 },
				children: [
					/* @__PURE__ */ u(o, {
						onClick: () => {
							C(x.add(E.target)), r.start(E);
						},
						disabled: !ae || ie.length > 0 || e.phase !== "idle",
						children: e.phase === "starting" ? "Starting…" : "Start diagnostician session"
					}),
					e.phase === "active" && /* @__PURE__ */ u(Z, {
						style: {
							display: "inline",
							marginLeft: 10
						},
						children: "One session per live entry: Discard it to start another."
					}),
					e.phase === "idle" && !ae && /* @__PURE__ */ d(Z, {
						testId: "start-missing",
						children: [
							"To start, fill in",
							" ",
							[
								!E.appDir && "the Wall Doctor checkout",
								!E.target && "the patient repo (type a path, choose a patient, or import a repository by URL)",
								E.target && !E.copyDir && "the copy directory"
							].filter(Boolean).join(" and "),
							"."
						]
					})
				]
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
					children: Et(e)
				}) : e.pending.map((t) => /* @__PURE__ */ u($d, {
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
function Af({ d: e, reason: t }) {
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
			/* @__PURE__ */ u(Z, { children: Dt }),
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
function jf({ lt: e }) {
	let t = e.state;
	return t.connection === "checking" ? /* @__PURE__ */ u(Z, {
		style: { marginTop: 14 },
		children: "Checking the Gateway…"
	}) : t.connection === "unavailable" ? /* @__PURE__ */ d(Y, {
		style: {
			marginTop: 14,
			borderStyle: "dashed"
		},
		children: [
			/* @__PURE__ */ u(J, {
				tone: "gray",
				children: "Gateway not connected"
			}),
			/* @__PURE__ */ d(Z, { children: ["A live session needs the Kiro Crew Gateway. Nothing is sent and nothing runs.", t.connectionError ? ` Reason: ${t.connectionError}` : ""] }),
			/* @__PURE__ */ u(Z, { children: Dt })
		]
	}) : /* @__PURE__ */ u(kf, {
		state: t,
		live: e.live,
		imp: e.imp,
		bot: e.bot
	});
}
function Mf({ d: e, lt: t }) {
	let n = e.treatment;
	return /* @__PURE__ */ d(kd, {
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
							title: ju(e.id, e.name),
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
			n && t?.state.connection === "unavailable" && /* @__PURE__ */ u(Af, {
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
function Nf() {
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
			children: [/* @__PURE__ */ u(Sd, { trust: e }), /* @__PURE__ */ u("span", {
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
			children: [/* @__PURE__ */ u(Pf, {}), /* @__PURE__ */ u("span", {
				style: { color: G },
				children: zt.meaning
			})]
		})]
	});
}
function Pf() {
	return /* @__PURE__ */ u("span", {
		"data-source": "reference",
		title: zt.meaning,
		style: {
			fontSize: 12,
			fontWeight: 600,
			color: G
		},
		children: zt.label
	});
}
function Ff({ source: e }) {
	return e === "reference" ? /* @__PURE__ */ u(Pf, {}) : /* @__PURE__ */ u(Sd, { trust: e });
}
function If({ row: e }) {
	if (!e.direction) return /* @__PURE__ */ u("span", {
		style: { color: G },
		children: e.delta
	});
	let t = q[Ft[e.direction]];
	return /* @__PURE__ */ d("span", {
		"data-direction": e.direction,
		style: { color: t.fg },
		children: [
			/* @__PURE__ */ d("span", {
				"aria-hidden": "true",
				children: [Lt[e.direction], " "]
			}),
			e.delta && /* @__PURE__ */ d("span", {
				className: "wd-num",
				children: [e.delta, " "]
			}),
			It[e.direction]
		]
	});
}
function Lf({ row: e, reasons: t }) {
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
function Rf({ rows: e }) {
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
			] }) }), /* @__PURE__ */ u("tbody", { children: Bt.flatMap((t) => {
				let n = e.filter((e) => e.group === t);
				return n.length === 0 ? [] : [/* @__PURE__ */ u("tr", {
					className: "wd-group",
					children: /* @__PURE__ */ u("td", {
						colSpan: 6,
						children: Vt[t]
					})
				}, `g-${t}`), ...n.flatMap((e) => [/* @__PURE__ */ d("tr", {
					"data-source": e.source,
					children: [
						/* @__PURE__ */ u("th", {
							scope: "row",
							children: e.metric
						}),
						/* @__PURE__ */ u("td", { children: /* @__PURE__ */ u(Ff, { source: e.source }) }),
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
							children: /* @__PURE__ */ u(If, { row: e })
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
						children: /* @__PURE__ */ u(Lf, {
							row: e,
							reasons: e.reasons
						})
					})
				}, `${e.key}-reasons`)] : []])];
			}) })]
		})
	});
}
function zf({ r: e }) {
	let t = e.result;
	return /* @__PURE__ */ d(Y, {
		style: {
			marginBottom: 14,
			borderColor: q.green.border
		},
		children: [
			/* @__PURE__ */ d("div", {
				style: {
					display: "flex",
					gap: 10,
					alignItems: "center",
					flexWrap: "wrap"
				},
				children: [/* @__PURE__ */ u(Sd, { trust: "live" }), /* @__PURE__ */ u(J, {
					tone: t.revivalVerified ? "green" : "red",
					symbol: t.revivalVerified ? "✓" : "✕",
					children: t.revivalVerified ? "Build + test pass in the treated copy" : "Not verified: build or test did not exit 0"
				})]
			}),
			/* @__PURE__ */ d(Z, { children: [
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
			] }),
			/* @__PURE__ */ d(Z, {
				testId: "live-result-exits",
				children: [
					"Exit codes, pristine copy → treated copy (0 is success): build",
					" ",
					t.before.build,
					" → ",
					t.after.build,
					", test ",
					t.before.test,
					" →",
					" ",
					t.after.test,
					".",
					t.notApplied.length > 0 ? ` Not applied: ${t.notApplied.join(", ")}.` : ""
				]
			}),
			!t.revivalVerified && /* @__PURE__ */ u(Z, { children: "Nothing was claimed as revived. The treated copy stays in that directory for inspection, and the session transcript in the Crew chat holds the command's full output." })
		]
	});
}
function Bf({ r: e }) {
	let t = e.result;
	return /* @__PURE__ */ d(Y, {
		style: {
			marginBottom: 14,
			borderStyle: "dashed",
			background: "transparent",
			boxShadow: "none"
		},
		children: [/* @__PURE__ */ u(Sd, { trust: "relayed" }), /* @__PURE__ */ d(Z, { children: [
			"The agent's reply contains a result line for the run you approved (",
			t.applied.join(", ") || "no treatments applied",
			"), but the command's own output was not found in the session history. Its values are not shown here because nothing measured them. Check the session transcript."
		] })]
	});
}
function Vf({ d: e, live: t, relayed: n }) {
	let r = e.treatment, i = r?.after, a = Ut(e, t, n);
	return /* @__PURE__ */ d(kd, {
		n: 4,
		icon: "result",
		title: "Did it work?",
		hint: "Before | After | Δ for each value, with its source. ▲ improved, ▼ worse, ◆ changed with no clear direction, = unchanged.",
		children: [
			/* @__PURE__ */ u(Nf, {}),
			t && /* @__PURE__ */ u(zf, { r: t }),
			!t && n && /* @__PURE__ */ u(Bf, { r: n }),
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
							/* @__PURE__ */ u(Sd, { trust: "recorded" }),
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
			a.length > 0 && /* @__PURE__ */ u(Rf, { rows: a }),
			r && i && /* @__PURE__ */ u(Z, { children: "Inside the treatment record, the build and test exit codes and, when shown, the adoption verdict and barrier counts are pairs from the same run (pristine copy → treated copy). The adoption verdict comes from the same evaluation as npm run evaluate, re-run on each copy; it is shown even when it did not change, with the reasons the evaluation gives. Barrier counts come from re-running the static diagnosis on the treated copy: they are provisional, and AI-DLC itself was not run. A kind is listed when it is non-zero on either side, and a lower count is better. A barrier that needs a human decision (such as C3) can also drop, because the tech.md rewrite removed the lines it pointed at. That is a static result, not a decision someone made: the treatment report lists the superseded and deleted lines to review. The legacy rows compare the current untreated diagnosis with the recorded outcome. Axes not listed were not re-measured. Exit codes: 0 is success, so a lower code is better." })
		]
	});
}
function Hf({ axis: e, score: t }) {
	let n = Xt(t), r = h[e];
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
				"aria-label": Yt(r, t),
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
					background: bd[n === "green" || n === "yellow" || n === "red" ? n : "gray"]
				} })
			}),
			t === null && /* @__PURE__ */ u(Z, {
				style: { fontSize: 12 },
				children: md
			})
		]
	});
}
function Uf({ d: e }) {
	return /* @__PURE__ */ d(kd, {
		n: 5,
		icon: "ref",
		title: "Reference: legacy scores",
		hint: "Earlier 5-axis score and verdict ('dead project revival' premise). For reference only; the adoption verdict above is the primary judgment.",
		children: [
			/* @__PURE__ */ u("div", {
				className: "wd-grid",
				style: { gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))" },
				children: m.map((t) => /* @__PURE__ */ u(Hf, {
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
						/* @__PURE__ */ u(Ad, {
							value: e.counts.death,
							label: "death cause"
						}),
						/* @__PURE__ */ u(Ad, {
							value: e.counts.sign,
							label: "sign"
						}),
						/* @__PURE__ */ u(Ad, {
							value: e.counts.info,
							label: "info"
						}),
						/* @__PURE__ */ u(Ad, {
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
									title: Au(e.id),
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
									title: Au(e.id),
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
						/* @__PURE__ */ u(X, { children: "Construction phase notes (build/test not run; not part of the verdict)" }),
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
function Wf({ onDiscard: e }) {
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
function Gf({ s: e }) {
	let [t, r] = n(""), i = async () => {
		try {
			await navigator.clipboard.writeText(jn(e)), r("Copied as Markdown.");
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
						let t = URL.createObjectURL(new Blob([jn(e)], { type: "text/markdown;charset=utf-8" })), n = document.createElement("a");
						n.href = t, n.download = Mn(e), n.click(), setTimeout(() => URL.revokeObjectURL(t), 0), r(`Downloaded ${n.download}.`);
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
function Kf({ v: e }) {
	return /* @__PURE__ */ d("span", {
		"data-testid": "live-chip",
		title: "A diagnosis from a Live session started on this page, read from the command's own output.",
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
function qf({ v: e, lt: t, origin: n }) {
	let r = e.diagnosis;
	if (!r) return null;
	let i = nn(r), a = pt[r.verdictKey], o = ht(i), s = tn(r);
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
					n ? n.chip : /* @__PURE__ */ u(Kf, { v: e }),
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
					r.provisional && /* @__PURE__ */ u(Ed, {})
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
						colorClass: yd[a.tone],
						title: a.blurb
					}),
					/* @__PURE__ */ u(c, {
						label: "Barriers blocking adoption",
						value: r.counts.total,
						colorClass: r.counts.total > 0 ? yd.yellow : void 0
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
								title: Au(e.id),
								children: e.id
							}),
							/* @__PURE__ */ u(wd, { r: e.remediation }),
							/* @__PURE__ */ u("span", { children: e.title })
						] }, e.key) : /* @__PURE__ */ d("li", { children: [/* @__PURE__ */ u(Td, {}), /* @__PURE__ */ u("span", { children: e.title })] }, e.key))
					}),
					/* @__PURE__ */ u(Z, { children: a.blurb }),
					/* @__PURE__ */ u(Z, { children: "Provisional: static evaluation only. Nothing in the target was built, tested or run to reach this verdict." }),
					/* @__PURE__ */ u(Z, {
						testId: "construction-note",
						children: bt
					}),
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
	}), /* @__PURE__ */ d(kd, {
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
						title: Au(e.id),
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
							title: Au(e.id),
							children: e.id
						}),
						/* @__PURE__ */ u(wd, { r: e.remediation }),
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
function Jf({ lt: e }) {
	let t = en(e.state), n = e.state;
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
					children: [/* @__PURE__ */ u(Gf, { s: n }), /* @__PURE__ */ u(Wf, { onDiscard: () => e.live.discard() })]
				})]
			}),
			e.bot && /* @__PURE__ */ u(gf, {
				bp: e.bot,
				recorded: Pi(n)[0],
				loadWatchHere: !0
			}),
			/* @__PURE__ */ u(qf, {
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
			/* @__PURE__ */ d(kd, {
				n: t.diagnosis ? 2 : 1,
				icon: "try",
				title: "Live session",
				hint: "Start the session, follow its approvals, and see the measured result.",
				children: [
					/* @__PURE__ */ u(jf, { lt: e }),
					n.live && /* @__PURE__ */ u(zf, { r: n.live }),
					!n.live && n.relayed && /* @__PURE__ */ u(Bf, { r: n.relayed })
				]
			})
		]
	});
}
function Yf({ e }) {
	let t = on(e);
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
					/* @__PURE__ */ u(Sd, { trust: "recorded" }),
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
function Xf({ experiments: e }) {
	return /* @__PURE__ */ d(kd, {
		n: 6,
		icon: "observe",
		title: "Harness observation (recorded experiment)",
		hint: "A rule frozen into a project's harness, the code generated afterwards measured against it by a deterministic checker, and the recorded outcome. Static: recorded outside the app, not run here, and the same for every dataset.",
		children: [
			e.length === 0 && /* @__PURE__ */ u(Y, {
				style: { marginBottom: 14 },
				children: /* @__PURE__ */ u("p", {
					style: {
						margin: 0,
						fontSize: 14
					},
					children: "No recorded experiment is bundled with this build."
				})
			}),
			e.map((e) => /* @__PURE__ */ u(Yf, { e }, e.experimentId)),
			/* @__PURE__ */ u(Z, { children: "Live counterpart: a rule frozen on a watched live checkout is measured at each weekly Bot check-in and judged in the \"Harness observation (live)\" block of that project's Bot check-in view." }),
			/* @__PURE__ */ u(Z, { children: "Future work, not in this slice: repeated observation of the rule over time, probe tasks that exercise the rule on purpose, and sampled agent evaluation. This section shows one recorded experiment; it runs nothing." })
		]
	});
}
function Zf({ d: e, live: t, relayed: r }) {
	let [i, a] = n(""), s = () => kn(e, {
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
						i.href = n, i.download = Nn(e, {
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
function Qf({ options: e, value: t, onSelect: n }) {
	let r = e.filter((e) => e.group === "dataset"), i = e.filter((e) => e.group === "import"), a = e.filter((e) => e.group === "checkin"), o = (e) => /* @__PURE__ */ u("option", {
		value: e.value,
		children: e.label
	}, e.value);
	return /* @__PURE__ */ d("select", {
		"aria-label": "Recorded result",
		title: "Recorded result: built-in datasets, imported projects with a diagnosis, and Bot check-ins. Each opens read-only.",
		"data-testid": "recorded-pulldown",
		value: t,
		onChange: (e) => {
			e.target.value && n(e.target.value);
		},
		style: {
			maxWidth: 320,
			padding: "4px 8px",
			borderRadius: 8,
			border: `1px solid ${gd}`,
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
function $f({ entry: e, history: t, rules: n, live: r, probes: i, probeRun: a, lt: o, onSelect: s }) {
	let c = e.diagnosis, l = {
		...en(o.state),
		targetName: c.targetName,
		targetPath: c.target,
		diagnosis: c
	};
	return /* @__PURE__ */ d("div", {
		"data-testid": "recorded-checkin",
		children: [
			/* @__PURE__ */ d(Z, {
				style: { margin: "0 0 16px" },
				children: [
					"Recorded result: ",
					Li(e),
					". The wall-doctor Bot's weekly check-in diagnosed ",
					c.targetName,
					" read-only and wrote this record to the check-in inbox on the Crew host; this dashboard adopted it from a listing. It did not come from a panel session. Read-only here."
				]
			}),
			/* @__PURE__ */ u(xf, {
				history: t,
				rules: n,
				live: r,
				probes: i,
				probeRun: a,
				currentId: e.id,
				onSelect: s
			}),
			/* @__PURE__ */ u(qf, {
				v: l,
				lt: o,
				origin: {
					heading: "Bot check-in adoption verdict for",
					chip: /* @__PURE__ */ u(Sf, { e }),
					provenance: `Recorded by the wall-doctor Bot's weekly check-in (source: ${e.source}), not a panel session · project key ${e.projectKey} · diagnosed ${c.generatedAt} · recorded ${e.recordedAt}`
				}
			})
		]
	});
}
function ep({ r: e, lt: t, bp: n, onSelect: r }) {
	let i = {
		...en(t.state),
		targetName: e.name,
		targetPath: e.path,
		diagnosis: e.diagnosis
	}, a = ru(e.path), o = Ii(n.state.ledger).find((e) => e[0].projectKey === a) ?? [];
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
			/* @__PURE__ */ u(gf, {
				bp: n,
				recorded: e
			}),
			o.length === 0 && /* @__PURE__ */ d(Z, {
				testId: "checkin-history-none",
				style: { margin: "0 0 16px" },
				children: [
					"No Bot check-ins for ",
					e.name,
					" in this dashboard yet. Once it is registered for Bot watch and the Bot has run its weekly check-in, Check for Bot results at the top brings them in, with their history here."
				]
			}),
			/* @__PURE__ */ u(xf, {
				history: o,
				rules: sa(n.state.rules, a),
				live: no(n.state.experiments, a),
				probes: is(n.state.probes, n.state.experiments, a),
				onSelect: r
			}),
			/* @__PURE__ */ u(qf, {
				v: i,
				lt: t
			}),
			/* @__PURE__ */ u(hf, {
				bp: n,
				name: e.name,
				path: e.path
			})
		]
	});
}
function tp(e, t, n) {
	return e.config?.appDir || t?.appDir.trim() || (n.status === "found" ? n.path : "");
}
function np() {
	let [e, r] = n(f[0].id), i = Kd(), a = qd(i.bot), c = i.state.ledger, m = en(a.state), h = Bi(e, f, a.state, c), g = h.kind === "live", _ = h.kind === "dataset" ? h.dataset : f[0], v = Xd(), y = Cf(), [b] = n(() => at(Q())), x = {
		...i,
		appDir: tp(a.state, b.load(), y),
		live: a.state
	}, S = Jd(), C = {
		...S,
		bot: x,
		connected: a.state.connection === "connected",
		area: v.pickerState.list?.area ?? v.state.imported?.area
	}, w = i.state.lastRemoval, T = v.picker, ee = a.live;
	t(() => {
		if (!w) return;
		let e = uu(w, T.getState().list, ee.getState().config?.target);
		e.list && T.adopt(e.list), e.discardLive && ee.discard();
	}, [
		w,
		T,
		ee
	]);
	let [te, ne] = n(null), E = jd(te), [re] = n(() => Fu(Q())), [ie, ae] = n(() => re.load()), oe = ie === "halloween";
	return /* @__PURE__ */ d("div", {
		className: "wd-root",
		"data-wd-theme": oe ? "halloween" : void 0,
		children: [
			/* @__PURE__ */ u("style", { children: xd }),
			/* @__PURE__ */ u("style", { children: sd }),
			/* @__PURE__ */ d("div", {
				className: "wd-header",
				children: [
					oe && /* @__PURE__ */ u(pd, {}),
					/* @__PURE__ */ u(s, {
						title: oe ? /* @__PURE__ */ u(dd, { children: "AI-DLC Wall Doctor" }) : "AI-DLC Wall Doctor",
						subtitle: h.kind === "live" ? `Live session${m.targetName ? ` on ${m.targetName}` : ""}: barriers, approvals, treatment.` : h.kind === "import" ? `Recorded result for ${h.entry.name}: barriers from its Live session diagnosis.` : h.kind === "checkin" ? `Bot check-in for ${h.entry.diagnosis.targetName}: barriers from the Bot's weekly check-in.` : `Built-in dataset: can ${_.targetName} adopt AI-DLC? To diagnose your own repository, open Live session.`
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
							children: [/* @__PURE__ */ u(Qf, {
								options: zi(f, a.state, c),
								value: Vi(h),
								onSelect: r
							}), /* @__PURE__ */ u(o, {
								onClick: () => r($t),
								disabled: g,
								children: m.tabLabel
							})]
						}), /* @__PURE__ */ u(cd, {
							theme: ie,
							onChange: (e) => {
								ae(e), re.save(e);
							}
						})]
					})
				]
			}),
			/* @__PURE__ */ d("div", {
				className: "px-6 pb-8 overflow-y-auto flex-1 min-h-0",
				style: { maxWidth: 1100 },
				children: [
					/* @__PURE__ */ u(lf, {
						bp: x,
						connected: a.state.connection === "connected"
					}),
					/* @__PURE__ */ u(bf, { p: C }),
					w && (h.kind === "dataset" || h.kind === "checkin") && /* @__PURE__ */ d(Y, {
						style: { marginBottom: 16 },
						children: [/* @__PURE__ */ u(X, { children: "Imported project deleted" }), /* @__PURE__ */ u(mf, {
							bp: x,
							appDir: x.appDir
						})]
					}),
					h.kind === "live" ? /* @__PURE__ */ u(Jf, { lt: {
						...a,
						imp: v,
						bot: x
					} }) : h.kind === "import" ? /* @__PURE__ */ u(ep, {
						r: h.entry,
						lt: a,
						bp: x,
						onSelect: r
					}, h.entry.id) : h.kind === "checkin" ? /* @__PURE__ */ u($f, {
						entry: h.entry,
						history: h.history,
						rules: sa(i.state.rules, h.entry.projectKey),
						live: no(i.state.experiments, h.entry.projectKey),
						probes: is(i.state.probes, i.state.experiments, h.entry.projectKey, Yd(S.state)),
						probeRun: C,
						lt: a,
						onSelect: r
					}, h.entry.id) : /* @__PURE__ */ d(l, { children: [
						/* @__PURE__ */ u(Md, {
							d: _,
							visible: E
						}),
						/* @__PURE__ */ d("div", { children: [
							/* @__PURE__ */ u(Zf, { d: _ }),
							/* @__PURE__ */ u(Nd, {
								d: _,
								onCards: ne
							}),
							/* @__PURE__ */ u(Id, {
								d: _,
								live: []
							}),
							/* @__PURE__ */ u(zd, { d: _ }),
							/* @__PURE__ */ u(Wd, { d: _ }),
							/* @__PURE__ */ u(Mf, {
								d: _,
								lt: a
							}),
							/* @__PURE__ */ u(Vf, { d: _ }),
							/* @__PURE__ */ u(Uf, { d: _ })
						] }, _.id),
						/* @__PURE__ */ u(Xf, { experiments: p })
					] })
				]
			})
		]
	});
}
export { np as default };
