import { useState as e } from "react";
import { Badge as t, Btn as n, Card as r, CardTitle as i, PageHeader as a } from "@kirocrew/app-sdk/ui";
import { Fragment as o, jsx as s, jsxs as c } from "react/jsx-runtime";
// ui/src/data/dashboard-data.ts
var l = [
	{
		id: "dead-memo-cli",
		measurement: {
			generatedAt: "2026-11-13",
			engineCommit: "acf841a",
			targetCommit: "b59c49a"
		},
		tabLabel: "dead-memo-cli (demo)",
		targetName: "dead-memo-cli",
		meta: [
			"Demo fixture",
			"Diagnosis: untreated",
			"1 spec",
			"Last commit: 2026-11-10",
			"Diagnosed read-only on 2026-11-13"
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
			generatedAt: "2026-11-13",
			engineCommit: "acf841a",
			targetCommit: "b4c49bd"
		},
		tabLabel: "A: kiro-mobile-bridge",
		targetName: "4regab/kiro-mobile-bridge",
		meta: [
			"1 spec",
			"Last commit: 2026-04-05",
			"Diagnosed read-only on 2026-11-13"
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
		migrationDifficulty: "high"
	},
	{
		id: "saga-bus-navigator",
		measurement: {
			generatedAt: "2026-11-13",
			engineCommit: "acf841a",
			targetCommit: "e04b183"
		},
		tabLabel: "B: saga-bus-navigator",
		targetName: "midnight480/saga-bus-navigator",
		meta: [
			"Active control repository",
			"28 specs",
			"Last commit: 2026-11-01",
			"Diagnosed read-only on 2026-11-13"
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
		notes: ["Harness: no material to judge (excluded from scoring).", "29 duplicate findings are reported but not counted in the scores (per-check-id deduction caps)."]
	},
	{
		id: "dead-link-cli",
		measurement: {
			generatedAt: "2026-11-13",
			engineCommit: "acf841a",
			targetCommit: "12b0933"
		},
		tabLabel: "dead-link-cli (revived)",
		targetName: "dead-link-cli",
		meta: [
			"Demo fixture",
			"Diagnosis: untreated",
			"Treatment: revival verified",
			"1 spec",
			"Last commit: 2026-11-12",
			"Diagnosed read-only on 2026-11-13"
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
	}
], u = [
	"conventions",
	"requirements",
	"harness",
	"testFoundation",
	"review"
], d = {
	conventions: "Conventions",
	requirements: "Requirements",
	harness: "Harness",
	testFoundation: "Test foundation",
	review: "Review"
}, f = {
	conventions: "規約",
	requirements: "要件",
	harness: "ハーネス",
	testFoundation: "テスト基盤",
	review: "レビュー体制"
}, p = "no material (excluded)";
function m({ children: e }) {
	return /* @__PURE__ */ c("span", {
		className: "text-xs text-muted",
		children: [" ", e]
	});
}
function h(e) {
	return e === void 0 ? "—" : e === null ? p : String(e);
}
function g({ d: e, approved: t }) {
	let n = t ? e.treatment?.after.scores : void 0;
	return /* @__PURE__ */ s("div", {
		className: "grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(200px,1fr))] mb-6",
		children: u.map((t) => /* @__PURE__ */ c(r, { children: [
			/* @__PURE__ */ c(i, { children: [d[t], /* @__PURE__ */ s(m, { children: f[t] })] }),
			/* @__PURE__ */ c("p", {
				className: "text-sm",
				children: ["Before: ", /* @__PURE__ */ s("strong", { children: h(e.scores[t]) })]
			}),
			n && /* @__PURE__ */ c("p", {
				className: "text-sm",
				children: [
					"After:",
					" ",
					/* @__PURE__ */ s("strong", { children: t in n ? h(n[t]) : "— (not re-measured)" })
				]
			})
		] }, t))
	});
}
function _({ d: e }) {
	let n = e.treatment;
	if (!n) return null;
	let a = n.after;
	return /* @__PURE__ */ c(r, { children: [
		/* @__PURE__ */ c(i, { children: ["After (measured on a copy, demo display)", n.revival.verified && /* @__PURE__ */ c(o, { children: [" ", /* @__PURE__ */ s(t, { children: "Revival verified" })] })] }),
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
				h(e.scores.conventions),
				" → ",
				h(a.scores.conventions)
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
function v({ d: a }) {
	let [l, u] = e({}), d = a.treatment;
	if (!d) return /* @__PURE__ */ s(g, {
		d: a,
		approved: !1
	});
	let f = d.proposals.every((e) => l[e.id]);
	return /* @__PURE__ */ c(o, { children: [
		/* @__PURE__ */ s(g, {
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
				}), l[e.id] ? /* @__PURE__ */ s(t, { children: "Approved (demo display)" }) : /* @__PURE__ */ s(n, {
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
			children: /* @__PURE__ */ s(_, { d: a })
		})
	] });
}
function y({ d: e }) {
	return /* @__PURE__ */ c("div", {
		className: "grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(200px,1fr))] mb-6",
		children: [/* @__PURE__ */ c(r, { children: [
			/* @__PURE__ */ s(i, { children: "Findings" }),
			/* @__PURE__ */ c("p", {
				className: "text-sm",
				children: [
					"Death cause: ",
					e.counts.death,
					/* @__PURE__ */ s(m, { children: "死因濃厚" })
				]
			}),
			/* @__PURE__ */ c("p", {
				className: "text-sm",
				children: [
					"Sign: ",
					e.counts.sign,
					/* @__PURE__ */ s(m, { children: "兆候" })
				]
			}),
			/* @__PURE__ */ c("p", {
				className: "text-sm",
				children: [
					"Info: ",
					e.counts.info,
					/* @__PURE__ */ s(m, { children: "情報" })
				]
			}),
			/* @__PURE__ */ c("p", {
				className: "text-sm",
				children: [
					"No material: ",
					e.counts.noMaterial,
					/* @__PURE__ */ s(m, { children: "判定材料なし" })
				]
			}),
			/* @__PURE__ */ c("p", {
				className: "text-sm text-muted",
				children: ["Duplicates excluded from scores: ", e.excluded]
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
					"Migration difficulty: ",
					/* @__PURE__ */ s(t, { children: e.migrationDifficulty }),
					/* @__PURE__ */ s(m, { children: "移行難易度" })
				]
			})
		] })]
	});
}
function b() {
	let [t, u] = e(l[0].id), d = l.find((e) => e.id === t) ?? l[0];
	return /* @__PURE__ */ c(o, { children: [/* @__PURE__ */ s(a, {
		title: "AI-DLC Wall Doctor",
		subtitle: `Target: ${d.targetName} — ${d.meta.join(" · ")}`
	}), /* @__PURE__ */ c("div", {
		className: "px-6 pb-8 overflow-y-auto flex-1 min-h-0",
		children: [
			/* @__PURE__ */ s("div", {
				className: "flex gap-2 mb-6",
				role: "tablist",
				children: l.map((e) => /* @__PURE__ */ s(n, {
					onClick: () => u(e.id),
					disabled: e.id === t,
					children: e.tabLabel
				}, e.id))
			}),
			/* @__PURE__ */ s(y, { d }),
			/* @__PURE__ */ c("p", {
				className: "text-xs text-muted mb-6",
				"data-testid": "measurement",
				children: [
					"Measured: ",
					d.measurement.generatedAt,
					" · engine commit",
					" ",
					d.measurement.engineCommit,
					" · target commit",
					" ",
					d.measurement.targetCommit
				]
			}),
			d.notes && /* @__PURE__ */ c(r, { children: [/* @__PURE__ */ s(i, { children: "Notes" }), d.notes.map((e) => /* @__PURE__ */ c("p", {
				className: "text-sm",
				children: ["⚠ ", e]
			}, e))] }),
			/* @__PURE__ */ s("div", {
				className: "mt-6",
				children: /* @__PURE__ */ s(v, { d })
			}, d.id)
		]
	})] });
}
export { b as default };
