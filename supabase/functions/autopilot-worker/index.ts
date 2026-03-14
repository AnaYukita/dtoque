console.log("--- LOG: Script v3.0.0 (Hybrid Mode) carregando... ---");
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

async function waitForMedia(containerId: string, accessToken: string) {
    for (let i = 0; i < 25; i++) {
        const res = await fetch(`https://graph.facebook.com/v18.0/${containerId}?fields=status_code&access_token=${accessToken}`);
        const data = await res.json();
        if (data.status_code === 'FINISHED') return true;
        if (data.status_code === 'ERROR') throw new Error(`Erro Instagram: ${JSON.stringify(data)}`);
        await delay(2000);
    }
    throw new Error("Timeout Instagram.");
}

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-force-run',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    try {
        const supabaseClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
        let body: any = {};
        try { body = await req.json(); } catch (e) { }

        const { type, postId, imageUrls, caption } = body;

        // MODE 1: PUBLISH ONLY (The Fix)
        if (type === 'publish_only' && imageUrls && imageUrls.length > 0) {
            const target = body.target || 'feed'; // 'feed' or 'story'
            console.log(`--- HYBRID MODE: Publicando ${imageUrls.length} imagens. Target: ${target} ---`);

            // Fetch Tokens
            const { data: post } = await supabaseClient.from('daily_posts').select('*').eq('id', postId).single();
            const { data: profile } = await supabaseClient.from('profiles').select('*').eq('id', post.user_id).single();
            const accessToken = profile.instagram_access_token;
            const accountId = profile.instagram_account_id;

            let instagramStatus = "Falha";

            if (target === 'story') {
                // STORY MODE: Publish each image individually as a Story
                const results = [];
                for (const url of imageUrls) {
                    try {
                        const mediaRes = await fetch(`https://graph.facebook.com/v18.0/${accountId}/media?image_url=${encodeURIComponent(url)}&media_type=STORIES&access_token=${accessToken}`, { method: 'POST' });
                        const mediaData = await mediaRes.json();
                        if (mediaData.id) {
                            await waitForMedia(mediaData.id, accessToken);
                            const pubRes = await fetch(`https://graph.facebook.com/v18.0/${accountId}/media_publish?creation_id=${mediaData.id}&access_token=${accessToken}`, { method: 'POST' });
                            const pubData = await pubRes.json();
                            results.push(pubData.id ? "OK" : `Erro: ${JSON.stringify(pubData)}`);
                        } else {
                            results.push(`Erro Media: ${JSON.stringify(mediaData)}`);
                        }
                    } catch (e: any) {
                        results.push(`Erro Exception: ${e.message}`);
                    }
                }
                instagramStatus = results.every(r => r === "OK") ? "Stories Postados com Sucesso" : `Parcial/Erro: ${results.join(', ')}`;
            } else {
                // FEED MODE (Standard)
                if (imageUrls.length === 1) {
                    const mediaRes = await fetch(`https://graph.facebook.com/v18.0/${accountId}/media?image_url=${encodeURIComponent(imageUrls[0])}&caption=${encodeURIComponent(caption)}&access_token=${accessToken}`, { method: 'POST' });
                    const mediaData = await mediaRes.json();
                    if (mediaData.id) {
                        await waitForMedia(mediaData.id, accessToken);
                        const pubRes = await fetch(`https://graph.facebook.com/v18.0/${accountId}/media_publish?creation_id=${mediaData.id}&access_token=${accessToken}`, { method: 'POST' });
                        const pubData = await pubRes.json();
                        instagramStatus = pubData.id ? "Postado com Sucesso" : `Erro Publish: ${JSON.stringify(pubData.error)}`;
                    } else {
                        instagramStatus = `Erro Media: ${JSON.stringify(mediaData)}`;
                    }
                } else {
                    // Carousel Logic
                    const itemIds = await Promise.all(imageUrls.map(async (url: string) => {
                        const res = await fetch(`https://graph.facebook.com/v18.0/${accountId}/media?image_url=${encodeURIComponent(url)}&is_carousel_item=true&access_token=${accessToken}`, { method: 'POST' });
                        const data = await res.json();
                        if (!data.id) throw new Error(`Erro Item: ${JSON.stringify(data)}`);
                        return data.id;
                    }));

                    const containerRes = await fetch(`https://graph.facebook.com/v18.0/${accountId}/media?caption=${encodeURIComponent(caption)}&media_type=CAROUSEL&children=${itemIds.join(',')}&access_token=${accessToken}`, { method: 'POST' });
                    const containerData = await containerRes.json();

                    if (containerData.id) {
                        await waitForMedia(containerData.id, accessToken);
                        const pubRes = await fetch(`https://graph.facebook.com/v18.0/${accountId}/media_publish?creation_id=${containerData.id}&access_token=${accessToken}`, { method: 'POST' });
                        const pubData = await pubRes.json();
                        instagramStatus = pubData.id ? "Postado com Sucesso" : `Erro Publish: ${JSON.stringify(pubData.error)}`;
                    } else {
                        instagramStatus = `Erro Container: ${JSON.stringify(containerData)}`;
                    }
                }
            }

            if (instagramStatus.includes("Sucesso")) {
                console.log(`[Worker] Postagem confirmada. Iniciando limpeza para post ${postId}...`);

                // 1. Remover arquivos do Storage
                if (imageUrls && imageUrls.length > 0) {
                    try {
                        const paths = imageUrls.map((url: string) => {
                            const parts = url.split('/marketing-posts/');
                            return parts.length > 1 ? parts[1] : null;
                        }).filter(Boolean);

                        if (paths.length > 0) {
                            const { error: storageError } = await supabaseClient.storage.from('marketing-posts').remove(paths as string[]);
                            if (storageError) console.error(`[Worker] Erro ao limpar storage:`, storageError);
                            else console.log(`[Worker] ${paths.length} arquivos removidos do storage.`);
                        }
                    } catch (e: any) {
                        console.error(`[Worker] Erro na lógica de limpeza de arquivos:`, e.message);
                    }
                }

                // 2. Remover registro do banco de dados (Desativando o update e usando delete)
                const { error: deleteError } = await supabaseClient.from('daily_posts').delete().eq('id', postId);
                if (deleteError) console.error(`[Worker] Erro ao deletar registro do banco:`, deleteError);
                else console.log(`[Worker] Registro do post ${postId} removido com sucesso.`);
            }
            return new Response(JSON.stringify({ success: true, message: instagramStatus }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        return new Response(JSON.stringify({ success: false, message: 'Invalid Mode' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

    } catch (error: any) {
        return new Response(JSON.stringify({ success: false, error: error.message }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 });
    }
});
