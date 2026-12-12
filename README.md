# SIDEREAL

[宇宙と観測の雑誌 SIDEREAL](https://97kuek.github.io/sidereal/) の公開用ソースです。Astroで記事、サイト内検索用の索引、RSS、サイトマップを生成します。

## ローカルでの確認

Node.js 26を使用します。

```sh
npm ci
npm run dev
```

## ビルドと配信

```sh
npm run check
SITE_URL=https://97kuek.github.io/sidereal/ npm run build
```

mainへの更新時にGitHub Actionsでビルドし、distの内容をGitHub Pagesに配信します。SITE_URLを指定しないビルドはローカル確認用です。

## 写真と出典

- 表紙にはハッブル宇宙望遠鏡が撮影した[土星](https://esahubble.org/images/heic1917a/)と[木星](https://esahubble.org/images/heic2017a/)を使用しています。各写真の撮影者とライセンスは表紙に記載しています。
- [Hubble Ultra Deep Field](https://esahubble.org/images/heic0406a/) は NASA, ESA, and S. Beckwith (STScI) and the HUDF Team による観測画像です。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) に基づき、一部を拡大表示しています。原版から配信用の画像を再生成する場合は、同ページのFullsize Originalを取得し、`node scripts/prepare-field.mjs heic0406a.tif` を実行します。
- 記事で使用している写真のクレジットと出典は各記事およびdocsの画像台帳に記載しています。
- フォント、アイコン、ライブラリのライセンス表示はpublic内にあります。
