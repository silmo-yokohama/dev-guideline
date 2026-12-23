# 変更の進め方（{リポジトリの名前}）

このリポジトリだけの進め方。ブランチ、コミット、PR、マージの流れは、共通の [変更の進め方](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/workflow.md) に従う。ここには、技術で違うところと、このリポジトリだけの決まりを書く。

## 変更の入口

| 変えるもの | 入口                         | 確かめ方                   |
| ---------- | ---------------------------- | -------------------------- |
| アプリ     | `タスク` の issue に計画を書き、`{ラベル}` ラベルを付けた PR を出す | 自動の検査と AI のレビュー |

<!-- データの登録など、PR を通らない入口があれば足す -->

## OK が要る変更の当てはめ

共通の [OK が要る変更](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#ok-required) が、このリポジトリでどれに当たるか。読み方は共通の [各リポジトリが書くこと](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#apv-13) のとおり（足すものだけで、ゆるめられない）。

ファイルの場所や部品の版で決まるもの（画面を描く部品、migration、依存の定義と lock、取り込みの設定、アプリの設定、守りが書いてある文書など）は、[担当と OK の一覧](../../.github/ai-review-rules.yml) が正本。AI レビューはこの一覧で判定する。ここには、それで決まらないものだけを書く。

- **ファイルの場所で決まらない当てはめ:** {例: `package.json` の `scripts` のうち検査の並び。なければ「なし」}
- **このリポジトリだけで足す項目:** {ファイルの場所で決まるものは一覧に書く。ここにはそれ以外を書く。なければ「なし」}

## データベースの変更

<!-- データベースがなければ節ごと消す。migration の名前、足し方、設計書と型の直し方、適用の手順 -->

## 部品の更新

<!-- Dependabot の設定のファイル、更新する部品の種類 -->

- `textlint` で始まる部品は、1 つの PR にまとまって出る。使える版は dev-guideline の `peerDependencies` が決めている。合わない版の PR は、dev-guideline がその版に上がるまでマージしない。非公開なら、この行を消す
- 鍵の混入を見る gitleaks は、Dependabot が版を上げないので、手で PR を出す（共通の [DEP-01](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/supply-chain.md#dep-01)、[APV-04](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#apv-04)）。公式のリリースの `checksums.txt` を見て、[ci.yml](../../.github/workflows/ci.yml) の版と SHA-256 を一緒に直す

### 大きい版上げを止めている部品

| 部品 | 止めている理由 | 戻す条件 |
| ---- | -------------- | -------- |

<!-- なければ表ごと消す -->
