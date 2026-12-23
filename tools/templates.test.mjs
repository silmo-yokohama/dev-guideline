// 仕様: docs/maintaining.md#このリポジトリを変えるとき
// ひな形と、各リポジトリが使う道具が食い違っていないかを確かめる
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkDocs } from "./check-docs.mjs";

const source = fileURLToPath(new URL("../templates/project", import.meta.url));

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

test("ひな形を埋めたものが check-docs を通る", () => {
  const root = mkdtempSync(join(tmpdir(), "templates-"));
  try {
    cpSync(source, root, { recursive: true });
    // AI レビューの 2 つは ai-review から写す（templates/README.md）
    writeFileSync(join(root, ".github/ai-review.md"), "");
    writeFileSync(join(root, ".github/ai-review-rules.yml"), "");
    const files = walk(root).map((f) => relative(root, f));
    let n = 0;
    for (const file of files.filter((f) => f.endsWith(".md"))) {
      const text = readFileSync(join(root, file), "utf8")
        .replace(/^仕様: \{.*\}$/gm, "仕様: 全体")
        .replace(/\{英語の名前\}/g, () => `x${n++}`);
      writeFileSync(join(root, file), text);
    }
    const { errors, sections } = checkDocs(root, files);
    assert.deepEqual(errors, []);
    assert.ok(sections > 10);
  } finally {
    rmSync(root, { recursive: true });
  }
});

test("DOC-19 の章の一覧が、型の見出しと同じ", () => {
  const rules = readFileSync(fileURLToPath(new URL("../rules/docs.md", import.meta.url)), "utf8");
  const rows = rules.slice(rules.indexOf("### DOC-19"), rules.indexOf("### DOC-20")).matchAll(/^ {2}\| `([a-z]+\.md)` \| (.+) \|$/gm);
  const docs = walk(join(source, "docs"));
  let count = 0;
  for (const [, name, chapters] of rows) {
    const file = docs.find((f) => f.endsWith(`/${name}`));
    // ID を振る節は、いくつあっても 1 つに数える
    const headings = [...readFileSync(file, "utf8").matchAll(/^## (.+)$/gm)].map((m) => m[1].replace(/-\{.*/, "-{…}"));
    assert.deepEqual([...new Set(headings)], chapters.split("、"), name);
    count += 1;
  }
  assert.equal(count, 8);
});

test("各リポジトリに求める textlint の版が、ここで使う版と同じ", () => {
  const { devDependencies, peerDependencies } = JSON.parse(readFileSync(fileURLToPath(new URL("../package.json", import.meta.url)), "utf8"));
  for (const [name, version] of Object.entries(peerDependencies)) assert.equal(devDependencies[name], version, name);
});

test("コミットの前の検査に、実行の権限がある", () => {
  assert.ok(statSync(join(source, ".githooks/pre-commit")).mode & 0o100);
});

test("部品として入れたときに動くスクリプトを、package.json に置いていない（DEP-01）", () => {
  const { scripts } = JSON.parse(readFileSync(fileURLToPath(new URL("../package.json", import.meta.url)), "utf8"));
  const onInstall = ["preinstall", "install", "postinstall", "preprepare", "prepare", "postprepare", "prepack", "build"];
  assert.deepEqual(Object.keys(scripts).filter((name) => onInstall.includes(name)), []);
});
