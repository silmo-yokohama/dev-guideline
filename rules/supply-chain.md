# DEP 部品の取り込み

乗っ取られた版や、出たばかりで問題の見つかっていない版を取り込まないための守り。ゆるめる、外す変更は [APV-05](approval.md#apv-05) に当たる。ルールの形と強さの意味は [README](../README.md#ルールの形) にある。

<a id="dep-01"></a>

### DEP-01 部品の更新は 7 日待つ

- 強さ: 標準
- 確かめ方: AI レビュー
- 決まり: 部品の更新は、Dependabot が出す PR で行う。出たばかりの版は 7 日待ってから出す（`cooldown`）。手の PR で上げてよいのは、次の 2 つだけ
  - GitHub から直接入れる silmo-yokohama/dev-guideline と、その `peerDependencies` に同じ PR で版を合わせる部品（dev-guideline が 7 日待った版）。前者はコミットの SHA で固定し、7 日は待たない。その SHA が main にあり、版のタグ（`v1.0.N`）が付いているかを確かめ、版を PR の本文に書く。npm の `allow-git=root` までは認める
  - CI で直接動かす gitleaks 本体。版と公式の SHA-256 で固定し、7 日待つ
- 理由: 乗っ取られた版の多くは、数日で取り下げられるため。SHA で指すのは、タグは付け替えられるため。main にあるかを見るのは、フォークの SHA でも入るため
- 出典: ai-review `rules/safety.md`

<a id="dep-02"></a>

### DEP-02 部品の版を固定する

- 強さ: 標準
- 確かめ方: AI レビュー
- 決まり: 部品の版は固定する（npm なら `.npmrc` の `save-exact`）
- 理由: 知らないうちに新しい版が入らないようにするため
- 出典: ai-review `rules/safety.md`

<a id="dep-03"></a>

### DEP-03 インストールスクリプトを動かさない

- 強さ: 標準
- 確かめ方: AI レビュー
- 決まり: 部品を取り込むときに、部品のインストールスクリプトを動かさない（npm なら `--ignore-scripts`）。動かさないと使えない部品は、理由を書いて上書きする（[上書きの書き方](../README.md#上書きの書き方)）
- 理由: CI や AI レビューの環境で、乗っ取られた版の中身が動かないようにするため
- 出典: ai-review `rules/safety.md`

<a id="dep-04"></a>

### DEP-04 Actions の部品を固定する

- 強さ: 必須
- 確かめ方: AI レビュー
- 決まり: GitHub Actions の部品は、GitHub 公式（`actions/`）ならタグでよい。それ以外の作者のもの（silmo-yokohama のものを含む）は、コミットの SHA で固定し、版を注記する。例外は silmo-yokohama/ai-review だけで、大きい版のタグ（`@v1`）で呼ぶ
- 理由: タグを付け替えられても、中身が変わらないようにするため
- 出典: ai-review `rules/safety.md`、DS-930 2.3.6

<a id="dep-05"></a>

### DEP-05 checkout でトークンを残さない

- 強さ: 必須
- 確かめ方: AI レビュー
- 決まり: ワークフローの checkout には `persist-credentials: false` を付け、あとのステップに GitHub のトークンを残さない
- 理由: あとのステップで動く部品に、トークンを渡さないため
- 出典: ai-review `rules/safety.md`

<a id="dep-06"></a>

### DEP-06 ワークフローの権限は要るものだけ

- 強さ: 必須
- 確かめ方: AI レビュー
- 決まり: ワークフローの `permissions` は、要るものだけを書く
- 理由: 乗っ取られたときにできることを小さくするため
- 出典: ai-review `rules/safety.md`、DS-930 2.3
