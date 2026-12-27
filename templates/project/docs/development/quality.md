# 品質の決まり（{リポジトリの名前}）

このリポジトリだけの品質の決まり。共通の部分は [品質の決まり](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/quality.md) に従う。

## 自動の検査

| 検査           | コマンド     | 確かめること |
| -------------- | ------------ | ------------ |
| フォーマット   | `{コマンド}` |              |
| Lint           | `{コマンド}` |              |
| 型             | `{コマンド}` |              |
| 単体テスト     | `{コマンド}` |              |
| 文書のつながり | `npx --no-install check-docs` | リンク、ID、`仕様:` と `設計:` の行 |
| 組み立て       | `{コマンド}` |              |
| PR の題と版    | （CI だけ）  | 題の形と、更新履歴の番号（[版とリリースノート](workflow.md#版とリリースノート)） |
| 秘密の鍵       | （CI だけ）  | 鍵やトークンの混入 |
| 危ない書き方   | {公開なら「GitHub の CodeQL（既定の設定）」、非公開なら「Lint に含む」} | 共通の QA-15 |
| 文章           | `npx --no-install lint-text --base {比べるコミット}` | 変えた文書の読みやすさ。公開リポジトリだけ |

手元では `{検査をまとめて回すコマンド}` で回せる。

## コミットの前の検査

`.githooks/pre-commit` が、変えたファイルの書式と Lint、文書のつながりを見る。有効にする手順は [AGENTS.md](../../AGENTS.md#作業の始めに) にある。

## テスト

- 置き場所と名前は共通の [QA-12](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/quality.md#qa-12)、期待値の決め方は [QA-13](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/quality.md#qa-13) に従う
- {このリポジトリだけのこと。なければ「なし」}

## 止めている検査の決まり

コメントを書けない形式（`package.json` など、コメントを許さない JSON）で止めている決まりを書く。止めた PR で足し、止めるのをやめた PR で消す。なければ表を消して「なし」と書く。共通の品質の決まりがこの節の名前で指すので、節は消さない。

| 決まり         | 止めている場所 | 理由   | 止めた PR |
| -------------- | -------------- | ------ | --------- |
| {決まりの名前} | {ファイル}     | {理由} | {#番号}   |

## 書き方

- Next.js の作りは共通の [NEXT](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/nextjs.md) に従う。使わないなら、この行を消す
- {このリポジトリだけの決まり。なければ「なし」}
