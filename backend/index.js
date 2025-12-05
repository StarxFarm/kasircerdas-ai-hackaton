import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import fetch from "node-fetch";
import { pool } from "./db.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || "devsecret";

// Middleware
app.use(cors());
app.use(express.json());

// ------------ INIT DATABASE (CREATE TABLE) ------------

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(100) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role ENUM('owner','cashier') DEFAULT 'owner',
      last_login_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      name VARCHAR(150) NOT NULL,
      price DECIMAL(12,2) DEFAULT 0,
      margin DECIMAL(12,2) DEFAULT 0,
      stock INT DEFAULT 0,
      status ENUM('active','paused') DEFAULT 'active',
      total_sold INT DEFAULT 0,
      last_sold_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS sales (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      product_id INT NOT NULL,
      quantity INT NOT NULL,
      date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    )
  `);

  console.log("Tabel MySQL sudah siap ✅");
}

initDb().catch((err) => {
  console.error("Gagal init DB:", err);
  process.exit(1);
});

// ------------ AUTH MIDDLEWARE ------------

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Token tidak ditemukan" });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, name, email, role }
    next();
  } catch (err) {
    return res.status(401).json({ message: "Token tidak valid" });
  }
}

// ------------ AUTH ROUTES ------------

// Register pemilik/kasir
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Nama, email, dan password wajib diisi" });
    }

    const [existing] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: "Email sudah terdaftar" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userRole = role === "cashier" ? "cashier" : "owner";

    const [result] = await pool.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
      [name, email, passwordHash, userRole]
    );

    const user = {
      id: result.insertId,
      name,
      email,
      role: userRole
    };

    const token = jwt.sign(user, JWT_SECRET, { expiresIn: "7d" });

    res.status(201).json({ user, token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Terjadi kesalahan di server" });
  }
});

// Login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email dan password wajib diisi" });
    }

    const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);
    if (rows.length === 0) {
      return res.status(400).json({ message: "Email atau password salah" });
    }

    const userRow = rows[0];
    const isMatch = await bcrypt.compare(password, userRow.password_hash);
    if (!isMatch) {
      return res.status(400).json({ message: "Email atau password salah" });
    }

    // update last_login_at (supaya login tercatat di DB)
    await pool.query("UPDATE users SET last_login_at = NOW() WHERE id = ?", [userRow.id]);

    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      role: userRow.role
    };

    const token = jwt.sign(user, JWT_SECRET, { expiresIn: "7d" });

    res.json({ user, token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Terjadi kesalahan di server" });
  }
});

// Get info user login sekarang
app.get("/api/auth/me", authMiddleware, async (req, res) => {
  res.json({ user: req.user });
});

// ------------ PRODUCTS ROUTES ------------

// GET semua produk milik user
app.get("/api/products", authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, price, margin, stock, status,
              total_sold AS totalSold,
              last_sold_at AS lastSoldAt
       FROM products
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal memuat produk" });
  }
});

// POST tambah produk
app.post("/api/products", authMiddleware, async (req, res) => {
  try {
    const { name, price, margin, stock } = req.body;
    if (!name) {
      return res.status(400).json({ message: "Nama produk wajib diisi" });
    }

    const [result] = await pool.query(
      "INSERT INTO products (user_id, name, price, margin, stock) VALUES (?, ?, ?, ?, ?)",
      [req.user.id, name, price ?? 0, margin ?? 0, stock ?? 0]
    );

    const [rows] = await pool.query(
      `SELECT id, name, price, margin, stock, status,
              total_sold AS totalSold,
              last_sold_at AS lastSoldAt
       FROM products
       WHERE id = ?`,
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal menambah produk" });
  }
});

// PUT update produk
app.put("/api/products/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, price, margin, stock, status } = req.body;

    const [existingRows] = await pool.query(
      "SELECT * FROM products WHERE id = ? AND user_id = ?",
      [id, req.user.id]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ message: "Produk tidak ditemukan" });
    }
    const existing = existingRows[0];

    const newName = name ?? existing.name;
    const newPrice = price ?? existing.price;
    const newMargin = margin ?? existing.margin;
    const newStock = stock ?? existing.stock;
    const newStatus = status ?? existing.status;

    await pool.query(
      "UPDATE products SET name = ?, price = ?, margin = ?, stock = ?, status = ? WHERE id = ? AND user_id = ?",
      [newName, newPrice, newMargin, newStock, newStatus, id, req.user.id]
    );

    const [rows] = await pool.query(
      `SELECT id, name, price, margin, stock, status,
              total_sold AS totalSold,
              last_sold_at AS lastSoldAt
       FROM products
       WHERE id = ?`,
      [id]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal mengupdate produk" });
  }
});

// PATCH ubah status (active/paused)
app.patch("/api/products/:id/status", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!["active", "paused"].includes(status)) {
      return res.status(400).json({ message: "Status tidak valid" });
    }

    const [existingRows] = await pool.query(
      "SELECT * FROM products WHERE id = ? AND user_id = ?",
      [id, req.user.id]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ message: "Produk tidak ditemukan" });
    }

    await pool.query(
      "UPDATE products SET status = ? WHERE id = ? AND user_id = ?",
      [status, id, req.user.id]
    );

    const [rows] = await pool.query(
      `SELECT id, name, price, margin, stock, status,
              total_sold AS totalSold,
              last_sold_at AS lastSoldAt
       FROM products
       WHERE id = ?`,
      [id]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal mengubah status produk" });
  }
});

// ------------ SALES ROUTES ------------

// GET riwayat penjualan
app.get("/api/sales", authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `
      SELECT
        s.id AS id,
        s.product_id AS productId,
        p.name AS productName,
        s.quantity AS quantity,
        s.date AS date
      FROM sales s
      JOIN products p ON p.id = s.product_id
      WHERE s.user_id = ?
      ORDER BY s.date DESC
      `,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal memuat penjualan" });
  }
});

// POST catat penjualan
app.post("/api/sales", authMiddleware, async (req, res) => {
  const { productId, quantity } = req.body;

  if (!productId || !quantity || quantity <= 0) {
    return res.status(400).json({ message: "Data penjualan tidak valid" });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [productRows] = await conn.query(
      "SELECT * FROM products WHERE id = ? AND user_id = ? FOR UPDATE",
      [productId, req.user.id]
    );
    if (productRows.length === 0) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({ message: "Produk tidak ditemukan" });
    }

    const product = productRows[0];
    const newStock = Math.max(0, product.stock - quantity);
    const newTotalSold = (product.total_sold || 0) + quantity;

    await conn.query(
      "UPDATE products SET stock = ?, total_sold = ?, last_sold_at = NOW() WHERE id = ?",
      [newStock, newTotalSold, productId]
    );

    await conn.query(
      "INSERT INTO sales (user_id, product_id, quantity) VALUES (?, ?, ?)",
      [req.user.id, productId, quantity]
    );

    await conn.commit();
    conn.release();

    res.status(201).json({ message: "Penjualan tercatat" });
  } catch (err) {
    console.error(err);
    try {
      await conn.rollback();
      conn.release();
    } catch (e) {
      console.error("Gagal rollback:", e);
    }
    res.status(500).json({ message: "Gagal mencatat penjualan" });
  }
});

// ------------ ANALYTICS ROUTES ------------

app.get("/api/analytics/summary", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const [[productRow]] = await pool.query(
      "SELECT COUNT(*) AS total FROM products WHERE user_id = ?",
      [userId]
    );
    const [[salesRow]] = await pool.query(
      "SELECT COUNT(*) AS total FROM sales WHERE user_id = ?",
      [userId]
    );
    const [[revenueRow]] = await pool.query(
      `
      SELECT COALESCE(SUM(p.price * s.quantity), 0) AS revenue
      FROM sales s
      JOIN products p ON p.id = s.product_id
      WHERE s.user_id = ?
      `,
      [userId]
    );
    const [topRows] = await pool.query(
      `
      SELECT id, name, total_sold AS totalSold
      FROM products
      WHERE user_id = ?
      ORDER BY total_sold DESC
      LIMIT 5
      `,
      [userId]
    );

    res.json({
      totalProducts: productRow.total,
      totalSalesCount: salesRow.total,
      totalRevenue: revenueRow.revenue,
      topProducts: topRows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal memuat ringkasan" });
  }
});

// ------------ AI ROUTE (KONEK PYTHON) ------------

const AI_BASE_URL = "http://localhost:8000";

app.post("/api/ai/recommend", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await pool.query(
      "SELECT id, name, total_sold, last_sold_at, stock, margin, status FROM products WHERE user_id = ?",
      [userId]
    );

    const payload = {
      products: rows.map((p) => ({
        id: String(p.id),
        name: p.name,
        total_sold: p.total_sold || 0,
        last_sold_at: p.last_sold_at
          ? new Date(p.last_sold_at).toISOString()
          : null,
        stock: p.stock || 0,
        margin: Number(p.margin || 0),
        status: p.status
      }))
    };

    const response = await fetch(`${AI_BASE_URL}/recommend-products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const text = await response.text();
      console.error("AI service error:", text);
      return res.status(500).json({ message: "Gagal menghubungi AI service" });
    }

    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Terjadi kesalahan pada AI endpoint" });
  }
});

// ------------ ROOT ------------

app.get("/", (req, res) => {
  res.send("KasirCerdas Backend API dengan Auth & MySQL aktif");
});

// Start server
app.listen(PORT, () => {
  console.log(`KasirCerdas backend berjalan di http://localhost:${PORT}`);
});
