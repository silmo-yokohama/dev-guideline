# 新しいプロジェクトのひな形

新しい開発リポジトリを始めるときに写すもの。共通の決まりは写さずに `v1` で指し、ひな形には、そのリポジトリだけの部分を書く。

## 始め方

先に [ROLE-10](../rules/roles.md#role-10) と [ROLE-11](../rules/roles.md#role-11) のとおり、プランニングするかを聞く。するなら、下の手順の全部が計画の T1（土台）に当たる。計画の文書も土台の PR に入れ、先に [ラベル](issues.md#ラベル) を作る。しないなら、下の手順を、機能のコードより先に済ませる。

1. アプリを作る（Next.js なら `create-next-app`）。`.nvmrc` に Node.js の版を書く
2. [project/](project/) の中身を、`.` で始まるファイルも含めて上書きで写す。計画（`docs/roadmap.md`）や仕様書など、もう書いた文書は上書きしない
3. 要らない文書を消す。どれを書くかは [DOC-16](../rules/docs.md#doc-16) の表にある
4. `{…}` を書き換え、`<!-- -->` の案内を消す。`overview.md` の目的から書き始める
   - 新しいアプリでは、`.github/workflows/release.yml` を土台の PR に入れない。`release/v1` の最初の PR で足す。土台と一緒に入れると、公開の前に 1.0.0 が出る。最初の 1.0.0 は、`release/v1` が main へ入ったときに出る
5. [検査の道具](#検査の道具) を入れ、[公開と非公開の違い](#公開と非公開の違い) に合わせて消す
6. `.githooks/pre-commit` に実行の権限があるかを確かめ、`git config core.hooksPath .githooks` を打つ
7. AI レビューを足す。ai-review の [新しいリポジトリを足すとき](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#新しいリポジトリを足すとき) のとおりにするが、文書の型はそこからは写さない。型はここが正本
8. `npm run format` で形をそろえ、`npm run check` が通ることを確かめる。テストが 1 つもないと `vitest` は失敗で終わるので、先に 1 つ書く

書き換え忘れは、次の 2 つで探す。

```bash
rg -n --hidden -g '!.git' -g '!node_modules' '\{[^}$]*[ぁ-んァ-ヶ一-龠…][^}]*\}|`\{|@\{SHA\}' -g '*.md' -g '*.yml' .
rg -n --hidden -g '!.git' -g '!node_modules' -g '*.md' '<!--' .
```

<a id="plan-ok"></a>

### 計画の OK を頼む一通

頼み方は [APV-14](../rules/approval.md#apv-14) に従い、OK と NG のときに起きること、おすすめと理由、戻し方も短く添える。書くのは次の 6 つ。分からないものは、分からないと書いて聞く。

1. ゴールと、このリポジトリの役目（お手本にする、自分だけで使う、など）
2. 初回に作らないもの
3. 作り直しなら、残すものと捨てるもの（コード、データ、公開中の住所）
4. 順番と、それぞれで作る画面。残すデータ、使う外のサービス、足す部品、お金、安全を弱めるもの
   - どこまで書くかと、OK に入る範囲は、[ROLE-04](../rules/roles.md#role-04) の「作る前の OK で兼ねるもの」のとおり
5. 用意してもらうものと、どのタスクの前までか。公開の前にもう一度見せるもの
6. 決めてほしいこと（3 つまで。急がないものは未決に置く）

### 今あるアプリを作り直すとき

- 前の `CLAUDE.md`、設計の決まり、検査の設定は、直さずにひな形から作る。前の検査より弱くなるところは、計画の OK を頼む一通に書く
- 計画の「引き継ぐもの」にないデータや公開中の住所を見つけたら、捨てる前に聞く
- 公開中のアプリの不具合と安全の直しは、計画と関わりなく、いつもの流れで入れる

### 公開と非公開の違い

| ファイル | 公開 | 非公開 |
| --- | --- | --- |
| `eslint.config.mjs` | `eslint-plugin-security` の行と「危ない書き方」を消す | そのまま |
| `.githooks/pre-commit` | そのまま | `lint-text` の行を消す |
| `.github/workflows/ci.yml` | そのまま | 「文章」の段と、`check` の `fetch-depth` を消す。`secrets` の `fetch-depth` は残す |
| `.github/dependabot.yml` | そのまま | textlint の `ignore` を消す |
| `docs/development/quality.md` | 検査の表で CodeQL を残す | 検査の表の「文章」を消す |
| GitHub の Settings | CodeQL の既定の設定を有効にする（[QA-15](../rules/quality.md#qa-15)） | なし |

## 写すもの

| 場所 | 中身 |
| --- | --- |
| [README.md](project/README.md) | 人の入口 |
| [AGENTS.md](project/AGENTS.md)、[CLAUDE.md](project/CLAUDE.md) | AI の入口。道案内の表は、使う行だけを残す |
| [docs/](project/docs/README.md) | 文書の地図、仕様書、設計書、予定、運用、進め方と品質、決定記録の型 |
| `.claude/settings.json` | 秘密のファイルを AI に読ませない設定（[AGT-01](../rules/agent.md#agt-01)） |
| `.githooks/pre-commit` | コミットの前の検査 |
| `.github/workflows/ci.yml` | CI の検査 |
| `.github/workflows/release.yml`、`version.yml` | 版とリリースノートを自動で出す（[release/](../release/README.md)）。`{SHA}` と `{版}` は、下の [検査の道具](#検査の道具) で入れるものと同じにする |
| `.github/workflows/branches.yml` | マージしたブランチを自動で消す（[branches/](../branches/README.md)）。`{SHA}` と `{版}` は上と同じ |
| `.github/dependabot.yml`、`.npmrc` | 部品の更新と取り込みの守り |
| [.github/pull_request_template.md](project/.github/pull_request_template.md) | PR の型 |
| `eslint.config.mjs` | Next.js の ESLint の設定。Next.js を使わないなら書き換える |
| `vercel.json` | デプロイを main と release だけに絞る設定（[FLOW-15](../rules/workflow.md#flow-15)）。もうあれば、`git` の所だけを足す。Vercel を使わないなら消す |

## 検査の道具

文書を確かめる道具は、このリポジトリを部品として入れて使う。使い方は [tools/README.md](../tools/README.md) にある。書式とテストの道具も一緒に入れる。

```bash
# 入れる版の SHA を調べる。2 行目が ahead か identical なら、その SHA は main にある
gh api "repos/silmo-yokohama/dev-guideline/commits/{版。例: v1.0.11}" --jq .sha
gh api "repos/silmo-yokohama/dev-guideline/compare/{SHA}...main" --jq .status
npm install --save-dev --save-exact "github:silmo-yokohama/dev-guideline#{SHA}" prettier vitest
```

SHA で指すわけと、版を上げるときに確かめることは [DEP-01](../rules/supply-chain.md#dep-01) にある。

公開のリポジトリは、文章の検査の部品も足す。版は、このリポジトリの [package.json](../package.json) の `peerDependencies` に合わせる。

```bash
npm install --save-dev --save-exact textlint@{版} textlint-rule-preset-ai-writing@{版} textlint-rule-preset-ja-technical-writing@{版}
```

非公開のリポジトリは、`eslint-plugin-security` も足す。

`package.json` に `version` は書かない（消し方は [入れ方](../release/README.md#入れ方) の 3）。`scripts` は次の形にする。検査の並びは `check` が正本（[QA-03](../rules/quality.md#qa-03)）。

```json
{
  "lint": "eslint --max-warnings 0",
  "typecheck": "next typegen && tsc --noEmit",
  "format": "prettier --write .",
  "format:check": "prettier --check .",
  "test": "vitest run",
  "check:docs": "check-docs",
  "check": "npm run format:check && npm run lint && npm run typecheck && npm run test && npm run check:docs && npm run build"
}
```
