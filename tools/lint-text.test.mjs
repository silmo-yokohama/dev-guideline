// 仕様: rules/docs.md#doc-23
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { diffRange, exitCode, pickDocs } from "./lint-text.mjs";

const diff = (...pairs) => pairs.flat().join("\0") + "\0";

test("足した文書と変えた文書を選び、文書でないものは外す", () => {
  assert.deepEqual(pickDocs(diff(["A", "docs/a b.md"], ["M", "README.md"], ["M", "src/x.ts"])), ["docs/a b.md", "README.md"]);
});

test("マージした決定記録と archive は外し、足した決定記録と一覧は見る", () => {
  const out = diff(["M", "docs/decisions/app/0001-x.md"], ["A", "docs/decisions/app/0002-y.md"], ["M", "docs/decisions/README.md"], ["A", "docs/archive/z.md"]);
  assert.deepEqual(pickDocs(out), ["docs/decisions/app/0002-y.md", "docs/decisions/README.md"]);
});

test("変えたものがなければ空", () => {
  assert.deepEqual(pickDocs(""), []);
});

for (const [args, expected] of [
  [["--staged"], ["--cached"]],
  [["--base", "abc1234"], ["abc1234...HEAD"]],
  [["--base"], null],
  [["--base", "--output=x"], null],
  [["--all"], null],
  [[], null],
]) {
  test(`引数「${args.join(" ")}」の範囲`, () => assert.deepEqual(diffRange(args), expected));
}

for (const [title, status, expected] of [
  ["問題がなければ 0", 0, 0],
  ["問題があれば textlint の終了コードのまま", 1, 1],
  ["設定の間違いも textlint の終了コードのまま", 2, 2],
  ["動かせなければ 1", null, 1],
]) {
  test(`終了コード: ${title}`, () => assert.equal(exitCode({ status }), expected));
}

/** 道具をコマンドとして動かす。textlint の代わりに、決まった終了コードを返す npx を置く */
function command(args, npxStatus, npxMode = 0o755) {
  const root = mkdtempSync(join(tmpdir(), "lint-text-"));
  try {
    mkdirSync(join(root, "bin"));
    writeFileSync(join(root, "bin/npx"), `#!/bin/sh\necho "$@"\nexit ${npxStatus}\n`, { mode: npxMode });
    symlinkSync(execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).trim(), join(root, "bin/git"));
    writeFileSync(join(root, "a.md"), "");
    for (const git of [["init", "-q"], ["add", "a.md"]]) execFileSync("git", git, { cwd: root });
    return spawnSync(process.execPath, [fileURLToPath(new URL("lint-text.mjs", import.meta.url)), ...args], { cwd: root, encoding: "utf8", env: { ...process.env, PATH: npxMode === 0o755 ? `${join(root, "bin")}:${process.env.PATH}` : join(root, "bin") } });
  } finally {
    rmSync(root, { recursive: true });
  }
}

test("コマンド: 変えた文書を textlint に渡し、その終了コードで終わる", () => {
  const failed = command(["--staged"], 1);
  assert.match(failed.stdout, /textlint --config \S+\.textlintrc\.json -- a\.md/);
  assert.equal(failed.status, 1);
  assert.equal(command(["--staged"], 0).status, 0);
});

test("コマンド: textlint を動かせなければ、理由を出して 1 で終わる", () => {
  // git だけを置き、npx は実行できない形にする
  const { status, stderr } = command(["--staged"], 0, 0o644);
  assert.match(stderr, /textlint を動かせなかった: .*npx/);
  assert.equal(status, 1);
});

test("コマンド: 使い方が違えば 2 で終わる", () => {
  const { status, stderr } = command(["--all"], 0);
  assert.equal(status, 2);
  assert.match(stderr, /使い方/);
});
