// ===== Inventory: table, tabs, pagination, Filters, Add + Edit Product pop-ups =====
// Each product looks like:
//   { id: "123456", name: "Samsung S26", image: "https://.../s26.jpg", price: 799, stock: 12, category: "phone", status: "In Stock" }
// "image" and "status" are optional. Status is worked out from stock if it's missing.

const PAGE_SIZE = 13;
let currentFilter = "all";       // the tab: all / In Stock / Low Stock / Out of Stock
let currentPage = 1;
let productFilters = {};         // what was chosen in the Filters pop-up: { category, status, minPrice, maxPrice }

/* ------------------------------------------------------------------
   DATA LAYER: the ONLY place the backend needs to connect.
   For now products are kept in this browser's localStorage so you can
   test the pop-ups. When the backend is ready, replace these three
   functions with calls to the server:
     getProducts()          -> GET all products (the Filters can be sent as
                               ?category=&status=&minPrice=&maxPrice=)
     addProduct(data)       -> POST a new product
     updateProduct(id, data)-> PUT/PATCH an existing product
------------------------------------------------------------------ */
const STORE_KEY = "inventory_products";

function getProducts() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function saveProducts(list) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch (e) {}
}

function addProduct(data) {
  const list = getProducts();

  // the backend will generate the real ID; this makes a unique 6-digit one for now
  let id;
  do {
    id = String(Math.floor(100000 + Math.random() * 900000));
  } while (list.some(function (p) { return p.id === id; }));

  const product = {
    id: id,
    name: data.name,
    category: data.category,
    price: data.price,
    stock: 0,            // stock goes up later through Transactions
    image: data.image || ""
  };

  list.push(product);
  saveProducts(list);
  return product;
}

function updateProduct(id, data) {
  const list = getProducts();
  const product = list.find(function (p) { return p.id === id; });
  if (!product) return null;

  // only the fields in the Edit form change; id, stock and image stay as they are
  product.name = data.name;
  product.category = data.category;
  product.price = data.price;

  saveProducts(list);
  return product;
}

/* ------------------------------ Table ------------------------------ */
function statusOf(p) {
  if (p.status) return p.status;
  if (p.stock <= 0) return "Out of Stock";
  if (p.stock <= 5) return "Low Stock";
  return "In Stock";
}

const STATUS_CLASS = { "In Stock": "st-in", "Low Stock": "st-low", "Out of Stock": "st-out" };

const PENCIL = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 17.25V21h3.75L17.8 9.95l-3.75-3.75L3 17.25zm17.7-10.2a1 1 0 000-1.4l-2.35-2.35a1 1 0 00-1.4 0l-1.85 1.85 3.75 3.75 1.85-1.85z"/></svg>';

