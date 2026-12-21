// 仕様: rules/docs.md#doc-22
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { checkDocs } from "./check-docs.mjs";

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
  ["決定記録の切れたリンクを止める", { "docs/decisions/app/0001-x.md": "[仕様](../../specs/none.md)\n" }, /リンク先/],
]) {
  test(title, () => {
    const { errors } = run(changes);
    assert.match(errors.join("\n"), message);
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
