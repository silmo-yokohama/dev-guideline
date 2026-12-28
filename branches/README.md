# 使い終わったブランチを消す部品

各リポジトリの GitHub Actions から呼ぶと、PR をマージしたすぐあとに、そのブランチが消える（[FLOW-10](../rules/workflow.md#flow-10)）。前にたまった分も、同じ条件で一緒に消す。中身は写さない。作りのわけは [決定記録 0017](../docs/decisions/development-rules/0017-delete-merged-branches.md) にある。

## 消すブランチ

次のどれかに当たるものを消す。どれも、中身は main か GitHub の PR に残っているので、あとから戻せる。

- **マージ済み:** 先頭のコミットが、マージした PR の最後のコミットと同じ
- **Dependabot の閉じた PR:** 先頭のコミットが、その PR の最後のコミットと同じ
- **main に全部入っている:** 最後のコミットから 7 日たっている。日を空けるのは、切ったばかりのブランチを消さないため。`release/` で始まるものは、これからためることがあるので、マージ済みになるまで消さない

次のものは、上に当たっても消さない。

- 既定のブランチ
- 開いている PR の元か先になっているもの
- 呼ぶ側の `keep` に書いたもの
- 読んだあとに動いたもの

マージのあとにコミットを足したブランチと、マージせずに閉じた PR のブランチは、どれにも当たらないので残る。

## 入れ方

ひな形から始めたリポジトリには、もう入っている。前からあるリポジトリは、次の順に入れる。CI の設定が変わり、書き込みの権限も渡すので、マージの前に OK が要る（[APV-05](../rules/approval.md#apv-05)）。

1. 手元で一覧を出し、消してよいものだけかを確かめる。残すものがあれば `keep` に書く

   ```bash
   node tools/clean-branches.mjs {持ち主/リポジトリ} --dry-run --keep "{残すブランチ}"
   ```

2. ひな形の [branches.yml](../templates/project/.github/workflows/branches.yml) を写す。`{SHA}` と `{版}` の決め方は、[release/ の入れ方](../release/README.md#入れ方) の 1 と同じ
3. `.github/dependabot.yml` の `github-actions` で、`silmo-yokohama/dev-guideline*` を止める（[release/ の入れ方](../release/README.md#入れ方) の 5 と同じ）

入れる PR をマージすると、その場で最初の片付けが動き、前にたまった分も消える。OK を頼むときに、1 の一覧も見せる。

GitHub の Settings の「Automatically delete head branches」は、入れなくてよい。入っていても困らない。

## 戻し方

消したブランチの名前と、先頭のコミットの SHA は、「Actions」の「Branches」の実行のまとめに残る。

- PR があったもの: PR の画面の「Restore branch」を押す
- PR がなかったもの: まとめの SHA から、同じ名前でブランチを切り直す

## うまくいかないとき

- **片付けに失敗した:** 次に PR をマージしたときに、残った分も消える。読めないものが 1 つでもあれば、何も消さずに止まる
- **消えたブランチで作業を続けるとき:** そのまま push すれば、同じ名前で作り直される。マージ済みなら、最新の main から切り直す
