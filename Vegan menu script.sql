-- =====================================================
-- Vonnie Treats Vegan Menu Updates
-- Updates existing menu items to include vegan options,
-- pricing, and allergen information.
-- =====================================================

-- Select the Vonnie Treats database
USE vonnie_db;

-- Disable safe update mode temporarily
-- This allows updates to be performed without requiring
-- a key column in the WHERE clause.
SET SQL_SAFE_UPDATES = 0;

-- =====================================================
-- Add Vegan Option: Chocolate Chip Cookie
-- =====================================================
UPDATE menu_items
SET vegan_available = 1,          -- Vegan version available
    vegan_price = 4.00,           -- Price of vegan version
    vegan_allergens = 'Wheat'     -- Allergens in vegan version
WHERE name = 'Chocolate Chip Cookie';

-- =====================================================
-- Add Vegan Option: Banana Bread Loaf
-- =====================================================
UPDATE menu_items
SET vegan_available = 1,          -- Vegan version available
    vegan_price = 18.00,          -- Price of vegan version
    vegan_allergens = 'Wheat'     -- Allergens in vegan version
WHERE name = 'Banana Bread Loaf';

-- =====================================================
-- Add Vegan Option: Oatmeal Raisin Cookie
-- =====================================================
UPDATE menu_items
SET vegan_available = 1,               -- Vegan version available
    vegan_price = 4.00,                -- Price of vegan version
    vegan_allergens = 'Wheat, Cinnamon'-- Allergens in vegan version
WHERE name = 'Oatmeal Raisin Cookie';

-- =====================================================
-- Add Vegan Option: Oatmeal Craisin Cookie
-- =====================================================
UPDATE menu_items
SET vegan_available = 1,          -- Vegan version available
    vegan_price = 4.00,           -- Price of vegan version
    vegan_allergens = 'Cinnamon'  -- Allergens in vegan version
WHERE name = 'Oatmeal Craisin Cookie';

-- Re-enable safe update mode after modifications
SET SQL_SAFE_UPDATES = 1;

-- =====================================================
-- Verify Menu Data
-- Displays all menu items along with their vegan
-- availability, vegan pricing, and allergen details.
-- =====================================================
SELECT
    id,                 -- Unique menu item identifier
    category,           -- Menu category
    name,               -- Name of bakery item
    price,              -- Standard item price
    vegan_available,    -- Indicates if vegan version exists
    vegan_price,        -- Price of vegan version
    vegan_allergens     -- Allergens for vegan version
FROM menu_items

-- Sort results by category and then item name
ORDER BY category, name;