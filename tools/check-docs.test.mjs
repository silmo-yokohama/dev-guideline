// 仕様: rules/docs.md#doc-22
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkDocs, hookErrors, placeKind, repoFiles } from "./check-docs.mjs";

/** 問題のないリポジトリ。各テストは、ここから 1 か所だけを変える */
const GOOD = {
  "docs/specs/screens.md": "# 画面の仕様\n\n## 画面の一覧\n\n## SCR-dishes 一覧\n\n[データ](../design/data.md#dat-views-閲覧数)\n",
  "docs/design/data.md": "# データ\n\n## DAT-views 閲覧数\n\n仕様: SCR-dishes\n",
  "docs/development/quality.md": "# 品質\n\n## テスト\n",
  "src/views.ts": "// 仕様: SCR-dishes\n// 設計: DAT-views\nexport {};\n",
  "vitest.config.ts": "// 仕様: docs/development/quality.md#テスト\n",
};

function run(changes = {}) {
  const root = mkdtempSync(join(tmpdir(), "check-docs-"));
  try {
    const files = { ...GOOD, ...changes };
    for (const [file, text] of Object.entries(files)) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), text);
    }
    return checkDocs(root, Object.keys(files));
  } finally {
    rmSync(root, { recursive: true });
  }
}

test("決まりどおりなら問題を出さない", () => {
  assert.deepEqual(run(), { errors: [], notes: [], sections: 2, refs: 3 });
});

const design = (line) => ({ "docs/design/data.md": `# データ\n\n## DAT-views 閲覧数\n\n${line}\n` });
const code = (line, file = "src/x.ts") => ({ [file]: `${line}\n` });

// どれも、GOOD から 1 か所だけ外した形なので、出る問題は 1 件だけ

