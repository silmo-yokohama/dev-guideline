// 仕様: release/README.md
// 作業用の git のリポジトリを作り、main に入ってから版が出るまでの流れを、action のステップごと動かして確かめる。
// GitHub に書き込む gh だけを、作業用のリポジトリにタグを付ける偽物に替える
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("site-version.mjs", import.meta.url));
const PUBLISH = fileURLToPath(new URL("../release/action.yml", import.meta.url));
const CHECK = fileURLToPath(new URL("../release/check/action.yml", import.meta.url));
const CHANGELOG = "src/data/changelog.json";

/** 偽物の gh。渡された引数を残し、FAIL があれば失敗する。成功すれば、GitHub と同じくコミットにタグを付ける */
const FAKE_GH = `#!/bin/sh
echo "$@" >> "$TEMP_DIR/gh.log"
[ -z "$FAIL" ] || { echo "HTTP 403" >&2; exit 1; }
[ -n "$GH_TOKEN" ] || exit 1
git tag "$3" "$GITHUB_SHA"
`;

let temp;
let repo;

const git = (...args) => execFileSync("git", args, { cwd: repo, encoding: "utf8" }).trim();

/** PR が main に入ったのと同じ形のコミットを作る。変えるファイルを渡せる */
function merge(title, files = {}, body = "") {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(repo, path)), { recursive: true });
    writeFileSync(join(repo, path), JSON.stringify(content));
  }
  git("add", ".");
  git("commit", "--quiet", "--allow-empty", "-m", title, "-m", body);
}

/** 今のコミットを、GitHub の側のブランチにする */
const pushTo = (branch) => git("update-ref", `refs/remotes/origin/${branch}`, "HEAD");

function run(...args) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: repo, encoding: "utf8" });
  return { status, output: stdout.trim(), error: stderr };
}

/** action.yml から、名前の付いたステップの run を抜き出す */
function stepScript(file, name) {
  const lines = readFileSync(file, "utf8").split("\n");
  const start = lines.indexOf(`    - name: ${name}`);
  assert.notEqual(start, -1, `${name} のステップがない`);
  const at = lines.findIndex((line, index) => index > start && line.startsWith("      run: "));
  const inline = lines[at].slice("      run: ".length);
  if (inline !== "|") return inline;
  const end = lines.findIndex((line, index) => index > at && line !== "" && !line.startsWith("        "));
  return lines.slice(at + 1, end === -1 ? undefined : end).join("\n");
}

/** action.yml から、名前の付いたステップの if を抜き出す */
const stepIf = (file, name) => readFileSync(file, "utf8").match(new RegExp(`^    - name: ${name}\n      if: (.+)$`, "m"))?.[1];

/** ステップを、GitHub Actions と同じ bash の動かし方で動かす */
function runStep(file, name, env) {
  const { status, stdout, stderr } = spawnSync("bash", ["--noprofile", "--norc", "-eo", "pipefail", "-c", stepScript(file, name)], {
    cwd: repo,
    encoding: "utf8",
    env: { ...process.env, PATH: `${join(temp, "bin")}${delimiter}${process.env.PATH}`, GITHUB_ACTION_PATH: dirname(file), RUNNER_TEMP: temp, TEMP_DIR: temp, GITHUB_OUTPUT: join(temp, "output"), ...env },
  });
  return { status, output: stdout, error: stderr };
}

/** main が変わったあとに動く分。出した版のタグと本文を返す。何も出さなければ undefined */
function publish({ changelog = "", fail = "" } = {}) {
  rmSync(join(temp, "output"), { force: true });
  const decided = runStep(PUBLISH, "次の版のタグと本文を決める", {});
  assert.deepEqual({ status: decided.status, error: decided.error }, { status: 0, error: "" });
  const tag = readFileSync(join(temp, "output"), "utf8").match(/^tag=(.*)$/m)[1];
  if (!tag) return undefined;
  // 本物では手元の履歴に今のタグが付かないので、公開より先に、番号の確かめの結果を取っておく
  const verified = changelog ? runStep(PUBLISH, "サイトの更新履歴の番号を確かめる", { CHANGELOG: changelog }) : undefined;
  const published = runStep(PUBLISH, "タグとリリースノートを公開する", { GH_TOKEN: "x", TAG: tag, GITHUB_REPOSITORY: "o/r", GITHUB_SHA: git("rev-parse", "HEAD"), FAIL: fail });
  return { tag, note: readFileSync(join(temp, "note.md"), "utf8"), published, verified };
}

