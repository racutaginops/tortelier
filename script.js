// Кондитерская студия — только мобильное меню и год. Без скрытия контента:
// если скрипт не загрузится, страница всё равно полностью видна.

(function () {
  "use strict";

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  var burger = document.getElementById("burger");
  var nav = document.getElementById("nav");

  if (!burger || !nav) return;

  burger.addEventListener("click", function () {
    var open = nav.classList.toggle("is-open");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
  });

  nav.addEventListener("click", function (e) {
    if (e.target.tagName === "A") {
      nav.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
    }
  });
})();
