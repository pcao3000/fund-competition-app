# YMC Capital View

ファンド運用と年間騰落率を可視化する Web アプリ。TradingView 風のダークUI。

## 技術スタック

- **フロント・API**: Next.js 15 (App Router), TypeScript, Tailwind CSS
- **認証・DB**: Supabase (Auth + PostgreSQL)
- **ホスティング**: Vercel（想定）

## セットアップ

**「ローカルで実行」** = 自分のパソコンで、**ターミナル（黒い画面でコマンドを打つ場所）**を開いて、プロジェクトのフォルダでコマンドを打つことです。

### 1. 依存関係のインストール

アプリに必要なライブラリ（Next.js や Supabase など）を、プロジェクトフォルダにまとめて入れます。

**やり方：**

1. **ターミナルを開く**
   - **Cursor を使っている場合**: メニューから `ターミナル` → `新しいターミナル` を選ぶ（または `` Ctrl+` `` / `` Cmd+` ``）
   - **Mac の場合**:  Spotlight（Cmd+Space）で「ターミナル」と入力して起動してもよい

2. **プロジェクトのフォルダに移動する**
   - ターミナルに次のコマンドを打って Enter：
   ```bash
   cd /Users/kaoru/開発/fund-competition-app
   ```

3. **依存関係を入れる**
   - 次のコマンドを打って Enter：
   ```bash
   npm install
   ```
   - 数十秒〜数分かかることがあります。終わると、フォルダに `node_modules` というフォルダができます。

**注意**: `npm` を使うには **Node.js** がパソコンにインストールされている必要があります。まだの場合は [Node.js の公式サイト](https://nodejs.org/) から LTS 版をダウンロードしてインストールしてください。

### 2. 環境変数・Supabase の初期設定

**詳しい手順は [Supabaseセットアップ手順.md](./docs/Supabaseセットアップ手順.md) を見てください。** 以下は要約です。

1. [Supabase](https://supabase.com) でアカウント作成 → プロジェクト作成
2. Project Settings > API から **Project URL**・**anon**・**service_role** をコピー
3. Authentication > Providers で **Email** を有効化
4. プロジェクトルートに `.env.local` を作成し、次を設定：
   - `NEXT_PUBLIC_SUPABASE_URL`（Project URL）
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`（anon key）
   - `SUPABASE_SERVICE_ROLE_KEY`（service_role key）
   - `ADMIN_EMAIL`（任意）

```bash
cp .env.example .env.local
# その後 .env.local を開いて上記の値を貼り付ける
```

### 3. データベース

Supabase ダッシュボードの **SQL Editor** で次を順に実行する。
- `supabase/migrations/001_initial_schema.sql`
- `supabase/migrations/002_fund_invite_and_profiles.sql`（招待用）
- `supabase/migrations/003_fund_short_name.sql`（ファンド略称カラム）
- `supabase/migrations/004_fix_rls_recursion.sql`（RLS 無限再帰の解消）

### 4. 開発サーバー

ターミナルで、**`npm` から続けて**次のコマンドを打つ（`run dev` だけだとエラーになります）：

```bash
npm run dev
```

成功すると http://localhost:3000 でアプリが開きます。

### 5. 本番にデプロイして友達にURLを共有したい場合

**無料**で Vercel にデプロイする手順は **[デプロイ手順（初心者向け）](./docs/デプロイ手順.md)** にまとめています。GitHub にコードを上げる → Vercel でデプロイ → Supabase の認証URLを設定、の流れで進められます。

### 6. Git（任意）

```bash
git init
git add .
git commit -m "chore: フェーズ0 環境準備"
```

## スナップショット（評価額の元データ）

「評価額」「騰落率」は、**株価・為替のスナップショット**を元に計算されます。

### 毎日の自動取得（Vercel にデプロイしている場合）

`vercel.json` で **Cron** を設定しています。**毎日 15:00 JST（6:00 UTC）** に `/api/snapshots` が自動で実行され、その日のスナップショットが保存されます。何もしなくても毎日データが溜まります。

- Vercel の **Pro プラン** で Cron が利用可能です（Hobby では未対応のことがあります）。
- 時刻は `vercel.json` の `crons[].schedule` で変更できます。

### 手動で「今の評価額」を反映したいとき

**ファンド一覧画面**の右上にある **「評価額を更新」** ボタンを押すと、今日のスナップショットを取得し、一覧と詳細の表示が最新になります。

### 開発時や手動取得だけしたいとき

- **ブラウザ**: `http://localhost:3000/api/snapshots` または `?date=2025-02-14` を付けて開く。
- **curl**: `curl "http://localhost:3000/api/snapshots?date=2025-02-14"`

取得に失敗した銘柄は、ファンド詳細の「API取得に失敗した銘柄の時価を手動入力」から手動で入力できます。

---

## ドキュメント

- [要件定義書](./docs/要件定義書.md)
- [開発計画](./docs/開発計画.md)
- [ワイヤーフレーム](./docs/ワイヤーフレーム.md)
- [技術選定](./docs/技術選定.md)
- **[Supabase セットアップ手順](./docs/Supabaseセットアップ手順.md)**（アカウント作成〜初期設定の詳細）
- **[デプロイ手順](./docs/デプロイ手順.md)**（Vercel 無料デプロイ・初心者向け）

## フェーズ

- **フェーズ0**: 環境・プロジェクト準備 ✅
- **フェーズ1**: 認証（メール登録・ログイン）
- 以降は [開発計画](./docs/開発計画.md) を参照
