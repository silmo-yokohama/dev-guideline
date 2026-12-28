#!/usr/bin/env node
// 仕様: tools/README.md
// 各リポジトリの文書とコードのつながりを確かめる（DOC-09、DOC-22、QA-14）。Node の標準だけで動く。
//   npx --no-install check-docs   今いるリポジトリを確かめる（問題があれば 1 で終わる）
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { linkErrors, stripFences, targetError } from "./lib/markdown.mjs";
import { planErrors } from "./lib/plan.mjs";

const SPEC = "(?:OVW|SCR|PRC|API)";
const DESIGN = "(?:ARC|DAT)";
const NAME = "-[a-z0-9]+(?:-[a-z0-9]+)*";
const SPEC_ID = new RegExp(`^${SPEC}${NAME}$`);
const DESIGN_ID = new RegExp(`^${DESIGN}${NAME}$`);

/** ID を付けない見出し（DOC-22） */
const FREE_HEADINGS = new Set(["目的", "使う人と場面", "できること", "やらないこと", "言葉", "画面の一覧", "処理の一覧", "API の一覧", "データの一覧", "形を変えるとき"]);

/** 「仕様:」「設計:」の行を探すコードと設定のファイル */
const CODE = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs|css|sql|ya?ml|toml|py|sh)$|^\.githooks\//;

/** コメントの行の頭。形を足すときは、ここだけを直す */
const COMMENT = String.raw`(?:\/\/|\{?\/\*+|\*|#|--)`;
/** コメントだけの行にある「仕様:」「設計:」。全角のコロンも拾い、形の違いとして知らせる */
const CODE_REF = new RegExp(String.raw`^\s*${COMMENT}\s*(仕様|設計)\s*([:：])\s*(.*?)\s*(?:\*\/\}?)?$`);
/** ファイルの先頭のコメントに続けてよい行。空の行、コメント、"use client" のような指示、CSS の @charset */
const HEAD = new RegExp(String.raw`^\s*(?:$|${COMMENT}|["']use [^"']+["'];?\s*(?:\/\/.*)?$|@charset\b)`);
const DOC_REF = /^(仕様|設計|実装)\s*([:：])\s*(.*?)\s*$/;

/** 1 つのファイルがこの長さを超えたら、1 節を 1 ファイルに分ける目安（DOC-18） */
const LONG = 15000;

/** ID のつもりで書いた値の頭。書き間違いも知らせるため、大文字と小文字、あとの形は問わない */
const ID_LIKE = new RegExp(`^(?:${SPEC}|${DESIGN})-`, "i");

/**
 * 「仕様:」「設計:」の値が、何で指そうとしているか。説明の文なら undefined
 * @returns {"全体" | "URL" | "場所" | "ID" | undefined}
 */
