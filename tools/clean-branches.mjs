#!/usr/bin/env node
// 仕様: branches/README.md
// 使い終わったブランチを、GitHub から消す。何を消すかは lib/branches.mjs が決める。
// 読めないものが 1 つでもあれば、何も消さずに止まる。使っている PR を見落とさないため
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { finishedBranches } from "./lib/branches.mjs";

const USAGE = `使い方:
  clean-branches {持ち主/リポジトリ}  使い終わったブランチを消す
引数:
  --dry-run        消さずに、一覧だけを出す
  --keep {名前}    残すブランチ。いくつもあれば、空白で区切って引用符で囲む
  --drop {名前@SHA} 条件に当たらなくても消すブランチ。先頭がその SHA のときだけ消す。区切り方は --keep と同じ`;

const MAX_BUFFER = 256 * 1024 * 1024;
const PAGE = 100;
const PUSH_SIZE = 100;
const HEADS = "refs/heads/";

function readArgs() {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: { "dry-run": { type: "boolean", default: false }, keep: { type: "string", default: "" }, drop: { type: "string", default: "" } },
    });
    const names = (/** @type {string} */ text) => text.split(/\s+/).filter(Boolean);
    const drop = names(values.drop);
    // 短い SHA や名前だけでは、見たものと同じかを確かめられない
    if (drop.some((entry) => !/^.+@[0-9a-f]{40}$/.test(entry))) return {};
    // --keep の名前を引用符で囲み忘れると、2 つ目からがここに来る。黙って捨てると、残すはずのものを消してしまう
    if (positionals.length !== 1) return {};
    return { repo: positionals[0], dryRun: values["dry-run"], keep: names(values.keep), drop };
  } catch {
    return {};
  }
}

const { repo, dryRun, keep, drop } = readArgs();
if (!/^[\w.-]+\/[\w.-]+$/.test(repo ?? "")) {
  console.error(USAGE);
  process.exit(1);
}

/** @param {string} path */
const api = (path) => JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8", maxBuffer: MAX_BUFFER }));

/** 全部の PR。終わりのページまで読む */
function readPulls() {
  const pulls = [];
  for (let page = 1; ; page += 1) {
    const got = api(`repos/${repo}/pulls?state=all&sort=created&direction=asc&per_page=${PAGE}&page=${page}`);
    pulls.push(...got);
    if (got.length < PAGE) break;
  }
  return pulls.map((pull) => ({
    number: pull.number,
    open: pull.state === "open",
    merged: Boolean(pull.merged_at),
    dependabot: pull.user?.login === "dependabot[bot]",
    base: pull.base.ref,
    head: pull.head.ref,
    headSha: pull.head.sha,
    // フォークが消えた PR では repo が空になる
    sameRepo: pull.head.repo?.full_name === pull.base.repo.full_name,
  }));
}

const temp = mkdtempSync(join(tmpdir(), "clean-branches-"));
const url = `${process.env.GITHUB_SERVER_URL || "https://github.com"}/${repo}.git`;
// トークンは、引数にもファイルにも残さず、gh から git に渡す
const gitArgs = (/** @type {string[]} */ args) => ["-C", temp, "-c", "credential.helper=", "-c", "credential.helper=!gh auth git-credential", ...args];
const git = (/** @type {string[]} */ ...args) => execFileSync("git", gitArgs(args), { encoding: "utf8", maxBuffer: MAX_BUFFER });

/** 全部のブランチ @param {string} defaultBranch */
function readBranches(defaultBranch) {
  git("init", "--quiet", "--bare");
  // ファイルの中身は要らないので取らない
  git("fetch", "--quiet", "--no-tags", "--filter=blob:none", url, `+${HEADS}*:${HEADS}*`);
  const list = (/** @type {string[]} */ ...args) => git("for-each-ref", "--format=%(refname:lstrip=2) %(objectname) %(committerdate:unix)", ...args, HEADS).split("\n").filter(Boolean);
  const contained = new Set(list(`--merged=${HEADS}${defaultBranch}`));
  return list().map((line) => {
    const [name, sha, committedAt] = line.split(" ");
    return { name, sha, committedAt: Number(committedAt), contained: contained.has(line) };
  });
}

/**
 * 読んだときの先頭から動いていないものだけを消す。消えなかったものと、その訳を返す
 * @param {{ name: string, sha: string }[]} targets
 */
function remove(targets) {
  const failed = new Map();
  for (let at = 0; at < targets.length; at += PUSH_SIZE) {
    const part = targets.slice(at, at + PUSH_SIZE);
    const leases = part.map(({ name, sha }) => `--force-with-lease=${HEADS}${name}:${sha}`);
    const { stdout, stderr } = spawnSync("git", gitArgs(["push", "--porcelain", ...leases, url, ...part.map(({ name }) => `:${HEADS}${name}`)]), { encoding: "utf8", maxBuffer: MAX_BUFFER });
    // 1 行は「印、元:先、結果」。元は、消せたときは空、断られたときは (delete) になるので、先だけを見る
    const results = new Map(stdout.split("\n").map((line) => line.split("\t")).filter((cells) => cells.length === 3).map(([flag, ref, message]) => [ref.slice(ref.indexOf(":") + 1), { flag, message }]));
    for (const { name } of part) {
      const result = results.get(`${HEADS}${name}`);
      if (result?.flag !== "-") failed.set(name, result?.message ?? (stderr.trim() || "返事がない"));
    }
  }
  return failed;
}

const say = (/** @type {string} */ line) => {
  console.log(line);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${line}\n`);
};

try {
  const defaultBranch = api(`repos/${repo}`).default_branch;
  // 先にブランチを読む。あとから PR が開いても、その PR を見落とさない
  const branches = readBranches(defaultBranch);
  const targets = finishedBranches({ branches, pulls: readPulls(), defaultBranch, keep, drop, now: Date.now() / 1000 });
  const failed = dryRun ? new Map() : remove(targets);
  const done = targets.filter(({ name }) => !failed.has(name));

  say(`${dryRun ? "消すブランチ" : "消したブランチ"}: ${done.length} 本。残るブランチ: ${branches.length - done.length} 本\n`);
  // 人が決めたものが残ったのに、気づかないままになるのを防ぐ。読んだあとに動いたものも、ここに入る
  const missed = drop.filter((entry) => !done.some(({ name, sha }) => entry === `${name}@${sha}`));
  for (const entry of missed) {
    console.error(`::error::${entry} は、ないか、先頭が動いたか、まだ使っているので消さない`);
    process.exitCode = 1;
  }
  // 戻すときに要るので、先頭のコミットも残す
  for (const { name, sha, reason } of done) say(`- \`${name}\` ${sha} ${reason}`);
  for (const [name, message] of failed) {
    // 読んだあとに動いたものと、先に消えたものは、消さなくてよい
    if (message.includes("stale info")) say(`- \`${name}\` は、読んだあとに動いたので残した`);
    else {
      console.error(`::error::${name} を消せない: ${message}`);
      process.exitCode = 1;
    }
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
