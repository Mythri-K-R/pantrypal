-- Add missing columns to customer_items
ALTER TABLE IF EXISTS customer_items
  ADD COLUMN IF NOT EXISTS batch_id INTEGER,
  ADD COLUMN IF NOT EXISTS quantity INTEGER,
  ADD COLUMN IF NOT EXISTS unit_price NUMERIC(12,2);
