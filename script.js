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

  // крупное фото/видео в обложке тоже ведёт в заказ
  document.querySelectorAll("[data-order-title]").forEach(function (el) {
    var open = function () {
      openOrder(el.getAttribute("data-order-title") || "Торт", el.getAttribute("data-order-price") || "");
    };
    el.addEventListener("click", open);
    el.addEventListener("keydown", function (e) {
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

      var phoneField = form.querySelector('input[name="phone"]');
      var dateField = form.querySelector('input[name="date"]');

      if (phoneField) {
        phoneField.setCustomValidity("");
        if (phoneField.value.replace(/\D/g, "").length !== 11) {
          phoneField.setCustomValidity("Введите номер полностью: +7 и 10 цифр");
        }
      }

      if (dateField) {
        dateField.setCustomValidity("");
        var val = dateField.value.trim();
        if (val) {
          var m = val.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
          if (!m) {
            dateField.setCustomValidity("Дата в формате дд.мм.гггг");
          } else {
            var dd = +m[1], mm = +m[2], yy = +m[3];
            var dt = new Date(yy, mm - 1, dd);
            if (dt.getDate() !== dd || dt.getMonth() !== mm - 1 || dt.getFullYear() !== yy) {
              dateField.setCustomValidity("Такой даты нет — проверьте день и месяц");
            } else if (dt < new Date(new Date().toDateString())) {
              dateField.setCustomValidity("Дата уже прошла — выберите будущую");
            }
          }
        }
      }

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
  // ---------- прокрутка: прогресс, появление блоков, плавающая кнопка ----------
  var docEl = document.documentElement;
  var prefersLess = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var progress = document.getElementById("progress");
  var floatCta = document.getElementById("float-cta");
  var signPhoto = document.querySelector(".signature-photo img");
  var ticking = false;

  function paintScroll() {
    var max = docEl.scrollHeight - window.innerHeight;
    var y = window.scrollY || docEl.scrollTop;

    if (progress) progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
    if (floatCta) floatCta.classList.toggle("is-shown", y > 500);

    if (!prefersLess) {
      // лёгкий параллакс: видео уезжает медленнее страницы
      if (heroVideo && y < 900) {
        heroVideo.style.transform = "translate3d(0," + Math.min(y * 0.06, 44) + "px,0)";
      }
      if (signPhoto) {
        var rect = signPhoto.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          var shift = (rect.top - window.innerHeight / 2) * -0.045;
          signPhoto.style.transform = "translate3d(0," + Math.max(Math.min(shift, 22), -22) + "px,0)";
        }
      }
    }
    ticking = false;
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(paintScroll);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  paintScroll();

  if (floatCta) {
    floatCta.addEventListener("click", function () {
      openOrder("Торт на заказ", "");
    });
  }

  if (!prefersLess && "IntersectionObserver" in window) {
    var blocks = document.querySelectorAll(
      ".hero-copy, .hero-art, .promises article, .menu-head, .cta-band, " +
      ".about-photo, .about-text, .two .card, .steps li, .contacts, .contacts-gallery, .foot-grid"
    );
    blocks.forEach(function (el) { el.classList.add("reveal-item"); });
    docEl.classList.add("reveal-ready");

    var anyShown = false;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var siblings = el.parentElement ? Array.prototype.slice.call(el.parentElement.children) : [];
        el.style.transitionDelay = Math.min(Math.max(0, siblings.indexOf(el)) * 60, 240) + "ms";
        el.classList.add("is-in");
        anyShown = true;
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -60px 0px" });

    blocks.forEach(function (el) { io.observe(el); });

    // если наблюдатель почему-то не сработал — показываем всё без анимации
    setTimeout(function () {
      if (!anyShown) docEl.classList.remove("reveal-ready");
    }, 4000);
  }

  // ---------- мобильное меню ----------
  var burger = document.getElementById("burger");
  var drawer = document.getElementById("drawer");
  var drawerClose = document.getElementById("drawer-close");

  function closeDrawer() {
    if (!drawer) return;
    drawer.setAttribute("hidden", "");
    document.body.classList.remove("is-drawer");
    if (burger) {
      burger.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
    }
  }

  function openDrawer() {
    if (!drawer) return;
    drawer.removeAttribute("hidden");
    document.body.classList.add("is-drawer");
    if (burger) {
      burger.classList.add("is-open");
      burger.setAttribute("aria-expanded", "true");
    }
  }

  if (burger && drawer) {
    burger.addEventListener("click", function () {
      if (drawer.hasAttribute("hidden")) openDrawer();
      else closeDrawer();
    });
    if (drawerClose) drawerClose.addEventListener("click", closeDrawer);
    drawer.addEventListener("click", function (e) {
      if (e.target === drawer) closeDrawer();
    });
    drawer.querySelectorAll("[data-tab]").forEach(function (link) {
      link.addEventListener("click", closeDrawer);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeDrawer();
    });
  }

  // ---------- маски в форме заказа ----------
  if (form) {
    var phoneInput = form.querySelector('input[name="phone"]');
    var dateInput = form.querySelector('input[name="date"]');

    function maskPhone(value) {
      var d = value.replace(/\D/g, "");
      if (d.charAt(0) === "8") d = "7" + d.slice(1);
      if (d.charAt(0) !== "7") d = "7" + d;
      d = d.slice(0, 11);
      var out = "+7";
      if (d.length > 1) out += " (" + d.slice(1, 4);
      if (d.length >= 5) out += ") " + d.slice(4, 7);
      if (d.length >= 8) out += "-" + d.slice(7, 9);
      if (d.length >= 10) out += "-" + d.slice(9, 11);
      return out;
    }

    if (phoneInput) {
      phoneInput.addEventListener("input", function () {
        phoneInput.value = maskPhone(phoneInput.value);
      });
      phoneInput.addEventListener("focus", function () {
        if (!phoneInput.value) phoneInput.value = "+7 (";
      });
      phoneInput.addEventListener("blur", function () {
        if (phoneInput.value.replace(/\D/g, "").length <= 1) phoneInput.value = "";
      });
    }

    if (dateInput) {
      dateInput.addEventListener("input", function () {
        var d = dateInput.value.replace(/\D/g, "").slice(0, 8);
        var out = d.slice(0, 2);
        if (d.length >= 3) out += "." + d.slice(2, 4);
        if (d.length >= 5) out += "." + d.slice(4, 8);
        dateInput.value = out;
      });
    }
  }

  // ---------- плитки вкусов: раскрытие по клику (для тача и клавиатуры) ----------
  document.querySelectorAll(".flavor-head").forEach(function (head) {
    head.addEventListener("click", function () {
      var tile = head.closest(".flavor");
      if (!tile) return;
      var open = tile.classList.toggle("is-open");
      head.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });

  // ---------- раскрыть / свернуть все вкусы ----------
  var flavorToggle = document.getElementById("flavor-toggle");
  if (flavorToggle) {
    flavorToggle.addEventListener("click", function () {
      var heads = Array.prototype.slice.call(document.querySelectorAll(".flavor-head"));
      var openAll = flavorToggle.getAttribute("aria-expanded") !== "true";
      heads.forEach(function (head) {
        var tile = head.closest(".flavor");
        if (!tile) return;
        tile.classList.toggle("is-open", openAll);
        head.setAttribute("aria-expanded", openAll ? "true" : "false");
      });
      flavorToggle.setAttribute("aria-expanded", openAll ? "true" : "false");
      flavorToggle.textContent = openAll ? "Свернуть все вкусы" : "Раскрыть все вкусы";
    });
  }

})();

