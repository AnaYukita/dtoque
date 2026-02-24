
-- Simulate purchase dynamically finding the ebook
-- User: anafyukita@gmail.com
DO $$
DECLARE
    v_user_email TEXT := 'anafyukita@gmail.com';
    v_ebook_title_part TEXT := 'Intimidade com Deus';
    v_user_id UUID;
    v_ebook_id UUID;
    v_ebook_price DECIMAL;
    v_order_id UUID;
BEGIN
    -- 1. Get User ID
    SELECT id INTO v_user_id FROM auth.users WHERE email = v_user_email;
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário % não encontrado', v_user_email;
    END IF;

    -- 2. Get Ebook ID and Price (Dynamic Lookup)
    -- As user deleted duplicates, this will pick the remaining one
    SELECT id, price INTO v_ebook_id, v_ebook_price 
    FROM books 
    WHERE title ILIKE '%' || v_ebook_title_part || '%'
    LIMIT 1;

    IF v_ebook_id IS NULL THEN
         RAISE EXCEPTION 'Ebook com título contendo "%" não encontrado', v_ebook_title_part;
    END IF;

    -- Fallback for price if it's null (common for manual imports)
    IF v_ebook_price IS NULL OR v_ebook_price <= 0 THEN
        v_ebook_price := 29.90;
    END IF;

    -- 3. Create Order
    INSERT INTO orders (
        user_id,
        order_number,
        status,
        subtotal,
        shipping_cost,
        total,
        payment_id,
        payment_status,
        payment_method
    ) VALUES (
        v_user_id,
        'LUM-SIM-' || floor(random() * 10000)::text,
        'paid',
        v_ebook_price,
        0,
        v_ebook_price,
        'SIM-' || gen_random_uuid(),
        'approved',
        'pix'
    ) RETURNING id INTO v_order_id;

    -- 4. Add Order Item
    INSERT INTO order_items (order_id, book_id, item_name, item_price, quantity)
    SELECT v_order_id, id, title, v_ebook_price, 1 FROM books WHERE id = v_ebook_id;

    -- 5. Grant Access
    INSERT INTO user_books (user_id, book_id, progress)
    VALUES (v_user_id, v_ebook_id, 0)
    ON CONFLICT (user_id, book_id) DO NOTHING;

    RAISE NOTICE 'Compra simulada com sucesso! Pedido ID: % para o livro %', v_order_id, v_ebook_title_part;
END $$;
