import { useState as e } from "react";
import { Badge as t, Btn as n, Card as r, CardTitle as i, PageHeader as a } from "@kirocrew/app-sdk/ui";
import { Fragment as o, jsx as s, jsxs as c } from "react/jsx-runtime";
// ui/src/data/dashboard-data.ts
var l = [
	"conventions",
	"requirements",
	"harness",
	"testFoundation",
	"review"
], u = {
	conventions: "規約 / Conventions",
	requirements: "要件 / Requirements",
	harness: "ハーネス / Harness",
	testFoundation: "テスト基盤 / Test foundation",
	review: "レビュー体制 / Review"
}, d = [
	{
		id: "dead-memo-cli",
		tabLabel: "dead-memo-cli (demo)",
		targetName: "dead-memo-cli",
		meta: ["Demo fixture", "Diagnosis: untreated"],
		status: "Untreated",
		counts: {
			death: 5,
			sign: 9,
			info: 4
		},
		scores: {
			conventions: 0,
			requirements: 0,
			harness: 40,
			testFoundation: 85,
			review: 85
		},
		verdict: "まだ早い",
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
			after: {
				scores: { conventions: 70 },
				deathCount: 2,
				verdict: "部分導入",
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
		tabLabel: "A: kiro-mobile-bridge",
		targetName: "4regab/kiro-mobile-bridge",
		meta: ["Last commit: 2026-04-06", "Diagnosed read-only on 2026-11-11"],
		status: "Real repository",
		counts: {
			death: 0,
			sign: 3,
			info: 7
		},
		scores: {
			conventions: 85,
			requirements: 85,
			harness: 85,
			testFoundation: 45,
			review: 85
		},
		verdict: "部分導入",
		migrationDifficulty: "高"
	},
	{
		id: "saga-bus-navigator",
		tabLabel: "B: saga-bus-navigator",
		targetName: "midnight480/saga-bus-navigator",
		meta: [
			"Active control repository",
			"Diagnosed read-only on 2026-11-11",
			"28 specs"
		],
		status: "Real repository",
		counts: {
			death: 0,
			sign: 32,
			info: 59
		},
		scores: {
			conventions: 85,
			requirements: 70,
			harness: null,
			testFoundation: 100,
			review: 85
		},
		verdict: "導入推奨",
		migrationDifficulty: "中",
		notes: ["Requirements score was re-measured after the 2026-11-11 scoring normalization (per-check-id deduction caps); the verdict is now 導入推奨.", "Harness: no material to judge (excluded from scoring)."]
	}
], f = "判定材料なし (excluded)";
function p(e) {
	return e === void 0 ? "—" : e === null ? f : String(e);
}
function m({ d: e, approved: t }) {
	let n = t ? e.treatment?.after.scores : void 0;
	return /* @__PURE__ */ s("div", {
		className: "grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(200px,1fr))] mb-6",
		children: l.map((t) => /* @__PURE__ */ c(r, { children: [
			/* @__PURE__ */ s(i, { children: u[t] }),
			/* @__PURE__ */ c("p", {
				className: "text-sm",
				children: ["Before: ", /* @__PURE__ */ s("strong", { children: p(e.scores[t]) })]
			}),
			n && /* @__PURE__ */ c("p", {
				className: "text-sm",
				children: [
					"After:",
					" ",
					/* @__PURE__ */ s("strong", { children: t in n ? p(n[t]) : "— (not re-measured)" })
				]
			})
		] }, t))
	});
}
function h({ d: e }) {
	let n = e.treatment;
	if (!n) return null;
	let a = n.after;
	return /* @__PURE__ */ c(r, { children: [
		/* @__PURE__ */ s(i, { children: "After (measured on a copy, demo display)" }),
		/* @__PURE__ */ c("p", {
			className: "text-sm",
			children: [
				"build exit: ",
				a.build.before,
				" → ",
				a.build.after
			]
		}),
		/* @__PURE__ */ c("p", {
			className: "text-sm",
			children: [
				"test exit: ",
				a.test.before,
				" → ",
				a.test.after,
				a.test.before === a.test.after ? " (unchanged)" : ""
			]
		}),
		/* @__PURE__ */ c("p", {
			className: "text-sm",
			children: [
				"conventions: ",
				p(e.scores.conventions),
				" → ",
				p(a.scores.conventions)
			]
		}),
		/* @__PURE__ */ c("p", {
			className: "text-sm",
			children: [
				"verdict: ",
				e.verdict,
				" → ",
				a.verdict
			]
		}),
		/* @__PURE__ */ c("p", {
			className: "text-sm",
			children: [
				"death causes: ",
				e.counts.death,
				" → ",
				a.deathCount
			]
		}),
		/* @__PURE__ */ c("p", {
			className: "text-sm",
			children: [
				"Revival:",
				" ",
				/* @__PURE__ */ s(t, { children: n.revival.verified ? "VERIFIED" : "NOT verified" })
			]
		}),
		/* @__PURE__ */ s("p", {
			className: "text-sm text-muted",
			children: n.revival.note
		})
	] });
}
function g({ d: a }) {
	let [l, u] = e({}), d = a.treatment;
	if (!d) return /* @__PURE__ */ s(m, {
		d: a,
		approved: !1
	});
	let f = d.proposals.every((e) => l[e.id]);
	return /* @__PURE__ */ c(o, { children: [
		/* @__PURE__ */ s(m, {
			d: a,
			approved: f
		}),
		/* @__PURE__ */ c(r, { children: [
			/* @__PURE__ */ s(i, { children: "Treatment proposals" }),
			d.proposals.map((e) => /* @__PURE__ */ c("div", {
				className: "flex items-center gap-3 mb-2",
				children: [/* @__PURE__ */ c("div", {
					className: "flex-1",
					children: [/* @__PURE__ */ c("p", {
						className: "text-sm",
						children: [
							/* @__PURE__ */ s("strong", { children: e.id }),
							" ",
							e.name
						]
					}), /* @__PURE__ */ s("p", {
						className: "text-sm text-muted",
						children: e.detail
					})]
				}), l[e.id] ? /* @__PURE__ */ s(t, { children: "承認済み（デモ表示）" }) : /* @__PURE__ */ s(n, {
					onClick: () => u((t) => ({
						...t,
						[e.id]: !0
					})),
					children: "Approve"
				})]
			}, e.id)),
			!f && /* @__PURE__ */ s("p", {
				className: "text-sm text-muted",
				children: "Approve all proposals to show the After panel. (Local state only; no Gateway call.)"
			})
		] }),
		f && /* @__PURE__ */ s("div", {
			className: "mt-6",
			children: /* @__PURE__ */ s(h, { d: a })
		})
	] });
}
function _({ d: e }) {
	return /* @__PURE__ */ c("div", {
		className: "grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(200px,1fr))] mb-6",
		children: [/* @__PURE__ */ c(r, { children: [
			/* @__PURE__ */ s(i, { children: "Findings" }),
			/* @__PURE__ */ c("p", {
				className: "text-sm",
				children: ["死因濃厚 / Death cause: ", e.counts.death]
			}),
			/* @__PURE__ */ c("p", {
				className: "text-sm",
				children: ["兆候 / Sign: ", e.counts.sign]
			}),
			/* @__PURE__ */ c("p", {
				className: "text-sm",
				children: ["情報 / Info: ", e.counts.info]
			})
		] }), /* @__PURE__ */ c(r, { children: [
			/* @__PURE__ */ s(i, { children: "Verdict" }),
			/* @__PURE__ */ s("p", {
				className: "text-sm",
				children: /* @__PURE__ */ s(t, { children: e.verdict })
			}),
			e.migrationDifficulty && /* @__PURE__ */ c("p", {
				className: "text-sm",
				children: [
					"移行難易度 / Migration difficulty:",
					" ",
					/* @__PURE__ */ s(t, { children: e.migrationDifficulty })
				]
			})
		] })]
	});
}
function v() {
	let [t, l] = e(d[0].id), u = d.find((e) => e.id === t) ?? d[0];
	return /* @__PURE__ */ c(o, { children: [/* @__PURE__ */ s(a, {
		title: "AI-DLC Wall Doctor",
		subtitle: `Target: ${u.targetName} — ${u.meta.join(" · ")}`
	}), /* @__PURE__ */ c("div", {
		className: "px-6 pb-8 overflow-y-auto flex-1 min-h-0",
		children: [
			/* @__PURE__ */ s("div", {
				className: "flex gap-2 mb-6",
				role: "tablist",
				children: d.map((e) => /* @__PURE__ */ s(n, {
					onClick: () => l(e.id),
					disabled: e.id === t,
					children: e.tabLabel
				}, e.id))
			}),
			/* @__PURE__ */ s(_, { d: u }),
			u.notes && /* @__PURE__ */ c(r, { children: [/* @__PURE__ */ s(i, { children: "Notes" }), u.notes.map((e) => /* @__PURE__ */ c("p", {
				className: "text-sm",
				children: ["⚠ ", e]
			}, e))] }),
			/* @__PURE__ */ s("div", {
				className: "mt-6",
				children: /* @__PURE__ */ s(g, { d: u })
			}, u.id)
		]
	})] });
}
export { v as default };