for (const [title, changes, message] of [
  ["同じ ID が 2 つあれば止める", { "docs/specs/flows.md": "## SCR-dishes 別の一覧\n" }, /SCR-dishes が 2 つある/],
  ["指す先のない仕様の ID を止める", code("// 仕様: SCR-none"), /SCR-none がどこにもない/],
  ["指す先のない設計の ID を止める", code("-- 設計: DAT-none", "supabase/x.sql"), /DAT-none がどこにもない/],
  ["設計書の節に仕様の行がなければ止める", design("本文"), /DAT-views に「仕様:」の行がない/],
  ["設計書の最後でない節に仕様の行がなくても止める", { "docs/design/data.md": "## DAT-views 閲覧数\n\n## DAT-a あ\n\n仕様: 全体\n" }, /DAT-views に「仕様:」の行がない/],
  ["ID のない節を止める", { "docs/specs/overview.md": "## 守る約束\n" }, /節に ID がない「守る約束」/],
  ["大文字の ID を止める", code("// 仕様: SCR-Dishes"), /書き方が違う「SCR-Dishes」/],
  ["読点で区切った ID を止める", design("仕様: SCR-dishes、SCR-dishes"), /書き方が違う/],
  ["全角のコロンを止める", code("# 仕様：SCR-dishes", "ci.yml"), /半角で書く/],
  ["場所で指した仕様書を止める", code("// 仕様: docs/specs/screens.md#一覧"), /ID で指す/],
  ["「仕様:」に設計の ID を書いたら止める", code("/* 仕様: DAT-views */"), /書き方が違う「DAT-views」/],
  ["仕様書の側に設計の ID を振ったら止める", { "docs/specs/flows.md": "## ARC-x 作り\n" }, /docs\/specs\/ の節のものでない/],
  ["仕様書から実装を指したら止める", { "docs/specs/flows.md": "## PRC-x 登録\n\n実装: [x](../../src/views.ts)\n" }, /「実装:」で指さない/],
  ["開発の決まりの見出しがなければ止める", code("// 仕様: docs/development/quality.md#ない"), /目印 #ない がない/],
  ["切れたリンクを止める", { "README.md": "[仕様](docs/specs/none.md)\n" }, /README\.md:1: リンク先 docs\/specs\/none\.md がない/],
  ["題の付いた切れたリンクを止める", { "README.md": '[仕様](none.md "題")\n' }, /リンク先 none\.md がない/],
  ["参照の形の切れたリンクを止める", { "README.md": "[仕様]: none.md\n" }, /リンク先 none\.md がない/],
  ["設計書から「設計:」で指したら止める", design("仕様: SCR-dishes\n設計: DAT-views"), /設計書に書くのは「仕様:」だけ/],
  ["設計書に仕様の ID を振ったら止める", { "docs/design/architecture.md": "## SCR-x 一覧\n" }, /docs\/design\/ の節のものでない/],
  ["ない文書を指した「仕様:」を止める", code("// 仕様: docs/development/none.md"), /docs\/development\/none\.md がない/],
  ["1 つのファイルの中で ID が重なれば止める", { "docs/specs/flows.md": "## PRC-x 登録\n\n## PRC-x 登録\n" }, /PRC-x が 2 つある（もう 1 つは docs\/specs\/flows\.md:1）/],
  ["決定記録の切れたリンクを止める", { "docs/decisions/app/0001-x.md": "[仕様](../../specs/none.md)\n" }, /リンク先/],
]) {
  test(title, () => {
    const { errors } = run(changes);
    assert.match(errors.join("\n"), message);
    assert.equal(errors.length, 1, errors.join("\n"));
  });
}

test("括弧の入った道筋、コードの行、根からの道筋、% の入った名前のリンクは止めない", () => {
  const { errors } = run({
    "src/app/(site)/page.tsx": "// 仕様: 全体\n",
    "100%.md": "",
    "docs/README.md": "[a](../src/app/(site)/page.tsx) [b](../src/views.ts#L1) [c](/README.md) [d](../100%.md)\n",
    "README.md": "",
  });
  assert.deepEqual(errors, []);
});

test("外の文書を指す「仕様:」と、1 節を 1 ファイルに分けた仕様書は止めない（DOC-08、DOC-18）", () => {
  const { errors, sections } = run({
    "ci.yml": "# 仕様: https://example.com/a.md#b\n",
    "docs/specs/flows/README.md": "# 処理の仕様\n\n## 処理の一覧\n\n[登録](add.md)\n",
    "docs/specs/flows/add.md": "## PRC-add 登録\n",
    "docs/specs/flows/remove.md": "## PRC-remove 削除\n",
  });
  assert.deepEqual(errors, []);
  assert.equal(sections, 4);
});

test("コードの「仕様:」は、先頭のコメントでは全部を、コードのあとでは指す先だけの行を読む", () => {
  const { errors, refs } = run({
    "src/x.tsx": '#!/usr/bin/env node\n"use client";\n\n/*\n * 仕様: SCR-dishes\n */\nimport a from "a";\n// 仕様: 並び順は画面で決める\n',
  });
  assert.deepEqual(errors, []);
  assert.equal(refs, 4);
});

// 先頭のコメントと見なせない所でも、指す先のつもりで書いた行は、書き間違いまで確かめる
for (const [title, file, text, message] of [
  ["Python の説明の文のあとの ID", "scripts/x.py", '"""説明"""\n# 仕様: SCR-none\n', /SCR-none がどこにもない/],
  ["行の頭に * のないコメントのあとの ID", "src/x.css", "/*\n説明\n*/\n/* 仕様: SCR-none */\n", /SCR-none がどこにもない/],
  ["設定の 1 行目のあとの ID の並び", "ci.yml", "name: ci\n# 仕様: SCR-dishes, SCR-none\n", /SCR-none がどこにもない/],
  ["読点で区切った ID", "scripts/x.py", '"""説明"""\n# 仕様: SCR-dishes、SCR-dishes\n', /書き方が違う/],
  ["空白のないカンマで区切った ID", "src/x.ts", 'import a from "a";\n// 仕様: SCR-dishes,SCR-dishes\n', /書き方が違う/],
  ["小文字の ID", "src/x.ts", 'import a from "a";\n// 仕様: scr-dishes\n', /書き方が違う「scr-dishes」/],
  ["全角のコロン", "src/x.ts", 'import a from "a";\n// 仕様：SCR-dishes\n', /半角で書く/],
  ["ない文書", "src/x.ts", 'import a from "a";\n// 仕様: docs/development/none.md\n', /none\.md がない/],
]) {
  test(`コードが始まったあとでも止める: ${title}`, () => {
    const { errors } = run({ [file]: text });
    assert.match(errors.join("\n"), message);
    assert.equal(errors.length, 1, errors.join("\n"));
  });
}

test("コードが始まったあとの「全体」、外の文書、説明の文、場所のあとに文が続く行は止めない", () => {
  const { errors } = run({ "src/x.ts": 'import a from "a";\n// 仕様: 全体\n// 仕様: https://example.com/a.md\n// 仕様: 並び順は docs/none.md と同じ\n// 仕様: docs/none.md を見る\n// 仕様: docs/none.md#x に合わせる\n// 仕様: 全体 （並び）\n' });
  assert.deepEqual(errors, []);
});

for (const line of ['"use strict";', "'use client'", '"use client"; // 画面で動く', '"use cache: remote";', '@charset "utf-8";']) {
  test(`「${line}」のあとも、先頭のコメントとして書き方の違いを知らせる`, () => {
    const { errors } = run({ "src/x.ts": `${line}\n// 仕様: 一覧の画面\n` });
    assert.match(errors.join("\n"), /書き方が違う「一覧の画面」/);
  });
}

for (const [value, expected] of [
  ["全体", "全体"],
  ["https://example.com/a.md", "URL"],
  ["docs/a.md#決まり", "場所"],
  ["SCR-dishes, PRC-add", "ID"],
  ["arc-x", "ID"],
  ["全体の並び", undefined],
  ["docs/a.md を見る", undefined],
  ["docs/a.md#決まり に合わせる", undefined],
  ["並び順は docs/a.md と同じ", undefined],
  ["画面 SCR-dishes の並び", undefined],
]) {
  test(`「仕様: ${value}」の指し方は ${expected ?? "説明の文"}`, () => assert.equal(placeKind(value), expected));
}

test("コードの囲み、決定記録、archive の中の書き方は止めない", () => {
  const { errors } = run({
    "docs/specs/overview.md": "```markdown\n## 見本\n\n[x](none.md)\n```\n",
    "docs/decisions/app/0001-x.md": "## 背景\n\n仕様: SCR-old\n",
    "docs/archive/old.md": "## 昔の節\n\n[x](none.md)\n",
  });
  assert.deepEqual(errors, []);
});

test("どこからも指されていない節は、止めずに知らせる", () => {
  const { errors, notes } = run({
    "docs/specs/flows.md": "## PRC-x 登録\n",
    // アプリ全体にかかる節は知らせない
    "docs/specs/overview.md": "## OVW-promises 守る約束\n",
    "docs/design/architecture.md": "## ARC-layers 層の分け方\n\n仕様: 全体\n",
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(notes, ["どこからも指されていない節: PRC-x"]);
});

test("15,000 字ちょうどは知らせず、超えたら知らせる", () => {
  const head = "## PRC-x 登録\n\n";
  const long = (n) => run({ "docs/specs/flows.md": head + "あ".repeat(n - head.length) }).notes.filter((n) => n.includes("字を超えた"));
  assert.equal(long(15000).length, 0);
  assert.equal(long(15001).length, 1);
});

/** 一時の Git のリポジトリを作り、files を置いて、fn に渡す */
function withRepo(files, fn) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "check-docs-git-")));
  const git = (...args) => execFileSync("git", args, { cwd: root });
  try {
    git("init", "-q");
    for (const [file, text] of Object.entries(files)) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), text);
    }
    return fn(root, git);
  } finally {
    rmSync(root, { recursive: true });
  }
}

