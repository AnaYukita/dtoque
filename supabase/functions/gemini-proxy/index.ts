import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

console.log("[Gemini Proxy] v3.4 - Servidor Iniciado (serve tradicional)");

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, preferred-timezone',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

async function callGeminiApi(apiKey: string, prompt: string, model: string = "gemini-2.0-flash") {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.7 }
        })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const msg = data.error?.message || response.statusText;
        return { success: false, status: response.status, message: msg };
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return { success: false, message: "Resposta vazia do Google AI" };

    return { success: true, text };
}

serve(async (req) => {
    // 1. Log imediato - se isso não aparecer, o Supabase não está chamando o código
    console.log(`[Gemini Proxy] 📥 CHAMADA RECEBIDA: ${req.method} | URL: ${req.url}`);

    // 2. CORS Pre-flight
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        // 3. Parsing do Body
        const bodyText = await req.text();
        console.log(`[Gemini Proxy] 📦 Tamanho do body: ${bodyText.length} bytes`);

        let prompt = "";
        let model = "gemini-2.0-flash";

        try {
            if (bodyText) {
                const body = JSON.parse(bodyText);
                prompt = body.prompt;
                if (body.model) model = body.model;
            }
        } catch (e) {
            console.error("[Gemini Proxy] ❌ Erro ao parsear JSON:", e);
        }

        if (!prompt) {
            console.warn("[Gemini Proxy] ⚠️ Request sem prompt.");
            return new Response(JSON.stringify({ error: "Prompt vazio" }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 400
            });
        }

        // 4. Supabase Setup
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !supabaseKey) {
            console.error("[Gemini Proxy] ❌ Erro: Secrets do Supabase (URL/KEY) não encontradas.");
            return new Response(JSON.stringify({ error: "Configuração do servidor incompleta (Secrets faltando)." }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 500
            });
        }

        const supabase = createClient(supabaseUrl, supabaseKey);

        // 5. Buscar Chaves
        console.log("[Gemini Proxy] 🔑 Buscando chaves no banco...");
        const { data: settings, error: dbError } = await supabase
            .from('app_settings')
            .select('value')
            .eq('key', 'gemini_api_keys')
            .single();

        if (dbError) {
            console.error("[Gemini Proxy] ❌ Erro ao ler banco:", dbError);
            throw dbError;
        }

        const apiKeysPool = settings?.value?.split(',').map((k: string) => k.trim()).filter(Boolean) || [];

        if (apiKeysPool.length === 0) {
            return new Response(JSON.stringify({ error: "Nenhuma chave Gemini configurada no banco." }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 500
            });
        }

        let lastFullError = "";

        // CICLO 1: gemini-2.0-flash
        console.log(`[Gemini Proxy] 🚀 Iniciando Ciclo 1 (${model})`);
        for (let i = 0; i < apiKeysPool.length; i++) {
            const apiKey = apiKeysPool[i];
            const keyHint = `${apiKey.substring(0, 5)}...${apiKey.substring(apiKey.length - 4)}`;

            const result = await callGeminiApi(apiKey, prompt, model);

            if (result.success) {
                console.log(`[Gemini Proxy] ✅ SUCESSO na chave ${keyHint}`);
                return new Response(JSON.stringify({ text: result.text, model }), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                    status: 200
                });
            }

            lastFullError = result.message || "Erro desconhecido";
            console.warn(`[Gemini Proxy] ⚠️ Falha na chave ${i + 1}: ${lastFullError}`);

            if (result.status === 429) {
                const backoff = (i + 1) * 1000;
                await new Promise(r => setTimeout(r, backoff));
            }
        }

        // CICLO 2: Fallback 1.5-Flash
        if (model !== "gemini-1.5-flash") {
            console.log(`[Gemini Proxy] 🔄 EXAUSTÃO NO 2.0. Tentando Fallback 1.5-Flash...`);
            for (let i = 0; i < apiKeysPool.length; i++) {
                const apiKey = apiKeysPool[i];
                const result = await callGeminiApi(apiKey, prompt, "gemini-1.5-flash");

                if (result.success) {
                    return new Response(JSON.stringify({ text: result.text, model: "gemini-1.5-flash" }), {
                        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                        status: 200
                    });
                }
            }
        }

        return new Response(JSON.stringify({ error: "Exaustão Total", details: lastFullError }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 429
        });

    } catch (err: any) {
        console.error("[Gemini Proxy] 💥 ERRO FATAL:", err);
        return new Response(JSON.stringify({ error: "Erro Interno no Proxy", details: err.message }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 500
        });
    }
});
