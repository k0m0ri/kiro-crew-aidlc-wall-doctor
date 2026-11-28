/**
 * YAML front matter of Markdown agent definitions (Issue #152).
 *
 * Kiro IDE 1.0 / CLI V3 accept an agent definition as a Markdown file whose
 * YAML front matter holds the configuration and whose body is the system
 * prompt. This module reads that front matter without a YAML dependency, with
 * a conservative subset parser. It has three outcomes, and the difference
 * matters for the H1 check:
 *
 * - `ok`: the front matter parsed (block mappings and sequences, flow
 *   collections, plain / quoted / block scalars, comments);
 * - `invalid`: the text breaks a YAML rule for certain (unclosed front
 *   matter, a tab in the indentation, an unclosed quote or bracket, a line
 *   that is not `key: value` where a mapping entry must be, `key: a: b`, a
 *   plain scalar that starts with a reserved indicator such as `@`). Any
 *   YAML reader rejects these, so they are a defect of the target;
 * - `unsupported`: YAML this subset does not interpret (anchors, aliases,
 *   tags, complex or merge keys, directives, duplicate keys, a `...`
 *   document end). Whether Kiro reads such a file cannot be told here, so it
 *   is a tool-side unknown and never reported as a defect.
 *
 * Pure: works on text only.
 */

export type FrontmatterResult =
  | { kind: "none" }
  | { kind: "ok"; value: unknown }
  | { kind: "invalid"; reason: string; line: number }
  | { kind: "unsupported"; reason: string; line: number };

export type YamlResult =
  | { ok: true; value: unknown }
  | {
      ok: false;
      kind: "invalid" | "unsupported";
      reason: string;
      line: number;
    };

const FENCE_RE = /^---[ \t]*$/;
const DOC_END_RE = /^\.\.\.[ \t]*$/;

/** True when the text opens with a front matter fence (`---` on line 1). */
export function hasFrontmatterFence(text: string): boolean {
  return FENCE_RE.test(text.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] ?? "");
}

/** Reads the front matter of a Markdown file (line numbers are 1-based in the file). */
export function parseFrontmatter(text: string): FrontmatterResult {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  if (!FENCE_RE.test(lines[0] ?? "")) return { kind: "none" };
  let close = -1;
  for (let i = 1; i < lines.length; i++) {
    if (FENCE_RE.test(lines[i] ?? "")) {
      close = i;
      break;
    }
  }
  const docEnd = lines.findIndex((l, i) => i > 0 && DOC_END_RE.test(l));
  if (docEnd > 0 && (close === -1 || docEnd < close))
    return {
      kind: "unsupported",
      reason:
        "front matter が `...`（YAML の文書終端）で区切られている（Kiro が `---` 以外の閉じを受け付けるかは未確認）",
      line: docEnd + 1,
    };
  if (close === -1)
    return {
      kind: "invalid",
      reason: "front matter の閉じ（`---` の行）が無い",
      line: 1,
    };
  const r = parseYamlSubset(lines.slice(1, close).join("\n"), 2);
  return r.ok
    ? { kind: "ok", value: r.value }
    : { kind: r.kind, reason: r.reason, line: r.line };
}

class YamlStop extends Error {
  readonly kind: "invalid" | "unsupported";
  readonly reason: string;
  readonly line: number;
  constructor(kind: "invalid" | "unsupported", reason: string, line: number) {
    super(reason);
    this.kind = kind;
    this.reason = reason;
    this.line = line;
  }
}

/** Parses one YAML document of the supported subset. `firstLine` numbers its first line. */
export function parseYamlSubset(src: string, firstLine = 1): YamlResult {
  try {
    return { ok: true, value: new Parser(src, firstLine).document() };
  } catch (e) {
    if (e instanceof YamlStop)
      return { ok: false, kind: e.kind, reason: e.reason, line: e.line };
    throw e;
  }
}

// ------------------------------------------------------------- scalars

const NULL_RE = /^(?:~|null|Null|NULL)$/;
const TRUE_RE = /^(?:true|True|TRUE)$/;
const FALSE_RE = /^(?:false|False|FALSE)$/;
const INT_RE = /^[-+]?(?:0|[1-9][0-9]*)$/;
const FLOAT_RE = /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)(?:[eE][-+]?[0-9]+)?$/;

