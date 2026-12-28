# 変更の進め方（{リポジトリの名前}）

このリポジトリだけの進め方。ブランチ、コミット、PR、マージの流れは、共通の [変更の進め方](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/workflow.md) に従う。ここには、技術で違うところと、このリポジトリだけの決まりを書く。

## 変更の入口

| 変えるもの | 入口                         | 確かめ方                   |
| ---------- | ---------------------------- | -------------------------- |
| アプリ     | プランニングするかを聞き（共通の ROLE-10）、`{ラベル}` ラベルを付けた PR を出す | 自動の検査と AI のレビュー |

<!-- データの登録など、PR を通らない入口があれば足す -->

## OK が要る変更の当てはめ

共通の [OK が要る変更](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#ok-required) が、このリポジトリでどれに当たるか。読み方は共通の [各リポジトリが書くこと](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#apv-13) のとおり（足すものだけで、ゆるめられない）。

ファイルの場所や部品の版で決まるもの（画面を描く部品、migration、依存の定義と lock、取り込みの設定、アプリの設定、守りが書いてある文書など）は、[担当と OK の一覧](../../.github/ai-review-rules.yml) が正本。AI レビューはこの一覧で判定する。ここには、それで決まらないものだけを書く。

- **ファイルの場所で決まらない当てはめ:** {例: `package.json` の `scripts` のうち検査の並び。なければ「なし」}
- **このリポジトリだけで足す項目:** {ファイルの場所で決まるものは一覧に書く。ここにはそれ以外を書く。なければ「なし」}

## 版とリリースノート

FLOW-16 を始めた。main が変わるたびに、[release.yml](../../.github/workflows/release.yml) が版を 1 つ上げ、タグとリリースノートを出す。どこを上げるかは PR の題で決まる。決め方と、うまくいかないときは、共通の [版とリリースノートを自動で出す部品](https://github.com/silmo-yokohama/dev-guideline/blob/v1/release/README.md) にある。

- **番号の正本:** Git のタグ。`package.json` に `version` は書かない
- **PR の題:** `種類: 変えたこと` の形にする。そのままリリースノートになるので、あとで読んで分かる文にする。形が違うと [version.yml](../../.github/workflows/version.yml) の検査で落ちる
- **更新履歴:** {版ごとの更新履歴の画面があれば、JSON の場所と足し方。なければ「版ごとの更新履歴の画面はない」}

## 使い終わったブランチ

PR をマージすると、[branches.yml](../../.github/workflows/branches.yml) がそのブランチを消す。消すものと戻し方は、共通の [使い終わったブランチを消す部品](https://github.com/silmo-yokohama/dev-guideline/blob/v1/branches/README.md) にある。

- **残すブランチ:** {デプロイ先など、main を指したまま使い続けるブランチ。`keep` に書いた名前と、残すわけ。なければ「なし」}

## データベースの変更

<!-- データベースがなければ節ごと消す。migration の名前、足し方、設計書と型の直し方、適用の手順 -->

## 部品の更新

<!-- Dependabot の設定のファイル、更新する部品の種類 -->

- dev-guideline と、その `peerDependencies` にある部品（`textlint` と 2 つの preset）は、手の PR で一緒に上げる（共通の [DEP-01](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/supply-chain.md#dep-01)）。部品の版は `peerDependencies` に合わせる。ほかの `textlint` の部品を足したら、Dependabot に任せる。非公開なら、dev-guideline のことだけを残す
- 鍵の混入を見る gitleaks は、Dependabot が版を上げないので、これも手で PR を出す（DEP-01、[APV-04](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#apv-04)）。公式のリリースの `checksums.txt` を見て、[ci.yml](../../.github/workflows/ci.yml) の版と SHA-256 を一緒に直す

### 大きい版上げを止めている部品

| 部品 | 止めている理由 | 戻す条件 |
| ---- | -------------- | -------- |

<!-- なければ表ごと消す -->