function capitalize(text) {
  const s = String(text || "").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function cell(text, className) {
  const s = document.createElement("span");
  if (className) s.className = className;
  s.textContent = text == null ? "" : text;
  return s;
}

function nameCell(p) {
  const s = document.createElement("span");
  s.className = "p-name";
  if (p.image) {
    const thumb = document.createElement("span");
    thumb.className = "p-thumb";
    const img = document.createElement("img");
    img.src = p.image;
    img.alt = p.name || "";
    img.loading = "lazy";
    img.addEventListener("error", function () { img.remove(); });   // broken link: grey box stays
    thumb.appendChild(img);
    s.appendChild(thumb);
  }
  s.appendChild(document.createTextNode(p.name || ""));
  return s;
}

function editCell(id) {
  const s = document.createElement("span");
  const b = document.createElement("button");
  b.type = "button";
  b.className = "edit-btn";
  b.setAttribute("aria-label", "Edit product");
  if (id != null) b.dataset.id = id;
  b.innerHTML = PENCIL;
  s.appendChild(b);
  return s;
}

/* ------------------------------ Filters ------------------------------ */
// narrows the list by what was chosen in the Filters pop-up (and the top bar search)
function applyProductFilters(list) {
  const f = productFilters;
  return list.filter(function (p) {
    if (!SiteSearch.matches([p.name, p.id, p.category, statusOf(p)])) return false;   // top bar search
    if (f.category && String(p.category || "").trim().toLowerCase() !== f.category) return false;
    if (f.status && statusOf(p) !== f.status) return false;
    const price = Number(p.price);
    if (f.minPrice != null && !(price >= f.minPrice)) return false;
    if (f.maxPrice != null && !(price <= f.maxPrice)) return false;
    return true;
  });
}

// the Filters button shows how many filters are on
function updateFiltersButton() {
  const count = Object.keys(productFilters).length;
  const btn = document.getElementById("filtersBtn");
  const badge = document.getElementById("fCount");
  btn.classList.toggle("on", count > 0);
  badge.hidden = count === 0;
  badge.textContent = count;
}

function render() {
  const all = getProducts();
  const narrowed = applyProductFilters(all);
  const filtered = currentFilter === "all" ? narrowed : narrowed.filter(function (p) { return statusOf(p) === currentFilter; });
  updateFiltersButton();

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  currentPage = Math.min(Math.max(currentPage, 1), pages);

  const slice = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const placeholders = all.length === 0;          // no data yet: show your design's empty rows

  const rows = document.getElementById("rows");
  rows.innerHTML = "";

  for (let i = 0; i < PAGE_SIZE; i++) {
    const p = slice[i];
    const row = document.createElement("div");
    row.className = "cols";

    if (p) {
      const st = statusOf(p);
      row.append(
        nameCell(p),
        cell(p.id),
        cell(p.price != null ? "$" + Number(p.price).toLocaleString() : ""),
        cell(p.stock),
        cell(p.category),
        cell(st, STATUS_CLASS[st]),
        editCell(p.id)
      );
    } else {
      row.append(cell(""), cell(""), cell(""), cell(""), cell(""), cell(""),
                 placeholders ? editCell(null) : cell(""));
    }
    rows.appendChild(row);
  }

  document.getElementById("pageInfo").innerHTML = "Page <b>" + currentPage + "</b> of <b>" + pages + "</b>";
  document.getElementById("prevBtn").disabled = currentPage <= 1;
  document.getElementById("nextBtn").disabled = currentPage >= pages;
}

function showTab(filter) {
  currentFilter = filter;
  document.querySelectorAll(".tab").forEach(function (t) {
    t.classList.toggle("active", t.dataset.filter === filter);
  });
}

/* ---------------- Shared helpers for the pop-ups ---------------- */

// Opens/closes a pop-up with the fade + slide animation.
// Discard is the ONLY way to leave without saving (like the dashboard pop-up).
function createModal(modal, firstField, onClosed) {
  const CLOSE_MS = 200;          // must match the closing animation time in components.css
  let timer = null;

  function open() {
    clearTimeout(timer);
    modal.classList.remove("is-closing");
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");

    // restart the opening animation every time
    modal.classList.remove("is-opening");
    void modal.offsetWidth;
    modal.classList.add("is-opening");

    firstField.focus();
  }

  function close() {
    if (modal.hidden || modal.classList.contains("is-closing")) return;

    modal.classList.remove("is-opening");
    modal.classList.add("is-closing");

    timer = setTimeout(function () {
      modal.hidden = true;
      modal.setAttribute("aria-hidden", "true");
      modal.classList.remove("is-closing");
      if (onClosed) onClosed();
    }, CLOSE_MS);
  }

  return { open: open, close: close };
}

// Reads + checks the Name / Category / Price fields of a form.
// Returns { name, category, price } or null (after showing the red message).
function createProductForm(els) {
  function clearErrors() {
    els.error.hidden = true;
    els.error.textContent = "";
    [els.name, els.category, els.price].forEach(function (el) { el.classList.remove("has-error"); });
  }

  function fail(message, field) {
    els.error.textContent = message;
    els.error.hidden = false;
    field.classList.add("has-error");
    field.focus();
    return null;
  }

  function read() {
    clearErrors();

    const name = els.name.value.trim();
    const category = els.category.value;
    const priceText = els.price.value.trim().replace(/,/g, "");
    const price = Number(priceText);

    if (!name) return fail("Please enter the product name.", els.name);
    if (!category) return fail("Please select a category.", els.category);
    if (priceText === "" || !isFinite(price) || price < 0) {
      return fail("Please enter a valid price, like 799 or 49.99.", els.price);
    }
    return { name: name, category: category, price: price };
  }

  return { clearErrors: clearErrors, read: read };
}

/* ------------------------- Add Product pop-up ------------------------- */
function setupAddModal() {
  const form = document.getElementById("addForm");
  const openBtn = document.getElementById("addProductBtn");

  const fields = createProductForm({
    name: document.getElementById("pName"),
    category: document.getElementById("pCategory"),
    price: document.getElementById("pPrice"),
    error: document.getElementById("addError")
  });

  const modal = createModal(document.getElementById("addModal"), document.getElementById("pName"), function () {
    form.reset();
    fields.clearErrors();
    openBtn.focus();
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    const data = fields.read();
    if (!data) return;

    addProduct(data);

    // clear the top bar search so the new product is visible
    SiteSearch.clear();

    // jump to the last page of "All" so the new product is visible
    showTab("all");
    currentPage = Number.MAX_SAFE_INTEGER;   // render() trims this to the last page
    render();
    modal.close();
  });

  openBtn.addEventListener("click", function () {
    fields.clearErrors();
    modal.open();
  });
  document.getElementById("discardBtn").addEventListener("click", modal.close);
}

/* ------------------------- Edit Product pop-up ------------------------- */
function setupEditModal() {
  const form = document.getElementById("editForm");
  const nameInput = document.getElementById("eName");
  const categoryInput = document.getElementById("eCategory");
  const priceInput = document.getElementById("ePrice");
  let editingId = null;

  const fields = createProductForm({
    name: nameInput,
    category: categoryInput,
    price: priceInput,
    error: document.getElementById("editError")
  });

  const modal = createModal(document.getElementById("editModal"), nameInput, function () {
    form.reset();
    fields.clearErrors();

    // hand focus back to the pencil that opened it
    const pencil = document.querySelector('.edit-btn[data-id="' + editingId + '"]');
    if (pencil) pencil.focus();
    editingId = null;
  });

  function openFor(id) {
    const product = getProducts().find(function (p) { return p.id === id; });
    if (!product) return;

    editingId = id;
    fields.clearErrors();

    nameInput.value = product.name || "";
    priceInput.value = product.price != null ? String(product.price) : "";

    // pick the product's category; if it isn't in the list yet, add it so nothing is lost
    const wanted = String(product.category || "");
    const match = Array.from(categoryInput.options).find(function (o) {
      return o.value.toLowerCase() === wanted.toLowerCase();
    });
    if (match) {
      categoryInput.value = match.value;
    } else if (wanted) {
      const extra = document.createElement("option");
      extra.value = wanted;
      extra.textContent = wanted;
      categoryInput.appendChild(extra);
      categoryInput.value = wanted;
    } else {
      categoryInput.value = "";
    }

    modal.open();
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    const data = fields.read();
    if (!data) return;

    updateProduct(editingId, data);
    render();            // stays on the same page and tab, the row updates in place
    modal.close();
  });

  document.getElementById("editDiscardBtn").addEventListener("click", modal.close);

  // one listener for every pencil (rows are rebuilt on each render)
  document.getElementById("rows").addEventListener("click", function (e) {
    const btn = e.target.closest(".edit-btn");
    if (!btn || !btn.dataset.id) return;     // empty placeholder rows have no product
    openFor(btn.dataset.id);
  });
}

