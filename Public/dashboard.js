/* ======================================================
   Customer Dashboard
   Loads customer information, order statistics,
   upcoming pickups, and recent order history.
====================================================== */
(async function () {

  // Wait for user information and utility functions from the site
  const { user, esc } = await window.VTReady;

  // Stop execution if no user is logged in
  if (!user) return;

  // Shortcut function for selecting elements by ID
  const $ = id => document.getElementById(id);

  // Formats numbers as US currency
  const money = n =>
    Number(n).toLocaleString("en-US", {
      style: "currency",
      currency: "USD"
    });

  // Converts a database date into a more readable format
  const prettyDate = s => {
    const [y, m, d] = s.split("-").map(Number);

    return new Date(y, m - 1, d).toLocaleDateString(
      undefined,
      {
        weekday: "long",
        month: "long",
        day: "numeric"
      }
    );
  };

  try {

    // Request dashboard data from the server
    const res = await fetch("/api/dashboard");

    // If the session has expired, refresh the page
    // so the user can be redirected appropriately
    if (res.status === 401) return location.reload();

    // Convert server response into JSON format
    const d = await res.json();

    /* ==========================================
       Populate Customer Information
    ========================================== */

    // Display the customer's username
    $("dash-name").textContent = d.user.username;

    // Display order statistics
    $("stat-total").textContent = d.stats.total;
    $("stat-pending").textContent = d.stats.pending;
    $("stat-spent").textContent = money(d.stats.spent);

    // Display account creation date
    $("stat-since").textContent =
      new Date(d.user.created_at.replace(" ", "T"))
        .toLocaleDateString(undefined, {
          month: "short",
          year: "numeric"
        });

    // Display customer email address
    $("dash-email").textContent = d.user.email;

    /* ==========================================
       Display Next Pickup Information
    ========================================== */

    $("next-pickup").innerHTML = d.next
      ? `
        <p class="next-when">
          ${esc(prettyDate(d.next.pickup_date))}
        </p>
        <p>
          ${esc(d.next.quantity)} ×
          ${esc(d.next.item_name)} ·
          <span class="status status-${esc(
            d.next.status.replace(" ", "").toLowerCase()
          )}">
            ${esc(d.next.status)}
          </span>
        </p>`
      : `
        <p>
          Nothing on the calendar yet.
          <a href="/orderform.html">Place an order</a>
          and it will show up here.
        </p>`;

    /* ==========================================
       Display Recent Orders
    ========================================== */

    $("recent-body").innerHTML = d.recent.length

      // Build table rows for each recent order
      ? d.recent.map(o => `
          <tr>
            <td>${esc(o.item_name)}</td>
            <td>${esc(o.quantity)}</td>
            <td>${esc(prettyDate(o.pickup_date))}</td>
            <td>${money(o.total)}</td>
            <td>
              <span class="status status-${esc(
                o.status.replace(" ", "").toLowerCase()
              )}">
                ${esc(o.status)}
              </span>
            </td>
          </tr>
        `).join("")

      // Display message when customer has no orders
      : `
        <tr>
          <td colspan="5" class="empty-note">
            No orders yet.
          </td>
        </tr>`;
  }

  // Handle network or server errors
  catch (e) {

    // Display an error message if dashboard data cannot be loaded
    $("dash-error").textContent =
      "We couldn't load your dashboard. Please refresh the page.";
  }

})(); // Immediately Invoked Function Expression (IIFE)