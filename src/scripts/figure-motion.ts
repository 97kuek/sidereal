/* 図の状態変更を滑らかにする共通ヘルパー。Motion の animate(0, 1) で進み具合だけを作り、
   描画は呼び出し側の update(p) に任せる。
   - run() を連打・別入力で呼ぶと、進行中のものは止まり、呼び出し側の現在値から次を始める
   - cancel() は描画をそのままにして止める（スライダーなど即時の入力が上書きする場合）
   - prefers-reduced-motion: reduce では即 complete()。途中で設定が変わったときも complete() */
import { animate } from "motion";

type Ease = [number, number, number, number];
interface RunOptions {
  duration: number;            // ms
  ease: Ease;
  update: (p: number) => void; // p は緩急適用後の 0→1
  complete: () => void;        // 最終状態を正確に書く
}

const reduceQuery =
  typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;

export function prefersReducedMotion(): boolean {
  return !!reduceQuery?.matches;
}

export function createFigureTween() {
  let controls: ReturnType<typeof animate> | null = null;
  let pending: (() => void) | null = null;
  let token = 0;

  function cancel() {
    const c = controls;
    controls = null;
    pending = null;
    token++;
    c?.stop();
  }
  function finish() {
    const done = pending;
    cancel();
    done?.();
  }

  reduceQuery?.addEventListener("change", () => {
    if (reduceQuery.matches) finish();
  });

  function run({ duration, ease, update, complete }: RunOptions) {
    cancel();
    if (prefersReducedMotion() || duration <= 0) {
      complete();
      return;
    }
    pending = complete;
    const id = ++token;
    controls = animate(0, 1, {
      duration: duration / 1000,
      ease,
      onUpdate: (p: number) => {
        if (id === token && pending) update(p);
      },
      onComplete: () => {
        if (id === token) finish();
      },
    });
  }

  return {
    run,
    cancel,
    finish,
    get running() { return controls !== null; },
  };
}
