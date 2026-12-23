# dev-guideline：AI が最初に読む案内

SilMo さんの開発リポジトリが共通で守る決まりの正本。このファイルは道案内だけを書く。

- このリポジトリの作りと、ルールの形、強さ、ID、上書き、版の決まりは [README.md](README.md) にある。作業の前に読む
- ルールの一覧は [INDEX.md](INDEX.md)。手で直さず、`node scripts/check.mjs --write` で作る
- 変える PR は、すべてマージの前に SilMo さんの OK を待つ（[APV-08](rules/approval.md#apv-08)）
- PR を出す前に、`npm ci --ignore-scripts` で道具を入れて `npm run check` を通す
- AI レビューのことは [このリポジトリを変えるとき](docs/maintaining.md#このリポジトリを変えるとき)、指摘への応え方は ai-review の [指摘を受けたとき](https://github.com/silmo-yokohama/ai-review/blob/v1/docs/handling-findings.md) にある