/** YAML 1.2 core schema resolution of a plain scalar. */
function resolvePlain(s: string): unknown {
  if (s === "" || NULL_RE.test(s)) return null;
  if (TRUE_RE.test(s)) return true;
  if (FALSE_RE.test(s)) return false;
  if (INT_RE.test(s) || FLOAT_RE.test(s)) return Number(s);
  return s;
}

/** Index where a comment starts in a plain context (`#` after whitespace), or -1. */
function commentAt(s: string): number {
  for (let i = 0; i < s.length; i++)
    if (s[i] === "#" && (i === 0 || s[i - 1] === " " || s[i - 1] === "\t"))
      return i;
  return -1;
}

const stripComment = (s: string): string => {
  const c = commentAt(s);
  return (c < 0 ? s : s.slice(0, c)).trimEnd();
};

const isBlankOrComment = (s: string): boolean => {
  const t = s.trim();
  return t === "" || t.startsWith("#");
};

/** `: ` (or `:` at the end) inside a plain scalar: a mapping value where none is allowed. */
const hasMappingIndicator = (s: string): boolean => /:(?:[ \t]|$)/.test(s);

const DQ_ESCAPES: Record<string, string> = {
  "0": "\0",
  a: "\x07",
  b: "\b",
  t: "\t",
  "\t": "\t",
  n: "\n",
  v: "\v",
  f: "\f",
  r: "\r",
  e: "\x1b",
  " ": " ",
  '"': '"',
  "/": "/",
  "\\": "\\",
  N: "\x85",
  _: "\xa0",
  L: "\u2028",
  P: "\u2029",
};

/** Folds the line breaks of a multi-line quoted scalar (YAML flow folding). */
function foldQuoted(s: string): string {
  return s.replace(/[ \t]*\n((?:[ \t]*\n)*)[ \t]*/g, (_m, blanks: string) => {
    const n = (blanks.match(/\n/g) ?? []).length;
    return n === 0 ? " " : "\n".repeat(n);
  });
}

/**
 * A quoted scalar starting at s[0]. Returns its value and the index after
 * the closing quote, or undefined when the quote is not closed in s.
 */
function readQuoted(
  s: string,
  line: number,
): { value: string; end: number } | undefined {
  const q = s[0];
  let out = "";
  let i = 1;
  while (i < s.length) {
    const ch = s[i] as string;
    if (q === "'") {
      if (ch === "'") {
        if (s[i + 1] === "'") {
          out += "'";
          i += 2;
          continue;
        }
        return { value: foldQuoted(out), end: i + 1 };
      }
      out += ch;
      i++;
      continue;
    }
    if (ch === '"') return { value: foldQuoted(out), end: i + 1 };
    if (ch === "\\") {
      const e = s[i + 1];
      if (e === undefined) return undefined;
      if (e === "\n") {
        // Escaped line break: joined without a space.
        i += 2;
        while (s[i] === " " || s[i] === "\t") i++;
        continue;
      }
      const hex = { x: 2, u: 4, U: 8 }[e];
      if (hex !== undefined) {
        const h = s.slice(i + 2, i + 2 + hex);
        if (!new RegExp(`^[0-9a-fA-F]{${hex}}$`).test(h))
          throw new YamlStop(
            "invalid",
            `二重引用符の中のエスケープ \\${e} が不正`,
            line,
          );
        out += String.fromCodePoint(parseInt(h, 16));
        i += 2 + hex;
        continue;
      }
      const m = DQ_ESCAPES[e];
      if (m === undefined)
        throw new YamlStop(
          "invalid",
          `二重引用符の中に未定義のエスケープ \\${e} がある`,
          line,
        );
      out += m;
      i += 2;
      continue;
    }
    out += ch;
    i++;
  }
  return undefined;
}

// --------------------------------------------------------------- flow

const FLOW_INDICATORS = ",[]{}";

/** Recursive-descent reader of one flow collection (`[...]` / `{...}`), possibly multi-line. */
class FlowReader {
  i = 0;
  private readonly s: string;
  private readonly line: number;
  constructor(s: string, line: number) {
    this.s = s;
    this.line = line;
  }

  private lineAt(): number {
    return this.line + (this.s.slice(0, this.i).match(/\n/g) ?? []).length;
  }

  private stop(kind: "invalid" | "unsupported", reason: string): never {
    throw new YamlStop(kind, reason, this.lineAt());
  }

