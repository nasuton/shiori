# 栞 — 読書記録（画面）

読書記録を閲覧する静的サイトです。GitHub Pages に公開し、別サーバーで動く読み取り専用 API からデータを取得します。
ビルド時依存はなく、Node 24 の標準機能だけで動きます。

## 機能

- 本棚（読みたい／読書中／読了）の閲覧、検索・絞り込み・並び替え、ページ送り
- シリーズごとの巻数順一覧と読了状況
- 本の詳細（著者・種別・媒体・読書状況・評価・日付・感想）
- 読書ノート、全件 JSON エクスポート
- 登録・編集・削除は行いません（閲覧専用）

## 構成

| パス | 役割 |
| --- | --- |
| `web/` | 画面本体（`index.html` `style.css` `app.js` `favicon.svg`） |
| `scripts/config.mjs` | `.env` から `config.js`（`window.SHIORI_CONFIG`）を生成 |
| `scripts/dev.mjs` | ローカルプレビュー（静的配信） |
| `scripts/build.mjs` | `dist/` に公開用一式を出力 |
| `.github/workflows/pages.yml` | GitHub Pages への自動デプロイ |
| `api/` | API サーバーのソース（別途デプロイ済み。詳細は `api/README.md`） |

## 設定（`.env`）

`.env.example` をコピーして編集します。

| 変数 | 説明 |
| --- | --- |
| `API_BASE_URL` | API サーバーのベース URL（例 `https://api.example.com`、末尾スラッシュなし） |
| `API_TOKEN` | API 側で `API_TOKEN` を設定している場合のみ。`Authorization: Bearer` として送信 |
| `PORT` | ローカルプレビューのポート（既定 5173） |

## ローカル確認

```bash
npm run dev      # http://localhost:5173/
npm run build    # dist/ を生成
```

## GitHub Pages へ公開

1. リポジトリの Settings → Pages → Source を **GitHub Actions** にする
2. Settings → Secrets and variables → Actions で
   - Variables: `API_BASE_URL`
   - Secrets: `API_TOKEN`（使う場合）
3. `main` に push すると `.github/workflows/pages.yml` がビルドして公開します
4. API 側の `CORS_ORIGIN` に Pages のオリジン（`https://<user>.github.io`）を設定します

`config.js` は公開されるため、`API_TOKEN` は閲覧者から見えます。秘匿が必要な用途には使わないでください。