# ルールの一覧

全部のルールの ID、強さ、確かめ方、題。`node scripts/check.mjs --write` で作るので、手で直さない。強さと確かめ方の意味は [README](README.md#ルールの形) にある。

## [ROLE 役割と決定権](rules/roles.md)

| ID | 強さ | 確かめ方 | 題 |
| --- | --- | --- | --- |
| [ROLE-01](rules/roles.md#role-01) | 必須 | AI レビュー | 最後に決めるのは SilMo さん |
| [ROLE-02](rules/roles.md#role-02) | 必須 | 作業する AI | SilMo さんだけがする操作 |
| [ROLE-03](rules/roles.md#role-03) | 必須 | 作業する AI | 作業する AI はマージまで運ぶ |
| [ROLE-04](rules/roles.md#role-04) | 必須 | 作業する AI | 同じことに、OK を 2 回もらわない |
| [ROLE-05](rules/roles.md#role-05) | 必須 | AI レビュー | 自分でマージできる範囲を、自分で広げない |
| [ROLE-06](rules/roles.md#role-06) | 推奨 | AI レビュー | 決めたことを決まりの文書に書きためる |
| [ROLE-07](rules/roles.md#role-07) | 推奨 | AI レビュー | 保守しやすい設計を考えてから書く |
| [ROLE-10](rules/roles.md#role-10) | 必須 | 作業する AI | 書く前に、プランニングするかを SilMo さんに聞く |
| [ROLE-11](rules/roles.md#role-11) | 必須 | 作業する AI | 新しいアプリと作り直しは、計画を勧める |
| [ROLE-12](rules/roles.md#role-12) | 必須 | 作業する AI | 計画を黙って変えない |
| [ROLE-08](rules/roles.md#role-08) | 必須 | AI レビュー | AI レビューは判断の材料を出す |
| [ROLE-09](rules/roles.md#role-09) | 必須 | AI レビュー | AI レビューはコードを直さない |

## [APV SilMo さんの OK が要る範囲と頼み方](rules/approval.md)

| ID | 強さ | 確かめ方 | 題 |
| --- | --- | --- | --- |
| [APV-01](rules/approval.md#apv-01) | 必須 | AI レビュー | 仕様と画面 |
| [APV-02](rules/approval.md#apv-02) | 必須 | AI レビュー | データベースの形 |
| [APV-03](rules/approval.md#apv-03) | 必須 | AI レビュー | お金と外のサービス |
| [APV-04](rules/approval.md#apv-04) | 必須 | AI レビュー | 部品と参照先 |
| [APV-05](rules/approval.md#apv-05) | 必須 | AI レビュー | 安全を弱める変更 |
| [APV-06](rules/approval.md#apv-06) | 必須 | AI レビュー | AI の裁量を広げる変更 |
| [APV-07](rules/approval.md#apv-07) | 必須 | 作業する AI | 見たいと言われた PR |
| [APV-08](rules/approval.md#apv-08) | 必須 | AI レビュー | 共通の決まりのリポジトリ |
| [APV-09](rules/approval.md#apv-09) | 必須 | 作業する AI | 一覧に当たらない変更は OK を待たない |
| [APV-10](rules/approval.md#apv-10) | 必須 | AI レビュー | PR に「SilMo さんの OK」を書く |
| [APV-11](rules/approval.md#apv-11) | 必須 | AI レビュー | Dependabot の PR の見分け方 |
| [APV-12](rules/approval.md#apv-12) | 必須 | AI レビュー | Dependabot のほかの更新の道具 |
| [APV-13](rules/approval.md#apv-13) | 必須 | AI レビュー | 各リポジトリが書くこと |
| [APV-14](rules/approval.md#apv-14) | 必須 | 作業する AI | 一通で決められるように頼む |

## [FLOW ブランチ、PR、マージ](rules/workflow.md)

| ID | 強さ | 確かめ方 | 題 |
| --- | --- | --- | --- |
| [FLOW-01](rules/workflow.md#flow-01) | 必須 | AI レビュー | すべて PR を通す |
| [FLOW-02](rules/workflow.md#flow-02) | 推奨 | AI レビュー | 1 つの PR に 1 つのまとまり |
| [FLOW-03](rules/workflow.md#flow-03) | 標準 | AI レビュー | ブランチの切り方と名前 |
| [FLOW-04](rules/workflow.md#flow-04) | 標準 | AI レビュー | コミットのメッセージ |
| [FLOW-05](rules/workflow.md#flow-05) | 標準 | AI レビュー | 共同作者の行を付けない |
| [FLOW-06](rules/workflow.md#flow-06) | 必須 | AI レビュー | 作者は SilMo さんのアカウント |
| [FLOW-07](rules/workflow.md#flow-07) | 標準 | AI レビュー | PR に AI の使い方を書く |
| [FLOW-08](rules/workflow.md#flow-08) | 推奨 | 作業する AI | 作業中は下書き、仕上がったら下書きを外す |
| [FLOW-09](rules/workflow.md#flow-09) | 必須 | AI レビュー | AI レビューの指摘の受け方 |
| [FLOW-10](rules/workflow.md#flow-10) | 必須 | 作業する AI | squash でマージし、メッセージを書き直す |
| [FLOW-11](rules/workflow.md#flow-11) | 必須 | 作業する AI | マージの条件 |
| [FLOW-12](rules/workflow.md#flow-12) | 必須 | 作業する AI | Dependabot の PR の流れ |
| [FLOW-13](rules/workflow.md#flow-13) | 標準 | AI レビュー | 大きい版上げを止める部品 |
| [FLOW-14](rules/workflow.md#flow-14) | 必須 | 作業する AI | 大きい変更は release にためる |
| [FLOW-15](rules/workflow.md#flow-15) | 標準 | AI レビュー | デプロイは main と release だけ |

## [AGT 作業する AI の決まり](rules/agent.md)

| ID | 強さ | 確かめ方 | 題 |
| --- | --- | --- | --- |
| [AGT-01](rules/agent.md#agt-01) | 必須 | AI レビュー | 秘密のファイルを AI に読ませない |
| [AGT-02](rules/agent.md#agt-02) | 必須 | AI レビュー | AI に本番を直接変えさせない |
| [AGT-03](rules/agent.md#agt-03) | 必須 | AI レビュー | テストの期待値を AI の都合で書き換えない |
| [AGT-04](rules/agent.md#agt-04) | 必須 | 作業する AI | 同じ方針で 2 回失敗したら止まる |
| [AGT-05](rules/agent.md#agt-05) | 必須 | 作業する AI | AI レビューの前に自分で見て直す |

## [SEC 秘密と個人的なこと](rules/secrets.md)

| ID | 強さ | 確かめ方 | 題 |
| --- | --- | --- | --- |
| [SEC-01](rules/secrets.md#sec-01) | 必須 | AI レビュー | 鍵を書かない |
| [SEC-02](rules/secrets.md#sec-02) | 標準 | AI レビュー | 鍵の置き場所は書き、値は書かない |
| [SEC-03](rules/secrets.md#sec-03) | 必須 | AI レビュー | 鍵の混入を自動で確かめる |
| [SEC-04](rules/secrets.md#sec-04) | 必須 | AI レビュー | 個人的なことを書かない |

## [DEP 部品の取り込み](rules/supply-chain.md)

| ID | 強さ | 確かめ方 | 題 |
| --- | --- | --- | --- |
| [DEP-01](rules/supply-chain.md#dep-01) | 標準 | AI レビュー | 部品の更新は 7 日待つ |
| [DEP-02](rules/supply-chain.md#dep-02) | 標準 | AI レビュー | 部品の版を固定する |
| [DEP-03](rules/supply-chain.md#dep-03) | 標準 | AI レビュー | インストールスクリプトを動かさない |
| [DEP-04](rules/supply-chain.md#dep-04) | 必須 | AI レビュー | Actions の部品を固定する |
| [DEP-05](rules/supply-chain.md#dep-05) | 必須 | AI レビュー | checkout でトークンを残さない |
| [DEP-06](rules/supply-chain.md#dep-06) | 必須 | AI レビュー | ワークフローの権限は要るものだけ |

## [QA 検査とテスト](rules/quality.md)

| ID | 強さ | 確かめ方 | 題 |
| --- | --- | --- | --- |
| [QA-01](rules/quality.md#qa-01) | 必須 | AI レビュー | PR ごとに自動の検査を回す |
| [QA-02](rules/quality.md#qa-02) | 標準 | AI レビュー | 少なくとも見るもの |
| [QA-03](rules/quality.md#qa-03) | 標準 | AI レビュー | 検査の並びは 1 か所を正本にする |
| [QA-14](rules/quality.md#qa-14) | 標準 | AI レビュー | コミットの前に軽い検査を回す |
| [QA-15](rules/quality.md#qa-15) | 標準 | AI レビュー | コードの危ない書き方を自動で確かめる |
| [QA-04](rules/quality.md#qa-04) | 標準 | AI レビュー | ロジックとデータの読み出しには単体テスト |
| [QA-05](rules/quality.md#qa-05) | 標準 | AI レビュー | バグは先に再現するテストを書く |
| [QA-12](rules/quality.md#qa-12) | 標準 | AI レビュー | 単体テストは対象の隣に置く |
| [QA-13](rules/quality.md#qa-13) | 標準 | AI レビュー | 期待値は、先に書いてある決まりから取る |
| [QA-06](rules/quality.md#qa-06) | 標準 | AI レビュー | 型はいちばんきびしく |
| [QA-07](rules/quality.md#qa-07) | 必須 | AI レビュー | 検査の決まりを止めるときは理由を書く |
| [QA-08](rules/quality.md#qa-08) | 標準 | AI レビュー | 同じ値や決まりを 2 か所に書かない |
| [QA-09](rules/quality.md#qa-09) | 標準 | AI レビュー | 名前は英語、コメントと文書は日本語 |
| [QA-10](rules/quality.md#qa-10) | 推奨 | AI レビュー | コメントには「なぜ」を書く |
| [QA-11](rules/quality.md#qa-11) | 標準 | AI レビュー | 部品を足す理由を書く |

## [DOC 文書と決定記録](rules/docs.md)

| ID | 強さ | 確かめ方 | 題 |
| --- | --- | --- | --- |
| [DOC-01](rules/docs.md#doc-01) | 必須 | 作業する AI | リポジトリの文書が正本 |
| [DOC-02](rules/docs.md#doc-02) | 標準 | AI レビュー | 文書の置き場所 |
| [DOC-03](rules/docs.md#doc-03) | 標準 | AI レビュー | AGENTS.md は道案内、CLAUDE.md は読み込むだけ |
| [DOC-21](rules/docs.md#doc-21) | 標準 | AI レビュー | README は入口だけにする |
| [DOC-04](rules/docs.md#doc-04) | 標準 | AI レビュー | 仕様書と設計書には今の形だけを書く |
| [DOC-05](rules/docs.md#doc-05) | 標準 | AI レビュー | 1 つのことは 1 か所に書く |
| [DOC-06](rules/docs.md#doc-06) | 標準 | AI レビュー | 決めていないことは未決に置く |
| [DOC-07](rules/docs.md#doc-07) | 必須 | AI レビュー | 仕様や作りが変わるコードは、同じ PR で文書も直す |
| [DOC-15](rules/docs.md#doc-15) | 標準 | AI レビュー | 仕様書と設計書を分ける |
| [DOC-16](rules/docs.md#doc-16) | 標準 | AI レビュー | 書く文書をそろえる |
| [DOC-17](rules/docs.md#doc-17) | 標準 | AI レビュー | 設計書の深さ |
| [DOC-18](rules/docs.md#doc-18) | 標準 | AI レビュー | 文書の切り方 |
| [DOC-19](rules/docs.md#doc-19) | 標準 | AI レビュー | 型の章立てを変えない |
| [DOC-20](rules/docs.md#doc-20) | 標準 | AI レビュー | 仕様は条件と結果で書く |
| [DOC-08](rules/docs.md#doc-08) | 標準 | AI レビュー | 設計書、コード、テストから仕様を指す |
| [DOC-09](rules/docs.md#doc-09) | 標準 | AI レビュー | リンクの行き先を自動で確かめる |
| [DOC-22](rules/docs.md#doc-22) | 標準 | AI レビュー | 節に変わらない ID を振る |
| [DOC-23](rules/docs.md#doc-23) | 標準 | AI レビュー | 公開する文書の文章を確かめる |
| [DOC-10](rules/docs.md#doc-10) | 標準 | AI レビュー | 決定記録を書く基準 |
| [DOC-11](rules/docs.md#doc-11) | 必須 | AI レビュー | 決定記録を書くリポジトリ |
| [DOC-12](rules/docs.md#doc-12) | 標準 | AI レビュー | 決定記録の置き方 |
| [DOC-13](rules/docs.md#doc-13) | 必須 | AI レビュー | マージした決定記録は書き換えない |
| [DOC-14](rules/docs.md#doc-14) | 標準 | AI レビュー | 決定記録の書き方 |

## [NEXT Next.js の作り](rules/nextjs.md)

| ID | 強さ | 確かめ方 | 題 |
| --- | --- | --- | --- |
| [NEXT-01](rules/nextjs.md#next-01) | 標準 | AI レビュー | アプリの言葉を知っているかで分ける |
| [NEXT-02](rules/nextjs.md#next-02) | 標準 | AI レビュー | 使ってよい向きは 1 つ |
| [NEXT-03](rules/nextjs.md#next-03) | 標準 | AI レビュー | 部品を分けるとき |
| [NEXT-04](rules/nextjs.md#next-04) | 標準 | AI レビュー | ファイルとフォルダの名前 |

## [COST お金](rules/cost.md)

| ID | 強さ | 確かめ方 | 題 |
| --- | --- | --- | --- |
| [COST-01](rules/cost.md#cost-01) | 必須 | AI レビュー | 無料の枠の中で作るのを前提にする |
| [COST-02](rules/cost.md#cost-02) | 必須 | 作業する AI | お金がかかりそうなときは、金額を添えて先に相談する |
