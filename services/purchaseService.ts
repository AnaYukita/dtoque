import { supabase } from './supabaseClient';

export const purchaseBook = async (bookId: string) => {
    // Since we don't have auth yet, we'll try to get the current user
    // If no user is logged in, this will fail unless we have a guest session
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        throw new Error('Você precisa estar logado para comprar um livro.');
    }

    const { data, error } = await supabase
        .from('user_books')
        .upsert({
            user_id: user.id,
            book_id: bookId,
            progress: 0,
            last_read: new Date().toISOString()
        });

    if (error) {
        console.error('Erro ao comprar livro:', error);
        throw error;
    }

    return data;
};

export const getLibraryBooks = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
        .from('user_books')
        .select('*, books(*)')
        .eq('user_id', user.id);

    if (error) {
        console.error('Erro ao buscar biblioteca:', error);
        return [];
    }

    return data;
};

export const incrementDownloadCount = async (bookId: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Get current record
    const { data: currentRef, error: fetchError } = await supabase
        .from('user_books')
        .select('download_count')
        .eq('user_id', user.id)
        .eq('book_id', bookId)
        .single();

    if (fetchError) {
        console.error('Erro ao buscar contador de download:', fetchError);
        return;
    }

    const newCount = (currentRef?.download_count || 0) + 1;

    const { error: updateError } = await supabase
        .from('user_books')
        .update({ download_count: newCount })
        .eq('user_id', user.id)
        .eq('book_id', bookId);

    if (updateError) {
        console.error('Erro ao incrementar contador de download:', updateError);
        throw updateError;
    }
};
