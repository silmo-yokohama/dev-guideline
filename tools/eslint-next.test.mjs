// 仕様: rules/nextjs.md#next-02
import assert from "node:assert/strict";
import { test } from "node:test";
import { Linter } from "eslint";
import { nextLayers } from "./eslint-next.mjs";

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
  ["src/components/ui/Pill.tsx", "./Icon"],
  ["src/data/recipes.ts", "@/domain/amount"],
  ["src/domain/amount.ts", "@/domain/dates"],
  ["src/domain/amount.ts", "./next"],
]) {
  test(`${file} から ${from} は読める`, () => assert.deepEqual(messages(file, from), []));
}

for (const [file, from] of [
  ["src/features/dishes/DishCard.tsx", "@/data/recipes"],
  ["src/features/dishes/DishCard.tsx", "@/features/notes/Note"],
  ["src/features/dishes/DishCard.tsx", "../notes/Note"],
  ["src/features/dishes/parts/Row.tsx", "../../notes/Note"],
  ["src/features/dishes/DishCard.tsx", "@/app/page"],
  ["src/components/ui/Pill.tsx", "@/features/dishes/DishCard"],
  ["src/components/ui/Pill.tsx", "../../features/dishes/DishCard"],
  ["src/components/ui/Pill.tsx", "@/domain/amount"],
  ["src/data/recipes.ts", "@/features/dishes/DishCard"],
  ["src/domain/amount.ts", "@/data/recipes"],
  ["src/domain/amount.ts", "../data/recipes"],
  ["src/domain/amount.ts", "react"],
  ["src/domain/amount.ts", "next/navigation"],
  // フォルダの index、ui の外の部品、機能のフォルダの直下、深いフォルダ、JSX のファイル
  ["src/domain/amount.ts", "@/data"],
  ["src/features/dishes/DishCard.tsx", "@/components/Header"],
  ["src/features/Loose.tsx", "@/data/recipes"],
  ["src/features/dishes/a/b/c/Row.tsx", "@/data/recipes"],
  ["src/features/dishes/a/b/c/Row.tsx", "../../../../notes/Note"],
  ["src/domain/a/b/c/d/e/f/x.ts", "react"],
  ["src/features/dishes/DishCard.jsx", "@/data/recipes"],
]) {
  test(`${file} から ${from} は止める`, () => assert.equal(messages(file, from).length, 1));
}
