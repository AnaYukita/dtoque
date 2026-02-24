-- SCRIPT PARA CRIAR UM PEDIDO DE TESTE
-- IMPORTANTE: Substitua 'SEU_USER_ID_AQUI' pelo seu ID de usuário real

-- 1. Primeiro, vamos pegar o seu user_id
-- Execute esta query primeiro e copie o resultado:
-- SELECT id FROM auth.users WHERE email = 'seu_email@exemplo.com';

-- 2. Depois, substitua 'SEU_USER_ID_AQUI' abaixo pelo ID que você copiou

-- Criar um pedido de teste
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
) VALUES (
    'SEU_USER_ID_AQUI'::uuid, -- SUBSTITUA AQUI
    'LUM-2024-' || LPAD(FLOOR(RANDOM() * 9999 + 1)::TEXT, 4, '0'), -- Número aleatório
    'shipped', -- Status: enviado
    139.80, -- Subtotal (2 produtos)
    25.50, -- Frete
    165.30, -- Total
    'TEST-MP-' || gen_random_uuid()::text, -- ID fake do Mercado Pago
    'approved', -- Pagamento aprovado
    'pix', -- Método: PIX
    'PAC', -- Método de envio
    'AA123456789BR', -- Código de rastreamento FAKE dos Correios
    NOW() - INTERVAL '2 days', -- Enviado há 2 dias
    NOW() - INTERVAL '3 days' -- Criado há 3 dias
) RETURNING id;

-- 3. Copie o ID retornado acima e substitua 'ORDER_ID_AQUI' abaixo

-- Adicionar itens ao pedido
INSERT INTO order_items (
    order_id,
    product_id,
    item_name,
    item_price,
    quantity
) VALUES 
(
    'ORDER_ID_AQUI'::uuid, -- SUBSTITUA pelo ID do pedido criado acima
    (SELECT id FROM products LIMIT 1), -- Pega o primeiro produto da boutique
    'Camiseta Love',
    69.90,
    2
);

-- Verificar o pedido criado
SELECT 
    o.order_number,
    o.status,
    o.tracking_code,
    o.total,
    o.created_at,
    oi.item_name,
    oi.quantity
FROM orders o
LEFT JOIN order_items oi ON oi.order_id = o.id
WHERE o.user_id = 'SEU_USER_ID_AQUI'::uuid -- SUBSTITUA AQUI TAMBÉM
ORDER BY o.created_at DESC
LIMIT 5;
