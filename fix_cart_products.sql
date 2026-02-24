-- Add product_id to cart_items
ALTER TABLE cart_items
ADD COLUMN IF NOT EXISTS product_id UUID REFERENCES products(id) ON DELETE CASCADE;

-- Make book_id nullable to allow adding products without a book
ALTER TABLE cart_items
ALTER COLUMN book_id DROP NOT NULL;

-- Remove old unique constraint if it exists (usually named based on columns)
-- DROP CONSTRAINT IF EXISTS cart_items_user_id_book_id_key;

-- Create a more flexible unique constraint
-- This allows one entry per user/book OR user/product combination
-- Note: Depending on your current constraints, you might need to adjust names
ALTER TABLE cart_items DROP CONSTRAINT IF EXISTS cart_items_user_id_book_id_key;

-- We'll use a unique index instead to handle the nulls correctly
CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_items_book ON cart_items (user_id, book_id) WHERE book_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_items_product ON cart_items (user_id, product_id) WHERE product_id IS NOT NULL;
