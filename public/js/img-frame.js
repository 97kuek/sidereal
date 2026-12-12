/* 画像が見つからない・壊れているとき、その場所にファイル名を示す */
(function () {
  "use strict";

  function markMissing(img) {
    var frame = img.closest("[data-img-frame]");
    if (!frame || frame.hasAttribute("data-compare-stage")) return;   // 比較図は compare.js が扱う
    var src = img.getAttribute("src");
    var note = frame.querySelector(".img-missing");
    if (!note) {
      frame.classList.add("is-missing");
      note = document.createElement("p");
      note.className = "img-missing";
      note.setAttribute("data-files", src);
      frame.appendChild(note);
    } else if (note.getAttribute("data-files").indexOf(src) === -1) {
      note.setAttribute("data-files", note.getAttribute("data-files") + "、" + src);
    }
    note.textContent = "画像を読み込めませんでした：" + note.getAttribute("data-files");
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-img-frame] img"), function (img) {
    if (img.complete && img.naturalWidth === 0) markMissing(img);
    else img.addEventListener("error", function () { markMissing(img); });
  });
})();
