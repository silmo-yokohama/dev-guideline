// 仕様: docs/maintaining.md#ai-レビューへの渡し方
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkReviewInput, HEADER_BYTES, MAX_BYTES, passedFiles } from "./review-input.mjs";

const action = (list) => `runs:\n  steps:\n    - run: |\n        files="${list}"\n        for f in $files; do cat "$f"; done\n`;

function check(actionYml, files, required) {
  const root = mkdtempSync(join(tmpdir(), "review-input-"));
  try {
    mkdirSync(join(root, "review-input"));
    writeFileSync(join(root, "review-input/action.yml"), actionYml);
    for (const [file, size] of Object.entries(files)) writeFileSync(join(root, file), "a".repeat(size));
    return checkReviewInput(root, required);
  } finally {
    rmSync(root, { recursive: true });
  }
}

test("files の並びを読む", () => {
  assert.deepEqual(passedFiles(action("README.md rules/a.md")), ["README.md", "rules/a.md"]);
});

test("files の行がなければ、渡さないといけない文書を全部、抜けとして止める", () => {
  assert.deepEqual(passedFiles("runs:\n"), []);
  assert.deepEqual(check("runs:\n", { "a.md": 1 }, ["a.md"]).errors, ["review-input/action.yml の files に a.md がない"]);
});

test("そろっていれば問題を出さず、大きさを返す", () => {
  assert.deepEqual(check(action("a.md b.md"), { "a.md": 10, "b.md": 20 }, ["a.md", "b.md"]), { errors: [], bytes: 30 + 2 * HEADER_BYTES });
});

test("並びにない文書を止める", () => {
  assert.deepEqual(check(action("a.md"), { "a.md": 1, "b.md": 1 }, ["a.md", "b.md"]).errors, ["review-input/action.yml の files に b.md がない"]);
});

test("並びにあって実物のない文書を止める", () => {
  assert.deepEqual(check(action("a.md b.md"), { "a.md": 1 }, ["a.md"]).errors, ["review-input/action.yml の files にある b.md が、リポジトリにない"]);
});

test("上限ちょうどは通し、1 バイト超えたら止める", () => {
  const limit = MAX_BYTES - HEADER_BYTES;
  assert.deepEqual(check(action("a.md"), { "a.md": limit }, ["a.md"]).errors, []);
  assert.match(check(action("a.md"), { "a.md": limit + 1 }, ["a.md"]).errors.join("\n"), /上限の 110000 バイトを超える/);
});
