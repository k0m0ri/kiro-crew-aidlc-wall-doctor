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
}, f = "no material (excluded)", p = {
	green: {
		fg: "#4ade80",
		bg: "rgba(74,222,128,.14)",
		border: "#4ade80"
	},
	gray: {
		fg: "#a1a1aa",
		bg: "rgba(161,161,170,.14)",
		border: "#71717a"
	},
	red: {
		fg: "#f87171",
		bg: "rgba(248,113,113,.14)",
		border: "#f87171"
	},
	yellow: {
		fg: "#facc15",
		bg: "rgba(250,204,21,.14)",
		border: "#facc15"
	},
	blue: {
		fg: "#60a5fa",
		bg: "rgba(96,165,250,.14)",
		border: "#60a5fa"
	}
};
function m({ tone: e, children: t }) {
	let n = p[e];
	return /* @__PURE__ */ s("span", {
		style: {
			display: "inline-block",
			padding: "2px 10px",
			borderRadius: 999,
			border: `1px solid ${n.border}`,
			background: n.bg,
			color: n.fg,
			fontSize: 12,
			fontWeight: 600,
			whiteSpace: "nowrap"
		},
		children: t
	});
}
var h = {
	ready: "green",
	"partial adoption": "yellow",
	"too early": "red",
	"cannot judge": "gray"
};
function g(e) {
	return e === void 0 ? "—" : e === null ? f : String(e);
}
function _(e) {
	return e >= 70 ? "green" : e >= 40 ? "yellow" : "red";
}
function v({ title: e, hint: t }) {
	return /* @__PURE__ */ c("div", {
		style: { margin: "32px 0 12px" },
		children: [/* @__PURE__ */ s("h2", {
			style: {
				fontSize: 18,
				fontWeight: 600,
				margin: 0
			},
			children: e
		}), /* @__PURE__ */ s("p", {
			className: "text-sm text-muted",
			style: { margin: "4px 0 0" },
			children: t
		})]
	});
}
var y = {
	display: "grid",
	gap: 16,
	gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))"
}, b = [
	[
		"1",
		"Diagnose",
		"Find why the target project died (read-only)."
	],
	[
		"2",
		"Approve",
		"A human reviews and approves each treatment."
	],
	[
		"3",
		"Treat a copy",
		"Fixes are applied to a copy, never the original."
	],
	[
		"4",
		"Prove",
		"Measured Before/After shows whether it revived."
	]
];
function x() {
	return /* @__PURE__ */ s("div", {
		style: {
			...y,
			marginTop: 8
		},
		children: b.map(([e, t, n]) => /* @__PURE__ */ c("div", {
			style: {
				border: "1px solid rgba(255,255,255,.12)",
				borderRadius: 10,
				padding: 14,
				background: "rgba(255,255,255,.03)"
			},
			children: [
				/* @__PURE__ */ c("div", {
					style: {
						color: p.blue.fg,
						fontWeight: 700,
						fontSize: 12
					},
					children: ["STEP ", e]
				}),
				/* @__PURE__ */ s("div", {
					style: {
						fontWeight: 600,
						margin: "2px 0"
					},
					children: t
				}),
				/* @__PURE__ */ s("div", {
					className: "text-sm text-muted",
					children: n
				})
			]
		}, e))
	});
}
function S(e) {
	return e.treatment ? e.treatment.revival.verified ? {
		tone: "green",
		label: "Revival verified"
	} : {
		tone: "gray",
		label: "NOT verified"
	} : {
		tone: "gray",
		label: "Untreated"
	};
}
function C({ d: e }) {
	let t = S(e);
	return /* @__PURE__ */ c(r, { children: [
		/* @__PURE__ */ c(i, { children: ["Patient: ", e.targetName] }),
		/* @__PURE__ */ c("div", {
			style: {
				display: "flex",
				gap: 8,
				flexWrap: "wrap",
				margin: "4px 0 8px"
			},
			children: [
				/* @__PURE__ */ c(m, {
					tone: e.counts.death > 0 ? "red" : "green",
					children: [
						e.counts.death,
						" death cause",
						e.counts.death === 1 ? "" : "s"
					]
				}),
				/* @__PURE__ */ c(m, {
					tone: h[e.verdict] ?? "gray",
					children: ["Verdict: ", e.verdict]
				}),
				/* @__PURE__ */ c(m, {
					tone: t.tone,
					children: ["Treatment: ", t.label]
				})
			]
		}),
		/* @__PURE__ */ s("p", {
			className: "text-sm text-muted",
			children: e.meta.join(" · ")
		})
	] });
}
function w({ d: e }) {
	let t = [
		[
			"Death cause",
			e.counts.death,
			"red"
		],
		[
			"Sign",
			e.counts.sign,
			"yellow"
		],
		[
			"Info",
			e.counts.info,
			"blue"
		],
		[
			"No material",
			e.counts.noMaterial,
			"gray"
		]
	];
	return /* @__PURE__ */ c("div", {
		style: y,
		children: [/* @__PURE__ */ c(r, { children: [
			/* @__PURE__ */ s(i, { children: "Findings" }),
			t.map(([e, t, n]) => /* @__PURE__ */ c("p", {
				className: "text-sm",
				style: {
					display: "flex",
					justifyContent: "space-between"
				},
				children: [/* @__PURE__ */ s(m, {
					tone: n,
					children: e
				}), /* @__PURE__ */ s("strong", { children: t })]
			}, e)),
			/* @__PURE__ */ c("p", {
				className: "text-sm text-muted",
				children: ["Duplicates excluded from scores: ", e.excluded]
			})
		] }), /* @__PURE__ */ c(r, { children: [
			/* @__PURE__ */ s(i, { children: "Verdict" }),
			/* @__PURE__ */ s("p", {
				className: "text-sm",
				children: /* @__PURE__ */ s(m, {
					tone: h[e.verdict] ?? "gray",
					children: e.verdict
				})
			}),
			e.migrationDifficulty && /* @__PURE__ */ c("p", {
				className: "text-sm",
				children: [
					"Migration difficulty:",
					" ",
					/* @__PURE__ */ s(m, {
						tone: "gray",
						children: e.migrationDifficulty
					})
				]
			})
		] })]
	});
}
function T({ value: e }) {
	if (e == null) return /* @__PURE__ */ s("div", {
		className: "text-sm text-muted",
		children: e === null ? f : "— (not re-measured)"
	});
	let t = p[_(e)];
	return /* @__PURE__ */ c("div", {
		style: {
			display: "flex",
			alignItems: "center",
			gap: 8
		},
		role: "img",
		"aria-label": `${e} out of 100`,
		children: [/* @__PURE__ */ s("div", {
			style: {
				flex: 1,
				height: 8,
				borderRadius: 4,
				background: "rgba(255,255,255,.1)",
				overflow: "hidden"
			},
			children: /* @__PURE__ */ s("div", { style: {
				width: `${Math.max(0, Math.min(100, e))}%`,
				height: "100%",
				background: t.fg
			} })
		}), /* @__PURE__ */ s("strong", {
			className: "text-sm",
			style: {
				minWidth: 28,
				textAlign: "right"
			},
			children: e
		})]
	});
}
function E({ d: e, approved: t }) {
	let n = t ? e.treatment?.after.scores : void 0;
	return /* @__PURE__ */ s("div", {
		style: y,
		children: u.map((t) => /* @__PURE__ */ c(r, { children: [
			/* @__PURE__ */ s(i, { children: d[t] }),
			/* @__PURE__ */ s("div", {
				className: "text-xs text-muted",
				children: "Before"
			}),
			/* @__PURE__ */ s(T, { value: e.scores[t] }),
			n && /* @__PURE__ */ c(o, { children: [/* @__PURE__ */ s("div", {
				className: "text-xs text-muted",
				style: { marginTop: 8 },
				children: "After"
			}), /* @__PURE__ */ s(T, { value: t in n ? n[t] : void 0 })] })
		] }, t))
	});
}
function D({ label: e, before: t, after: n }) {
	let r = t !== n;
	return /* @__PURE__ */ c("div", {
		style: {
			display: "grid",
			gridTemplateColumns: "1fr 1fr 1fr",
			gap: 8,
			padding: "6px 0",
			borderBottom: "1px solid rgba(255,255,255,.08)",
			alignItems: "center"
		},
		children: [
			/* @__PURE__ */ s("span", {
				className: "text-sm text-muted",
				children: e
			}),
			/* @__PURE__ */ s("span", {
				className: "text-sm",
				children: t
			}),
			/* @__PURE__ */ c("span", {
				className: "text-sm",
				style: {
					fontWeight: 600,
					color: r ? p.green.fg : void 0
				},
				children: [n, r ? "" : " (unchanged)"]
			})
		]
	});
}
function O({ d: e }) {
	let t = e.treatment;
	if (!t) return null;
	let n = t.after;
	return /* @__PURE__ */ c(r, { children: [
		/* @__PURE__ */ c(i, { children: [
			"Before vs After (measured on a copy, demo display)",
			" ",
			/* @__PURE__ */ s(m, {
				tone: t.revival.verified ? "green" : "gray",
				children: t.revival.verified ? "Revival verified" : "NOT verified"
			})
		] }),
		/* @__PURE__ */ c("div", {
			style: {
				display: "grid",
				gridTemplateColumns: "1fr 1fr 1fr",
				gap: 8,
				paddingBottom: 4,
				borderBottom: "1px solid rgba(255,255,255,.2)"
			},
			children: [
				/* @__PURE__ */ s("span", {
					className: "text-xs text-muted",
					children: "Metric"
				}),
				/* @__PURE__ */ s("span", {
					className: "text-xs text-muted",
					children: "Before"
				}),
				/* @__PURE__ */ s("span", {
					className: "text-xs text-muted",
					children: "After"
				})
			]
		}),
		/* @__PURE__ */ s(D, {
			label: "Build exit code",
			before: String(n.build.before),
			after: String(n.build.after)
		}),
		/* @__PURE__ */ s(D, {
			label: "Test exit code",
			before: String(n.test.before),
			after: String(n.test.after)
		}),
		/* @__PURE__ */ s(D, {
			label: "Conventions score",
			before: g(e.scores.conventions),
			after: g(n.scores.conventions)
		}),
		/* @__PURE__ */ s(D, {
			label: "Verdict",
			before: e.verdict,
			after: n.verdict
		}),
		/* @__PURE__ */ s(D, {
			label: "Death causes",
			before: String(e.counts.death),
			after: String(n.deathCount)
		}),
		/* @__PURE__ */ s("p", {
			className: "text-sm text-muted",
			style: { marginTop: 10 },
			children: t.revival.note
		})
	] });
}
function k({ d: i }) {
	let [a, l] = e({}), u = i.treatment;
	if (!u) return /* @__PURE__ */ c(o, { children: [/* @__PURE__ */ s(v, {
		title: "Health scores",
		hint: "Five axes, each 0–100 (higher is healthier). Axes with no material are excluded."
	}), /* @__PURE__ */ s(E, {
		d: i,
		approved: !1
	})] });
	let d = u.proposals.every((e) => a[e.id]);
	return /* @__PURE__ */ c(o, { children: [
		/* @__PURE__ */ s(v, {
			title: "Health scores",
			hint: "Five axes, each 0–100 (higher is healthier). After values appear once all treatments are approved."
		}),
		/* @__PURE__ */ s(E, {
			d: i,
			approved: d
		}),
		/* @__PURE__ */ s(v, {
			title: "Treatment proposals",
			hint: "Proposed fixes. Nothing is applied until a human approves each one."
		}),
		/* @__PURE__ */ c(r, { children: [u.proposals.map((e) => /* @__PURE__ */ c("div", {
			style: {
				display: "flex",
				alignItems: "center",
				gap: 12
			},
			className: "mb-2",
			children: [/* @__PURE__ */ c("div", {
				style: { flex: 1 },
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
			}), a[e.id] ? /* @__PURE__ */ s(t, { children: "Approved (demo display)" }) : /* @__PURE__ */ s(n, {
				onClick: () => l((t) => ({
					...t,
					[e.id]: !0
				})),
				children: "Approve"
			})]
		}, e.id)), !d && /* @__PURE__ */ s("p", {
			className: "text-sm text-muted",
			children: "Approve all proposals to show the Before/After comparison. (Local state only; no Gateway call.)"
		})] }),
		d && /* @__PURE__ */ c(o, { children: [/* @__PURE__ */ s(v, {
			title: "Before / After",
			hint: "Measured results after treating a copy of the project. This is the proof of revival."
		}), /* @__PURE__ */ s(O, { d: i })] })
	] });
}
function A() {
	let [t, u] = e(l[0].id), d = l.find((e) => e.id === t) ?? l[0];
	return /* @__PURE__ */ c(o, { children: [/* @__PURE__ */ s(a, {
		title: "AI-DLC Wall Doctor",
		subtitle: "Diagnose why a Kiro project died, then revive a copy under human approval"
	}), /* @__PURE__ */ c("div", {
		className: "px-6 pb-8 overflow-y-auto flex-1 min-h-0",
		children: [
			/* @__PURE__ */ s(v, {
				title: "How it works",
				hint: "Every revival follows the same four steps."
			}),
			/* @__PURE__ */ s(x, {}),
			/* @__PURE__ */ s(v, {
				title: "Patient",
				hint: "The project being examined. Pick a target below."
			}),
			/* @__PURE__ */ s("div", {
				className: "flex gap-2 mb-4",
				role: "tablist",
				children: l.map((e) => /* @__PURE__ */ s(n, {
					onClick: () => u(e.id),
					disabled: e.id === t,
					children: e.tabLabel
				}, e.id))
			}),
			/* @__PURE__ */ s(C, { d }),
			/* @__PURE__ */ c("p", {
				className: "text-xs text-muted mt-2",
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
			/* @__PURE__ */ s(v, {
				title: "Diagnosis",
				hint: "Static checks of the project. Death causes are the strongest evidence of why work stalled; signs are weaker hints."
			}),
			/* @__PURE__ */ s(w, { d }),
			d.notes && /* @__PURE__ */ s("div", {
				className: "mt-4",
				children: /* @__PURE__ */ c(r, { children: [/* @__PURE__ */ s(i, { children: "Notes" }), d.notes.map((e) => /* @__PURE__ */ c("p", {
					className: "text-sm",
					children: ["⚠ ", e]
				}, e))] })
			}),
			/* @__PURE__ */ s("div", { children: /* @__PURE__ */ s(k, { d }) }, d.id)
		]
	})] });
}
export { A as default };
