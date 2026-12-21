# 決定記録

開発の共通の決まりについて、なぜそう決めたかを、1 つの決定につき 1 つのファイルで残す。書く基準、置き方、決まり、書き方は [DOC-10](../../rules/docs.md#doc-10)〜[DOC-14](../../rules/docs.md#doc-14) にある。

ai-review にいたころの決定記録（0001〜0007）は、ai-review の [決定記録](https://github.com/silmo-yokohama/ai-review/blob/v1/docs/decisions/README.md) に残っている。番号は、このリポジトリの中で 0001 から振り直す。

## 一覧

今どうなっているかは「今の形」の文書を読む。決定記録は、なぜそうなったかを追うときに読む。

### 開発の決まり

| 番号                                                    | 題                                                                   | 状態 | 今の形                    |
| ------------------------------------------------------- | -------------------------------------------------------------------- | ---- | ------------------------- |
| [0001](development-rules/0001-dev-guideline-repository.md) | 共通の決まりを dev-guideline に移し、ID と 3 段の強さを付ける      | 一部変更（0005） | [README](../../README.md) |
| [0002](development-rules/0002-auto-release-tags.md)        | マージでタグを自動で付ける                                           | 決定 | [README の版の決まり](../../README.md#版の決まり) |
| [0003](development-rules/0003-japanese-text-lint.md)       | 日本語の文章と Markdown の形を CI で確かめる                       | 決定 | [README の変えるとき](../../README.md#このリポジトリを変えるとき) |
| [0004](development-rules/0004-self-check-before-ai-review.md) | AI レビューの動き方は変えず、前のセルフチェックで回数を減らす | 決定 | [AGT-05](../../rules/agent.md#agt-05) |
| [0005](development-rules/0005-make-public.md) | dev-guideline を公開する | 決定 | [README の外から読む方へ](../../README.md#外から読む方へ) |
