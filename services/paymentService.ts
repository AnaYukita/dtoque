import { supabase } from './supabaseClient';

export interface PaymentItem {
    id: string;
    title: string;
    unit_price: number;
    quantity: number;
    picture_url?: string;
}

export interface PayerInfo {
    email: string;
    name?: string;
    first_name?: string;
    last_name?: string;
    identification?: {
        type: string;
        number: string;
    };
    address?: {
        zip_code: string;
        street_name: string;
        street_number?: number | string;
        neighborhood?: string;
        city?: string;
        federal_unit?: string;
    };
    phone?: {
        area_code: string;
        number: string;
    };
}

/**
 * Initiates a checkout session with Mercado Pago.
 * This function calls a Supabase Edge Function 'create-preference'.
 */
export const initiateCheckout = async (items: PaymentItem[], payer?: PayerInfo, orderId?: string) => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Usuário não autenticado');

        const currentOrigin = window.location.origin;
        console.log('--- VERSION: paymentService v3.0 ---');
        console.log('Origin detectado:', currentOrigin);
        console.log('Iniciando checkout via Edge Function (v3.0):', { items, userId: user.id, orderId, origin: currentOrigin });

        const { data, error } = await supabase.functions.invoke('create-payment-preference', {
            body: {
                items,
                payer: payer || { email: user.email },
                userId: user.id,
                orderId: orderId, // Pass the persistence ID
                origin: currentOrigin,
                v: '3.0'
            }
        });

        if (error) {
            console.error('Erro retornado pela Edge Function:', error);
            throw error;
        }

        console.log('Resposta da Edge Function:', data);

        if (!data || !data.preferenceId) {
            console.error('Dados incompletos recebidos da Edge Function:', data);
            throw new Error(`Falha ao obter ID do pagamento. Resposta: ${JSON.stringify(data)}`);
        }

        return {
            preferenceId: data.preferenceId,
            initPoint: data.initPoint,
        };
    } catch (error: any) {
        console.error('Erro fatal no initiateCheckout:', error);

        // Tentar extrair o corpo do erro da Edge Function
        if (error.context && error.context.json) {
            const details = await error.context.json();
            throw new Error(`Erro na Edge Function: ${JSON.stringify(details)}`);
        }

        throw error;
    }
};

/**
 * Checks the status of a payment (useful for polling or verifying after redirect)
 */
export const checkPaymentStatus = async (paymentId: string) => {
    const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('payment_id', paymentId)
        .single();

    if (error) throw error;
    return data;
};
