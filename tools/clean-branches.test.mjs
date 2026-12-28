// 仕様: branches/README.md
// GitHub の代わりに手元の git のリポジトリを置き、action のステップを動かして、消えるものと残るものを確かめる。
// PR の一覧を返す gh だけを偽物に替える
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const ACTION = fileURLToPath(new URL("../branches/action.yml", import.meta.url));
const TEMPLATE = fileURLToPath(new URL("../templates/project/.github/workflows/branches.yml", import.meta.url));
const OWN = fileURLToPath(new URL("../.github/workflows/branches.yml", import.meta.url));

/** 偽物の gh。PR の一覧は、置いてあるページのファイルを返す。なければ失敗する。先に MOVE を動かして、読んだあとの変化を作る */
const FAKE_GH = `#!/bin/sh
[ "$GH_TOKEN" = "x" ] || exit 1
case "$2" in
  repos/o/r) echo '{"default_branch":"main"}' ;;
  *page=*) [ -z "$MOVE" ] || sh -c "$MOVE" >&2; cat "$TEMP_DIR/page\${2##*page=}.json" ;;
  *) exit 1 ;;
esac
`;

let temp;
let remote;

const git = (...args) => execFileSync("git", args, { cwd: remote, encoding: "utf8" }).trim();
const branches = () => git("for-each-ref", "--format=%(refname:lstrip=2)", "refs/heads/").split("\n");

/** main から 1 つコミットを足したブランチを作り、先頭を返す */
function branch(name, { from = "main", date = "2026-01-01T00:00:00Z" } = {}) {
  const sha = execFileSync("git", ["commit-tree", `${from}^{tree}`, "-p", from, "-m", name], { cwd: remote, encoding: "utf8", env: { ...process.env, ...ids(date) } }).trim();
  git("update-ref", `refs/heads/${name}`, sha);
  return sha;
}

const ids = (date) => ({ GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.com", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.com", GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date });

/** GitHub の API が返す形の PR */
const pull = (number, head, sha, over = {}) => ({
  number,
  state: "closed",
  merged_at: "2026-01-02T00:00:00Z",
  user: { login: "someone" },
  base: { ref: "main", repo: { full_name: "o/r" } },
  head: { ref: head, sha, repo: { full_name: "o/r" } },
  ...over,
});

const pages = (...list) => list.forEach((pulls, at) => writeFileSync(join(temp, `page${at + 1}.json`), JSON.stringify(pulls)));

function run({ keep = "", drop = "", dryRun = "false", move = "" } = {}) {
  const lines = readFileSync(ACTION, "utf8").split("\n");
  const script = lines.slice(lines.indexOf("      run: |") + 1).join("\n");
  const { status, stdout, stderr } = spawnSync("bash", ["--noprofile", "--norc", "-eo", "pipefail", "-c", script], {
    encoding: "utf8",
    env: { ...process.env, PATH: `${join(temp, "bin")}${delimiter}${process.env.PATH}`, GITHUB_ACTION_PATH: dirname(ACTION), GITHUB_REPOSITORY: "o/r", GITHUB_SERVER_URL: pathToFileURL(temp).href, GITHUB_STEP_SUMMARY: join(temp, "summary.md"), GH_TOKEN: "x", KEEP: keep, DROP: drop, DRY_RUN: dryRun, MOVE: move, TEMP_DIR: temp },
  });
  return { status, output: stdout, error: stderr };
}

beforeEach(() => {
  temp = mkdtempSync(join(tmpdir(), "clean-branches-test-"));
  remote = join(temp, "o/r.git");
  mkdirSync(join(temp, "bin"));
  mkdirSync(remote, { recursive: true });
  writeFileSync(join(temp, "bin/gh"), FAKE_GH);
  chmodSync(join(temp, "bin/gh"), 0o755);
  git("init", "--quiet", "--bare", "--initial-branch=main");
  git("config", "uploadpack.allowFilter", "true");
  const tree = execFileSync("git", ["mktree"], { cwd: remote, encoding: "utf8", input: "" }).trim();
  const root = execFileSync("git", ["commit-tree", tree, "-m", "root"], { cwd: remote, encoding: "utf8", env: { ...process.env, ...ids("2026-01-01T00:00:00Z") } }).trim();
  git("update-ref", "refs/heads/main", root);
});

afterEach(() => rmSync(temp, { recursive: true, force: true }));

test("マージ済みと、main に入った古いブランチを消し、ほかは残す", () => {
  const merged = branch("feat/merged");
  const open = branch("feat/open");
  branch("memo");
  git("update-ref", "refs/heads/old", "main");
  pages([pull(1, "feat/merged", merged), pull(2, "feat/open", open, { state: "open", merged_at: null })]);
  const { status, output, error } = run();
  assert.deepEqual({ status, error }, { status: 0, error: "" });
  assert.deepEqual(branches(), ["feat/open", "main", "memo"]);
  assert.match(output, /^消したブランチ: 2 本。残るブランチ: 3 本$/m);
  assert.ok(output.includes(`- \`feat/merged\` ${merged} PR #1 でマージ済み`));
  assert.equal(readFileSync(join(temp, "summary.md"), "utf8"), output);
});

test("Dependabot の閉じた PR のブランチは消し、人が閉じた PR のブランチは残す", () => {
  const closed = { merged_at: null };
  pages([pull(1, "dependabot/npm/x", branch("dependabot/npm/x"), { ...closed, user: { login: "dependabot[bot]" } }), pull(2, "feat/later", branch("feat/later"), closed)]);
  assert.equal(run().status, 0);
  assert.deepEqual(branches(), ["feat/later", "main"]);
});

