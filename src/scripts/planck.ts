/* 黒体放射のグラフ：星と塵の温度を変え、放射の山の位置と
   NIRCam・MIRIの観測範囲に入るエネルギーの割合を表示する。
   - 曲線はプランクの法則 B_λ(T) を、それぞれの最大値で割って描く
   - 山の波長はウィーンの変位則 λmax = 2897.77 μm·K / T
   - 割合は (15/π^4) ∫ x^3/(e^x − 1) dx（x = hc/λkT）をシンプソン則で数値積分
   - 文字ボタンは表示中の温度から目標へ対数補間で描画する（表も同じ温度で更新）。
     スライダーは即時 */
import * as Plot from "@observablehq/plot";
import { motion } from "../lib/motion";
import { createFigureTween } from "./figure-motion";

type Kind = "star" | "dust";
type Temps = Record<Kind, number>;
const KINDS: Kind[] = ["star", "dust"];

const C2 = 14387.77;          // hc/k [μm·K]
const WIEN = 2897.77;         // [μm·K]
const NORM = 15 / Math.pow(Math.PI, 4);
const LMIN = 0.2, LMAX = 300; // 横軸の範囲 [μm]
const BANDS = [
  { name: "NIRCam", from: 0.6, to: 5 },
  { name: "MIRI", from: 5, to: 28 },
];
const TICKS = [0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200];
const TICKS_NARROW = [0.2, 1, 5, 20, 100];   // 狭い幅では間引いて数字の衝突を防ぐ
const RANGE: Record<Kind, [number, number]> = { star: [2500, 12000], dust: [10, 500] };

// ---- 物理 ----

function planck(lam: number, T: number) {
  const x = C2 / (lam * T);
  if (x > 700) return 0;
  return 1 / (Math.pow(lam, 5) * Math.expm1(x));
}

function integrand(x: number) {
  return x < 1e-9 ? x * x : (x * x * x) / Math.expm1(x);
}

function bandFraction(l1: number, l2: number, T: number) {
  const xa = C2 / (l2 * T);
  const xb = Math.min(C2 / (l1 * T), 100);
  if (xa >= xb) return 0;
  const n = 2000;
  const h = (xb - xa) / n;
  let s = integrand(xa) + integrand(xb);
  for (let i = 1; i < n; i++) s += integrand(xa + i * h) * (i % 2 ? 4 : 2);
  return NORM * (s * h) / 3;
}

// ---- 表示用の整形 ----

function roundT(t: number) {
  if (t >= 1000) return Math.round(t / 100) * 100;
  if (t >= 100) return Math.round(t / 5) * 5;
  return Math.round(t);
}
function sliderToT(kind: Kind, v: number) {
  const r = RANGE[kind];
  const lo = Math.log(r[0]), hi = Math.log(r[1]);
  return roundT(Math.exp(lo + (hi - lo) * (v / 1000)));
}
function tToSlider(kind: Kind, t: number) {
  const r = RANGE[kind];
  const lo = Math.log(r[0]), hi = Math.log(r[1]);
  return Math.round(((Math.log(t) - lo) / (hi - lo)) * 1000);
}
function fmtT(t: number) { return t.toLocaleString("ja-JP") + " K"; }
function fmtLam(l: number) {
  if (l < 1) return l.toFixed(2) + " μm";
  if (l < 10) return l.toFixed(1) + " μm";
  return Math.round(l) + " μm";
}
function fmtPct(f: number) {
  const p = f * 100;
  if (p < 0.1) return "0.1%未満";
  if (p < 10) return p.toFixed(1) + "%";
  return Math.round(p) + "%";
}