export function placeKind(value) {
  if (value === "全体") return "全体";
  if (/^https?:\/\//.test(value)) return "URL";
  if (/^\S+\.md(#\S*)?$/.test(value)) return "場所";
  return ID_LIKE.test(value) ? "ID" : undefined;
}

/**
 * コードの「仕様:」「設計:」の行を集める。先頭のコメント（DOC-08）では、書き方の違いも知らせるため全部を拾う。
 * コードが始まったあとは、説明のコメントの「仕様: 並び順は…」を読み違えないよう、`placeKind()` で指す先と分かる行だけを拾う
 */
function codeRefs(text) {
  const lines = text.split("\n");
  const end = lines.findIndex((line) => !HEAD.test(line));
  return lines.flatMap((line, i) => {
    const m = line.match(CODE_REF);
    return m && (end === -1 || i < end || placeKind(m[3])) ? [{ line: i + 1, kind: m[1], colon: m[2], value: m[3] }] : [];
  });
}

/** 1 行の「仕様:」「設計:」を確かめる。ID への参照は refs に足す */
function readRef(root, exists, at, kind, colon, value, refs, errors) {
  if (colon !== ":") errors.push(`${at}: 「${kind}:」のコロンは半角で書く`);
  const place = kind === "仕様" ? placeKind(value) : "ID";
  // 開発や運用の決まりは、ID ではなく場所で指す（DOC-08）
  if (place === "全体" || place === "URL") return;
  if (place === "場所") {
    if (/^docs\/(specs|design)\//.test(value)) errors.push(`${at}: 仕様書と設計書は、場所ではなく ID で指す「${value}」`);
    else {
      const error = targetError(root, value, "", exists);
      if (error) errors.push(`${at}: 指す先 ${error}`);
    }
    return;
  }
  const form = kind === "仕様" ? SPEC_ID : DESIGN_ID;
  for (const id of value.split(", ")) {
    if (form.test(id)) refs.push({ id, at });
    else errors.push(`${at}: 「${kind}:」の書き方が違う「${id}」`);
  }
}

/** 渡されたファイルと、その親のフォルダだけを、あるものと見る。手元にあるだけのファイルを指すリンクは、CI で切れるため */
function knownPaths(root, files) {
  const known = new Set([root]);
  for (const file of files) {
    for (let path = join(root, file); !known.has(path); path = dirname(path)) known.add(path);
  }
  return (path) => known.has(path);
}

/**
 * リポジトリの文書を確かめる
 * @param {string} root リポジトリの根
 * @param {string[]} files 見るファイル（根からの道筋）
 * @returns {{ errors: string[], notes: string[], sections: number, refs: number }}
 */
export function checkDocs(root, files) {
  const errors = [];
  const notes = [];
  const sections = new Map();
  // アプリ全体にかかる節（OVW と「仕様: 全体」）。どこからも指されないのがふつうなので、知らせない
  const wide = new Set();
  const refs = [];
  const exists = knownPaths(root, files);
  // archive は当時の記録なので見ない。決定記録は、リンクだけを見る
  const live = files.filter((f) => !f.startsWith("docs/archive/"));

  for (const file of live.filter((f) => !f.startsWith("docs/decisions/"))) {
    const text = () => readFileSync(join(root, file), "utf8");
    if (CODE.test(file)) {
      for (const { line, kind, colon, value } of codeRefs(text())) readRef(root, exists, `${file}:${line}`, kind, colon, value, refs, errors);
      continue;
    }
    const place = file.match(/^docs\/(specs|design)\/.+\.md$/)?.[1];
    if (!place) continue;
    if (text().length > LONG) notes.push(`${file} が ${LONG} 字を超えた。1 節を 1 ファイルに分ける目安（DOC-18）`);
    let open = null;
    const close = () => {
      if (open) errors.push(`${open.at}: ${open.id} に「仕様:」の行がない`);
      open = null;
    };
    stripFences(text()).forEach((line, i) => {
      const at = `${file}:${i + 1}`;
      const heading = line.match(/^## (.+?)\s*$/)?.[1];
      if (heading) {
        close();
        const id = heading.split(" ")[0];
        const form = place === "specs" ? SPEC_ID : DESIGN_ID;
        if (form.test(id)) {
          if (sections.has(id)) errors.push(`${at}: ${id} が 2 つある（もう 1 つは ${sections.get(id)}）`);
          else sections.set(id, at);
          if (id.startsWith("OVW-")) wide.add(id);
          if (place === "design") open = { id, at };
        } else if (SPEC_ID.test(id) || DESIGN_ID.test(id)) {
          errors.push(`${at}: ${id} の頭が、docs/${place}/ の節のものでない`);
        } else if (!FREE_HEADINGS.has(heading)) {
          errors.push(`${at}: 節に ID がない「${heading}」`);
        }
        return;
      }
      const m = line.match(DOC_REF);
      if (!m) return;
      if (place === "specs") {
        // 「仕様:」で始まる文は仕様書の本文にもありうるので、設計とコードを指す行だけを止める
        if (m[1] !== "仕様") errors.push(`${at}: 仕様書から「${m[1]}:」で指さない。設計書とコードの側に「仕様:」を書く`);
        return;
      }
      if (m[1] !== "仕様") {
        errors.push(`${at}: 設計書に書くのは「仕様:」だけ`);
        return;
      }
      if (open && m[3] === "全体") wide.add(open.id);
      open = null;
      readRef(root, exists, at, m[1], m[2], m[3], refs, errors);
    });
    close();
  }

  for (const { id, at } of refs) if (!sections.has(id)) errors.push(`${at}: ${id} がどこにもない`);
  const used = new Set(refs.map((r) => r.id));
  const unused = [...sections.keys()].filter((id) => !used.has(id) && !wide.has(id));
  if (unused.length > 0) notes.push(`どこからも指されていない節: ${unused.join("、")}`);

  if (files.includes("docs/roadmap.md")) errors.push(...planErrors(readFileSync(join(root, "docs/roadmap.md"), "utf8"), files));
  errors.push(...linkErrors(root, live.filter((f) => f.endsWith(".md")).map((f) => join(root, f)), exists));
  return { errors, notes, sections: sections.size, refs: refs.length };
}

/** Git に足したファイル。足していないものは CI にないので見ない。見ると、手元と CI で結果が変わる */
export function repoFiles(root) {
  return execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" })
    .split("\0")
    .filter((f) => f !== "" && existsSync(join(root, f)));
}

/**
 * コミット前の検査に実行の権限があるか。ないと Git は注意を出すだけで飛ばす
 * @param {string} stage `git ls-files --stage -- .githooks/pre-commit` の出力。ファイルがなければ空
 */
export function hookErrors(stage) {
  if (stage === "" || stage.startsWith("100755 ")) return [];
  return [".githooks/pre-commit に実行の権限がない。git update-index --chmod=+x .githooks/pre-commit で付ける"];
}

function main() {
  const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
  const { errors, notes, sections, refs } = checkDocs(root, repoFiles(root));
  errors.push(...hookErrors(execFileSync("git", ["ls-files", "--stage", "--", ".githooks/pre-commit"], { cwd: root, encoding: "utf8" })));
  for (const note of notes) console.log(`知らせ: ${note}`);
  for (const error of errors) console.error(error);
  console.log(`節 ${sections}、参照 ${refs}、問題 ${errors.length}`);
  return errors.length > 0 ? 1 : 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main();
