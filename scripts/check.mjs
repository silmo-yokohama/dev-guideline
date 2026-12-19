// 仕様: README.md#このリポジトリを変えるとき
// 決まりの文書を確かめ、INDEX.md を作る。Node の標準だけで動く。
//   node scripts/check.mjs          確かめる（食い違いがあれば 1 で終わる）
//   node scripts/check.mjs --write  INDEX.md を作り直してから確かめる
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];

// 文書の並びと ID の頭。README の「文書の一覧」と同じ順にする
const RULE_FILES = [
  ["rules/roles.md", "ROLE"],
  ["rules/approval.md", "APV"],
  ["rules/workflow.md", "FLOW"],
  ["rules/agent.md", "AGT"],
  ["rules/secrets.md", "SEC"],
  ["rules/supply-chain.md", "DEP"],
  ["rules/quality.md", "QA"],
  ["rules/docs.md", "DOC"],
  ["rules/cost.md", "COST"],
];
const STRENGTHS = ["必須", "標準", "推奨"];
const CHECKERS = ["AI レビュー", "作業する AI"];

/** コードの囲み（```）の中の行を空にして返す。囲みの中の書き方を、ルールやリンクと読み違えないため */
function stripFences(text) {
  let inFence = false;
  return text.split("\n").map((line) => {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      return "";
    }
    return inFence ? "" : line;
  });
}

/** 1 つの文書からルールを読み出す */
function readRules(file, prefix) {
  const lines = stripFences(readFileSync(join(root, file), "utf8"));
  const rules = [];
  for (let i = 0; i < lines.length; i++) {
    const anchor = lines[i].match(/^<a id="([a-z]+-\d+)"><\/a>$/);
    if (!anchor) continue;
    // 目印のすぐあと（空行をはさむ）に、ID と題の見出しがあること
    let j = i + 1;
    while (j < lines.length && lines[j].trim() === "") j++;
    const heading = (lines[j] ?? "").match(/^### ([A-Z]+-\d{2}) (.+)$/);
    if (!heading) {
      errors.push(`${file}:${i + 1}: 目印 ${anchor[1]} のあとに「### ID 題」の見出しがない`);
      continue;
    }
    const [, id, title] = heading;
    if (anchor[1] !== id.toLowerCase()) errors.push(`${file}:${j + 1}: 目印 ${anchor[1]} と見出しの ID ${id} が違う`);
    if (!id.startsWith(`${prefix}-`)) errors.push(`${file}:${j + 1}: ${id} の頭がこの文書の ${prefix} でない`);
    // 次の見出しか目印までを、このルールの中身として読む
    let k = j + 1;
    const body = [];
    while (k < lines.length && !/^#{1,3} /.test(lines[k]) && !/^<a id=/.test(lines[k])) body.push(lines[k++]);
    const field = (name) => body.map((l) => l.match(new RegExp(`^- ${name}: (.+)$`))).find(Boolean)?.[1];
    const status = field("状態");
    const strength = field("強さ");
    const checker = field("確かめ方");
    if (status?.startsWith("廃止")) {
      rules.push({ id, title, file, strength: "廃止", checker: "" });
      continue;
    }
    if (!STRENGTHS.includes(strength)) errors.push(`${file}:${j + 1}: ${id} の強さ「${strength ?? "なし"}」が ${STRENGTHS.join("・")} のどれでもない`);
    if (!CHECKERS.includes(checker)) errors.push(`${file}:${j + 1}: ${id} の確かめ方「${checker ?? "なし"}」が ${CHECKERS.join("・")} のどれでもない`);
    if (strength === "標準" && checker === "作業する AI") errors.push(`${file}:${j + 1}: ${id} は確かめ方が作業する AI なので、標準にできない（README のルールの強さ）`);
    for (const name of ["決まり", "理由", "出典"]) {
      if (!body.some((l) => l.startsWith(`- ${name}:`))) errors.push(`${file}:${j + 1}: ${id} に「${name}」がない`);
    }
    rules.push({ id, title, file, strength, checker });
  }
  return rules;
}

/** INDEX.md の中身を作る */
function buildIndex(all) {
  const out = [
    "# ルールの一覧",
    "",
    "全部のルールの ID、強さ、確かめ方、題。`node scripts/check.mjs --write` で作るので、手で直さない。強さと確かめ方の意味は [README](README.md#ルールの形) にある。",
    "",
  ];
  for (const [file, prefix] of RULE_FILES) {
    const title = readFileSync(join(root, file), "utf8").match(/^# (.+)$/m)?.[1] ?? prefix;
    out.push(`## [${title}](${file})`, "", "| ID | 強さ | 確かめ方 | 題 |", "| --- | --- | --- | --- |");
    for (const r of all.filter((r) => r.file === file)) {
      out.push(`| [${r.id}](${file}#${r.id.toLowerCase()}) | ${r.strength} | ${r.checker} | ${r.title} |`);
    }
    out.push("");
  }
  // 最後の空行は 1 つにする（markdownlint の MD012）
  return out.join("\n").replace(/\n+$/, "");
}

/** GitHub が見出しから作る目印に近いものを作る */
function slug(text) {
  return text
    .replace(/`/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");
}

/** 文書の中の目印を集める */
function anchorsOf(path) {
  const anchors = new Set();
  const seen = new Map();
  for (const line of stripFences(readFileSync(path, "utf8"))) {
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

/** リポジトリの中の Markdown を集める */
function markdownFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === ".git" || name === "node_modules") return [];
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return markdownFiles(p);
    return name.endsWith(".md") ? [p] : [];
  });
}

/** 相対のリンクの行き先と目印が実在するかを確かめる */
function checkLinks() {
  for (const path of markdownFiles(root)) {
    const lines = stripFences(readFileSync(path, "utf8"));
    lines.forEach((line, i) => {
      const plain = line.replace(/`[^`]*`/g, "");
      for (const m of plain.matchAll(/\]\(([^)\s]+)\)/g)) {
        const target = m[1];
        if (/^[a-z]+:/i.test(target)) continue;
        const [file, anchor] = target.split("#");
        const dest = file === "" ? path : resolve(dirname(path), decodeURIComponent(file));
        const where = `${relative(root, path)}:${i + 1}`;
        if (!existsSync(dest)) {
          errors.push(`${where}: リンク先 ${target} がない`);
          continue;
        }
        if (anchor !== undefined && statSync(dest).isFile() && !anchorsOf(dest).has(decodeURIComponent(anchor))) {
          errors.push(`${where}: リンク先 ${target} に目印 #${anchor} がない`);
        }
      }
    });
  }
}

const all = RULE_FILES.flatMap(([file, prefix]) => readRules(file, prefix));
const counts = new Map();
for (const r of all) counts.set(r.id, (counts.get(r.id) ?? 0) + 1);
for (const [id, n] of counts) if (n > 1) errors.push(`${id} が ${n} か所にある`);

const index = buildIndex(all) + "\n";
const indexPath = join(root, "INDEX.md");
if (process.argv.includes("--write")) writeFileSync(indexPath, index);
if (!existsSync(indexPath) || readFileSync(indexPath, "utf8") !== index) {
  errors.push("INDEX.md がルールと食い違う。node scripts/check.mjs --write で作り直す");
}
checkLinks();

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`ルール ${all.length} 件、問題なし`);
