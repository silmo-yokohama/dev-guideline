// 仕様: release/README.md#版の決め方
// 仕様: release/README.md#リリースノートの形
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { firstReleaseNote, isValidTitle, latestVersion, nextVersion, releaseNote, TITLE_TYPES } from "./version.mjs";

for (const [title, prTitle, expected] of [
  ["大規模な修正は、大きい版", "feat!: 画面を全部作り直す", "3.0.0"],
  ["`!` は、どの種類に付けても大きい版", "fix!: 住所を全部変える", "3.0.0"],
  ["範囲の後ろの `!` も、大きい版", "chore(deps)!: 土台を替える", "3.0.0"],
  ["機能や画面の追加は、中の版", "feat: 検索の画面を足す", "2.2.0"],
  ["不具合の修正と機能の変更は、小さい版", "fix: 並び順を直す", "2.1.4"],
  ["設定の変更は、小さい版", "chore: 監視を替える", "2.1.4"],
  ["データベースの形は、小さい版", "db: 列を足す", "2.1.4"],
  ["文書だけでも、小さい版", "docs: 手順を直す", "2.1.4"],
  ["部品の更新は、小さい版", "chore(deps-dev): bump vitest from 4.1.12 to 5.1.2 (#154)", "2.1.4"],
  ["種類の付かない Dependabot の題も、小さい版", "Bump the minor-and-patch group with 2 updates (#146)", "2.1.4"],
  ["形の違う題でも、小さい版を出す", "いろいろ直す", "2.1.4"],
]) {
  test(`次の版: ${title}`, () => assert.equal(nextVersion("2.1.3", [prTitle]), expected));
}

test("次の版: 題がいくつもあれば、いちばん大きい上げ方に合わせる", () => {
  assert.equal(nextVersion("2.1.9", ["fix: 直す", "feat: 足す", "docs: 書く"]), "2.2.0");
});

test("次の版: まだ 1 つも出していなければ、1.0.0", () => {
  assert.equal(nextVersion(undefined, ["chore: 土台を作る"]), "1.0.0");
});

test("次の版: 出すものがなければ、もう出した番号を返さずに止まる", () => {
  assert.throws(() => nextVersion("2.1.3", []), /まだ出していない変更がない/);
});

for (const [title, expected] of [
  ["feat: 足す", true],
  ["feat!: 作り直す", true],
  ["db: 列を足す", true],
  ["chore(deps): bump next from 16.5.2 to 16.5.3", true],
  ["chore(deps)!: 土台を替える", true],
  ["build(deps): bump next from 16.5.2 to 16.5.3", true],
  ["足す", false],
  ["feature: 足す", false],
  ["fix:足す", false],
  ["fix: ", false],
]) {
  test(`題「${title}」の形は ${expected}`, () => assert.equal(isValidTitle(title), expected));
}

test("題の種類は、FLOW-03 のブランチの種類に build を足したもの", () => {
  const rules = readFileSync(new URL("../../rules/workflow.md", import.meta.url), "utf8");
  const names = rules.slice(rules.indexOf("### FLOW-03")).match(/種類は (`.+?)。`release` は/)[1];
  assert.deepEqual([...TITLE_TYPES].sort(), [...[...names.matchAll(/`([a-z]+)`/g)].map((m) => m[1]), "build"].sort());
});

test("タグは数の大きさで比べ、版の形でないものは数えない", () => {
  assert.equal(latestVersion(["v2.0.9", "v2.0.10", "v10", "v3.0.0-beta", "deploy", ""]), "2.0.10");
  assert.equal(latestVersion([""]), undefined);
});

test("リリースノート: PR ごとに題と、本文の箇条書きを並べる。箇条書きのほかの文は載せない", () => {
  const commits = [
    { title: "docs: 手順を直す (#1)", body: "\n- docs: 手順を直す\n- docs: 名前を直す\n\nSilMo さんの OK: 入れていい" },
    { title: "fix: 並び順を直す (#2)", body: "\n- fix: 並び順を直す" },
  ];
  assert.equal(releaseNote(commits, {}, {}), "## 変わったこと\n\n- docs: 手順を直す (#1)\n  - docs: 名前を直す\n- fix: 並び順を直す (#2)\n");
});

test("リリースノート: 題の頭と同じだけの短い箇条書きは残す", () => {
  assert.match(releaseNote([{ title: "fix: 直す所を足す (#5)", body: "- fix: 直す" }], {}, {}), /^ {2}- fix: 直す$/m);
});

test("リリースノート: 部品の版が変わっていれば、前と後の版を並べる", () => {
  const note = releaseNote(
    [{ title: "chore(deps): bump the group with 3 updates (#3)", body: "" }],
    { dependencies: { next: "16.5.2", old: "1.0.0", react: "19.2.3" }, devDependencies: { "@types/node": "24.0.0" } },
    { dependencies: { next: "16.5.3", react: "19.2.3" }, devDependencies: { "@types/node": "24.1.0", added: "npm:@scope/added@2.0.0" } },
  );
  assert.ok(note.endsWith("\n\n## 部品の版\n\n- `@types/node` `24.0.0` → `24.1.0`\n- `added` `npm:@scope/added@2.0.0` を追加\n- `next` `16.5.2` → `16.5.3`\n- `old` を削除\n"));
});

test("リリースノート: 部品の名前を GitHub の呼びかけに、山かっこを HTML にしない。コードの形の中は変えない", () => {
  const note = releaseNote([{ title: "fix: @types/node と `npm i @types/react <名前>` と <title>", body: "" }], {}, {});
  assert.match(note, /^- fix: `@types\/node` と `npm i @types\/react <名前>` と &lt;title>$/m);
});

test("最初の版の本文は、最後に入った変更だけを載せ、前の変更の場所を書く", () => {
  const note = firstReleaseNote([{ title: "前の変更 (#1)", body: "" }, { title: "chore: 版を出し始める (#2)", body: "- chore: 版を出し始める\n- docs: 書く" }]);
  assert.match(note, /^この版から.+コミットの履歴にある。\n\n## 変わったこと\n\n- chore: 版を出し始める \(#2\)\n {2}- docs: 書く\n$/);
});
