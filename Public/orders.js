/* ======================================================
   Order Management System
   Handles creating, viewing, editing, and deleting
   orders for the logged-in customer.
====================================================== */
(async function () {

  // Wait for user information and utility functions from the site
  const { user, esc } = await window.VTReady;

  // Stop execution if no user is logged in
  if (!user) return;

  // Shortcut for selecting elements by ID
  const $ = id => document.getElementById(id);

  // Frequently used page elements
  const form = $("order-form");
  const list = $("order-list");
  const msg = $("form-msg");

  // Formats numbers as US currency
  const money = n =>
    Number(n).toLocaleString("en-US", {
      style: "currency",
      currency: "USD"
    });

  // Converts database dates into readable dates
  const prettyDate = s => {
    const [y, m, d] = s.split("-").map(Number);

    return new Date(y, m - 1, d).toLocaleDateString(
      undefined,
      {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric"
      }
    );
  };

  // Displays success or error messages to the customer
  const show = (t, kind) => {
    msg.textContent = t;
    msg.className = "form-msg " + kind;
  };

  /* ==========================================
     API Helper Function
     Sends requests to the server and handles
     common error checking.
  ========================================== */
  async function api(url, opts = {}) {

    const res = await fetch(url, {
      headers: {
        "Content-Type": "application/json"
      },
      ...opts
    });

    // Reload page if the user's session has expired
    if (res.status === 401) {
      location.reload();
      throw new Error("Please log in.");
    }

    const data = await res.json().catch(() => ({}));

    // Throw an error if the request was unsuccessful
    if (!res.ok) {
      throw new Error(data.error || "Something went wrong.");
    }

    return data;
  }

  // Stores menu items, customer orders, and version selection
  let menu = [];
  let orders = [];
  let isVegan = false;

  // Display logged-in customer's username
  $("slip-name").textContent = user.username;

  /* ==========================================
     Set Minimum Pickup Date
     Customers cannot select today's date.
  ========================================== */
  const t = new Date();
  t.setDate(t.getDate() + 1);

  $("pickup_date").min =
    `${t.getFullYear()}-${
      String(t.getMonth() + 1).padStart(2, "0")
    }-${
      String(t.getDate()).padStart(2, "0")
    }`;

  // Returns the currently selected menu item
  const selected = () =>
    menu.find(m =>
      m.id === Number($("menu_item_id").value)
    );

  /* ==========================================
     Updates:
     - Vegan/Regular toggle
     - Allergen information
     - Estimated order total
  ========================================== */
  function refresh() {

    const item = selected();

    // Reset vegan option if the selected item doesn't support it
    if (!item || !item.vegan) {
      isVegan = false;
    }

    // Show or hide vegan selection options
    $("version-row").hidden = !(item && item.vegan);

    const tog = $("version-toggle");

    // Populate version options and prices
    if (item && item.vegan) {

      tog.querySelector('[data-ver="regular"]').textContent =
        `REGULAR ${item.name} (${money(item.price)})`;

      tog.querySelector('[data-ver="vegan"]').textContent =
        `VEGAN ${item.name} (${money(item.vegan.price)})`;
    }

    // Update selected button styling and accessibility state
    tog.querySelectorAll(".ver-btn").forEach(b => {

      const on =
        (b.dataset.ver === "vegan") === isVegan;

      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on);
    });

    // Determine which version is being ordered
    const d =
      item
        ? (isVegan ? item.vegan : item)
        : null;

    // Display allergen information
    $("allergen-box").hidden = !d;

    if (d) {
      $("allergen-list").textContent =
        d.allergens.length
          ? d.allergens.join(", ")
          : "None listed";
    }

    // Calculate estimated total cost
    const q = Number($("quantity").value);

    $("total").textContent =
      d && q > 0
        ? money(d.price * q)
        : "$0.00";
  }

  /* ==========================================
     Resets the form after creating,
     updating, or cancelling an order.
  ========================================== */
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

  /* ==========================================
     Displays customer orders on screen.
  ========================================== */
  function renderOrders() {

    // Show a message when no orders exist
    if (!orders.length) {

      list.innerHTML =
        '<p class="empty-note">No orders yet. Fill out the slip above to place your first one!</p>';

      return;
    }

    // Generate order cards dynamically
    list.innerHTML = orders.map(o => `
      <article class="order-card">

        <div class="order-top">
          <h3>${esc(o.quantity)} × ${esc(o.item_name)}</h3>

          <span class="status status-${esc(
            o.status.replace(" ", "").toLowerCase()
          )}">
            ${esc(o.status)}
          </span>
        </div>

        <p>
          Pickup:
          <strong>${esc(prettyDate(o.pickup_date))}</strong>
        </p>

        ${o.notes
          ? `<p class="order-notes">"${esc(o.notes)}"</p>`
          : ""}

        <p class="order-total">
          ${money(o.total)}
        </p>

        ${o.status === "Pending"

          ? `<div class="order-actions">
              <button class="btn btn-small"
                data-edit="${o.id}">
                Edit
              </button>

              <button class="btn btn-small btn-danger"
                data-delete="${o.id}">
                Delete
              </button>
            </div>`

          : `<p class="order-locked">
              Already in the oven.
              Contact us to change it.
            </p>`}

      </article>
    `).join("");
  }

  /* Load all customer orders from the database */
  async function loadOrders() {

    orders = (await api("/api/orders")).orders;

    renderOrders();
  }

  try {

    /* ==========================================
       Load Bakery Menu
    ========================================== */

    menu = (await api("/api/menu")).items;

    // Create category groups for the menu dropdown
    const cats = [...new Set(
      menu.map(m => m.category)
    )];

    $("menu_item_id").innerHTML =
      '<option value="">Choose a treat…</option>' +
      cats.map(c =>
        `<optgroup label="${esc(
          c[0].toUpperCase() + c.slice(1)
        )}">` +

        menu.filter(m => m.category === c)
          .map(m =>
            `<option value="${m.id}">
              ${esc(m.name)}
              (${money(m.price)}
              ${m.vegan
                ? ", vegan " + money(m.vegan.price)
                : ""})
            </option>`
          ).join("")

        + "</optgroup>"
      ).join("");

    // Support linking directly to a menu item
    const params = new URLSearchParams(location.search);
    const pre = Number(params.get("item"));

    if (menu.some(m => m.id === pre)) {

      $("menu_item_id").value = pre;

      isVegan =
        params.get("vegan") === "1"
        && !!selected().vegan;
    }

    refresh();

    // Load existing customer orders
    await loadOrders();

  } catch (e) {

    show(e.message, "error");
  }

  /* ==========================================
     Event Listeners
  ========================================== */

  // Update pricing and allergen information
  $("menu_item_id").addEventListener("change", () => {
    isVegan = false;
    refresh();
  });

  // Update total whenever quantity changes
  $("quantity").addEventListener("input", refresh);

  // Toggle between regular and vegan options
  $("version-toggle").addEventListener("click", e => {

    const b = e.target.closest(".ver-btn");

    if (!b) return;

    isVegan = b.dataset.ver === "vegan";

    refresh();
  });

  /* ==========================================
     Create or Update Orders
  ========================================== */
  form.addEventListener("submit", async e => {

    e.preventDefault();

    const id = $("order-id").value;

    // Build order data object
    const body = JSON.stringify({
      menu_item_id: $("menu_item_id").value,
      is_vegan: isVegan,
      quantity: $("quantity").value,
      pickup_date: $("pickup_date").value,
      notes: $("notes").value
    });

    $("submit-btn").disabled = true;

    try {

      await api(
        id
          ? `/api/orders/${id}`
          : "/api/orders",
        {
          method: id ? "PUT" : "POST",
          body
        }
      );

      await loadOrders();

      resetForm();

      show(
        id
          ? "Order updated."
          : "Order placed! We'll start baking.",
        "ok"
      );

    } catch (err) {

      show(err.message, "error");
    }

    $("submit-btn").disabled = false;
  });

  // Cancel editing mode
  $("cancel-edit").addEventListener("click", () => {

    resetForm();

    show("", "");
  });

  /* ==========================================
     Edit and Delete Orders
  ========================================== */
  list.addEventListener("click", async e => {

    const editId = e.target.dataset.edit;
    const delId = e.target.dataset.delete;

    // Load order information into form for editing
    if (editId) {

      const o = orders.find(
        x => x.id === Number(editId)
      );

      if (!o) return;

      $("order-id").value = o.id;
      $("menu_item_id").value = o.menu_item_id;
      isVegan = o.is_vegan;
      $("quantity").value = o.quantity;
      $("pickup_date").value = o.pickup_date;
      $("notes").value = o.notes;

      $("slip-no").textContent = "No. " + o.id;

      $("submit-btn").textContent =
        "Save changes";

      $("cancel-edit").hidden = false;

      refresh();

      show("Editing order " + o.id + ".", "ok");

      // Scroll back to the form for editing
      $("slip").scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }

    // Delete selected order
    if (
      delId &&
      confirm(
        "Delete this order? This can't be undone."
      )
    ) {

      try {

        await api(`/api/orders/${delId}`, {
          method: "DELETE"
        });

        // Reset form if the deleted order was being edited
        if ($("order-id").value === delId) {
          resetForm();
        }

        await loadOrders();

        show("Order deleted.", "ok");

      } catch (err) {

        show(err.message, "error");
      }
    }
  });

})(); // Immediately Invoked Function Expression (IIFE)