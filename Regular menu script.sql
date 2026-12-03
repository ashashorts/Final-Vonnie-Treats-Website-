-- All of my treats 
USE vonnie_db;

ALTER TABLE menu_items
  ADD COLUMN vegan_available TINYINT(1)   NOT NULL DEFAULT 0,
  ADD COLUMN vegan_price     DECIMAL(6,2) NULL,
  ADD COLUMN vegan_allergens VARCHAR(255) NOT NULL DEFAULT '';

ALTER TABLE orders
  ADD COLUMN is_vegan TINYINT(1) NOT NULL DEFAULT 0 AFTER menu_item_id;
  
-- Payment 
CREATE TABLE IF NOT EXISTS orders (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT NOT NULL,
  menu_item_id INT NOT NULL,
  is_vegan     TINYINT(1) NOT NULL DEFAULT 0,
  quantity     INT NOT NULL,
  pickup_date  DATE NOT NULL,
  notes        VARCHAR(300) NOT NULL DEFAULT '',
  payment_method ENUM('Pay at pickup','Cash App','Zelle') NOT NULL DEFAULT 'Pay at pickup',
  payment_status ENUM('Unpaid','Paid') NOT NULL DEFAULT 'Unpaid',
  status       ENUM('Pending','Baking','Ready','Picked Up') NOT NULL DEFAULT 'Pending',
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)      REFERENCES users(id)      ON DELETE CASCADE,
  FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
);
-- Starter menu 
INSERT IGNORE INTO menu_items (category, name, price, allergens) VALUES
('cookies', 'Chocolate Chip Cookie', 3.00, 'Milk, Eggs, Wheat'),
('cookies', 'Sugar Cookie', 3.00, 'Milk, Eggs, Wheat'),
('cookies', 'Oatmeal Raisin Cookie', 3.00, 'Milk, Eggs, Wheat, Cinnamon'),
('cookies', 'Oatmeal Craisin Cookie', 3.00, 'Milk, Eggs, Wheat, Cinnamon'),
('cookies', 'Snickerdoodle Cookie', 3.00, 'Milk, Eggs, Wheat, Cinnamon'),
('seasonal', 'Oatmeal Cream Pie Cookie', 3.00, 'Milk, Eggs, Wheat, Cinnamon'),
('cookies', 'Hershey Kiss Delight Cookie', 3.00, 'Milk, Eggs, Wheat, Soy'),
('seasonal', 'Triple Chocolate Peppermint Cookie', 3.00, 'Milk, Eggs, Wheat, Soy'),
('brownies', 'Red Velvet Cheesecake Brownie', 5.50, 'Milk, Eggs, Wheat, Soy'),
('brownies', 'Fudge Brownie', 5.50, 'Milk, Eggs, Wheat, Soy'),
('seasonal', 'Fudge Sweet Potato Brownie', 5.50, 'Rice Milk, Wheat'),
('cakes', 'Strawberry Shortcake Cake', 45.00, 'Milk, Eggs, Wheat, Soy'),
('cakes', 'Cheesecake', 35.00, 'Milk, Eggs, Wheat, Soy'),
('cakes', 'Vanilla Cake', 40.00, 'Milk, Eggs, Wheat, Soy'),
('cakes', 'Chocolate Cake', 40.00, 'Milk, Eggs, Wheat, Soy'),
('cupcakes', 'Vanilla Cupcake', 3.50, 'Milk, Eggs, Wheat, Soy'),
('cupcakes', 'Chocolate Cupcake', 3.50, 'Milk, Eggs, Wheat, Soy'),
('seasonal', 'Apple Cinnamon Roll Muffin', 3.25, 'Milk, Eggs, Wheat, Soy'),
('loaves', 'Banana Bread Loaf', 16.00, 'Milk, Eggs, Wheat'),
('loaves', 'Lemon Loaf', 16.00, 'Milk, Eggs, Wheat'),
('loaves', 'Sandwich Bread Loaf', 18.00, 'Milk, Eggs, Wheat');


