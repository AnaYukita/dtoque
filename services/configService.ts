import { supabase } from './supabaseClient';

let settingsCache: Record<string, string> = {};

export const fetchSettings = async () => {
    try {
        const { data, error } = await supabase
            .from('app_settings')
            .select('key, value');

        if (error) {
            console.warn('Erro ao carregar configurações do banco, usando padrões:', error.message);
            return;
        }

        if (data) {
            const newCache: Record<string, string> = {};
            data.forEach(item => {
                newCache[item.key] = item.value;
            });
            settingsCache = newCache;
        }
    } catch (err) {
        console.error('Falha crítica ao carregar configurações:', err);
    }
};

export const getSetting = async (key: string, defaultValue: string): Promise<string> => {
    // If cache is empty, try to fetch once
    if (Object.keys(settingsCache).length === 0) {
        await fetchSettings();
    }

    return settingsCache[key] || defaultValue;
};

export const getGeminiModel = async (): Promise<string> => {
    return await getSetting('gemini_model', 'gemini-2.0-flash');
};

export const getApiKeys = async (): Promise<string[]> => {
    const keysString = await getSetting('gemini_api_keys', '');
    if (!keysString) return [];
    return keysString.split(',').map(k => k.trim()).filter(k => k.length > 0);
};
