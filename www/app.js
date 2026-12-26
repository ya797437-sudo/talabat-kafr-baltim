(() => {
  const STORAGE_KEY = "talabat_kafr_baltim_db_v1";

  const STATUS_META = {
    new: { label: "جديد - بانتظار التأكيد", short: "تم الاستلام", step: 0, badge: "new" },
    preparing: { label: "قيد التحضير بالمطعم", short: "قيد التحضير", step: 1, badge: "preparing" },
    on_the_way: { label: "في الطريق مع المندوب", short: "مع المندوب", step: 2, badge: "on_the_way" },
    delivered: { label: "تم التوصيل بنجاح", short: "تم التوصيل", step: 3, badge: "delivered" },
    cancelled: { label: "ملغي", short: "ملغي", step: -1, badge: "cancelled" }
  };

  const IMAGE_PRESETS = [
    { label: "مشويات وكباب", url: "./assets/grills.jpg" },
    { label: "بروستد وكرسبي", url: "./assets/fried.jpg" },
    { label: "شاورما وسوري", url: "./assets/shawarma.jpg" },
    { label: "سوبرماركت وطازج", url: "./assets/grocery.jpg" },
    { label: "حلويات وكافيه", url: "./assets/desserts.jpg" },
    { label: "أكلات شعبية", url: "./assets/oriental.jpg" },
    { label: "بطاطس وعصائر", url: "./assets/fries.jpg" },
    { label: "بانر مشكل", url: "./assets/hero.jpg" }
  ];

  const clone = (obj) => JSON.parse(JSON.stringify(obj));

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.stores && parsed.zones && parsed.orders) return parsed;
      }
    } catch (_) {
      // Fallback to seed if storage unavailable or corrupted
    }
    return clone(window.TALABAT_SEED);
  }

  let db = loadDB();

  const state = {
    view: "customer",
    adminTab: "overview",
    adminUnlocked: !db.settings.pinProtected,
    selectedZoneId: db.zones[0]?.id || "",
    selectedCityFilter: "all",
    selectedCategory: "all",
    searchQuery: "",
    onlyOpen: false,
    sortBy: "popular",
    activeDriverId: db.drivers[0]?.id || "",
    cart: {
      storeId: null,
      items: [] // { id, name, price, qty }
    },
    checkout: {
      customerName: "",
      customerPhone: "",
      address: "",
      notes: "",
      paymentMethod: "كاش عند الاستلام",
      promoCode: "",
      promoApplied: null
    },
    orderFilterStatus: "all",
    orderFilterCity: "all",
    orderSearch: ""
  };

  function saveDB() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (_) {
      // Ignore quota errors
    }
    if (window.TalabatCloud?.isCloudEnabled()) {
      window.TalabatCloud.pushSnapshot(db);
    }
  }

  function esc(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function money(num) {
    const n = Number(num || 0);
    return `${n.toLocaleString("en-US", { maximumFractionDigits: 2 })} ج.م`;
  }

  function getZone(id = state.selectedZoneId) {
    return db.zones.find((z) => z.id === id) || db.zones[0];
  }

  function getStore(id) {
    return db.stores.find((s) => s.id === id);
  }

  function getDriver(id) {
    return db.drivers.find((d) => d.id === id);
  }

  function timeAgo(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "الآن";
    }
  }

  function showToast(msg, type = "default") {
    const stack = document.getElementById("toastStack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(-6px)";
      el.style.transition = "all 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  function cartQtyTotal() {
    return state.cart.items.reduce((sum, i) => sum + i.qty, 0);
  }

  function calcCartTotals() {
    const subtotal = state.cart.items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const zone = getZone();
    const deliveryFee = subtotal > 0 ? Number(zone?.fee ?? 15) : 0;
    let discount = 0;
    let promoError = "";

    const code = (state.checkout.promoApplied || "").trim().toUpperCase();
    if (code && subtotal > 0) {
      const promo = db.promos.find((p) => p.code.toUpperCase() === code && p.active);
      if (!promo) {
        promoError = "الكود غير صالح أو متوقف";
      } else if (subtotal < Number(promo.minOrder || 0)) {
        promoError = `الحد الأدنى لتفعيل ${promo.code} هو ${money(promo.minOrder)}`;
      } else if (promo.type === "percent") {
        discount = Math.round((subtotal * Number(promo.value)) / 100);
      } else if (promo.type === "fixed") {
        discount = Math.min(subtotal, Number(promo.value));
      } else if (promo.type === "delivery") {
        discount = deliveryFee;
      }
    }

    const total = Math.max(0, subtotal + deliveryFee - discount);
    return { subtotal, deliveryFee, discount, total, promoError, zone };
  }

  function syncChrome() {
    const zone = getZone();
    document.getElementById("headerBrandName").textContent = db.settings.brandName;
    document.getElementById("headerBrandSub").textContent = db.settings.tagline;
    document.getElementById("footerBrandName").textContent = db.settings.brandName;
    document.getElementById("footerSupportPhone").textContent = `خدمة العملاء: ${db.settings.supportPhone}`;
    document.getElementById("currentZoneLabel").textContent = zone ? `${zone.city} - ${zone.name}` : "اختر المنطقة";
    document.title = `${db.settings.brandName} | توصيل طعام وسوبرماركت وصيدليات`;

    const qty = cartQtyTotal();
    const totals = calcCartTotals();
    document.getElementById("headerCartCount").textContent = String(qty);

    const floating = document.getElementById("floatingCartBar");
    if (qty > 0 && (state.view === "customer" || state.view === "orders")) {
      floating.classList.remove("hidden");
      document.getElementById("floatingCartQty").textContent = String(qty);
      document.getElementById("floatingCartTotal").textContent = money(totals.total);
    } else {
      floating.classList.add("hidden");
    }

    const activeCount = db.orders.filter((o) => ["new", "preparing", "on_the_way"].includes(o.status)).length;
    const badge = document.getElementById("activeOrdersBadge");
    if (activeCount > 0) {
      badge.classList.remove("hidden");
      badge.textContent = String(activeCount);
    } else {
      badge.classList.add("hidden");
    }

    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === state.view);
    });
  }

  // Modal helpers
  function openModal(title, html, narrow = false) {
    const overlay = document.getElementById("modalOverlay");
    const card = document.getElementById("modalCard");
    card.classList.toggle("modal-narrow", narrow);
    document.getElementById("modalTitle").textContent = title;
    document.getElementById("modalBody").innerHTML = html;
    overlay.classList.remove("hidden");
    overlay.setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    const overlay = document.getElementById("modalOverlay");
    overlay.classList.add("hidden");
    overlay.setAttribute("aria-hidden", "true");
  }

  function openCart() {
    renderCartDrawer();
    const overlay = document.getElementById("cartOverlay");
    overlay.classList.remove("hidden");
    overlay.setAttribute("aria-hidden", "false");
  }

  function closeCart() {
    const overlay = document.getElementById("cartOverlay");
    overlay.classList.add("hidden");
    overlay.setAttribute("aria-hidden", "true");
  }

  // Cart actions
  function addToCart(storeId, itemId) {
    const store = getStore(storeId);
    if (!store) return;
    if (!store.isOpen) {
      showToast("المتجر مغلق حالياً، جرّب مطعم آخر مفتوح", "error");
      return;
    }
    const item = store.items.find((i) => i.id === itemId);
    if (!item || !item.available) {
      showToast("هذا الصنف غير متاح حالياً", "error");
      return;
    }

    if (state.cart.storeId && state.cart.storeId !== storeId && state.cart.items.length > 0) {
      const prevStore = getStore(state.cart.storeId);
      const ok = confirm(`سلتك بها طلبات من "${prevStore?.name || "متجر آخر"}". هل تريد تفريغ السلة وبدء طلب جديد من "${store.name}"؟`);
      if (!ok) return;
      state.cart = { storeId, items: [] };
      state.checkout.promoApplied = null;
    }

    state.cart.storeId = storeId;
    const existing = state.cart.items.find((i) => i.id === itemId);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.items.push({ id: item.id, name: item.name, price: Number(item.price), qty: 1 });
    }
    syncChrome();
    showToast(`تمت إضافة "${item.name}" للسلة`, "success");
  }

  function changeCartQty(itemId, delta) {
    const idx = state.cart.items.findIndex((i) => i.id === itemId);
    if (idx === -1) return;
    state.cart.items[idx].qty += delta;
    if (state.cart.items[idx].qty <= 0) {
      state.cart.items.splice(idx, 1);
    }
    if (state.cart.items.length === 0) {
      state.cart.storeId = null;
      state.checkout.promoApplied = null;
    }
    syncChrome();
  }

  function getItemQtyInCart(storeId, itemId) {
    if (state.cart.storeId !== storeId) return 0;
    const found = state.cart.items.find((i) => i.id === itemId);
    return found ? found.qty : 0;
  }

  // ---------- VIEWS ----------
  function render() {
    syncChrome();
    const main = document.getElementById("mainContent");
    if (state.view === "customer") {
      renderCustomerView(main);
    } else if (state.view === "orders") {
      renderOrdersView(main);
    } else if (state.view === "admin") {
      renderAdminView(main);
    } else if (state.view === "driver") {
      renderDriverView(main);
    }
  }

  // 1) CUSTOMER HOME VIEW
  function renderCustomerView(container) {
    const activePromos = db.promos.filter((p) => p.active);
    const q = state.searchQuery.trim().toLowerCase();

    let filtered = db.stores.filter((store) => {
      if (state.selectedCityFilter !== "all" && !store.cities.includes(state.selectedCityFilter)) return false;
      if (state.selectedCategory !== "all" && store.category !== state.selectedCategory) return false;
      if (state.onlyOpen && !store.isOpen) return false;
      if (q) {
        const hay = `${store.name} ${store.description} ${store.area} ${store.cities.join(" ")} ${store.items.map((i) => i.name).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sortBy === "rating") filtered.sort((a, b) => b.rating - a.rating);
    else if (state.sortBy === "fee") filtered.sort((a, b) => a.deliveryFee - b.deliveryFee);
    else filtered.sort((a, b) => (b.isOpen - a.isOpen) || (b.reviews - a.reviews));

    container.innerHTML = `
      <div class="container">
        <section class="hero-banner">
          <img class="hero-bg" src="./assets/hero.jpg" alt="تشكيلة أكلات كفر الشيخ وبلطيم" />
          <div class="hero-gradient"></div>
          <div class="hero-content">
            <span class="hero-tag">تغطية كاملة: كفر الشيخ • مدينة بلطيم • مصيف بلطيم</span>
            <h1>${esc(db.settings.heroTitle)}</h1>
            <p>${esc(db.settings.heroSubtitle)}</p>
            <div class="hero-search-row">
              <div class="hero-search-box">
                <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input type="search" id="heroSearchInput" placeholder="ابحث عن مطعم أو أكلة (مثال: كفتة، شاورما، بروستد، كنافة)..." value="${esc(state.searchQuery)}" />
              </div>
              <button type="button" class="btn btn-primary" id="heroZoneBtn">تغيير المنطقة</button>
            </div>
          </div>
        </section>

        ${activePromos.length ? `
          <section class="promo-strip" aria-label="العروض والكوبونات">
            ${activePromos.slice(0, 3).map((p) => `
              <div class="promo-card">
                <div>
                  <strong>${esc(p.code)}</strong>
                  <span>${esc(p.label)}</span>
                </div>
                <button type="button" class="promo-code-btn" data-copy-promo="${esc(p.code)}">تفعيل الكود</button>
              </div>
            `).join("")}
          </section>
        ` : ""}

        <section>
          <div class="city-pills-row">
            <div>
              <h2 class="section-title">الأقسام</h2>
              <p class="section-subtitle">كل اللي تحتاجه من أكل ومقاضي وحلويات في مكان واحد</p>
            </div>
          </div>
          <div class="categories-grid">
            ${db.categories.map((cat) => `
              <button type="button" class="category-card ${state.selectedCategory === cat.id ? "active" : ""}" data-cat="${esc(cat.id)}">
                <div class="category-thumb">
                  <img src="${esc(cat.image)}" alt="${esc(cat.name)}" loading="lazy" />
                </div>
                <span>${esc(cat.name)}</span>
              </button>
            `).join("")}
          </div>
        </section>

        <section>
          <div class="city-pills-row">
            <div>
              <h2 class="section-title">المطاعم والمتاجر (${filtered.length})</h2>
              <p class="section-subtitle">توصيل سريع إلى: ${esc(getZone()?.city || "")} - ${esc(getZone()?.name || "")}</p>
            </div>
            <div class="filter-pills">
              <button type="button" class="filter-pill ${state.selectedCityFilter === "all" ? "active" : ""}" data-city="all">كل المدن</button>
              <button type="button" class="filter-pill ${state.selectedCityFilter === "كفر الشيخ" ? "active" : ""}" data-city="كفر الشيخ">كفر الشيخ</button>
              <button type="button" class="filter-pill ${state.selectedCityFilter === "بلطيم" ? "active" : ""}" data-city="بلطيم">بلطيم والمصيف</button>
              <button type="button" class="filter-pill ${state.onlyOpen ? "active" : ""}" id="toggleOpenOnlyBtn">المفتوح الآن</button>
              <select class="select" id="storeSortSelect" style="width:auto;padding:6px 10px;border-radius:999px;font-size:0.8rem;font-weight:700;">
                <option value="popular" ${state.sortBy === "popular" ? "selected" : ""}>الأكثر طلباً</option>
                <option value="rating" ${state.sortBy === "rating" ? "selected" : ""}>الأعلى تقييماً</option>
                <option value="fee" ${state.sortBy === "fee" ? "selected" : ""}>الأقل توصيلاً</option>
              </select>
            </div>
          </div>

          ${filtered.length === 0 ? `
            <div class="empty-state">
              <h3>مفيش نتائج مطابقة حالياً</h3>
              <p>جرّب تغيير البحث أو اختيار مدينة أو قسم تاني.</p>
              <button type="button" class="btn btn-primary" id="resetFiltersBtn">عرض كل المطاعم</button>
            </div>
          ` : `
            <div class="stores-grid">
              ${filtered.map((s) => `
                <button type="button" class="store-card ${s.isOpen ? "" : "closed"}" data-open-store="${esc(s.id)}">
                  <div class="store-cover">
                    <img src="${esc(s.image)}" alt="${esc(s.name)}" loading="lazy" />
                    <div class="store-badges">
                      <span class="status-chip ${s.isOpen ? "open" : "closed"}">${s.isOpen ? "مفتوح الآن" : "مغلق مؤقتاً"}</span>
                      ${s.promoText ? `<span class="status-chip promo">${esc(s.promoText)}</span>` : ""}
                    </div>
                    <span class="store-eta">${esc(s.eta)}</span>
                  </div>
                  <div class="store-body">
                    <div class="store-top-row">
                      <h3 class="store-name">${esc(s.name)}</h3>
                      <span class="rating-badge">★ ${esc(s.rating)} (${esc(s.reviews)})</span>
                    </div>
                    <p class="store-desc">${esc(s.description)}</p>
                    <div class="store-meta-row">
                      <span>توصيل: ${money(getZone()?.fee ?? s.deliveryFee)} • أدنى ${money(s.minOrder)}</span>
                      <span class="city-tag">${esc(s.cities.join(" / "))}</span>
                    </div>
                  </div>
                </button>
              `).join("")}
            </div>
          `}
        </section>
      </div>
    `;

    const searchInput = document.getElementById("heroSearchInput");
    searchInput?.addEventListener("input", (e) => {
      const pos = e.target.selectionStart;
      state.searchQuery = e.target.value;
      renderCustomerView(container);
      const next = document.getElementById("heroSearchInput");
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });

    document.getElementById("heroZoneBtn")?.addEventListener("click", openZoneModal);
    document.getElementById("toggleOpenOnlyBtn")?.addEventListener("click", () => {
      state.onlyOpen = !state.onlyOpen;
      renderCustomerView(container);
    });
    document.getElementById("storeSortSelect")?.addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      renderCustomerView(container);
    });
    document.getElementById("resetFiltersBtn")?.addEventListener("click", () => {
      state.selectedCityFilter = "all";
      state.selectedCategory = "all";
      state.searchQuery = "";
      state.onlyOpen = false;
      renderCustomerView(container);
    });

    container.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedCategory = btn.dataset.cat;
        renderCustomerView(container);
      });
    });

    container.querySelectorAll("[data-city]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedCityFilter = btn.dataset.city;
        renderCustomerView(container);
      });
    });

    container.querySelectorAll("[data-copy-promo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.dataset.copyPromo;
        state.checkout.promoCode = code;
        state.checkout.promoApplied = code;
        navigator.clipboard?.writeText(code).catch(() => {});
        showToast(`تم تجهيز كود الخصم ${code} لسلتك!`, "success");
      });
    });

    container.querySelectorAll("[data-open-store]").forEach((btn) => {
      btn.addEventListener("click", () => openStoreMenuModal(btn.dataset.openStore));
    });
  }

  function openZoneModal() {
    const cities = [...new Set(db.zones.map((z) => z.city))];
    const html = `
      <p style="margin-top:0;font-size:0.88rem;color:var(--ink-secondary)">اختر منطقتك لحساب رسوم التوصيل ووقت الوصول تلقائياً (يمكنك تعديل الأسعار والمناطق من لوحة الإدارة).</p>
      ${cities.map((city) => `
        <h3 class="zone-group-title">${esc(city)}</h3>
        <div class="zone-list">
          ${db.zones.filter((z) => z.city === city).map((z) => `
            <button type="button" class="zone-choice ${state.selectedZoneId === z.id ? "active" : ""}" data-pick-zone="${esc(z.id)}">
              <strong>${esc(z.name)}</strong>
              <small>توصيل ${money(z.fee)} • ${esc(z.eta)}</small>
            </button>
          `).join("")}
        </div>
      `).join("")}
    `;
    openModal("اختر منطقة التوصيل", html);
    document.getElementById("modalBody").querySelectorAll("[data-pick-zone]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedZoneId = btn.dataset.pickZone;
        const z = getZone();
        state.selectedCityFilter = z?.city || "all";
        closeModal();
        showToast(`تم تحديد المنطقة: ${z.city} - ${z.name}`, "success");
        render();
      });
    });
  }

  function openStoreMenuModal(storeId) {
    const store = getStore(storeId);
    if (!store) return;

    const buildBody = () => `
      <div class="menu-store-hero">
        <img src="${esc(store.image)}" alt="${esc(store.name)}" />
        <div class="menu-store-hero-info">
          <h3>${esc(store.name)}</h3>
          <p>${esc(store.area)} • ★ ${esc(store.rating)} • توصيل ${money(getZone()?.fee ?? store.deliveryFee)} • ${esc(store.eta)}</p>
        </div>
      </div>
      ${!store.isOpen ? `<div class="cart-store-banner" style="background:var(--danger-soft);border-color:#fecaca;color:var(--danger)">هذا المتجر مغلق مؤقتاً من لوحة الإدارة</div>` : ""}
      <div class="menu-items-list">
        ${store.items.length === 0 ? `<div class="empty-state"><p>لم تتم إضافة أصناف لهذا المطعم بعد.</p></div>` : store.items.map((item) => {
          const qty = getItemQtyInCart(store.id, item.id);
          return `
            <div class="menu-item-row">
              <div class="menu-item-info">
                <h4>${esc(item.name)}</h4>
                <p>${esc(item.desc || "")}</p>
                <span class="menu-item-price">${money(item.price)}</span>
              </div>
              <div>
                ${!item.available ? `<span class="order-badge cancelled">غير متاح</span>` : qty > 0 ? `
                  <div class="qty-control">
                    <button type="button" class="qty-btn minus" data-menu-dec="${esc(item.id)}">−</button>
                    <span class="qty-value">${qty}</span>
                    <button type="button" class="qty-btn" data-menu-inc="${esc(item.id)}">+</button>
                  </div>
                ` : `
                  <button type="button" class="btn btn-primary btn-sm" data-menu-add="${esc(item.id)}" ${!store.isOpen ? "disabled" : ""}>+ أضف</button>
                `}
              </div>
            </div>
          `;
        }).join("")}
      </div>
      ${state.cart.storeId === store.id && cartQtyTotal() > 0 ? `
        <div style="margin-top:16px">
          <button type="button" class="btn btn-dark btn-block" id="goToCartFromMenu">عرض السلة (${cartQtyTotal()}) • ${money(calcCartTotals().total)}</button>
        </div>
      ` : ""}
    `;

    openModal(`قائمة الطعام - ${store.name}`, buildBody());

    const bind = () => {
      const root = document.getElementById("modalBody");
      root.querySelectorAll("[data-menu-add]").forEach((b) => {
        b.addEventListener("click", () => {
          addToCart(store.id, b.dataset.menuAdd);
          root.innerHTML = buildBody();
          bind();
        });
      });
      root.querySelectorAll("[data-menu-inc]").forEach((b) => {
        b.addEventListener("click", () => {
          changeCartQty(b.dataset.menuInc, 1);
          root.innerHTML = buildBody();
          bind();
        });
      });
      root.querySelectorAll("[data-menu-dec]").forEach((b) => {
        b.addEventListener("click", () => {
          changeCartQty(b.dataset.menuDec, -1);
          root.innerHTML = buildBody();
          bind();
        });
      });
      document.getElementById("goToCartFromMenu")?.addEventListener("click", () => {
        closeModal();
        openCart();
      });
    };
    bind();
  }

  // CART & CHECKOUT DRAWER
  function renderCartDrawer() {
    const body = document.getElementById("cartDrawerBody");
    const store = getStore(state.cart.storeId);
    if (!state.cart.items.length || !store) {
      body.innerHTML = `
        <div class="empty-state" style="margin-top:30px">
          <h3>سلتك فاضية حالياً</h3>
          <p>تصفح مطاعم كفر الشيخ وبلطيم وأضف وجباتك المفضلة.</p>
          <button type="button" class="btn btn-primary" id="cartExploreBtn">تصفح المطاعم</button>
        </div>
      `;
      document.getElementById("cartExploreBtn")?.addEventListener("click", () => {
        closeCart();
        state.view = "customer";
        render();
      });
      return;
    }

    const { subtotal, deliveryFee, discount, total, promoError, zone } = calcCartTotals();
    const payments = ["كاش عند الاستلام", "فودافون كاش", "إنستاباي (InstaPay)", "بطاقة بنكية"];

    body.innerHTML = `
      <div class="cart-store-banner">
        <span>طلب من: ${esc(store.name)}</span>
        <button type="button" class="btn btn-sm btn-outline" id="clearCartBtn">تفريغ</button>
      </div>

      <div class="cart-list">
        ${state.cart.items.map((item) => `
          <div class="cart-row">
            <div>
              <strong>${esc(item.name)}</strong>
              <small>${money(item.price)} × ${item.qty} = ${money(item.price * item.qty)}</small>
            </div>
            <div class="qty-control">
              <button type="button" class="qty-btn minus" data-cart-dec="${esc(item.id)}">−</button>
              <span class="qty-value">${item.qty}</span>
              <button type="button" class="qty-btn" data-cart-inc="${esc(item.id)}">+</button>
            </div>
          </div>
        `).join("")}
      </div>

      <div class="form-field">
        <label for="couponInput">كوبون الخصم (جرّب KF15 أو BALTIM20 أو FREE50)</label>
        <div class="coupon-row">
          <input class="input" id="couponInput" placeholder="أدخل كود الخصم" value="${esc(state.checkout.promoCode)}" />
          <button type="button" class="btn btn-outline" id="applyCouponBtn">تطبيق</button>
        </div>
        ${promoError ? `<small style="color:var(--danger);font-weight:700">${esc(promoError)}</small>` : ""}
        ${discount > 0 ? `<small style="color:var(--success);font-weight:700">تم تطبيق خصم ${money(discount)} بنجاح ✓</small>` : ""}
      </div>

      <div class="summary-box">
        <div class="summary-line"><span>إجمالي الأصناف</span><strong>${money(subtotal)}</strong></div>
        <div class="summary-line"><span>رسوم التوصيل (${esc(zone?.name || "")})</span><strong>${money(deliveryFee)}</strong></div>
        ${discount > 0 ? `<div class="summary-line discount"><span>الخصم (${esc(state.checkout.promoApplied)})</span><strong>- ${money(discount)}</strong></div>` : ""}
        <div class="summary-line total"><span>الإجمالي المطلوب</span><span>${money(total)}</span></div>
      </div>

      <form id="checkoutForm">
        <div class="form-field">
          <label for="ckZone">منطقة التوصيل</label>
          <select class="select" id="ckZone">
            ${db.zones.map((z) => `<option value="${esc(z.id)}" ${z.id === state.selectedZoneId ? "selected" : ""}>${esc(z.city)} - ${esc(z.name)} (${money(z.fee)})</option>`).join("")}
          </select>
        </div>
        <div class="form-grid">
          <div class="form-field">
            <label for="ckName">الاسم بالكامل</label>
            <input class="input" id="ckName" required placeholder="مثال: محمد أحمد" value="${esc(state.checkout.customerName)}" />
          </div>
          <div class="form-field">
            <label for="ckPhone">رقم الموبايل</label>
            <input class="input" id="ckPhone" required placeholder="010XXXXXXXX" value="${esc(state.checkout.customerPhone)}" />
          </div>
        </div>
        <div class="form-field">
          <label for="ckAddress">العنوان بالتفصيل</label>
          <input class="input" id="ckAddress" required placeholder="اسم الشارع، رقم العمارة، الشقة أو الشاليه" value="${esc(state.checkout.address)}" />
        </div>
        <div class="form-field">
          <label>طريقة الدفع</label>
          <div class="payment-grid">
            ${payments.map((pm) => `
              <button type="button" class="payment-option ${state.checkout.paymentMethod === pm ? "active" : ""}" data-payment="${esc(pm)}">${esc(pm)}</button>
            `).join("")}
          </div>
        </div>
        <div class="form-field">
          <label for="ckNotes">ملاحظات للمطعم أو المندوب (اختياري)</label>
          <input class="input" id="ckNotes" placeholder="مثال: بدون بصل / اتصل عند البوابة" value="${esc(state.checkout.notes)}" />
        </div>
        <button type="submit" class="btn btn-primary btn-block" style="padding:13px;font-size:0.96rem">تأكيد الطلب الآن • ${money(total)}</button>
      </form>
    `;

    document.getElementById("clearCartBtn")?.addEventListener("click", () => {
      state.cart = { storeId: null, items: [] };
      state.checkout.promoApplied = null;
      syncChrome();
      renderCartDrawer();
    });
    body.querySelectorAll("[data-cart-inc]").forEach((b) => b.addEventListener("click", () => {
      changeCartQty(b.dataset.cartInc, 1);
      renderCartDrawer();
    }));
    body.querySelectorAll("[data-cart-dec]").forEach((b) => b.addEventListener("click", () => {
      changeCartQty(b.dataset.cartDec, -1);
      renderCartDrawer();
    }));
    document.getElementById("applyCouponBtn")?.addEventListener("click", () => {
      const code = document.getElementById("couponInput").value.trim().toUpperCase();
      state.checkout.promoCode = code;
      state.checkout.promoApplied = code || null;
      renderCartDrawer();
    });
    document.getElementById("ckZone")?.addEventListener("change", (e) => {
      state.selectedZoneId = e.target.value;
      syncChrome();
      renderCartDrawer();
    });
    body.querySelectorAll("[data-payment]").forEach((b) => {
      b.addEventListener("click", () => {
        state.checkout.paymentMethod = b.dataset.payment;
        renderCartDrawer();
      });
    });

    ["ckName", "ckPhone", "ckAddress", "ckNotes"].forEach((id) => {
      const el = document.getElementById(id);
      const map = { ckName: "customerName", ckPhone: "customerPhone", ckAddress: "address", ckNotes: "notes" };
      el?.addEventListener("input", (e) => { state.checkout[map[id]] = e.target.value; });
    });

    document.getElementById("checkoutForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const phone = state.checkout.customerPhone.trim();
      if (!/^01[0125]\d{8}$/.test(phone)) {
        showToast("اكتب رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01)", "error");
        return;
      }
      if (subtotal < Number(store.minOrder || 0)) {
        showToast(`الحد الأدنى للطلب من ${store.name} هو ${money(store.minOrder)}`, "error");
        return;
      }

      const nextNum = 1045 + db.orders.length;
      const newOrder = {
        id: `TK-${nextNum}`,
        createdAt: new Date().toISOString(),
        storeId: store.id,
        storeName: store.name,
        customerName: state.checkout.customerName.trim(),
        customerPhone: phone,
        city: zone.city,
        zoneName: zone.name,
        address: state.checkout.address.trim(),
        paymentMethod: state.checkout.paymentMethod,
        notes: state.checkout.notes.trim(),
        items: clone(state.cart.items),
        subtotal,
        deliveryFee,
        discount,
        promoCode: discount > 0 ? (state.checkout.promoApplied || "") : "",
        total,
        commissionRate: Number(store.commission ?? db.settings.defaultCommission ?? 12),
        status: "new",
        driverId: ""
      };
      db.orders.unshift(newOrder);
      saveDB();

      state.cart = { storeId: null, items: [] };
      state.checkout.promoApplied = null;
      state.checkout.promoCode = "";
      state.checkout.notes = "";
      closeCart();
      state.view = "orders";
      render();
      showToast(`تم تأكيد طلبك رقم ${newOrder.id} بنجاح!`, "success");
    });
  }

  // 2) MY ORDERS & LIVE TRACKING
  function renderOrdersView(container) {
    const steps = ["تم الاستلام", "قيد التحضير", "مع المندوب", "تم التوصيل"];
    container.innerHTML = `
      <div class="container">
        <div class="city-pills-row">
          <div>
            <h1 class="section-title">طلباتي وتتبع التوصيل</h1>
            <p class="section-subtitle">تابع حالة طلبك لحظياً — أي تحديث من الإدارة أو المندوب يظهر هنا فوراً.</p>
          </div>
          <button type="button" class="btn btn-primary" id="newOrderBtn">+ طلب جديد</button>
        </div>

        ${db.orders.length === 0 ? `
          <div class="empty-state">
            <h3>لسه مفيش طلبات مسجلة</h3>
            <p>ابدأ أول طلب ليك من مطاعم كفر الشيخ أو بلطيم.</p>
          </div>
        ` : `
          <div class="orders-stack">
            ${db.orders.map((o) => {
              const meta = STATUS_META[o.status] || STATUS_META.new;
              const driver = getDriver(o.driverId);
              return `
                <article class="order-card">
                  <div class="order-card-head">
                    <div>
                      <strong style="font-size:1.05rem">${esc(o.id)} — ${esc(o.storeName)}</strong>
                      <div style="font-size:0.8rem;color:var(--ink-muted);margin-top:2px">
                        ${esc(o.city)} • ${esc(o.zoneName)} • الساعة ${esc(timeAgo(o.createdAt))} • ${esc(o.paymentMethod)}
                      </div>
                    </div>
                    <span class="order-badge ${meta.badge}">${esc(meta.label)}</span>
                  </div>

                  ${o.status !== "cancelled" ? `
                    <div class="tracking-steps">
                      ${steps.map((lbl, i) => `
                        <div class="tracking-step ${i < meta.step ? "done" : i === meta.step ? "current" : ""}">${esc(lbl)}</div>
                      `).join("")}
                    </div>
                  ` : ""}

                  <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:center;font-size:0.85rem">
                    <div>
                      <strong>الأصناف:</strong> ${esc(o.items.map((i) => `${i.name} (×${i.qty})`).join("، "))}
                      <div style="color:var(--ink-muted);margin-top:3px">العنوان: ${esc(o.address)}${o.notes ? ` • ملاحظة: ${esc(o.notes)}` : ""}</div>
                      ${driver ? `<div style="color:var(--success);font-weight:700;margin-top:4px">المندوب: ${esc(driver.name)} • ${esc(driver.phone)} (${esc(driver.vehicle)})</div>` : `<div style="color:var(--ink-muted);margin-top:4px">بانتظار تعيين مندوب من الإدارة</div>`}
                    </div>
                    <div style="text-align:left;min-width:140px">
                      <div style="font-size:1.1rem;font-weight:900;color:var(--brand-hover)">${money(o.total)}</div>
                      ${o.discount > 0 ? `<small style="color:var(--success);font-weight:700">وفّرت ${money(o.discount)}</small>` : ""}
                      <div style="margin-top:8px;display:flex;gap:6px;justify-content:flex-end">
                        ${o.status === "new" ? `<button type="button" class="btn btn-danger btn-sm" data-cancel-order="${esc(o.id)}">إلغاء الطلب</button>` : ""}
                        <button type="button" class="btn btn-outline btn-sm" data-reorder="${esc(o.id)}">إعادة الطلب</button>
                      </div>
                    </div>
                  </div>
                </article>
              `;
            }).join("")}
          </div>
        `}
      </div>
    `;

    document.getElementById("newOrderBtn")?.addEventListener("click", () => {
      state.view = "customer";
      render();
    });
    container.querySelectorAll("[data-cancel-order]").forEach((b) => {
      b.addEventListener("click", () => {
        const order = db.orders.find((o) => o.id === b.dataset.cancelOrder);
        if (!order) return;
        if (!confirm(`هل أنت متأكد من إلغاء الطلب ${order.id}؟`)) return;
        order.status = "cancelled";
        saveDB();
        showToast(`تم إلغاء الطلب ${order.id}`, "default");
        render();
      });
    });
    container.querySelectorAll("[data-reorder]").forEach((b) => {
      b.addEventListener("click", () => {
        const order = db.orders.find((o) => o.id === b.dataset.reorder);
        const store = order && getStore(order.storeId);
        if (!order || !store) {
          showToast("المتجر غير متاح حالياً", "error");
          return;
        }
        state.cart = { storeId: store.id, items: clone(order.items) };
        state.checkout.promoApplied = null;
        openCart();
      });
    });
  }

  // 3) OWNER ADMIN PANEL
  function renderAdminView(container) {
    if (db.settings.pinProtected && !state.adminUnlocked) {
      container.innerHTML = `
        <div class="container">
          <div class="pin-gate-card">
            <span class="brand-mark" style="margin:0 auto">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            </span>
            <h2>لوحة إدارة المالك</h2>
            <p>أدخل رمز المرور (PIN) للوصول لإدارة ${esc(db.settings.brandName)}.<br/><small>الرمز الافتراضي: 1234</small></p>
            <form id="pinUnlockForm">
              <input type="password" inputmode="numeric" class="input" id="adminPinInput" placeholder="••••" style="text-align:center;font-size:1.3rem;letter-spacing:0.4em;margin-bottom:12px" required />
              <button type="submit" class="btn btn-primary btn-block">دخول لوحة الإدارة</button>
            </form>
          </div>
        </div>
      `;
      document.getElementById("pinUnlockForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const val = document.getElementById("adminPinInput").value.trim();
        if (val === db.settings.adminPin) {
          state.adminUnlocked = true;
          render();
          showToast("أهلاً بك في لوحة الإدارة!", "success");
        } else {
          showToast("رمز المرور غير صحيح", "error");
        }
      });
      return;
    }

    const tabs = [
      { id: "overview", label: "نظرة عامة" },
      { id: "orders", label: "الطلبات المباشرة", count: db.orders.filter((o) => o.status === "new").length },
      { id: "stores", label: "المطاعم والقوائم", count: db.stores.length },
      { id: "drivers", label: "الكباتن والمناديب", count: db.drivers.length },
      { id: "zones", label: "المناطق ورسوم التوصيل", count: db.zones.length },
      { id: "promos", label: "الكوبونات والعروض", count: db.promos.length },
      { id: "settings", label: "الإعدادات والنسخ الاحتياطي" }
    ];

    let panelHtml = "";
    if (state.adminTab === "overview") panelHtml = buildAdminOverview();
    else if (state.adminTab === "orders") panelHtml = buildAdminOrders();
    else if (state.adminTab === "stores") panelHtml = buildAdminStores();
    else if (state.adminTab === "drivers") panelHtml = buildAdminDrivers();
    else if (state.adminTab === "zones") panelHtml = buildAdminZones();
    else if (state.adminTab === "promos") panelHtml = buildAdminPromos();
    else if (state.adminTab === "settings") panelHtml = buildAdminSettings();

    container.innerHTML = `
      <div class="container">
        <div class="admin-shell">
          <aside class="admin-sidebar">
            <div class="admin-sidebar-head">
              <strong>إدارة المالك</strong>
              <small>${esc(db.settings.brandName)}</small>
            </div>
            ${tabs.map((t) => `
              <button type="button" class="admin-nav-btn ${state.adminTab === t.id ? "active" : ""}" data-admin-tab="${t.id}">
                <span>${t.label}</span>
                ${t.count !== undefined ? `<span class="city-tag">${t.count}</span>` : ""}
              </button>
            `).join("")}
          </aside>
          <section class="admin-panel" id="adminPanelBody">
            ${panelHtml}
          </section>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.adminTab = btn.dataset.adminTab;
        renderAdminView(container);
      });
    });

    bindAdminPanelEvents(container);
  }

  function buildAdminOverview() {
    const validOrders = db.orders.filter((o) => o.status !== "cancelled");
    const totalRevenue = validOrders.reduce((s, o) => s + Number(o.total), 0);
    const totalCommission = validOrders.reduce((s, o) => s + (Number(o.subtotal) * Number(o.commissionRate || 12)) / 100, 0);
    const activeOrders = db.orders.filter((o) => ["new", "preparing", "on_the_way"].includes(o.status)).length;
    const onlineDrivers = db.drivers.filter((d) => d.online).length;

    const kfsOrders = validOrders.filter((o) => o.city === "كفر الشيخ").length;
    const bltOrders = validOrders.filter((o) => o.city === "بلطيم").length;
    const totalCity = Math.max(1, kfsOrders + bltOrders);
    const kfsPct = Math.round((kfsOrders / totalCity) * 100);
    const bltPct = Math.round((bltOrders / totalCity) * 100);

    const storeTotals = db.stores.map((s) => {
      const orders = validOrders.filter((o) => o.storeId === s.id);
      return { name: s.name, count: orders.length, sum: orders.reduce((acc, o) => acc + o.total, 0) };
    }).sort((a, b) => b.sum - a.sum).slice(0, 5);

    return `
      <div class="admin-header-bar">
        <div>
          <h1>لوحة تحكم المالك — ملخص اليوم</h1>
          <p class="section-subtitle">أنت المتحكم الكامل في المطاعم، الأسعار، رسوم التوصيل، الكباتن، والكوبونات.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-primary" data-jump-add-store>+ إضافة مطعم</button>
          <button type="button" class="btn btn-outline" data-jump-orders>مراجعة الطلبات (${db.orders.filter((o) => o.status === "new").length})</button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">إجمالي المبيعات</div>
          <div class="kpi-value">${money(totalRevenue)}</div>
          <div class="kpi-sub">${validOrders.length} طلب فعّال</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">صافي عمولة التطبيق</div>
          <div class="kpi-value">${money(Math.round(totalCommission))}</div>
          <div class="kpi-sub">حسب نسبة عمولة كل متجر</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">طلبات جارية الآن</div>
          <div class="kpi-value">${activeOrders}</div>
          <div class="kpi-sub">${db.orders.filter((o) => o.status === "new").length} جديد بانتظار التأكيد</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">كباتن متصلين الآن</div>
          <div class="kpi-value">${onlineDrivers} / ${db.drivers.length}</div>
          <div class="kpi-sub">${db.stores.filter((s) => s.isOpen).length} متجر مفتوح للطلبات</div>
        </div>
      </div>

      <div class="split-chart-grid">
        <div class="panel-card">
          <div class="panel-card-head">
            <h3>توزيع الطلبات بين كفر الشيخ وبلطيم</h3>
          </div>
          <div class="bar-row">
            <div class="bar-label"><span>كفر الشيخ</span><span>${kfsOrders} طلب (${kfsPct}%)</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${kfsPct}%"></div></div>
          </div>
          <div class="bar-row">
            <div class="bar-label"><span>بلطيم والمصيف</span><span>${bltOrders} طلب (${bltPct}%)</span></div>
            <div class="bar-track"><div class="bar-fill baltim" style="width:${bltPct}%"></div></div>
          </div>
        </div>

        <div class="panel-card">
          <div class="panel-card-head">
            <h3>أعلى المطاعم مبيعاً</h3>
          </div>
          ${storeTotals.map((st) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);font-size:0.86rem">
              <strong>${esc(st.name)}</strong>
              <span>${st.count} طلب • <strong style="color:var(--brand-hover)">${money(st.sum)}</strong></span>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  function buildAdminOrders() {
    const q = state.orderSearch.trim().toLowerCase();
    const list = db.orders.filter((o) => {
      if (state.orderFilterStatus !== "all" && o.status !== state.orderFilterStatus) return false;
      if (state.orderFilterCity !== "all" && o.city !== state.orderFilterCity) return false;
      if (q && !`${o.id} ${o.customerName} ${o.customerPhone} ${o.storeName}`.toLowerCase().includes(q)) return false;
      return true;
    });

    return `
      <div class="admin-header-bar">
        <div>
          <h1>إدارة الطلبات المباشرة</h1>
          <p class="section-subtitle">غيّر حالة الطلب أو عيّن كابتن التوصيل وسيظهر التحديث للعميل والمندوب لحظياً.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <input class="input" id="adminOrderSearch" placeholder="بحث برقم الطلب أو الاسم" value="${esc(state.orderSearch)}" style="width:200px" />
          <select class="select" id="adminOrderCity" style="width:auto">
            <option value="all" ${state.orderFilterCity === "all" ? "selected" : ""}>كل المدن</option>
            <option value="كفر الشيخ" ${state.orderFilterCity === "كفر الشيخ" ? "selected" : ""}>كفر الشيخ</option>
            <option value="بلطيم" ${state.orderFilterCity === "بلطيم" ? "selected" : ""}>بلطيم</option>
          </select>
          <select class="select" id="adminOrderStatus" style="width:auto">
            <option value="all" ${state.orderFilterStatus === "all" ? "selected" : ""}>كل الحالات</option>
            ${Object.entries(STATUS_META).map(([k, v]) => `<option value="${k}" ${state.orderFilterStatus === k ? "selected" : ""}>${v.short}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="panel-card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>الطلب</th>
                <th>العميل / المنطقة</th>
                <th>المتجر</th>
                <th>الإجمالي</th>
                <th>الحالة</th>
                <th>المندوب</th>
                <th>إجراء</th>
              </tr>
            </thead>
            <tbody>
              ${list.length === 0 ? `<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--ink-muted)">لا توجد طلبات مطابقة</td></tr>` : list.map((o) => `
                <tr>
                  <td><strong>${esc(o.id)}</strong><br/><small style="color:var(--ink-muted)">${esc(timeAgo(o.createdAt))}</small></td>
                  <td><strong>${esc(o.customerName)}</strong><br/><small>${esc(o.city)} - ${esc(o.zoneName)}</small><br/><small>${esc(o.customerPhone)}</small></td>
                  <td>${esc(o.storeName)}<br/><small style="color:var(--ink-muted)">${o.items.length} صنف • ${esc(o.paymentMethod)}</small></td>
                  <td><strong>${money(o.total)}</strong></td>
                  <td>
                    <select class="select" data-order-status="${esc(o.id)}" style="padding:5px 8px;font-size:0.78rem;width:130px">
                      ${Object.entries(STATUS_META).map(([k, v]) => `<option value="${k}" ${o.status === k ? "selected" : ""}>${v.short}</option>`).join("")}
                    </select>
                  </td>
                  <td>
                    <select class="select" data-order-driver="${esc(o.id)}" style="padding:5px 8px;font-size:0.78rem;width:145px">
                      <option value="">غير معيّن</option>
                      ${db.drivers.map((d) => `<option value="${esc(d.id)}" ${o.driverId === d.id ? "selected" : ""}>${esc(d.name)} (${esc(d.city)})</option>`).join("")}
                    </select>
                  </td>
                  <td>
                    <button type="button" class="btn btn-outline btn-sm" data-view-order="${esc(o.id)}">تفاصيل</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function buildAdminStores() {
    return `
      <div class="admin-header-bar">
        <div>
          <h1>إدارة المطاعم والمتاجر والقوائم</h1>
          <p class="section-subtitle">أضف متاجر جديدة، عدّل الأسعار والعمولات، أو افتح/أغلق أي متجر فوراً.</p>
        </div>
        <button type="button" class="btn btn-primary" id="addStoreBtn">+ إضافة مطعم / متجر جديد</button>
      </div>
      <div class="panel-card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>المتجر</th>
                <th>المدينة</th>
                <th>الأصناف</th>
                <th>العمولة</th>
                <th>الحد الأدنى</th>
                <th>الحالة</th>
                <th>تحكم</th>
              </tr>
            </thead>
            <tbody>
              ${db.stores.map((s) => `
                <tr>
                  <td>
                    <div style="display:flex;align-items:center;gap:10px">
                      <img src="${esc(s.image)}" alt="" style="width:48px;height:38px;border-radius:8px;object-fit:cover" />
                      <div><strong>${esc(s.name)}</strong><br/><small style="color:var(--ink-muted)">${esc(s.area)}</small></div>
                    </div>
                  </td>
                  <td>${esc(s.cities.join(" / "))}</td>
                  <td>${s.items.length} صنف</td>
                  <td><strong>${esc(s.commission)}%</strong></td>
                  <td>${money(s.minOrder)}</td>
                  <td><span class="order-badge ${s.isOpen ? "delivered" : "cancelled"}">${s.isOpen ? "مفتوح" : "مغلق"}</span></td>
                  <td>
                    <div class="table-actions">
                      <button type="button" class="btn btn-primary btn-sm" data-edit-menu="${esc(s.id)}">المنيو</button>
                      <button type="button" class="btn btn-outline btn-sm" data-toggle-store="${esc(s.id)}">${s.isOpen ? "إغلاق" : "فتح"}</button>
                      <button type="button" class="btn btn-outline btn-sm" data-edit-store="${esc(s.id)}">تعديل</button>
                      <button type="button" class="btn btn-danger btn-sm" data-delete-store="${esc(s.id)}">حذف</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function buildAdminDrivers() {
    return `
      <div class="admin-header-bar">
        <div>
          <h1>إدارة الكباتن ومناديب التوصيل</h1>
          <p class="section-subtitle">أضف كباتن في كفر الشيخ وبلطيم وتابع حالة الاتصال والتوصيلات.</p>
        </div>
        <button type="button" class="btn btn-primary" id="addDriverBtn">+ إضافة كابتن جديد</button>
      </div>
      <div class="panel-card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>اسم الكابتن</th>
                <th>الموبايل</th>
                <th>المدينة</th>
                <th>المركبة</th>
                <th>التوصيلات</th>
                <th>الحالة</th>
                <th>تحكم</th>
              </tr>
            </thead>
            <tbody>
              ${db.drivers.map((d) => `
                <tr>
                  <td><strong>${esc(d.name)}</strong></td>
                  <td>${esc(d.phone)}</td>
                  <td>${esc(d.city)}</td>
                  <td>${esc(d.vehicle)}</td>
                  <td>${d.deliveries} طلب</td>
                  <td><span class="order-badge ${d.online ? "delivered" : "cancelled"}">${d.online ? "متصل" : "غير متصل"}</span></td>
                  <td>
                    <div class="table-actions">
                      <button type="button" class="btn btn-outline btn-sm" data-toggle-driver="${esc(d.id)}">${d.online ? "فصل" : "تفعيل"}</button>
                      <button type="button" class="btn btn-danger btn-sm" data-delete-driver="${esc(d.id)}">حذف</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function buildAdminZones() {
    return `
      <div class="admin-header-bar">
        <div>
          <h1>المناطق ورسوم التوصيل</h1>
          <p class="section-subtitle">عدّل سعر التوصيل لأي حي في كفر الشيخ أو مصيف بلطيم ويسمّع فوراً عند العملاء.</p>
        </div>
        <button type="button" class="btn btn-primary" id="addZoneBtn">+ إضافة منطقة</button>
      </div>
      <div class="panel-card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>المدينة</th>
                <th>اسم المنطقة</th>
                <th>رسوم التوصيل</th>
                <th>الحد الأدنى</th>
                <th>وقت الوصول</th>
                <th>تحكم</th>
              </tr>
            </thead>
            <tbody>
              ${db.zones.map((z) => `
                <tr>
                  <td><span class="city-tag">${esc(z.city)}</span></td>
                  <td><strong>${esc(z.name)}</strong></td>
                  <td><strong style="color:var(--brand-hover)">${money(z.fee)}</strong></td>
                  <td>${money(z.minOrder)}</td>
                  <td>${esc(z.eta)}</td>
                  <td>
                    <div class="table-actions">
                      <button type="button" class="btn btn-outline btn-sm" data-edit-zone="${esc(z.id)}">تعديل السعر</button>
                      <button type="button" class="btn btn-danger btn-sm" data-delete-zone="${esc(z.id)}">حذف</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function buildAdminPromos() {
    return `
      <div class="admin-header-bar">
        <div>
          <h1>الكوبونات وأكواد الخصم</h1>
          <p class="section-subtitle">أنشئ عروض موسمية لمدينة كفر الشيخ ومصيف بلطيم.</p>
        </div>
        <button type="button" class="btn btn-primary" id="addPromoBtn">+ إنشاء كوبون خصم</button>
      </div>
      <div class="panel-card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>الكود</th>
                <th>النوع</th>
                <th>القيمة</th>
                <th>الحد الأدنى</th>
                <th>الوصف</th>
                <th>الحالة</th>
                <th>تحكم</th>
              </tr>
            </thead>
            <tbody>
              ${db.promos.map((p) => `
                <tr>
                  <td><strong style="color:var(--brand-hover)">${esc(p.code)}</strong></td>
                  <td>${p.type === "percent" ? "نسبة %" : p.type === "fixed" ? "خصم ثابت" : "توصيل مجاني"}</td>
                  <td>${p.type === "percent" ? `${p.value}%` : p.type === "fixed" ? money(p.value) : "100%"}</td>
                  <td>${money(p.minOrder)}</td>
                  <td>${esc(p.label)}</td>
                  <td><span class="order-badge ${p.active ? "delivered" : "cancelled"}">${p.active ? "فعّال" : "متوقف"}</span></td>
                  <td>
                    <div class="table-actions">
                      <button type="button" class="btn btn-outline btn-sm" data-toggle-promo="${esc(p.id)}">${p.active ? "إيقاف" : "تفعيل"}</button>
                      <button type="button" class="btn btn-danger btn-sm" data-delete-promo="${esc(p.id)}">حذف</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function buildAdminSettings() {
    const cfg = window.TalabatCloud?.getConfig() || { mode: "local", supabaseUrl: "", supabaseAnonKey: "" };
    const isLive = window.TalabatCloud?.isCloudEnabled();
    return `
      <div class="admin-header-bar">
        <div>
          <h1>إعدادات التطبيق والربط السحابي</h1>
          <p class="section-subtitle">تحكم في الهوية والاسم وحماية PIN والربط مع قاعدة بيانات Supabase من موبايلك.</p>
        </div>
        <span class="cloud-pill ${isLive ? "live" : "local"}">${isLive ? "● متصل سحابياً (Live)" : "○ وضع محلي (تجريبي)"}</span>
      </div>
      <div class="panel-card">
        <div class="panel-card-head">
          <h3>الربط السحابي (Supabase) للتشغيل الفعلي</h3>
        </div>
        <form id="cloudConfigForm">
          <div class="form-grid">
            <div class="form-field full">
              <label for="clUrl">رابط مشروع Supabase (Project URL)</label>
              <input class="input" id="clUrl" dir="ltr" placeholder="https://xxxx.supabase.co" value="${esc(cfg.supabaseUrl || "")}" />
            </div>
            <div class="form-field full">
              <label for="clKey">المفتاح العام (Anon Public Key)</label>
              <input class="input" id="clKey" dir="ltr" placeholder="eyJhbGciOiJIUzI1NiIs..." value="${esc(cfg.supabaseAnonKey || "")}" />
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="submit" class="btn btn-primary btn-sm">حفظ وتفعيل الربط السحابي</button>
            ${isLive ? `<button type="button" class="btn btn-outline btn-sm" id="disconnectCloudBtn">الرجوع للوضع المحلي</button>` : ""}
          </div>
        </form>
      </div>
      <div class="panel-card">
        <form id="settingsForm">
          <div class="form-grid">
            <div class="form-field">
              <label for="stBrand">اسم التطبيق</label>
              <input class="input" id="stBrand" value="${esc(db.settings.brandName)}" required />
            </div>
            <div class="form-field">
              <label for="stPhone">رقم خدمة العملاء / واتساب</label>
              <input class="input" id="stPhone" value="${esc(db.settings.supportPhone)}" required />
            </div>
            <div class="form-field full">
              <label for="stTagline">الشعار المختصر</label>
              <input class="input" id="stTagline" value="${esc(db.settings.tagline)}" />
            </div>
            <div class="form-field full">
              <label for="stHeroTitle">عنوان البانر الرئيسي</label>
              <input class="input" id="stHeroTitle" value="${esc(db.settings.heroTitle)}" />
            </div>
            <div class="form-field full">
              <label for="stHeroSub">وصف البانر الرئيسي</label>
              <textarea class="textarea" id="stHeroSub" rows="2">${esc(db.settings.heroSubtitle)}</textarea>
            </div>
            <div class="form-field">
              <label for="stComm">نسبة العمولة الافتراضية (%)</label>
              <input type="number" class="input" id="stComm" min="0" max="50" value="${esc(db.settings.defaultCommission)}" />
            </div>
            <div class="form-field">
              <label for="stPin">رمز مرور الإدارة (PIN)</label>
              <input class="input" id="stPin" value="${esc(db.settings.adminPin)}" />
            </div>
            <div class="form-field full">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                <input type="checkbox" id="stPinEnabled" ${db.settings.pinProtected ? "checked" : ""} />
                <span>تفعيل قفل لوحة الإدارة برمز PIN عند الدخول</span>
              </label>
            </div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px">
            <button type="submit" class="btn btn-primary">حفظ الإعدادات</button>
            <button type="button" class="btn btn-outline" id="exportJsonBtn">تصدير نسخة احتياطية JSON</button>
            <button type="button" class="btn btn-danger" id="resetDemoBtn">استعادة البيانات الافتراضية</button>
          </div>
        </form>
      </div>
    `;
  }

  function bindAdminPanelEvents(container) {
    container.querySelector("[data-jump-add-store]")?.addEventListener("click", () => openStoreFormModal());
    container.querySelector("[data-jump-orders]")?.addEventListener("click", () => {
      state.adminTab = "orders";
      renderAdminView(container);
    });

    // Orders controls
    document.getElementById("adminOrderSearch")?.addEventListener("input", (e) => {
      state.orderSearch = e.target.value;
      renderAdminView(container);
    });
    document.getElementById("adminOrderCity")?.addEventListener("change", (e) => {
      state.orderFilterCity = e.target.value;
      renderAdminView(container);
    });
    document.getElementById("adminOrderStatus")?.addEventListener("change", (e) => {
      state.orderFilterStatus = e.target.value;
      renderAdminView(container);
    });
    container.querySelectorAll("[data-order-status]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const order = db.orders.find((o) => o.id === sel.dataset.orderStatus);
        if (!order) return;
        order.status = sel.value;
        saveDB();
        syncChrome();
        showToast(`تم تحديث حالة الطلب ${order.id} إلى "${STATUS_META[order.status].short}"`, "success");
      });
    });
    container.querySelectorAll("[data-order-driver]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const order = db.orders.find((o) => o.id === sel.dataset.orderDriver);
        if (!order) return;
        order.driverId = sel.value;
        saveDB();
        const drv = getDriver(sel.value);
        showToast(drv ? `تم تعيين ${drv.name} للطلب ${order.id}` : `تم إلغاء تعيين المندوب للطلب ${order.id}`, "success");
      });
    });
    container.querySelectorAll("[data-view-order]").forEach((btn) => {
      btn.addEventListener("click", () => openOrderDetailModal(btn.dataset.viewOrder));
    });

    // Stores CRUD
    document.getElementById("addStoreBtn")?.addEventListener("click", () => openStoreFormModal());
    container.querySelectorAll("[data-edit-store]").forEach((b) => b.addEventListener("click", () => openStoreFormModal(b.dataset.editStore)));
    container.querySelectorAll("[data-edit-menu]").forEach((b) => b.addEventListener("click", () => openMenuEditorModal(b.dataset.editMenu)));
    container.querySelectorAll("[data-toggle-store]").forEach((b) => b.addEventListener("click", () => {
      const s = getStore(b.dataset.toggleStore);
      if (!s) return;
      s.isOpen = !s.isOpen;
      saveDB();
      showToast(`${s.name} الآن ${s.isOpen ? "مفتوح للطلبات" : "مغلق مؤقتاً"}`, "success");
      renderAdminView(container);
    }));
    container.querySelectorAll("[data-delete-store]").forEach((b) => b.addEventListener("click", () => {
      const s = getStore(b.dataset.deleteStore);
      if (!s || !confirm(`حذف المتجر "${s.name}"؟`)) return;
      db.stores = db.stores.filter((x) => x.id !== s.id);
      saveDB();
      showToast("تم حذف المتجر", "default");
      renderAdminView(container);
    }));

    // Drivers CRUD
    document.getElementById("addDriverBtn")?.addEventListener("click", openAddDriverModal);
    container.querySelectorAll("[data-toggle-driver]").forEach((b) => b.addEventListener("click", () => {
      const d = getDriver(b.dataset.toggleDriver);
      if (!d) return;
      d.online = !d.online;
      saveDB();
      renderAdminView(container);
    }));
    container.querySelectorAll("[data-delete-driver]").forEach((b) => b.addEventListener("click", () => {
      const d = getDriver(b.dataset.deleteDriver);
      if (!d || !confirm(`حذف الكابتن "${d.name}"؟`)) return;
      db.drivers = db.drivers.filter((x) => x.id !== d.id);
      saveDB();
      renderAdminView(container);
    }));

    // Zones CRUD
    document.getElementById("addZoneBtn")?.addEventListener("click", () => openZoneFormModal());
    container.querySelectorAll("[data-edit-zone]").forEach((b) => b.addEventListener("click", () => openZoneFormModal(b.dataset.editZone)));
    container.querySelectorAll("[data-delete-zone]").forEach((b) => b.addEventListener("click", () => {
      if (db.zones.length <= 1) return showToast("لا يمكن حذف آخر منطقة", "error");
      const z = getZone(b.dataset.deleteZone);
      if (!z || !confirm(`حذف منطقة "${z.name}"؟`)) return;
      db.zones = db.zones.filter((x) => x.id !== z.id);
      if (state.selectedZoneId === z.id) state.selectedZoneId = db.zones[0].id;
      saveDB();
      syncChrome();
      renderAdminView(container);
    }));

    // Promos CRUD
    document.getElementById("addPromoBtn")?.addEventListener("click", openAddPromoModal);
    container.querySelectorAll("[data-toggle-promo]").forEach((b) => b.addEventListener("click", () => {
      const p = db.promos.find((x) => x.id === b.dataset.togglePromo);
      if (!p) return;
      p.active = !p.active;
      saveDB();
      renderAdminView(container);
    }));
    container.querySelectorAll("[data-delete-promo]").forEach((b) => b.addEventListener("click", () => {
      db.promos = db.promos.filter((x) => x.id !== b.dataset.deletePromo);
      saveDB();
      renderAdminView(container);
    }));

    // Settings
    document.getElementById("settingsForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      db.settings.brandName = document.getElementById("stBrand").value.trim() || db.settings.brandName;
      db.settings.supportPhone = document.getElementById("stPhone").value.trim();
      db.settings.tagline = document.getElementById("stTagline").value.trim();
      db.settings.heroTitle = document.getElementById("stHeroTitle").value.trim();
      db.settings.heroSubtitle = document.getElementById("stHeroSub").value.trim();
      db.settings.defaultCommission = Number(document.getElementById("stComm").value || 12);
      db.settings.adminPin = document.getElementById("stPin").value.trim() || "1234";
      db.settings.pinProtected = document.getElementById("stPinEnabled").checked;
      saveDB();
      syncChrome();
      showToast("تم حفظ إعدادات التطبيق بنجاح!", "success");
    });

    document.getElementById("exportJsonBtn")?.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "talabat-kafr-baltim-backup.json";
      a.click();
      URL.revokeObjectURL(url);
      showToast("تم تحميل النسخة الاحتياطية JSON", "success");
    });

    document.getElementById("resetDemoBtn")?.addEventListener("click", () => {
      if (!confirm("هل تريد استعادة البيانات الافتراضية؟ سيتم حذف التعديلات الحالية.")) return;
      localStorage.removeItem(STORAGE_KEY);
      db = clone(window.TALABAT_SEED);
      state.selectedZoneId = db.zones[0].id;
      state.adminUnlocked = true;
      saveDB();
      render();
      showToast("تمت استعادة البيانات الافتراضية", "success");
    });

    document.getElementById("cloudConfigForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const supabaseUrl = document.getElementById("clUrl").value.trim();
      const supabaseAnonKey = document.getElementById("clKey").value.trim();
      if (!supabaseUrl || !supabaseAnonKey) {
        return showToast("أدخل رابط المشروع والمفتاح العام أولاً", "error");
      }
      localStorage.setItem("talabat_cloud_override_v1", JSON.stringify({ mode: "supabase", supabaseUrl, supabaseAnonKey }));
      const pushed = await window.TalabatCloud?.pushSnapshot(db);
      showToast(pushed ? "تم التفعيل ومزامنة البيانات مع Supabase بنجاح!" : "تم حفظ الإعدادات — تأكد من تشغيل schema.sql في Supabase", pushed ? "success" : "default");
      renderAdminView(container);
    });

    document.getElementById("disconnectCloudBtn")?.addEventListener("click", () => {
      localStorage.removeItem("talabat_cloud_override_v1");
      showToast("تم الرجوع إلى الوضع المحلي التجريبي", "default");
      renderAdminView(container);
    });
  }

  function openOrderDetailModal(orderId) {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return;
    const drv = getDriver(o.driverId);
    const waMsg = `أهلاً ${o.customerName}، معك إدارة ${db.settings.brandName} بخصوص طلبك رقم ${o.id} من ${o.storeName} (${STATUS_META[o.status]?.short}) - الإجمالي ${money(o.total)}.`;
    const waUrl = window.TalabatCloud?.whatsappUrl(o.customerPhone, waMsg) || "#";
    const telUrl = window.TalabatCloud?.telUrl(o.customerPhone) || "#";
    const drvTelUrl = drv ? (window.TalabatCloud?.telUrl(drv.phone) || "#") : "";
    openModal(`تفاصيل الفاتورة ${o.id}`, `
      <div style="font-size:0.9rem;line-height:1.7">
        <p><strong>المتجر:</strong> ${esc(o.storeName)} &nbsp;|&nbsp; <strong>الحالة:</strong> ${esc(STATUS_META[o.status]?.label)}</p>
        <p><strong>العميل:</strong> ${esc(o.customerName)} (${esc(o.customerPhone)})</p>
        <p><strong>العنوان:</strong> ${esc(o.city)} - ${esc(o.zoneName)} — ${esc(o.address)}</p>
        <p><strong>طريقة الدفع:</strong> ${esc(o.paymentMethod)} &nbsp;|&nbsp; <strong>المندوب:</strong> ${drv ? esc(`${drv.name} (${drv.phone})`) : "لم يُعيّن بعد"}</p>
        ${o.notes ? `<p><strong>ملاحظات:</strong> ${esc(o.notes)}</p>` : ""}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 14px">
          <a href="${esc(telUrl)}" class="btn btn-dark btn-sm">اتصال بالعميل</a>
          <a href="${esc(waUrl)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">واتساب العميل</a>
          ${drv ? `<a href="${esc(drvTelUrl)}" class="btn btn-outline btn-sm">اتصال بالمندوب</a>` : ""}
        </div>
        <div class="summary-box">
          ${o.items.map((i) => `<div class="summary-line"><span>${esc(i.name)} × ${i.qty}</span><strong>${money(i.price * i.qty)}</strong></div>`).join("")}
          <div class="summary-line"><span>رسوم التوصيل</span><strong>${money(o.deliveryFee)}</strong></div>
          ${o.discount > 0 ? `<div class="summary-line discount"><span>الخصم (${esc(o.promoCode)})</span><strong>- ${money(o.discount)}</strong></div>` : ""}
          <div class="summary-line total"><span>الإجمالي</span><span>${money(o.total)}</span></div>
        </div>
      </div>
    `, true);
  }

  function openStoreFormModal(storeId = null) {
    const existing = storeId ? getStore(storeId) : null;
    const html = `
      <form id="storeEditForm">
        <div class="form-grid">
          <div class="form-field">
            <label for="sfName">اسم المطعم / المتجر</label>
            <input class="input" id="sfName" required value="${esc(existing?.name || "")}" placeholder="مثال: أسماك ومشويات الدلتا" />
          </div>
          <div class="form-field">
            <label for="sfCategory">القسم</label>
            <select class="select" id="sfCategory">
              ${db.categories.filter((c) => c.id !== "all").map((c) => `<option value="${esc(c.id)}" ${existing?.category === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field">
            <label for="sfArea">العنوان / الفرع</label>
            <input class="input" id="sfArea" required value="${esc(existing?.area || "")}" placeholder="مثال: بلطيم - طريق المصيف" />
          </div>
          <div class="form-field">
            <label for="sfImage">صورة القسم</label>
            <select class="select" id="sfImage">
              ${IMAGE_PRESETS.map((p) => `<option value="${esc(p.url)}" ${existing?.image === p.url ? "selected" : ""}>${esc(p.label)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field full">
            <label for="sfDesc">وصف مختصر</label>
            <input class="input" id="sfDesc" value="${esc(existing?.description || "")}" placeholder="مثال: أسماك بحرية طازجة مشوية ومقلية وجمبري ورز صيادية" />
          </div>
          <div class="form-field">
            <label for="sfMin">الحد الأدنى للطلب (ج.م)</label>
            <input type="number" class="input" id="sfMin" value="${esc(existing?.minOrder ?? 60)}" min="0" />
          </div>
          <div class="form-field">
            <label for="sfComm">نسبة العمولة (%)</label>
            <input type="number" class="input" id="sfComm" value="${esc(existing?.commission ?? db.settings.defaultCommission)}" min="0" max="50" />
          </div>
          <div class="form-field">
            <label for="sfEta">وقت التوصيل المتوقع</label>
            <input class="input" id="sfEta" value="${esc(existing?.eta || "25-35 دقيقة")}" />
          </div>
          <div class="form-field">
            <label for="sfPromo">نص العرض على البطاقة (اختياري)</label>
            <input class="input" id="sfPromo" value="${esc(existing?.promoText || "")}" />
          </div>
          <div class="form-field full">
            <label>نطاق التوصيل</label>
            <div style="display:flex;gap:16px">
              <label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="sfCityKfs" ${!existing || existing.cities.includes("كفر الشيخ") ? "checked" : ""} /> كفر الشيخ</label>
              <label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="sfCityBlt" ${!existing || existing.cities.includes("بلطيم") ? "checked" : ""} /> بلطيم والمصيف</label>
            </div>
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-block">${existing ? "حفظ التعديلات" : "إضافة المتجر الآن"}</button>
      </form>
    `;
    openModal(existing ? `تعديل ${existing.name}` : "إضافة مطعم / متجر جديد", html);

    document.getElementById("storeEditForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const cities = [];
      if (document.getElementById("sfCityKfs").checked) cities.push("كفر الشيخ");
      if (document.getElementById("sfCityBlt").checked) cities.push("بلطيم");
      if (!cities.length) return showToast("اختر مدينة واحدة على الأقل", "error");

      const data = {
        name: document.getElementById("sfName").value.trim(),
        category: document.getElementById("sfCategory").value,
        area: document.getElementById("sfArea").value.trim(),
        image: document.getElementById("sfImage").value,
        description: document.getElementById("sfDesc").value.trim(),
        minOrder: Number(document.getElementById("sfMin").value || 0),
        commission: Number(document.getElementById("sfComm").value || 12),
        eta: document.getElementById("sfEta").value.trim() || "25-35 دقيقة",
        promoText: document.getElementById("sfPromo").value.trim(),
        cities
      };

      if (existing) {
        Object.assign(existing, data);
        showToast("تم تحديث بيانات المتجر", "success");
      } else {
        db.stores.unshift({
          id: `st-${Date.now()}`,
          rating: 4.8,
          reviews: 1,
          deliveryFee: 15,
          isOpen: true,
          items: [],
          ...data
        });
        showToast("تمت إضافة المتجر بنجاح! يمكنك إضافة أصناف المنيو الآن.", "success");
      }
      saveDB();
      closeModal();
      render();
    });
  }

  function openMenuEditorModal(storeId) {
    const store = getStore(storeId);
    if (!store) return;

    const renderBody = () => `
      <form id="addMenuItemForm" style="background:var(--surface);padding:14px;border-radius:var(--radius-md);margin-bottom:16px">
        <div class="form-grid">
          <div class="form-field">
            <label>اسم الصنف</label>
            <input class="input" id="miName" required placeholder="مثال: صينية سمك بوري سنجاري" />
          </div>
          <div class="form-field">
            <label>السعر (ج.م)</label>
            <input type="number" class="input" id="miPrice" required min="1" placeholder="180" />
          </div>
          <div class="form-field full">
            <label>وصف الصنف</label>
            <input class="input" id="miDesc" placeholder="مع أرز صيادية وسلطة خضراء وطحينة" />
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-sm">+ إضافة الصنف للمنيو</button>
      </form>
      <div class="menu-items-list">
        ${store.items.length === 0 ? `<p style="text-align:center;color:var(--ink-muted)">لا توجد أصناف بعد.</p>` : store.items.map((item) => `
          <div class="menu-item-row">
            <div class="menu-item-info">
              <h4>${esc(item.name)} — <span class="menu-item-price">${money(item.price)}</span></h4>
              <p>${esc(item.desc || "")}</p>
            </div>
            <div class="table-actions">
              <button type="button" class="btn btn-outline btn-sm" data-mi-toggle="${esc(item.id)}">${item.available ? "متاح" : "غير متاح"}</button>
              <button type="button" class="btn btn-danger btn-sm" data-mi-del="${esc(item.id)}">حذف</button>
            </div>
          </div>
        `).join("")}
      </div>
    `;

    openModal(`منيو: ${store.name}`, renderBody());

    const bind = () => {
      document.getElementById("addMenuItemForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        store.items.push({
          id: `m-${Date.now()}`,
          name: document.getElementById("miName").value.trim(),
          price: Number(document.getElementById("miPrice").value),
          desc: document.getElementById("miDesc").value.trim(),
          available: true
        });
        saveDB();
        document.getElementById("modalBody").innerHTML = renderBody();
        bind();
        showToast("تمت إضافة الصنف بنجاح", "success");
      });
      document.getElementById("modalBody").querySelectorAll("[data-mi-toggle]").forEach((b) => b.addEventListener("click", () => {
        const it = store.items.find((x) => x.id === b.dataset.miToggle);
        if (!it) return;
        it.available = !it.available;
        saveDB();
        document.getElementById("modalBody").innerHTML = renderBody();
        bind();
      }));
      document.getElementById("modalBody").querySelectorAll("[data-mi-del]").forEach((b) => b.addEventListener("click", () => {
        store.items = store.items.filter((x) => x.id !== b.dataset.miDel);
        saveDB();
        document.getElementById("modalBody").innerHTML = renderBody();
        bind();
      }));
    };
    bind();
  }

  function openAddDriverModal() {
    openModal("إضافة كابتن توصيل جديد", `
      <form id="addDriverForm">
        <div class="form-field"><label>اسم الكابتن</label><input class="input" id="drName" required placeholder="مثال: كابتن طارق علي" /></div>
        <div class="form-field"><label>رقم الموبايل</label><input class="input" id="drPhone" required placeholder="010XXXXXXXX" /></div>
        <div class="form-grid">
          <div class="form-field"><label>المدينة</label><select class="select" id="drCity"><option>كفر الشيخ</option><option>بلطيم</option></select></div>
          <div class="form-field"><label>المركبة</label><select class="select" id="drVehicle"><option>موتوسيكل</option><option>توك توك</option><option>سيارة</option></select></div>
        </div>
        <button type="submit" class="btn btn-primary btn-block">حفظ الكابتن</button>
      </form>
    `, true);
    document.getElementById("addDriverForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      db.drivers.push({
        id: `drv-${Date.now()}`,
        name: document.getElementById("drName").value.trim(),
        phone: document.getElementById("drPhone").value.trim(),
        city: document.getElementById("drCity").value,
        vehicle: document.getElementById("drVehicle").value,
        online: true,
        deliveries: 0,
        cashCollected: 0
      });
      saveDB();
      closeModal();
      render();
      showToast("تمت إضافة الكابتن بنجاح", "success");
    });
  }

  function openZoneFormModal(zoneId = null) {
    const existing = zoneId ? db.zones.find((z) => z.id === zoneId) : null;
    openModal(existing ? `تعديل منطقة ${existing.name}` : "إضافة منطقة توصيل جديدة", `
      <form id="zoneForm">
        <div class="form-field"><label>المدينة</label><select class="select" id="zfCity"><option ${existing?.city === "كفر الشيخ" ? "selected" : ""}>كفر الشيخ</option><option ${existing?.city === "بلطيم" ? "selected" : ""}>بلطيم</option></select></div>
        <div class="form-field"><label>اسم المنطقة / الحي</label><input class="input" id="zfName" required value="${esc(existing?.name || "")}" placeholder="مثال: مصيف بلطيم - السلام" /></div>
        <div class="form-grid">
          <div class="form-field"><label>رسوم التوصيل (ج.م)</label><input type="number" class="input" id="zfFee" required min="0" value="${esc(existing?.fee ?? 20)}" /></div>
          <div class="form-field"><label>الحد الأدنى (ج.م)</label><input type="number" class="input" id="zfMin" required min="0" value="${esc(existing?.minOrder ?? 70)}" /></div>
        </div>
        <div class="form-field"><label>الوقت المتوقع</label><input class="input" id="zfEta" value="${esc(existing?.eta || "25-35 دقيقة")}" /></div>
        <button type="submit" class="btn btn-primary btn-block">${existing ? "حفظ التعديل" : "إضافة المنطقة"}</button>
      </form>
    `, true);
    document.getElementById("zoneForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = {
        city: document.getElementById("zfCity").value,
        name: document.getElementById("zfName").value.trim(),
        fee: Number(document.getElementById("zfFee").value),
        minOrder: Number(document.getElementById("zfMin").value),
        eta: document.getElementById("zfEta").value.trim() || "25-35 دقيقة"
      };
      if (existing) Object.assign(existing, data);
      else db.zones.push({ id: `z-${Date.now()}`, ...data });
      saveDB();
      closeModal();
      render();
      showToast("تم حفظ بيانات المنطقة وأسعار التوصيل", "success");
    });
  }

  function openAddPromoModal() {
    openModal("إنشاء كوبون خصم جديد", `
      <form id="promoForm">
        <div class="form-grid">
          <div class="form-field"><label>كود الكوبون</label><input class="input" id="pfCode" required placeholder="SUMMER25" /></div>
          <div class="form-field"><label>نوع الخصم</label><select class="select" id="pfType"><option value="percent">نسبة مئوية %</option><option value="fixed">مبلغ ثابت (ج.م)</option><option value="delivery">توصيل مجاني</option></select></div>
          <div class="form-field"><label>القيمة</label><input type="number" class="input" id="pfValue" required min="1" value="15" /></div>
          <div class="form-field"><label>الحد الأدنى للطلب (ج.م)</label><input type="number" class="input" id="pfMin" required min="0" value="100" /></div>
          <div class="form-field full"><label>وصف العرض للعملاء</label><input class="input" id="pfLabel" required placeholder="خصم خاص لعملاء كفر الشيخ وبلطيم" /></div>
        </div>
        <button type="submit" class="btn btn-primary btn-block">تفعيل الكوبون</button>
      </form>
    `, true);
    document.getElementById("promoForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      db.promos.unshift({
        id: `pr-${Date.now()}`,
        code: document.getElementById("pfCode").value.trim().toUpperCase(),
        type: document.getElementById("pfType").value,
        value: Number(document.getElementById("pfValue").value),
        minOrder: Number(document.getElementById("pfMin").value),
        label: document.getElementById("pfLabel").value.trim(),
        active: true
      });
      saveDB();
      closeModal();
      render();
      showToast("تم إنشاء الكوبون وظهوره للعملاء", "success");
    });
  }

  // 4) DRIVER VIEW
  function renderDriverView(container) {
    const driver = getDriver(state.activeDriverId) || db.drivers[0];
    if (!driver) {
      container.innerHTML = `<div class="container"><div class="empty-state"><h3>لا يوجد كباتن مضافين</h3><p>أضف كابتن من لوحة الإدارة أولاً.</p></div></div>`;
      return;
    }
    state.activeDriverId = driver.id;
    const assigned = db.orders.filter((o) => o.driverId === driver.id && o.status !== "cancelled");
    const active = assigned.filter((o) => o.status !== "delivered");
    const completed = assigned.filter((o) => o.status === "delivered");

    container.innerHTML = `
      <div class="container">
        <div class="driver-hero">
          <div>
            <h1>شاشة كابتن التوصيل</h1>
            <p>${esc(driver.name)} • ${esc(driver.city)} • ${esc(driver.vehicle)} • ${esc(driver.phone)}</p>
          </div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <select class="select" id="driverSelect" style="width:auto;color:var(--ink)">
              ${db.drivers.map((d) => `<option value="${esc(d.id)}" ${d.id === driver.id ? "selected" : ""}>${esc(d.name)} (${esc(d.city)})</option>`).join("")}
            </select>
            <button type="button" class="toggle-online ${driver.online ? "online" : "offline"}" id="driverOnlineBtn">
              ${driver.online ? "● متصل وجاهز للطلبات" : "○ غير متصل"}
            </button>
          </div>
        </div>

        <div class="kpi-grid" style="margin-bottom:18px">
          <div class="kpi-card">
            <div class="kpi-label">طلبات نشطة حالياً</div>
            <div class="kpi-value">${active.length}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">طلبات تم تسليمها</div>
            <div class="kpi-value">${driver.deliveries}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">إجمالي التحصيل</div>
            <div class="kpi-value">${money(driver.cashCollected)}</div>
          </div>
        </div>

        <div class="panel-card">
          <div class="panel-card-head">
            <h2>الطلبات الموكلة إليك (${active.length})</h2>
          </div>
          ${active.length === 0 ? `<div class="empty-state"><p>لا توجد طلبات مسندة لك حالياً. يمكنك تعيين طلب من لوحة الإدارة.</p></div>` : `
            <div class="orders-stack">
              ${active.map((o) => `
                <div class="order-card" style="box-shadow:none">
                  <div class="order-card-head">
                    <div>
                      <strong>${esc(o.id)} — ${esc(o.storeName)}</strong>
                      <div style="font-size:0.82rem;color:var(--ink-muted)">العميل: ${esc(o.customerName)} (${esc(o.customerPhone)})</div>
                    </div>
                    <span class="order-badge ${STATUS_META[o.status].badge}">${esc(STATUS_META[o.status].short)}</span>
                  </div>
                  <p style="margin:0 0 12px;font-size:0.86rem"><strong>العنوان:</strong> ${esc(o.city)} - ${esc(o.zoneName)} — ${esc(o.address)}<br/><strong>المبلغ المطلوب (${esc(o.paymentMethod)}):</strong> <span style="color:var(--brand-hover);font-weight:800">${money(o.total)}</span></p>
                  <div style="display:flex;gap:8px;flex-wrap:wrap">
                    ${o.status === "new" || o.status === "preparing" ? `<button type="button" class="btn btn-primary btn-sm" data-drv-status="on_the_way" data-drv-order="${esc(o.id)}">تم الاستلام وفي الطريق للعميل</button>` : ""}
                    ${o.status === "on_the_way" ? `<button type="button" class="btn btn-success btn-sm" data-drv-status="delivered" data-drv-order="${esc(o.id)}">✓ تم التسليم وتحصيل المبلغ</button>` : ""}
                    <a href="${esc(window.TalabatCloud?.telUrl(o.customerPhone) || "#")}" class="btn btn-outline btn-sm">اتصال بالعميل</a>
                    <a href="${esc(window.TalabatCloud?.whatsappUrl(o.customerPhone, `أهلاً ${o.customerName}، معك ${driver.name} من ${db.settings.brandName} — أنا في طريقي لك بالطلب رقم ${o.id}.`) || "#")}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">واتساب</a>
                  </div>
                </div>
              `).join("")}
            </div>
          `}
        </div>
      </div>
    `;

    document.getElementById("driverSelect")?.addEventListener("change", (e) => {
      state.activeDriverId = e.target.value;
      renderDriverView(container);
    });
    document.getElementById("driverOnlineBtn")?.addEventListener("click", () => {
      driver.online = !driver.online;
      saveDB();
      renderDriverView(container);
    });
    container.querySelectorAll("[data-drv-status]").forEach((b) => b.addEventListener("click", () => {
      const order = db.orders.find((o) => o.id === b.dataset.drvOrder);
      if (!order) return;
      const wasDelivered = order.status === "delivered";
      order.status = b.dataset.drvStatus;
      if (!wasDelivered && order.status === "delivered") {
        driver.deliveries = Number(driver.deliveries || 0) + 1;
        if (order.paymentMethod === "كاش عند الاستلام") {
          driver.cashCollected = Number(driver.cashCollected || 0) + Number(order.total);
        }
      }
      saveDB();
      renderDriverView(container);
      syncChrome();
      showToast(`تم تحديث الطلب ${order.id}: ${STATUS_META[order.status].label}`, "success");
    }));
  }

  function openAccountModal() {
    const profileKey = "talabat_user_profile_v1";
    let profile = { name: state.checkout.customerName || "", phone: state.checkout.customerPhone || "", address: state.checkout.address || "" };
    try {
      const saved = JSON.parse(localStorage.getItem(profileKey) || "null");
      if (saved) profile = { ...profile, ...saved };
    } catch (_) {}

    const supportWa = window.TalabatCloud?.whatsappUrl(db.settings.supportPhone, `مرحباً خدمة عملاء ${db.settings.brandName}`) || "#";

    openModal("حسابي وإعدادات الخصوصية", `
      <form id="userProfileForm">
        <div class="form-field"><label for="upName">الاسم</label><input class="input" id="upName" value="${esc(profile.name)}" placeholder="اسمك الكامل" /></div>
        <div class="form-field"><label for="upPhone">رقم الموبايل</label><input class="input" id="upPhone" value="${esc(profile.phone)}" placeholder="010XXXXXXXX" /></div>
        <div class="form-field"><label for="upAddr">العنوان الافتراضي</label><input class="input" id="upAddr" value="${esc(profile.address)}" placeholder="الشارع / العمارة / الشاليه" /></div>
        <button type="submit" class="btn btn-primary btn-block">حفظ بياناتي</button>
      </form>
      <div class="summary-box" style="margin-top:16px;font-size:0.84rem">
        <strong>تشغيل التطبيق من الآيفون (بدون متجر):</strong>
        <span style="color:var(--ink-secondary)">افتح الرابط في Safari ← زر المشاركة ← <strong>إضافة إلى الشاشة الرئيسية</strong> ليظهر كأيقونة تطبيق أصلية!</span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <a href="${esc(supportWa)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">دعم واتساب</a>
        <a href="./privacy.html" class="btn btn-outline btn-sm">سياسة الخصوصية</a>
        <a href="./terms.html" class="btn btn-outline btn-sm">شروط الاستخدام</a>
      </div>
      <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border)">
        <button type="button" class="btn btn-danger btn-block btn-sm" id="deleteMyAccountBtn">حذف حسابي وجميع بياناتي الشخصية</button>
      </div>
    `, true);

    document.getElementById("userProfileForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const next = {
        name: document.getElementById("upName").value.trim(),
        phone: document.getElementById("upPhone").value.trim(),
        address: document.getElementById("upAddr").value.trim()
      };
      localStorage.setItem(profileKey, JSON.stringify(next));
      state.checkout.customerName = next.name;
      state.checkout.customerPhone = next.phone;
      state.checkout.address = next.address;
      showToast("تم حفظ بيانات حسابك لتسهيل الطلب القادم", "success");
      closeModal();
    });

    document.getElementById("deleteMyAccountBtn")?.addEventListener("click", () => {
      if (!confirm("هل أنت متأكد من حذف حسابك وبياناتك المحفوظة نهائياً من هذا الجهاز؟")) return;
      localStorage.removeItem(profileKey);
      state.checkout = { customerName: "", customerPhone: "", address: "", notes: "", paymentMethod: "كاش عند الاستلام", promoCode: "", promoApplied: null };
      state.cart = { storeId: null, items: [] };
      syncChrome();
      closeModal();
      showToast("تم حذف بيانات حسابك بالكامل", "default");
    });
  }

  // Global Static Bindings
  function init() {
    // Load saved profile into checkout defaults
    try {
      const savedProfile = JSON.parse(localStorage.getItem("talabat_user_profile_v1") || "null");
      if (savedProfile) {
        state.checkout.customerName = savedProfile.name || "";
        state.checkout.customerPhone = savedProfile.phone || "";
        state.checkout.address = savedProfile.address || "";
      }
    } catch (_) {}

    document.getElementById("brandHomeBtn")?.addEventListener("click", () => {
      state.view = "customer";
      render();
    });
    document.getElementById("locationSelectorBtn")?.addEventListener("click", openZoneModal);
    document.getElementById("openAccountBtn")?.addEventListener("click", openAccountModal);
    document.getElementById("openCartBtn")?.addEventListener("click", openCart);
    document.getElementById("floatingCartBar")?.addEventListener("click", openCart);
    document.getElementById("closeCartBtn")?.addEventListener("click", closeCart);
    document.getElementById("cartOverlay")?.addEventListener("click", (e) => {
      if (e.target.id === "cartOverlay") closeCart();
    });
    document.getElementById("closeModalBtn")?.addEventListener("click", closeModal);
    document.getElementById("modalOverlay")?.addEventListener("click", (e) => {
      if (e.target.id === "modalOverlay") closeModal();
    });
    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.view = btn.dataset.view;
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    // Register Service Worker for offline PWA support
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    // Pull latest cloud state if Supabase is enabled
    if (window.TalabatCloud?.isCloudEnabled()) {
      window.TalabatCloud.pullSnapshot().then((remote) => {
        if (remote && remote.stores && remote.zones) {
          db = remote;
          render();
        }
      });
    }

    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
