import { useState as e } from "react";
import { Btn as t, PageHeader as n } from "@kirocrew/app-sdk/ui";
import { Fragment as r, jsx as i, jsxs as a } from "react/jsx-runtime";
// ui/src/data/dashboard-data.ts
var o = [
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
], s = [
	"conventions",
	"requirements",
	"harness",
	"testFoundation",
	"review"
], c = {
	conventions: "Conventions",
	requirements: "Requirements",
	harness: "Harness",
	testFoundation: "Test foundation",
	review: "Review"
}, l = "no material (excluded)", u = "#818cf8", d = "#111114", f = "rgba(255,255,255,.08)", p = "#ededef", m = "#8b8b94", h = "Inter, ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif", g = {
	green: {
		fg: "#4ade80",
		bg: "rgba(74,222,128,.10)",
		border: "rgba(74,222,128,.35)"
	},
	gray: {
		fg: "#a1a1aa",
		bg: "rgba(161,161,170,.10)",
		border: "rgba(161,161,170,.30)"
	},
	red: {
		fg: "#f87171",
		bg: "rgba(248,113,113,.10)",
		border: "rgba(248,113,113,.35)"
	},
	yellow: {
		fg: "#facc15",
		bg: "rgba(250,204,21,.10)",
		border: "rgba(250,204,21,.35)"
	},
	slate: {
		fg: "#94a3b8",
		bg: "rgba(148,163,184,.10)",
		border: "rgba(148,163,184,.30)"
	}
}, _ = {
	green: "linear-gradient(90deg,#16a34a,#4ade80)",
	yellow: "linear-gradient(90deg,#ca8a04,#facc15)",
	red: "linear-gradient(90deg,#dc2626,#f87171)"
}, v = `
.wd-root{font-family:${h};color:${p};-webkit-font-smoothing:antialiased;
  background:radial-gradient(900px 360px at 12% -80px,rgba(129,140,248,.14),transparent 70%),#09090b;
  min-height:100%;}
.wd-card{background:${d};border:1px solid ${f};border-radius:14px;padding:18px;
  box-shadow:0 1px 0 rgba(255,255,255,.04) inset,0 8px 24px rgba(0,0,0,.35);
  transition:border-color .15s ease,transform .15s ease;}
.wd-card:hover{border-color:rgba(255,255,255,.16);}
.wd-num{font-variant-numeric:tabular-nums;letter-spacing:-.02em;}
.wd-step{position:relative;}
@media (prefers-reduced-motion:reduce){.wd-card{transition:none;}}
`;
function y({ tone: e, children: t }) {
	let n = g[e];
	return /* @__PURE__ */ a("span", {
		style: {
			display: "inline-flex",
			alignItems: "center",
			gap: 6,
			padding: "3px 10px",
			borderRadius: 999,
			border: `1px solid ${n.border}`,
			background: n.bg,
			color: n.fg,
			fontSize: 12,
			fontWeight: 600,
			lineHeight: 1.4,
			whiteSpace: "nowrap"
		},
		children: [/* @__PURE__ */ i("span", { style: {
			width: 6,
			height: 6,
			borderRadius: 999,
			background: n.fg
		} }), t]
	});
}
function b({ children: e, style: t }) {
	return /* @__PURE__ */ i("div", {
		className: "wd-card",
		style: t,
		children: e
	});
}
function x({ children: e }) {
	return /* @__PURE__ */ i("div", {
		style: {
			fontSize: 11,
			fontWeight: 600,
			letterSpacing: ".06em",
			textTransform: "uppercase",
			color: m,
			marginBottom: 8
		},
		children: e
	});
}
function S({ children: e }) {
	return /* @__PURE__ */ i("p", {
		style: {
			fontSize: 13,
			lineHeight: 1.5,
			color: m,
			margin: "6px 0 0"
		},
		children: e
	});
}
var C = {
	ready: "green",
	"partial adoption": "yellow",
	"too early": "red",
	"cannot judge": "gray"
};
function w(e) {
	return e === void 0 ? "—" : e === null ? l : String(e);
}
function T(e) {
	return e >= 70 ? "green" : e >= 40 ? "yellow" : "red";
}
function E({ n: e, question: t, hint: n }) {
	return /* @__PURE__ */ a("div", {
		style: {
			margin: "44px 0 16px",
			display: "flex",
			gap: 12
		},
		children: [/* @__PURE__ */ i("div", {
			"aria-hidden": !0,
			style: {
				flex: "none",
				width: 26,
				height: 26,
				borderRadius: 8,
				background: "rgba(129,140,248,.14)",
				border: "1px solid rgba(129,140,248,.4)",
				color: u,
				fontSize: 13,
				fontWeight: 700,
				display: "grid",
				placeItems: "center"
			},
			children: e
		}), /* @__PURE__ */ a("div", { children: [/* @__PURE__ */ i("h2", {
			style: {
				fontSize: 20,
				fontWeight: 650,
				letterSpacing: "-.02em",
				margin: 0,
				lineHeight: 1.25
			},
			children: t
		}), /* @__PURE__ */ i(S, { children: n })] })]
	});
}
var D = {
	display: "grid",
	gap: 16,
	gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))"
}, O = {
	search: "M11 19a8 8 0 1 1 5.3-14M21 21l-4.3-4.3",
	check: "M20 6 9 17l-5-5",
	copy: "M9 9h11v11H9zM5 15V5a1 1 0 0 1 1-1h10",
	chart: "M4 20V10M10 20V4M16 20v-7M22 20H2"
};
function k({ name: e }) {
	return /* @__PURE__ */ i("svg", {
		width: "18",
		height: "18",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		"aria-hidden": !0,
		children: /* @__PURE__ */ i("path", { d: O[e] })
	});
}
var A = [
	[
		"search",
		"Diagnose",
		"Find why the project died, read-only."
	],
	[
		"check",
		"Approve",
		"A human approves each treatment."
	],
	[
		"copy",
		"Treat a copy",
		"Fixes touch a copy, never the original."
	],
	[
		"chart",
		"Prove",
		"Measured Before/After shows if it revived."
	]
];
function j() {
	return /* @__PURE__ */ a("div", {
		style: { padding: "8px 0 4px" },
		children: [
			/* @__PURE__ */ a("div", {
				style: {
					fontSize: 28,
					fontWeight: 700,
					letterSpacing: "-.03em",
					lineHeight: 1.2,
					maxWidth: 720
				},
				children: [
					"Find out why your Kiro project died.",
					" ",
					/* @__PURE__ */ i("span", {
						style: { color: u },
						children: "Revive it only with your approval."
					})
				]
			}),
			/* @__PURE__ */ i(S, { children: "Diagnose the cause, approve the treatment, apply it to a copy, and check the result with measured Before/After." }),
			/* @__PURE__ */ i("div", {
				style: {
					...D,
					marginTop: 20
				},
				children: A.map(([e, t, n], r) => /* @__PURE__ */ a("div", {
					className: "wd-card wd-step",
					style: {
						padding: 14,
						display: "flex",
						gap: 12
					},
					children: [/* @__PURE__ */ i("div", {
						style: {
							flex: "none",
							width: 34,
							height: 34,
							borderRadius: 10,
							display: "grid",
							placeItems: "center",
							color: u,
							background: "rgba(129,140,248,.12)"
						},
						children: /* @__PURE__ */ i(k, { name: e })
					}), /* @__PURE__ */ a("div", { children: [
						/* @__PURE__ */ a("div", {
							style: {
								fontSize: 11,
								color: m,
								fontWeight: 600
							},
							children: ["STEP ", r + 1]
						}),
						/* @__PURE__ */ i("div", {
							style: {
								fontSize: 14,
								fontWeight: 600
							},
							children: t
						}),
						/* @__PURE__ */ i("div", {
							style: {
								fontSize: 12.5,
								color: m,
								lineHeight: 1.45
							},
							children: n
						})
					] })]
				}, t))
			})
		]
	});
}
function M(e) {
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
function N({ d: e }) {
	let t = M(e);
	return /* @__PURE__ */ a(b, { children: [
		/* @__PURE__ */ i("div", {
			style: {
				fontSize: 22,
				fontWeight: 650,
				letterSpacing: "-.02em"
			},
			children: e.targetName
		}),
		/* @__PURE__ */ a("div", {
			style: {
				display: "flex",
				gap: 8,
				flexWrap: "wrap",
				margin: "12px 0 10px"
			},
			children: [
				/* @__PURE__ */ a(y, {
					tone: e.counts.death > 0 ? "red" : "green",
					children: [
						e.counts.death,
						" death cause",
						e.counts.death === 1 ? "" : "s"
					]
				}),
				/* @__PURE__ */ a(y, {
					tone: C[e.verdict] ?? "gray",
					children: ["Verdict: ", e.verdict]
				}),
				/* @__PURE__ */ a(y, {
					tone: t.tone,
					children: ["Treatment: ", t.label]
				})
			]
		}),
		/* @__PURE__ */ i(S, { children: e.meta.join(" · ") })
	] });
}
function P({ d: e }) {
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
			"slate"
		],
		[
			"No material",
			e.counts.noMaterial,
			"gray"
		]
	];
	return /* @__PURE__ */ a("div", {
		style: D,
		children: [/* @__PURE__ */ a(b, { children: [
			/* @__PURE__ */ i(x, { children: "Findings" }),
			t.map(([e, t, n]) => /* @__PURE__ */ a("div", {
				style: {
					display: "flex",
					justifyContent: "space-between",
					alignItems: "center",
					padding: "6px 0"
				},
				children: [/* @__PURE__ */ i(y, {
					tone: n,
					children: e
				}), /* @__PURE__ */ i("span", {
					className: "wd-num",
					style: {
						fontSize: 22,
						fontWeight: 700
					},
					children: t
				})]
			}, e)),
			/* @__PURE__ */ a(S, { children: ["Duplicates excluded from scores: ", e.excluded] })
		] }), /* @__PURE__ */ a(b, { children: [
			/* @__PURE__ */ i(x, { children: "Verdict" }),
			/* @__PURE__ */ i("div", {
				style: { margin: "4px 0 12px" },
				children: /* @__PURE__ */ i(y, {
					tone: C[e.verdict] ?? "gray",
					children: e.verdict
				})
			}),
			e.migrationDifficulty && /* @__PURE__ */ a("div", {
				style: {
					fontSize: 13,
					color: m
				},
				children: [
					"Migration difficulty",
					" ",
					/* @__PURE__ */ i(y, {
						tone: "slate",
						children: e.migrationDifficulty
					})
				]
			})
		] })]
	});
}
function F({ value: e }) {
	if (e == null) return /* @__PURE__ */ i("div", {
		style: {
			fontSize: 13,
			color: m
		},
		children: e === null ? l : "— (not re-measured)"
	});
	let t = Math.max(0, Math.min(100, e)), n = T(e);
	return /* @__PURE__ */ a("div", {
		style: {
			display: "flex",
			alignItems: "center",
			gap: 12
		},
		role: "img",
		"aria-label": `${e} out of 100`,
		children: [/* @__PURE__ */ i("span", {
			className: "wd-num",
			style: {
				fontSize: 30,
				fontWeight: 700,
				minWidth: 52,
				color: g[n].fg
			},
			children: e
		}), /* @__PURE__ */ i("div", {
			style: {
				flex: 1,
				height: 8,
				borderRadius: 999,
				background: "rgba(255,255,255,.07)",
				boxShadow: "inset 0 1px 2px rgba(0,0,0,.5)",
				overflow: "hidden"
			},
			children: /* @__PURE__ */ i("div", { style: {
				width: `${t}%`,
				height: "100%",
				borderRadius: 999,
				background: _[n],
				boxShadow: `0 0 10px ${g[n].border}`
			} })
		})]
	});
}
function I({ d: e, approved: t }) {
	let n = t ? e.treatment?.after.scores : void 0;
	return /* @__PURE__ */ i("div", {
		style: D,
		children: s.map((t) => /* @__PURE__ */ a(b, { children: [
			/* @__PURE__ */ i(x, { children: c[t] }),
			/* @__PURE__ */ i("div", {
				style: {
					fontSize: 11,
					color: m,
					marginBottom: 4
				},
				children: "Before"
			}),
			/* @__PURE__ */ i(F, { value: e.scores[t] }),
			n && /* @__PURE__ */ a(r, { children: [/* @__PURE__ */ i("div", {
				style: {
					fontSize: 11,
					color: m,
					margin: "12px 0 4px"
				},
				children: "After"
			}), /* @__PURE__ */ i(F, { value: t in n ? n[t] : void 0 })] })
		] }, t))
	});
}
function L({ label: e, before: t, after: n }) {
	let r = t !== n;
	return /* @__PURE__ */ a("div", {
		style: {
			display: "grid",
			gridTemplateColumns: "1.2fr 1fr 1fr",
			gap: 12,
			padding: "12px 0",
			borderTop: `1px solid ${f}`,
			alignItems: "center"
		},
		children: [
			/* @__PURE__ */ i("span", {
				style: {
					fontSize: 13,
					color: m
				},
				children: e
			}),
			/* @__PURE__ */ i("span", {
				className: "wd-num",
				style: {
					fontSize: 18,
					color: m
				},
				children: t
			}),
			/* @__PURE__ */ a("span", {
				className: "wd-num",
				style: {
					fontSize: 18,
					fontWeight: 700,
					color: r ? g.green.fg : p
				},
				children: [
					r ? "→ " : "",
					n,
					r ? "" : " (unchanged)"
				]
			})
		]
	});
}
function R({ d: e }) {
	let t = e.treatment;
	if (!t) return null;
	let n = t.after, r = t.revival.verified;
	return /* @__PURE__ */ a(b, {
		style: { borderColor: r ? g.green.border : g.gray.border },
		children: [
			/* @__PURE__ */ a("div", {
				style: {
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
					flexWrap: "wrap",
					gap: 8,
					marginBottom: 14
				},
				children: [/* @__PURE__ */ i(x, { children: "Before vs After · measured on a copy (demo display)" }), /* @__PURE__ */ i(y, {
					tone: r ? "green" : "gray",
					children: r ? "Revival verified" : "NOT verified"
				})]
			}),
			/* @__PURE__ */ a("div", {
				style: {
					display: "grid",
					gridTemplateColumns: "1.2fr 1fr 1fr",
					gap: 12,
					paddingBottom: 8
				},
				children: [
					/* @__PURE__ */ i("span", {
						style: {
							fontSize: 11,
							color: m
						},
						children: "METRIC"
					}),
					/* @__PURE__ */ i("span", {
						style: {
							fontSize: 11,
							color: m
						},
						children: "BEFORE"
					}),
					/* @__PURE__ */ i("span", {
						style: {
							fontSize: 11,
							color: m
						},
						children: "AFTER"
					})
				]
			}),
			/* @__PURE__ */ i(L, {
				label: "Build exit code",
				before: String(n.build.before),
				after: String(n.build.after)
			}),
			/* @__PURE__ */ i(L, {
				label: "Test exit code",
				before: String(n.test.before),
				after: String(n.test.after)
			}),
			/* @__PURE__ */ i(L, {
				label: "Conventions score",
				before: w(e.scores.conventions),
				after: w(n.scores.conventions)
			}),
			/* @__PURE__ */ i(L, {
				label: "Verdict",
				before: e.verdict,
				after: n.verdict
			}),
			/* @__PURE__ */ i(L, {
				label: "Death causes",
				before: String(e.counts.death),
				after: String(n.deathCount)
			}),
			/* @__PURE__ */ i(S, { children: t.revival.note })
		]
	});
}
function z({ d: e, approved: n, setApproved: r }) {
	let o = e.treatment;
	if (!o) return /* @__PURE__ */ i(b, { children: /* @__PURE__ */ i(S, { children: "No treatment has been proposed for this target. Nothing can be approved or applied." }) });
	let s = o.proposals.every((e) => n[e.id]);
	return /* @__PURE__ */ a(b, { children: [o.proposals.map((e, o) => /* @__PURE__ */ a("div", {
		style: {
			display: "flex",
			alignItems: "center",
			gap: 16,
			padding: "12px 0",
			borderTop: o === 0 ? "none" : `1px solid ${f}`
		},
		children: [/* @__PURE__ */ a("div", {
			style: { flex: 1 },
			children: [/* @__PURE__ */ a("div", {
				style: {
					fontSize: 14,
					fontWeight: 600
				},
				children: [
					/* @__PURE__ */ i("span", {
						style: { color: u },
						children: e.id
					}),
					" ",
					e.name
				]
			}), /* @__PURE__ */ i(S, { children: e.detail })]
		}), n[e.id] ? /* @__PURE__ */ i(y, {
			tone: "green",
			children: "Approved (demo display)"
		}) : /* @__PURE__ */ i(t, {
			onClick: () => r((t) => ({
				...t,
				[e.id]: !0
			})),
			children: "Approve"
		})]
	}, e.id)), !s && /* @__PURE__ */ i(S, { children: "Approve all proposals to show the measured Before/After below. (Local state only; no Gateway call.)" })] });
}
function B({ d: e, allApproved: t }) {
	return e.treatment ? t ? /* @__PURE__ */ i(R, { d: e }) : /* @__PURE__ */ a(b, { children: [/* @__PURE__ */ i(y, {
		tone: "gray",
		children: "Pending"
	}), /* @__PURE__ */ i(S, { children: "The comparison is shown once every proposal is approved." })] }) : /* @__PURE__ */ i(b, { children: /* @__PURE__ */ i(S, { children: "Not treated, so there is nothing to compare yet." }) });
}
function V() {
	let [s, c] = e(o[0].id), [l, u] = e({}), d = o.find((e) => e.id === s) ?? o[0], f = d.treatment ? d.treatment.proposals.every((e) => l[`${d.id}:${e.id}`]) : !1, p = Object.fromEntries(Object.entries(l).filter(([e]) => e.startsWith(`${d.id}:`)).map(([e]) => [e.slice(d.id.length + 1), !0]));
	return /* @__PURE__ */ a(r, { children: [/* @__PURE__ */ i(n, {
		title: "AI-DLC Wall Doctor",
		subtitle: "Diagnose why a Kiro project died, approve the treatment, prove the revival."
	}), /* @__PURE__ */ a("div", {
		className: "px-6 pb-8 overflow-y-auto flex-1 min-h-0",
		children: [/* @__PURE__ */ i("style", { children: v }), /* @__PURE__ */ a("div", {
			className: "wd-root",
			style: {
				padding: "24px 20px 48px",
				borderRadius: 16
			},
			children: [
				/* @__PURE__ */ i(j, {}),
				/* @__PURE__ */ i(E, {
					n: 1,
					question: "What is this patient?",
					hint: "Which project you are looking at and its current state. Pick a target."
				}),
				/* @__PURE__ */ i("div", {
					style: {
						display: "flex",
						gap: 8,
						flexWrap: "wrap",
						marginBottom: 16
					},
					role: "tablist",
					children: o.map((e) => /* @__PURE__ */ i(t, {
						onClick: () => c(e.id),
						disabled: e.id === s,
						children: e.tabLabel
					}, e.id))
				}),
				/* @__PURE__ */ i(N, { d }),
				/* @__PURE__ */ a("p", {
					style: {
						fontSize: 12,
						color: m,
						margin: "10px 2px 0"
					},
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
				/* @__PURE__ */ i(E, {
					n: 2,
					question: "Why did it die?",
					hint: "Findings by severity: death causes are the strongest evidence of why work stalled, signs are weaker hints."
				}),
				/* @__PURE__ */ i(P, { d }),
				d.notes && /* @__PURE__ */ i("div", {
					style: { marginTop: 16 },
					children: /* @__PURE__ */ a(b, { children: [/* @__PURE__ */ i(x, { children: "Notes" }), d.notes.map((e) => /* @__PURE__ */ a("p", {
						style: {
							fontSize: 13,
							lineHeight: 1.5,
							margin: "4px 0"
						},
						children: ["⚠ ", e]
					}, e))] })
				}),
				/* @__PURE__ */ i(E, {
					n: 3,
					question: "How strong is the harness?",
					hint: "Measured maturity on five axes, 0–100 (higher is healthier). Axes with no material are excluded, not scored zero. Use this to decide whether reviving is worth the investment."
				}),
				/* @__PURE__ */ i(I, {
					d,
					approved: f
				}),
				/* @__PURE__ */ i(E, {
					n: 4,
					question: "What can be done?",
					hint: "Proposed fixes. They run on a copy only, and nothing happens until a human approves each one."
				}),
				/* @__PURE__ */ i(z, {
					d,
					approved: p,
					setApproved: (e) => u((t) => {
						let n = e(p);
						return {
							...Object.fromEntries(Object.entries(t).filter(([e]) => !e.startsWith(`${d.id}:`))),
							...Object.fromEntries(Object.entries(n).map(([e, t]) => [`${d.id}:${e}`, t]))
						};
					})
				}),
				/* @__PURE__ */ i(E, {
					n: 5,
					question: "Did the treatment work?",
					hint: "Measured Before/After on the copy, with an honest verified / NOT verified verdict."
				}),
				/* @__PURE__ */ i(B, {
					d,
					allApproved: f
				})
			]
		})]
	})] });
}
export { V as default };
