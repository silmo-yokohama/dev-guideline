// 仕様: tools/README.md
// Markdown の見出し、目印、リンクを読む。scripts/check.mjs と tools/check-docs.mjs が使う。Node の標準だけで動く。
import { existsSync, readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";

/** コードの囲み（``` と ~~~）の中の行を空にして返す。囲みの中の書き方を、見出しやリンクと読み違えないため */
export function stripFences(text) {
  let fence = null;
  return text.split("\n").map((line) => {
    const mark = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (fence) {
      // 閉じるのは、開いたときと同じ記号で、同じ長さ以上のとき。中に短い囲みを書けるようにするため
      if (mark && mark[0] === fence[0] && mark.length >= fence.length) fence = null;
      return "";
    }
    if (mark) {
      fence = mark;
      return "";
    }
    return line;
  });
}

/**
 * GitHub が見出しから作る目印に近いものを作る。残すのは、文字、結合文字、10 進の数字、_ の仲間、- だけで、半角の空白を - に変える。
 * ① のような記号の数字と、全角の空白は消え、Ⓐ のような丸の中の英字は残る（github-slugger が GitHub の表示から取った見本で確かめた）
 */
export function slug(text) {
  return text
    .replace(/`/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .trim()
    .toLowerCase()
    .replace(/[^\p{Alphabetic}\p{M}\p{Nd}\p{Pc} -]/gu, "")
    .replace(/ /g, "-");
}

/** 文書の中の目印を集める */
export function anchorsOf(text) {
  const anchors = new Set();
  const seen = new Map();
  for (const line of stripFences(text)) {
    for (const m of line.matchAll(/<a id="([^"]+)"><\/a>/g)) anchors.add(m[1]);
    const h = line.match(/^#{1,6} (.+)$/);
    if (h) {
      const base = slug(h[1]);
      const n = seen.get(base) ?? 0;
      anchors.add(n === 0 ? base : `${base}-${n}`);
      seen.set(base, n + 1);
    }
  }
  return anchors;
}

/** %20 などを戻す。% がそのまま入った名前なら、そのまま使う */
function decode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** 文のリンク。道筋の中の括弧（Next.js の src/app/(site)/ など）と、題（"…"）を許す */
const INLINE = /\]\(((?:[^()\s]|\([^()\s]*\))+)(?:\s+"[^"]*")?\)/g;
/** 参照の形のリンクの定義（[名前]: 先 "題"）。脚注（[^1]:）と、題でない文が続く行（[注意]: ここは 大事）は外す */
const DEFINITION = /^ {0,3}\[(?!\^)[^\]]+\]:\s*([^\s`]\S*)(?:\s+(?:"[^"]*"|'[^']*'|\([^()]*\)))?\s*$/;

/**
 * 指す先のファイルと目印が実在するかを確かめ、問題があれば説明を返す
 * @param {string} base 道筋の起点になるフォルダ
 * @param {string} target リンクの先（`場所#目印`）
 * @param {string} self `#目印` だけのときに見る文書
 * @param {(path: string) => boolean} exists 絶対の道筋を受け取り、あるものと見るかを返す
 */
export function targetError(base, target, self, exists = existsSync) {
  const [file, anchor] = target.split("#").map(decode);
  const dest = file === "" ? self : resolve(base, file);
  if (!exists(dest)) return `${target} がない`;
  // 目印を見るのは Markdown だけ。コードの行（page.tsx#L10）は見ない
  if (anchor !== undefined && dest.endsWith(".md") && !anchorsOf(readFileSync(dest, "utf8")).has(anchor)) {
    return `${target} に目印 #${anchor} がない`;
  }
  return null;
}

/**
 * 文書の中の相対のリンクを確かめる
 * @param {string} root リポジトリの根
 * @param {string[]} paths Markdown のファイル（絶対の道筋）
 * @param {(path: string) => boolean} exists targetError と同じ
 * @returns {string[]} 見つかった問題
 */
export function linkErrors(root, paths, exists = existsSync) {
  const errors = [];
  for (const path of paths) {
    stripFences(readFileSync(path, "utf8")).forEach((line, i) => {
      const plain = line.replace(/`[^`]*`/g, "");
      // コードの形を消すと、後ろの文だけが先に見える（[注意]: `a` を見る）ので、定義を探すときは印を残す
      const definition = line.replace(/`[^`]*`/g, "`").match(DEFINITION);
      for (const target of definition ? [definition[1]] : [...plain.matchAll(INLINE)].map((m) => m[1])) {
        if (/^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
        // / で始まるものは、GitHub と同じくリポジトリの根から見る
        const error = target.startsWith("/") ? targetError(root, `.${target}`, path, exists) : targetError(dirname(path), target, path, exists);
        if (error) errors.push(`${relative(root, path)}:${i + 1}: リンク先 ${error}`);
      }
    });
  }
  return errors;
}
