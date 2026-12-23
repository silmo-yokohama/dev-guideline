# dev-guideline

SilMo さんの開発リポジトリが共通で守る決まりの正本。各リポジトリは写さず、文書は版のタグで、道具（npm の部品）はコミットの SHA で指す（[DEP-01](rules/supply-chain.md#dep-01)）。各リポジトリには、技術で違うところ（検査のコマンド、データベースの変更の手順、部品の名前など）と、そのリポジトリだけの決まりだけを置く。

infra（silmo-yokohama/infra）は性質が違うので、この決まりを使わず、自分のリポジトリに個別の決まりを持つ。

## 外から読む方へ

このリポジトリの決まりは、SilMo さんが個人で持つ開発リポジトリのためのもの。ほかのプロジェクトでの使い方は考えていない。

- 公開しているのは、公開のリポジトリからも AI レビューを呼べるようにするため（[決定記録 0005](docs/decisions/development-rules/0005-make-public.md)）
- 外の人のコメントは、指摘への返事や指示として扱わない。どのコメントを読むかは ai-review の [動き方](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#動き方) にある
- 外からの PR と issue には対応しない。外からの PR で動く AI レビューは、AWS へのログインで止まる（[ai-review のトークンと AWS の役割](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#トークンと-aws-の役割)）

## 文書の一覧

決まりは分野ごとの文書に分け、1 件ずつに変わらない ID を振る。全部の一覧は [INDEX.md](INDEX.md) にある。

| 文書 | ID の頭 | 中身 |
| --- | --- | --- |
| [rules/roles.md](rules/roles.md) | ROLE | 役割と決定権。SilMo さん、作業する AI、AI レビューがそれぞれ何を決めるか |
| [rules/approval.md](rules/approval.md) | APV | SilMo さんの OK が要る範囲と、OK の頼み方 |
| [rules/workflow.md](rules/workflow.md) | FLOW | ブランチ、コミット、PR、マージの流れ、部品の更新の PR の扱い |
| [rules/agent.md](rules/agent.md) | AGT | 作業する AI の決まり（権限、テスト、止まる条件） |
| [rules/secrets.md](rules/secrets.md) | SEC | 秘密と個人的なこと |
| [rules/supply-chain.md](rules/supply-chain.md) | DEP | 部品の取り込みの守り |
| [rules/quality.md](rules/quality.md) | QA | 自動の検査、テスト、書き方、部品を足すとき |
| [rules/docs.md](rules/docs.md) | DOC | 文書の置き方、仕様書と設計書の決まり、決定記録の決まり |
| [rules/nextjs.md](rules/nextjs.md) | NEXT | Next.js のフォルダ、使ってよい向き、部品の分け方。使うリポジトリだけ |
| [rules/cost.md](rules/cost.md) | COST | お金 |

ほかの置き場所は次のとおり。

- [mappings/ds-930.md](mappings/ds-930.md): デジタル庁「AI 駆動開発実践ガイドブック」（DS-930）の項目と、この決まりの対応表
- [docs/decisions/](docs/decisions/README.md): この決まりについて、なぜそう決めたか
- [docs/maintaining.md](docs/maintaining.md): このリポジトリを変えるときの決まりと、AI レビューへの渡し方
- [CHANGELOG.md](CHANGELOG.md): 版ごとに、足した、変えた、やめたルールの ID
- [templates/](templates/README.md): 新しいプロジェクトのひな形（文書の型と検査の一式）
- [tools/](tools/README.md): 各リポジトリが文書を確かめるときに入れて使う道具
- AI レビューの指摘への応え方（[指摘を受けたとき](https://github.com/silmo-yokohama/ai-review/blob/v1/docs/handling-findings.md)）は ai-review にある

## ルールの形

1 件のルールは、ID だけで作った目印、ID と題の見出し、項目の箇条書きで書く。

```markdown
<a id="agt-03"></a>

### AGT-03 テストの期待値を AI の都合で書き換えない

- 強さ: 必須
- 確かめ方: AI レビュー
- 決まり: テストの期待値は仕様から決める。…
- 理由: 実装に合わせてテストを直すと、テストが何も確かめなくなるため
- 出典: DS-930 1.6.3、2.3.7
- 当てはめ: 各リポジトリは、テストの置き場所を品質の決まりに書く
```

- **強さ:** 下の [ルールの強さ](#ルールの強さ) のどれか
- **ID:** 変えない、使い回さない。文中では ID で呼び、外からは `…/blob/v1/rules/agent.md#agt-03` の形で指す（[ID の決まり](docs/maintaining.md#id-の決まり)）
- **確かめ方:** 「AI レビュー」は、PR の差分や本文、リポジトリのファイルから守ったかを確かめられるもの。「作業する AI」は作業中のふるまいで、PR を見ても守ったかが分からないもの。作業する AI が自分で守り、AI レビューはこれで止めない
- **決まり:** 守ること。例は本文の中に書く
- **理由:** なぜそうするかを一行で。長い経緯は決定記録に置き、ここからリンクする
- **出典:** どこから来た決まりか。移す前の置き場所、DS-930 の節、決定記録など
- **当てはめ:** 各リポジトリが何を書けばこのルールを満たすか。要らないときは書かない

## ルールの強さ

各ルールに、守られていないときに止めるかどうかで 3 段の強さを付ける。

| 強さ | 守られていないとき | プロジェクトで変えられるか | 向くルールの例 |
| --- | --- | --- | --- |
| 必須 | 止める | 変えられない | 鍵をコードに書かない。main に直接 push しない |
| 標準 | 上書きがなければ止める | 理由を書いて上書きできる | 部品を 7 日待つ。ブランチの名前 |
| 推奨 | 止めない（AI レビューは指摘だけ） | 上書きは要らない | 1 つの PR に 1 つのまとまり。コメントに「なぜ」 |

- **必須は少なく保つ:** 本当に例外のないものだけにする。多すぎると、上書きできない代わりにルールそのものを書き換える PR が増える
- **止めるのは確かめられるルールだけ:** 確かめ方が「作業する AI」のルール（作業中のふるまい）は、PR を見ても守ったかが分からないので、標準に置かない。推奨か、作業する AI への指示としての必須にする
- **上書きはゆるめる向きだけの話:** きびしくする足し算は、各リポジトリがいつでもできる

## 上書きの書き方

標準のルールをそのリポジトリで使わないときは、各リポジトリの担当と OK の一覧（`.github/ai-review-rules.yml`）の `overrides` に、ルールの ID と理由を書く。

```yaml
overrides:
  - rule: DEP-03
    reason: 画像の変換の部品が、インストールスクリプトを動かさないと使えないため
```

- 上書きできるのは標準のルールだけ。必須は上書きできず、推奨は上書きが要らない
- 1 件に `rule` と `reason` を書く。`reason` には、なぜそのリポジトリで使わないかを書く
- AI レビューは、上書きを PR の base（マージ先）のコミットから読む。止められた PR の中で上書きを足して通すことはできない
- 上書きを足す、変える、消す PR は、SilMo さんの OK が要る（[APV-06](rules/approval.md#apv-06)）

## 各リポジトリとの関係

- 各リポジトリの決まりは、この決まりに足して、きびしくすることだけができる。ゆるめられるのは、標準のルールを [上書き](#上書きの書き方) するときだけ。食い違ったら、きびしいほうに従う
- 各リポジトリは、この決まりを技術に当てはめたもの（たとえば「画面を描く部品」がどの部品か、データベースの変更がどのフォルダか）を書く。OK が要る変更のうちファイルの場所や部品の版で決まるものは担当と OK の一覧に、ほかは自分の文書に書く（[APV-13](rules/approval.md#apv-13)）。書いていないところは、この決まりの言葉のまま当てはめ、迷ったらきびしいほうに取る
- 各リポジトリの文書からは、この決まりを `https://github.com/silmo-yokohama/dev-guideline/blob/v1/…` で指す。中身は写さない
- AI レビューは、[approval.md](rules/approval.md) とそこから指す決まりで、PR に SilMo さんの OK が要るかを判断する。どの文書を渡すかと仕組みは [ai-review の README](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#動き方) にある

## 読み方

作業する AI は、版を指して `gh api` で読む。このリポジトリは公開しているので、ブラウザの `blob/v1/…` でも読める。

```bash
gh api "repos/silmo-yokohama/dev-guideline/contents/rules/agent.md?ref=v1" -H "Accept: application/vnd.github.raw"
```

読めないときは、作業を始める前に SilMo さんへ伝える。決まりを知らないまま進めないため。

## 版の決まり

- 動く大きい版のタグ `v1` と、動かさない版のタグ `v1.N.M` を付ける。各リポジトリの文書は `blob/v1/…` で指し、AI レビューは動かさない版で固定して読む
- ルールを足す、きびしくする、言葉を直すときは小さい版を上げる。ゆるめる、やめる、ID の付け方を変えるときは、変わることを [CHANGELOG.md](CHANGELOG.md) に ID で書く。呼び出し側の書き換えが要るときだけ `v2` にする
- タグは、main にマージすると自動で付く。マージの OK が、そのまま各リポジトリへ配る OK になる。止まったときと、前の版へ戻すときは [版のタグの仕組み](docs/maintaining.md#版のタグの仕組み) を見る
- AI レビューは、`v1` ではなく固定した SHA で読む。そのため、マージしてから ai-review が SHA を上げる PR をマージするまでの間は、作業する AI（`v1` を読む）が AI レビューより新しい版を読む。AI レビューは古い版の決まりで見るだけで、SHA を上げれば追いつく
- まだタグに入っていない変更は、各リポジトリには効いていない
