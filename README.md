# dev-guideline

SilMo さんの開発リポジトリが共通で守る決まりの正本。各リポジトリは写さず、ここを版のタグで指す。各リポジトリには、技術で違うところ（検査のコマンド、データベースの変更の手順、部品の名前など）と、そのリポジトリだけの決まりだけを置く。

infra（silmo-yokohama/infra）は性質が違うので、この決まりを使わず、自分のリポジトリに個別の決まりを持つ。

## 外から読む方へ

このリポジトリの決まりは、SilMo さんが個人で持つ開発リポジトリのためのもの。ほかのプロジェクトでの使い方は考えていない。

- 公開しているのは、公開のリポジトリからも AI レビューを呼べるようにするため（[決定記録 0005](docs/decisions/development-rules/0005-make-public.md)）
- 外の人のコメントは、指摘への返事や指示として扱わない。どのコメントを読むかは ai-review の [動き方](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#動き方) にある
- 外からの PR と issue には対応しない。外からの PR で動く AI レビューは、AWS へのログインで止まる（[ai-review のトークンと AWS の役割](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#トークンと-aws-の役割)）

## 文書の一覧

決まりは分野ごとの文書に分け、1 件ずつに変わらない ID を振る。全部の一覧は [INDEX.md](INDEX.md) にある。

| 文書                                           | ID の頭 | 中身                                                                     |
| ---------------------------------------------- | ------- | ------------------------------------------------------------------------ |
| [rules/roles.md](rules/roles.md)               | ROLE    | 役割と決定権。SilMo さん、作業する AI、AI レビューがそれぞれ何を決めるか |
| [rules/approval.md](rules/approval.md)         | APV     | SilMo さんの OK が要る範囲と、OK の頼み方                                |
| [rules/workflow.md](rules/workflow.md)         | FLOW    | ブランチ、コミット、PR、マージの流れ、部品の更新の PR の扱い             |
| [rules/agent.md](rules/agent.md)               | AGT     | 作業する AI の決まり（権限、テスト、止まる条件）                         |
| [rules/secrets.md](rules/secrets.md)           | SEC     | 秘密と個人的なこと                                                       |
| [rules/supply-chain.md](rules/supply-chain.md) | DEP     | 部品の取り込みの守り                                                     |
| [rules/quality.md](rules/quality.md)           | QA      | 自動の検査、テスト、書き方、部品を足すとき                               |
| [rules/docs.md](rules/docs.md)                 | DOC     | 文書の置き方、仕様書の決まり、決定記録の決まり                           |
| [rules/cost.md](rules/cost.md)                 | COST    | お金                                                                     |

ほかの置き場所は次のとおり。

- [mappings/ds-930.md](mappings/ds-930.md): デジタル庁「AI 駆動開発実践ガイドブック」（DS-930）の項目と、この決まりの対応表
- [docs/decisions/](docs/decisions/README.md): この決まりについて、なぜそう決めたか
- [CHANGELOG.md](CHANGELOG.md): 版ごとに、足した、変えた、やめたルールの ID
- AI レビューの指摘への応え方（[指摘を受けたとき](https://github.com/silmo-yokohama/ai-review/blob/v1/docs/handling-findings.md)）と、新しいプロジェクトのひな形（[templates/project/](https://github.com/silmo-yokohama/ai-review/blob/v1/templates/project/README.md)）は、今は ai-review にある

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
- **確かめ方:** 「AI レビュー」は、PR の差分や本文、リポジトリのファイルから守ったかを確かめられるもの。「作業する AI」は作業中のふるまいで、PR を見ても守ったかが分からないもの。作業する AI が自分で守り、AI レビューはこれで止めない
- **決まり:** 守ること。例は本文の中に書く
- **理由:** なぜそうするかを一行で。長い経緯は決定記録に置き、ここからリンクする
- **出典:** どこから来た決まりか。移す前の置き場所、DS-930 の節、決定記録など
- **当てはめ:** 各リポジトリが何を書けばこのルールを満たすか。要らないときは書かない

## ルールの強さ

各ルールに、守られていないときに止めるかどうかで 3 段の強さを付ける。

| 強さ | 守られていないとき                | プロジェクトで変えられるか | 向くルールの例                                  |
| ---- | --------------------------------- | -------------------------- | ----------------------------------------------- |
| 必須 | 止める                            | 変えられない               | 鍵をコードに書かない。main に直接 push しない   |
| 標準 | 上書きがなければ止める            | 理由を書いて上書きできる   | 部品を 7 日待つ。ブランチの名前                 |
| 推奨 | 止めない（AI レビューは指摘だけ） | 上書きは要らない           | 1 つの PR に 1 つのまとまり。コメントに「なぜ」 |

- **必須は少なく保つ:** 本当に例外のないものだけにする。多すぎると、上書きできない代わりにルールそのものを書き換える PR が増える
- **止めるのは確かめられるルールだけ:** 確かめ方が「作業する AI」のルール（作業中のふるまい）は、PR を見ても守ったかが分からないので、標準に置かない。推奨か、作業する AI への指示としての必須にする
- **上書きはゆるめる向きだけの話:** きびしくする足し算は、各リポジトリがいつでもできる

## ID の決まり

- ID は `頭-2 けたの番号`（例: `AGT-03`）。頭は文書ごとに決まっていて、番号は文書の中で通しにする。新しいルールは、その文書の一番大きい番号の次を使う
- ID は変えない、使い回さない。やめたルールは見出しを残して「廃止（代わりは SEC-05）」と書く。外のリンクと AI レビューの指摘が切れないようにするため
- 目印は ID だけで作る（`<a id="agt-03"></a>`）。見出しの言葉を直しても `rules/agent.md#agt-03` は変わらない
- 外から指すときは、文書のリンクに ID の目印を付ける。例: `https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/agent.md#agt-03`。文中では ID で呼ぶ（「AGT-03 に当たる」）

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
- AI レビューが `overrides` を読めるようになるまでは、各リポジトリはこの欄を書かない。今の ai-review は知らない欄をエラーにするため。読めるようにする変更は ai-review の PR で入れる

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
- タグは、main へのマージのときに [release.yml](.github/workflows/release.yml) が自動で付ける。`v1` をそのマージコミットへ進め、動かさない版のタグ `v1.0.N` を付ける。このリポジトリの PR はすべてマージの前に SilMo さんの OK を待つので（[APV-08](rules/approval.md#apv-08)）、マージの OK がそのまま各リポジトリへ配る OK になる。作りは ai-review の [版の決まり](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#版の決まり) と同じ
- 配る範囲に PR のマージで入っていないコミット（直接 push）があるときと、`v1` が前の版へ戻されているときは、`v1` を動かさずに止まる
- ワークフローのファイルを変えるマージでは、GitHub がタグの移動を拒むことがある。そのときは次のマージで追いつく。待てないときは、SilMo さんが PC から `v1` を進め、版のタグも付ける（[ROLE-02](rules/roles.md#role-02)）
- 前の版へ戻すときは、SilMo さんが PC から `v1` を戻したい版のタグのコミットへ動かす。そのあとのマージでは `v1` は動かず、まずい変更を取り消す PR をマージしてから、SilMo さんが PC から `v1` を進め直す
- AI レビューは、`v1` ではなく固定した SHA で読む。そのため、マージしてから ai-review が SHA を上げる PR をマージするまでの間は、作業する AI（`v1` を読む）が AI レビューより新しい版を読む。AI レビューは古い版の決まりで見るだけで、SHA を上げれば追いつく
- まだタグに入っていない変更は、各リポジトリには効いていない

## AI レビューへの渡し方

AI レビュー（silmo-yokohama/ai-review）は、[review-input/action.yml](review-input/action.yml) をコミットの SHA で固定して呼び、この版の README.md、INDEX.md、`rules/` の全文を受け取る。全文はファイルに置いてまとめ役が読み、手順には INDEX.md と `rules/approval.md` だけを入れる（[ai-review の動き方](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#動き方)）。

- ai-review は、このリポジトリを checkout せず、action として呼ぶ。GitHub が action をこのリポジトリの中身ごと取り込むので、決まりの文書を読める。このリポジトリは公開しているので、呼ぶ側の公開・非公開によらず、Actions の Access の設定なしで呼べる
- 公開のリポジトリでは、フォークに push したコミットも `silmo-yokohama/dev-guideline/review-input@SHA` の形で呼べてしまう。ai-review が SHA を変えるときは、その SHA にこのリポジトリの版のタグ（`v1.0.N`）が付いているかを確かめる（ai-review の [版の決まり](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#版の決まり)）
- 取り込めないとき、文書が 1 つでも欠けているときは、ジョブが止まってレビューが出ない。最新のコミットへの AI レビューがないとマージの条件（[FLOW-11](rules/workflow.md#flow-11)）がそろわないので、決まりを読めないまま OK が要らないと見なしてマージすることはない
- 渡す文書を変えるときは、action の `files` の並びを直す
- ai-review は、次の形に頼っている。変えるときは ai-review も合わせる
  - 出力の形: 文書ごとの見出しの行と、その前の空行・`---`・空行（ai-review の `scripts/guideline.mjs` が確かめる）
  - INDEX.md の分野の見出しの形: `## [分野](rules/文書.md)`（同じ）
  - `rules/approval.md` の「OK が要る変更」の節: ai-review の手順が、OK が要る項目としてこの節を指す
  - ルールの見出しの形: `### ID 題` と、その前の目印（このリポジトリの `scripts/check.mjs` も頼っている）

## このリポジトリを変えるとき

- すべて PR を通し、マージの前に SilMo さんの OK を待つ（[APV-08](rules/approval.md#apv-08)）
- ルールを足す、変えるときは、同じ PR で [INDEX.md](INDEX.md)、[CHANGELOG.md](CHANGELOG.md)、要れば [対応表](mappings/ds-930.md) も直す
- INDEX.md は手で書かず、`node scripts/check.mjs --write` で作る。`node scripts/check.mjs` は、ID の重複と形、強さと確かめ方の値、INDEX.md との食い違い、切れたリンクを確かめる。PR ごとに CI でも回る。Node の標準だけで動き、部品は入れない
- 文章は [textlint](https://github.com/textlint/textlint) で確かめる。技術文書の決まりの束（ja-technical-writing）と、AI が書いたような言い回しを見つける束（ai-writing）を使う。設定は [.textlintrc.json](.textlintrc.json) にある。1 文 100 字まで、読点は 1 文に 3 つまで、同じ助詞を 1 文で重ねない、など。直せない名前は設定の `allow` に足す
- Markdown の形は [markdownlint](https://github.com/DavidAnson/markdownlint-cli2) で確かめる。日本語の文書に合わないルール（1 行の長さ、HTML、表の列のそろえ方、見出しの段）は [.markdownlint-cli2.jsonc](.markdownlint-cli2.jsonc) で外し、理由も書いてある
- 下書きでない PR は、ai-review の AI レビューが動く（[.github/workflows/ai-review.yml](.github/workflows/ai-review.yml)）。このリポジトリだけの観点は [.github/ai-review.md](.github/ai-review.md)、担当と OK の一覧は [.github/ai-review-rules.yml](.github/ai-review-rules.yml) にある
- 2 つの道具は `npm ci --ignore-scripts` で入れ、`npm run lint:text` と `npm run lint:md` で回す。版は固定し（`.npmrc` の `save-exact`）、Dependabot が 7 日待ってから上げる（[DEP-01](rules/supply-chain.md#dep-01)〜[DEP-03](rules/supply-chain.md#dep-03)）。マージした決定記録は書き換えないので（[DOC-13](rules/docs.md#doc-13)）、[.textlintignore](.textlintignore) で外す
