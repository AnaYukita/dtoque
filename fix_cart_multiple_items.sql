-- FIX: Permitir múltiplos itens diferentes no carrinho
-- Problema: Constraints conflitantes impedem adicionar mais de um item

-- 1. Remover TODAS as constraints antigas que causam conflito
ALTER TABLE cart_items DROP CONSTRAINT IF EXISTS cart_items_user_id_book_id_key;
ALTER TABLE cart_items DROP CONSTRAINT IF EXISTS cart_items_user_book_unique;
ALTER TABLE cart_items DROP CONSTRAINT IF EXISTS cart_items_user_product_unique;

-- 2. Remover índices parciais antigos (se existirem)
DROP INDEX IF EXISTS idx_cart_items_book;
DROP INDEX IF EXISTS idx_cart_items_product;

-- 3. Garantir que as colunas existem
ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS product_id UUID REFERENCES products(id) ON DELETE CASCADE;
ALTER TABLE cart_items ALTER COLUMN book_id DROP NOT NULL;

-- 4. Criar índices parciais corretos (permitem múltiplos itens diferentes)
-- Esses índices garantem que:
-- - Um usuário não pode adicionar o MESMO livro duas vezes
-- - Um usuário não pode adicionar o MESMO produto duas vezes
-- - MAS pode adicionar vários livros E produtos diferentes
CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_user_book 
ON cart_items (user_id, book_id) 
WHERE book_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_user_product 
ON cart_items (user_id, product_id) 
WHERE product_id IS NOT NULL;
