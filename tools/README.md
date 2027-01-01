# 各リポジトリで使う道具

各リポジトリは、このリポジトリを npm の部品として入れ、次の道具を使う。中身は写さない。入れ方は [templates/](../templates/README.md#検査の道具) にある。

| 道具 | 使い方 | 確かめること |
| --- | --- | --- |
| [check-docs](check-docs.mjs) | `npx --no-install check-docs` | リンク、節の ID、`仕様:` と `設計:` の行（[DOC-09](../rules/docs.md#doc-09)、[DOC-22](../rules/docs.md#doc-22)。コードが始まったあとのコメントでは、ID か URL で始まる行と、`全体` か文書の場所だけを書いた行を見る。ほかの文は、説明と読んで見ない）。`.githooks/pre-commit` の実行の権限。計画の OK の日付、番号と入れ先の欄、土台の順番とファイル（[ROLE-11](../rules/roles.md#role-11)）。Git に足したファイルだけを見るので、新しい文書は `git add` してから回す |
| [lint-text](lint-text.mjs) | `npx --no-install lint-text --staged`、`--base {コミット}` | 変えた文書の文章（[DOC-23](../rules/docs.md#doc-23)）。設定はこのリポジトリの `.textlintrc.json`。`-` で始まる名前の文書も、オプションではなく文書として渡す |
| [site-version](site-version.mjs) | `npx --no-install site-version next "{PR の題}"` | その PR を入れると出る版（[FLOW-16](../rules/workflow.md#flow-16)）。ほかの使い方は、引数なしで動かすと出る。GitHub Actions からは [release/](../release/README.md) が使う |
| [eslint-next](eslint-next.mjs) | ESLint の設定で `dev-guideline/eslint-next` を読み込む | Next.js のフォルダの向き（[NEXT-02](../rules/nextjs.md#next-02)）。`import()` と `require()`、上限の深さ（eslint-next.mjs の `MAX_DEPTH`）を超えたフォルダから `../` で外へ出る形は見ない |

- 版の指し方と上げ方、npm の `allow-git=root` は、[DEP-01](../rules/supply-chain.md#dep-01) の例外に従う。依存の定義が変わるので、OK が要る（[APV-04](../rules/approval.md#apv-04)）
- `package.json` の `version` は npm が要るために書いてあるだけで、使わない。版はタグで見る
