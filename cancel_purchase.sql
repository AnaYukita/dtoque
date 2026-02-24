
-- Cancel purchase for user "anafyukita@gmail.com"
DO $$
DECLARE
    v_user_id UUID;
BEGIN
    SELECT id INTO v_user_id FROM auth.users WHERE email = 'anafyukita@gmail.com';

    IF v_user_id IS NOT NULL THEN
        -- 1. Remove from Library
        DELETE FROM user_books 
        WHERE user_id = v_user_id 
        AND book_id IN (SELECT id FROM books WHERE title ILIKE '%Intimidade com Deus%');

        -- 2. Remove Orders (and automatically order items via cascade if set, otherwise need manual)
        DELETE FROM orders
        WHERE user_id = v_user_id
        AND id IN (
            SELECT o.id 
            FROM orders o
            JOIN order_items oi ON o.id = oi.order_id
            JOIN books b ON oi.book_id = b.id
            WHERE b.title ILIKE '%Intimidade com Deus%'
            AND o.user_id = v_user_id
        );
        
        RAISE NOTICE 'Compra cancelada e acesso para "Intimidade com Deus" removido para anafyukita@gmail.com';
    ELSE
        RAISE NOTICE 'Usuário não encontrado. Nenhuma alteração feita.';
    END IF;
END $$;
