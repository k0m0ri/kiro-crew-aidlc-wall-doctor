import { Badge as e, Btn as t, Card as n, CardTitle as r, PageHeader as i } from "@kirocrew/app-sdk/ui";
import { Fragment as a, jsx as o, jsxs as s } from "react/jsx-runtime";
// ui/src/App.tsx
var c = "<target-repo>", l = [
	"Requirements",
	"Conventions",
	"Harness"
];
function u() {}
function d() {}
function f() {
	return /* @__PURE__ */ s(a, { children: [/* @__PURE__ */ o(i, {
		title: "AI-DLC Wall Doctor",
		subtitle: `Target repo: ${c}`
	}), /* @__PURE__ */ s("div", {
		className: "px-6 pb-8 overflow-y-auto flex-1 min-h-0",
		children: [
			/* @__PURE__ */ o("div", {
				className: "grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(240px,1fr))] mb-6",
				children: l.map((e) => /* @__PURE__ */ s(n, { children: [/* @__PURE__ */ o(r, { children: e }), /* @__PURE__ */ o("p", {
					className: "text-sm text-muted",
					children: "No diagnosis yet."
				})] }, e))
			}),
			/* @__PURE__ */ s(n, { children: [
				/* @__PURE__ */ o(r, { children: "Harness evaluation" }),
				/* @__PURE__ */ o("p", {
					className: "text-sm text-muted",
					children: "Per-axis scores: not evaluated yet."
				}),
				/* @__PURE__ */ s("p", {
					className: "text-sm text-muted",
					children: ["Adoption verdict: ", /* @__PURE__ */ o(e, { children: "pending" })]
				})
			] }),
			/* @__PURE__ */ s("div", {
				className: "flex gap-2 mt-6",
				children: [/* @__PURE__ */ o(t, {
					onClick: u,
					disabled: !0,
					children: "Approve"
				}), /* @__PURE__ */ o(t, {
					onClick: d,
					disabled: !0,
					children: "Reject"
				})]
			})
		]
	})] });
}
export { f as default };
