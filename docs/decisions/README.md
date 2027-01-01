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
| [0003](development-rules/0003-japanese-text-lint.md)       | 日本語の文章と Markdown の形を CI で確かめる                       | 決定 | [このリポジトリを直すとき](../maintaining.md#このリポジトリを変えるとき) |
| [0004](development-rules/0004-self-check-before-ai-review.md) | AI レビューの動き方は変えず、前のセルフチェックで回数を減らす | 一部変更（0008） | [AGT-05](../../rules/agent.md#agt-05) |
| [0005](development-rules/0005-make-public.md) | dev-guideline を公開する | 決定 | [README の外から読む方へ](../../README.md#外から読む方へ) |
| [0006](development-rules/0006-specs-and-design.md) | 仕様書と設計書を分け、節の ID で結ぶ | 決定 | [DOC](../../rules/docs.md)、[QA-12、QA-13](../../rules/quality.md#qa-12) |
| [0007](development-rules/0007-nextjs-folders.md) | Next.js の部品は、アプリの言葉を知っているかで分ける | 決定 | [NEXT](../../rules/nextjs.md) |
| [0008](development-rules/0008-checks-before-commit.md) | 軽い検査をコミットの前にも回し、道具はこのリポジトリから入れる | 決定 | [QA-14](../../rules/quality.md#qa-14)、[AGT-05](../../rules/agent.md#agt-05)、[tools/README.md](../../tools/README.md) |
| [0009](development-rules/0009-sast-tools.md) | SAST は、公開なら CodeQL、非公開なら Lint で回す | 決定 | [QA-15](../../rules/quality.md#qa-15) |
| [0010](development-rules/0010-plan-before-code.md) | どの変更も計画から始め、issue で管理する | 一部変更（0011、0015） | [ROLE-10〜ROLE-12](../../rules/roles.md#role-10)、[issue の型とラベル](../../templates/issues.md) |
| [0011](development-rules/0011-ask-before-planning.md) | 計画を立てるかは、最初に SilMo さんに聞いて決める | 決定 | [ROLE-10、ROLE-11](../../rules/roles.md#role-10)、[issue の型とラベル](../../templates/issues.md) |
| [0012](development-rules/0012-release-branches.md) | 大きい変更は release にため、デプロイを main と release だけに絞る | 一部変更（0016、0019） | [FLOW-14、FLOW-15](../../rules/workflow.md#flow-14)、[FLOW-01、FLOW-03、FLOW-10、FLOW-11](../../rules/workflow.md#flow-01)、[ROLE-04](../../rules/roles.md#role-04)、[APV-01](../../rules/approval.md#apv-01) |
| [0013](development-rules/0013-version-and-release-notes.md) | main が変わるたびに版を上げ、リリースノートに残す | 決定 | [FLOW-16、FLOW-17](../../rules/workflow.md#flow-16) |
| [0014](development-rules/0014-shared-release-action.md) | 版とリリースノートを出す仕組みを、共通の部品として呼ぶ | 決定 | [release/](../../release/README.md) |
| [0015](development-rules/0015-who-operates.md) | 取り返しのつく操作は AI がする | 一部変更（0018） | [ROLE-02、ROLE-04](../../rules/roles.md#role-02)、[AGT-02](../../rules/agent.md#agt-02)、[APV-05](../../rules/approval.md#apv-05)、[FLOW-10、FLOW-11](../../rules/workflow.md#flow-10) |
| [0016](development-rules/0016-batch-data-into-release.md) | 自動で増えるデータは、release へまとめて取り込む | 決定 | [FLOW-14](../../rules/workflow.md#flow-14) |
| [0017](development-rules/0017-delete-merged-branches.md) | マージしたブランチを、GitHub Actions がすぐ消す | 決定 | [branches/](../../branches/README.md) |
| [0018](development-rules/0018-new-payment-obligation.md) | 新しく支払いの義務が発生する操作は、SilMo さんがする | 決定 | [ROLE-02](../../rules/roles.md#role-02) |
| [0019](development-rules/0019-target-branch-in-plan.md) | 計画に入れ先を書き、新しいアプリも release にためる | 決定 | [FLOW-14](../../rules/workflow.md#flow-14)、[ROLE-11](../../rules/roles.md#role-11)、[進め方のひな形](../../templates/project/docs/development/workflow.md#ブランチの運用)、[release/](../../release/README.md#計画のタスクの入れ先) |
