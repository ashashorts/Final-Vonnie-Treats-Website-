/* ==================================================
   VONNIE TREATS SERVER
   Express + MySQL + sessions.
   - Passwords hashed with PBKDF2 and a unique salt per user
   - Session cookie has NO maxAge, so the login lasts until
     the browser is closed or the user logs out
   - /orderform.html and /customerdashboard.html need a login
================================================== */
require("dotenv").config();
const path = require("path");
const crypto = require("crypto");
const { promisify } = require("util");
const express = require("express");
const session = require("express-session");
const mysql = require("mysql2/promise");

const pbkdf2 = promisify(crypto.pbkdf2);
const app = express();
const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, "public");

if (!process.env.SESSION_SECRET) {
  console.error("Missing SESSION_SECRET. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

/* ---------- Database ---------- */
const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  allowPublicKeyRetrieval: true, // needed for MySQL 8 on a local connection
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "vonnie_db",
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true // DATE columns come back as "YYYY-MM-DD"
});

/* ---------- Middleware ---------- */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  name: "vt.sid",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" }
  // no maxAge => session cookie, cleared when the browser closes
}));

/* ---------- Helpers ---------- */
const HASH = { iterations: 210000, length: 64, digest: "sha512" };
const hashPassword = async (pw, salt) =>
  (await pbkdf2(pw, salt, HASH.iterations, HASH.length, HASH.digest)).toString("hex");

const startSession = (req, user) => new Promise((resolve, reject) => {
  req.session.regenerate(err => {
    if (err) return reject(err);
    req.session.user = user;
    req.session.save(err2 => (err2 ? reject(err2) : resolve()));
  });
});

const requireAuth = (req, res, next) =>
  req.session.user ? next() : res.status(401).json({ error: "Please log in first." });

const protectedPage = file => (req, res) => {
  if (!req.session.user) return res.status(401).sendFile(path.join(PUBLIC, "gate.html"));
  res.sendFile(path.join(PUBLIC, file));
};

const localDate = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/* ---------- Protected pages (must come BEFORE express.static) ---------- */
app.get("/orderform.html", protectedPage("orderform.html"));
app.get("/customerdashboard.html", protectedPage("customerdashboard.html"));
app.get("/profile", (req, res) => res.redirect("/customerdashboard.html"));
app.get("/orderform", protectedPage("orderform.html"));
app.get("/customerdashboard", protectedPage("customerdashboard.html"));
app.use(express.static(PUBLIC, { extensions: ["html"] }));

/* ---------- Auth ---------- */
app.post("/api/register", async (req, res) => {
  const username = String(req.body.username || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!/^[A-Za-z0-9_]{3,20}$/.test(username))
    return res.status(400).json({ error: "Username must be 3-20 letters, numbers, or underscores." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 100)
    return res.status(400).json({ error: "Please enter a valid email address." });
  if (password.length < 8 || password.length > 100)
    return res.status(400).json({ error: "Password must be at least 8 characters." });

  const salt = crypto.randomBytes(16).toString("hex");
  const hash = await hashPassword(password, salt);
  try {
    const [result] = await db.query(
      "INSERT INTO users (username, email, password_hash, salt) VALUES (?,?,?,?)",
      [username, email, hash, salt]
    );
    await startSession(req, { id: result.insertId, username });
    res.status(201).json({ ok: true, user: { username } });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY")
      return res.status(409).json({ error: "That username or email is already registered." });
    throw err;
  }
});

app.post("/api/login", async (req, res) => {
  const who = String(req.body.username || "").trim();
  const password = String(req.body.password || "");
  const fail = () => res.status(401).json({ error: "Incorrect username or password." });
  if (!who || !password) return fail();

  const [rows] = await db.query(
    "SELECT id, username, password_hash, salt FROM users WHERE username = ? OR email = ? LIMIT 1",
    [who, who.toLowerCase()]
  );
  if (!rows.length) return fail();

  const user = rows[0];
  const attempt = Buffer.from(await hashPassword(password, user.salt), "hex");
  const stored = Buffer.from(user.password_hash, "hex");
  if (attempt.length !== stored.length || !crypto.timingSafeEqual(attempt, stored)) return fail();

  await startSession(req, { id: user.id, username: user.username });
  res.json({ ok: true, user: { username: user.username } });
});

app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("vt.sid");
    res.redirect("/login.html?loggedout=1");
  });
});

