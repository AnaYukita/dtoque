-- FIX: Grant full admin permissions to sofaixinhas@gmail.com
-- This ensures the admin can delete books even if other users have them in their cart or library.

-- 1. Create a function to check if the current user is the admin (safe way)
CREATE OR REPLACE FUNCTION is_admin() 
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (SELECT email FROM auth.users WHERE id = auth.uid()) = 'sofaixinhas@gmail.com';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Apply Admin Power to 'books' table
CREATE POLICY "Admin full access on books" 
ON books FOR ALL 
TO authenticated 
USING (is_admin()) 
WITH CHECK (is_admin());

-- 3. Apply Admin Power to 'user_books' table (The main blocker)
-- This allows the admin to clear linkages for any user
CREATE POLICY "Admin full access on user_books" 
ON user_books FOR ALL 
TO authenticated 
USING (is_admin()) 
WITH CHECK (is_admin());

-- 4. Apply Admin Power to 'chapters' table
CREATE POLICY "Admin full access on chapters" 
ON chapters FOR ALL 
TO authenticated 
USING (is_admin()) 
WITH CHECK (is_admin());

-- 5. Apply Admin Power to 'cart_items' table (The second main blocker)
CREATE POLICY "Admin full access on cart_items" 
ON cart_items FOR ALL 
TO authenticated 
USING (is_admin()) 
WITH CHECK (is_admin());

-- 6. Apply Admin Power to 'order_items' table
CREATE POLICY "Admin full access on order_items" 
ON order_items FOR ALL 
TO authenticated 
USING (is_admin()) 
WITH CHECK (is_admin());

-- 7. Apply Admin Power to 'orders' table
CREATE POLICY "Admin full access on orders" 
ON orders FOR ALL 
TO authenticated 
USING (is_admin()) 
WITH CHECK (is_admin());

-- Permissões de Admin concedidas com sucesso para sofaixinhas@gmail.com
