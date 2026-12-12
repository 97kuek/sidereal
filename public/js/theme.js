/* 全ページ共通：配色の切替（初期はダーク）。<head> で同期読込し、描画前に配色を決める。
   - file://：localStorage が共有されない環境があるため、URL と内部 .html リンクに
     ?theme=dark / ?theme=light を必ず付けて引き継ぐ（他のクエリ・ハッシュは維持）。
   - http(s)：明示の ?theme= があればそれを保存して使い、なければ保存値を使う。
     URL からは theme を外し、戻る／進む・リロードでは保存値に従う。
   - 戻る／進む（bfcache 復元を含む）では、保存値が読めればそれを優先する。 */
(function () {
  "use strict";

  var KEY = "sidereal-theme";
  var root = document.documentElement;
  var FILE = location.protocol === "file:";
  var INTERNAL = /^(?![a-z][a-z\d+.-]*:|\/\/)[^?#]*\.html(?:[?#]|$)/i;
  var theme;
  var refreshLabel = function () {};

  function load() {
    try { var v = localStorage.getItem(KEY); return v === "light" || v === "dark" ? v : null; }
    catch (e) { return null; }
  }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  /* value が null なら theme パラメータを取り除く */
  function withTheme(href, value) {
    var hash = "", query = "", i = href.indexOf("#");
    if (i >= 0) { hash = href.slice(i); href = href.slice(0, i); }
    i = href.indexOf("?");
    if (i >= 0) { query = href.slice(i + 1); href = href.slice(0, i); }
    var params = query.split("&").filter(function (p) { return p && p.split("=")[0] !== "theme"; });
    if (value) params.push("theme=" + value);
    return href + (params.length ? "?" + params.join("&") : "") + hash;
  }

  function isBackForward() {
    try {
      var nav = performance.getEntriesByType("navigation")[0];
      return !!nav && nav.type === "back_forward";
    } catch (e) { return false; }
  }

  function resolve(preferStored) {
    var q = /[?&]theme=(light|dark)(?:[&#]|$)/.exec(location.search);
    var stored = load();
    var t;
    if (preferStored && stored) t = stored;
    else if (q) { t = q[1]; save(t); }
    else t = stored;
    return t === "light" ? "light" : "dark";
  }

  function linkValue() { return FILE ? theme : null; }

  function apply() {
    root.setAttribute("data-theme", theme);
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", theme);

    var url = withTheme(location.href, linkValue());
    if (url !== location.href) {
      try { history.replaceState(history.state, "", url); } catch (e) {}
    }
  }

  function updateLinks() {
    var v = linkValue();
    Array.prototype.forEach.call(document.querySelectorAll("a[href]"), function (a) {
      var href = a.getAttribute("href");
      if (INTERNAL.test(href)) {
        var next = withTheme(href, v);
        if (next !== href) a.setAttribute("href", next);
      }
    });
  }

  theme = resolve(isBackForward());
  apply();

  /* 押したときだけのクロスフェード。初回・戻る／進むは apply() で即時（点滅なし）。
     連打時は前の遷移を打ち切り、コールバックは常に最新の theme を反映する（冪等）。 */
  var fading = null;
  function reduced() {
    return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function fadeApply() {
    if (!document.startViewTransition || reduced()) { apply(); return; }
    if (fading) { try { fading.skipTransition(); } catch (e) {} }
    root.classList.add("is-theme-fading");
    var vt;
    try { vt = document.startViewTransition(apply); }
    catch (e) { root.classList.remove("is-theme-fading"); apply(); return; }
    // 連打で旧画面の描画を省略した場合、ready は AbortError で終了する。
    vt.ready.catch(function (err) { if (err.name !== "AbortError") console.warn(err); });
    fading = vt;
    vt.finished.then(done, done);
    function done() {
      if (fading !== vt) return;
      fading = null;
      root.classList.remove("is-theme-fading");
    }
  }

  /* 共有要素遷移：表紙の写真（[data-vt-photo]）→ 遷移先の #fig-1 比較ステージ（[data-vt-stage]）。
     写真リンクの行き先へ「進む」ときだけ両側に名前を付ける。名前は1ページに1つだけ、一時的に付ける。
     非対応環境ではイベント自体が来ず、通常のリンクとして完結する。 */
  var VT_NAME = "sr-photo";
  var VT_KEY = "sidereal-vt-photo";
  function samePage(a, b) {
    return a.origin === b.origin && a.pathname.replace(/\/index\.html$/, "/") === b.pathname.replace(/\/index\.html$/, "/") && a.hash === b.hash;
  }
  function clearVt() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-vt-photo],[data-vt-stage]"), function (el) {
      el.style.viewTransitionName = "";
    });
  }

  window.addEventListener("pageswap", function (e) {
    clearVt();
    if (!e.viewTransition || !e.activation || e.activation.navigationType !== "push") return;
    var frame = document.querySelector("[data-vt-photo]");
    var link = frame && frame.closest("a[href]");
    if (!link) return;
    try {
      var dest = new URL(e.activation.entry.url);
      if (!dest.hash || !samePage(dest, new URL(link.href))) return;
      frame.style.viewTransitionName = VT_NAME;
      sessionStorage.setItem(VT_KEY, dest.pathname + dest.hash);
    } catch (err) {}
  });

  window.addEventListener("pagereveal", function (e) {
    var want = null;
    try { want = sessionStorage.getItem(VT_KEY); sessionStorage.removeItem(VT_KEY); } catch (err) {}
    if (!e.viewTransition || !want || want !== location.pathname + location.hash) return;
    // 同じ id でも比較図でなければ接続しない（旧側の写真は単独でフェードする）
    var target = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    var stage = target && target.querySelector("[data-vt-stage]");
    if (!stage) return;
    stage.style.viewTransitionName = VT_NAME;
    e.viewTransition.finished.then(clearVt, clearVt);
  });

  // bfcache で表紙に戻ったとき、残った名前を外す
  window.addEventListener("pageshow", function (e) { if (e.persisted) clearVt(); });

  function setup() {
    var nav = document.querySelector(".masthead__nav");
    if (nav) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "theme-toggle";
      refreshLabel = function () {
        var next = theme === "dark" ? "ライト" : "ダーク";
        btn.title = next + "表示に切り替える";
        btn.setAttribute("aria-label", next + "表示に切り替える");
      };
      refreshLabel();
      btn.addEventListener("click", function () {
        // 状態・保存・ラベル・リンクは即座に。見た目の切替だけをクロスフェードに載せる
        theme = theme === "dark" ? "light" : "dark";
        save(theme);
        updateLinks();
        refreshLabel();
        fadeApply();
      });
      nav.appendChild(btn);
    }
    updateLinks();
  }

  // bfcache から復元されたページは再実行されないので、ここで保存値に合わせ直す
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    theme = resolve(true);
    apply();
    updateLinks();
    refreshLabel();
  });

  // site.js が記事一覧を生成し終えた後（DOMContentLoaded）にリンクを書き換える
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setup);
  } else {
    setup();
  }
})();
