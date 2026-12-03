-- RUN THIS ONCE in MySQL Workbench. Adds payment info to your existing orders table.
-- Old orders become "Pay at pickup" / "Unpaid".
USE vonnie_db;

ALTER TABLE orders
  ADD COLUMN payment_method ENUM('Pay at pickup','Cash App','Zelle') NOT NULL DEFAULT 'Pay at pickup',
  ADD COLUMN payment_status ENUM('Unpaid','Paid') NOT NULL DEFAULT 'Unpaid';

-- When a customer has paid you, mark their order (use the order number from the website):
-- UPDATE orders SET payment_status = 'Paid' WHERE id = 12;
-- (If Workbench shows error 1175, this works because id is the key column.)

SELECT id, user_id, menu_item_id, quantity, payment_method, payment_status, status FROM orders;