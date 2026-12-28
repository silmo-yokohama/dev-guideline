// 仕様: tools/README.md
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { anchorsOf, linkErrors, slug, stripFences, targetError } from "./markdown.mjs";

for (const [title, lines, expected] of [
  ["``` の囲みの中を空にする", ["a", "```js", "# b", "```", "c"], ["a", "", "", "", "c"]],
  ["~~~ の囲みの中を空にする", ["~~~", "# b", "~~~", "c"], ["", "", "", "c"]],
  ["違う記号では閉じない", ["~~~", "```", "# b", "~~~", "c"], ["", "", "", "", "c"]],
  ["長い囲みは、中の短い囲みでは閉じない", ["````", "```", "# b", "```", "````", "c"], ["", "", "", "", "", "c"]],
  ["開いたときより長い記号でも閉じる", ["```", "# b", "````", "c"], ["", "", "", "c"]],
  ["閉じていない囲みは、最後まで空にする", ["a", "```", "# b", "c"], ["a", "", "", ""]],
]) {
  test(title, () => assert.deepEqual(stripFences(lines.join("\n")), expected));
}

for (const [heading, expected] of [
  ["SCR-dishes 一覧", "scr-dishes-一覧"],
  ["`check` の並び", "check-の並び"],
  ["[決まり](rules/a.md) の強さ", "決まり-の強さ"],
  ["1.3、2.3.2（最小限）", "13232最小限"],
  ["名前_a-b", "名前_a-b"],
  ["全角の\u3000空白", "全角の空白"],
  ["① 準備", "-準備"],
  ["か\u3099く", "か\u3099く"],
  ["第Ⅱ章", "第ⅱ章"],
  // Ⓐ は記号の仲間だが、GitHub は消さない
  ["Ⓐ 案", "ⓐ-案"],
]) {
  test(`見出し「${heading}」の目印`, () => assert.equal(slug(heading), expected));
}

test("目印は、見出しと <a id> から集め、囲みの中は見ない", () => {
  const text = '# 題\n\n<a id="qa-01"></a>\n\n### QA-01 検査\n\n```\n# 見本\n```\n';
  assert.deepEqual([...anchorsOf(text)], ["題", "qa-01", "qa-01-検査"]);
});

test("同じ見出しの 2 つ目からは、番号を付ける", () => {
  assert.deepEqual([...anchorsOf("## 決定\n## 決定\n## 決定\n")], ["決定", "決定-1", "決定-2"]);
});

/** 一時のフォルダに文書を置いて、fn に渡す */
function withFiles(files, fn) {
  const root = mkdtempSync(join(tmpdir(), "markdown-"));
  try {
    for (const [file, text] of Object.entries(files)) writeFileSync(join(root, file), text);
    return fn(root);
  } finally {
    rmSync(root, { recursive: true });
  }
}

const FILES = { "a.md": "## 決まり\n", "日本 語.md": "", "100%.md": "", "x.ts": "" };

for (const [title, target, expected] of [
  ["あるファイル", "a.md", null],
  ["ないファイル", "none.md", "none.md がない"],
  ["ある目印", "a.md#決まり", null],
  ["ない目印", "a.md#ない", "a.md#ない に目印 #ない がない"],
  ["URL の形にした日本語の目印", "a.md#%E6%B1%BA%E3%81%BE%E3%82%8A", null],
  ["URL の形にした日本語と空白の名前", "%E6%97%A5%E6%9C%AC%20%E8%AA%9E.md", null],
  ["% がそのまま入った名前", "100%.md", null],
  ["Markdown でないファイルの行", "x.ts#L10", null],
  ["同じ文書の目印", "#決まり", null],
  ["同じ文書にない目印", "#ない", "#ない に目印 #ない がない"],
]) {
  test(`指す先: ${title}`, () => assert.equal(withFiles(FILES, (root) => targetError(root, target, join(root, "a.md"))), expected));
}

test("切れたリンクを場所と一緒に返し、外へのリンク、囲みの中、` の中は見ない", () => {
  const text = "[a](a.md)\n\n[b](none.md) `[c](none.md)`\n\n```\n[d](none.md)\n```\n\n[e](https://example.com/none.md)\n";
  assert.deepEqual(withFiles({ ...FILES, "b.md": text }, (root) => linkErrors(root, [join(root, "b.md")])), ["b.md:3: リンク先 none.md がない"]);
});

for (const [title, line, count] of [
  ["題のない定義", "[a]: none.md", 1],
  ["題の付いた定義", '[a]: none.md "題"', 1],
  ["' と括弧の題", "[a]: none.md '題'\n[b]: none.md (題)", 2],
  ["題でない文が続く行", "[注意]: ここは 大事", 0],
  ["題でない文がコードの形で始まる行", "[注意]: `a` を見る", 0],
  ["題でない文の中のリンク", "[注意]: ここは [a](none.md) を見る", 1],
]) {
  test(`参照の形のリンク: ${title}`, () => {
    assert.equal(withFiles({ "b.md": line }, (root) => linkErrors(root, [join(root, "b.md")])).length, count);
  });
}
