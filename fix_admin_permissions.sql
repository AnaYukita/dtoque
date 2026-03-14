-- 1. Adicionar coluna is_admin na tabela profiles (se não existir)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT FALSE;

-- 2. Criar função robusta para verificar se é admin
CREATE OR REPLACE FUNCTION is_admin() 
RETURNS BOOLEAN AS $$
DECLARE
  _is_admin BOOLEAN;
BEGIN
  SELECT is_admin INTO _is_admin FROM public.profiles WHERE id = auth.uid();
  RETURN COALESCE(_is_admin, FALSE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Promover sofaixinhas@gmail.com para Admin
UPDATE public.profiles 
SET is_admin = TRUE 
WHERE email = 'sofaixinhas@gmail.com';

-- 4. Aplicar Políticas de Super-Admin em várias tabelas
-- Isso permite deletar livros e limpar relações mesmo que existam dependências

-- Books
DROP POLICY IF EXISTS "Admin full access on books" ON books;
CREATE POLICY "Admin full access on books" ON books FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- User Books
DROP POLICY IF EXISTS "Admin full access on user_books" ON user_books;
CREATE POLICY "Admin full access on user_books" ON user_books FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Chapters
DROP POLICY IF EXISTS "Admin full access on chapters" ON chapters;
CREATE POLICY "Admin full access on chapters" ON chapters FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Cart Items
DROP POLICY IF EXISTS "Admin full access on cart_items" ON cart_items;
CREATE POLICY "Admin full access on cart_items" ON cart_items FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Order Items
DROP POLICY IF EXISTS "Admin full access on order_items" ON order_items;
CREATE POLICY "Admin full access on order_items" ON order_items FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Orders
DROP POLICY IF EXISTS "Admin full access on orders" ON orders;
CREATE POLICY "Admin full access on orders" ON orders FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Perfil: Admin pode ver todos os perfis
DROP POLICY IF EXISTS "Admin view all profiles" ON profiles;
CREATE POLICY "Admin view all profiles" ON profiles FOR SELECT TO authenticated USING (is_admin());
