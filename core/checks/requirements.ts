import { clip, iterLines } from "../repo.ts";
import type { Repo } from "../repo.ts";
import type { Evidence, Finding } from "../types.ts";

const AXIS = "requirements" as const;
const SPECS_DIR = ".kiro/specs";

interface Spec {
  name: string;
  dir: string;
  requirements: boolean;
  design: boolean;
  tasks: boolean;
}

function discoverSpecs(repo: Repo): Spec[] {
  return repo
    .list(SPECS_DIR)
    .filter((n) => repo.isDir(`${SPECS_DIR}/${n}`))
    .map((name) => {
      const dir = `${SPECS_DIR}/${name}`;
      return {
        name,
        dir,
        requirements: repo.isFile(`${dir}/requirements.md`),
        design: repo.isFile(`${dir}/design.md`),
        tasks: repo.isFile(`${dir}/tasks.md`),
      };
    });
}

const ROOT_DOC_RE = /^(requirements?|prd|specs?|specification)[-_\w]*\.md$/i;

function rootRequirementDocs(repo: Repo): string[] {
  return repo.list("").filter((n) => ROOT_DOC_RE.test(n) && repo.isFile(n));
}

/** R1: Inception / spec documents present per spec. */
export function checkR1(repo: Repo): Finding[] {
  const meaning =
    "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。";
  const specs = discoverSpecs(repo);
  const rootDocs = rootRequirementDocs(repo);
  if (specs.length === 0) {
    if (rootDocs.length === 0) {
      return [
        {
          axis: AXIS,
          id: "R1",
          severity: "death-cause-likely",
          title: "Inception/specドキュメントが見つからない",
          meaning,
          evidence: [
            {
              file: SPECS_DIR,
              note: "存在しない、または spec ディレクトリが空",
            },
            { note: "リポジトリ直下にも requirements 系ドキュメントなし" },
          ],
        },
      ];
    }
    return [
      {
        axis: AXIS,
        id: "R1",
        severity: "sign",
        title: ".kiro/specs/ は無いが、ルートに要件ドキュメントがある",
        meaning,
        evidence: rootDocs.map((f) => ({
          file: f,
          note: "ルート直下の要件ドキュメント",
        })),
        detail: "design.md / tasks.md に相当する成果物は確認できない。",
      },
    ];
  }
  const findings: Finding[] = specs.map((s) => {
    const missing = (
      [
        ["requirements.md", s.requirements],
        ["design.md", s.design],
        ["tasks.md", s.tasks],
      ] as const
    )
      .filter(([, ok]) => !ok)
      .map(([n]) => n);
    const evidence: Evidence[] = [
      ["requirements.md", s.requirements],
      ["design.md", s.design],
      ["tasks.md", s.tasks],
    ].map(([n, ok]) => ({
      file: `${s.dir}/${String(n)}`,
      note: ok ? "あり" : "なし",
    }));
    return {
      axis: AXIS,
      id: "R1",
      severity: missing.length === 0 ? "info" : "sign",
      title:
        missing.length === 0
          ? `spec「${s.name}」: requirements/design/tasks が揃っている`
          : `spec「${s.name}」: ${missing.join(", ")} が無い`,
      meaning,
      evidence,
    };
  });
  return findings;
}

type Section = "exception" | "nfr" | "acceptance";
const SECTION_RES: Record<Section, { label: string; re: RegExp }> = {
  exception: {
    label: "例外/異常系",
    re: /例外|異常|exception|error handling|failure|エラー/i,
  },
  nfr: {
    label: "非機能",
    re: /非機能|non-?functional|\bNFR\b|性能|パフォーマンス/i,
  },
  acceptance: {
    label: "受け入れ条件",
    re: /受け入れ|受入|acceptance/i,
  },
};

export interface Heading {
  line: number;
  text: string;
}

/** Markdown headings (# ...) and standalone bold lines, outside code fences. */
export function findHeadings(text: string): Heading[] {
  const out: Heading[] = [];
  for (const l of iterLines(text)) {
    if (l.inFence) continue;
    const h = /^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/.exec(l.text);
    if (h?.[1]) {
      out.push({ line: l.n, text: h[1] });
      continue;
    }
    const b = /^\s*\*\*(.+?)\*\*\s*[:：]?\s*$/.exec(l.text);
    if (b?.[1]) out.push({ line: l.n, text: b[1] });
  }
  return out;
}