/** PR の検査 */
const check = (title, { base = "main", head = "claude/x", changelog = "" } = {}) => runStep(CHECK, "題と更新履歴の番号", { PR_TITLE: title, BASE_REF: base, HEAD_REF: head, CHANGELOG: changelog });

const entry = (version) => ({ version });

beforeEach(() => {
  temp = mkdtempSync(join(tmpdir(), "site-version-"));
  repo = join(temp, "repo");
  mkdirSync(join(temp, "bin"));
  mkdirSync(repo);
  writeFileSync(join(temp, "bin/gh"), FAKE_GH, { mode: 0o755 });
  git("init", "--quiet", "--initial-branch=main");
  git("config", "user.name", "test");
  git("config", "user.email", "test@example.com");
  git("config", "core.hooksPath", "/dev/null");
  merge("fix: 前の版 (#1)", { "package.json": { dependencies: { next: "1.0.0" } }, [CHANGELOG]: [entry("2.0.1")] });
  git("tag", "v2.0.1");
  pushTo("main");
});

afterEach(() => rmSync(temp, { recursive: true, force: true }));

test("文書の PR、部品の更新の PR、機能の PR が、入るたびに次の版になる", () => {
  merge("docs: 手順を直す (#2)");
  const docs = publish();
  assert.equal(docs.tag, "v2.0.2");
  assert.equal(docs.note, "## 変わったこと\n\n- docs: 手順を直す (#2)\n");
  merge("Bump next from 1.0.0 to 1.0.1 (#3)", { "package.json": { dependencies: { next: "1.0.1" } } });
  const dependabot = publish();
  assert.equal(dependabot.tag, "v2.0.3");
  assert.match(dependabot.note, /^- `next` `1\.0\.0` → `1\.0\.1`$/m);
  merge("feat: 画面を足す (#4)");
  assert.equal(publish().tag, "v2.1.0");
  assert.equal(git("rev-parse", "v2.1.0"), git("rev-parse", "HEAD"));
});

test("gh には、版のタグ、リポジトリ、そのコミット、本文のファイルを渡す", () => {
  merge("docs: 手順を直す (#2)");
  publish();
  assert.equal(readFileSync(join(temp, "gh.log"), "utf8").trim(), `release create v2.0.2 --repo o/r --target ${git("rev-parse", "HEAD")} --title v2.0.2 --notes-file ${temp}/note.md`);
});

test("公開に失敗したらジョブが失敗し、その分は次の版にまとめて載る", () => {
  merge("feat: 画面を足す (#2)");
  const failed = publish({ fail: "1" });
  assert.equal(failed.published.status, 1);
  assert.equal(git("tag", "--list"), "v2.0.1");
  merge("chore: 監視を替える (#3)");
  const next = publish();
  assert.equal(next.tag, "v2.1.0");
  assert.equal(next.note, "## 変わったこと\n\n- feat: 画面を足す (#2)\n- chore: 監視を替える (#3)\n");
});

test("続けて入っても、順番に動かせば 1 つずつ別の版になる", () => {
  merge("fix: 1 つ目 (#2)");
  merge("fix: 2 つ目 (#3)");
  git("checkout", "--quiet", "HEAD~1");
  assert.equal(publish().tag, "v2.0.2");
  git("checkout", "--quiet", "main");
  const second = publish();
  assert.equal(second.tag, "v2.0.3");
  assert.equal(second.note, "## 変わったこと\n\n- fix: 2 つ目 (#3)\n");
});

