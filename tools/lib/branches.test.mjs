// 仕様: branches/README.md#消すブランチ
import assert from "node:assert/strict";
import { test } from "node:test";
import { dropKey, finishedBranches, isDropKey } from "./branches.mjs";

const DAY = 24 * 60 * 60;
const NOW = 1_000 * DAY;

const branch = (name, over = {}) => ({ name, sha: "aaa", committedAt: NOW - 30 * DAY, contained: false, ...over });
const pull = (head, over = {}) => ({ number: 1, open: false, merged: true, dependabot: false, base: "main", head, headSha: "aaa", sameRepo: true, ...over });
const names = (branches, pulls = [], keep = []) => finishedBranches({ branches, pulls, defaultBranch: "main", keep, now: NOW }).map(({ name }) => name);

test("マージした PR の最後のコミットのままなら消す", () => {
  assert.deepEqual(finishedBranches({ branches: [branch("feat/x")], pulls: [pull("feat/x", { number: 12 })], defaultBranch: "main", keep: [], now: NOW }), [{ name: "feat/x", sha: "aaa", reason: "PR #12 でマージ済み" }]);
});

test("release のブランチも、マージしたら消す", () => {
  assert.deepEqual(names([branch("release/v2")], [pull("release/v2")]), ["release/v2"]);
});

test("マージのあとにコミットを足したブランチは残す", () => {
  assert.deepEqual(names([branch("feat/x", { sha: "bbb" })], [pull("feat/x")]), []);
});

test("フォークの PR と同じ名前と先頭でも、マージ済みとは見ない", () => {
  assert.deepEqual(names([branch("feat/x")], [pull("feat/x", { sameRepo: false })]), []);
});

test("マージせずに閉じた PR のブランチは残し、Dependabot のものだけ消す", () => {
  const branches = [branch("feat/x"), branch("dependabot/npm/y")];
  const pulls = [pull("feat/x", { merged: false }), pull("dependabot/npm/y", { merged: false, dependabot: true })];
  assert.deepEqual(names(branches, pulls), ["dependabot/npm/y"]);
});

// 7 日は、branches/README.md の「消すブランチ」の値
test("PR がなくても、main に全部入っていて日がたっていれば消す", () => {
  assert.deepEqual(names([branch("old", { contained: true, committedAt: NOW - 7 * DAY })]), ["old"]);
});

test("main に全部入っていても、切ったばかりのものと、これからためる release は残す", () => {
  const fresh = branch("new", { contained: true, committedAt: NOW - 7 * DAY + 1 });
  assert.deepEqual(names([fresh, branch("release/v3", { contained: true })]), []);
});

test("main にないコミットがあり、PR もないブランチは残す", () => {
  assert.deepEqual(names([branch("memo")]), []);
});

test("drop に書けるのは、名前と 40 桁の SHA をつないだものだけ", () => {
  const sha = "0123456789abcdef0123456789abcdef01234567";
  assert.ok(isDropKey(dropKey({ name: "feat/x@2", sha })));
  for (const entry of ["feat/x", `feat/x@${sha.slice(0, 7)}`, sha, `@${sha}`]) assert.ok(!isDropKey(entry), entry);
});

test("名前と先頭の SHA を指したものは、条件に当たらなくても消す。先頭が違えば残す", () => {
  const input = { branches: [branch("trial"), branch("other")], pulls: [], defaultBranch: "main", keep: [], now: NOW };
  assert.deepEqual(finishedBranches({ ...input, drop: ["trial@aaa", "other@bbb"] }), [{ name: "trial", sha: "aaa", reason: "名前を指して消す" }]);
});

test("既定のブランチ、keep に書いたもの、開いている PR のものは、名前を指しても残す", () => {
  const branches = [branch("main"), branch("feat/keep"), branch("feat/open")];
  const pulls = [pull("feat/open", { open: true, merged: false })];
  assert.deepEqual(finishedBranches({ branches, pulls, defaultBranch: "main", keep: ["feat/keep"], drop: branches.map(({ name }) => `${name}@aaa`), now: NOW }), []);
});

test("既定のブランチと、keep に書いたものは残す", () => {
  const branches = [branch("main", { contained: true }), branch("feat/keep")];
  assert.deepEqual(names(branches, [pull("main", { base: "release/v2" }), pull("feat/keep")], ["feat/keep"]), []);
});

test("開いている PR の元と先は、前にマージしていても残す", () => {
  const pulls = [pull("feat/a"), pull("feat/b"), pull("feat/a", { number: 2, open: true, merged: false, base: "feat/b" })];
  assert.deepEqual(names([branch("feat/a"), branch("feat/b")], pulls), []);
});

test("フォークの開いている PR が先にしているブランチは残し、同じ名前なだけのブランチは消す", () => {
  const pulls = [pull("feat/a"), pull("feat/b"), pull("feat/b", { number: 3, open: true, merged: false, sameRepo: false, base: "feat/a" })];
  assert.deepEqual(names([branch("feat/a"), branch("feat/b")], pulls), ["feat/b"]);
});
