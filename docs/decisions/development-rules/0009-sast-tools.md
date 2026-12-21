---
状態: 決定
日付: 2026-12-22
変えた記録: なし
---

# 0009. SAST は、公開なら CodeQL、非公開なら Lint で回す

## 背景

DS-930 の 1.6.5 は、試作でも SAST（コードを動かさずに危ない書き方を探す検査）を省かないとしている。今までは対応表で「まだ」にしていた。有料の道具は使わないことが前提になる（[COST-01](../../../rules/cost.md#cost-01)）。

## 決定

SAST を入れることは、2026 年 12 月 22 日に SilMo さんが決めた。道具の選び方は作業した AI が決めた。このリポジトリの PR で SilMo さんの OK を受ける。

- 公開リポジトリは、GitHub の CodeQL を既定の設定で使う
- 非公開のリポジトリは、今の ESLint に `eslint-plugin-security` を足す

## ほかの案

- **すべて CodeQL にする:** 個人の Free と Pro では、公開リポジトリでしか使えない（[GitHub の説明](https://docs.github.com/en/code-security/code-scanning/troubleshooting-code-scanning/cannot-enable-codeql-in-a-private-repository)）
- **CodeQL をワークフローのファイルで呼ぶ:** 設定が差分に残る。ただ、GitHub 公式（`actions/`）でない部品の SHA を各リポジトリで上げ続けることになる。既定の設定なら、PR の check run で動いたことを確かめられる
- **Semgrep の無料版:** 見る決まりは多い。別のジョブが要り、非公開のリポジトリの Actions の枠を使う。枠が足りるようになったら考え直す

## 結果

- 非公開のリポジトリの検査は、Lint の時間に含まれ、Actions の時間はほとんど増えない
- `eslint-plugin-security` は 1 つのファイルの書き方だけを見るので、CodeQL より浅い
- recipe-book のコードで試すと、`src/` の 21 件がすべて `detect-object-injection` の指摘だった。型でキーを絞った `obj[key]` まで止める決まりなので、ひな形では外した。残りの決まりの指摘は `src/` では 0 件だった
