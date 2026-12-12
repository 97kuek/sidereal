---
title: 赤外線の観測画像に色をつける方法
description: 「創造の柱」の2枚の写真で、MIRIの青は約7.7 μm、NIRCamの赤は約4.7 μm。色と波長の対応は画像ごとに決まる。
lead: 「創造の柱」を写した2枚の写真では、一方の青が、もう一方の赤より波長の長い光を表している。2枚の配色を表で並べると、逆転の理由がわかる。
draft: false
publishedAt: "2026-12-12T08:00:00+09:00"
category: 観測
kicker: 解説　観測
tags: [赤外線, ウェッブ]
related: [pillars-of-creation]
thumbnail: weic2218c
cover:
  src: /assets/weic2218d.jpg
  alt: 近赤外線（NIRCam）で撮影した創造の柱。柱の周囲に多数の星が写っている。
  width: 1931
  height: 1817
  source: https://esawebb.org/images/weic2218d/
  sourceLabel: 「創造の柱」近赤外線画像
  caption: "NASA, ESA, CSA, STScI; J. DePasquale, A. Koekemoer, A. Pagan (STScI)."
---

ウェッブ宇宙望遠鏡のカメラは、特定の波長範囲の光だけを通すフィルターを替えながら、同じ天体を撮影する。1回の撮影で記録されるのは、各画素に届いた光の量だけで、色の情報はない。手元に残るのは、使ったフィルターの数だけの白黒画像だ。

これを1枚のカラー画像にするときは、波長の短いフィルターの画像に青、長いフィルターの画像に赤を割り当て、そのあいだを緑や黄などで埋めることが多い。人の目は、可視光のうち短い波長を青、長い波長を赤として感じる。その順序にそろえておけば、画像の色の違いが波長の違いを表すことになる。

<figure class="figure figure--inline" id="fig-1">
<div class="img-frame" data-img-frame><img src="/assets/weic2218d.jpg" width="1931" height="1817" decoding="async" loading="lazy" alt="近赤外線（NIRCam）で撮影した創造の柱。柱の周囲に多数の星が写っている。"></div>
<figcaption><span class="fig-no">図1</span>NIRCamで撮影した「創造の柱」。6種類のフィルターで撮った画像に、波長の短い順に紫、青、水色、黄、オレンジ、赤を割り当てて合成している。<span class="credit" style="display:block">画像：NASA, ESA, CSA, STScI; J. DePasquale, A. Koekemoer, A. Pagan (STScI).</span></figcaption>
</figure>

## 明るさも調整されている

天体の画像では、明るい星と淡い雲の明るさが何桁も違う。そのまま表示すると、淡い部分は真っ黒につぶれてしまう。公開画像では、暗い部分を持ち上げるなどして、細部が見えるように明るさを調整している。画像の明るさは、見やすさのために変換された値だ。

## 同じ色でも波長が違う

[「創造の柱」の2枚の画像](/pillars-of-creation.html#fig-1)について、NASAが画像ごとに示す凡例から、青と赤に割り当てたフィルターを抜き出した。

| 観測装置 | 色 | フィルター | 波長の目安 |
| --- | --- | --- | ---: |
| [NIRCam](https://science.nasa.gov/asset/webb/pillars-of-creation-nircam-compass-image/) | 赤 | F470N | 4.7 μm |
| [MIRI](https://science.nasa.gov/asset/webb/pillars-of-creation-miri-compass-image/) | 青 | F770W | 7.7 μm |
| [MIRI](https://science.nasa.gov/asset/webb/pillars-of-creation-miri-compass-image/) | 赤 | F1500W | 15 μm |

MIRIの青（7.7 μm）は、NIRCamの赤（4.7 μm）より波長が長い。色の順序で波長を比べられるのは、同じ配色で作った1枚の中だけだ。

赤同士を比べると、15 ÷ 4.7 ≈ 3.2。MIRIの赤は、NIRCamの赤の約3.2倍の波長に対応する。

表の波長は、色を割り当てたフィルターの代表値だ。合成画像の一点の色は、複数のフィルター画像の明るさを混ぜた結果なので、その色から光の波長を一つに決めることはできない。読み取れるのは、どのフィルターの画像で明るく写ったかの目安までだ。

<section class="sources">

## 出典と画像クレジット

- フィルターと色の対応　NASAの[近赤外線画像](https://science.nasa.gov/asset/webb/pillars-of-creation-nircam-image/)と[中間赤外線画像](https://science.nasa.gov/asset/webb/pillars-of-creation-miri-image/)の「Color Info」
- 画像制作の手順　NASA「[How Are Webb’s Full-Color Images Made?](https://science.nasa.gov/mission/webb/science-overview/science-explainers/how-are-webbs-full-color-images-made/)」
- 図1：NIRCamによる近赤外線画像。ESA/Webb「[weic2218d](https://esawebb.org/images/weic2218d/)」。
- MIRIによる中間赤外線画像：ESA/Webb「[weic2218c](https://esawebb.org/images/weic2218c/)」。
- 画像クレジット：NASA, ESA, CSA, STScI; J. DePasquale, A. Koekemoer, A. Pagan (STScI).　[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

</section>
