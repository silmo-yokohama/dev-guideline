// 仕様: rules/nextjs.md#next-02
// Next.js のリポジトリで、フォルダの向き（NEXT-02）を ESLint で確かめる設定。
// ESLint に初めから入っている no-restricted-imports だけを使い、部品は足さない。import() は見ない。
//   import { nextLayers } from "dev-guideline/eslint-next";

const FILES = "*.{ts,tsx,js,jsx}";

/** 別のフォルダを ../ でたどると向きの検査をすり抜けるので、フォルダの外は @/ で読ませる */
const outside = (depth) => ({ regex: `^(\\.\\./){${depth}}|^(\\.\\./){${depth - 1}}\\.\\.$`, message: "フォルダの外は ../ ではなく @/ で読む（NEXT-02）" });

/**
 * 1 つの層の設定。ESLint は同じ決まりを重ねず、後ろの設定で置き換える。
 * そのため、どの深さにも効く向きだけの設定を先に置き、深さごとの設定は向きと ../ の両方を書く
 * @param {string} dir 層のフォルダ
 * @param {string} unit ../ で出てはいけないフォルダ。features は機能ごと、ほかは層のフォルダ
 * @param {string} regex 読んではいけないもの
 * @param {string} message 止めたときに出す説明
 */
function layer(dir, unit, regex, message) {
  const rule = (...patterns) => ({ "no-restricted-imports": ["error", { patterns }] });
  return [
    { files: [`${dir}/**/${FILES}`], rules: rule({ regex, message }) },
    ...[1, 2, 3, 4, 5].map((depth) => ({ files: [`${unit}/${"*/".repeat(depth - 1)}${FILES}`], rules: rule({ regex, message }, outside(depth)) })),
  ];
}

export const nextLayers = [
  ...layer("src/domain", "src/domain", "^(react|react-dom|next)(/|$)|^@/(app|features|components|data)(/|$)", "計算と判定は、画面とデータの読み出しを知らない（NEXT-02）"),
  ...layer("src/data", "src/data", "^@/(app|features|components)(/|$)", "データの読み出しは、画面を知らない（NEXT-02）"),
  ...layer("src/components/ui", "src/components/ui", "^@/(app|features|data|domain)(/|$)|^@/components/(?!ui(/|$))", "ui の部品は、アプリの言葉を知らない（NEXT-01、NEXT-02）"),
  ...layer("src/features", "src/features/*", "^@/(app|features|data)(/|$)|^@/components/(?!ui(/|$))", "機能どうしは直接つながず、データは app から受け取る（NEXT-02）"),
];
