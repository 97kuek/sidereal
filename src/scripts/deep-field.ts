import { sitePath } from "../lib/site";
import { interpolateZoom, type ZoomView } from "d3-interpolate";
import { createFigureTween } from "./figure-motion";
import Panzoom from "@panzoom/panzoom";
import { motion } from "../lib/motion";

/** Panzoom が測る操作面と、補間しながら描画する画像を分ける。 */
export function explore(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>("[data-sky]")!;
  const layer = root.querySelector<HTMLElement>("[data-surface]")!;
  const image = stage.querySelector<HTMLElement>("[data-image]")!;
  const title = root.querySelector("h2")!;
  const copy = root.querySelector("p")!;
  const original = [title.textContent!, copy.textContent!];
  const views = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-target]"));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const close = root.querySelector<HTMLButtonElement>("[data-field-close]")!;
  const maxScale = 10;
  let current: HTMLButtonElement | null = null;
  let pending = 0;
  let moved = false;
  let loaded = false;
  const initial = 1.85;
  let manual = false;

  // 画面に入る範囲だけ、原版から切り出した等倍のタイルを読み込む。
  function sharpen() {
    if (loaded) return;
    loaded = true;
    const tiles = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const tile = entry.target as HTMLImageElement;
        tiles.unobserve(tile);
        tile.onload = () => { tile.style.visibility = "visible"; };
        tile.src = tile.dataset.src!;
      }
    }, { root: stage, rootMargin: "24px" });
    for (let y=0; y<8; y++) for (let x=0; x<8; x++) {
      const tile = new Image(x===7 ? 775 : 776, y===7 ? 775 : 776);
      tile.dataset.src = sitePath(`/field/heic0406a/${x}-${y}.webp`);
      tile.alt = "";
      tile.className = "sky-tile";
      tile.decoding = "async";
      tile.style.cssText = `left:${x*12.5}%;top:${y*12.5}%;width:${tile.width/62}%;height:${tile.height/62}%;visibility:hidden`;
      image.append(tile);
      tiles.observe(tile);
    }
  }
  function caption(target: HTMLButtonElement | null) {
    if (current === target) return;
    current = target;
    title.textContent = target?.title ?? original[0];
    copy.textContent = target?.dataset.copy ?? original[1];
    for (const view of views) view.setAttribute("aria-pressed", String(view === target));
  }
  function position(x: number, y: number, k: number, top = .5) {
    const s = layer.offsetWidth;
    return {
      x: (.5 - x) * s + (stage.clientWidth * .5 - s / 2) / k,
      y: (.5 - y) * s + (stage.clientHeight * top - s / 2) / k,
    };
  }
  function home() {
    const w = stage.clientWidth, h = stage.clientHeight;
    // 右下の渦巻き銀河が初期画面の右上寄りに入るようにする。
    return position(.783 - .2 * w / (Math.max(w,h) * initial), .794, initial, .39);
  }
  const start = home();
  const camera = Panzoom(layer, {
    contain: "outside", minScale: 1, maxScale, startScale: initial,
    startX: start.x, startY: start.y, cursor: "grab",
    // 画像の上でもページを縦にスクロールできる。ホイールは奪わない。
    touchAction: "pan-y",
    setTransform(element, { x, y, scale }) {
      element.style.transform = `scale(${scale}) translate(${x}px, ${y}px)`;
    }
  });
  layer.tabIndex = 0;
  const bounds = root.querySelector<HTMLElement>("[data-bounds]")!;
  const flight = createFigureTween();
  let lastView: ZoomView | undefined;
  let hideMap = 0;
  function draw(ms: number) {
    close.hidden = !current && !manual && !root.hasAttribute("data-expanded");
    const { x, y } = camera.getPan();
    const k = camera.getScale();
    const w = stage.clientWidth, h = stage.clientHeight, s = layer.offsetWidth;
    const target: ZoomView = [.5 + ((w-s)/(2*k)-x)/s, .5 + ((h-s)/(2*k)-y)/s, 1/k];
    const render = ([cx, cy, span]: ZoomView) => {
      const scale = Math.max(1, 1/span);
      const vw = w/(s*scale), vh = h/(s*scale);
      const left = Math.max(0, Math.min(1-vw, cx-vw/2));
      const top = Math.max(0, Math.min(1-vh, cy-vh/2));
      const tx = s * ((scale-1)/2 - left*scale);
      const ty = s * ((scale-1)/2 - top*scale);
      image.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
      bounds.style.cssText = `left:${left*100}%;top:${top*100}%;width:${vw*100}%;height:${vh*100}%`;
      lastView = [left+vw/2, top+vh/2, 1/scale];
    };
    if (lastView) {
      root.toggleAttribute("data-locating", true);
      clearTimeout(hideMap);
      hideMap = window.setTimeout(() => root.removeAttribute("data-locating"), ms + 1350);
    }
    if (!lastView || !ms || reduce.matches) {
      flight.cancel();
      render(target);
      return;
    }
    // D3の視野補間を使い、天体が遠く離れているときだけ一度視野を広げる。
    const path = interpolateZoom(lastView, target);
    flight.run({
      duration: ms, ease: motion.expressive, update: t => render(path(t)),
      complete: () => render(target),
    });
  }

  // contain が拡大後の寸法を参照できるように次フレームで中心を合わせる。
  function go(k: number, point: { x: number; y: number }, ms: number) {
    const request = ++pending;
    camera.zoom(k, { animate: false });
    requestAnimationFrame(() => {
      if (request !== pending) return;
      camera.pan(point.x, point.y, { animate: false });
      requestAnimationFrame(() => {
        if (request === pending) draw(ms);
      });
    });
  }
  function visit(target: HTMLButtonElement | null, ms = motion.figure * 2) {
    manual = false;
    caption(target);
    if (!target) {
      go(initial, home(), ms);
      return;
    }
    sharpen();
    const k = Math.min(maxScale, 6.5 * Math.min(stage.clientWidth, stage.clientHeight) / layer.offsetWidth + 2);
    go(k, position(Number(target.dataset.x), Number(target.dataset.y), k, .41), ms);
  }
  function zoomAt(factor: number, x = stage.clientWidth / 2, y = stage.clientHeight / 2) {
    manual = true;
    const scale = camera.getScale();
    const k = Math.min(maxScale, Math.max(1, scale * factor));
    const pan = camera.getPan();
    const delta = 1 / k - 1 / scale;
    caption(null);
    if (k > initial) sharpen();
    go(k, { x: pan.x + (x - layer.offsetWidth/2) * delta, y: pan.y + (y - layer.offsetHeight/2) * delta }, motion.figure);
  }
  layer.addEventListener("panzoomstart", () => {
    flight.finish();
    moved = false;
    layer.style.cursor = "grabbing";
  });
  layer.addEventListener("panzoomend", () => { layer.style.cursor = "grab"; });
  layer.addEventListener("panzoomchange", (event) => {
    if (!(event as CustomEvent).detail.originalEvent) return;
    moved = true;
    manual = true;
    pending++;
    caption(null);
    if (camera.getScale() > initial) sharpen();
    draw(0);
  });
  layer.addEventListener("click", (e) => {
    if (moved) return;
    const box = stage.getBoundingClientRect();
    if (camera.getScale() >= maxScale) visit(null);
    else zoomAt(1.85, e.clientX - box.left, e.clientY - box.top);
  });
  layer.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const step = 80 / camera.getScale();
    const [dx,dy] = ({
      ArrowLeft: [step,0], ArrowRight: [-step,0], ArrowUp: [0,step], ArrowDown: [0,-step],
    } as Record<string,number[]>)[e.key] ?? [0,0];
    if (dx || dy) {
      caption(null);
      manual = true;
      camera.pan(dx, dy, { relative: true });
      requestAnimationFrame(() => draw(motion.control));
    } else if (e.key === "+" || e.key === "=") zoomAt(1.6);
    else if (e.key === "-") zoomAt(1 / 1.6);
    else if (e.key === "Home") visit(null);
    else return;
    e.preventDefault();
  });
  for (const target of views) target.onclick = () => visit(current === target ? null : target);
  root.querySelector<HTMLButtonElement>('[data-action="in"]')!.onclick = () => zoomAt(1.6);
  root.querySelector<HTMLButtonElement>('[data-action="out"]')!.onclick = () => zoomAt(1 / 1.6);
  root.querySelector<HTMLButtonElement>('[data-action="reset"]')!.onclick = () => visit(null);
  root.querySelectorAll<HTMLElement>("[data-field-ui]").forEach(el => { el.hidden = false; });

  let width = stage.clientWidth, height = stage.clientHeight;
  new ResizeObserver(() => {
    if (width === stage.clientWidth && height === stage.clientHeight) return;
    const s = Math.max(width, height);
    const k = camera.getScale();
    const pan = camera.getPan();
    const x = .5 + ((width-s)/(2*k) - pan.x) / s;
    const y = .5 + ((height-s)/(2*k) - pan.y) / s;
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (manual) go(k, position(x, y, k), 0);
    else visit(current, 0);
  }).observe(stage);

  const expand = root.querySelector<HTMLButtonElement>('[data-action="expand"]')!;
  function toggleExpanded(on: boolean) {
    root.toggleAttribute("data-expanded", on);
    close.hidden = !current && !manual && !on;
    expand.setAttribute("aria-pressed", String(on));
    expand.title = on ? "通常表示に戻す" : "写真を広げて自由に移動";
    expand.setAttribute("aria-label", expand.title);
    camera.setOptions({ touchAction: on ? "none" : "pan-y" });
    if (on) window.scrollBy({ top: root.getBoundingClientRect().top - (document.querySelector("header")?.clientHeight ?? 56), behavior: "instant" });
  }
  close.onclick = () => { toggleExpanded(false); visit(null); expand.focus({preventScroll:true}); };
  expand.onclick = () => toggleExpanded(!root.hasAttribute("data-expanded"));
  root.querySelector<HTMLAnchorElement>(".field__down")!.onclick = () => toggleExpanded(false);
  root.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close.click();
  });
  // 冒頭の移動は一度だけ。戻る操作や見出しへの直行時は静止する。
  requestAnimationFrame(() => requestAnimationFrame(() => {
    stage.dataset.ready = "";
    if (pending) return;
    const centered = home();
    camera.pan(centered.x, centered.y);
    draw(0);
    if (layer.offsetWidth * initial * devicePixelRatio > 1920) {
      setTimeout(sharpen, 2000);
    }
    if (reduce.matches || location.hash || window.scrollY > 0 || root.getBoundingClientRect().top >= innerHeight) return;
    const dest = image.style.transform;
    const intro = image.animate([
      { transform: dest + " scale(1.22)" },
      { transform: dest }
    ], { duration: 1900, easing: "cubic-bezier(.22,.65,.22,1)" });
    root.addEventListener("pointerdown", () => intro.cancel(), { once: true });
    root.addEventListener("keydown", () => intro.cancel(), { once: true });
  }));
}
