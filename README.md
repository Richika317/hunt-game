# ひと狩りプロトタイプ

ブラウザで遊べる見下ろし型ハンティングアクション。
GitHub Pages で公開し、Firebase の Google ログインで素材と記録をクラウドに保存します。

## ファイル構成

| ファイル | 内容 |
|---|---|
| `index.html` | ページ本体 |
| `css/style.css` | 見た目 |
| `js/main.js` | ゲーム本体(ハンター・モンスター・描画・画面) |
| `js/save.js` | セーブデータ(ログイン・クラウド保存・端末保存) |
| `js/firebase-config.js` | Firebase の設定(自分で貼り付ける) |
| `firestore.rules` | データベースの保護ルール(Firebase コンソールに貼る) |

`firebase-config.js` が空のままでも遊べます。その場合は「オフラインモード」で、この端末のブラウザに保存されます。

## セットアップ

### 1. Firebase プロジェクトを作る
1. https://console.firebase.google.com/ を開き「プロジェクトを作成」(Google アナリティクスはオフで可)
2. プロジェクトの概要 → 「</>」(ウェブ)アイコンでアプリを登録(Firebase Hosting のチェックは不要)
3. 表示された `firebaseConfig` の中身を `js/firebase-config.js` に貼り付ける

### 2. Google ログインを有効にする
1. 左メニュー「Authentication」→「始める」
2. 「Sign-in method」→「Google」を有効にして保存
3. 「設定」→「承認済みドメイン」に `richika317.github.io` を追加

### 3. データベースを作る
1. 左メニュー「Firestore Database」→「データベースの作成」
2. ロケーションは `asia-northeast1`(東京)、「本番環境モード」で開始
3. 「ルール」タブに `firestore.rules` の中身を貼り付けて「公開」

### 4. GitHub Pages で公開する
1. このリポジトリの Settings → Pages
2. Source を「Deploy from a branch」、Branch を `main` / `/ (root)` にして Save
3. 数分後に `https://richika317.github.io/<リポジトリ名>/` で遊べます

## 手元で動かす

ES モジュールを使うので、ファイルを直接開くのではなく簡易サーバーで開きます。

```
python3 -m http.server 8000
```

→ http://localhost:8000/ を開く。Firebase の承認済みドメインには最初から `localhost` が入っています。

## 注意

- `firebaseConfig` の値は公開されても問題ない識別子です。データは `firestore.rules` で「本人だけが自分のデータを読み書きできる」ように守っています。
- 今はゲームの計算をすべてブラウザで行っているため、素材の数などを改造しようと思えばできてしまいます。他人と競うランキングや取引を入れる段階になったら、サーバー側での検証(Cloud Functions など)を追加します。

## 今後の予定

- 村(加工屋・アイテム屋・クエストカウンター)と装備作成
- 集会所とオンライン協力プレイ(Firebase Realtime Database で同期)
- AI で作った画像素材への差し替え
