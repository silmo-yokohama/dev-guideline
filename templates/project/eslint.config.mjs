// 仕様: docs/development/quality.md#自動の検査
import { nextLayers } from "dev-guideline/eslint-next";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
// 非公開のリポジトリだけ。公開なら CodeQL が見るので、この行と下の「危ない書き方」を消す（QA-15）
import security from "eslint-plugin-security";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // フォルダの向き（NEXT-02）
  ...nextLayers,
  // 危ない書き方（QA-15）
  {
    ...security.configs.recommended,
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      ...security.configs.recommended.rules,
      // obj[key] の形をすべて止める決まり。型でキーを絞っていても止まるので外す
      "security/detect-object-injection": "off",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
