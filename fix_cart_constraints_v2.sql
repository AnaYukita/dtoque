-- Remove the indexes we created earlier if they exist
DROP INDEX IF EXISTS idx_cart_items_book;
DROP INDEX IF EXISTS idx_cart_items_product;

-- Add explicit unique constraints
-- Note: In Postgres, UNIQUE constraints allow multiple NULLs, 
-- but they WORK for ON CONFLICT matching.
ALTER TABLE cart_items 
ADD CONSTRAINT cart_items_user_book_unique UNIQUE (user_id, book_id);

ALTER TABLE cart_items 
ADD CONSTRAINT cart_items_user_product_unique UNIQUE (user_id, product_id);
