# 変更の進め方（{リポジトリの名前}）

このリポジトリだけの進め方。ブランチ、コミット、PR、マージの流れは、共通の [変更の進め方](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/workflow.md) に従う。ここには、技術で違うところと、このリポジトリだけの決まりを書く。

## 変更の入口

| 変えるもの | 入口                         | 確かめ方                   |
| ---------- | ---------------------------- | -------------------------- |
| アプリ     | プランニングするかを聞き（共通の ROLE-10）、`{ラベル}` ラベルを付けた PR を出す | 自動の検査と AI のレビュー |

<!-- データの登録など、PR を通らない入口があれば足す -->

## ブランチの運用

わけと例外は、共通の [FLOW-14](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/workflow.md#flow-14) にある。食い違ったら、共通の決まりに従う。

| ブランチ | 役目 | 切る元 | PR の出し先 |
| --- | --- | --- | --- |
| main | 本番。直接 push しない | なし | なし |
| `release/v1` の形 | 大きい変更を、仕上がるまでためる。直接 push しない | main | main |
| 作業のブランチ（`feat/…`、`fix/…` など） | PR 1 本分の変更 | 出し先と同じブランチ | 下の「出し先の決め方」 |

**出し先の決め方:** 書き始める前に、上から順に当てはめる。

1. 計画のタスクは、[作る順番](../roadmap.md#作る順番) の「入れ先」に出す
2. PR が何本かに分かれる変更、作り直し、プレビューで見せる画面の変更は、`release/…` に出す
3. 残りの小さい変更（バグの直し、設定、文書）は、main に出す

**release にためる手順:**

1. `release/v1` がまだなければ、main から切る。前に使った名前は使い回さない
2. `release/v1` から作業のブランチを切り、`release/v1` へ PR を出す。検査と AI レビューは、main へ出すときと同じ
3. main が変わったら `release/v1` へ取り込む。まとめてよいときと、ぶつかったときの入れ方は、共通の [FLOW-14](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/workflow.md#flow-14) の「main の取り込み」にある
4. ためるものが全部そろったら、`release/v1` から main へ PR を出す
5. main に入ったら、`release/v1` は消す

**してはいけないこと:**

- 「まだ公開していない」「見る人に影響がない」を理由に、release にためるものを main へ出すこと
- 計画の「入れ先」を、自分の判断で書き換えること。変えたいときは、始める前に SilMo さんへ聞く

release にためるタスクを main へ出すと、[version.yml](../../.github/workflows/version.yml) の検査で落ちる（[計画のタスクの入れ先](https://github.com/silmo-yokohama/dev-guideline/blob/v1/release/README.md#計画のタスクの入れ先)）。ほかの出し先の違いと、計画にない変更は、検査では見つからない。自分で確かめる。

## OK が要る変更の当てはめ

共通の [OK が要る変更](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#ok-required) が、このリポジトリでどれに当たるか。読み方は共通の [各リポジトリが書くこと](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#apv-13) のとおり（足すものだけで、ゆるめられない）。

ファイルの場所や部品の版で決まるもの（画面を描く部品、migration、依存の定義と lock、取り込みの設定、アプリの設定、守りが書いてある文書など）は、[担当と OK の一覧](../../.github/ai-review-rules.yml) が正本。AI レビューはこの一覧で判定する。ここには、それで決まらないものだけを書く。

- **ファイルの場所で決まらない当てはめ:** {例: `package.json` の `scripts` のうち検査の並び。なければ「なし」}
- **このリポジトリだけで足す項目:** {ファイルの場所で決まるものは一覧に書く。ここにはそれ以外を書く。なければ「なし」}

## 版とリリースノート

FLOW-16 を始めた。main が変わるたびに、`.github/workflows/release.yml` が版を 1 つ上げ、タグとリリースノートを出す。決め方と、うまくいかないときは、共通の [版とリリースノートを自動で出す部品](https://github.com/silmo-yokohama/dev-guideline/blob/v1/release/README.md) にある。

- **タグが付くとき:** main に PR が入ったときだけ。1 回で 1 つ付く。release に入れたときは付かない。ためた分は、release が main へ入ったときに、まとめて 1 つの版になる
- **タグを付けるもの:** `release.yml` だけ。手で付けない、付け替えない、消さない
- **最初の版:** 1.0.0。新しいアプリでは、`release/v1` が main へ入ったときに出す。そのため、`release.yml` は土台の PR に入れず、`release/v1` へ出す最初の PR で足す
- **上げる所:** main へ出す PR の題で決まる（[版の決め方](https://github.com/silmo-yokohama/dev-guideline/blob/v1/release/README.md#版の決め方)）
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
