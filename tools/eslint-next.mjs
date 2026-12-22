// 仕様: rules/nextjs.md#next-02
// Next.js のリポジトリで、フォルダの向き（NEXT-02）を ESLint で確かめる設定。
// ESLint に初めから入っている no-restricted-imports だけを使い、部品は足さない。import() と require() は見ない。
//   import { nextLayers } from "dev-guideline/eslint-next";

const FILES = "*.{ts,tsx,js,jsx}";

/**
 * `../` で外へ出るのを止める、フォルダの深さの上限。深さごとに設定が 1 つ要るので、どこかで切る。
 * これより深いファイルでも、向き（`@/` で読むもの）と道筋の途中の `..` は止まる
 */
export const MAX_DEPTH = 5;

/** 別のフォルダを ../ でたどると向きの検査をすり抜けるので、フォルダの外は @/ で読ませる。間の ./ は数えない */
const outside = (depth) => ({ regex: `^(\\./)*(\\.\\./(\\./)*){${depth - 1}}\\.\\.(/|$)`, message: "フォルダの外は ../ ではなく @/ で読む（NEXT-02）" });

/** 道筋の途中の . と ..（@/components/ui/../../data など）。向きの検査が見る頭の部分と、実際の行き先が変わる */
const DETOUR = { regex: "(^|/)(?!\\.{1,2}/)[^/]+/\\.{1,2}(/|$)", message: "道筋の途中に . や .. をはさまない（NEXT-02）" };

/**
 * 機能のフォルダの外（src/features/index.ts など）から、機能を ./ で読む形。
 * ./dishes が機能のフォルダか隣のファイルかは道筋から見分けられないので、./ は全部止める。ここにはファイルを置かない（NEXT-01）
 */
const BESIDE = { regex: "^\\.(/|$)", message: "機能は、その中と app だけが読む（NEXT-02）" };

/**
 * 1 つの層の設定。ESLint は同じ決まりを重ねず、後ろの設定で置き換える。
 * そのため、どの深さにも効く向きだけの設定を先に置き、深さごとの設定は向きと ../ の両方を書く
 * @param {string} dir 層のフォルダ
 * @param {string} unit ../ で出てはいけないフォルダ。features は機能ごと、ほかは層のフォルダ
 * @param {string} regex 読んではいけないもの
 * @param {string} message 止めたときに出す説明
 */
function layer(dir, unit, regex, message) {
  const config = (files, ...more) => ({ files: [files], rules: { "no-restricted-imports": ["error", { patterns: [{ regex, message }, DETOUR, ...more] }] } });
  const depths = Array.from({ length: MAX_DEPTH }, (_, i) => i + 1);
  return [
    config(`${dir}/**/${FILES}`),
    // 層のすぐ下のファイル。features では、どの機能の中でもないので、./ で読むのも止める
    config(`${dir}/${FILES}`, outside(1), ...(unit === dir ? [] : [BESIDE])),
    ...depths.map((depth) => config(`${unit}/${"*/".repeat(depth - 1)}${FILES}`, outside(depth))),
  ];
}

export const nextLayers = [
  ...layer("src/domain", "src/domain", "^(react|react-dom|next)(/|$)|^@/(app|features|components|data)(/|$)", "計算と判定は、画面とデータの読み出しを知らない（NEXT-02）"),
  ...layer("src/data", "src/data", "^@/(app|features|components)(/|$)", "データの読み出しは、画面を知らない（NEXT-02）"),
  ...layer("src/components/ui", "src/components/ui", "^@/(app|features|data|domain)(/|$)|^@/components(?!/ui(/|$))(/|$)", "ui の部品は、アプリの言葉を知らない（NEXT-01、NEXT-02）"),
  ...layer("src/features", "src/features/*", "^@/(app|features|data)(/|$)|^@/components(?!/ui(/|$))(/|$)", "機能どうしは直接つながず、データは app から受け取る（NEXT-02）"),
];
