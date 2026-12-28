// 仕様: branches/README.md#消すブランチ
// 使い終わったブランチを見分ける。GitHub も Git も呼ばない

/** 中身が全部入っているブランチを、最後のコミットから何日たてば使い終わりと見るか。切ったばかりのブランチを消さないため */
export const IDLE_DAYS = 7;

const DAY = 24 * 60 * 60;

/** ためるブランチ（FLOW-14）。main から切ったままでも、これから使う */
const isRelease = (/** @type {string} */ name) => name.startsWith("release/");

/**
 * @typedef {{ name: string, sha: string, committedAt: number, contained: boolean }} Branch contained は、既定のブランチに全部入っているか
 * @typedef {{ number: number, open: boolean, merged: boolean, dependabot: boolean, base: string, head: string, headSha: string, sameRepo: boolean }} Pull
 */

/**
 * 使い終わったブランチと、その理由
 * @param {{ branches: Branch[], pulls: Pull[], defaultBranch: string, keep: string[], now: number }} input now と committedAt は秒
 * @returns {{ name: string, sha: string, reason: string }[]}
 */
export function finishedBranches({ branches, pulls, defaultBranch, keep, now }) {
  const own = pulls.filter((pull) => pull.sameRepo);
  const inUse = new Set([defaultBranch, ...keep, ...pulls.filter((pull) => pull.open).map((pull) => pull.base), ...own.filter((pull) => pull.open).map((pull) => pull.head)]);

  /** @param {Branch} branch */
  const reasonFor = ({ name, sha, committedAt, contained }) => {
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
