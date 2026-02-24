-- 1. Reparar colunas
ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS product_id UUID REFERENCES products(id) ON DELETE CASCADE;
ALTER TABLE cart_items ALTER COLUMN book_id DROP NOT NULL;

-- 2. Limpar restrições antigas que causam conflito
ALTER TABLE cart_items DROP CONSTRAINT IF EXISTS cart_items_user_id_book_id_key;
ALTER TABLE cart_items DROP CONSTRAINT IF EXISTS cart_items_user_book_unique;
ALTER TABLE cart_items DROP CONSTRAINT IF EXISTS cart_items_user_product_unique;

-- 3. Criar restrições oficiais que o Supabase/Postgres reconhecem para o ON CONFLICT
-- O ON CONFLICT exige uma CONSTRAINT real (ou um índice único com nome específico)
ALTER TABLE cart_items 
ADD CONSTRAINT cart_items_user_book_unique UNIQUE (user_id, book_id);

ALTER TABLE cart_items 
ADD CONSTRAINT cart_items_user_product_unique UNIQUE (user_id, product_id);
