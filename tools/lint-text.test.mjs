// 仕様: rules/docs.md#doc-23
import assert from "node:assert/strict";
import { test } from "node:test";
import { pickDocs } from "./lint-text.mjs";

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
