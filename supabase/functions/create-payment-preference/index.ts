import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, preferred-timezone',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

serve(async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

    try {
        const body = await req.json()
        const { items, payer, userId, orderId } = body

        // --- DEFENSIVE ORIGIN HANDLING (v3.0) ---
        let origin = (body.origin || req.headers.get('origin') || 'http://localhost:3000').trim();
        if (origin.length < 5) origin = 'http://localhost:3000';
        origin = origin.replace(/\/+$/, ''); // Remove trailing slashes

        console.log(`[PAGAMENTO v3.0] Usando Origin: ${origin}, OrderId: ${orderId}`);

        const accessToken = Deno.env.get("MP_ACCESS_TOKEN")
        if (!accessToken) return new Response(JSON.stringify({ error: "Token não configurado." }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 })

        // No v3.0 usamos notification_url para processamento assíncrono
        const projectUrl = "https://ajnioawafsutcptgfuaq.supabase.co";
        const notificationUrl = `${projectUrl}/functions/v1/mercado-pago-webhook`;

        const backUrls = {
            success: `${origin}/?payment_status=success`,
            failure: `${origin}/?payment_status=failure`,
            pending: `${origin}/?payment_status=pending`
        }

        const preferencePayload: any = {
            items: items.map((item: any) => ({
                id: String(item.id),
                title: String(item.title).substring(0, 255),
                unit_price: Number(item.unit_price),
                quantity: Number(item.quantity),
                currency_id: 'BRL',
                picture_url: item.picture_url
            })),
            payer: {
                email: String(payer.email),
                ...(payer.first_name ? { first_name: String(payer.first_name) } : (payer.name ? { name: String(payer.name) } : {})),
                ...(payer.last_name ? { last_name: String(payer.last_name) } : {}),
                ...(payer.phone ? {
                    phone: {
                        area_code: String(payer.phone.area_code),
                        number: String(payer.phone.number)
                    }
                } : {}),
                ...(payer.identification ? {
                    identification: {
                        type: String(payer.identification.type),
                        number: String(payer.identification.number)
                    }
                } : {}),
                ...(payer.address ? {
                    address: {
                        zip_code: String(payer.address.zip_code),
                        street_name: String(payer.address.street_name),
                        street_number: isNaN(Number(payer.address.street_number)) ? 0 : Number(payer.address.street_number),
                        neighborhood: String(payer.address.neighborhood),
                        city: String(payer.address.city),
                        federal_unit: String(payer.address.federal_unit)
                    }
                } : {})
            },
            back_urls: backUrls,
            notification_url: notificationUrl,
            external_reference: String(orderId || userId),
            payment_methods: {
                excluded_payment_types: [],
                excluded_payment_methods: [],
                installments: 12
            }
        }

        console.log(`[PAGAMENTO] Payer: ${payer.first_name} ${payer.last_name} (${payer.email})`);
        console.log(`[PAGAMENTO] Identification: ${JSON.stringify(preferencePayload.payer.identification || 'N/A')}`);
        console.log(`[PAGAMENTO] Phone: ${JSON.stringify(preferencePayload.payer.phone || 'N/A')}`);
        console.log(`[PAGAMENTO] Address: ${JSON.stringify(preferencePayload.payer.address || 'N/A')}`);

        console.log('--- PAYLOAD v2.9 ENVIADO ---')
        console.log(JSON.stringify(preferencePayload))

        const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(preferencePayload)
        })

        const data = await response.json()
        console.log('--- RESPOSTA MERCADO PAGO (v2.9-debug) ---')
        console.log(JSON.stringify(data))

        if (!response.ok) {
            console.error("Erro MP:", JSON.stringify(data))
            return new Response(JSON.stringify({ error: "Erro Mercado Pago", details: data.message || "Erro desconhecido", full: data }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: response.status })
        }

        return new Response(JSON.stringify({
            preferenceId: data.id,
            initPoint: data.init_point,
            debug_mp: data // Return full response for debugging
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200
        })
    } catch (error: any) {
        console.error('--- ERRO FATAL EDGE FUNCTION ---')
        console.error(error)
        return new Response(JSON.stringify({ error: error.message }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 })
    }
})
