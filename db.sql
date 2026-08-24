CREATE DATABASE IF NOT EXISTS food_order;
USE food_order;
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(50),
  customer_name VARCHAR(100),
  items TEXT,
  total INT,
  payment_method VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);