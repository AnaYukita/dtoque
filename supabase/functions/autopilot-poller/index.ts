import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL')!
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
        const supabase = createClient(supabaseUrl, supabaseKey)

        console.log("[Poller] Verificando posts agendados...")

        // 1. Buscar posts que deveriam ter sido postados e ainda não foram
        const { data: pendingPosts, error: fetchError } = await supabase
            .from('daily_posts')
            .select('*')
            .eq('posted', false)
            .lte('post_date', new Date().toISOString())
            .order('post_date', { ascending: false }) // Process NEWEST first to avoid block by old broken posts
            .limit(5)

        if (fetchError) throw fetchError

        console.log(`[Poller] Encontrados ${pendingPosts?.length || 0} posts pendentes.`)

        const results = []

        for (const post of (pendingPosts || [])) {
            try {
                console.log(`[Poller] Processando post ${post.id}...`)

                let messageText = post.message_text;
                let parsed = { slides: [], caption: '', hashtags: [], remoteUrls: [] };

                try {
                    parsed = JSON.parse(messageText);
                } catch (e) {
                    console.error(`[Poller] Erro ao parsear JSON do post ${post.id}`);
                    continue;
                }

                const imageUrls = parsed.remoteUrls || [];
                const fullCaption = `${parsed.caption || ''}\n\n${(parsed.hashtags || []).join(' ')}`;

                // Determinar se é story ou feed pelo título ou dados
                const isStory = post.title?.toLowerCase().includes('story') || post.message_text.includes('"format":"story"');

                // Invocar o worker de publicação usando FETCH direto (mais robusto para debug)
                console.log(`[Poller] Chamando Worker para post ${post.id}...`);

                const workerUrl = `${supabaseUrl}/functions/v1/autopilot-worker`;
                const response = await fetch(workerUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${supabaseKey}`
                    },
                    body: JSON.stringify({
                        postId: post.id,
                        type: 'publish_only',
                        imageUrls: imageUrls,
                        caption: fullCaption,
                        target: isStory ? 'story' : 'feed'
                    })
                });

                if (!response.ok) {
                    const errorText = await response.text();
                    console.error(`[Poller] Worker retornou erro HTTP ${response.status}:`, errorText);
                    results.push({ id: post.id, success: false, error: `HTTP ${response.status}`, detail: errorText });
                    continue;
                }

                const workerResult = await response.json();
                console.log(`[Poller] Resposta do Worker:`, workerResult);

                results.push({
                    id: post.id,
                    success: workerResult?.success ?? false,
                    message: workerResult?.message,
                    error: workerResult?.error,
                    detail: workerResult?.success ? 'Processed' : 'Worker signaled failure'
                });

            } catch (postError: any) {
                console.error(`[Poller] Erro catastrófico no post ${post.id}:`, postError.message);
                results.push({ id: post.id, success: false, error: postError.message });
            }
        }

        return new Response(JSON.stringify({
            processed: pendingPosts?.length || 0,
            results
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200,
        })

    } catch (error: any) {
        return new Response(JSON.stringify({ error: error.message }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 500,
        })
    }
})
