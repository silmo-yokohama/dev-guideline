// 仕様: README.md#このリポジトリを変えるとき
// 決まりの文書を確かめ、INDEX.md を作る。外の部品は使わない。
//   node scripts/check.mjs          確かめる（食い違いがあれば 1 で終わる）
//   node scripts/check.mjs --write  INDEX.md を作り直してから確かめる
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { linkErrors, stripFences } from "../tools/lib/markdown.mjs";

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
  ["rules/nextjs.md", "NEXT"],
  ["rules/cost.md", "COST"],
];
const STRENGTHS = ["必須", "標準", "推奨"];
const CHECKERS = ["AI レビュー", "作業する AI"];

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

/** リポジトリの中の Markdown を集める */
function markdownFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === ".git" || name === "node_modules") return [];
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return markdownFiles(p);
    return name.endsWith(".md") ? [p] : [];
  });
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
// ひな形が指す AI レビューのファイルは、写したあとに ai-review から足す（templates/README.md）
errors.push(...linkErrors(root, markdownFiles(root)).filter((e) => !/^templates\/project\/.*リンク先 (\.\.\/)*\.github\/ai-review(-rules\.yml|\.md) がない$/.test(e)));

// AI レビューに渡す文書の並び（review-input/action.yml）に、決まりの文書がそろっているか。
// 欠けると、INDEX.md と合わずに各リポジトリのレビューが止まる
const passed = readFileSync(join(root, "review-input/action.yml"), "utf8").match(/^\s*files="([^"]*)"$/m)?.[1].split(" ") ?? [];
for (const file of ["README.md", "INDEX.md", ...RULE_FILES.map(([f]) => f)]) {
  if (!passed.includes(file)) errors.push(`review-input/action.yml の files に ${file} がない`);
}
// ai-review の上限（scripts/guideline.mjs の MAX_GUIDELINE_BYTES）。見出しと区切りの分を、1 文書 100 バイトとして足す
const MAX_BYTES = 110000;
const bytes = passed.reduce((sum, file) => sum + statSync(join(root, file)).size + 100, 0);
if (bytes > MAX_BYTES) errors.push(`AI レビューに渡す全文が約 ${bytes} バイトで、上限の ${MAX_BYTES} バイトを超える`);

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`ルール ${all.length} 件、AI レビューに渡す全文は約 ${bytes} バイト、問題なし`);