/** 道具をコマンドとして動かす */
const command = (root) => spawnSync(process.execPath, [fileURLToPath(new URL("check-docs.mjs", import.meta.url))], { cwd: root, encoding: "utf8" });

test("見るのは Git に足したファイルだけで、足していないものと、消したものは見ない", () => {
  withRepo({ "a.md": "", "draft.md": "", "gone.md": "" }, (root, git) => {
    git("add", "a.md", "gone.md");
    rmSync(join(root, "gone.md"));
    assert.deepEqual(repoFiles(root), ["a.md"]);
  });
});

test("コマンド: 問題がなければ 0 で終わる。足していない書きかけの仕様書では止めない", () => {
  withRepo({ ...GOOD, "docs/specs/draft.md": "## 未定\n" }, (root, git) => {
    git("add", ...Object.keys(GOOD));
    const { status, stderr } = command(root);
    assert.equal(stderr, "");
    assert.equal(status, 0);
  });
});

test("コマンド: 足し忘れた文書を指していれば、1 で終わる", () => {
  withRepo({ "a.md": "[b](b.md) [c](docs/)\n", "b.md": "", "docs/c.md": "" }, (root, git) => {
    git("add", "a.md", "docs/c.md");
    const { status, stderr } = command(root);
    assert.equal(stderr, "a.md:1: リンク先 b.md がない\n");
    assert.equal(status, 1);
  });
});

test("コマンド: コミットの前の検査に実行の権限がなければ、1 で終わる", () => {
  withRepo({ ".githooks/pre-commit": "#!/bin/sh\n" }, (root, git) => {
    git("add", ".githooks/pre-commit");
    const { status, stderr } = command(root);
    assert.match(stderr, /実行の権限がない/);
    assert.equal(status, 1);
  });
});

const staged = (mode) => `${mode} e69de29bb2d1d6434b8b29ae775ad8c2e48c5391 0\t.githooks/pre-commit\n`;

for (const [title, stage, count] of [
  ["実行の権限があれば止めない", staged("100755"), 0],
  ["実行の権限がなければ止める", staged("100644"), 1],
  ["シンボリックリンクなら止める", staged("120000"), 1],
  ["ファイルを置いていなければ止めない", "", 0],
]) {
  test(`コミットの前の検査: ${title}`, () => assert.equal(hookErrors(stage).length, count));
}