/** R2: exception flows / NFR / acceptance criteria headings in each requirements doc. */
export function checkR2(repo: Repo): Finding[] {
  const meaning =
    "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。";
  const docs = [
    ...discoverSpecs(repo)
      .filter((s) => s.requirements)
      .map((s) => `${s.dir}/requirements.md`),
    ...rootRequirementDocs(repo),
  ];
  if (docs.length === 0) {
    return [
      noMaterial(
        "R2",
        "要件ドキュメントが無いため見出しを判定できない",
        meaning,
        [{ file: SPECS_DIR, note: "requirements.md なし" }],
      ),
    ];
  }
  return docs.map((file) => {
    const headings = findHeadings(repo.read(file) ?? "");
    const evidence: Evidence[] = [];
    const missing: Section[] = [];
    for (const key of Object.keys(SECTION_RES) as Section[]) {
      const { label, re } = SECTION_RES[key];
      const hit = headings.find((h) => re.test(h.text));
      if (hit) {
        evidence.push({
          file,
          line: hit.line,
          value: clip(hit.text),
          note: `${label}: あり`,
        });
      } else {
        missing.push(key);
        evidence.push({
          file,
          note: `${label}: なし（該当する見出しが見つからない）`,
        });
      }
    }
    const severity = missing.includes("acceptance")
      ? "death-cause-likely"
      : missing.length > 0
        ? "sign"
        : "info";
    return {
      axis: AXIS,
      id: "R2",
      severity,
      title:
        missing.length === 0
          ? `${file}: 例外/非機能/受け入れ条件の見出しが揃っている`
          : `${file}: ${missing.map((m) => SECTION_RES[m].label).join("・")} の見出しが無い`,
      meaning,
      evidence,
    } satisfies Finding;
  });
}

const TBD_RE = /TBD|未定(?!義)|要確認/g;
const LINE_CAP = 10;

/** R3: TBD / 未定 / 要確認 in specs and steering. */
export function checkR3(repo: Repo): Finding[] {
  const meaning =
    "TBD/未定/要確認が残った仕様はAIが勝手に埋めて矛盾や手戻りを生むため、未決事項が開発停止の火種になる。";
  const files = [
    ...repo.walk(SPECS_DIR),
    ...repo.walk(".kiro/steering"),
  ].filter((f) => f.endsWith(".md"));
  if (files.length === 0) {
    return [
      noMaterial(
        "R3",
        "spec / steering の Markdown が無くTBD検出対象が無い",
        meaning,
        [{ file: SPECS_DIR }, { file: ".kiro/steering" }],
      ),
    ];
  }
  const evidence: Evidence[] = [];
  let total = 0;
  for (const file of files) {
    const text = repo.read(file) ?? "";
    let count = 0;
    const lines: number[] = [];
    const values = new Set<string>();
    for (const l of iterLines(text)) {
      const m = l.text.match(TBD_RE);
      if (m) {
        count += m.length;
        lines.push(l.n);
        for (const v of m) values.add(v);
      }
    }
    if (count > 0) {
      total += count;
      evidence.push({
        file,
        lines: lines.slice(0, LINE_CAP),
        value: `${count}件 (${[...values].join(", ")})`,
        note:
          lines.length > LINE_CAP
            ? `行番号は先頭${LINE_CAP}件のみ（全${lines.length}行）`
            : undefined,
      });
    }
  }
  return [
    {
      axis: AXIS,
      id: "R3",
      severity: total > 0 ? "sign" : "info",
      title:
        total > 0
          ? `未決マーカー（TBD/未定/要確認）が合計${total}件`
          : "未決マーカー（TBD/未定/要確認）は検出されなかった",
      meaning,
      evidence:
        evidence.length > 0
          ? evidence
          : [{ note: `${files.length}ファイルを走査して0件` }],
      detail:
        total > 0 ? "「未定義」は誤検出を避けるため除外している。" : undefined,
    },
  ];
}

const TASK_RE = /^(\s*)(?:[-*+]|\d+\.)\s+\[([ xX\-~])\]\*?\s*(.*)$/;

export interface TaskItem {
  line: number;
  indent: number;
  mark: string;
  title: string;
  checked: boolean;
}