  /** Skips whitespace, line breaks and comments. */
  ws(): void {
    for (;;) {
      const ch = this.s[this.i];
      if (ch === " " || ch === "\t" || ch === "\n") {
        this.i++;
        continue;
      }
      if (
        ch === "#" &&
        (this.i === 0 || /[ \t\n]/.test(this.s[this.i - 1] ?? ""))
      ) {
        while (this.i < this.s.length && this.s[this.i] !== "\n") this.i++;
        continue;
      }
      return;
    }
  }

  /** Unexpected end of text: the caller may append the next line and retry. */
  private eof(): never {
    throw new FlowEof();
  }

  node(): unknown {
    this.ws();
    const ch = this.s[this.i];
    if (ch === undefined) this.eof();
    if (ch === "[") return this.seq();
    if (ch === "{") return this.map();
    if (ch === '"' || ch === "'") {
      const r = readQuoted(this.s.slice(this.i), this.lineAt());
      if (r === undefined) this.eof();
      this.i += r.end;
      return r.value;
    }
    return this.plain();
  }

  private plain(): unknown {
    const ch = this.s[this.i] as string;
    if (ch === "&" || ch === "*" || ch === "!")
      this.stop(
        "unsupported",
        "アンカー・エイリアス・タグ（& * !）はこのツールでは解釈しない",
      );
    if (ch === "@" || ch === "`")
      this.stop(
        "invalid",
        `プレーンスカラーが予約文字 ${ch} で始まっている（引用符が要る）`,
      );
    if (ch === "?" && /[ \t\n]/.test(this.s[this.i + 1] ?? " "))
      this.stop("unsupported", "複合キー（? ）はこのツールでは解釈しない");
    let j = this.i;
    while (j < this.s.length) {
      const c = this.s[j] as string;
      if (FLOW_INDICATORS.includes(c)) break;
      if (c === ":" && /[ \t\n,[\]{}]/.test(this.s[j + 1] ?? " ")) break;
      if (c === "#" && /[ \t\n]/.test(this.s[j - 1] ?? "")) break;
      j++;
    }
    const text = this.s
      .slice(this.i, j)
      .replace(/\s*\n\s*/g, " ")
      .trim();
    this.i = j;
    return resolvePlain(text);
  }

  private seq(): unknown[] {
    this.i++;
    const out: unknown[] = [];
    for (;;) {
      this.ws();
      const ch = this.s[this.i];
      if (ch === undefined) this.eof();
      if (ch === "]") {
        this.i++;
        return out;
      }
      out.push(this.node());
      this.ws();
      const after = this.s[this.i];
      if (after === undefined) this.eof();
      if (after === ":")
        this.stop(
          "unsupported",
          "フロー列の中の単一ペア（[a: b]）はこのツールでは解釈しない",
        );
      if (after === ",") {
        this.i++;
        continue;
      }
      if (after !== "]")
        this.stop("invalid", "フロー列（[...]）の要素の区切りが不正");
    }
  }

  private map(): Record<string, unknown> {
    this.i++;
    const out: Record<string, unknown> = {};
    for (;;) {
      this.ws();
      const ch = this.s[this.i];
      if (ch === undefined) this.eof();
      if (ch === "}") {
        this.i++;
        return out;
      }
      const k = this.node();
      if (typeof k === "object" && k !== null)
        this.stop(
          "unsupported",
          "コレクションをキーにした写像はこのツールでは解釈しない",
        );
      const key = String(k);
      if (Object.hasOwn(out, key))
        this.stop(
          "unsupported",
          `キー「${key}」が重複している（Kiro が拒否するか後勝ちにするかは未確認）`,
        );
      this.ws();
      let value: unknown = null;
      if (this.s[this.i] === ":") {
        this.i++;
        this.ws();
        const n = this.s[this.i];
        if (n === undefined) this.eof();
        if (n !== "," && n !== "}") value = this.node();
      }
      out[key] = value;
      this.ws();
      const after = this.s[this.i];
      if (after === undefined) this.eof();
      if (after === ",") {
        this.i++;
        continue;
      }
      if (after !== "}")
        this.stop("invalid", "フロー写像（{...}）の要素の区切りが不正");
    }
  }
}

class FlowEof extends Error {}

// -------------------------------------------------------------- block

interface Line {
  n: number;
  raw: string;
}

const indentOf = (raw: string): number => /^ */.exec(raw)?.[0].length ?? 0;

/** A block sequence entry: `-` followed by a space, a tab or the end of the line. */
const isSeqEntry = (c: string): boolean => c === "-" || /^-[ \t]/.test(c);

class Parser {
  private readonly lines: Line[];

