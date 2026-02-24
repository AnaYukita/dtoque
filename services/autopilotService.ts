import { supabase } from './supabaseClient';

export interface AutopilotResponse {
    success: boolean;
    post_id?: string; // Instagram Media ID
    message?: string;
    error?: string;
}

const PROJECT_URL = supabase['supabaseUrl'] || import.meta.env.VITE_SUPABASE_URL;
const ANON_KEY = supabase['supabaseKey'] || import.meta.env.VITE_SUPABASE_ANON_KEY;


export const invokeAutopilot = async (dailyPostId: string, options?: { type?: 'publish_only', imageUrls?: string[], caption?: string, target?: 'feed' | 'story' }): Promise<AutopilotResponse> => {
    console.log(`[Autopilot] Iniciando invocação para post ${dailyPostId}... Mode: ${options?.type || 'standard'}`);

    // Construct payload dynamically based on mode
    const payload = {
        postId: dailyPostId,
        type: options?.type || 'feed',
        ...(options?.imageUrls ? { imageUrls: options.imageUrls } : {}),
        ...(options?.caption ? { caption: options.caption } : {}),
        ...(options?.target ? { target: options.target } : {})
    };

    try {
        // Tentativa 1: Supabase JS Client
        const { data, error } = await supabase.functions.invoke('autopilot-worker', {
            body: payload
        });

        if (error) {
            console.error('[Autopilot] Erro no supabase.functions.invoke:', error);
            // Se for erro de conexão, tentamos o fallback
            throw error;
        }

        console.log('[Autopilot] Sucesso via invoke:', data);
        return data as AutopilotResponse;

    } catch (clientError: any) {
        console.warn('[Autopilot] Falha via Client, tentando fetch direto...', clientError);

        try {
            // Falback: Direct Fetch (bypass supabase-js invoke wrapper sometimes hiding details)
            const functionUrl = `${PROJECT_URL}/functions/v1/autopilot-worker`;
            console.log(`[Autopilot] Tentando fetch direto: ${functionUrl}`);

            const response = await fetch(functionUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${ANON_KEY}`
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const text = await response.text();
                throw new Error(`Fetch Error ${response.status}: ${text}`);
            }

            const data = await response.json();
            console.log('[Autopilot] Sucesso via fetch direto:', data);
            return data as AutopilotResponse;

        } catch (fetchError: any) {
            console.error('[Autopilot] Erro fatal em ambas tentativas:', fetchError);
            throw new Error(`Falha de conexão: ${fetchError.message || 'Verifique o Console (F12) para detalhes'}`);
        }
    }
};
