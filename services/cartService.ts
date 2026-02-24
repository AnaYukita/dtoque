import { supabase } from './supabaseClient';

export const getCartItems = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
        .from('cart_items')
        .select('*, books(*), products(*)')
        .eq('user_id', user.id);

    if (error) {
        console.error('Erro ao buscar carrinho:', error);
        return [];
    }

    return data;
};

export const addToCart = async (id: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Você precisa estar logado para adicionar ao carrinho.');

    // Check if ID is a book or a product
    const { data: book } = await supabase.from('books').select('id').eq('id', id).single();

    const entry: any = { user_id: user.id };
    if (book) {
        entry.book_id = id;
    } else {
        entry.product_id = id;
    }

    // Check if item already exists in cart
    const existingQuery = supabase
        .from('cart_items')
        .select('id')
        .eq('user_id', user.id);

    if (book) {
        existingQuery.eq('book_id', id);
    } else {
        existingQuery.eq('product_id', id);
    }

    const { data: existing } = await existingQuery.single();

    if (existing) {
        // Item already in cart, just return success
        return existing;
    }

    // Insert new item with quantity 1
    entry.quantity = 1;
    const { data, error } = await supabase
        .from('cart_items')
        .insert(entry)
        .select();

    if (error) {
        console.error('Erro ao adicionar ao carrinho:', error);
        throw error;
    }

    return data;
};

export const removeFromCart = async (cartItemId: string) => {
    const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('id', cartItemId);

    if (error) {
        console.error('Erro ao remover do carrinho:', error);
        throw error;
    }
};

export const checkout = async (items: any[]) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Usuário não autenticado.');

    // 1. Add all books to user_books
    const purchaseEntries = items.map(item => ({
        user_id: user.id,
        book_id: item.book_id,
        progress: 0,
        last_read: new Date().toISOString()
    }));

    const { error: purchaseError } = await supabase
        .from('user_books')
        .upsert(purchaseEntries, { onConflict: 'user_id,book_id' });

    if (purchaseError) {
        console.error('Erro no checkout:', purchaseError);
        throw purchaseError;
    }

    // 2. Clear cart
    const { error: clearError } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', user.id);

    if (clearError) {
        console.warn('Checkout concluído, mas houve erro ao limpar o carrinho.', clearError);
    }

    return true;
};
