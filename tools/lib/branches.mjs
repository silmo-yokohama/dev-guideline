// 仕様: branches/README.md#消すブランチ
// 使い終わったブランチを見分ける。GitHub も Git も呼ばない

/** 中身が全部入っているブランチを、先頭のコミットの日付から何日たてば使い終わりと見るか。切ったばかりのブランチを、なるべく消さないため */
const IDLE_DAYS = 7;

const DAY = 24 * 60 * 60;

/** ためるブランチ（FLOW-14）。main から切ったままでも、これから使う */
const isRelease = (/** @type {string} */ name) => name.startsWith("release/");

/**
 * @typedef {{ name: string, sha: string, committedAt: number, contained: boolean }} Branch contained は、既定のブランチに全部入っているか
 * @typedef {{ number: number, open: boolean, merged: boolean, dependabot: boolean, base: string, head: string, headSha: string, sameRepo: boolean }} Pull
 */

/** drop に書く形。先頭まで指すので、見たときから動いたブランチには当たらない @param {{ name: string, sha: string }} branch */
export const dropKey = ({ name, sha }) => `${name}@${sha}`;

/** dropKey の形か。短い SHA や名前だけでは、見たものと同じかを確かめられない @param {string} entry */
export const isDropKey = (entry) => /^.+@[0-9a-f]{40}$/.test(entry);

/**
 * 使い終わったブランチと、その理由
 * @param {{ branches: Branch[], pulls: Pull[], defaultBranch: string, keep: string[], drop?: string[], now: number }} input
 *   now と committedAt は秒。drop は「名前@先頭の SHA」。人が決めて消すもの
 * @returns {{ name: string, sha: string, reason: string }[]}
 */
export function finishedBranches({ branches, pulls, defaultBranch, keep, drop = [], now }) {
  const own = pulls.filter((pull) => pull.sameRepo);
  const inUse = new Set([defaultBranch, ...keep, ...pulls.filter((pull) => pull.open).map((pull) => pull.base), ...own.filter((pull) => pull.open).map((pull) => pull.head)]);

  const chosen = new Set(drop);

  /** @param {Branch} branch */
  const reasonFor = ({ name, sha, committedAt, contained }) => {
    if (chosen.has(dropKey({ name, sha }))) return "名前を指して消す";
    // 先頭のコミットまで比べる。マージのあとに足したコミットは、どこにも入っていないため
    const closed = own.filter((pull) => !pull.open && pull.head === name && pull.headSha === sha);
    const merged = closed.find((pull) => pull.merged);
    if (merged) return `PR #${merged.number} でマージ済み`;
    const dropped = closed.find((pull) => pull.dependabot);
    if (dropped) return `Dependabot の PR #${dropped.number} が閉じた`;
    if (contained && !isRelease(name) && now - committedAt >= IDLE_DAYS * DAY) return `${defaultBranch} に全部入っている`;
    return undefined;
  };

  return branches.flatMap((branch) => {
    const reason = inUse.has(branch.name) ? undefined : reasonFor(branch);
    return reason ? [{ name: branch.name, sha: branch.sha, reason }] : [];
  });
}
