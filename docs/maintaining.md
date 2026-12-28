# このリポジトリを直すとき

このリポジトリを変えるときの決まりと、AI レビューに文書を渡す仕組み。各リポジトリで作業するときは読まなくてよい。AI レビューに渡す全文には上限があるので、README から分けて置く。

## このリポジトリを変えるとき

- すべて PR を通し、マージの前に SilMo さんの OK を待つ（[APV-08](../rules/approval.md#apv-08)）
- ルールを足す、変えるときは、同じ PR で [INDEX.md](../INDEX.md)、[CHANGELOG.md](../CHANGELOG.md)、要れば [対応表](../mappings/ds-930.md) も直す
- 必須のルールは少なく保ち、本当に例外のないものだけにする。多すぎると、上書きできない代わりに、ルールそのものを書き換える PR が増える
- 確かめ方が「作業する AI」のルールは、標準に置かない。PR を見ても守ったかが分からないので、推奨か、作業する AI への指示としての必須にする
- INDEX.md は手で書かず、`node scripts/check.mjs --write` で作る。`node scripts/check.mjs` は、ID の重複と形、強さと確かめ方の値、INDEX.md との食い違い、AI レビューに渡す文書の抜けと大きさ、切れたリンクを確かめる。PR ごとに CI でも回る。Node の標準だけで動き、部品は入れない
- [tools/](../tools/README.md) を変えるときは、隣のテストも直す。ひな形と道具が食い違わないかも、ここで確かめる
- [release/](../release/README.md) は、各リポジトリの公開の権限で動く。変えるときは [tools/site-version.test.mjs](../tools/site-version.test.mjs) も直す。CI は、公開しない形（`dry-run`）で action を本当に呼び、GitHub Actions の上で動くかも確かめる
- [branches/](../branches/README.md) は、各リポジトリのブランチに書き込む権限で動く。変えるときは [tools/clean-branches.test.mjs](../tools/clean-branches.test.mjs) も直す。CI は、消さない形（`dry-run`）で本当に呼ぶ
- 文章は [textlint](https://github.com/textlint/textlint) で確かめる。技術文書の決まりの束（ja-technical-writing）と、AI が書いたような言い回しを見つける束（ai-writing）を使う。設定は [.textlintrc.json](../.textlintrc.json) にある。1 文 100 字まで、読点は 1 文に 3 つまで、同じ助詞を 1 文で重ねない、など。直せない名前は設定の `allow` に足す。文末の句点を求める決まりだけは外す。設計書の `仕様: SCR-dishes` のような、文でない行も止めるため
- Markdown の形は [markdownlint](https://github.com/DavidAnson/markdownlint-cli2) で確かめる。日本語の文書に合わないルール（1 行の長さ、HTML、表の列のそろえ方、見出しの段）は [.markdownlint-cli2.jsonc](../.markdownlint-cli2.jsonc) で外し、理由も書いてある
- 下書きでない PR は、ai-review の AI レビューが動く（[.github/workflows/ai-review.yml](../.github/workflows/ai-review.yml)）。このリポジトリだけの観点は [.github/ai-review.md](../.github/ai-review.md)、担当と OK の一覧は [.github/ai-review-rules.yml](../.github/ai-review-rules.yml) にある
- 道具は `npm ci --ignore-scripts` で入れ、全部の検査を `npm run check` で回す。並びは `package.json` の `check` が正本で、CI も同じものを呼ぶ（[QA-03](../rules/quality.md#qa-03)）。版は固定し（`.npmrc` の `save-exact`）、Dependabot が 7 日待ってから上げる（[DEP-01](../rules/supply-chain.md#dep-01)〜[DEP-03](../rules/supply-chain.md#dep-03)）。マージした決定記録は書き換えないので（[DOC-13](../rules/docs.md#doc-13)）、[.textlintignore](../.textlintignore) で外す

## ID の決まり

- ID は `頭-2 けたの番号`（例: `AGT-03`）。頭は文書ごとに決まっていて、番号は文書の中で通しにする。新しいルールは、その文書の一番大きい番号の次を使う
- ID は変えない、使い回さない。やめたルールは見出しを残して「廃止（代わりは SEC-05）」と書く。外のリンクと AI レビューの指摘が切れないようにするため
- 目印は ID だけで作る（`<a id="agt-03"></a>`）。見出しの言葉を直しても `rules/agent.md#agt-03` は変わらない
- 外から指すときは、文書のリンクに ID の目印を付ける。例: `https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/agent.md#agt-03`。文中では ID で呼ぶ（「AGT-03 に当たる」）

## 版のタグの仕組み

- タグは、main へのマージのときに [release.yml](../.github/workflows/release.yml) が自動で付ける。`v1` をそのマージコミットへ進め、動かさない版のタグ `v1.0.N` を付ける。このリポジトリの PR はすべてマージの前に SilMo さんの OK を待つので（[APV-08](../rules/approval.md#apv-08)）、マージの OK がそのまま各リポジトリへ配る OK になる。作りは ai-review の [版の決まり](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#版の決まり) と同じ
- 配る範囲に PR のマージで入っていないコミット（直接 push）があるときと、`v1` が前の版へ戻されているときは、`v1` を動かさずに止まる
- ワークフローのファイルを変えるマージでは、GitHub がタグの移動を拒むことがある。そのときは次のマージで追いつく。待てないときは、手で `v1` を進め、版のタグも付ける
- 前の版へ戻すときは、手で `v1` を戻したい版のタグのコミットへ動かす。そのあとのマージでは `v1` は動かず、まずい変更を取り消す PR をマージしてから、手で `v1` を進め直す
- 手で動かすのは SilMo さんが PC からする。作業する AI の環境からは、タグを動かせないため（2026 年 12 月に確かめた。[ROLE-02](../rules/roles.md#role-02)）。どちらが動かすときも、先に作業する AI が、配る範囲に直接 push のコミットがないことを確かめ、動かす先のコミットを見せて OK をもらう

## AI レビューへの渡し方

AI レビュー（silmo-yokohama/ai-review）は、[review-input/action.yml](../review-input/action.yml) をコミットの SHA で固定して呼ぶ。受け取るのは、この版の README.md、INDEX.md、`rules/` の全文。全文はファイルに置いてまとめ役が読み、手順には INDEX.md と `rules/approval.md` だけを入れる（[ai-review の動き方](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#動き方)）。

- AI レビューは、`v1` ではなく固定した SHA で読む。マージしてから ai-review が SHA を上げる PR をマージするまでの間は、作業する AI（`v1` を読む）が AI レビューより新しい版を読む。AI レビューは古い版の決まりで見るだけで、SHA を上げれば追いつく
- まだタグに入っていない変更は、各リポジトリには効いていない
- ai-review は、このリポジトリを checkout せず、action として呼ぶ。GitHub が action をこのリポジトリの中身ごと取り込むので、決まりの文書を読める。このリポジトリは公開しているので、呼ぶ側の公開・非公開によらず、Actions の Access の設定なしで呼べる
- 公開のリポジトリでは、フォークに push したコミットも `silmo-yokohama/dev-guideline/review-input@SHA` の形で呼べてしまう。ai-review が SHA を変えるときは、その SHA にこのリポジトリの版のタグ（`v1.0.N`）が付いているかを確かめる（ai-review の [版の決まり](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#版の決まり)）
- 取り込めないとき、文書が 1 つでも欠けているときは、ジョブが止まってレビューが出ない。最新のコミットへの AI レビューも、省いた知らせもないと、マージの条件（[FLOW-11](../rules/workflow.md#flow-11)）がそろわない。知らせを残すのも同じジョブで、決まりを読めなければ動かない。だから、決まりを読めないまま OK が要らないと見なしてマージすることはない
- 渡す文書を変えるときは、action の `files` の並びを直す
- ai-review は、次の形に頼っている。変えるときは ai-review も合わせる
  - 出力の形: 文書ごとの見出しの行と、その前の空行・`---`・空行（ai-review の `scripts/guideline.mjs` が確かめる）
  - INDEX.md の分野の見出しの形: `## [分野](rules/文書.md)`（同じ）
  - `rules/approval.md` の「OK が要る変更」の節: ai-review の手順が、OK が要る項目としてこの節を指す
  - ルールの見出しの形: `### ID 題` と、その前の目印（このリポジトリの `scripts/check.mjs` も頼っている）
  - 全文の大きさ: 上限は ai-review の `scripts/guideline.mjs` が決め、このリポジトリの [scripts/review-input.mjs](../scripts/review-input.mjs) が写しを持って確かめる。超えるとレビューが止まるので、型や使い方は `rules/` の外に置く
