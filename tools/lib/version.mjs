// 仕様: release/README.md#版の決め方
// 仕様: release/README.md#リリースノートの形
// PR の題から次の版を決め、main に入ったコミットからリリースノートの本文を作る

/**
 * main に入ったコミット 1 つ。squash で入れるので、PR 1 つに当たる（FLOW-10）
 * @typedef {object} Commit
 * @property {string} title 題。`fix: 直したこと (#12)` の形
 * @property {string} body 本文。PR のコミットの題が箇条書きで並ぶ
 */

/**
 * package.json のうち、読む所
 * @typedef {object} Manifest
 * @property {Record<string, string>} [dependencies]
 * @property {Record<string, string>} [devDependencies]
 */

/** 版のタグが 1 つもないリポジトリで、最初に付ける版 */
const FIRST_VERSION = "1.0.0";

/** PR の題の頭に使える種類。ブランチの種類（FLOW-03）に、Dependabot が付ける build を足したもの */
export const TITLE_TYPES = ["feat", "fix", "docs", "chore", "db", "build"];

const TITLE = new RegExp(`^(?<type>${TITLE_TYPES.join("|")})(\\([^()]+\\))?(?<major>!)?: \\S`);

// タグの形は、読むほうと作るほうをここにそろえる
const TAG = /^v(\d+\.\d+\.\d+)$/;

/** 版に付けるタグの名前 @param {string} version */
export const toTag = (version) => `v${version}`;

/** 題が `種類: 変えたこと` の形か @param {string} title */
export const isValidTitle = (title) => TITLE.test(title);

/**
 * どの桁を上げるか。0 が大きい版、1 が中の版、2 が小さい版。
 * 形の違う題は小さい版にする。main に入ったものを、題のまちがいで記録から落とさないため
 * @param {string} title
 */
function digitToRaise(title) {
  const { type, major } = TITLE.exec(title)?.groups ?? {};
  if (major) return 0;
  return type === "feat" ? 1 : 2;
}

/**
 * 次の版。題がいくつもあるときは、いちばん大きい上げ方に合わせる
 * @param {string | undefined} latest 最後に出した版。まだなければ undefined
 * @param {string[]} titles まだ出していない変更の題
 */
export function nextVersion(latest, titles) {
  // 出すものがないのに呼ぶと、もう出した番号を返してしまうので止める
  if (titles.length === 0) throw new Error("まだ出していない変更がない");
  if (!latest) return FIRST_VERSION;
  const digit = Math.min(...titles.map(digitToRaise));
  return latest
    .split(".")
    .map((part, index) => {
      if (index < digit) return part;
      return index === digit ? Number(part) + 1 : 0;
    })
    .join(".");
}

/** タグの一覧から、いちばん新しい版を選ぶ。形の違うタグは数えない @param {string[]} tags */
export const latestVersion = (tags) =>
  tags
    .flatMap((tag) => TAG.exec(tag)?.[1] ?? [])
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .at(-1);

/**
 * 題の文字を、そのまま読める形にする。`@types/node` のような名前がアカウントへの呼びかけに、`<title>` が HTML にならないようにする。
 * バッククォートで囲んだ所は、GitHub がどちらにもしないので触らない
 * @param {string} text
 */
const toMarkdown = (text) =>
  text
    .split(/(`[^`]+`)/)
    .map((part, index) => (index % 2 === 1 ? part : part.replaceAll("<", "&lt;").replace(/(?<!\w)@[\w-]+(\/[\w.-]+)?/g, "`$&`")))
    .join("");

/** 1 つのコミットの行。本文からは箇条書きだけを取り、題と同じ行はくり返さない @param {Commit} commit */
function commitLines({ title, body }) {
  // マージのときに付く PR の番号を外してから比べる
  const prTitle = title.replace(/ \(#\d+\)$/, "");
  const items = body
    .split("\n")
    .flatMap((line) => /^[-*] (.+)$/.exec(line.trimEnd())?.[1] ?? [])
    .filter((item) => item !== prTitle);
  return [`- ${title}`, ...items.map((item) => `  - ${item}`)].map(toMarkdown);
}

/**
 * 上げた、足した、外した部品の行。版には `npm:@名前/部品@1.0.0` のような指定もあるので、名前と同じくコードの形で囲む
 * @param {Manifest} before
 * @param {Manifest} after
 */
function packageLines(before, after) {
  const old = { ...before.dependencies, ...before.devDependencies };
  const now = { ...after.dependencies, ...after.devDependencies };
  return Object.keys({ ...old, ...now })
    .sort()
    .filter((name) => old[name] !== now[name])
    .map((name) => {
      if (!old[name]) return `- \`${name}\` \`${now[name]}\` を追加`;
      if (!now[name]) return `- \`${name}\` を削除`;
      return `- \`${name}\` \`${old[name]}\` → \`${now[name]}\``;
    });
}

/**
 * リリースノートの本文
 * @param {Commit[]} commits まだ出していないコミット。古い順
 * @param {Manifest} before 前の版の package.json
 * @param {Manifest} after この版の package.json
 */
export function releaseNote(commits, before, after) {
  const packages = packageLines(before, after);
  return ["## 変わったこと", "", ...commits.flatMap(commitLines), ...(packages.length > 0 ? ["", "## 部品の版", "", ...packages] : []), ""].join("\n");
}

/**
 * 最初の版の本文。それまでの全部の変更は並べない。何百件にもなり、読めないうえに、GitHub の本文の上限も超えうるため
 * @param {Commit[]} commits 今までの全部のコミット。古い順
 */
export function firstReleaseNote(commits) {
  return ["この版から、main が変わるたびに版とリリースノートを残す。これより前の変更は、コミットの履歴にある。", "", "## 変わったこと", "", ...commits.slice(-1).flatMap(commitLines), ""].join("\n");
}
