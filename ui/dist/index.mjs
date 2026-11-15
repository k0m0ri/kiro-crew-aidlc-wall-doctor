import { useState as e } from "react";
import { Btn as t, Card as n, CardTitle as r, PageHeader as i } from "@kirocrew/app-sdk/ui";
import { Fragment as a, jsx as o, jsxs as s } from "react/jsx-runtime";
// ui/src/data/dashboard-data.ts
var c = [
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
], l = [
	"conventions",
	"requirements",
	"harness",
	"testFoundation",
	"review"
], u = {
	conventions: "Conventions",
	requirements: "Requirements",
	harness: "Harness",
	testFoundation: "Test foundation",
	review: "Review"
}, d = "no material (excluded)", f = {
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
function p({ tone: e, children: t }) {
	let n = f[e];
	return /* @__PURE__ */ o("span", {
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
var m = {
	ready: "green",
	"partial adoption": "yellow",
	"too early": "red",
	"cannot judge": "gray"
};
function h(e) {
	return e === void 0 ? "—" : e === null ? d : String(e);
}
function g(e) {
	return e >= 70 ? "green" : e >= 40 ? "yellow" : "red";
}
function _({ title: e, hint: t }) {
	return /* @__PURE__ */ s("div", {
		style: { margin: "32px 0 12px" },
		children: [/* @__PURE__ */ o("h2", {
			style: {
				fontSize: 18,
				fontWeight: 600,
				margin: 0
			},
			children: e
		}), /* @__PURE__ */ o("p", {
			className: "text-sm text-muted",
			style: { margin: "4px 0 0" },
			children: t
		})]
	});
}
var v = {
	display: "grid",
	gap: 16,
	gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))"
}, y = [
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
function b() {
	return /* @__PURE__ */ o("div", {
		style: {
			...v,
			marginTop: 16
		},
		children: y.map(([e, t, n]) => /* @__PURE__ */ s("div", {
			style: {
				border: "1px solid rgba(255,255,255,.12)",
				borderRadius: 10,
				padding: 14,
				background: "rgba(255,255,255,.03)"
			},
			children: [
				/* @__PURE__ */ s("div", {
					style: {
						color: f.blue.fg,
						fontWeight: 700,
						fontSize: 12
					},
					children: ["STEP ", e]
				}),
				/* @__PURE__ */ o("div", {
					style: {
						fontWeight: 600,
						margin: "2px 0"
					},
					children: t
				}),
				/* @__PURE__ */ o("div", {
					className: "text-sm text-muted",
					children: n
				})
			]
		}, e))
	});
}
function x(e) {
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
function S({ d: e }) {
	let t = x(e);
	return /* @__PURE__ */ s(n, { children: [
		/* @__PURE__ */ s(r, { children: ["Patient: ", e.targetName] }),
		/* @__PURE__ */ s("div", {
			style: {
				display: "flex",
				gap: 8,
				flexWrap: "wrap",
				margin: "4px 0 8px"
			},
			children: [
				/* @__PURE__ */ s(p, {
					tone: e.counts.death > 0 ? "red" : "green",
					children: [
						e.counts.death,
						" death cause",
						e.counts.death === 1 ? "" : "s"
					]
				}),
				/* @__PURE__ */ s(p, {
					tone: m[e.verdict] ?? "gray",
					children: ["Verdict: ", e.verdict]
				}),
				/* @__PURE__ */ s(p, {
					tone: t.tone,
					children: ["Treatment: ", t.label]
				})
			]
		}),
		/* @__PURE__ */ o("p", {
			className: "text-sm text-muted",
			children: e.meta.join(" · ")
		})
	] });
}
function C({ d: e }) {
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
	return /* @__PURE__ */ s("div", {
		style: v,
		children: [/* @__PURE__ */ s(n, { children: [
			/* @__PURE__ */ o(r, { children: "Findings" }),
			t.map(([e, t, n]) => /* @__PURE__ */ s("p", {
				className: "text-sm",
				style: {
					display: "flex",
					justifyContent: "space-between"
				},
				children: [/* @__PURE__ */ o(p, {
					tone: n,
					children: e
				}), /* @__PURE__ */ o("strong", { children: t })]
			}, e)),
			/* @__PURE__ */ s("p", {
				className: "text-sm text-muted",
				children: ["Duplicates excluded from scores: ", e.excluded]
			})
		] }), /* @__PURE__ */ s(n, { children: [
			/* @__PURE__ */ o(r, { children: "Verdict" }),
			/* @__PURE__ */ o("p", {
				className: "text-sm",
				children: /* @__PURE__ */ o(p, {
					tone: m[e.verdict] ?? "gray",
					children: e.verdict
				})
			}),
			e.migrationDifficulty && /* @__PURE__ */ s("p", {
				className: "text-sm",
				children: [
					"Migration difficulty:",
					" ",
					/* @__PURE__ */ o(p, {
						tone: "gray",
						children: e.migrationDifficulty
					})
				]
			})
		] })]
	});
}
function w({ value: e }) {
	if (e == null) return /* @__PURE__ */ o("div", {
		className: "text-sm text-muted",
		children: e === null ? d : "— (not re-measured)"
	});
	let t = f[g(e)];
	return /* @__PURE__ */ s("div", {
		style: {
			display: "flex",
			alignItems: "center",
			gap: 8
		},
		role: "img",
		"aria-label": `${e} out of 100`,
		children: [/* @__PURE__ */ o("div", {
			style: {
				flex: 1,
				height: 8,
				borderRadius: 4,
				background: "rgba(255,255,255,.1)",
				overflow: "hidden"
			},
			children: /* @__PURE__ */ o("div", { style: {
				width: `${Math.max(0, Math.min(100, e))}%`,
				height: "100%",
				background: t.fg
			} })
		}), /* @__PURE__ */ o("strong", {
			className: "text-sm",
			style: {
				minWidth: 28,
				textAlign: "right"
			},
			children: e
		})]
	});
}
function T({ d: e, approved: t }) {
	let i = t ? e.treatment?.after.scores : void 0;
	return /* @__PURE__ */ o("div", {
		style: v,
		children: l.map((t) => /* @__PURE__ */ s(n, { children: [
			/* @__PURE__ */ o(r, { children: u[t] }),
			/* @__PURE__ */ o("div", {
				className: "text-xs text-muted",
				children: "Before"
			}),
			/* @__PURE__ */ o(w, { value: e.scores[t] }),
			i && /* @__PURE__ */ s(a, { children: [/* @__PURE__ */ o("div", {
				className: "text-xs text-muted",
				style: { marginTop: 8 },
				children: "After"
			}), /* @__PURE__ */ o(w, { value: t in i ? i[t] : void 0 })] })
		] }, t))
	});
}
function E({ label: e, before: t, after: n }) {
	let r = t !== n;
	return /* @__PURE__ */ s("div", {
		style: {
			display: "grid",
			gridTemplateColumns: "1fr 1fr 1fr",
			gap: 8,
			padding: "6px 0",
			borderBottom: "1px solid rgba(255,255,255,.08)",
			alignItems: "center"
		},
		children: [
			/* @__PURE__ */ o("span", {
				className: "text-sm text-muted",
				children: e
			}),
			/* @__PURE__ */ o("span", {
				className: "text-sm",
				children: t
			}),
			/* @__PURE__ */ s("span", {
				className: "text-sm",
				style: {
					fontWeight: 600,
					color: r ? f.green.fg : void 0
				},
				children: [n, r ? "" : " (unchanged)"]
			})
		]
	});
}
function D({ d: e }) {
	let t = e.treatment;
	if (!t) return null;
	let i = t.after;
	return /* @__PURE__ */ s(n, { children: [
		/* @__PURE__ */ s(r, { children: [
			"Before vs After (measured on a copy, demo display)",
			" ",
			/* @__PURE__ */ o(p, {
				tone: t.revival.verified ? "green" : "gray",
				children: t.revival.verified ? "Revival verified" : "NOT verified"
			})
		] }),
		/* @__PURE__ */ s("div", {
			style: {
				display: "grid",
				gridTemplateColumns: "1fr 1fr 1fr",
				gap: 8,
				paddingBottom: 4,
				borderBottom: "1px solid rgba(255,255,255,.2)"
			},
			children: [
				/* @__PURE__ */ o("span", {
					className: "text-xs text-muted",
					children: "Metric"
				}),
				/* @__PURE__ */ o("span", {
					className: "text-xs text-muted",
					children: "Before"
				}),
				/* @__PURE__ */ o("span", {
					className: "text-xs text-muted",
					children: "After"
				})
			]
		}),
		/* @__PURE__ */ o(E, {
			label: "Build exit code",
			before: String(i.build.before),
			after: String(i.build.after)
		}),
		/* @__PURE__ */ o(E, {
			label: "Test exit code",
			before: String(i.test.before),
			after: String(i.test.after)
		}),
		/* @__PURE__ */ o(E, {
			label: "Conventions score",
			before: h(e.scores.conventions),
			after: h(i.scores.conventions)
		}),
		/* @__PURE__ */ o(E, {
			label: "Verdict",
			before: e.verdict,
			after: i.verdict
		}),
		/* @__PURE__ */ o(E, {
			label: "Death causes",
			before: String(e.counts.death),
			after: String(i.deathCount)
		}),
		/* @__PURE__ */ o("p", {
			className: "text-sm text-muted",
			style: { marginTop: 10 },
			children: t.revival.note
		})
	] });
}
function O({ d: e, approved: r, setApproved: i }) {
	let a = e.treatment;
	if (!a) return /* @__PURE__ */ o(n, { children: /* @__PURE__ */ o("p", {
		className: "text-sm text-muted",
		children: "No treatment has been proposed for this target. Nothing can be approved or applied."
	}) });
	let c = a.proposals.every((e) => r[e.id]);
	return /* @__PURE__ */ s(n, { children: [a.proposals.map((e) => /* @__PURE__ */ s("div", {
		style: {
			display: "flex",
			alignItems: "center",
			gap: 12
		},
		className: "mb-2",
		children: [/* @__PURE__ */ s("div", {
			style: { flex: 1 },
			children: [/* @__PURE__ */ s("p", {
				className: "text-sm",
				children: [
					/* @__PURE__ */ o("strong", { children: e.id }),
					" ",
					e.name
				]
			}), /* @__PURE__ */ o("p", {
				className: "text-sm text-muted",
				children: e.detail
			})]
		}), r[e.id] ? /* @__PURE__ */ o(p, {
			tone: "green",
			children: "Approved (demo display)"
		}) : /* @__PURE__ */ o(t, {
			onClick: () => i((t) => ({
				...t,
				[e.id]: !0
			})),
			children: "Approve"
		})]
	}, e.id)), !c && /* @__PURE__ */ o("p", {
		className: "text-sm text-muted",
		children: "Approve all proposals to show the measured Before/After below. (Local state only; no Gateway call.)"
	})] });
}
function k({ d: e, allApproved: t }) {
	return e.treatment ? t ? /* @__PURE__ */ o(D, { d: e }) : /* @__PURE__ */ o(n, { children: /* @__PURE__ */ o("p", {
		className: "text-sm text-muted",
		children: "Pending: the comparison is shown once every proposal is approved."
	}) }) : /* @__PURE__ */ o(n, { children: /* @__PURE__ */ o("p", {
		className: "text-sm text-muted",
		children: "Not treated, so there is nothing to compare yet."
	}) });
}
function A() {
	let [l, u] = e(c[0].id), [d, f] = e({}), p = c.find((e) => e.id === l) ?? c[0], m = p.treatment ? p.treatment.proposals.every((e) => d[`${p.id}:${e.id}`]) : !1, h = Object.fromEntries(Object.entries(d).filter(([e]) => e.startsWith(`${p.id}:`)).map(([e]) => [e.slice(p.id.length + 1), !0]));
	return /* @__PURE__ */ s(a, { children: [/* @__PURE__ */ o(i, {
		title: "AI-DLC Wall Doctor",
		subtitle: "Diagnoses why a Kiro project died, needs your approval before treating a copy, and proves the result with measured Before/After."
	}), /* @__PURE__ */ s("div", {
		className: "px-6 pb-8 overflow-y-auto flex-1 min-h-0",
		children: [
			/* @__PURE__ */ o(b, {}),
			/* @__PURE__ */ o(_, {
				title: "1. What is this patient?",
				hint: "Which project you are looking at and its current state. Pick a target."
			}),
			/* @__PURE__ */ o("div", {
				className: "flex gap-2 mb-4",
				role: "tablist",
				children: c.map((e) => /* @__PURE__ */ o(t, {
					onClick: () => u(e.id),
					disabled: e.id === l,
					children: e.tabLabel
				}, e.id))
			}),
			/* @__PURE__ */ o(S, { d: p }),
			/* @__PURE__ */ s("p", {
				className: "text-xs text-muted mt-2",
				"data-testid": "measurement",
				children: [
					"Measured: ",
					p.measurement.generatedAt,
					" · engine commit",
					" ",
					p.measurement.engineCommit,
					" · target commit",
					" ",
					p.measurement.targetCommit
				]
			}),
			/* @__PURE__ */ o(_, {
				title: "2. Why did it die?",
				hint: "Findings by severity: death causes are the strongest evidence of why work stalled, signs are weaker hints."
			}),
			/* @__PURE__ */ o(C, { d: p }),
			p.notes && /* @__PURE__ */ o("div", {
				className: "mt-4",
				children: /* @__PURE__ */ s(n, { children: [/* @__PURE__ */ o(r, { children: "Notes" }), p.notes.map((e) => /* @__PURE__ */ s("p", {
					className: "text-sm",
					children: ["⚠ ", e]
				}, e))] })
			}),
			/* @__PURE__ */ o(_, {
				title: "3. How strong is the harness?",
				hint: "Measured maturity on five axes, 0–100 (higher is healthier). Axes with no material are excluded, not scored zero. Use this to decide whether reviving is worth the investment."
			}),
			/* @__PURE__ */ o(T, {
				d: p,
				approved: m
			}),
			/* @__PURE__ */ o(_, {
				title: "4. What can be done?",
				hint: "Proposed fixes. They run on a copy only, and nothing happens until a human approves each one."
			}),
			/* @__PURE__ */ o(O, {
				d: p,
				approved: h,
				setApproved: (e) => f((t) => {
					let n = e(h);
					return {
						...Object.fromEntries(Object.entries(t).filter(([e]) => !e.startsWith(`${p.id}:`))),
						...Object.fromEntries(Object.entries(n).map(([e, t]) => [`${p.id}:${e}`, t]))
					};
				})
			}),
			/* @__PURE__ */ o(_, {
				title: "5. Did the treatment work?",
				hint: "Measured Before/After on the copy, with an honest verified / NOT verified verdict."
			}),
			/* @__PURE__ */ o(k, {
				d: p,
				allApproved: m
			})
		]
	})] });
}
export { A as default };
