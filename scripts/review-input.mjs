// 仕様: docs/maintaining.md#ai-レビューへの渡し方
// AI レビューに渡す文書の並び（review-input/action.yml の files）を読み、抜けと大きさを確かめる。外の部品は使わない。
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/** 渡す全文の上限。ai-review の scripts/guideline.mjs の MAX_GUIDELINE_BYTES の写しで、上げるときは向こうが先 */
export const MAX_BYTES = 110000;
/** 1 文書ごとに付く見出しの行と区切りの分。文書の名前の長さで変わるので、多めに見る */
export const HEADER_BYTES = 100;

/** action.yml の files の並びを読む。行がなければ空にする */
export function passedFiles(actionYml) {
  const list = actionYml.match(/^\s*files="([^"]*)"$/m)?.[1] ?? "";
  return list.split(" ").filter((file) => file !== "");
}

/**
 * 渡す文書の抜けと大きさを確かめる。
 * 欠けると INDEX.md と合わず、大きすぎると上限を超えて、どちらも各リポジトリのレビューが止まる
 * @param {string} root リポジトリの根
 * @param {string[]} required 渡さないといけない文書
 * @returns {{ errors: string[], bytes: number }}
 */
export function checkReviewInput(root, required) {
  const passed = passedFiles(readFileSync(join(root, "review-input/action.yml"), "utf8"));
  const errors = required.filter((file) => !passed.includes(file)).map((file) => `review-input/action.yml の files に ${file} がない`);
  const missing = passed.filter((file) => !existsSync(join(root, file)));
  errors.push(...missing.map((file) => `review-input/action.yml の files にある ${file} が、リポジトリにない`));
  const bytes = passed.filter((file) => !missing.includes(file)).reduce((sum, file) => sum + statSync(join(root, file)).size + HEADER_BYTES, 0);
  if (bytes > MAX_BYTES) errors.push(`AI レビューに渡す全文が約 ${bytes} バイトで、上限の ${MAX_BYTES} バイトを超える`);
  return { errors, bytes };
}
