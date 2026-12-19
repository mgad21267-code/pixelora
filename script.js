console.log("Pixelora ready");
// ===== Pixelora - script.js =====
(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const money = (n) => "$" + n.toFixed(2);

  // السعر من العنصر (.new-price) ولو مجاني (.free) يبقى 0
  const priceOf = (el) => {
    const p = $(".new-price", el);
    return p ? parseFloat(p.textContent.replace(/[^0-9.]/g, "")) || 0 : 0;
  };
  const titleOf = (el) => $(".game-title", el).textContent.trim();

  // ===== حفظ البيانات (بيفضل بعد تحديث الصفحة) =====
  const load = (key, fallback) => {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch (e) {
      return fallback;
    }
  };
  const save = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
  };

  let cart = load("pixelora-cart", []); // [{title, price, qty}]
  let wishlist = load("pixelora-wishlist", []); // [title]

  // =====================================================
  // 1) السلايدر
  // =====================================================
  const slides = $$(".slide");
  const dotsBox = $("#sliderDots");
  let current = 0;
  let timer = null;

  const dots = slides.map((_, i) => {
    const d = document.createElement("button");
    d.className = "dot";
    d.setAttribute("aria-label", "Slide " + (i + 1));
    d.addEventListener("click", () => {
      showSlide(i);
      restartAuto();
    });
    dotsBox.appendChild(d);
    return d;
  });

  function showSlide(i) {
    current = (i + slides.length) % slides.length;
    slides.forEach((s, n) => s.classList.toggle("active", n === current));
    dots.forEach((d, n) => d.classList.toggle("active", n === current));
  }
  function restartAuto() {
    clearInterval(timer);
    timer = setInterval(() => showSlide(current + 1), 5000);
  }

  $("#prevBtn").addEventListener("click", () => { showSlide(current - 1); restartAuto(); });
  $("#nextBtn").addEventListener("click", () => { showSlide(current + 1); restartAuto(); });
  $("#slider").addEventListener("mouseenter", () => clearInterval(timer));
  $("#slider").addEventListener("mouseleave", restartAuto);

  if (slides.length) {
    showSlide(0);
    restartAuto();
  }

  // =====================================================
  // 2) الفلترة: تصنيف + بحث + سعر + ترتيب
  // =====================================================
  const grid = $("#dealsGrid");
  const cards = $$(".game-card", grid);
  const rows = $$(".game-row");
  const originalOrder = [...cards];

  let category = "all";
  let query = "";
  let maxPrice = Number($("#priceRange").value);

  function applyFilters() {
    cards.forEach((card) => {
      const okCat = category === "all" || card.dataset.category === category;
      const okSearch = titleOf(card).toLowerCase().includes(query);
      const okPrice = priceOf(card) <= maxPrice;
      card.style.display = okCat && okSearch && okPrice ? "" : "none";
    });
    rows.forEach((row) => {
      const okSearch = titleOf(row).toLowerCase().includes(query);
      const okPrice = priceOf(row) <= maxPrice;
      row.style.display = okSearch && okPrice ? "" : "none";
    });
  }

  function applySort() {
    const mode = $("#sortSelect").value;
    let list = [...originalOrder];
    if (mode === "price-low") list.sort((a, b) => priceOf(a) - priceOf(b));
    if (mode === "price-high") list.sort((a, b) => priceOf(b) - priceOf(a));
    list.forEach((card) => grid.appendChild(card));
  }

  // التصنيفات
  $$(".category-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".category-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      category = btn.dataset.category;
      applyFilters();
    });
  });

  // البحث (أثناء الكتابة وعند الضغط على Search)
  const searchInput = $("#searchInput");
  searchInput.addEventListener("input", () => {
    query = searchInput.value.trim().toLowerCase();
    applyFilters();
  });
  $("#searchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    query = searchInput.value.trim().toLowerCase();
    applyFilters();
    $("#deals").scrollIntoView({ behavior: "smooth" });
  });

  // السعر والترتيب
  const priceRange = $("#priceRange");
  const priceOutput = $("#priceOutput");
  priceRange.addEventListener("input", () => {
    priceOutput.textContent = "$" + priceRange.value;
  });
  $("#applyFilters").addEventListener("click", () => {
    maxPrice = Number(priceRange.value);
    applySort();
    applyFilters();
  });

  // =====================================================
  // 3) السلة
  // =====================================================
  const cartPanel = $("#cartPanel");
  const overlay = $("#overlay");
  const cartItemsBox = $("#cartItems");

  function renderCart() {
    cartItemsBox.innerHTML = "";

    if (cart.length === 0) {
      const empty = document.createElement("li");
      empty.textContent = "Your cart is empty.";
      cartItemsBox.appendChild(empty);
    }

    cart.forEach((item) => {
      const li = document.createElement("li");
      li.className = "cart-item";

      const name = document.createElement("span");
      name.className = "cart-item-name";
      name.textContent = item.title + (item.qty > 1 ? " x" + item.qty : "");

      const price = document.createElement("span");
      price.className = "cart-item-price";
      price.textContent = item.price === 0 ? "Free" : money(item.price * item.qty);

      const remove = document.createElement("button");
      remove.className = "btn btn-icon cart-item-remove";
      remove.textContent = "\u00d7";
      remove.setAttribute("aria-label", "Remove " + item.title);
      remove.addEventListener("click", () => {
        cart = cart.filter((c) => c.title !== item.title);
        updateCart();
      });

      li.append(name, price, remove);
      cartItemsBox.appendChild(li);
    });

    const total = cart.reduce((sum, c) => sum + c.price * c.qty, 0);
    const count = cart.reduce((sum, c) => sum + c.qty, 0);
    $("#cartTotal").textContent = money(total);
    $("#cartCount").textContent = count;
  }

  function updateCart() {
    save("pixelora-cart", cart);
    renderCart();
  }

  function addToCart(box) {
    const title = titleOf(box);
    const price = priceOf(box);
    const existing = cart.find((c) => c.title === title);
    if (existing) existing.qty += 1;
    else cart.push({ title, price, qty: 1 });
    updateCart();
  }

  // أزرار Add to Cart (في الكروت والسلايدر)
  $$(".add-to-cart").forEach((btn) => {
    btn.addEventListener("click", () => {
      const box = btn.closest(".game-card, .slide");
      addToCart(box);

      const old = btn.textContent;
      btn.textContent = "Added \u2713";
      btn.disabled = true;
      setTimeout(() => {
        btn.textContent = old;
        btn.disabled = false;
      }, 900);
    });
  });

  $("#checkoutBtn").addEventListener("click", () => {
    if (cart.length === 0) {
      alert("Your cart is empty.");
      return;
    }
    alert("Thank you for your order! (demo)");
    cart = [];
    updateCart();
    closeAll();
  });

  // =====================================================
  // 4) المفضلة (Wishlist)
  // =====================================================
  function renderWishlist() {
    $("#wishlistCount").textContent = wishlist.length;
    $$(".game-card").forEach((card) => {
      const on = wishlist.includes(titleOf(card));
      const btn = $(".add-to-wishlist", card);
      btn.classList.toggle("active", on);
      btn.innerHTML = on ? "&#9829;" : "&#9825;";
    });
  }

  $$(".add-to-wishlist").forEach((btn) => {
    btn.addEventListener("click", () => {
      const title = titleOf(btn.closest(".game-card"));
      wishlist = wishlist.includes(title)
        ? wishlist.filter((t) => t !== title)
        : [...wishlist, title];
      save("pixelora-wishlist", wishlist);
      renderWishlist();
    });
  });

  $("#wishlistBtn").addEventListener("click", () => {
    alert(wishlist.length ? "Wishlist:\n- " + wishlist.join("\n- ") : "Your wishlist is empty.");
  });

  // =====================================================
  // 5) فتح وقفل السلة ونافذة الدخول
  // =====================================================
  const loginModal = $("#loginModal");

  function openCart() {
    cartPanel.classList.add("open");
    overlay.classList.add("open");
    cartPanel.setAttribute("aria-hidden", "false");
  }
  function openLogin() {
    loginModal.classList.add("open");
    overlay.classList.add("open");
    loginModal.setAttribute("aria-hidden", "false");
  }
  function closeAll() {
    cartPanel.classList.remove("open");
    loginModal.classList.remove("open");
    overlay.classList.remove("open");
    cartPanel.setAttribute("aria-hidden", "true");
    loginModal.setAttribute("aria-hidden", "true");
  }

  $("#cartBtn").addEventListener("click", openCart);
  $("#closeCart").addEventListener("click", closeAll);
  $("#loginBtn").addEventListener("click", openLogin);
  $("#closeLogin").addEventListener("click", closeAll);
  overlay.addEventListener("click", closeAll);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAll();
  });

  // تسجيل الدخول (تجريبي، من غير سيرفر)
  $("#loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = $("#email").value.trim();
    $("#loginBtn").textContent = email.split("@")[0];
    closeAll();
    e.target.reset();
  });

  // النشرة البريدية
  $("#newsletterForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const btn = $("button", e.target);
    btn.textContent = "Subscribed \u2713";
    e.target.reset();
  });

  // =====================================================
  // 6) العداد التنازلي للعروض (لحد نهاية اليوم)
  // =====================================================
  const timerEl = $("#timer");
  const pad = (n) => String(n).padStart(2, "0");

  function tick() {
    const now = new Date();
    const end = new Date(now);
    end.setHours(24, 0, 0, 0);
    const diff = Math.max(0, end - now);
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    timerEl.textContent = pad(h) + ":" + pad(m) + ":" + pad(s);
  }
  tick();
  setInterval(tick, 1000);

  // ===== تشغيل أولي =====
  renderCart();
  renderWishlist();
  applyFilters();
})();