test("やり直しと、あとから動いた古いコミットの実行では、版を出さない", () => {
  merge("fix: 1 つ目 (#2)");
  merge("fix: 2 つ目 (#3)");
  assert.equal(publish().tag, "v2.0.2");
  assert.equal(publish(), undefined);
  git("checkout", "--quiet", "HEAD~1");
  assert.equal(publish(), undefined);
});

test("版のタグが 1 つもなければ 1.0.0 を出し、前の変更は並べない", () => {
  git("tag", "--delete", "v2.0.1");
  git("tag", "v1");
  merge("chore: 版を出し始める (#2)");
  const first = publish();
  assert.equal(first.tag, "v1.0.0");
  assert.match(first.note, /chore: 版を出し始める \(#2\)/);
  assert.doesNotMatch(first.note, /前の版|部品の版/);
  merge("fix: 直す (#3)");
  assert.equal(publish().tag, "v1.0.1");
});

test("履歴が途中までしかなければ、版を出さずに止まる", () => {
  merge("fix: 直す (#2)");
  const shallow = join(temp, "shallow");
  execFileSync("git", ["clone", "--quiet", "--depth=1", "--no-tags", `file://${repo}`, shallow]);
  const note = join(temp, "shallow.md");
  const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, "note", note], { cwd: shallow, encoding: "utf8" });
  assert.deepEqual({ status, stdout, wrote: existsSync(note) }, { status: 1, stdout: "", wrote: false });
  assert.match(stderr, /履歴が途中まで/);
});

test("更新履歴の番号がずれても版は出し、ずれは失敗で知らせる", () => {
  merge("chore: 先に入った PR (#2)");
  publish({ changelog: CHANGELOG });
  merge("fix: 表示を直す (#3)", { [CHANGELOG]: [entry("2.0.2"), entry("2.0.1")] });
  const late = publish({ changelog: CHANGELOG });
  assert.equal(late.tag, "v2.0.3");
  assert.equal(late.published.status, 0);
  assert.equal(late.verified.status, 1);
  assert.match(late.verified.error, /2\.0\.3 に直す/);
});

test("PR の検査: 題の形を確かめる", () => {
  assert.equal(check("fix: 直す").status, 0);
  const bad = check("直す");
  assert.equal(bad.status, 1);
  assert.match(bad.error, /::error::PR の題が「種類: 変えたこと」の形でない/);
  assert.equal(check('fix: $(touch hacked) `touch hacked` "; touch hacked').status, 0);
  assert.equal(check("--help").status, 1);
  assert.ok(!existsSync(join(repo, "hacked")));
});

test("PR の検査: Dependabot の PR では、題を見ない", () => {
  assert.equal(stepIf(CHECK, "題と更新履歴の番号"), "github.event.pull_request.user.login != 'dependabot[bot]'");
});

test("PR の検査: 更新履歴に足した番号を確かめる。場所の書き間違いは知らせる", () => {
  merge("Merge", { [CHANGELOG]: [entry("2.0.2"), entry("2.0.1")] });
  assert.equal(check("fix: 直す", { changelog: CHANGELOG }).status, 0);
  assert.match(check("feat: 足す", { changelog: CHANGELOG }).error, /2\.1\.0 に直す/);
  assert.equal(check("feat: 足す").status, 0);
  assert.match(check("fix: 直す", { changelog: "no.json" }).error, /no\.json がない/);
});

test("PR の検査: release にためるタスクは、release からだけ main に入れる", () => {
  const plan = (state) => `**計画の OK:** 2027-01-01\n\n## 作る順番\n\n| 番号 | 中身 | 入れ先 | 状態 |\n| --- | --- | --- | --- |\n| T1 | 土台 | main | 完了 |\n| T2 | 画面 | \`release/v1\` | ${state} |\n| T3 | 計算 | \`release/v1\` |  |\n`;
  const write = (path, text) => {
    mkdirSync(dirname(join(repo, path)), { recursive: true });
    writeFileSync(join(repo, path), text);
    git("add", ".");
    git("commit", "--quiet", "-m", "x");
  };
  write("docs/roadmap.md", plan(""));
  pushTo("main");
  assert.equal(check("fix: 直す").status, 0);
  write("docs/roadmap.md", plan("完了"));
  assert.match(check("feat: 画面を作る").error, /T2 の入れ先は release\/v1/);
  assert.equal(check("feat: 画面を作る", { head: "release/v1" }).status, 0);
  write("docs/roadmap.md", plan(""));
  write(".github/workflows/release.yml", "");
  assert.match(check("chore: 版を出す").error, /release の側で足す/);
});

