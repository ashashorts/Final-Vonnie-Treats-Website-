/* =====================================================
   VONNIE TREATS ORDER SYSTEM

   Handles customer orders by:
   - Loading menu items from the database
   - Calculating order totals
   - Displaying allergen information
   - Supporting vegan options
   - Creating, editing, and deleting orders
   - Displaying customer's order history

   Only accessible to authenticated users.
===================================================== */
(async function () {
  const { user, esc } = await window.VTReady;
  if (!user) return;

  const $ = id => document.getElementById(id);
  const form = $("order-form"), list = $("order-list"), msg = $("form-msg");
  const money = n => Number(n).toLocaleString("en-US", { style: "currency", currency: "USD" });
  const prettyDate = s => { const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }); };
  const show = (t, kind) => { msg.textContent = t; msg.className = "form-msg " + kind; };

  // Stores payment instructions displayed to customers.
  // The {n} placeholder is replaced with the order number
  // after a successful order submission.
  const PAYMENT_INFO = {
    "Pay at pickup": "Pay when you pick up your treats.",
    "Cash App": "Send payment on Cash App to $YOUR-CASHAPP-TAG.",
    "Zelle": "Send payment with Zelle to YOUR-ZELLE-EMAIL-OR-PHONE."
  };
  const payMethod = () => document.querySelector('input[name="payment_method"]:checked').value;
  const payText = n => PAYMENT_INFO[payMethod()].replace("{n}", n ? "order number " + n : "your order number");

  async function api(url, opts = {}) {
    const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...opts });
    if (res.status === 401) { location.reload(); throw new Error("Please log in."); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Something went wrong.");
    return data;
  }

  let menu = [], orders = [], isVegan = false;
  $("slip-name").textContent = user.username;

  // Customers must select at least one day in advance because all treats are baked fresh to order.
  const t = new Date(); t.setDate(t.getDate() + 1);
  $("pickup_date").min = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;

  // Returns the currently selected menu item from the menu loaded from the database.
  const selected = () => menu.find(m => m.id === Number($("menu_item_id").value));

  /* =====================================================
   Updates all dynamic order form elements:
    - Vegan/Regular toggle
    - Allergen information
    - Estimated total
    - Payment instructions
    Called whenever the customer changes a treat, quantity, version, or payment method.
===================================================== */
  function refresh() {
    const item = selected();
    if (!item || !item.vegan) isVegan = false;
    $("version-row").hidden = !(item && item.vegan);
    const tog = $("version-toggle");
    if (item && item.vegan) {
      tog.querySelector('[data-ver="regular"]').textContent = `REGULAR ${item.name} (${money(item.price)})`;
      tog.querySelector('[data-ver="vegan"]').textContent = `VEGAN ${item.name} (${money(item.vegan.price)})`;
    }
    tog.querySelectorAll(".ver-btn").forEach(b => {
      const on = (b.dataset.ver === "vegan") === isVegan;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on);
    });

    const d = item ? (isVegan ? item.vegan : item) : null;
    // Displays allergen information to help customers make informed ordering decisions.
    $("allergen-box").hidden = !d;
    if (d) $("allergen-list").textContent = d.allergens.length ? d.allergens.join(", ") : "None listed";

    const q = Number($("quantity").value);
    $("total").textContent = d && q > 0 ? money(d.price * q) : "$0.00";
    $("pay-info").textContent = payText();
  }

  function resetForm() {
    form.reset();
    isVegan = false;
    $("order-id").value = "";
    $("quantity").value = 1;
    $("slip-no").textContent = "No. NEW";
    $("submit-btn").textContent = "Place order";
    $("cancel-edit").hidden = true;
    refresh();
  }

  function renderOrders() {
    if (!orders.length) {
      list.innerHTML = '<p class="empty-note">No orders yet. Fill out the slip above to place your first one!</p>';
      return;
    }
    list.innerHTML = orders.map(o => `
      <article class="order-card">
        <div class="order-top">
          <h3>${esc(o.quantity)} × ${esc(o.item_name)}</h3>
          <span class="status status-${esc(o.status.replace(" ", "").toLowerCase())}">${esc(o.status)}</span>
        </div>
        <p>Pickup: <strong>${esc(prettyDate(o.pickup_date))}</strong></p>
        <p>Payment: <strong>${esc(o.payment_method)}</strong> <span class="status status-${o.payment_status === "Paid" ? "paid" : "unpaid"}">${esc(o.payment_status)}</span></p>
        ${o.notes ? `<p class="order-notes">“${esc(o.notes)}”</p>` : ""}
        <p class="order-total">${money(o.total)}</p>
        ${o.status === "Pending" ? `<div class="order-actions">
          <button class="btn btn-small" data-edit="${o.id}">Edit</button>
          <button class="btn btn-small btn-danger" data-delete="${o.id}">Delete</button></div>`
          : `<p class="order-locked">Already in the oven. Contact us to change it.</p>`}
      </article>`).join("");
  }

  async function loadOrders() {
    orders = (await api("/api/orders")).orders;
    renderOrders();
  }

  try {
    menu = (await api("/api/menu")).items;
    const cats = [...new Set(menu.map(m => m.category))];
    $("menu_item_id").innerHTML = '<option value="">Choose a treat…</option>' + cats.map(c =>
      `<optgroup label="${esc(c[0].toUpperCase() + c.slice(1))}">` +
      menu.filter(m => m.category === c).map(m =>
        `<option value="${m.id}">${esc(m.name)} (${money(m.price)}${m.vegan ? ", vegan " + money(m.vegan.price) : ""})</option>`).join("") +
      "</optgroup>").join("");

    const params = new URLSearchParams(location.search);
    const pre = Number(params.get("item"));
    if (menu.some(m => m.id === pre)) {
      $("menu_item_id").value = pre;
      isVegan = params.get("vegan") === "1" && !!selected().vegan;
    }
    refresh();
    await loadOrders();
  } catch (e) { show(e.message, "error"); }

  $("menu_item_id").addEventListener("change", () => { isVegan = false; refresh(); });
  $("quantity").addEventListener("input", refresh);
  $("pay-options").addEventListener("change", refresh);
  $("version-toggle").addEventListener("click", e => {
    const b = e.target.closest(".ver-btn");
    if (!b) return;
    isVegan = b.dataset.ver === "vegan";
    refresh();
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const id = $("order-id").value;
    const body = JSON.stringify({
      menu_item_id: $("menu_item_id").value, is_vegan: isVegan, quantity: $("quantity").value,
      pickup_date: $("pickup_date").value, notes: $("notes").value, payment_method: payMethod()
    });
    $("submit-btn").disabled = true;
    try {
      const data = await api(id ? `/api/orders/${id}` : "/api/orders", { method: id ? "PUT" : "POST", body });
      const info = payText(data.order.id);
      await loadOrders();
      resetForm();
      show(id ? "Order updated. " + info : `Order placed! Your order number is ${data.order.id}. ${info}` + 'Go to customer dashboard to view your order.', "ok");
    } catch (err) { show(err.message, "error"); }
    $("submit-btn").disabled = false;
  });

  $("cancel-edit").addEventListener("click", () => { resetForm(); show("", ""); });

  list.addEventListener("click", async e => {
    const editId = e.target.dataset.edit, delId = e.target.dataset.delete;
    if (editId) {
      const o = orders.find(x => x.id === Number(editId));
      if (!o) return;
      $("order-id").value = o.id;
      $("menu_item_id").value = o.menu_item_id;
      isVegan = o.is_vegan;
      $("quantity").value = o.quantity;
      $("pickup_date").value = o.pickup_date;
      $("notes").value = o.notes;
      const pr = document.querySelector(`input[name="payment_method"][value="${o.payment_method}"]`);
      if (pr) pr.checked = true;
      $("slip-no").textContent = "No. " + o.id;
      $("submit-btn").textContent = "Save changes";
      $("cancel-edit").hidden = false;
      refresh(); show("Editing order " + o.id + ".", "ok");
      $("slip").scrollIntoView({ behavior: "smooth", block: "start" });
    }
    if (delId && confirm("Delete this order? This can't be undone.")) {
      try {
        await api(`/api/orders/${delId}`, { method: "DELETE" });
        if ($("order-id").value === delId) resetForm();
        await loadOrders();
        show("Order deleted.", "ok");
      } catch (err) { show(err.message, "error"); }
    }
  });
})();
