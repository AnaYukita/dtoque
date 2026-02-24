import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, preferred-timezone',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

serve(async (req: Request) => {
    console.log(`--- NOVA REQUISIÇÃO ---`)
    console.log(`Método: ${req.method}`)
    console.log(`URL: ${req.url}`)
    console.log(`Auth present: ${!!req.headers.get('Authorization')}`)

    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const body = await req.json()
        console.log('Payload recebido:', JSON.stringify(body))
        const token = Deno.env.get("MELHOR_ENVIO_TOKEN")
        if (!token) {
            console.error("ERRO: MELHOR_ENVIO_TOKEN não configurado no Supabase.")
            return new Response(JSON.stringify({ error: "Token do Melhor Envio não configurado." }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 500,
            })
        }
        const { zipCode, items, fromZip } = body

        const response = await fetch(`https://www.melhorenvio.com.br/api/v2/me/shipment/calculate`, {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                from: { postal_code: fromZip },
                to: { postal_code: zipCode },
                products: items
            })
        })

        if (!response.ok) {
            const apiError = await response.text()
            console.error("Erro da API Melhor Envio:", apiError)
            return new Response(JSON.stringify({ error: "Erro na API de frete", details: apiError }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: response.status,
            })
        }

        const data = await response.json()

        return new Response(JSON.stringify(data), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200,
        })
    } catch (error) {
        return new Response(JSON.stringify({ error: error.message }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400,
        })
    }
})