app.get("/api/me", (req, res) => {
  res.json({ user: req.session.user ? { username: req.session.user.username } : null });
});

/* ---------- Menu (public) ---------- */
app.get("/api/menu", async (req, res) => {
  const [rows] = await db.query(
    `SELECT id, category, name, price, allergens, image,
            vegan_available, vegan_price, vegan_allergens FROM menu_items
     WHERE available = 1
     ORDER BY FIELD(category,'cookies','brownies','cakes','cupcakes','loafs'), name`
  );
  const splitList = str => (str ? str.split(",").map(a => a.trim()).filter(Boolean) : []);
  res.json({
    items: rows.map(({ vegan_available, vegan_price, vegan_allergens, ...r }) => ({
      ...r,
      price: Number(r.price),
      allergens: splitList(r.allergens),
      // null when the treat has no vegan version
      vegan: vegan_available && vegan_price != null
        ? { price: Number(vegan_price), allergens: splitList(vegan_allergens) }
        : null
    }))
  });
});

/* ---------- Orders: CRUD (login required) ---------- */
const ORDER_SELECT = `
  SELECT o.id, o.menu_item_id, o.is_vegan,
         IF(o.is_vegan, CONCAT('Vegan ', m.name), IF(m.vegan_available, CONCAT('Regular ', m.name), m.name)) AS item_name,
         IF(o.is_vegan, m.vegan_price, m.price) AS price, o.quantity,
         o.pickup_date, o.notes, o.status, o.payment_method, o.payment_status, o.created_at,
         (IF(o.is_vegan, m.vegan_price, m.price) * o.quantity) AS total
  FROM orders o JOIN menu_items m ON m.id = o.menu_item_id`;

const shapeOrder = r => ({ ...r, is_vegan: !!r.is_vegan, price: Number(r.price), total: Number(r.total) });

const PAYMENT_METHODS = ["Pay at pickup", "Cash App", "Zelle"];

async function validateOrder(body) {
  const menu_item_id = Number(body.menu_item_id);
  const quantity = Number(body.quantity);
  const pickup_date = String(body.pickup_date || "");
  const notes = String(body.notes || "").trim();
  const payment_method = String(body.payment_method || "");
  const is_vegan = body.is_vegan === true || body.is_vegan === 1 || body.is_vegan === "1" || body.is_vegan === "true";

  if (!Number.isInteger(menu_item_id)) return { error: "Please choose a treat." };
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100)
    return { error: "Quantity must be a whole number from 1 to 100." };
  const parsed = new Date(pickup_date + "T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(pickup_date) || isNaN(parsed) || parsed.toISOString().slice(0, 10) !== pickup_date)
    return { error: "Please choose a valid pickup date." };
  if (pickup_date < localDate(1))
    return { error: "Pickup must be tomorrow or later. Treats are baked fresh to order." };
  if (notes.length > 300) return { error: "Special requests must be 300 characters or fewer." };
  if (!PAYMENT_METHODS.includes(payment_method)) return { error: "Please choose how you will pay." };

  const [found] = await db.query(
    "SELECT id, vegan_available, vegan_price FROM menu_items WHERE id = ? AND available = 1", [menu_item_id]);
  if (!found.length) return { error: "That treat is not available." };
  if (is_vegan && !(found[0].vegan_available && found[0].vegan_price != null))
    return { error: "That treat doesn't come in a vegan version." };
  return { value: { menu_item_id, quantity, pickup_date, notes, payment_method, is_vegan: is_vegan ? 1 : 0 } };
}

const orderId = req => {
  const id = Number(req.params.id);
  return Number.isInteger(id) ? id : null;
};

app.get("/api/orders", requireAuth, async (req, res) => {
  const [rows] = await db.query(
    ORDER_SELECT + " WHERE o.user_id = ? ORDER BY o.pickup_date ASC, o.id DESC",
    [req.session.user.id]
  );
  res.json({ orders: rows.map(shapeOrder) });
});

