// 仕様: tools/README.md
import assert from "node:assert/strict";
import { test } from "node:test";
import { planErrors } from "./plan.mjs";

const OK = "2026-12-23";
const plan = (ok, ...states) =>
  `# x\n\n## ゴール\n\n**計画の OK:** ${ok}\n\n## 作る順番\n\n| 番号 | 中身 | 前提条件 | 状態 |\n| --- | --- | --- | --- |\n${states.map((s, i) => `| T${i + 1} | ${i === 0 ? "土台。検査" : "画面 a \\| b"} | なし | ${s} |`).join("\n")}\n`;
const BASE = ["AGENTS.md", "CLAUDE.md", "README.md", "docs/README.md", "docs/specs/overview.md", "docs/design/architecture.md", "docs/development/workflow.md", "docs/development/quality.md", ".claude/settings.json", ".githooks/pre-commit", ".github/dependabot.yml", ".github/PULL_REQUEST_TEMPLATE.md", ".github/workflows/ci.yml", ".github/workflows/ai-review.yml"];

test("計画でない roadmap.md は見ない", () => assert.deepEqual(planErrors("# x\n\n## 作る順番\n\n| 中身 | 状態 |\n| --- | --- |\n| 画面 | 作業中 |\n", []), []));
test("始める前の計画は、OK がなくても通る", () => assert.deepEqual(planErrors(plan("まだ", "", ""), []), []));
test("OK の日付がないのに始めると止める", () => assert.match(planErrors(plan("まだ", "作業中", ""), []).join("\n"), /日付がない/));
test("「まだ」のあとに頼んだ日を書いても、OK の日付と見なさない", () => assert.match(planErrors(plan("まだ（2026-12-20 に頼んだ）", "作業中", ""), []).join("\n"), /日付がない/));
test("改行が CRLF でも、計画を読む", () => assert.match(planErrors(plan("まだ", "作業中", "").replace(/\n/g, "\r\n"), []).join("\n"), /日付がない/));
test("土台が済んでいないのに、ほかを始めると止める", () => {
  assert.deepEqual(planErrors(plan(OK, "作業中", ""), []), []);
  for (const base of ["", "作業中", "やめた", "仕様書だけ作業中"]) assert.match(planErrors(plan(OK, base, "作業中"), []).join("\n"), /土台が済んでいない/, base);
});
test("土台が完了なら、ひな形のファイルを求める", () => {
  assert.deepEqual(planErrors(plan(OK, "完了", "作業中", ""), BASE), []);
  assert.match(planErrors(plan(OK, "完了", ""), BASE.filter((f) => f !== ".github/workflows/ci.yml")).join("\n"), /ci\.yml がない/);
});
test("決めた言葉のほかの状態を止める", () => assert.match(planErrors(plan("まだ", "", "OK 待ち"), []).join("\n"), /状態「OK 待ち」は使えない/));
test("ほかの欄に「土台」と書いた行を、土台と見なさない", () => {
  const text = plan(OK, "", "作業中").replace("画面 a \\| b | なし", "画面 a \\| b | 土台");
  assert.ok(text.includes("| 土台 | 作業中 |"));
  assert.match(planErrors(text, []).join("\n"), /土台が済んでいない/);
});
test("土台の行も表もない計画を止める", () => {
  assert.match(planErrors("**計画の OK:** まだ\n", [])[0], /表がない/);
  assert.match(planErrors(plan("まだ", "").replace("土台。検査", "画面"), [])[0], /「土台」で始まる行がない/);
});
test("後に回す OK の日付がある土台は、飛ばしてよい", () => {
  const text = plan(OK, "やめた", "作業中").replace("土台。検査", "土台。検査は 2027-01-10 に入れる。OK 2026-12-23");
  assert.deepEqual(planErrors(text, []), []);
});
test("書き方の違いで、正しい計画を止めない", () => {
  const good = plan(OK, "完了", "作業中");
  const folder = BASE.map((f) => (f === "docs/design/architecture.md" ? "docs/design/architecture/README.md" : f));
  assert.deepEqual(planErrors(good, folder), []);
  for (const [from, to] of [["| 完了 |", "| 完了（#3） |"], ["| 完了 |", "| **完了** |"], ["| 土台。検査", "| **土台** 検査"], ["| 土台。検査", "| [土台](#t1) 検査"], [OK, "2026/12/23"], [OK, "2026年12月23日"], ["OK:**", "OK**："]]) {
    assert.ok(good.includes(from), from);
    assert.deepEqual(planErrors(good.replace(from, to), BASE), [], to);
  }
});
test("土台を 2 行に分けたら、両方が済むまでほかを始めない", () => {
  const two = (a, b, c) => plan(OK, a, b, c).replace("画面 a", "土台の検査");
  assert.deepEqual(planErrors(two("完了", "作業中", ""), []), []);
  assert.match(planErrors(two("完了", "作業中", "作業中"), BASE).join("\n"), /土台が済んでいない/);
});
