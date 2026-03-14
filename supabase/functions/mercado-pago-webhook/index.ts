import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req: Request) => {
    // Handle CORS
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const { method } = req
        const url = new URL(req.url)
        const topic = url.searchParams.get('topic') || url.searchParams.get('type')
        const id = url.searchParams.get('id') || url.searchParams.get('data.id')

        console.log(`[WEBHOOK] Recebido: Topic=${topic}, ID=${id}`);

        // Só processamos notificações de pagamento
        if (topic !== 'payment' || !id) {
            return new Response(JSON.stringify({ message: "Ignored topic" }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 200
            })
        }

        const accessToken = Deno.env.get("MP_ACCESS_TOKEN")
        const supabaseUrl = Deno.env.get("SUPABASE_URL")
        const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")

        if (!accessToken || !supabaseUrl || !supabaseServiceKey) {
            console.error("Configurações ausentes no ambiente.");
            return new Response("Config Error", { status: 500 })
        }

        const supabase = createClient(supabaseUrl, supabaseServiceKey)

        // 1. Buscar detalhes do pagamento no Mercado Pago
        const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${id}`, {
            headers: { 'Authorization': `Bearer ${accessToken}` }
        })

        if (!mpRes.ok) {
            const errData = await mpRes.json()
            console.error("Erro ao buscar pagamento no MP:", errData)
            return new Response("Payment fetch error", { status: 400 })
        }

        const payment = await mpRes.json()
        const { status, external_reference: orderId, payment_method_id } = payment

        console.log(`[WEBHOOK] Pagamento ${id} Status: ${status}, Order: ${orderId}`);

        // 2. Processar apenas se estiver aprovado
        if (status === 'approved') {
            if (!orderId) {
                console.warn("[WEBHOOK] Pagamento aprovado sem external_reference (Order ID).");
                return new Response("Missing Order ID", { status: 200 }) // Respond 200 so MP stops retrying
            }

            // 3. Atualizar Pedido no Banco
            const { data: order, error: orderError } = await supabase
                .from('orders')
                .update({
                    status: 'paid',
                    payment_id: String(id),
                    payment_status: status,
                    payment_method: payment_method_id,
                    updated_at: new Date().toISOString()
                })
                .eq('id', orderId)
                .select()
                .single()

            if (orderError) {
                console.error("Erro ao atualizar pedido:", orderError);
                return new Response("DB Error", { status: 500 })
            }

            // 4. Liberar Acesso aos Livros
            // Buscar itens do pedido
            const { data: items, error: itemsError } = await supabase
                .from('order_items')
                .select('*')
                .eq('order_id', orderId)

            if (itemsError) {
                console.error("Erro ao buscar itens do pedido:", itemsError);
                return new Response("DB Error items", { status: 500 })
            }

            console.log(`[WEBHOOK] Processando ${items.length} itens para o usuário ${order.user_id}`);

            for (const item of items) {
                if (item.book_id) {
                    const { error: grantError } = await supabase
                        .from('user_books')
                        .upsert({
                            user_id: order.user_id,
                            book_id: item.book_id,
                            progress: 0,
                            last_read: new Date().toISOString()
                        }, { onConflict: 'user_id,book_id' })

                    if (grantError) {
                        console.error(`Erro ao liberar livro ${item.book_id}:`, grantError);
                    } else {
                        console.log(`[WEBHOOK] Acesso concedido ao livro: ${item.book_id}`);
                    }
                }
            }

            console.log(`[WEBHOOK] Sucesso total para o pedido: ${orderId}`);
        } else {
            // Outros status (pending, rejected, etc)
            await supabase
                .from('orders')
                .update({
                    payment_status: status,
                    updated_at: new Date().toISOString()
                })
                .eq('id', orderId)
        }

        return new Response(JSON.stringify({ success: true }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200
        })

    } catch (error: any) {
        console.error('[WEBHOOK ERROR]', error)
        return new Response(JSON.stringify({ error: error.message }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400
        })
    }
})
