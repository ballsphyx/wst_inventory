// ===== Top bar search (shared by every page) =====
// Pages that show a table set SiteSearch.onChange so the table filters live.
// Pages without a table (the Dashboard) send you to Inventory when you press Enter.
const SiteSearch = (function () {
  let query = "";

  function clean(text) {
    return String(text == null ? "" : text).toLowerCase();
  }

  // true when every word typed is found somewhere in the given values
  function matches(values) {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const haystack = values.map(clean).join("\n");
    return words.every(function (w) { return haystack.indexOf(w) !== -1; });
  }

  function getInput() {
    return document.getElementById("searchInput");
  }

  function clear() {
    query = "";
    const box = getInput();
    if (box) box.value = "";
  }

  document.addEventListener("DOMContentLoaded", function () {
    const box = getInput();
    if (!box) return;

    // arriving from the Dashboard: ...inventory.html?q=samsung
    const fromUrl = new URLSearchParams(window.location.search).get("q");
    if (fromUrl) {
      box.value = fromUrl;
      query = fromUrl;
    }

    box.addEventListener("input", function () {
      query = box.value;
      if (api.onChange) api.onChange();
    });

    box.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && box.value) {
        clear();
        if (api.onChange) api.onChange();
        return;
      }
      if (e.key !== "Enter") return;
      e.preventDefault();

      if (api.onChange) return;            // table pages already filter live

      const q = box.value.trim();
      if (!q) return;
      const page = /^tx-/i.test(q) ? "transactions.html" : "inventory.html";
      window.location.href = page + "?q=" + encodeURIComponent(q);
    });
  });

  const api = { matches: matches, clear: clear, onChange: null };
  return api;
})();
