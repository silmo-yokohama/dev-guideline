// 仕様: tools/README.md
// 計画（docs/roadmap.md）で、OK と土台を飛ばしていないかを確かめる（ROLE-11、ROLE-12）。
// 順番の全部は見ない。見るのは、飛ばすとやり直しが大きい「計画の OK」と「土台」だけ。Node の標準だけで動く。
import { stripFences } from "./markdown.mjs";

const STARTED = new Set(["作業中", "完了"]);
export const STATES = new Set([...STARTED, "", "やめた"]);
const DATE = /\d{4}\s*[-/年]\s*\d{1,2}\s*[-/月]\s*\d{1,2}/;
/** 土台が済んだと言うために要るファイル。名前の大文字と小文字は分けない。文書は、同じ名前のフォルダに分けてあってもよい（DOC-18） */
export const BASE = ["AGENTS.md", "CLAUDE.md", "README.md", "docs/README.md", "docs/specs/overview.md", "docs/design/architecture.md", "docs/development/workflow.md", "docs/development/quality.md", ".claude/settings.json", ".githooks/pre-commit", ".github/dependabot.yml", ".github/pull_request_template.md", ".github/workflows/ci.yml", ".github/workflows/ai-review.yml"];

/** 表の 1 行を欄に分ける。太字とリンクの飾りは外す */
const cells = (line) => line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.replace(/\*\*|\[|\]\([^)]*\)/g, "").trim());

/**
 * 計画の OK と土台を確かめる。「計画の OK」の行がない roadmap.md は、計画ではないので見ない
 * @param {string} text docs/roadmap.md の中身
 * @param {string[]} files リポジトリにあるファイル
 * @returns {string[]} 見つけた問題
 */
export function planErrors(text, files) {
  const lines = stripFences(text.replace(/\r\n/g, "\n"));
  const ok = lines.map((l) => l.match(/^\*\*計画の OK(?:[:：]\*\*|\*\*[:：])\s*(.*)$/)?.[1]).find((v) => v !== undefined);
  if (ok === undefined) return [];
  const start = lines.findIndex((l) => /^## 作る順番\s*$/.test(l));
  const head = lines.findIndex((l, i) => i > start && l.startsWith("|"));
  const names = start < 0 || head < 0 ? [] : cells(lines[head]);
  const [column, work] = [names.indexOf("状態"), names.indexOf("中身")];
  if (column < 0 || work < 0) return ["docs/roadmap.md: 計画に、「中身」と「状態」の列がある「作る順番」の表がない（ROLE-11）"];
  const rows = [];
  for (let i = head + 2; lines[i]?.startsWith("|"); i += 1) {
    const row = cells(lines[i]);
    // 「完了（#3）」のような添え書きは外して比べる
    rows.push({ at: `docs/roadmap.md:${i + 1}`, base: (row[work] ?? "").startsWith("土台"), text: row.join(" "), state: (row[column] ?? "").replace(/\s*[（(].*$/, "") });
  }
  const base = rows.filter((r) => r.base);
  if (base.length === 0) return ["docs/roadmap.md: 「作る順番」に、「土台」で始まる行がない（ROLE-11）"];
  const errors = rows.filter((r) => !STATES.has(r.state)).map((r) => `${r.at}: 状態「${r.state}」は使えない。空、作業中、完了、やめたのどれかにする（ROLE-11）`);
  const started = rows.filter((r) => STARTED.has(r.state));
  if (started.length > 0 && (ok.startsWith("まだ") || !DATE.test(ok))) errors.push(`${started[0].at}: 計画の OK の日付がないのに、タスクを始めている（ROLE-11）`);
  // 後に回す OK をもらった土台は「やめた」にして、日付を書いてある
  const open = base.filter((r) => r.state !== "完了" && !(r.state === "やめた" && DATE.test(r.text)));
  if (open.length > 0) {
    for (const r of started.filter((s) => !s.base)) errors.push(`${r.at}: 土台が済んでいないのに、ほかのタスクを始めている（ROLE-12）`);
    return errors;
  }
  if (base.some((r) => r.state === "やめた")) return errors;
  const have = new Set(files.map((f) => f.toLowerCase()));
  const missing = BASE.filter((f) => !have.has(f.toLowerCase()) && !have.has(f.toLowerCase().replace(/\.md$/, "/readme.md")));
  if (missing.length > 0) errors.push(`${base[0].at}: 土台が完了なのに、${missing.join("、")} がない（ROLE-11）`);
  return errors;
}
