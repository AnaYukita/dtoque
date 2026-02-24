import { supabase } from './supabaseClient';

export interface Product {
    id: string;
    name: string;
    description: string;
    price: number;
    image_url: string;
    category: 'camisetas' | 'canecas' | 'outros';
    stock: number;
    created_at?: string;
}

export const getAllProducts = async () => {
    const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Erro ao buscar produtos:', error);
        return [];
    }
    return data as Product[];
};

export const createProduct = async (product: Omit<Product, 'id' | 'created_at'>) => {
    const { data, error } = await supabase
        .from('products')
        .insert([product])
        .select()
        .single();

    if (error) {
        console.error('Erro ao cadastrar produto:', error);
        throw error;
    }
    return data as Product;
};

export const deleteProduct = async (id: string) => {
    const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id);

    if (error) {
        console.error('Erro ao excluir produto:', error);
        throw error;
    }
    return true;
};

export const updateProduct = async (id: string, updates: Partial<Product>) => {
    const { data, error } = await supabase
        .from('products')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

    if (error) {
        console.error('Erro ao atualizar produto:', error);
        throw error;
    }
    return data as Product;
};

export const uploadProductImage = async (file: Blob | File, fileName: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Não autenticado');

    const fileExt = fileName.split('.').pop() || 'jpg';
    const filePath = `${user.id}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
        .from('products')
        .upload(filePath, file, {
            contentType: 'image/jpeg',
            upsert: true
        });

    if (uploadError) {
        console.error('Erro no upload da imagem:', uploadError);
        throw uploadError;
    }

    const { data: { publicUrl } } = supabase.storage
        .from('products')
        .getPublicUrl(filePath);

    return publicUrl;
};
