
-- Restore access to "Intimidade com Deus" for anafyukita@gmail.com
DO $$
DECLARE
    v_user_id UUID;
    v_book_id UUID;
BEGIN
    -- 1. Get User ID
    SELECT id INTO v_user_id FROM auth.users WHERE email = 'anafyukita@gmail.com';
    
    -- 2. Get the Reference Book ID (The one that exists)
    SELECT id INTO v_book_id FROM books WHERE title ILIKE '%Intimidade com Deus%' LIMIT 1;

    IF v_book_id IS NOT NULL AND v_user_id IS NOT NULL THEN
        -- 3. Restore Access (Insert into user_books)
        INSERT INTO user_books (user_id, book_id, progress, last_read)
        VALUES (v_user_id, v_book_id, 0, NOW())
        ON CONFLICT (user_id, book_id) DO UPDATE 
        SET last_read = NOW(); -- Ensure it's active

        RAISE NOTICE 'Acesso restaurado com sucesso para o livro ID: %', v_book_id;
    ELSE
        RAISE EXCEPTION 'Usuário ou Livro não encontrado. Verifique se o livro ainda existe.';
    END IF;
END $$;
