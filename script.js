// Honey Cake Studio — переключение вкладок без перезагрузки.

(function () {
  "use strict";

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('[role="tabpanel"]'));
  if (!tabs.length || !panels.length) return;

  function activate(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });

    panels.forEach(function (p) {
      var on = p.id === tab.getAttribute("aria-controls");
      if (on) p.removeAttribute("hidden");
      else p.setAttribute("hidden", "");
    });

    var id = tab.getAttribute("data-panel").replace("panel-", "");
    if (history.replaceState) history.replaceState(null, "", "#" + id);
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (focus) tab.focus();
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { activate(tab, false); });

    tab.addEventListener("keydown", function (e) {
      var next = null;
      if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
      else if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === "Home") next = tabs[0];
      else if (e.key === "End") next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); activate(next, true); }
    });
  });

  // ссылки вроде «Заказать» переключают вкладку, а не прыгают по странице
  document.addEventListener("click", function (e) {
    var link = e.target.closest ? e.target.closest("[data-tab]") : null;
    if (!link) return;
    var panelId = link.getAttribute("data-tab");
    var tab = tabs.filter(function (t) { return t.getAttribute("aria-controls") === panelId; })[0];
    if (tab) { e.preventDefault(); activate(tab, true); }
  });

  // открытие по адресу вида /#delivery
  var fromHash = (location.hash || "").replace("#", "");
  var initial = tabs.filter(function (t) {
    return t.getAttribute("data-panel") === "panel-" + fromHash;
  })[0];
  if (initial && initial.getAttribute("aria-selected") !== "true") activate(initial, false);

  // видео в первом экране: уважаем настройку «меньше движения»
  var heroVideo = document.querySelector(".hero-video");
  if (heroVideo && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    heroVideo.removeAttribute("autoplay");
    heroVideo.pause();
  }

  // фильтр витрины по категориям
  var filters = Array.prototype.slice.call(document.querySelectorAll(".filter"));
  var items = Array.prototype.slice.call(document.querySelectorAll(".item"));

  filters.forEach(function (btn) {
    btn.addEventListener("click", function () {
      filters.forEach(function (b) { b.classList.toggle("is-active", b === btn); });
      var cat = btn.getAttribute("data-filter");
      items.forEach(function (it) {
        if (cat === "all" || it.getAttribute("data-cat") === cat) it.removeAttribute("hidden");
        else it.setAttribute("hidden", "");
      });
    });
  });
  // ---------- форма заказа ----------
  var dialog = document.getElementById("order");
  var form = document.getElementById("order-form");
  var titleEl = document.getElementById("order-title");
  var priceEl = document.getElementById("order-price");
  var closeBtn = document.getElementById("order-close");
  var copyBtn = document.getElementById("order-copy");
  var current = { title: "", price: "" };

  function buildMessage() {
    var data = new FormData(form);
    var lines = [
      "Здравствуйте! Хочу заказать: " + current.title + " (" + current.price + ")",
      "",
      "Имя: " + (data.get("name") || "").trim(),
      "Телефон: " + (data.get("phone") || "").trim(),
    ];
    var date = (data.get("date") || "").trim();
    var comment = (data.get("comment") || "").trim();
    if (date) lines.push("Дата: " + date);
    if (comment) lines.push("Комментарий: " + comment);
    return lines.join("\n");
  }

  function openOrder(title, price) {
    if (!dialog) return;
    current = { title: title, price: price };
    titleEl.textContent = title;
    priceEl.textContent = price;
    form.reset();
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    var first = form.querySelector("input");
    if (first) setTimeout(function () { first.focus(); }, 60);
  }

  document.querySelectorAll(".item").forEach(function (item) {
    var open = function () {
      openOrder(item.getAttribute("data-title") || "Торт", item.getAttribute("data-price") || "");
    };
    item.addEventListener("click", open);
    item.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });
  });

  if (dialog) {
    if (closeBtn) closeBtn.addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var text = buildMessage();
      window.open("https://wa.me/79265560883?text=" + encodeURIComponent(text), "_blank", "noopener");
      dialog.close();
    });

    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        if (!form.reportValidity()) return;
        var text = buildMessage();
        var done = function () {
          copyBtn.textContent = "Скопировано";
          setTimeout(function () { copyBtn.textContent = "Скопировать заказ"; }, 1800);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done);
        } else {
          var ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
          done();
        }
      });
    }
  }
})();
