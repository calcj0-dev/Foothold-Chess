# 足もと将棋（Foothold Chess）

駒の動き方が、いま立っているマスの絵で決まる小さな将棋。盤は1局ごとにランダムに変わる。5×5 と 7×7 で、CPU 対戦（3段階）と、1台で向かい合う2人対戦ができるブラウザゲーム。

- 日本語：https://foothold-chess.vercel.app/　英語：https://foothold-chess.vercel.app/en/
- まとめサイト：https://app-lab-rust.vercel.app

## 開発

```sh
npm install
npm run dev        # 手元で動かす
npm test           # ルール・照合・盤の選び方・自動対戦・data・SEO・使ってはいけない言葉
npm run build      # dist/ に日英2ページを作る
node tools/screens.mjs [写真のフォルダ]   # 画面のテスト（ビルドのあと。最後まで遊ぶ）
BASE_URL=https://foothold-chess.vercel.app node tools/screens.mjs 写真のフォルダ 390-   # 公開した URL で同じテスト（Git Bash）
node tools/og/build.mjs                  # og.png とアイコンを作り直す
node sim/strength.js 100 5               # CPU の強さの自動対戦（局数、盤の大きさ）
python sim/make_fixtures.py              # 照合の答えを作り直す（sim/rules.py や盤のデータを直したとき）
```

- ルールの正しさの基準は `sim/rules.py`。直すときは先にこれとテストを直し、照合が 0 件になってから `src/core/` に移す
- 並び・ルール・盤の作り方は釣り合いを確かめて決めたもの。変えるときは自動対戦で確かめ直す
- 盤は `src/data/boards5.json`（400枚）・`boards7.json`（152枚）から1局ごとにランダムに1枚（直前に遊んだ盤は出さない）。画面とシェアの「盤 No.」は並び順の番号なので、盤を足すときは**後ろに足し**、`seo.json` のよくある質問の枚数も直す。作り方は `sim/make_boards.py` の先頭
- 版は `package.json` だけに書く
- 画面の言葉は `src/data/i18n/`、題名・説明文・遊び方は `src/data/seo.json`、絵の色と名前・並び・手数の上限・CPU の数字は `src/data/config.json`
- 絵はすべて SVG のコードで描いている（`src/ui/art.ts`）。AI で作った画像は使っていない
- URL に `?time` を付けると、対局画面に「つよい」が考えた時間と読んだ深さが出る（スマホで測る用）
- 進み具合は [docs/ロードマップ.md](docs/ロードマップ.md)
