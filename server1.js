const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// MySQL Connection
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Mohankrishna@1", // your MySQL password
  database: "food_order"
});

db.connect((err) => {
  if (err) {
    console.error("❌ MySQL Connection Error:", err);
  } else {
    console.log("✅ Connected to MySQL database!");
  }
});

// Save Order API
app.post("/save-order", (req, res) => {
  const { orderId, items, total, method } = req.body;
  const customerName = "Mohan"; // Replace with dynamic input later

  if (!orderId || !items || !total || !method) {
    return res.status(400).json({ message: "❌ Missing required fields" });
  }

  const sql = `
    INSERT INTO orders (order_id, customer_name, items, total, payment_method)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.query(
    sql,
    [orderId, customerName, JSON.stringify(items), total, method],
    (err, result) => {
      if (err) {
        console.error("❌ DB Insert Error:", err);
        return res.status(500).json({ message: "❌ Database error" });
      }
      res.json({ message: "✅ Order saved successfully", orderId });
    }
  );
});

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});