  constructor(src: string, firstLine: number) {
    this.lines = src.split("\n").map((raw, i) => ({ n: firstLine + i, raw }));
  }

  private stop(
    kind: "invalid" | "unsupported",
    reason: string,
    i: number,
  ): never {
    throw new YamlStop(
      kind,
      reason,
      this.lines[i]?.n ?? this.lines.at(-1)?.n ?? 1,
    );
  }

  private blank(i: number): boolean {
    return isBlankOrComment(this.lines[i]?.raw ?? "");
  }

  private nextContent(i: number): number {
    while (i < this.lines.length && this.blank(i)) i++;
    return i;
  }

  private indent(i: number): number {
    const raw = this.lines[i]?.raw ?? "";
    const lead = /^[ \t]*/.exec(raw)?.[0] ?? "";
    if (lead.includes("\t"))
      this.stop(
        "invalid",
        "インデントにタブ文字が使われている（YAML はタブでインデントできない）",
        i,
      );
    return lead.length;
  }

  private content(i: number): string {
    return (this.lines[i]?.raw ?? "").trimStart();
  }

  document(): unknown {
    const first = this.nextContent(0);
    if (first >= this.lines.length) return null;
    for (let i = first; i < this.lines.length; i++)
      if (/^%/.test(this.lines[i]?.raw ?? ""))
        this.stop(
          "unsupported",
          "YAML ディレクティブ（%）はこのツールでは解釈しない",
          i,
        );
    const { value, next } = this.block(first, this.indent(first), -1);
    const rest = this.nextContent(next);
    if (rest < this.lines.length)
      this.stop(
        "invalid",
        this.indent(rest) > 0
          ? "インデントが不正（前の行の構造に収まらない）"
          : "「キー: 値」の形になっていない行がある",
        rest,
      );
    return value;
  }

  /** A node whose first line is i, written at `indent`, inside a parent at `parent`. */
  private block(
    i: number,
    indent: number,
    parent: number,
  ): { value: unknown; next: number } {
    const c = this.content(i);
    if (isSeqEntry(c)) return this.sequence(i, indent);
    if (this.entry(c, i) !== undefined) return this.mapping(i, indent);
    return this.scalarNode(c, i, parent);
  }

