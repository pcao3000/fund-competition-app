# Supabase アカウント作成から初期設定まで

このアプリで使う Supabase の「アカウント作成 → プロジェクト作成 → キー取得 → DB 初期設定」を順に説明します。

---

## 1. アカウント作成

1. ブラウザで **https://supabase.com** を開く。
2. 右上の **「Start your project」** をクリック。
3. **Sign in with GitHub** または **Sign in with Google** を選んでログイン（推奨）。  
   メールアドレスで登録する場合は **Sign in with Email** を選び、メールとパスワードを入力してアカウントを作成。
4. 初回は「Organization」の作成を求められる場合があります。  
   - **Organization name**: 任意（例: `my-org`）  
   - **Database password**: ここで設定するパスワードは **データベース用**です。**必ずメモしておいてください**（後で接続時などに使う可能性があります）。  
   - 利用規約に同意して **Create organization** をクリック。

これで Supabase のアカウントができています。

---

## 2. プロジェクトの作成

1. ダッシュボードで **「New project」** をクリック。
2. 次の項目を入力します。

   | 項目 | 入力例 | 説明 |
   |------|--------|------|
   | **Name** | `YMC Capital` | プロジェクト名。任意でOK。 |
   | **Database Password** | （強めのパスワード） | DB用パスワード。**必ずメモ**。 |
   | **Region** | `Northeast Asia (Tokyo)` | 日本から使うなら東京を選ぶと速い。 |

3. **「Create new project」** をクリック。
4. 1〜2分ほど待つと「Project is ready」と表示されます。**「Go to project」** をクリック。

---

## 3. API キー（URL とキー）の取得

アプリから Supabase に接続するために、**URL** と **2種類のキー** を取得します。

### 方法A: 「Connect」から取得（推奨）

1. プロジェクトのダッシュボードを開いた状態で、左メニューや画面上部に **「Connect」** というボタンやリンクがないか探す。
2. **「Connect」** をクリックすると、接続方法のダイアログやページが開く。
3. そこに **Project URL** と **API Key（Publishable / anon など）** が表示されているので、コピーする。
4. **service_role**（Secret key）が必要な場合は、同じ画面の「Secret key」や「Server-side key」の表示を探す。なければ方法Bへ。

### 方法B: 設定（Settings）から取得

1. 左メニューの**一番下あたり**にある **「Project Settings」** または **「Settings」**（歯車アイコン）をクリック。
2. 左のサブメニューで **「API」** または **「API Keys」** をクリック。
3. 表示される内容は画面によって次のどちらかです。
   - **新しいUI**: 「Project URL」の欄と、「Publishable key」「Secret key」など。  
     - Project URL → `NEXT_PUBLIC_SUPABASE_URL`  
     - Publishable key（または anon）→ `NEXT_PUBLIC_SUPABASE_ANON_KEY`  
     - Secret key（または service_role）→ `SUPABASE_SERVICE_ROLE_KEY`
   - **従来のUI**: 「Project URL」と「Project API keys」の下に **anon** と **service_role** がある。  
     - キーが隠れている場合は **「Reveal」** や目のアイコンをクリックして表示してからコピーする。
4. **「Legacy API Keys」** や **「Legacy keys」** というタブがある場合は、そこを開くと anon と service_role が表示されます。

### コピーする3つの値（まとめ）

| .env.local の変数名 | 取得するもの | 説明 |
|---------------------|--------------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | **Project URL** | `https://〇〇〇〇〇〇.supabase.co` の形 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **anon** または **Publishable key** | 長い文字列（`eyJ...` または `sb_publishable_...` など） |
| `SUPABASE_SERVICE_ROLE_KEY` | **service_role** または **Secret key** | 長い文字列。**絶対に公開しない** |

**注意**: `service_role`（Secret key）は RLS を無視して全データにアクセスできます。**Git にコミットしたり、フロントのコードに書いたりしないでください。**

**それでも見つからない場合**
- 左メニューを**下までスクロール**すると「Project Settings」が下にあることがあります。
- ブラウザのアドレスバーに `supabase.com/dashboard/project/xxxxx` と出ているとき、`xxxxx` がプロジェクトIDです。Project URL は **`https://xxxxx.supabase.co`** の形です（プロジェクトIDをそのまま使います）。
- キーは「API」「API Keys」「General」などのサブメニューを**ひととおり開いて**探してみてください。Supabase は画面を更新することがあるため、メニュー名が変わっている場合があります。

