-- Add missing columns required by new sales flow
ALTER TABLE IF EXISTS sales
  ADD COLUMN IF NOT EXISTS passcode VARCHAR(32),
  ADD COLUMN IF NOT EXISTS total_price NUMERIC(12,2);

ALTER TABLE IF EXISTS sale_items
  ADD COLUMN IF NOT EXISTS unit_price NUMERIC(12,2);

ALTER TABLE IF EXISTS customer_items
  ADD COLUMN IF NOT EXISTS customer_id INTEGER;

ALTER TABLE IF EXISTS batches
  ADD COLUMN IF NOT EXISTS price NUMERIC(12,2);

-- Optional: add index for passcode lookups
CREATE INDEX IF NOT EXISTS idx_sales_passcode ON sales(passcode);