export function parseTasks(text: string): TaskItem[] {
  const out: TaskItem[] = [];
  for (const l of iterLines(text)) {
    if (l.inFence) continue;
    const m = TASK_RE.exec(l.text);
    if (!m) continue;
    const mark = m[2] ?? " ";
    out.push({
      line: l.n,
      indent: (m[1] ?? "").length,
      mark,
      title: clip((m[3] ?? "").replace(/[*_`]/g, ""), 120),
      checked: mark === "x" || mark === "X",
    });
  }
  return out;
}

/** R4: checked vs unchecked tasks per spec. */
export function checkR4(repo: Repo): Finding[] {
  const meaning =
    "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。";
  const specs = discoverSpecs(repo).filter((s) => s.tasks);
  if (specs.length === 0) {
    return [
      noMaterial("R4", "tasks.md が無くタスク進捗を判定できない", meaning, [
        { file: SPECS_DIR, note: "tasks.md なし" },
      ]),
    ];
  }
  return specs.map((s) => {
    const file = `${s.dir}/tasks.md`;
    const tasks = parseTasks(repo.read(file) ?? "");
    if (tasks.length === 0) {
      return noMaterial(
        "R4",
        `${file}: チェックボックス形式のタスクが無い`,
        meaning,
        [{ file }],
      );
    }
    const checked = tasks.filter((t) => t.checked);
    const unchecked = tasks.filter((t) => !t.checked);
    const minIndent = Math.min(...tasks.map((t) => t.indent));
    const topLevel = tasks.filter((t) => t.indent === minIndent);
    const final = topLevel[topLevel.length - 1];
    const finalUnchecked = final !== undefined && !final.checked;
    const evidence: Evidence[] = [
      {
        file,
        value: `checked=${checked.length} / unchecked=${unchecked.length} / total=${tasks.length}`,
      },
      ...unchecked.map((t) => ({
        file,
        line: t.line,
        value: t.title,
        note:
          (t.mark === "-" || t.mark === "~" ? "進行中マーク " : "") +
          (t === final ? "最終タスク（未完了）" : "未完了"),
      })),
    ];
    return {
      axis: AXIS,
      id: "R4",
      severity: unchecked.length > 0 ? "sign" : "info",
      title:
        unchecked.length === 0
          ? `spec「${s.name}」: 全${tasks.length}タスク完了`
          : `spec「${s.name}」: 未完了タスク ${unchecked.length}/${tasks.length}${finalUnchecked ? "（最終タスクも未完了）" : ""}`,
      meaning,
      evidence,
    } satisfies Finding;
  });
}

const STRATEGY_RES: RegExp[] = [
  /(部分|前方|後方|完全|中間|あいまい|曖昧|正規表現)一致/g,
  /(partial|prefix|suffix|exact|fuzzy)[\s-]*match/gi,
];

interface MatchLine {
  line: number;
  text: string;
}

function matchLines(text: string): MatchLine[] {
  const out: MatchLine[] = [];
  for (const l of iterLines(text)) {
    const english = new RegExp(STRATEGY_RES[1]!.source, "i").test(l.text);
    if (l.text.includes("一致") || english)
      out.push({ line: l.n, text: l.text });
  }
  return out;
}

export function strategyTerms(lines: MatchLine[]): Set<string> {
  const terms = new Set<string>();
  for (const l of lines) {
    for (const re of STRATEGY_RES) {
      re.lastIndex = 0;
      for (const m of l.text.matchAll(re))
        terms.add(m[0].replace(/[\s-]+/g, "").toLowerCase());
    }
  }
  return terms;
}

/**
 * R5: requirements.md vs design.md matching strategy (rule-based).
 * Lines containing 一致 are extracted from both files; the matching-strategy
 * terms on those lines (部分一致 / 前方一致 ...) are compared as sets.
 */
export function checkR5(repo: Repo): Finding[] {
  const meaning =
    "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。";
  const specs = discoverSpecs(repo).filter((s) => s.requirements && s.design);
  if (specs.length === 0) {
    return [
      noMaterial(
        "R5",
        "requirements.md と design.md の組が無く矛盾を判定できない",
        meaning,
        [{ file: SPECS_DIR }],
      ),
    ];
  }
  return specs.map((s) => {
    const reqFile = `${s.dir}/requirements.md`;
    const desFile = `${s.dir}/design.md`;
    const reqLines = matchLines(repo.read(reqFile) ?? "");
    const desLines = matchLines(repo.read(desFile) ?? "");
    const reqTerms = strategyTerms(reqLines);
    const desTerms = strategyTerms(desLines);
    const quote = (file: string, ls: MatchLine[]): Evidence[] =>
      ls.slice(0, 5).map((l) => ({ file, line: l.line, value: clip(l.text) }));
    if (reqTerms.size === 0 || desTerms.size === 0) {
      return noMaterial(
        "R5",
        `spec「${s.name}」: 片方または両方に一致方式の記述が無く比較できない`,
        meaning,
        [
          {
            file: reqFile,
            note: `一致方式: ${[...reqTerms].join(", ") || "記述なし"}`,
          },
          {
            file: desFile,
            note: `一致方式: ${[...desTerms].join(", ") || "記述なし"}`,
          },
        ],
      );
    }
    const same =
      reqTerms.size === desTerms.size &&
      [...reqTerms].every((t) => desTerms.has(t));
    return {
      axis: AXIS,
      id: "R5",
      severity: same ? "info" : "death-cause-likely",
      title: same
        ? `spec「${s.name}」: 一致方式は requirements と design で一致（${[...reqTerms].join(", ")}）`
        : `spec「${s.name}」: 一致方式が食い違う（requirements: ${[...reqTerms].join(", ")} / design: ${[...desTerms].join(", ")}）`,
      meaning,
      evidence: [...quote(reqFile, reqLines), ...quote(desFile, desLines)],
      detail: same
        ? undefined
        : "「一致」を含む行から抽出した方式語の集合が異なる。該当行を両方引用する。",
    } satisfies Finding;
  });
}

function noMaterial(
  id: string,
  title: string,
  meaning: string,
  evidence: Evidence[],
): Finding {
  return { axis: AXIS, id, severity: "no-material", title, meaning, evidence };
}

export function checkRequirements(repo: Repo): Finding[] {
  return [
    ...checkR1(repo),
    ...checkR2(repo),
    ...checkR3(repo),
    ...checkR4(repo),
    ...checkR5(repo),
  ];
}
