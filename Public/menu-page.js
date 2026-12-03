/* Builds the menu from the database (/api/menu) */
(async function () {

  const LABELS = {
    cookies: "Cookies",
    brownies: "Brownies",
    cakes: "Cakes",
    cupcakes: "Cupcakes",
    loaves: "Loaves",
    seasonal: "Seasonal"
  };

  const nav = document.getElementById("category-nav");
  const sections = document.getElementById("menu-sections");

  // Prevent HTML injection
  const esc = s =>
    String(s).replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));

  let items;

  try {
    items = (await (await fetch("/api/menu")).json()).items;
  } catch (e) {
    sections.innerHTML =
      '<p class="empty-note">The menu couldn\'t load. Please refresh the page.</p>';
    return;
  }

  const cats = Object.keys(LABELS);

  /* ------------------------------
     Category Navigation
  ------------------------------ */
  nav.innerHTML = cats.map((c, i) =>
    `<button class="category-btn${i === 0 ? " active" : ""}"
             data-category="${c}">
      ${LABELS[c]}
    </button>`
  ).join("");

  /* ------------------------------
     Menu Sections
  ------------------------------ */
  sections.innerHTML = cats.map((c, i) => {

    const list = items.filter(it => it.category === c);

    const body = list.length
      ? list.map(it => `

        <div class="menu-item">

          <button class="menu-header" type="button">
            <span>${esc(it.name)}</span>
            <span class="symbol">+</span>
          </button>

          <div class="menu-content">

            ${
              it.image
                ? `<img class="menu-thumb"
                       src="/images/${esc(it.image)}"
                       alt="${esc(it.name)}">`
                : ""
            }

            <h4>Regular ${esc(it.name)}</h4>
            <p class="price">$${Number(it.price).toFixed(2)}</p>

            <h4>⚠ Allergen Warning</h4>

            <div class="badges">
              ${(it.allergens || [])
                .map(a => `<span>${esc(a)}</span>`)
                .join("")}
            </div>

            ${
              it.vegan
                ? `
                <hr class="menu-divider">

                <h4>🌱 Vegan ${esc(it.name)}</h4>
                <p class="price">$${Number(it.vegan.price).toFixed(2)}</p>

                <h4>⚠ Allergen Warning</h4>

                <div class="badges">
                  ${(it.vegan.allergens || [])
                    .map(a => `<span>${esc(a)}</span>`)
                    .join("")}
                </div>
                `
                : ""
            }

            <div class="menu-actions">

              <a href="/orderform.html?item=${it.id}"
                 class="order-btn">
                 Order This Treat
              </a>


            </div>

          </div>

        </div>

      `).join("")
      : '<p class="empty-note">New treats are coming to this shelf soon!</p>';

    return `
      <div class="category-section${i === 0 ? " active" : ""}"
           id="${c}">
        ${body}
      </div>
    `;

  }).join("");

  /* ------------------------------
     Category Switching
  ------------------------------ */
  nav.addEventListener("click", e => {

    const btn = e.target.closest(".category-btn");
    if (!btn) return;

    nav.querySelectorAll(".category-btn").forEach(b => {
      b.classList.toggle("active", b === btn);
    });

    sections.querySelectorAll(".category-section").forEach(s => {
      s.classList.toggle(
        "active",
        s.id === btn.dataset.category
      );
    });
  });

  /* ------------------------------
     Expand / Collapse Menu Items
  ------------------------------ */
  sections.addEventListener("click", e => {

    const header = e.target.closest(".menu-header");
    if (!header) return;

    const item = header.parentElement;
    const open = !item.classList.contains("active");

    sections.querySelectorAll(".menu-item").forEach(m => {
      m.classList.remove("active");

      const symbol = m.querySelector(".symbol");
      if (symbol) symbol.textContent = "+";
    });

    if (open) {
      item.classList.add("active");
      header.querySelector(".symbol").textContent = "−";
    }

  });

})();