test("残す名前を引用符で囲み忘れたら、何も消さずに止まる", () => {
  const { status, stderr } = spawnSync(process.execPath, [fileURLToPath(new URL("clean-branches.mjs", import.meta.url)), "o/r", "--keep", "a", "b"], { encoding: "utf8" });
  assert.equal(status, 1);
  assert.match(stderr, /^使い方:/);
});

test("dry-run では、一覧だけを出して消さない。false のほかは、どう書いても消さない", () => {
  pages([pull(1, "feat/merged", branch("feat/merged"))]);
  for (const dryRun of ["true", "True", ""]) {
    const { status, output } = run({ dryRun });
    assert.equal(status, 0);
    assert.match(output, /^消すブランチ: 1 本。残るブランチ: 1 本$/m);
  }
  assert.deepEqual(branches(), ["feat/merged", "main"]);
});

test("keep は、空白と改行のどちらで区切ってもよい", () => {
  const pulls = ["a", "b", "c"].map((name, at) => pull(at + 1, name, branch(name)));
  pages(pulls);
  assert.equal(run({ keep: "a b\n" }).status, 0);
  assert.deepEqual(branches(), ["a", "b", "main"]);
});

test("名前を指したものを消し、指したのに消さないものがあれば失敗にする", () => {
  const [trial, moved] = [branch("trial"), branch("moved")];
  pages([]);
  assert.equal(run({ drop: `trial@${trial}` }).status, 0);
  assert.deepEqual(branches(), ["main", "moved"]);
  const { status, error } = run({ drop: `moved@${"0".repeat(40)}` });
  assert.equal(status, 1);
  assert.match(error, /::error::moved@0+ は、ないか、先頭が動いたか/);
  assert.equal(git("rev-parse", "moved"), moved);
});

test("drop に名前だけや短い SHA を渡したら、何も消さずに止まる", () => {
  const sha = branch("trial");
  pages([]);
  for (const drop of ["trial", `trial@${sha.slice(0, 7)}`]) assert.equal(run({ drop }).status, 1);
  assert.deepEqual(branches(), ["main", "trial"]);
});

test("PR が 1 ページに収まらなくても、最後まで読む", () => {
  const sha = branch("feat/x");
  const old = Array.from({ length: 100 }, (_, at) => pull(at + 1, `gone/${at}`, sha));
  pages([...old.slice(0, 99), pull(100, "feat/x", sha)], [pull(101, "feat/x", sha, { state: "open", merged_at: null })]);
  assert.equal(run().status, 0);
  assert.deepEqual(branches(), ["feat/x", "main"]);
});

test("PR を読めなければ、何も消さずに失敗する", () => {
  git("update-ref", "refs/heads/old", "main");
  assert.notEqual(run().status, 0);
  assert.deepEqual(branches(), ["main", "old"]);
});

test("一度に送る数を超えても、全部消す", () => {
  for (let at = 0; at < 101; at += 1) git("update-ref", `refs/heads/old/${at}`, "main");
  pages([]);
  assert.equal(run().status, 0);
  assert.deepEqual(branches(), ["main"]);
});

test("読んだあとに動いたブランチは残し、ほかは消す", () => {
  const moved = branch("feat/moved");
  pages([pull(1, "feat/moved", moved), pull(2, "feat/still", branch("feat/still"))]);
  const next = branch("tmp", { from: "feat/moved" });
  const { status, output } = run({ move: `git -C ${remote} update-ref refs/heads/feat/moved ${next}` });
  assert.equal(status, 0);
  assert.deepEqual(branches(), ["feat/moved", "main", "tmp"]);
  assert.match(output, /`feat\/moved` は、読んだあとに動いたので残した/);
});

test("名前を指したものが、読んだあとに動いたら、残して失敗にする", () => {
  const sha = branch("trial");
  pages([]);
  const next = branch("tmp", { from: "trial" });
  const { status, error } = run({ drop: `trial@${sha}`, move: `git -C ${remote} update-ref refs/heads/trial ${next}` });
  assert.equal(status, 1);
  assert.match(error, /::error::trial@/);
  assert.equal(git("rev-parse", "trial"), next);
});

test("GitHub が断ったら、ジョブを失敗にする", () => {
  pages([pull(1, "feat/merged", branch("feat/merged"))]);
  git("config", "receive.denyDeletes", "true");
  const { status, error } = run();
  assert.equal(status, 1);
  assert.match(error, /::error::feat\/merged を消せない/);
});

test("フォークの消えた PR があっても動く", () => {
  pages([pull(1, "feat/x", branch("feat/x"), { head: { ref: "feat/x", sha: git("rev-parse", "feat/x"), repo: null } })]);
  assert.equal(run().status, 0);
  assert.deepEqual(branches(), ["feat/x", "main"]);
});

test("このリポジトリの呼び出し口が、部品の指し方のほかは、ひな形と同じ", () => {
  const head = (file) => readFileSync(file, "utf8").split("\n").filter((line) => !/^\s*#/.test(line)).join("\n").split("    steps:")[0];
  assert.equal(head(OWN), head(TEMPLATE));
  // 手で動かしたときの入力を部品に渡し忘れると、何も消さないまま成功する
  for (const file of [OWN, TEMPLATE]) assert.match(readFileSync(file, "utf8"), /^ {10}drop: \$\{\{ inputs\.drop \}\}$/m, file);
});
