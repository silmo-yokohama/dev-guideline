// 仕様: rules/nextjs.md#next-02
import assert from "node:assert/strict";
import { test } from "node:test";
import { Linter } from "eslint";
import { MAX_DEPTH, nextLayers } from "./eslint-next.mjs";

const linter = new Linter();
// 層の外（src/app/）のファイルも、設定のあるものとして見させる
const config = [{ files: ["**/*.{ts,tsx,js,jsx}"] }, ...nextLayers];
const messages = (file, from) => linter.verify(`import { x } from "${from}";\nexport { x };\n`, config, { filename: file }).map((m) => m.message);

for (const [file, from] of [
  ["src/app/page.tsx", "@/data/recipes"],
  ["src/app/page.tsx", "@/features/dishes/DishCard"],
  ["src/features/dishes/DishCard.tsx", "@/components/ui/Pill"],
  ["src/features/dishes/DishCard.tsx", "@/domain/amount"],
  ["src/features/dishes/DishCard.tsx", "./useOpenedAt"],
  ["src/features/dishes/parts/Row.tsx", "../DishCard"],
  ["src/features/dishes/parts/Row.tsx", "./../DishCard"],
  ["src/features/dishes/parts/Row.tsx", ".."],
  ["src/features/dishes/DishCard.tsx", "./DishCard.module.css"],
  ["src/components/ui/Pill.tsx", "./Icon"],
  ["src/components/ui/Pill.tsx", "@/components/ui"],
  ["src/domain/index.ts", "./dates/format"],
  ["src/data/recipes.ts", "@/domain/amount"],
  ["src/domain/amount.ts", "@/domain/dates"],
  ["src/domain/amount.ts", "./next"],
]) {
  test(`${file} から ${from} は読める`, () => assert.deepEqual(messages(file, from), []));
}

/** 止めた理由。layer は読んではいけない層、outside は ../ で外へ出る、detour は道筋の途中の . と ..、beside は機能の外から ./ で機能を読む */
const REASONS = { layer: /画面とデータの読み出しを知らない|画面を知らない|アプリの言葉を知らない|直接つながず/, outside: /フォルダの外は/, detour: /道筋の途中に/, beside: /その中と app だけ/ };

for (const [file, from, reason] of [
  ["src/features/dishes/DishCard.tsx", "@/data/recipes", "layer"],
  ["src/features/dishes/DishCard.tsx", "@/features/notes/Note", "layer"],
  ["src/features/dishes/DishCard.tsx", "../notes/Note", "outside"],
  ["src/features/dishes/parts/Row.tsx", "../../notes/Note", "outside"],
  ["src/features/dishes/DishCard.tsx", "@/app/page", "layer"],
  ["src/components/ui/Pill.tsx", "@/features/dishes/DishCard", "layer"],
  ["src/components/ui/Pill.tsx", "../../features/dishes/DishCard", "outside"],
  ["src/components/ui/Pill.tsx", "@/domain/amount", "layer"],
  ["src/data/recipes.ts", "@/features/dishes/DishCard", "layer"],
  ["src/domain/amount.ts", "@/data/recipes", "layer"],
  ["src/domain/amount.ts", "../data/recipes", "outside"],
  ["src/domain/amount.ts", "react", "layer"],
  ["src/domain/amount.ts", "next/navigation", "layer"],
  // フォルダの index、ui の外の部品、機能のフォルダの直下、深いフォルダ、JSX のファイル
  ["src/domain/amount.ts", "@/data", "layer"],
  ["src/features/dishes/DishCard.tsx", "@/components/Header", "layer"],
  ["src/features/Loose.tsx", "@/data/recipes", "layer"],
  ["src/features/Loose.tsx", "../data/recipes", "outside"],
  ["src/features/index.ts", "./dishes/DishCard", "beside"],
  ["src/features/index.ts", "./dishes", "beside"],
  ["src/features/Loose.tsx", "./Other", "beside"],
  ["src/features/dishes/DishCard.tsx", "@/components", "layer"],
  ["src/components/ui/Pill.tsx", "@/components", "layer"],
  ["src/features/dishes/a/b/c/Row.tsx", "@/data/recipes", "layer"],
  ["src/features/dishes/a/b/c/Row.tsx", "../../../../notes/Note", "outside"],
  ["src/domain/a/b/c/d/e/f/x.ts", "react", "layer"],
  ["src/features/dishes/DishCard.jsx", "@/data/recipes", "layer"],
  // ./ や .. をはさんで、向きの検査をよける形
  ["src/features/dishes/DishCard.tsx", "./../notes/Note", "outside"],
  ["src/features/dishes/parts/Row.tsx", ".././../notes/Note", "outside"],
  ["src/features/dishes/DishCard.tsx", "..", "outside"],
  ["src/features/dishes/DishCard.tsx", "./parts/../../notes/Note", "detour"],
  ["src/features/dishes/DishCard.tsx", "@/components/ui/../../data/recipes", "detour"],
  ["src/features/dishes/DishCard.tsx", "@/domain/../data/recipes", "detour"],
  ["src/features/dishes/DishCard.tsx", "@/./data/recipes", "detour"],
  ["src/features/dishes/DishCard.tsx", "@/domain/..", "detour"],
  ["src/domain/a/b/c/d/e/f/x.ts", "@/domain/../data/recipes", "detour"],
]) {
  test(`${file} から ${from} は止める`, () => {
    const found = messages(file, from);
    assert.equal(found.length, 1);
    assert.match(found[0], REASONS[reason]);
  });
}

test("../ で外へ出るのを止めるのは、上限の深さまで", () => {
  const from = (depth) => messages(`src/domain/${"d/".repeat(depth - 1)}x.ts`, `${"../".repeat(depth)}data/recipes`).length;
  assert.equal(from(MAX_DEPTH), 1);
  assert.equal(from(MAX_DEPTH + 1), 0);
});
