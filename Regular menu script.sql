-- =====================================================
-- Vonnie Treats Menu Enhancements
-- Adds vegan options and populates the bakery menu
-- with starter items.
-- =====================================================

-- Select the Vonnie Treats database
USE vonnie_db;

-- =====================================================
-- MODIFY MENU_ITEMS TABLE
-- Adds support for vegan versions of menu items.
-- =====================================================
ALTER TABLE menu_items

  -- Indicates whether a vegan version is available
  ADD COLUMN vegan_available TINYINT(1)
  NOT NULL DEFAULT 0,

  -- Stores the price of the vegan version
  ADD COLUMN vegan_price DECIMAL(6,2)
  NULL,

  -- Stores allergen information specific to the vegan version
  ADD COLUMN vegan_allergens VARCHAR(255)
  NOT NULL DEFAULT '';

-- =====================================================
-- MODIFY ORDERS TABLE
-- Tracks whether the customer ordered the vegan version
-- of a menu item.
-- =====================================================
ALTER TABLE orders

  -- Stores vegan selection
  -- 0 = Regular version
  -- 1 = Vegan version
  ADD COLUMN is_vegan TINYINT(1)
  NOT NULL DEFAULT 0
  AFTER menu_item_id;

-- =====================================================
-- INSERT STARTER MENU ITEMS
-- Populates the menu with bakery products available
-- for customer orders.
-- =====================================================
INSERT IGNORE INTO menu_items
(category, name, price, allergens)
VALUES

-- ===================
-- COOKIES
-- ===================
('cookies', 'Chocolate Chip Cookie', 3.00, 'Milk, Eggs, Wheat'),
('cookies', 'Sugar Cookie', 3.00, 'Milk, Eggs, Wheat'),
('cookies', 'Oatmeal Raisin Cookie', 3.00, 'Milk, Eggs, Wheat, Cinnamon'),
('cookies', 'Oatmeal Craisin Cookie', 3.00, 'Milk, Eggs, Wheat, Cinnamon'),
('cookies', 'Snickerdoodle Cookie', 3.00, 'Milk, Eggs, Wheat, Cinnamon'),
('cookies', 'Hershey Kiss Delight Cookie', 3.00, 'Milk, Eggs, Wheat, Soy'),

-- ===================
-- BROWNIES
-- ===================
('brownies', 'Red Velvet Cheesecake Brownie', 5.50, 'Milk, Eggs, Wheat, Soy'),
('brownies', 'Fudge Brownie', 5.50, 'Milk, Eggs, Wheat, Soy'),

-- ===================
-- CAKES
-- ===================
('cakes', 'Strawberry Shortcake Cake', 45.00, 'Milk, Eggs, Wheat, Soy'),
('cakes', 'Cheesecake', 35.00, 'Milk, Eggs, Wheat, Soy'),
('cakes', 'Vanilla Cake', 40.00, 'Milk, Eggs, Wheat, Soy'),
('cakes', 'Chocolate Cake', 40.00, 'Milk, Eggs, Wheat, Soy'),

-- ===================
-- CUPCAKES
-- ===================
('cupcakes', 'Vanilla Cupcake', 3.50, 'Milk, Eggs, Wheat, Soy'),
('cupcakes', 'Chocolate Cupcake', 3.50, 'Milk, Eggs, Wheat, Soy'),

-- ===================
-- LOAVES
-- ===================
('loaves', 'Banana Bread Loaf', 16.00, 'Milk, Eggs, Wheat'),
('loaves', 'Lemon Loaf', 16.00, 'Milk, Eggs, Wheat'),
('loaves', 'Sandwich Bread Loaf', 18.00, 'Milk, Eggs, Wheat'),

-- ===================
-- SEASONAL ITEMS
-- Limited-time or specialty treats
-- ===================
('seasonal', 'Oatmeal Cream Pie Cookie', 3.00, 'Milk, Eggs, Wheat, Cinnamon'),
('seasonal', 'Triple Chocolate Peppermint Cookie', 3.00, 'Milk, Eggs, Wheat, Soy'),
('seasonal', 'Fudge Sweet Potato Brownie', 5.50, 'Rice Milk, Wheat'),
('seasonal', 'Apple Cinnamon Roll Muffin', 3.25, 'Milk, Eggs, Wheat, Soy');


