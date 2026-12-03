/* ======================================================
   Login and Registration Form Handler
   Handles user authentication, form submission,
   validation, and redirection after success.
====================================================== */
(function () {

  // Get references to the authentication form and message area
  const form = document.getElementById("auth-form");
  const msg = document.getElementById("form-msg");

  // Determine whether the page is in login or register mode
  const mode = form.dataset.mode;

  // Read any URL parameters passed to the page
  const params = new URLSearchParams(location.search);

  // Store the destination page that users should return to after login
  const next = params.get("next");

  // Security check:
  // Only allow safe internal redirects to prevent redirect attacks
  const safeNext = n =>
    (n && n.startsWith("/") && !n.startsWith("//") && !n.includes("\\"))
      ? n
      : null;

  // Display messages to the user and apply styling based on message type
  const show = (text, kind) => {
    msg.textContent = text;
    msg.className = "form-msg " + kind;
  };

  // Show a confirmation message if the user has just logged out
  if (params.get("loggedout")) {
    show("You've been logged out. See you soon!", "ok");
  }

  // Listen for form submission
  form.addEventListener("submit", async e => {

    // Prevent the browser's default page reload behavior
    e.preventDefault();

    // Disable the submit button to prevent duplicate submissions
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;

    // Clear any previous messages
    show("", "");

    try {

      // Send login or registration data to the server
      const res = await fetch(
        mode === "login"
          ? "/api/login"
          : "/api/register",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },

          // Convert form data into JSON format for the API
          body: JSON.stringify(
            Object.fromEntries(new FormData(form))
          )
        }
      );

      // Attempt to parse the server response as JSON
      const data = await res.json().catch(() => ({}));

      // Handle server-side errors
      if (!res.ok) {
        show(
          data.error || "Something went wrong. Please try again.",
          "error"
        );

        // Re-enable button so the user can try again
        btn.disabled = false;
        return;
      }

      // Display a success message based on the current mode
      show(
        mode === "login"
          ? "Welcome back!"
          : "Account created. Welcome to Vonnie Treats!",
        "ok"
      );

      // Small delay so the user can see the success message
      // before being redirected to their dashboard
      setTimeout(() => {
        location.href =
          safeNext(next) || "/customerdashboard.html";
      }, 600);

    } catch (err) {

      // Handle network/server connection failures
      show(
        "Couldn't reach the server. Check your connection and try again.",
        "error"
      );

      // Re-enable the button so the user can retry
      btn.disabled = false;
    }
  });

})(); // Immediately Invoked Function Expression (IIFE)