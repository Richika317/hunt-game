# ハント・トゥ・アセンド:メニー・フェイツ

Hunt to Ascend: Many Fates

ブラウザで遊べる見下ろし型ハンティングアクション。
GitHub Pages で公開し、Firebase の Google ログインで素材と記録をクラウドに保存します。

## ファイル構成

| ファイル | 内容 |
|---|---|
| `index.html` | ページ本体 |
| `css/style.css` | 見た目 |
| `js/main.js` | 全体の進行(タイトル・村・集会所・狩り・結果、メニュー画面) |
| `js/core.js` | 共通の土台(描画、入力、エフェクト、斜め見下ろしの投影) |
| `js/hunt.js` | 狩り(ハンターの操作、モンスターの行動、マルチの同期) |
| `js/town.js` | 村と集会所(施設、NPC、ロビー、チャット) |
| `js/sprites.js` | キャラと敵の描画(ポーズ画像、パーツと関節の動き、部位破壊) |
| `js/net.js` | マルチプレイ通信(P2P / PeerJS、最大8人) |
| `js/data.js` | 装備・素材・クエスト・見た目のデータ |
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

## マルチプレイの仕組み

- 集会所で「部屋を作る」と4文字の部屋番号が出ます。仲間はその番号で参加できます(最大8人)。
- プレイヤー同士のブラウザを直接つなぐ方式(P2P / WebRTC)です。最初の接続の仲介だけ PeerJS の無料サーバーを使い、狩りの通信は Firebase を通らないので、無料枠の通信量を気にせず遊べます。
- モンスターの動きは部屋主のブラウザで計算します。部屋主がタブを裏に回すと、モンスターが止まります。
- 一部のネット環境(会社・学校・一部のモバイル回線)では直接つながらないことがあります。
- 動作確認用: URL に `?local` を付けると、同じブラウザのタブ同士でマルチを試せます。

## 画像の入れ方

プレイヤーは「頭(キャラ)」「防具4部位(手・体・腰・足)」「武器」を別々の画像にして、関節で動かします。
置き場所に画像を置くと自動で差し替わり、無いものは仮の絵のまま動きます。

| 種類 | 置き場所 |
|---|---|
| 顔(髪なし) | `assets/head/face_f.png`(女性)、`face_m.png`(男性) |
| 髪 | `assets/hair/<髪型>.png`(前側)、`<髪型>_back.png`(後ろ髪)。明るい灰色で描き、色はゲームで付ける。髪型: long, pony, twin, bob, short, spiky |
| 手 | `assets/armor/g0〜g3/upper.png`(上腕)、`fore.png`(前腕と手) |
| 体 | `assets/armor/b0〜b3/torso.png`(胴)、`cape.png`(マント) |
| 腰 | `assets/armor/k0〜k3/waist.png` |
| 足 | `assets/armor/f0〜f3/thigh.png`(太もも)、`shin.png`(すねと靴) |
| 武器 | `assets/gear/w0〜w3.png`(刃を右、柄を左に向けた横長の画像) |

番号はシリーズ(0=ハンター、1=岩殻、2=剛腕、3=地脈)。武器は強化段階(+1〜+5)で光り方が変わります。
敵はパーツごとの画像を `js/sprites.js` の関節に割り当てて動かします(今は仮の絵)。

## タイトルとUIの画像

| 画像 | 置き場所 |
|---|---|
| タイトル背景(16:9) | `assets/ui/title_bg.png` |
| ロゴ(透過) | `assets/ui/logo.png` |
| パネル枠(9スライス用、中央が空いた枠) | `assets/ui/panel.png` |
| ボタン | `assets/ui/button.png` |
| アイコン(ファビコン) | `assets/ui/icon.png` |

## 音

効果音とBGMは、ファイルが無い間はブラウザで合成して鳴らします。ファイルを置くとそちらが使われます。

- BGM: `assets/audio/bgm_title.mp3` / `bgm_village.mp3` / `bgm_hall.mp3` / `bgm_hunt.mp3`(ループ再生)
- 効果音: `assets/audio/se_<名前>.mp3`(swing, bigswing, hit, heavy, roll, hurt, roar, stone, break, potion, whet, charge, ui, craft, clear, fail)

## 操作

- キーボード・マウス・コントローラー・タッチに対応。割り当ては「設定」で変えられ、この端末に保存されます。
- 初期設定: 移動 WASD、攻撃 左クリック/J、溜め斬り 右クリック長押し/K、回避 Space、ポーション E、ハイポーション Q、砥石 R、話す F、メニュー Esc
- マウスの方向にキャラが向き、その方向に攻撃します(設定でオフにできます)。村ではクリックした場所へ歩き、人や建物をクリックすると話しかけます。
- コントローラー: 左スティック移動、右スティックで向き、X攻撃、Y溜め、A回避、RB/LBポーション、LT砥石、RTダッシュ、Startメニュー。メニューは十字キーとA/Bで操作。

## 今後の予定

- 敵とキャラの画像を差し替え
- 紅蓮竜・オーク族長・影狼・堕ちた騎士の追加
- 部屋主が抜けたときの引き継ぎ
