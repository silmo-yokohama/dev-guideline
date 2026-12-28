// 仕様: release/README.md#更新履歴の画面があるサイト
import assert from "node:assert/strict";
import { test } from "node:test";
import { changelogProblem, parseChangelog } from "./changelog.mjs";

const list = (...versions) => versions.map((version) => ({ version }));

for (const [title, before, after, version] of [
  ["変えていなければ、番号を見ない", list("2.0.1"), list("2.0.1"), "2.0.5"],
  ["足した 1 件が、これから出る版と同じ番号なら通す。間の番号は飛んでよい", list("2.0.1"), list("2.0.5", "2.0.1"), "2.0.5"],
  ["初めて足す 1 件も、同じ番号なら通す", [], list("1.0.0"), "1.0.0"],
  ["ずれた番号をあとから直す PR は通す", list("2.0.4", "2.0.1"), list("2.0.5", "2.0.1"), "2.0.6"],
  ["件数が減っても通す", list("2.0.4", "2.0.1"), list("2.0.1"), "2.0.5"],
]) {
  test(`更新履歴: ${title}`, () => assert.equal(changelogProblem(before, after, version), undefined));
}

test("更新履歴: ほかの PR が先に入って番号がずれたら、直す番号を知らせる", () => {
  assert.match(changelogProblem(list("2.0.1"), list("2.0.4", "2.0.1"), "2.0.5"), /2\.0\.5 に直す/);
});

test("更新履歴: 2 件足したら、1 件にまとめるように知らせる", () => {
  assert.match(changelogProblem(list("2.0.1"), list("2.0.3", "2.0.2", "2.0.1"), "2.0.3"), /2\.0\.3 の 1 件にまとめる/);
});

test("更新履歴: 正しい JSON は、そのまま読む", () => {
  assert.deepEqual(parseChangelog('[{"version":"2.0.1","text":"直した"}]', "a.json"), [{ version: "2.0.1", text: "直した" }]);
  assert.deepEqual(parseChangelog("[]", "a.json"), []);
});

for (const [title, text, message] of [
  ["壊れた JSON", '[{"version":"2.0.1"},]', /a\.json を JSON として読めない/],
  ["配列でない", '{"version":"2.0.1"}', /a\.json が配列でない/],
  ["version のない件", '[{"version":"2.0.1"},{"text":"x"}]', /a\.json の 2 件目に、文字列の version がない/],
  ["version が数の件", '[{"version":2}]', /a\.json の 1 件目に/],
  ["空の件", "[null]", /a\.json の 1 件目に/],
]) {
  test(`更新履歴: ${title}なら、直す所が分かる文で止まる`, () => assert.throws(() => parseChangelog(text, "a.json"), message));
}
