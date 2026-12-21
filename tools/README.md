# 文書を確かめる道具

各リポジトリは、このリポジトリを npm の部品として入れ、次の道具を使う。中身は写さない。入れ方は [templates/](../templates/README.md#検査の道具) にある。

| 道具 | 使い方 | 確かめること |
| --- | --- | --- |
| [check-docs](check-docs.mjs) | `npx --no-install check-docs` | リンク、節の ID、`仕様:` と `設計:` の行（[DOC-09](../rules/docs.md#doc-09)、[DOC-22](../rules/docs.md#doc-22)）。`.githooks/pre-commit` の実行の権限 |
| [lint-text](lint-text.mjs) | `npx --no-install lint-text --staged`、`--base {コミット}` | 変えた文書の文章（[DOC-23](../rules/docs.md#doc-23)）。設定はこのリポジトリの `.textlintrc.json` |
| [eslint-next](eslint-next.mjs) | ESLint の設定で `dev-guideline/eslint-next` を読み込む | Next.js のフォルダの向き（[NEXT-02](../rules/nextjs.md#next-02)）。`import()` は見ない |

- 版は動かさない版のタグ（`v1.0.N`）で指し、lock ファイルがコミットを固定する。上げるときは、タグを書き換える PR を手で出す（[DEP-01](../rules/supply-chain.md#dep-01) の例外）。依存の定義が変わるので、OK が要る（[APV-04](../rules/approval.md#apv-04)）
- npm 12 からは、GitHub から直接入れる部品が既定で止まる。各リポジトリの `.npmrc` に `allow-git=root` を書き、`package.json` に直接書いたものだけを許す
- `package.json` の `version` は npm が要るために書いてあるだけで、使わない。版はタグで見る
