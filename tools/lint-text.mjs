#!/usr/bin/env node
// 仕様: tools/README.md
// 変えた文書だけを、このリポジトリの textlint の決まりで確かめる（DOC-23）。公開リポジトリで使う。
//   npx --no-install lint-text --staged       コミットする文書
//   npx --no-install lint-text --base <SHA>   そのコミットから分かれたあとに変えた文書
import { execFileSync, spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * git diff --name-status -z の出力から、確かめる文書を選ぶ。
 * archive は当時の記録、決定記録はマージしたら書き換えないもの（DOC-13）なので、決定記録は足したときだけ見る
 * @param {string} output
 */
export function pickDocs(output) {
  const parts = output.split("\0").filter((p) => p !== "");
  const docs = [];
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const [status, file] = [parts[i], parts[i + 1]];
    if (!file.endsWith(".md") || file.startsWith("docs/archive/")) continue;
    if (file.startsWith("docs/decisions/") && file !== "docs/decisions/README.md" && status !== "A") continue;
    docs.push(file);
  }
  return docs;
}

/** 引数を、git diff に渡す範囲に変える。使い方が違えば null */
export function diffRange([mode, base]) {
  if (mode === "--staged") return ["--cached"];
  // - で始まる値は、git がオプションとして読む
  if (mode === "--base" && base && !base.startsWith("-")) return [`${base}...HEAD`];
  return null;
}

/** 動かした textlint の結果を、この道具の終了コードにする。動かせなかったとき（status が null）も失敗にする */
export function exitCode(run) {
  return run.status ?? 1;
}

function main(args) {
  const range = diffRange(args);
  if (!range) {
    console.error("使い方: lint-text --staged か、lint-text --base <SHA>");
    return 2;
  }
  // 名前を変えた文書は、消したものと足したものの 2 つとして出させる
  const out = execFileSync("git", ["diff", "--name-status", "-z", "--no-renames", "--diff-filter=AM", ...range], { encoding: "utf8" });
  const docs = pickDocs(out);
  if (docs.length === 0) {
    console.log("確かめる文書はない");
    return 0;
  }
  const config = fileURLToPath(new URL("../.textlintrc.json", import.meta.url));
  const run = spawnSync("npx", ["--no-install", "textlint", "--config", config, "--", ...docs], { stdio: "inherit" });
  if (run.error) console.error(`textlint を動かせなかった: ${run.error.message}`);
  if (run.status === 0) console.log(`文書 ${docs.length} 件、問題なし`);
  return exitCode(run);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
