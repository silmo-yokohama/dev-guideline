// 仕様: tools/README.md
import assert from "node:assert/strict";
import { test } from "node:test";
import { BASE, planErrors, targetErrors } from "./plan.mjs";

const OK = "2026-12-23";
const plan = (ok, ...states) =>
  `# x\n\n## ゴール\n\n**計画の OK:** ${ok}\n\n## 作る順番\n\n| 番号 | 中身 | 前提条件 | 入れ先 | 状態 |\n| --- | --- | --- | --- | --- |\n${states.map((s, i) => `| T${i + 1} | ${i === 0 ? "土台。検査" : "画面 a \\| b"} | なし | ${i === 0 ? "main" : "`release/v1`"} | ${s} |`).join("\n")}\n`;
// ファイルの名前の大文字と小文字を分けないことも、いっしょに確かめる
const FILES = BASE.map((f) => f.replace("pull_request_template", "PULL_REQUEST_TEMPLATE"));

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
  assert.deepEqual(planErrors(plan(OK, "完了", "作業中", ""), FILES), []);
  assert.match(planErrors(plan(OK, "完了", ""), FILES.filter((f) => f !== ".github/workflows/ci.yml")).join("\n"), /ci\.yml がない/);
});
test("決めた言葉のほかの状態を止める", () => assert.match(planErrors(plan("まだ", "", "OK 待ち"), []).join("\n"), /状態「OK 待ち」は使えない/));
test("ほかの欄に「土台」と書いた行を、土台と見なさない", () => {
  const text = plan(OK, "", "作業中").replace("画面 a \\| b | なし", "画面 a \\| b | 土台");
  assert.ok(text.includes("| 土台 | `release/v1` | 作業中 |"));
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
  const folder = FILES.map((f) => (f === "docs/design/architecture.md" ? "docs/design/architecture/README.md" : f));
  assert.deepEqual(planErrors(good, folder), []);
  for (const [from, to] of [["| 完了 |", "| 完了（#3） |"], ["| 完了 |", "| **完了** |"], ["| 土台。検査", "| **土台** 検査"], ["| 土台。検査", "| [土台](#t1) 検査"], [OK, "2026/12/23"], [OK, "2026年12月23日"], ["OK:**", "OK**："]]) {
    assert.ok(good.includes(from), from);
    assert.deepEqual(planErrors(good.replace(from, to), FILES), [], to);
  }
});
test("土台を 2 行に分けたら、両方が済むまでほかを始めない", () => {
  const two = (a, b, c) => plan(OK, a, b, c).replace("画面 a", "土台の検査");
  assert.deepEqual(planErrors(two("完了", "作業中", ""), []), []);
  assert.match(planErrors(two("完了", "作業中", "作業中"), FILES).join("\n"), /土台が済んでいない/);
});

/** main へ出す PR を確かめる。書かなければ、土台が済んだあとに 2 番を終える、作業のブランチからの PR */
const into = (pr = {}) => targetErrors({ before: plan(OK, "完了", "", ""), after: plan(OK, "完了", "完了", ""), head: "claude/x", startsReleases: false, ...pr }).join("\n");
test("release にためるタスクを、ほかのブランチから main へ入れると止める", () => {
  assert.match(into(), /T2 の入れ先は release\/v1/);
  assert.match(into({ after: plan(OK, "完了", "作業中", "") }), /T2/);
  assert.equal(into({ head: "release/v1", startsReleases: true }), "");
});
test("同じ PR で入れ先を main に書き換えても止める", () => assert.match(into({ after: plan(OK, "完了", "完了", "").replaceAll("`release/v1`", "main") }), /T2/));
test("タスクの状態を変えない PR と、入れ先が main のタスクは止めない", () => {
  assert.equal(into({ after: plan(OK, "完了", "", "") }), "");
  const main = (...states) => plan(OK, ...states).replace("`release/v1`", "main（役割が main からしか借りられない）");
  assert.equal(into({ before: main("完了", "", ""), after: main("完了", "完了", "") }), "");
});
test("計画のないリポジトリと、公開まで済んだ計画は止めない", () => {
  assert.equal(into({ before: "", after: "" }), "");
  assert.equal(into({ before: "", after: "# x\n\n| 中身 | 状態 |\n| --- | --- |\n| 画面 | 作業中 |\n" }), "");
  assert.equal(into({ before: plan(OK, "完了", "完了"), after: plan(OK, "完了", "完了"), startsReleases: true }), "");
});
test("番号を振り直しても、中身を書き直しても、同じタスクと比べる", () => {
  const rows = (...list) => `**計画の OK:** ${OK}\n\n## 作る順番\n\n| 番号 | 中身 | 入れ先 | 状態 |\n| --- | --- | --- | --- |\n${list.map((r) => `| ${r.join(" | ")} |`).join("\n")}\n`;
  const before = rows(["T1", "土台", "main", "完了"], ["T2", "画面", "release/v1", "完了"], ["T3", "計算", "release/v1", "完了"], ["T4", "公開", "main", ""]);
  // 終わったタスクの前に行を足して番号をずらす
  assert.equal(into({ before, after: rows(["T1", "土台", "main", "完了"], ["T2", "検索", "release/v1", ""], ["T3", "画面", "release/v1", "完了"], ["T4", "計算", "release/v1", "完了"], ["T5", "公開", "main", ""]) }), "");
  // 番号の欄が空でも、中身で見分ける
  assert.match(into({ before: rows(["", "土台", "main", "完了"], ["", "画面", "release/v1", "完了"], ["", "計算", "release/v1", ""]), after: rows(["", "土台", "main", "完了"], ["", "画面", "release/v1", "完了"], ["", "計算", "release/v1", "完了"]) }), /の入れ先は release/);
  // 中身を書き直しただけのタスクは、新しく始めたと見なさない
  assert.equal(into({ before, after: before.replace("計算", "計算と一覧") }), "");
  // 中身と入れ先を一緒に書き直しても、前の入れ先で見る
  const open = rows(["T1", "土台", "main", "完了"], ["T2", "画面", "release/v1", ""]);
  assert.match(into({ before: open, after: rows(["T1", "土台", "main", "完了"], ["T2", "画面と一覧", "main", "完了"]) }), /T2 の入れ先は release\/v1/);
});
test("release が main へ入ったあとの、残りの直しは止めない", () => assert.equal(into({ before: plan(OK, "完了", "作業中", "完了"), after: plan(OK, "完了", "完了", "完了"), startsReleases: true }), ""));
test("検査の間にほかの PR が入り、古い計画と比べても止めない", () => assert.equal(into({ before: plan(OK, "完了", "完了", ""), after: plan(OK, "完了", "", "") }), ""));
test("土台は main に入れてよいが、版を出す仕組みは一緒に入れない", () => {
  const base = { before: "", after: plan(OK, "完了", "", "") };
  assert.equal(into(base), "");
  assert.match(into({ ...base, startsReleases: true }), /release の側で足す/);
});
test("入れ先のない計画と、決めた形のほかの入れ先を止める", () => {
  assert.match(planErrors("**計画の OK:** まだ\n\n## 作る順番\n\n| 番号 | 中身 | 状態 |\n| --- | --- | --- |\n| T1 | 土台 | |\n", []).join("\n"), /「入れ先」の列がない/);
  assert.match(planErrors(plan("まだ", "", "").replace("`release/v1`", "あとで"), []).join("\n"), /入れ先「あとで」は使えない/);
});
