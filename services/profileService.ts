import { supabase } from './supabaseClient';

export const getProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    let { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

    if (error && error.code === 'PGRST116') {
        // Profile doesn't exist, create it
        const { data: newProfile, error: createError } = await supabase
            .from('profiles')
            .insert({ id: user.id })
            .select()
            .single();

        if (createError) {
            console.error('Erro ao criar perfil:', createError);
            return null;
        }
        return newProfile;
    }

    if (error) {
        console.error('Erro ao buscar perfil:', error);
        return null;
    }

    return profile;
};

export const updateProfile = async (updates: any) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
        .from('profiles')
        .update({
            ...updates,
            updated_at: new Date().toISOString()
        })
        .eq('id', user.id)
        .select()
        .single();

    if (error) {
        console.error('Erro ao atualizar perfil:', error);
        throw error;
    }

    return data;
};
