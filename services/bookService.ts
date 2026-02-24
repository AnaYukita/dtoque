import { supabase } from './supabaseClient';
import { Book } from '../types';

export const getAllBooks = async () => {
    const { data, error } = await supabase
        .from('books')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Erro ao buscar livros:', error);
        return [];
    }
    return data;
};

export const createBook = async (book: Omit<Book, 'id' | 'progress'>) => {
    const { data, error } = await supabase
        .from('books')
        .insert([book])
        .select()
        .single();

    if (error) {
        console.error('Erro ao cadastrar livro:', error);
        throw error;
    }
    return data;
};

export const deleteBook = async (id: string) => {
    // 1. Delete from cart_items
    await supabase.from('cart_items').delete().eq('book_id', id);

    // 2. First delete from user_books linkage
    await supabase.from('user_books').delete().eq('book_id', id);

    // 3. Delete chapters linked to the book
    await supabase.from('chapters').delete().eq('book_id', id);

    // 4. Finally delete the book itself
    const { error } = await supabase
        .from('books')
        .delete()
        .eq('id', id);

    if (error) {
        console.error('Erro ao excluir livro:', error);
        throw error;
    }
    return true;
};

export const updateBook = async (id: string, updates: Partial<Book>) => {
    const { data, error } = await supabase
        .from('books')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

    if (error) {
        console.error('Erro ao atualizar livro:', error);
        throw error;
    }
    return data;
};

export const getGlobalSales = async () => {
    const { data, error } = await supabase
        .from('user_books')
        .select(`
            id,
            created_at,
            profiles ( email ),
            books ( title, price, author )
        `)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Erro ao buscar vendas:', error);
        return [];
    }
    return data;
};