  /**
   * `key: rest` when the content is a block mapping entry, else undefined.
   * The key is plain or quoted; the colon must be followed by a space or
   * the end of the line.
   */
  private entry(
    c: string,
    i: number,
  ): { key: string; rest: string } | undefined {
    if (c.startsWith('"') || c.startsWith("'")) {
      const q = readQuoted(c, this.lines[i]?.n ?? 1);
      if (q === undefined) return undefined;
      const after = c.slice(q.end);
      const m = /^[ \t]*:(?:[ \t]+|$)/.exec(after);
      return m ? { key: q.value, rest: after.slice(m[0].length) } : undefined;
    }
    if (/^[[{]/.test(c)) return undefined;
    if (/^\?(?:[ \t]|$)/.test(c))
      this.stop("unsupported", "複合キー（? ）はこのツールでは解釈しない", i);
    const body = stripComment(c);
    const m = /:(?:[ \t]|$)/.exec(body);
    if (m === null) return undefined;
    const key = body.slice(0, m.index).trimEnd();
    if (key === "") return undefined;
    if (/^[&*!]/.test(key))
      this.stop(
        "unsupported",
        "アンカー・エイリアス・タグ（& * !）はこのツールでは解釈しない",
        i,
      );
    if (key === "<<")
      this.stop("unsupported", "マージキー（<<）はこのツールでは解釈しない", i);
    if (/^[@`]/.test(key))
      this.stop(
        "invalid",
        `キーが予約文字 ${key[0]} で始まっている（引用符が要る）`,
        i,
      );
    return { key, rest: c.slice(m.index + 1).trimStart() };
  }

  private mapping(
    i: number,
    indent: number,
  ): { value: Record<string, unknown>; next: number } {
    const out: Record<string, unknown> = {};
    for (;;) {
      i = this.nextContent(i);
      if (i >= this.lines.length) break;
      const ind = this.indent(i);
      if (ind < indent) break;
      if (ind > indent)
        this.stop("invalid", "インデントが不正（前の行の構造に収まらない）", i);
      const c = this.content(i);
      if (isSeqEntry(c))
        this.stop(
          "invalid",
          "写像の途中に列の要素（- ）がある（インデントが不正）",
          i,
        );
      const e = this.entry(c, i);
      if (e === undefined)
        this.stop("invalid", "「キー: 値」の形になっていない行がある", i);
      if (Object.hasOwn(out, e.key))
        this.stop(
          "unsupported",
          `キー「${e.key}」が重複している（Kiro が拒否するか後勝ちにするかは未確認）`,
          i,
        );
      const r = this.value(e.rest, i, indent);
      out[e.key] = r.value;
      i = r.next;
    }
    return { value: out, next: i };
  }

  /** The value after `key:` on line i of a mapping at `indent`. */
  private value(
    rest: string,
    i: number,
    indent: number,
  ): { value: unknown; next: number } {
    if (isBlankOrComment(rest)) {
      const j = this.nextContent(i + 1);
      if (j >= this.lines.length) return { value: null, next: j };
      const ind = this.indent(j);
      const c = this.content(j);
      if (ind > indent) return this.block(j, ind, indent);
      // A block sequence may sit at the key's own indentation.
      if (ind === indent && isSeqEntry(c)) return this.sequence(j, indent);
      return { value: null, next: i + 1 };
    }
    if (rest === "-" || rest.startsWith("- "))
      this.stop(
        "invalid",
        "「キー: - 値」の形（同じ行に列の要素は書けない）",
        i,
      );
    return this.scalarNode(rest, i, indent);
  }

  private sequence(
    i: number,
    indent: number,
  ): { value: unknown[]; next: number } {
    const out: unknown[] = [];
    for (;;) {
      i = this.nextContent(i);
      if (i >= this.lines.length) break;
      const ind = this.indent(i);
      if (ind < indent) break;
      if (ind > indent)
        this.stop("invalid", "インデントが不正（前の行の構造に収まらない）", i);
      const c = this.content(i);
      if (!isSeqEntry(c)) break;
      const after = c.slice(1);
      if (isBlankOrComment(after)) {
        const j = this.nextContent(i + 1);
        if (j < this.lines.length && this.indent(j) > indent) {
          const r = this.block(j, this.indent(j), indent);
          out.push(r.value);
          i = r.next;
        } else {
          out.push(null);
          i = i + 1;
        }
        continue;
      }
      // A tab after the dash is separation. A scalar or flow item is read
      // as usual; a compact mapping (`-<TAB>key: v`) has no column to align
      // its next keys with, so it is left to a full YAML reader.
      const tabbed = /^ *\t/.test(after);
      if (tabbed && this.entry(after.trimStart(), i) !== undefined)
        this.stop(
          "unsupported",
          "列の要素（-）の後のタブ文字に続く写像（このツールでは解釈しない）",
          i,
        );
      // The item's content starts a node at its own column: rewrite the
      // line so the dash reads as indentation, then parse it there.
      const col = tabbed
        ? indent + 2
        : indent + 1 + (/^ */.exec(after)?.[0].length ?? 0);
      const line = this.lines[i] as Line;
      this.lines[i] = { n: line.n, raw: " ".repeat(col) + after.trimStart() };
      const r = this.block(i, col, indent);
      out.push(r.value);
      i = r.next;
    }
    return { value: out, next: i };
  }

  /** A scalar or flow node starting with `c` on line i, inside a parent at `parent`. */
  private scalarNode(
    c: string,
    i: number,
    parent: number,
  ): { value: unknown; next: number } {
    const n = this.lines[i]?.n ?? 1;
    const ch = c[0] ?? "";
    if (ch === "&" || ch === "*" || ch === "!")
      this.stop(
        "unsupported",
        "アンカー・エイリアス・タグ（& * !）はこのツールでは解釈しない",
        i,
      );
    if (ch === "@" || ch === "`")
      this.stop(
        "invalid",
        `プレーンスカラーが予約文字 ${ch} で始まっている（引用符が要る）`,
        i,
      );
    if (ch === "%" || ch === "," || ch === "]" || ch === "}")
      this.stop(
        "invalid",
        `プレーンスカラーが予約文字 ${ch} で始まっている（引用符が要る）`,
        i,
      );
    if (ch === "|" || ch === ">") return this.blockScalar(c, i, parent);
    if (ch === "[" || ch === "{") return this.flow(c, i);
    if (ch === '"' || ch === "'") {
      let text = c;
      let j = i;
      for (;;) {
        const q = readQuoted(text, n);
        if (q !== undefined) {
          if (!isBlankOrComment(text.slice(q.end)))
            this.stop("invalid", "引用符で閉じた値の後に余分な文字がある", j);
          return { value: q.value, next: j + 1 };
        }
        j++;
        if (j >= this.lines.length)
          this.stop("invalid", "引用符が閉じていない", i);
        text += "\n" + (this.lines[j]?.raw ?? "");
      }
    }
    // Plain scalar, possibly continued on more-indented lines.
    const first = stripComment(c);
    if (hasMappingIndicator(first))
      this.stop("invalid", "値の中に「: 」がある（YAML では引用符が要る）", i);
    const parts = [first];
    let j = i + 1;
    let ended = commentAt(c) >= 0;
    for (;;) {
      let k = j;
      let blanks = 0;
      while (
        k < this.lines.length &&
        (this.lines[k]?.raw ?? "").trim() === ""
      ) {
        k++;
        blanks++;
      }
      if (k >= this.lines.length) break;
      const raw = this.lines[k]?.raw ?? "";
      if (raw.trimStart().startsWith("#")) break;
      // Spaces are the indentation; a tab after them is separation.
      if (indentOf(raw) <= parent) break;
      const t = raw.trim();
      if (ended) this.stop("invalid", "コメントの後に値の続きがある", k);
      const body = stripComment(t);
      if (hasMappingIndicator(body))
        this.stop(
          "invalid",
          "インデントが不正（値の続きの行に「キー: 値」がある）",
          k,
        );
      parts.push(blanks > 0 ? "\n".repeat(blanks) + body : " " + body);
      ended = commentAt(t) >= 0;
      j = k + 1;
    }
    return { value: resolvePlain(parts.join("").trim()), next: j };
  }

  private flow(c: string, i: number): { value: unknown; next: number } {
    let text = c;
    let j = i;
    for (;;) {
      const r = new FlowReader(text, this.lines[i]?.n ?? 1);
      try {
        const value = r.node();
        r.ws();
        const rest = text.slice(r.i);
        if (rest.trim() !== "")
          this.stop(
            "invalid",
            "フロー記法（[...] / {...}）の後に余分な文字がある",
            j,
          );
        return { value, next: j + 1 };
      } catch (e) {
        if (!(e instanceof FlowEof)) throw e;
      }
      j++;
      if (j >= this.lines.length)
        this.stop(
          "invalid",
          "フロー記法（[...] / {...}）の括弧か引用符が閉じていない",
          i,
        );
      text += "\n" + (this.lines[j]?.raw ?? "");
    }
  }

  private blockScalar(
    c: string,
    i: number,
    parent: number,
  ): { value: string; next: number } {
    // Header: indicator, then an indentation and a chomping indicator in
    // either order, then an optional comment.
    const m =
      /^([|>])(?:([1-9])([+-])?|([+-])([1-9])?)?(?:[ \t]+#.*)?[ \t]*$/.exec(c);
    if (m === null)
      this.stop("invalid", "ブロックスカラー（| / >）の指示子が不正", i);
    const folded = m[1] === ">";
    const explicit = m[2] ?? m[5];
    const chomp = m[3] ?? m[4] ?? "";
    const base = Math.max(parent, 0);
    let contentIndent =
      explicit !== undefined ? base + Number(explicit) : undefined;
    const body: string[] = [];
    let j = i + 1;
    for (; j < this.lines.length; j++) {
      const raw = this.lines[j]?.raw ?? "";
      if (raw.trim() === "") {
        body.push("");
        continue;
      }
      // Indentation is spaces only; a tab after them is content.
      const ind = indentOf(raw);
      if (contentIndent === undefined) {
        if (ind <= parent) break;
        contentIndent = ind;
      }
      if (ind < contentIndent) break;
      body.push(raw.slice(contentIndent));
    }
    // Trailing blank lines belong to the chomping, not to the next node.
    let end = j;
    while (end > i + 1 && body.length > 0 && body[body.length - 1] === "") {
      body.pop();
      end--;
    }
    const trailing = j - end;
    let text: string;
    if (!folded) text = body.join("\n");
    else {
      text = "";
      body.forEach((l, k) => {
        if (k === 0) text = l;
        else if (
          l === "" ||
          /^[ \t]/.test(l) ||
          /^[ \t]/.test(body[k - 1] ?? "")
        )
          text += "\n" + l;
        else if (body[k - 1] === "") text += l;
        else text += " " + l;
      });
    }
    if (body.length > 0) {
      if (chomp === "+") text += "\n" + "\n".repeat(trailing);
      else if (chomp === "") text += "\n";
    }
    return { value: text, next: end };
  }
}
