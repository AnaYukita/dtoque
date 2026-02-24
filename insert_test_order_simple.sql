-- SCRIPT SIMPLIFICADO PARA CRIAR PEDIDO DE TESTE
-- Este script pega automaticamente o primeiro usuário e cria um pedido

-- Criar pedido de teste (usando o primeiro usuário encontrado)
WITH user_info AS (
    SELECT id FROM auth.users LIMIT 1
),
new_order AS (
    INSERT INTO orders (
        user_id,
        order_number,
        status,
        subtotal,
        shipping_cost,
        total,
        payment_id,
        payment_status,
        payment_method,
        shipping_method,
        tracking_code,
        shipped_at,
        created_at
    )
    SELECT 
        id,
        'LUM-2024-' || LPAD(FLOOR(RANDOM() * 9999 + 1)::TEXT, 4, '0'),
        'shipped',
        139.80,
        25.50,
        165.30,
        'TEST-MP-' || gen_random_uuid()::text,
        'approved',
        'pix',
        'PAC',
        'AA123456789BR',
        NOW() - INTERVAL '2 days',
        NOW() - INTERVAL '3 days'
    FROM user_info
    RETURNING id, order_number, user_id
)
-- Adicionar itens ao pedido
INSERT INTO order_items (
    order_id,
    product_id,
    item_name,
    item_price,
    quantity
)
SELECT 
    new_order.id,
    (SELECT id FROM products LIMIT 1),
    'Camiseta Love',
    69.90,
    2
FROM new_order
RETURNING *;

-- Verificar o pedido criado
SELECT 
    o.order_number AS "Número do Pedido",
    o.status AS "Status",
    o.tracking_code AS "Código de Rastreamento",
    o.total AS "Total",
    o.created_at AS "Data de Criação",
    oi.item_name AS "Item",
    oi.quantity AS "Quantidade"
FROM orders o
LEFT JOIN order_items oi ON oi.order_id = o.id
ORDER BY o.created_at DESC
LIMIT 5;