app.post("/api/orders", requireAuth, async (req, res) => {

  console.log("POST /api/orders HIT");

  console.log("REQUEST BODY:", req.body);

  const { error, value } = await validateOrder(req.body);

  console.log("VALIDATED:", value);

  if (error) {
    return res.status(400).json({ error });
  }

  console.log("INSERTING PAYMENT:", value.payment_method);

  const [result] = await db.query(
    "INSERT INTO orders (user_id, menu_item_id, is_vegan, quantity, pickup_date, notes, payment_method) VALUES (?,?,?,?,?,?,?)",
    [
      req.session.user.id,
      value.menu_item_id,
      value.is_vegan,
      value.quantity,
      value.pickup_date,
      value.notes,
      value.payment_method
    ]
  );

  const [rows] = await db.query(
    ORDER_SELECT + " WHERE o.id = ?",
    [result.insertId]
  );

  console.log("AFTER INSERT:", rows[0]);

  res.status(201).json({
    order: shapeOrder(rows[0])
  });
});

app.put("/api/orders/:id", requireAuth, async (req, res) => {
  const id = orderId(req);
  const [own] = await db.query("SELECT status FROM orders WHERE id = ? AND user_id = ?", [id, req.session.user.id]);
  if (!own.length) return res.status(404).json({ error: "Order not found." });
  if (own[0].status !== "Pending")
    return res.status(409).json({ error: "This order is already being made and can't be changed. Please contact us." });

  const { error, value } = await validateOrder(req.body);
  if (error) return res.status(400).json({ error });
  await db.query(
    "UPDATE orders SET menu_item_id=?, is_vegan=?, quantity=?, pickup_date=?, notes=?, payment_method=? WHERE id=? AND user_id=?",
    [value.menu_item_id, value.is_vegan, value.quantity, value.pickup_date, value.notes, value.payment_method, id, req.session.user.id]
  );
  const [rows] = await db.query(ORDER_SELECT + " WHERE o.id = ?", [id]);
  res.json({ order: shapeOrder(rows[0]) });
});

app.delete("/api/orders/:id", requireAuth, async (req, res) => {
  const id = orderId(req);
  const [own] = await db.query("SELECT status FROM orders WHERE id = ? AND user_id = ?", [id, req.session.user.id]);
  if (!own.length) return res.status(404).json({ error: "Order not found." });
  if (own[0].status !== "Pending")
    return res.status(409).json({ error: "This order is already being made and can't be cancelled here. Please contact us." });
  await db.query("DELETE FROM orders WHERE id = ? AND user_id = ?", [id, req.session.user.id]);
  res.json({ ok: true });
});

/* ---------- Dashboard data ---------- */
app.get("/api/dashboard", requireAuth, async (req, res) => {
  const uid = req.session.user.id;
  const [[user]] = await db.query("SELECT username, email, created_at FROM users WHERE id = ?", [uid]);
  if (!user) return req.session.destroy(() => res.status(401).json({ error: "Please log in again." }));

  const [[stats]] = await db.query(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(o.status = 'Pending'), 0) AS pending,
            COALESCE(SUM(IF(o.is_vegan, m.vegan_price, m.price) * o.quantity), 0) AS spent
     FROM orders o JOIN menu_items m ON m.id = o.menu_item_id WHERE o.user_id = ?`, [uid]);
  const [recent] = await db.query(
    ORDER_SELECT + " WHERE o.user_id = ? ORDER BY o.created_at DESC, o.id DESC LIMIT 5", [uid]);
  const [next] = await db.query(
    ORDER_SELECT + ` WHERE o.user_id = ? AND o.pickup_date >= CURDATE() AND o.status <> 'Picked Up'
                     ORDER BY o.pickup_date ASC, o.id ASC LIMIT 1`, [uid]);

  res.json({
    user,
    stats: { total: Number(stats.total), pending: Number(stats.pending), spent: Number(stats.spent) },
    recent: recent.map(shapeOrder),
    next: next.length ? shapeOrder(next[0]) : null
  });
});

/* ---------- Errors ---------- */
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: "Something went wrong. Please try again." });
});

db.query("SELECT 1")
  .then(() => console.log("Database connected"))
  .catch(e => console.error("Could not connect to MySQL:", e.message));
  
console.log("SERVER FILE UPDATED");
app.listen(PORT, () => console.log(`Vonnie Treats running at http://localhost:${PORT}`));

async function loadOrders() {
  orders = (await api("/api/orders")).orders;

  console.log(orders);

  renderOrders();
}