/* ============================================================
   SITE CHROME: Header, Navigation Menu, Theme Toggle,
   Footer, and User Authentication Display

   Every page loads this script first. Other scripts can
   wait for window.VTReady, which provides user information
   and utility functions.
============================================================ */
(function () {

  /* ==========================================
     Navigation Configuration
     Defines all pages shown in the site's
     navigation menu.
  ========================================== */
  const NAV = [
    ["/index.html", "brownie.png", "Home"],
    ["/about.html", "cupcake.png", "About"],
    ["/menu.html", "bundt_cake.png", "Menu"],
    ["/contact.html", "donut.png", "Contact"],
    ["/orderform.html", "cinnamon_roll.png", "Order Form", true],
    ["/customerdashboard.html", "cheesecake.png", "Customer Dashboard", true]
  ];

  /* ==========================================
     Security Utility
     Escapes special HTML characters to help
     prevent cross-site scripting (XSS) attacks.
  ========================================== */
  const esc = s =>
    String(s).replace(/[&<>\"']/g, c =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "'"
      }[c])
    );

  /* ==========================================
     Local Storage Helper
     Safely reads and writes user preferences.
  ========================================== */
  const store = {

    // Retrieve saved value from local storage
    get: k => {
      try {
        return localStorage.getItem(k);
      } catch (e) {
        return null;
      }
    },

    // Save value to local storage
    set: (k, v) => {
      try {
        localStorage.setItem(k, v);
      } catch (e) {}
    }
  };

  /* ==========================================
     Main Site Initialization
  ========================================== */
  async function init() {

    // Restore previously selected theme
    if (store.get("website_theme") === "dark_mode") {
      document.body.classList.add("dark_mode");
    }

    /* ==========================================
       Retrieve Logged-In User Information
    ========================================== */
    let user = null;

    try {
      user = (await (await fetch("/api/me")).json()).user;
    } catch (e) {}

    /* ==========================================
       Determine Current Page
       Used for highlighting the active menu item.
    ========================================== */
    let here = location.pathname.toLowerCase();

    if (here === "/") {
      here = "/index.html";
    }

    /* ==========================================
       Build Navigation Menu
    ========================================== */
    const links = NAV.map(([href, img, label, locked]) =>
      `<a href="${href}"${here === href ? ' aria-current="page"' : ""}>
         <img src="/images/${img}"
              class="menu-icon"
              alt="">
         ${label}
         ${locked && !user ? " 🔒" : ""}
       </a>`
    ).join("");

    /* ==========================================
       Build Authentication Section
       Shows Login/Register OR username/logout.
    ========================================== */
    const account = user

      ? `<div class="account-links">
           <span class="welcome-chip">
             Hi, ${esc(user.username)} 🧁
           </span>
           <a href="/logout"
              class="account-btn">
             Logout
           </a>
         </div>`

      : `<div class="account-links">
           <a href="/register.html"
              class="account-btn">
              Register
           </a>
           <a href="/login.html"
              class="account-btn">
              Login
           </a>
         </div>`;

    /* ==========================================
       Insert Site Header and Navigation
       Dynamically added to every page.
    ========================================== */
    document.body.insertAdjacentHTML(
      "afterbegin",
      `
      <!-- Theme toggle button -->
      <button id="theme_toggler"
              class="theme-btn"
              type="button">
        Dark or Light mode
      </button>

      <!-- Mobile navigation menu button -->
      <button id="menu-toggle"
              class="menu-toggle"
              type="button"
              aria-expanded="false"
              aria-controls="dropdown-nav">
        Menu
      </button>

      <!-- Main navigation menu -->
      <nav class="dropdown-nav"
           id="dropdown-nav"
           aria-label="Main">
        ${links}
      </nav>

      <!-- Website header -->
      <header class="site-header">

        <a class="logo"
           href="/index.html">

          <img src="/images/vonniewebsitepicture.png"
               alt="Vonnie Treats logo"
               class="logo-img">

          <h1>Vonnie Treats</h1>

        </a>

        ${account}

      </header>
      `
    );

    /* ==========================================
       Insert Website Footer
    ========================================== */
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <footer class="site-footer">
        <p>&copy; 2026 Vonnie Treats</p>
      </footer>
      `
    );

    /* ==========================================
       Theme Toggle Functionality
       Allows users to switch between
       light mode and dark mode.
    ========================================== */
    document.getElementById("theme_toggler")
      .addEventListener("click", () => {

        const dark =
          document.body.classList.toggle("dark_mode");

        store.set(
          "website_theme",
          dark ? "dark_mode" : "default"
        );
      });

    /* ==========================================
       Mobile Navigation Menu Controls
    ========================================== */
    const toggle =
      document.getElementById("menu-toggle");

    const nav =
      document.getElementById("dropdown-nav");

    // Show or hide navigation menu
    const setMenu = open => {

      nav.style.display =
        open ? "flex" : "none";

      toggle.setAttribute(
        "aria-expanded",
        open
      );
    };

    // Toggle menu when button is clicked
    toggle.addEventListener("click", () =>
      setMenu(nav.style.display !== "flex")
    );

    // Close menu when Escape key is pressed
    document.addEventListener("keydown", e => {

      if (e.key === "Escape") {
        setMenu(false);
      }
    });

    // Close menu when user clicks outside it
    document.addEventListener("click", e => {

      if (
        !nav.contains(e.target) &&
        e.target !== toggle
      ) {
        setMenu(false);
      }
    });

    /* ==========================================
       Make User Information Available
       to Other Scripts Across the Site
    ========================================== */
    window.VT = {
      user,
      esc
    };

    return window.VT;
  }

  /* ==========================================
     Global Promise
     Other pages can wait for initialization
     before running their own scripts.
  ========================================== */
  window.VTReady = init();

})(); // Immediately Invoked Function Expression (IIFE)