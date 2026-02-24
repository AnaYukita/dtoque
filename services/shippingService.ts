import { supabase } from './supabaseClient';
import { Book } from '../types';

const MELHOR_ENVIO_API_URL = 'https://www.melhorenvio.com.br';

export interface ShippingOption {
    id: number;
    name: string;
    price: string;
    delivery_time: number;
    company: {
        name: string;
        picture: string;
    };
}

export interface ShippingItem {
    id: string;
    width_cm?: number;
    height_cm?: number;
    length_cm?: number;
    weight_g?: number;
    price?: number;
    quantity: number;
}

export const calculateShipping = async (zipCode: string, items: ShippingItem[]): Promise<ShippingOption[]> => {
    try {
        console.log('Chamando calculate-shipping para o CEP:', zipCode);
        const { data, error } = await supabase.functions.invoke('calculate-shipping', {
            body: {
                zipCode,
                fromZip: "86062320",
                items: items.map(item => ({
                    id: item.id,
                    width: item.width_cm || 20,
                    height: item.height_cm || 2,
                    length: item.length_cm || 25,
                    weight: (item.weight_g || 500) / 1000,
                    insurance_value: item.price || 50,
                    quantity: item.quantity
                }))
            }
        });

        if (error) {
            console.error('Erro na chamada da função de frete:', error);
            throw error;
        }

        console.log('Opções de frete recebidas:', data);
        if (!data) return [];

        // Filtrar opções com erro e formatar para o componente
        return data
            .filter((option: any) => !option.error)
            .map((option: any) => ({
                id: option.id,
                name: option.name,
                price: option.price,
                delivery_time: option.delivery_time,
                company: {
                    name: option.company.name,
                    picture: option.company.picture
                }
            }));
    } catch (error) {
        console.error('Erro ao calcular frete:', error);
        return [];
    }
};

export const saveShippingAddress = async (address: any) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Usuário não autenticado');

    const { data, error } = await supabase
        .from('shipping_addresses')
        .upsert({
            ...address,
            user_id: user.id,
            updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' }) // Assuming one address per user for now, or use a specific ID if editing
        .select()
        .single();

    if (error) {
        console.error('Erro ao salvar endereço:', error);
        throw error;
    }
    return data;
};

export const getShippingAddress = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
        .from('shipping_addresses')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

    if (error) {
        console.error('Erro ao buscar endereço:', error);
        return null;
    }
    return data;
};
