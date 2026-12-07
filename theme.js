// Переключатель темы для отдельных страниц (не SP-приложение).
(function () {
  var KEY = "tortelier-theme";
  var root = document.documentElement;

  function apply(mode) {
    if (mode === "dark") root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");
    var btn = document.getElementById("theme-btn");
    if (btn) btn.setAttribute("aria-pressed", mode === "dark" ? "true" : "false");
  }

  function current() {
    try {
      var saved = localStorage.getItem(KEY);
      if (saved) return saved;
    } catch (e) {}
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  document.addEventListener("DOMContentLoaded", function () {
    apply(current());
    var btn = document.getElementById("theme-btn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      apply(next);
      try { localStorage.setItem(KEY, next); } catch (e) {}
    });
  });
})();
