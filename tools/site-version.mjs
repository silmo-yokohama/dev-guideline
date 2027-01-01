#!/usr/bin/env node
// 仕様: release/README.md
// 最後に出した版のタグから今のコミットまでを読み、次の版とリリースノートを決める。タグとリリースは作らない。
// 前の公開が失敗していても、その分のコミットは次の版に入る
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { changelogProblem, parseChangelog } from "./lib/changelog.mjs";
import { targetErrors } from "./lib/plan.mjs";
import { firstReleaseNote, isValidTitle, latestVersion, nextVersion, releaseNote, TITLE_TYPES, toTag } from "./lib/version.mjs";

const USAGE = `使い方:
  site-version next "{PR の題}"   その PR を入れると出る版
  site-version check "{PR の題}"  題の形と、更新履歴の番号を確かめる
  site-version note {ファイル}    まだ出していない分のタグの名前を出し、本文をファイルに書く。なければ何も出さない
  site-version verify             まだ出していない分で、更新履歴の番号を確かめる
引数:
  --base {ブランチ}       next と check で、PR を入れる先。書かなければ、既定のブランチ（origin/HEAD。なければ origin/main）
  --head {ブランチ}       check で、PR の元のブランチ。書けば、計画の入れ先と合うかも見る
  --changelog {ファイル}  サイトの更新履歴の JSON。書かなければ番号を見ない`;

/** @param {string[]} args */
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });

/** 更新履歴の文字が入りうるので、改行のあとを別のコマンドとして読ませない（GitHub Actions の決まりの置き換え） @param {string} text */
const escapeCommand = (text) => text.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");

/** 直すことがあれば知らせて、失敗で終わる @param {(string | undefined)[]} problems */
function report(problems) {
  for (const problem of problems.filter(Boolean)) {
    console.error(`::error::${escapeCommand(problem)}`);
    process.exitCode = 1;
  }
}

function readArgs() {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: { base: { type: "string", default: "" }, changelog: { type: "string", default: "" }, head: { type: "string", default: "" } },
    });
    return { ...values, command: positionals[0], value: positionals[1] };
  } catch {
    return {};
  }
}

const { command, value, base: givenBase, changelog, head } = readArgs();
const needsValue = ["next", "check", "note"].includes(command);
if (!(needsValue && value) && command !== "verify") {
  console.error(USAGE);
  process.exit(1);
}

// 途中までの履歴だとタグが見えず、もう版があるのに 1.0.0 を出してしまうので、先に止める
if (git("rev-parse", "--is-shallow-repository").trim() === "true") {
  report(["履歴が途中までしかない。全部の履歴とタグを取ってから動かす（git fetch --unshallow --tags）"]);
  process.exit(1);
}

/** PR を入れる先。手元で書かなければ、GitHub の既定のブランチ */
function targetBranch() {
  if (givenBase) return givenBase;
  const { status, stdout } = spawnSync("git", ["symbolic-ref", "--quiet", "--short", "refs/remotes/origin/HEAD"], { encoding: "utf8" });
  return status === 0 ? stdout.trim() : "origin/main";
}

const latest = latestVersion(git("tag", "--list").split("\n"));
const tag = latest && toTag(latest);

/** 最後に出した版のファイル。その版になければ undefined @param {string} path */
const readReleased = (path) => (tag && git("ls-tree", "--name-only", tag, "--", path) ? git("show", `${tag}:${path}`) : undefined);

/** 今のファイル。なければ undefined @param {string} path */
const readCurrent = (path) => (existsSync(path) ? readFileSync(path, "utf8") : undefined);

/** package.json の中身。ファイルがなければ空 @param {string | undefined} text */
const parseManifest = (text) => (text === undefined ? {} : JSON.parse(text));

/** まだ出していないコミット。古い順。もっと新しい版がもう出ていれば空 @param {string} tip どこまでを見るか */
function unreleasedCommits(tip) {
  return git("log", "--first-parent", "--reverse", "--format=%s%n%b%x00", tag ? `${tag}..${tip}` : tip, "--")
    .split("\0")
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text) => {
      const [title = "", ...body] = text.split("\n");
      return { title, body: body.join("\n") };
    });
}

/** その題の PR を入れると出る版。公開に失敗してたまった分があれば、一緒に出る @param {string} title */
const versionAfterMerge = (title) => nextVersion(latest, [title, ...unreleasedCommits(targetBranch()).map((commit) => commit.title)]);

/** @param {string} version */
function checkChangelog(version) {
  if (!changelog) return undefined;
  // 場所の書き間違いで、黙って番号を見なくなるのを防ぐ
  const current = readCurrent(changelog);
  if (current === undefined) return `更新履歴のファイル ${changelog} がない`;
  // 最初の版と、ファイルを置いたばかりか移したばかりのときは、比べる元がない。前からある件を、足したものと数えないようにする
  const released = readReleased(changelog);
  let after;
  try {
    after = parseChangelog(current, changelog);
  } catch (error) {
    return error.message;
  }
  if (released === undefined) return undefined;
  try {
    return changelogProblem(parseChangelog(released, changelog), after, version);
  } catch (error) {
    // 出した版のファイルは直せない。読めないからと止めると、形を直す PR も入らなくなる
    console.error(`::warning::${escapeCommand(`${tag} の更新履歴を読めないので、番号を見ない。${error.message}`)}`);
    return undefined;
  }
}

/** 計画で release にためると決めたものが、main へ直接入ろうとしていれば返す */
function checkTarget() {
  // 検査の間に main が進んでも、ほかの PR の変更を数えないよう、分かれた所と比べる
  const fork = git("merge-base", targetBranch(), "HEAD").trim();
  /** @param {string} path */
  const readFork = (path) => (git("ls-tree", "--name-only", fork, "--", path) ? git("show", `${fork}:${path}`) : "");
  return targetErrors({
    before: readFork("docs/roadmap.md"),
    after: readCurrent("docs/roadmap.md") ?? "",
    head,
    startsReleases: existsSync(".github/workflows/release.yml") && !readFork(".github/workflows/release.yml"),
  });
}

if (command === "next") {
  console.log(versionAfterMerge(value));
} else if (command === "check") {
  report([
    isValidTitle(value) ? undefined : `PR の題が「種類: 変えたこと」の形でない。種類は ${TITLE_TYPES.join("、")}。大規模な修正は「feat!:」のように ! を付ける`,
    checkChangelog(versionAfterMerge(value)),
    ...(head ? checkTarget() : []),
  ]);
} else {
  const commits = unreleasedCommits("HEAD");
  const version = commits.length > 0 ? nextVersion(latest, commits.map(({ title }) => title)) : undefined;
  if (version && command === "verify") report([checkChangelog(version)]);
  if (version && command === "note") {
    writeFileSync(value, tag ? releaseNote(commits, parseManifest(readReleased("package.json")), parseManifest(readCurrent("package.json"))) : firstReleaseNote(commits));
    console.log(toTag(version));
  }
}
