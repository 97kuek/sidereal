/* 画像比較：同じ構図の2枚を境界で切り替える
   - マウス：画像のどこでも押してドラッグ
   - タッチ：横に動かすとドラッグ、縦に動かすと通常のスクロール、軽く触れるとその位置へ移動
   - キーボード：つまみ（role="slider"）で ←→↑↓（Shiftで大きく）、PageUp/PageDown、Home/End
   - ボタン：data-compare-set の値（0〜100）へ移動。100で左の画像が全面、0で右の画像が全面 */
(function () {
  "use strict";

  var TAP_SLOP = 8;

  function clamp(v) { return Math.max(0, Math.min(100, v)); }

  function init(root) {
    var stage = root.querySelector("[data-compare-stage]");
    var handle = root.querySelector("[data-compare-handle]");
    var status = root.querySelector("[data-compare-status]");
    var buttons = Array.prototype.slice.call(root.querySelectorAll("[data-compare-set]"));
    var leftName = root.getAttribute("data-left-name");
    var rightName = root.getAttribute("data-right-name");
    var labels = root.querySelectorAll(".compare__legend > span");
    var pos = 50;
    var drag = null;

    Array.prototype.forEach.call(root.querySelectorAll("[data-js-only]"), function (n) { n.hidden = false; });

    function describe(p) {
      var r = Math.round(p);
      if (r >= 100) return "全面に" + leftName + "を表示";
      if (r <= 0) return "全面に" + rightName + "を表示";
      return "左の" + r + "%に" + leftName + "、右の" + (100 - r) + "%に" + rightName + "を表示";
    }

    function set(p, animate) {
      pos = clamp(p);
      root.classList.toggle("is-animating", !!animate);
      stage.style.setProperty("--pos", pos.toFixed(2));
      var r = Math.round(pos);
      var text = describe(pos);
      labels.forEach(function (label, index) {
        label.hidden = index === 0 ? r === 0 : r === 100;
        label.querySelector("[data-side]").hidden = r === 0 || r === 100;
      });
      handle.setAttribute("aria-valuenow", String(r));
      handle.setAttribute("aria-valuetext", text);
      if (status) status.textContent = text;
      buttons.forEach(function (b) {
        b.setAttribute("aria-pressed", String(Number(b.getAttribute("data-compare-set")) === r));
      });
      layout();
    }

    // 実際の幅で、つまみの位置を決める
    function layout() {
      var w = stage.clientWidth;
      if (!w) return;
      var x = (w * pos) / 100;
      // つまみ：端で半分切れないよう内側へ寄せる（境界線は正しい位置のまま）
      var half = handle.offsetWidth / 2;
      var shift = half * 2 > w ? 0 : Math.max(half - x, Math.min(0, w - half - x));
      stage.style.setProperty("--handle-shift", shift.toFixed(2));
    }
    if ("ResizeObserver" in window) {
      new ResizeObserver(layout).observe(stage);
    } else {
      window.addEventListener("resize", layout);
    }

    function percentAt(clientX) {
      var rect = stage.getBoundingClientRect();
      return ((clientX - rect.left) / rect.width) * 100;
    }

    stage.addEventListener("pointerdown", function (e) {
      if (root.classList.contains("is-single") || root.classList.contains("is-failed")) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      var onHandle = handle.contains(e.target);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, active: false };

      // マウスとつまみは即座にドラッグ。タッチの画像部分は方向が決まるまで待つ。
      if (e.pointerType === "mouse" || onHandle) {
        drag.active = true;
        stage.setPointerCapture(e.pointerId);
        if (!onHandle) set(percentAt(e.clientX), false);
        if (e.pointerType === "mouse") {
          e.preventDefault();
          handle.focus({ preventScroll: true });
        }
      }
    });

    stage.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.active) {
        var dx = Math.abs(e.clientX - drag.x);
        var dy = Math.abs(e.clientY - drag.y);
        if (dx > TAP_SLOP && dx > dy) {
          drag.active = true;
          try { stage.setPointerCapture(e.pointerId); } catch (err) { /* 既に解放済み */ }
        } else if (dy > TAP_SLOP) {
          drag = null;   // 縦スクロールとして扱う
          return;
        } else {
          return;
        }
      }
      set(percentAt(e.clientX), false);
    });

    stage.addEventListener("pointerup", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.active &&
          Math.abs(e.clientX - drag.x) <= TAP_SLOP &&
          Math.abs(e.clientY - drag.y) <= TAP_SLOP) {
        set(percentAt(e.clientX), true);   // タップした位置へ
      }
      drag = null;
    });

    stage.addEventListener("pointercancel", function () { drag = null; });

    handle.addEventListener("keydown", function (e) {
      var step = e.shiftKey ? 10 : 2;
      var next = null;
      var animate = false;
      switch (e.key) {
        case "ArrowLeft":
        case "ArrowDown": next = pos - step; break;
        case "ArrowRight":
        case "ArrowUp": next = pos + step; break;
        case "PageDown": next = pos - 10; animate = true; break;
        case "PageUp": next = pos + 10; animate = true; break;
        case "Home": next = 0; animate = true; break;
        case "End": next = 100; animate = true; break;
      }
      if (next === null) return;
      e.preventDefault();
      set(next, animate);
    });

    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        set(Number(b.getAttribute("data-compare-set")), true);
      });
    });

    set(50, false);

    // ---- 画像の読込失敗 ----
    var imgRight = stage.querySelector(":scope > .compare__img");
    var imgLeft = stage.querySelector(".compare__top .compare__img");
    var failed = { left: false, right: false };

    function disableControls() {
      drag = null;
      root.classList.add("is-single");
      var divider = root.querySelector(".compare__divider");
      if (divider) divider.hidden = true;
      handle.removeAttribute("tabindex");
      buttons.forEach(function (b) { b.disabled = true; b.removeAttribute("aria-pressed"); });
    }

    function onFail() {
      if (failed.left && failed.right) {
        root.classList.remove("is-single");
        root.classList.add("is-failed");
        stage.classList.add("is-missing");
        var note = stage.querySelector(".img-missing");
        if (!note) {
          note = document.createElement("p");
          note.className = "img-missing";
          note.setAttribute("role", "alert");
          stage.appendChild(note);
        }
        note.textContent = "画像を2枚とも読み込めませんでした：" +
          imgLeft.getAttribute("src") + "、" + imgRight.getAttribute("src");
        disableControls();
        if (status) status.textContent = "比較図を表示できません。";
        return;
      }
      var bad = failed.left ? "left" : "right";
      set(bad === "left" ? 0 : 100, false);
      disableControls();
      var badName = bad === "left" ? leftName : rightName;
      var okName = bad === "left" ? rightName : leftName;
      var badImg = bad === "left" ? imgLeft : imgRight;
      if (status) {
        status.setAttribute("role", "status");
        status.textContent = (bad === "left" ? "左" : "右") + "の画像（" + badName + "）を読み込めませんでした：" +
          badImg.getAttribute("src") + "。" + okName + "だけを表示しています。";
      }
    }

    [["left", imgLeft], ["right", imgRight]].forEach(function (p) {
      var side = p[0], img = p[1];
      if (!img) return;
      function fail() { if (!failed[side]) { failed[side] = true; onFail(); } }
      if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) fail();
      else img.addEventListener("error", fail);
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-compare]"), init);
})();