export function initPlanck(root: HTMLElement) {
  const plot = root.querySelector<HTMLElement>("[data-planck-plot]");
  const inputs = {
    star: root.querySelector<HTMLInputElement>('[data-planck-input="star"]'),
    dust: root.querySelector<HTMLInputElement>('[data-planck-input="dust"]'),
  };
  if (!plot || !inputs.star || !inputs.dust) return;
  const input = inputs as Record<Kind, HTMLInputElement>;

  const temps: Temps = { star: 5000, dust: 100 };
  const tween = createFigureTween();

  root.querySelectorAll<HTMLElement>("[data-js-only]").forEach((n) => { n.hidden = false; });

  // ---- 描画 ----

  function draw() {
    const W = Math.max(280, Math.round(plot!.clientWidth || 640));
    const H = Math.round(Math.max(254, Math.min(340, W * 0.5)));
    const lgMin = Math.log10(LMIN), lgMax = Math.log10(LMAX);
    const N = 320;

    // 曲線（各温度の最大値で割った相対強度）と山の位置
    const curves: { kind: Kind; lam: number; v: number }[] = [];
    const peaks: { kind: Kind; lam: number }[] = [];
    KINDS.forEach((kind) => {
      const T = temps[kind];
      const peakLam = WIEN / T;
      const peakVal = planck(peakLam, T);
      for (let i = 0; i <= N; i++) {
        const lam = Math.pow(10, lgMin + ((lgMax - lgMin) * i) / N);
        curves.push({ kind, lam, v: planck(lam, T) / peakVal });
      }
      if (peakLam >= LMIN && peakLam <= LMAX) peaks.push({ kind, lam: peakLam });
    });
    const of = (kind: Kind) => curves.filter((d) => d.kind === kind);
    const peakOf = (kind: Kind) => peaks.filter((d) => d.kind === kind);

    // 観測波長域：曲線の上に細い罫線と両端の短い縦線、名前だけ
    const BAND_Y = 1.13;
    const edges = BANDS.flatMap((b) => [b.from, b.to]);

    const svg = Plot.plot({
      width: W,
      height: H,
      marginTop: 30,
      marginRight: 18,
      marginBottom: 30,
      marginLeft: 40,
      style: {
        fontFamily: "var(--font)",
        fontSize: "var(--type-small)",
        color: "currentColor",
        background: "transparent",
        overflow: "visible",
      },
      x: { type: "log", domain: [LMIN, LMAX], axis: null },
      y: { domain: [0, 1.2], axis: null },
      marks: [
        Plot.gridY([0.5, 1], { stroke: "currentColor", strokeOpacity: 0.12 }),
        Plot.axisY([0, 0.5, 1], {
          tickFormat: (d: number) => String(d), tickSize: 0, tickPadding: 8, label: null,
        }),
        Plot.axisX(W < 560 ? TICKS_NARROW : TICKS, {
          text: (d: number) => String(d), tickSize: 4, tickPadding: 4, label: null,
        }),
        Plot.ruleY([0], { stroke: "currentColor", strokeOpacity: 0.6 }),

        Plot.ruleY(BANDS, {
          x1: "from", x2: "to", y: BAND_Y, insetLeft: 1.5, insetRight: 1.5,
          stroke: "currentColor", strokeWidth: 1,
        }),
        Plot.ruleX(edges, { y1: BAND_Y - 0.03, y2: BAND_Y + 0.03, stroke: "currentColor", strokeWidth: 1 }),
        Plot.text(BANDS, {
          x: (b: { from: number; to: number }) => Math.sqrt(b.from * b.to),
          y: BAND_Y, text: "name", dy: -9, lineAnchor: "bottom",
          fill: "currentColor",
        }),

        // 山の位置：細い点線と頂点の点（数値は表に出す）
        Plot.ruleX(peakOf("star"), {
          x: "lam", y1: 0, y2: 1, stroke: "var(--star)", strokeOpacity: 0.5, strokeWidth: 1, strokeDasharray: "1 3",
        }),
        Plot.ruleX(peakOf("dust"), {
          x: "lam", y1: 0, y2: 1, stroke: "var(--dust)", strokeOpacity: 0.5, strokeWidth: 1, strokeDasharray: "1 3",
        }),
        Plot.lineY(of("star"), { x: "lam", y: "v", stroke: "var(--star)", strokeWidth: 2, curve: "linear" }),
        Plot.lineY(of("dust"), {
          x: "lam", y: "v", stroke: "var(--dust)", strokeWidth: 2, strokeDasharray: "6 4", curve: "linear",
        }),
        Plot.dot(peakOf("star"), { x: "lam", y: 1, r: 3, fill: "var(--star)" }),
        Plot.dot(peakOf("dust"), { x: "lam", y: 1, r: 3, fill: "var(--dust)" }),
      ],
    });
    svg.setAttribute("focusable", "false");
    svg.setAttribute("aria-hidden", "true");
    plot!.replaceChildren(svg);
  }

  function setCell(sel: string, text: string) {
    const el = root.querySelector(sel);
    if (el && el.textContent !== text) el.textContent = text;
  }
  function updateTable() {
    KINDS.forEach((kind) => {
      const T = temps[kind];
      setCell('[data-planck-out="' + kind + '"]', fmtT(T));
      setCell('[data-cell="' + kind + '-t"]', fmtT(T));
      setCell('[data-cell="' + kind + '-peak"]', fmtLam(WIEN / T));
      setCell('[data-cell="' + kind + '-nircam"]', fmtPct(bandFraction(0.6, 5, T)));
      setCell('[data-cell="' + kind + '-miri"]', fmtPct(bandFraction(5, 28, T)));
    });
  }

  let frame = 0;
  function scheduleDraw() {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; draw(); });
  }

  KINDS.forEach((kind) => {
    const el = input[kind];
    el.value = String(tToSlider(kind, temps[kind]));
    el.setAttribute("aria-valuetext", fmtT(temps[kind]));
    function apply() {
      // ボタンでの遷移を止め、現在の表示から操作を続ける
      tween.cancel();
      temps[kind] = sliderToT(kind, Number(el.value));
      el.setAttribute("aria-valuetext", fmtT(temps[kind]));
      updateTable();
      scheduleDraw();
    }
    el.addEventListener("input", apply);
    // 矢印キーは、表示温度が変わる最初の位置まで進める（丸めで値が止まらないように）
    el.addEventListener("keydown", (e) => {
      let dir = 0;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") dir = 1;
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") dir = -1;
      if (!dir || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      let v = Number(el.value);
      const cur = sliderToT(kind, v);
      while (v + dir >= 0 && v + dir <= 1000) {
        v += dir;
        if (sliderToT(kind, v) !== cur) break;
      }
      if (v === Number(el.value)) return;
      el.value = String(v);
      apply();
      el.dispatchEvent(new Event("change", { bubbles: true }));
    });
  });

  // 本文の実験を再現する文字ボタン。星の温度は「塵を30 Kにする」では変えない
  const PRESETS: Record<string, () => Temps> = {
    dust30: () => ({ star: temps.star, dust: 30 }),
    reset: () => ({ star: 5000, dust: 100 }),
  };
  function setTemps(next: Temps) {
    const from = { ...temps };
    tween.cancel();
    if (KINDS.every(k => from[k] === next[k])) return;
    const render = (p: number) => {
      let changed = false;
      for (const k of KINDS) {
        const v = p === 1 ? next[k] : roundT(from[k] * Math.pow(next[k] / from[k], p));
        if (temps[k] === v) continue;
        changed = true;
        temps[k] = v;
        input[k].value = String(tToSlider(k, v));
        input[k].setAttribute("aria-valuetext", fmtT(v));
      }
      if (!changed) return;
      updateTable();
      draw();
    };
    tween.run({
      duration: motion.figure,
      ease: motion.standard,
      update: render,
      complete: () => render(1),
    });
  }
  root.querySelectorAll<HTMLElement>("[data-planck-preset]").forEach((btn) => {
    const preset = PRESETS[btn.getAttribute("data-planck-preset") ?? ""];
    if (!preset) return;
    btn.addEventListener("click", () => setTemps(preset()));
  });

  if ("ResizeObserver" in window) {
    new ResizeObserver(scheduleDraw).observe(plot);
  } else {
    (window as Window).addEventListener("resize", scheduleDraw);
  }

  updateTable();
  draw();
}
