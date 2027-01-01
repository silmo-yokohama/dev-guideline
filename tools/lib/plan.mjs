// 仕様: tools/README.md
// 計画（docs/roadmap.md）で、OK と土台を飛ばしていないか（ROLE-11、ROLE-12）と、release にためるタスクを main へ直接入れていないか（FLOW-14）を確かめる。
// 順番の全部は見ない。見るのは、飛ばすとやり直しが大きい「計画の OK」と「土台」、タスクの「入れ先」だけ。Node の標準だけで動く。
import { stripFences } from "./markdown.mjs";

/** 計画の場所 */
export const PLAN = "docs/roadmap.md";
/** 版を出すワークフローの場所 */
export const PUBLISHER = ".github/workflows/release.yml";

const STARTED = new Set(["作業中", "完了"]);
export const STATES = new Set([...STARTED, "", "やめた"]);
const DATE = /\d{4}\s*[-/年]\s*\d{1,2}\s*[-/月]\s*\d{1,2}/;
/** 土台が済んだと言うために要るファイル。名前の大文字と小文字は分けない。文書は、同じ名前のフォルダに分けてあってもよい（DOC-18） */
export const BASE = ["AGENTS.md", "CLAUDE.md", "README.md", "docs/README.md", "docs/specs/overview.md", "docs/design/architecture.md", "docs/development/workflow.md", "docs/development/quality.md", ".claude/settings.json", ".githooks/pre-commit", ".github/dependabot.yml", ".github/pull_request_template.md", ".github/workflows/ci.yml", ".github/workflows/ai-review.yml"];

/** 表の 1 行を欄に分ける。太字とリンクの飾りは外す */
const cells = (line) => line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.replace(/\*\*|\[|\]\([^)]*\)/g, "").trim());

/**
 * 「作る順番」の表を読む
 * @param {string[]} lines コードの囲みを外した行
 * @returns {{ names: string[], rows: { at: string, id: string, work: string, base: boolean, text: string, state: string, target: string | undefined }[] }}
 */
function planTable(lines) {
  const start = lines.findIndex((l) => /^## 作る順番\s*$/.test(l));
  const head = lines.findIndex((l, i) => i > start && l.startsWith("|"));
  const names = start < 0 || head < 0 ? [] : cells(lines[head]);
  const [column, work, to] = ["状態", "中身", "入れ先"].map((name) => names.indexOf(name));
  const rows = [];
  if (column < 0 || work < 0) return { names, rows };
  for (let i = head + 2; lines[i]?.startsWith("|"); i += 1) {
    const row = cells(lines[i]);
    // 「完了（#3）」のような添え書きは外して比べる
    const state = (row[column] ?? "").replace(/\s*[（(].*$/, "");
    rows.push({ at: `${PLAN}:${i + 1}`, id: row[0], work: row[work] ?? "", base: (row[work] ?? "").startsWith("土台"), text: row.join(" "), state, target: to < 0 ? undefined : (row[to] ?? "").replaceAll("`", "") });
  }
  return { names, rows };
}

/** 「計画の OK」の欄の中身。計画でない roadmap.md なら undefined @param {string[]} lines */
const approval = (lines) => lines.map((l) => l.match(/^\*\*計画の OK(?:[:：]\*\*|\*\*[:：])\s*(.*)$/)?.[1]).find((v) => v !== undefined);

/** @param {string} text */
const toLines = (text) => stripFences(text.replace(/\r\n/g, "\n"));

const ENDED = new Set(["完了", "やめた"]);
const RELEASE = /^release\/[^\s/]+/;

/**
 * release にためるタスクが、release を通らずに main へ入ろうとしていないかを確かめる（FLOW-14）
 * @param {object} pr
 * @param {string} pr.before 入れる先の docs/roadmap.md。なければ空
 * @param {string} pr.after この PR の docs/roadmap.md。なければ空
 * @param {string} pr.head PR の元のブランチ
 * @param {boolean} pr.startsReleases この PR が、版を出すワークフローを足すか
 * @returns {string[]} 見つけた問題
 */
export function targetErrors({ before, after, head, startsReleases }) {
  if (RELEASE.test(head)) return [];
  const lines = toLines(after);
  if (approval(lines) === undefined) return [];
  const { rows } = planTable(lines);
  const old = planTable(toLines(before)).rows;
  const works = new Set(rows.map((row) => row.work));
  // 番号を振り直しても、中身を書き直しても、同じタスクの前の行を見つける。中身がほかの番号へ移った行は、番号が同じでも別のタスク
  const previous = (row) => old.find((o) => o.id === row.id && o.work === row.work) ?? old.find((o) => o.work === row.work) ?? old.find((o) => o.id === row.id && !works.has(o.work));
  // main でもう始まっているタスクは、release が入ったあとの続きなので見ない
  const moved = rows.filter((row) => STARTED.has(row.state) && !STARTED.has(previous(row)?.state));
  // 同じ PR で入れ先を書き換えても、前の入れ先で見る
  const errors = moved.flatMap((row) => {
    const target = [previous(row)?.target, row.target].find((to) => RELEASE.test(to ?? ""));
    return target ? [`${row.at}: ${row.id} の入れ先は ${target}。main ではなく、そこへ PR を出す（FLOW-14）`] : [];
  });
  const waiting = rows.some((row) => RELEASE.test(row.target ?? "") && row.state === "");
  if (startsReleases && waiting) errors.push(`${PUBLISHER}: release にためるタスクが残っている間は足さない。公開の前に 1.0.0 が出る。release の側で足す（FLOW-14、FLOW-16）`);
  return errors;
}

/**
 * 計画の OK と土台を確かめる。「計画の OK」の行がない roadmap.md は、計画ではないので見ない
 * @param {string} text docs/roadmap.md の中身
 * @param {string[]} files リポジトリにあるファイル
 * @returns {string[]} 見つけた問題
 */
export function planErrors(text, files) {
  const lines = toLines(text);
  const ok = approval(lines);
  if (ok === undefined) return [];
  const { names, rows } = planTable(lines);
  if (!names.includes("状態") || !names.includes("中身")) return [`${PLAN}: 計画に、「中身」と「状態」の列がある「作る順番」の表がない（ROLE-11）`];
  const base = rows.filter((r) => r.base);
  if (base.length === 0) return [`${PLAN}: 「作る順番」に、「土台」で始まる行がない（ROLE-11）`];
  const errors = rows.filter((r) => !STATES.has(r.state)).map((r) => `${r.at}: 状態「${r.state}」は使えない。空、作業中、完了、やめたのどれかにする（ROLE-11）`);
  // 終わっていないタスクの入れ先を決めずに始めると、全部が main へ入り、公開の前に版が上がる
  for (const r of rows.filter((row) => !ENDED.has(row.state))) {
    if (r.target === undefined) { errors.push(`${PLAN}: 「作る順番」に「入れ先」の列がない。main か release/名前 を書く（FLOW-14）`); break; }
    if (!/^main(?:$|[。（(\s])/.test(r.target) && !RELEASE.test(r.target)) errors.push(`${r.at}: 入れ先「${r.target}」は使えない。main か release/名前 にする（FLOW-14）`);
  }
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
