-- =====================================================
-- Vonnie Treats Database
-- Creates tables for customer accounts and orders.
-- =====================================================

-- Select the Vonnie Treats database
USE vonnie_db;

-- =====================================================
-- USERS TABLE
-- Stores customer account information used for login,
-- registration, and account management.
-- =====================================================
CREATE TABLE IF NOT EXISTS users (

  -- Unique user identifier
  id INT AUTO_INCREMENT PRIMARY KEY,

  -- Customer username (must be unique)
  username VARCHAR(20) NOT NULL UNIQUE,

  -- Customer email address (must be unique)
  email VARCHAR(100) NOT NULL UNIQUE,

  -- Stores the hashed version of the user's password
  password_hash CHAR(128) NOT NULL,

  -- Unique salt used when generating password hashes
  salt CHAR(32) NOT NULL,

  -- Records when the account was created
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- ORDERS TABLE
-- Stores bakery orders placed by registered customers.
-- =====================================================
CREATE TABLE IF NOT EXISTS orders (

  -- Unique order identifier
  id INT AUTO_INCREMENT PRIMARY KEY,

  -- References the customer who placed the order
  user_id INT NOT NULL,

  -- References the bakery item selected from the menu
  menu_item_id INT NOT NULL,

  -- Quantity of the menu item ordered
  quantity INT NOT NULL,

  -- Date selected by the customer for pickup
  pickup_date DATE NOT NULL,

  -- Special instructions or customer requests
  notes VARCHAR(300) NOT NULL DEFAULT '',

  -- Current status of the order
  -- Pending: order received
  -- Baking: order is being prepared
  -- Ready: order is ready for pickup
  -- Picked Up: customer has received the order
  status ENUM(
    'Pending',
    'Baking',
    'Ready',
    'Picked Up'
  ) NOT NULL DEFAULT 'Pending',

  -- Records when the order was created
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  -- Foreign key linking an order to a customer
  FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE CASCADE,

  -- Foreign key linking an order to a menu item
  FOREIGN KEY (menu_item_id)
    REFERENCES menu_items(id)
);