---

## 4. 認証（Auth）の設定（メールでログインするため）

このアプリは「メール + パスワード」でログインするので、その方式を有効にします。

1. 左メニューで **「Authentication」** をクリック。
2. 左のサブメニューで **「Providers」** をクリック。
3. 一覧から **「Email」** をクリック。
4. **「Enable Email provider」** がオン（有効）になっていることを確認。
5. **「Confirm email」**（メール確認を必須にするか）  
   - **オフ**: 登録後すぐログイン可能（開発・友達同士ではオフでよいことが多い）。  
   - **オン**: 登録後に送られる確認メールのリンクを踏まないとログインできない。
6. 変更したら **「Save」** をクリック。

---

## 5. データベースの初期設定（テーブル作成）

アプリ用のテーブル（`profiles`, `funds`, `fund_members`）を作成します。

1. 左メニューで **「SQL Editor」** をクリック。
2. **「New query」** をクリックして、新しいクエリを開く。
3. プロジェクト内の **`supabase/migrations/001_initial_schema.sql`** をエディタで開き、**中身をすべてコピー**して SQL Editor で実行する。
4. 続けて **`002_fund_invite_and_profiles.sql`**、**`003_fund_short_name.sql`** も同様にコピーして実行する。
5. 右下の **「Run」**（または Ctrl+Enter / Cmd+Enter）をクリックして実行。
6. **「Query has destructive operation」などの警告が出た場合**  
   このスクリプトには「既存のトリガーを一度外してから作り直す」処理（`DROP TRIGGER ...`）が含まれているため、Supabase が「削除を伴う操作です」と注意を出します。**このアプリ用の初期設定として意図した内容なので、そのまま「実行する」「Confirm」などを選んで問題ありません。** 初回実行時は、まだトリガーが無い状態なので実質的な削除は発生しません。
7. 成功すると「Success. No rows returned」のようなメッセージが出ます。  
   エラーが出た場合は、メッセージをコピーして保存しておくと原因を調べやすいです。

これで `profiles`・`funds`・`fund_members` テーブルと、サインアップ時にプロフィールを作るトリガー、RLS ポリシーが作成されています。

---

## 6. アプリ側の環境変数（.env.local）の設定

取得した URL とキーを、Next.js アプリの環境変数に書きます。

1. プロジェクトのルート（`fund-competition-app` フォルダ）に、**`.env.local`** というファイルを作成する。  
   （まだなければ `cp .env.example .env.local` で `.env.example` をコピーしてから編集してもよい。）
2. 次のように記入する（値は Supabase の「3. API キーの取得」で控えたものに置き換える）。

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   ADMIN_EMAIL=あなたのメール@example.com
   ```

   - `NEXT_PUBLIC_SUPABASE_URL`: さきほどコピーした **Project URL**
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: **anon public** のキー
   - `SUPABASE_SERVICE_ROLE_KEY`: **service_role** のキー
   - `ADMIN_EMAIL`: 開発者として全ファンドを編集できるようにしたいメールアドレス（任意。不要なら行ごと削除してもよい）

3. **保存**する。  
   **注意**: `.env.local` は Git にコミットしないでください（`.gitignore` に含まれている想定です）。

---

## 7. ここまでの確認

- [ ] Supabase にログインできている  
- [ ] プロジェクトが作成され、「Project is ready」になっている  
- [ ] Project Settings → API から **URL**・**anon**・**service_role** をコピーした  
- [ ] Authentication → Providers で **Email** が有効  
- [ ] SQL Editor で **`001_initial_schema.sql`** を実行し、成功した  
- [ ] アプリの **`.env.local`** に上記4つ（または ADMIN_EMAIL を除く3つ）を設定した  

ここまでできていれば、Supabase の初期設定は完了です。  
あとはアプリで `npm run dev` を実行し、認証（フェーズ1）の実装に進めます。

---

## よくある質問

**Q. Database Password を忘れた**  
Project Settings → Database でパスワードをリセットできます。接続中のツールがあれば、新しいパスワードに更新が必要です。

**Q. service_role をうっかり公開してしまった**  
Project Settings → API で「Regenerate」してキーを再生成し、`.env.local` を新しいキーに更新してください。古いキーは無効になります。

**Q. 無料枠の制限は？**  
無料プランでも、小規模（友達数人〜20ファンド程度）なら十分収まります。詳細は [Supabase の料金ページ](https://supabase.com/pricing) を確認してください。
