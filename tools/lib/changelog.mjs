// 仕様: release/README.md#更新履歴の画面があるサイト
// サイトの更新履歴に足した 1 件の番号が、これから出る版と同じかを見る

/**
 * 更新履歴の JSON を読む。壊れているか、形が違えば、どのファイルの何を直すかが分かるエラーにする
 * @param {string} text
 * @param {string} name エラーに書く、ファイルの場所
 * @returns {{ version: string }[]}
 */
export function parseChangelog(text, name) {
  let list;
  try {
    list = JSON.parse(text);
  } catch (error) {
    throw new Error(`更新履歴のファイル ${name} を JSON として読めない: ${error.message}`);
  }
  if (!Array.isArray(list)) throw new Error(`更新履歴のファイル ${name} が配列でない。新しい順に、1 件ずつ version を持たせて並べる`);
  const wrong = list.findIndex((item) => typeof item?.version !== "string");
  if (wrong !== -1) throw new Error(`更新履歴のファイル ${name} の ${wrong + 1} 件目に、文字列の version がない`);
  return list;
}

/**
 * 番号がおかしければ、直し方を返す。更新履歴を変えていないときと、前の件を直しただけのときは undefined
 * @param {{ version: string }[]} before 最後に出した版の更新履歴。新しい順
 * @param {{ version: string }[]} after 今の更新履歴。新しい順
 * @param {string} version これから出る版
 */
export function changelogProblem(before, after, version) {
  const added = after.length - before.length;
  if (added <= 0) return undefined;
  if (added > 1) return `更新履歴が ${added} 件増えている。1 つの版に足すのは 1 件だけ。${version} の 1 件にまとめる。前の版をまだ公開している途中なら、終わってからやり直す`;
  if (after[0]?.version !== version) return `更新履歴のいちばん上の番号が ${after[0]?.version} になっている。${version} に直す`;
  return undefined;
}