test("PR の検査: 更新履歴の JSON が壊れているか形が違えば、直す所を知らせる", () => {
  const broken = (text) => {
    writeFileSync(join(repo, CHANGELOG), text);
    return check("fix: 直す", { changelog: CHANGELOG });
  };
  const syntax = broken('[{"version":"2.0.2"},]');
  assert.equal(syntax.status, 1);
  assert.match(syntax.error, /^::error::更新履歴のファイル src\/data\/changelog\.json を JSON として読めない/m);
  assert.match(broken('{"version":"2.0.2"}').error, /^::error::更新履歴のファイル src\/data\/changelog\.json が配列でない/m);
});

test("PR の検査: 出した版の更新履歴が違う形でも、今の形が正しければ通す", () => {
  merge("fix: 前の版 (#2)", { [CHANGELOG]: { items: [] } });
  git("tag", "v2.0.2");
  merge("Merge", { [CHANGELOG]: [entry("2.0.3"), entry("2.0.2")] });
  const { status, error } = check("fix: 更新履歴の形を直す", { changelog: CHANGELOG });
  assert.equal(status, 0);
  assert.match(error, /^::warning::v2\.0\.2 の更新履歴を読めないので、番号を見ない/);
});

test("PR の検査: 更新履歴の番号に改行があっても、別のコマンドとして出さない", () => {
  merge("Merge", { [CHANGELOG]: [entry("9%\r\n::notice::なりすまし"), entry("2.0.1")] });
  const { status, error } = check("fix: 直す", { changelog: CHANGELOG });
  assert.equal(status, 1);
  assert.deepEqual(error.trim().split(/[\r\n]+/), ["::error::更新履歴のいちばん上の番号が 9%25%0D%0A::notice::なりすまし になっている。2.0.2 に直す"]);
});

test("更新履歴を前から持つサイトでも、最初の版で止まらない", () => {
  git("tag", "--delete", "v2.0.1");
  merge("Merge", { [CHANGELOG]: [entry("1.0.0"), entry("0.2.0"), entry("0.1.0")] });
  assert.equal(check("feat: 足す", { changelog: CHANGELOG }).status, 0);
});

test("更新履歴のファイルを移すだけの PR と、過去の分ごと初めて置く PR は通す", () => {
  merge("Merge", { "content/changelog.json": [entry("2.0.1"), entry("2.0.0")] });
  assert.equal(check("chore: 更新履歴の場所を移す", { changelog: "content/changelog.json" }).status, 0);
});

test("公開できていない分が main にあれば、PR の版にも数える", () => {
  merge("feat: 画面を足す (#2)", { [CHANGELOG]: [entry("2.1.0"), entry("2.0.1")] });
  pushTo("main");
  merge("Merge abc into def");
  assert.equal(run("next", "fix: 公開を直す").output, "2.1.0");
  assert.equal(check("fix: 公開を直す", { changelog: CHANGELOG }).status, 0);
});

test("既定のブランチが main でなくても使える", () => {
  git("branch", "--move", "master");
  git("update-ref", "-d", "refs/remotes/origin/main");
  pushTo("master");
  merge("Merge");
  assert.equal(check("fix: 直す", { base: "master" }).status, 0);
  assert.equal(run("next", "feat: 足す", "--base", "origin/master").output, "2.1.0");
  git("symbolic-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/master");
  assert.equal(run("next", "feat: 足す").output, "2.1.0");
});

for (const args of [["next"], ["note"], ["other"], ["next", "fix: 直す", "--unknown"], []]) {
  test(`使い方の違う呼び出し「${args.join(" ")}」は、使い方を出して失敗する`, () => {
    const { status, error } = run(...args);
    assert.equal(status, 1);
    assert.match(error, /使い方/);
  });
}
