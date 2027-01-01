// 仕様: docs/maintaining.md#このリポジトリを変えるとき
// ひな形と、各リポジトリが使う道具が食い違っていないかを確かめる
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, matchesGlob, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkDocs } from "./check-docs.mjs";
import { BASE, STATES } from "./lib/plan.mjs";

const source = fileURLToPath(new URL("../templates/project", import.meta.url));

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

// ひな形を写して {…} を埋めたリポジトリを作り、edit で直してから check-docs に通す
const checkFilled = (edit = () => {}) => {
  const root = mkdtempSync(join(tmpdir(), "templates-"));
  try {
    cpSync(source, root, { recursive: true });
    // AI レビューの 3 つは ai-review から写す（templates/README.md）
    writeFileSync(join(root, ".github/ai-review.md"), "");
    writeFileSync(join(root, ".github/ai-review-rules.yml"), "");
    writeFileSync(join(root, ".github/workflows/ai-review.yml"), "");
    const files = walk(root).map((f) => relative(root, f));
    let n = 0;
    for (const file of files.filter((f) => f.endsWith(".md"))) {
      const text = readFileSync(join(root, file), "utf8")
        .replace(/^仕様: \{.*\}$/gm, "仕様: 全体")
        .replace(/\{英語の名前\}/g, () => `x${n++}`);
      writeFileSync(join(root, file), text);
    }
    edit(root);
    return checkDocs(root, files.filter((f) => existsSync(join(root, f))));
  } finally {
    rmSync(root, { recursive: true });
  }
};

// ひな形の計画に、OK の日とタスクの状態を書き込む
const fillPlan = (ok, states) => (root) => {
  const file = join(root, "docs/roadmap.md");
  const before = readFileSync(file, "utf8");
  let text = before.replace("**計画の OK:** まだ", `**計画の OK:** ${ok}`);
  for (const [id, state] of Object.entries(states)) text = text.replace(new RegExp(`^(\\| ${id} \\|.*\\|)  \\|$`, "m"), `$1 ${state} |`);
  assert.notEqual(text, before);
  for (const [id, state] of Object.entries(states)) assert.match(text, new RegExp(`^\\| ${id} \\|.*\\| ${state} \\|$`, "m"));
  writeFileSync(file, text);
};

test("ひな形を埋めたものが check-docs を通る", () => {
  const { errors, sections } = checkFilled();
  assert.deepEqual(errors, []);
  assert.ok(sections > 10);
});

test("ひな形の計画で、土台が完了なら次のタスクを始められる", () => {
  assert.deepEqual(checkFilled(fillPlan("2026-12-23", { T1: "完了", T2: "作業中" })).errors, []);
});

test("土台に release.yml を入れなくても check-docs を通る", () => {
  assert.deepEqual(checkFilled((root) => rmSync(join(root, ".github/workflows/release.yml"))).errors, []);
});

test("ひな形の計画で、OK の前に始めると止める", () => {
  assert.match(checkFilled(fillPlan("まだ（返事待ち）", { T1: "作業中" })).errors.join("\n"), /日付がない/);
});

test("土台のファイルの一覧が、ひな形と ai-review から写すものにある", () => {
  const files = new Set([...walk(source).map((f) => relative(source, f)), ".github/workflows/ai-review.yml"]);
  assert.deepEqual(BASE.filter((f) => !files.has(f)), []);
});

// Vercel は、当たる決まりのどれかが true ならデプロイし、どれにも当たらないブランチもデプロイする。
// 出どころ: https://vercel.com/docs/project-configuration/git-configuration の「Branches matching multiple rules」と git.deploymentEnabled の既定。
// 期待値は FLOW-15（main と release だけ）と FLOW-03（release の名前の形）から取る
test("ひな形の vercel.json は、main と release だけをデプロイする", () => {
  const { deploymentEnabled } = JSON.parse(readFileSync(join(source, "vercel.json"), "utf8")).git;
  const deploys = (branch) => {
    const hits = Object.entries(deploymentEnabled).filter(([pattern]) => matchesGlob(branch, pattern));
    return hits.length === 0 || hits.some(([, enabled]) => enabled);
  };
  for (const branch of ["main", "release/v2", "release/2026-spring"]) assert.ok(deploys(branch), branch);
  for (const branch of ["fix", "feat/x", "claude/a-b", "dependabot/npm_and_yarn/next-16.5.2", "feat/release/x", "release", "release/v2/fix", "mainline", "main-old", "main/x"]) assert.ok(!deploys(branch), branch);
});

test("ひな形のワークフローが呼ぶ部品が、このリポジトリにある", () => {
  for (const name of ["release.yml", "version.yml", "branches.yml"]) {
    const [, path] = readFileSync(join(source, ".github/workflows", name), "utf8").match(/uses: silmo-yokohama\/dev-guideline\/(\S+)@\{SHA\} #/);
    assert.ok(existsSync(fileURLToPath(new URL(`../${path}/action.yml`, import.meta.url))), path);
  }
});

test("計画の状態の言葉が、ひな形の説明と同じ", () => {
  const line = readFileSync(join(source, "docs/roadmap.md"), "utf8").match(/^- \*\*状態:\*\* (.+?)のどれか/m)[1];
  assert.deepEqual([...line.matchAll(/「([^」]+)」/g)].map((m) => (m[1] === "（空）" ? "" : m[1])).sort(), [...STATES].sort());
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