/* ------------------------- Filters pop-up ------------------------- */
function setupFilterModal() {
  const openBtn = document.getElementById("filtersBtn");
  const form = document.getElementById("filterForm");
  const category = document.getElementById("fCategory");
  const status = document.getElementById("fStatus");
  const minInput = document.getElementById("fMin");
  const maxInput = document.getElementById("fMax");
  const error = document.getElementById("filterError");
  const all = [category, status, minInput, maxInput];

  // an empty dropdown looks like a placeholder
  function syncEmpty(el) {
    if (el.tagName === "SELECT") el.classList.toggle("is-empty", !el.value);
  }
  [category, status].forEach(function (el) {
    el.addEventListener("change", function () { syncEmpty(el); });
  });

  function clearErrors() {
    error.textContent = "";
    all.forEach(function (el) { el.classList.remove("has-error"); });
  }

  function fail(message, field) {
    error.textContent = message;
    field.classList.add("has-error");
    field.focus();
  }

  // category choices come from the products that exist, so they grow as you add products
  function fillCategories() {
    const seen = {};
    getProducts().forEach(function (p) {
      const k = String(p.category || "").trim().toLowerCase();
      if (k && !seen[k]) seen[k] = capitalize(p.category);
    });

    category.innerHTML = "";
    const first = document.createElement("option");
    first.value = "";
    first.textContent = "All categories";
    category.appendChild(first);

    Object.keys(seen).sort().forEach(function (k) {
      const o = document.createElement("option");
      o.value = k;
      o.textContent = seen[k];
      category.appendChild(o);
    });
  }

  const modal = createModal(document.getElementById("filterModal"), category, function () {
    openBtn.focus();
  });

  openBtn.addEventListener("click", function () {
    fillCategories();
    category.value = productFilters.category || "";
    status.value = productFilters.status || "";
    minInput.value = productFilters.minPrice != null ? String(productFilters.minPrice) : "";
    maxInput.value = productFilters.maxPrice != null ? String(productFilters.maxPrice) : "";
    all.forEach(syncEmpty);
    clearErrors();
    modal.open();
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearErrors();

    const chosen = {};
    if (category.value) chosen.category = category.value;
    if (status.value) chosen.status = status.value;

    const minText = minInput.value.trim().replace(/,/g, "");
    const maxText = maxInput.value.trim().replace(/,/g, "");

    if (minText !== "") {
      const n = Number(minText);
      if (!isFinite(n) || n < 0) return fail("Please enter a valid amount, like 100.", minInput);
      chosen.minPrice = n;
    }
    if (maxText !== "") {
      const n = Number(maxText);
      if (!isFinite(n) || n < 0) return fail("Please enter a valid amount, like 1000.", maxInput);
      chosen.maxPrice = n;
    }
    if (chosen.minPrice != null && chosen.maxPrice != null && chosen.minPrice > chosen.maxPrice) {
      return fail("The minimum price can't be higher than the maximum.", minInput);
    }

    productFilters = chosen;
    currentPage = 1;
    render();
    modal.close();
  });

  document.getElementById("fClear").addEventListener("click", function () {
    all.forEach(function (el) { el.value = ""; syncEmpty(el); });
    clearErrors();
  });
  document.getElementById("filterDiscardBtn").addEventListener("click", modal.close);
}

/* ------------------------------ Start ------------------------------ */
document.addEventListener("DOMContentLoaded", function () {
  document.getElementById("tabs").addEventListener("click", function (e) {
    const tab = e.target.closest(".tab");
    if (!tab) return;
    showTab(tab.dataset.filter);
    currentPage = 1;
    render();
  });

  document.getElementById("prevBtn").addEventListener("click", function () { currentPage--; render(); });
  document.getElementById("nextBtn").addEventListener("click", function () { currentPage++; render(); });

  setupAddModal();
  setupEditModal();
  setupFilterModal();

  // top bar search: filter the table live as you type
  SiteSearch.onChange = function () { currentPage = 1; render(); };

  render();
});
