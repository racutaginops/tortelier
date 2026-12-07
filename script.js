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
  if (fromHash === "catalog") fromHash = "vitrina";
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
        var cats = (it.getAttribute("data-cat") || "").split(/\s+/);
        if (cat === "all" || cats.indexOf(cat) !== -1) it.removeAttribute("hidden");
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

  var descEl = document.getElementById("order-desc");

  function openOrder(title, price, desc) {
    if (!dialog) return;
    current = { title: title, price: price };
    titleEl.textContent = title;
    priceEl.textContent = price;
    if (descEl) {
      descEl.textContent = desc || "";
      descEl.hidden = !desc;
    }
    form.reset();
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    var first = form.querySelector("input");
    if (first) setTimeout(function () { first.focus(); }, 60);
  }

  document.querySelectorAll(".item").forEach(function (item) {
    var open = function () {
      openOrder(
        item.getAttribute("data-title") || "Торт",
        item.getAttribute("data-price") || "",
        item.getAttribute("data-desc") || ""
      );
    };
    item.addEventListener("click", open);
    item.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });
  });

  // крупное фото/видео в обложке тоже ведёт в заказ
  document.querySelectorAll("[data-order-title]").forEach(function (el) {
    var open = function () {
      openOrder(
        el.getAttribute("data-order-title") || "Торт",
        el.getAttribute("data-order-price") || "",
        el.getAttribute("data-order-desc") || ""
      );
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
        if (!val) {
          dateField.setCustomValidity("Укажите дату — от неё зависит срок изготовления");
        } else {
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

      var consent = form.querySelector('[name="consent"]');
      if (consent) {
        consent.setCustomValidity("");
        if (!consent.checked) {
          consent.setCustomValidity("Отметьте согласие на обработку данных");
          consent.reportValidity();
          return;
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

  // ---------- маски для полей ----------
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

  function attachMasks(scope) {
    if (!scope) return;
    var phone = scope.querySelector('input[name="phone"], input[name="cart-phone"]');
    var date = scope.querySelector('input[name="date"], input[name="cart-date"]');

    if (phone) {
      phone.addEventListener("input", function () { phone.value = maskPhone(phone.value); });
      phone.addEventListener("focus", function () { if (!phone.value) phone.value = "+7 ("; });
      phone.addEventListener("blur", function () {
        if (phone.value.replace(/\D/g, "").length <= 1) phone.value = "";
      });
    }

    if (date && date.type !== "date") {
      date.addEventListener("input", function () {
        var d = date.value.replace(/\D/g, "").slice(0, 8);
        var out = d.slice(0, 2);
        if (d.length >= 3) out += "." + d.slice(2, 4);
        if (d.length >= 5) out += "." + d.slice(4, 8);
        date.value = out;
      });
    }
  }

  attachMasks(form);
  attachMasks(document.getElementById("cart"));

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

  // ---------- тема ----------
  var themeBtn = document.getElementById("theme-btn");
  var root = document.documentElement;

  function applyTheme(mode) {
    if (mode === "dark") root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");
    try { localStorage.setItem("tortelier-theme", mode); } catch (e) {}
  }

  (function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem("tortelier-theme"); } catch (e) {}
    if (saved === "dark" || saved === "light") applyTheme(saved);
    else if (window.matchMedia("(prefers-color-scheme: dark)").matches) applyTheme("dark");
  })();

  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      applyTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark");
    });
  }

  // ---------- корзина порционных десертов ----------
  var cartDialog = document.getElementById("cart");
  var cartList = document.getElementById("cart-list");
  var cartSum = document.getElementById("cart-sum");
  var cartFab = document.getElementById("cart-fab");
  var cartFabSum = document.getElementById("cart-fab-sum");
  var cartCount = document.getElementById("cart-count");
  var cartItems = {};
  var CART_KEY = "tortelie-cart";

  try {
    var savedCart = JSON.parse(localStorage.getItem(CART_KEY) || "{}");
    if (savedCart && typeof savedCart === "object") cartItems = savedCart;
  } catch (e) { cartItems = {}; }

  // совместимость со старой корзиной: раньше порционность не хранилась отдельно
  Object.keys(cartItems).forEach(function (id) {
    var it = cartItems[id];
    if (typeof it.portion !== "boolean") {
      it.portion = !it.approx && !it.set;
    }
  });

  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cartItems)); } catch (e) {}
  }

  function cartTotal() {
    var sum = 0, count = 0, portions = 0, hasApprox = false;
    Object.keys(cartItems).forEach(function (id) {
      var q = cartItems[id];
      sum += q.price * q.qty;
      count += q.qty;
      if (q.approx) hasApprox = true;
      if (q.portion) portions += q.qty;
    });
    return { sum: sum, count: count, portions: portions, hasApprox: hasApprox };
  }

  function cartRender() {
    if (!cartList) return;
    cartList.innerHTML = "";
    var ids = Object.keys(cartItems);
    if (!ids.length) {
      var li = document.createElement("li");
      li.className = "cart-empty";
      li.textContent = "Пока пусто — добавьте десерты кнопкой «В корзину».";
      cartList.appendChild(li);
    }
    ids.forEach(function (id) {
      var item = cartItems[id];
      var li = document.createElement("li");
      li.innerHTML =
        '<span class="cart-name">' + item.name + "<small>" + (item.approx ? "от " : "") + item.price + " ₽ / шт</small></span>" +
        '<span class="cart-qty">' +
        '<button type="button" data-act="minus" data-id="' + id + '" aria-label="Убрать одну">−</button>' +
        "<b>" + item.qty + "</b>" +
        '<button type="button" data-act="plus" data-id="' + id + '" aria-label="Добавить одну">+</button>' +
        "</span>";
      cartList.appendChild(li);
    });

    var t = cartTotal();

    var cartMin = document.getElementById("cart-min");
    var cartSendBtn = document.getElementById("cart-send");
    if (cartMin) {
      if (t.portions > 0 && t.portions < 6) {
        cartMin.hidden = false;
        cartMin.textContent = "Порционные десерты — минимум 6 штук. Не хватает ещё " + (6 - t.portions) + " шт.";
      } else {
        cartMin.hidden = true;
        cartMin.textContent = "";
      }
    }
    if (cartSendBtn) {
      var blocked = t.portions > 0 && t.portions < 6;
      cartSendBtn.classList.toggle("is-blocked", blocked);
      cartSendBtn.setAttribute("aria-disabled", blocked ? "true" : "false");
    }

    if (cartSum) cartSum.textContent = (t.hasApprox ? "от " : "") + t.sum.toLocaleString("ru-RU") + " ₽";
    if (cartFabSum) cartFabSum.textContent = (t.hasApprox ? "от " : "") + t.sum.toLocaleString("ru-RU") + " ₽";
    if (cartCount) cartCount.textContent = String(t.count);
    if (cartFab) cartFab.hidden = t.count === 0;
    syncControls();
  }

  function flavorSlug(s) {
    return s.toLowerCase().replace(/[^a-zа-яё0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function ctlId(btn) {
    var card = btn.closest(".portion-card");
    if (!card) return null;
    var base = card.getAttribute("data-id");
    var flavor = btn.getAttribute("data-flavor");
    return flavor ? base + ":" + flavorSlug(flavor) : base;
  }

  function syncControls() {
    var buttons = document.querySelectorAll(".portion-card .portion-add, .portion-card .flavor-add");
    Array.prototype.forEach.call(buttons, function (btn) {
      var id = ctlId(btn);
      if (!id) return;
      var qty = cartItems[id] ? cartItems[id].qty : 0;
      var host = btn.parentNode;
      var stepper = host.querySelector('.qty-stepper[data-for="' + id + '"]');

      if (qty > 0) {
        btn.hidden = true;
        btn.classList.remove("is-added");
        btn.textContent = btn.getAttribute("data-flavor") ? "+ В корзину" : "В корзину";
        if (!stepper) {
          stepper = document.createElement("span");
          stepper.className = "qty-stepper";
          stepper.setAttribute("data-for", id);
          host.insertBefore(stepper, btn);
        }
        stepper.innerHTML =
          '<button type="button" data-act="minus" data-id="' + id + '" aria-label="Убрать одну">−</button>' +
          "<b>" + qty + "</b>" +
          '<button type="button" data-act="plus" data-id="' + id + '" aria-label="Добавить одну">+</button>';
      } else {
        btn.hidden = false;
        if (stepper) stepper.remove();
      }
    });
  }

  // кнопки «В корзину» в карточках каталога (цены «от», вес уточняется)
  document.addEventListener("click", function (e) {
    var addBtn = e.target.closest(".item-add");
    if (!addBtn) return;
    e.stopPropagation();
    e.preventDefault();

    var id = addBtn.getAttribute("data-id");
    var name = addBtn.getAttribute("data-name");
    var price = parseInt(addBtn.getAttribute("data-price"), 10) || 0;
    // пирожные из каталога — порционные: действует минимум 6 штук
    var isPortion = addBtn.getAttribute("data-portion") === "1";
    var isSet = addBtn.getAttribute("data-set") === "1";

    if (!cartItems[id]) {
      cartItems[id] = {
        name: name,
        price: price,
        qty: 0,
        portion: isPortion,
        set: isSet,
        approx: !isPortion && !isSet
      };
    }
    cartItems[id].qty += 1;
    saveCart();
    cartRender();

    var prev = addBtn.textContent;
    addBtn.textContent = "Добавлено";
    addBtn.classList.add("is-added");
    setTimeout(function () {
      addBtn.textContent = prev;
      addBtn.classList.remove("is-added");
    }, 1200);
  }, true);

  document.addEventListener("click", function (e) {
    var stepBtn = e.target.closest(".qty-stepper button");
    if (stepBtn) {
      var sid = stepBtn.getAttribute("data-id");
      if (!cartItems[sid]) return;
      if (stepBtn.getAttribute("data-act") === "plus") cartItems[sid].qty += 1;
      else {
        cartItems[sid].qty -= 1;
        if (cartItems[sid].qty <= 0) delete cartItems[sid];
      }
      saveCart();
      cartRender();
      return;
    }

    var btn = e.target.closest(".portion-add, .flavor-add");
    if (!btn) return;

    var card = btn.closest(".portion-card");
    if (!card) return;

    var id = ctlId(btn);
    var cardName = card.getAttribute("data-name");
    var price = parseInt(card.getAttribute("data-price"), 10);
    var flavor = btn.getAttribute("data-flavor");
    var name = flavor ? cardName + " · " + flavor : cardName;

    if (!cartItems[id]) cartItems[id] = { name: name, price: price, qty: 0 };
    cartItems[id].qty += 1;
    saveCart();
    cartRender();
  });

  syncControls();

  if (cartList) {
    cartList.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var id = b.getAttribute("data-id");
      if (!cartItems[id]) return;
      if (b.getAttribute("data-act") === "plus") cartItems[id].qty += 1;
      else {
        cartItems[id].qty -= 1;
        if (cartItems[id].qty <= 0) delete cartItems[id];
      }
      saveCart();
      cartRender();
    });
  }

  if (cartFab && cartDialog) {
    cartFab.addEventListener("click", function () {
      cartRender();
      if (typeof cartDialog.showModal === "function") cartDialog.showModal();
      else cartDialog.setAttribute("open", "");
    });
    var cartClose = document.getElementById("cart-close");
    if (cartClose) cartClose.addEventListener("click", function () { cartDialog.close(); });
    cartDialog.addEventListener("click", function (e) {
      if (e.target === cartDialog) cartDialog.close();
    });

    var cartClear = document.getElementById("cart-clear");
    if (cartClear) cartClear.addEventListener("click", function () {
      cartItems = {};
      saveCart();
      cartRender();
    });

    var cartSend = document.getElementById("cart-send");
    if (cartSend) cartSend.addEventListener("click", function () {
      var t = cartTotal();
      if (t.count === 0) {
        var errEl0 = document.getElementById("cart-min");
        if (errEl0) {
          errEl0.hidden = false;
          errEl0.textContent = "Корзина пуста — добавьте десерты или торт.";
          errEl0.classList.remove("is-pulse");
          void errEl0.offsetWidth;
          errEl0.classList.add("is-pulse");
          errEl0.scrollIntoView({ block: "center", behavior: "smooth" });
        }
        return;
      }
      if (t.portions > 0 && t.portions < 6) {
        var errEl = document.getElementById("cart-min");
        if (errEl) {
          errEl.hidden = false;
          errEl.textContent = "Порционные десерты — минимум 6 штук. Не хватает ещё " + (6 - t.portions) + " шт.";
          errEl.classList.remove("is-pulse");
          void errEl.offsetWidth;
          errEl.classList.add("is-pulse");
          errEl.scrollIntoView({ block: "center", behavior: "smooth" });
        }
        return;
      }
      var name = cartDialog.querySelector('[name="cart-name"]');
      var phone = cartDialog.querySelector('[name="cart-phone"]');
      var date = cartDialog.querySelector('[name="cart-date"]');
      var comment = cartDialog.querySelector('[name="cart-comment"]');

      if (phone) {
        phone.setCustomValidity("");
        if (phone.value.replace(/\D/g, "").length !== 11) phone.setCustomValidity("Введите номер полностью: +7 и 10 цифр");
      }
      if (name && !name.value.trim()) name.setCustomValidity("Как к вам обращаться?");
      else if (name) name.setCustomValidity("");

      if (date) {
        date.setCustomValidity("");
        var dval = date.value.trim();
        if (!dval) {
          date.setCustomValidity("Укажите дату — от неё зависит срок изготовления");
        } else {
          var dm = dval.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
          if (!dm) {
            date.setCustomValidity("Дата в формате дд.мм.гггг");
          } else {
            var dd = +dm[1], mm = +dm[2], yy = +dm[3];
            var dt = new Date(yy, mm - 1, dd);
            if (dt.getDate() !== dd || dt.getMonth() !== mm - 1 || dt.getFullYear() !== yy) {
              date.setCustomValidity("Такой даты нет — проверьте день и месяц");
            } else if (dt < new Date(new Date().toDateString())) {
              date.setCustomValidity("Дата уже прошла — выберите будущую");
            }
          }
        }
      }

      var consentCart = cartDialog.querySelector('[name="consent-cart"]');
      if (consentCart) {
        consentCart.setCustomValidity("");
        if (!consentCart.checked) {
          consentCart.setCustomValidity("Отметьте согласие на обработку данных");
          consentCart.reportValidity();
          return;
        }
      }

      if (name && !name.reportValidity()) return;
      if (phone && !phone.reportValidity()) return;
      if (date && !date.reportValidity()) return;

      var hasCakes = Object.keys(cartItems).some(function (id) { return cartItems[id].approx; });
      var lines = [hasCakes ? "Здравствуйте! Хочу заказать:" : "Здравствуйте! Хочу заказать порционные десерты:", ""];
      Object.keys(cartItems).forEach(function (id) {
        var i = cartItems[id];
        lines.push("• " + i.name + " — " + i.qty + " шт × " + (i.approx ? "от " : "") + i.price + " ₽");
      });
      lines.push("");
      lines.push("Итого" + (t.hasApprox ? " ориентировочно" : "") + ": " + t.count + " шт, " +
        (t.hasApprox ? "от " : "") + t.sum.toLocaleString("ru-RU") + " ₽");
      if (t.hasApprox) lines.push("Точную цену торта уточним после выбора веса и декора.");
      lines.push("Имя: " + (name ? name.value.trim() : ""));
      lines.push("Телефон: " + (phone ? phone.value.trim() : ""));
      if (date && date.value.trim()) lines.push("Дата: " + date.value.trim());
      if (comment && comment.value.trim()) lines.push("Комментарий: " + comment.value.trim());

      window.open("https://wa.me/79265560883?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener");
      cartDialog.close();
    });
  }

  cartRender();

})();

  // ---------- подсказка о ближайшей дате ----------
  (function () {
    var months = ["января", "февраля", "марта", "апреля", "мая", "июня",
      "июля", "августа", "сентября", "октября", "ноября", "декабря"];
    var hints = document.querySelectorAll("[data-date-hint]");
    if (!hints.length) return;

    var normal = new Date();
    normal.setDate(normal.getDate() + 3);
    var urgent = new Date();
    urgent.setDate(urgent.getDate() + 2);

    var fmt = function (d) { return d.getDate() + " " + months[d.getMonth()]; };
    var text = "Ближайшая дата — " + fmt(normal) + ". Срочно — " + fmt(urgent) + ", по согласованию.";

    Array.prototype.forEach.call(hints, function (el) { el.textContent = text; });
  })();

  // ---------- калькулятор веса и цены ----------
  (function () {
    var guests = document.getElementById("calc-guests");
    var type = document.getElementById("calc-type");
    var decor = document.getElementById("calc-decor");
    var out = document.getElementById("calc-out");
    var order = document.getElementById("calc-order");
    if (!guests || !type || !out) return;

    var RATES = { biscuit: 3000, mousse: 4000 };
    var MIN = { biscuit: 1.5, mousse: 1 };

    function ceilTo(value, step) {
      return Math.ceil(value / step) * step;
    }

    function calc() {
      var n = parseInt(guests.value, 10);
      if (!n || n < 2) n = 2;
      if (n > 120) n = 120;

      var kind = type.value;
      var weight = ceilTo(n * 0.2, 0.5);
      if (weight < MIN[kind]) weight = MIN[kind];

      var price = weight * RATES[kind];
      if (decor.checked) price += 500;

      weight = Math.round(weight * 10) / 10;
      var wText = String(weight).replace(".", ",");

      out.textContent = "≈ " + wText + " кг · от " + price.toLocaleString("ru-RU") + " ₽";

      var kindText = kind === "mousse" ? "муссовый" : "бисквитный";
      var text = "Здравствуйте! Хочу заказать " + kindText + " торт примерно на " + n +
        " гостей (~" + wText + " кг)" + (decor.checked ? ", с декором" : "") + ". Подскажите, что подойдёт?";
      if (order) order.href = "https://wa.me/79265560883?text=" + encodeURIComponent(text);
    }

    guests.addEventListener("input", calc);
    type.addEventListener("change", calc);
    decor.addEventListener("change", calc);
    calc();
  })();

  // ---------- cookie-баннер ----------
  (function () {
    var bar = document.getElementById("cookie");
    var ok = document.getElementById("cookie-ok");
    if (!bar || !ok) return;
    var KEY = "tortelier-cookie";
    var seen = null;
    try { seen = localStorage.getItem(KEY); } catch (e) {}
    if (!seen) bar.hidden = false;
    ok.addEventListener("click", function () {
      bar.hidden = true;
      try { localStorage.setItem(KEY, "1"); } catch (e) {}
    });
  })();
