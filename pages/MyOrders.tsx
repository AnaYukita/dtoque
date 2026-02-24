import React, { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';

interface OrderItem {
    id: string;
    item_name: string;
    item_price: number;
    quantity: number;
}

interface Order {
    id: string;
    order_number: string;
    status: string;
    subtotal: number;
    shipping_cost: number;
    total: number;
    payment_method: string;
    shipping_method: string;
    tracking_code: string | null;
    created_at: string;
    shipped_at: string | null;
    delivered_at: string | null;
    order_items: OrderItem[];
}

interface LayoutProps {
    children: React.ReactNode;
}

const SimpleLayout: React.FC<LayoutProps> = ({ children }) => {
    return (
        <div className="min-h-screen bg-bg-light dark:bg-bg-dark">
            {children}
        </div>
    );
};

const MyOrders: React.FC = () => {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

    useEffect(() => {
        fetchOrders();

        // Configurar subscription para atualizações em tempo real
        const setupRealtimeSubscription = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const channel = supabase
                .channel('orders-realtime')
                .on(
                    'postgres_changes',
                    {
                        event: '*',
                        schema: 'public',
                        table: 'orders',
                        filter: `user_id=eq.${user.id}`
                    },
                    async (payload) => {
                        console.log('📦 Atualização de pedido recebida:', payload);

                        if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
                            // Buscar dados completos do pedido incluindo order_items
                            const { data: updatedOrder } = await supabase
                                .from('orders')
                                .select(`
                                    *,
                                    order_items (*)
                                `)
                                .eq('id', payload.new.id)
                                .single();

                            if (updatedOrder) {
                                setOrders(prev => {
                                    const index = prev.findIndex(o => o.id === updatedOrder.id);
                                    if (index >= 0) {
                                        // Atualizar pedido existente
                                        const updated = [...prev];
                                        updated[index] = updatedOrder;
                                        return updated;
                                    } else {
                                        // Novo pedido - adicionar no início
                                        return [updatedOrder, ...prev];
                                    }
                                });
                            }
                        } else if (payload.eventType === 'DELETE') {
                            // Remover pedido deletado
                            setOrders(prev => prev.filter(o => o.id !== payload.old.id));
                        }
                    }
                )
                .subscribe();

            return channel;
        };

        const channelPromise = setupRealtimeSubscription();

        // Cleanup: remover subscription quando componente desmontar
        return () => {
            channelPromise.then(channel => {
                if (channel) {
                    supabase.removeChannel(channel);
                }
            });
        };
    }, []);

    const fetchOrders = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                setLoading(false);
                return;
            }

            const { data, error } = await supabase
                .from('orders')
                .select(`
                    *,
                    order_items (*)
                `)
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setOrders(data || []);
        } catch (err) {
            console.error('Erro ao buscar pedidos:', err);
        } finally {
            setLoading(false);
        }
    };

    const getStatusLabel = (status: string) => {
        const labels: Record<string, string> = {
            pending: 'Aguardando Pagamento',
            paid: 'Pago',
            processing: 'Processando',
            shipped: 'Enviado',
            delivered: 'Entregue',
            cancelled: 'Cancelado'
        };
        return labels[status] || status;
    };

    const getStatusColor = (status: string) => {
        const colors: Record<string, string> = {
            pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
            paid: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
            processing: 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400',
            shipped: 'bg-primary/20 text-primary-dark dark:bg-primary/10 dark:text-primary-light',
            delivered: 'bg-secondary/20 text-secondary-dark dark:bg-secondary/10 dark:text-secondary-light',
            cancelled: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
        };
        return colors[status] || 'bg-gray-100 text-gray-800';
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
    };

    const formatPrice = (price: number) => {
        return price.toFixed(2).replace('.', ',');
    };

    if (loading) {
        return (
            <SimpleLayout>
                <div className="min-h-screen flex items-center justify-center">
                    <span className="material-symbols-outlined animate-spin text-4xl text-primary">cyclone</span>
                </div>
            </SimpleLayout>
        );
    }

    return (
        <SimpleLayout>
            <div className="max-w-5xl mx-auto px-4 py-12">
                <div className="mb-8">
                    <h1 className="text-3xl font-black text-brand-dark dark:text-white mb-2">Meus Pedidos</h1>
                    <p className="text-gray-600 dark:text-gray-400">Acompanhe seus pedidos e rastreie suas entregas</p>
                </div>

                {orders.length === 0 ? (
                    <div className="text-center py-20">
                        <span className="material-symbols-outlined text-6xl text-gray-300 dark:text-gray-700 mb-4">shopping_bag</span>
                        <h3 className="text-xl font-bold text-gray-500 dark:text-gray-400 mb-2">Nenhum pedido encontrado</h3>
                        <p className="text-gray-400 dark:text-gray-500">Você ainda não fez nenhuma compra.</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {orders.map((order) => (
                            <div
                                key={order.id}
                                className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden transition-all hover:shadow-lg"
                            >
                                {/* Order Header */}
                                <button
                                    onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                                    className="w-full p-6 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                                >
                                    <div className="flex items-center gap-4 flex-1">
                                        <div className="size-12 rounded-xl bg-primary/10 flex items-center justify-center">
                                            <span className="material-symbols-outlined text-primary">package_2</span>
                                        </div>
                                        <div className="text-left">
                                            <h3 className="font-bold text-brand-dark dark:text-white">{order.order_number}</h3>
                                            <p className="text-sm text-gray-500 dark:text-gray-400">{formatDate(order.created_at)}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(order.status)}`}>
                                            {getStatusLabel(order.status)}
                                        </span>
                                        <span className="text-lg font-black text-primary">R$ {formatPrice(order.total)}</span>
                                        <span className={`material-symbols-outlined transition-transform ${expandedOrder === order.id ? 'rotate-180' : ''}`}>
                                            expand_more
                                        </span>
                                    </div>
                                </button>

                                {/* Order Details (Expanded) */}
                                {expandedOrder === order.id && (
                                    <div className="border-t border-gray-200 dark:border-gray-800 p-6 bg-gray-50 dark:bg-gray-800/30">
                                        <div className="grid md:grid-cols-2 gap-6">
                                            {/* Left Column: Items */}
                                            <div>
                                                <h4 className="font-bold text-brand-dark dark:text-white mb-4 flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-[20px]">shopping_cart</span>
                                                    Itens do Pedido
                                                </h4>
                                                <div className="space-y-3">
                                                    {order.order_items.map((item) => (
                                                        <div key={item.id} className="flex justify-between items-center bg-white dark:bg-gray-900 p-3 rounded-lg">
                                                            <div>
                                                                <p className="font-medium text-brand-dark dark:text-white">{item.item_name}</p>
                                                                <p className="text-xs text-gray-500">Quantidade: {item.quantity}</p>
                                                            </div>
                                                            <span className="font-bold text-primary">R$ {formatPrice(item.item_price * item.quantity)}</span>
                                                        </div>
                                                    ))}
                                                </div>

                                                {/* Totals */}
                                                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
                                                    <div className="flex justify-between text-sm">
                                                        <span className="text-gray-600 dark:text-gray-400">Subtotal</span>
                                                        <span className="font-medium dark:text-white">R$ {formatPrice(order.subtotal)}</span>
                                                    </div>
                                                    <div className="flex justify-between text-sm">
                                                        <span className="text-gray-600 dark:text-gray-400">Frete ({order.shipping_method})</span>
                                                        <span className="font-medium dark:text-white">R$ {formatPrice(order.shipping_cost)}</span>
                                                    </div>
                                                    <div className="flex justify-between text-lg font-bold pt-2 border-t border-gray-200 dark:border-gray-700">
                                                        <span className="dark:text-white">Total</span>
                                                        <span className="text-primary">R$ {formatPrice(order.total)}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Right Column: Tracking */}
                                            <div>
                                                <h4 className="font-bold text-brand-dark dark:text-white mb-4 flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-[20px]">local_shipping</span>
                                                    Rastreamento
                                                </h4>

                                                {/* Timeline de Status do Pedido */}
                                                <div className="bg-white dark:bg-gray-900 p-4 rounded-lg mb-4">
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">Status do Pedido</p>
                                                    <div className="relative">
                                                        {/* Linha de conexão */}
                                                        <div className="absolute left-3 top-3 bottom-3 w-0.5 bg-gray-200 dark:bg-gray-700"></div>

                                                        {/* Timeline Items */}
                                                        <div className="space-y-4 relative">
                                                            {/* Pedido Criado */}
                                                            <div className="flex items-start gap-3">
                                                                <div className={`size-6 rounded-full flex items-center justify-center shrink-0 z-10 ${order.created_at ? 'bg-[#5B9BD5]' : 'bg-gray-300 dark:bg-gray-700'
                                                                    }`}>
                                                                    {order.created_at && <span className="material-symbols-outlined text-white text-[14px]">check</span>}
                                                                </div>
                                                                <div className="flex-1 pt-0.5">
                                                                    <p className="text-sm font-bold text-brand-dark dark:text-white">Pedido Criado</p>
                                                                    {order.created_at && (
                                                                        <p className="text-xs text-gray-500 dark:text-gray-400">{formatDate(order.created_at)}</p>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {/* Pagamento Confirmado */}
                                                            <div className="flex items-start gap-3">
                                                                <div className={`size-6 rounded-full flex items-center justify-center shrink-0 z-10 ${order.status === 'paid' || order.status === 'processing' || order.status === 'shipped' || order.status === 'delivered'
                                                                    ? 'bg-[#5B9BD5]'
                                                                    : order.status === 'pending'
                                                                        ? 'bg-[#F4C430] animate-pulse'
                                                                        : 'bg-gray-300 dark:bg-gray-700'
                                                                    }`}>
                                                                    {(order.status === 'paid' || order.status === 'processing' || order.status === 'shipped' || order.status === 'delivered') && (
                                                                        <span className="material-symbols-outlined text-white text-[14px]">check</span>
                                                                    )}
                                                                </div>
                                                                <div className="flex-1 pt-0.5">
                                                                    <p className="text-sm font-bold text-brand-dark dark:text-white">Pagamento Confirmado</p>
                                                                    {order.status === 'pending' && (
                                                                        <p className="text-xs text-[#DAA520] dark:text-[#F4C430]">Aguardando confirmação...</p>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {/* Em Processamento */}
                                                            <div className="flex items-start gap-3">
                                                                <div className={`size-6 rounded-full flex items-center justify-center shrink-0 z-10 ${order.status === 'processing' || order.status === 'shipped' || order.status === 'delivered'
                                                                    ? 'bg-[#5B9BD5]'
                                                                    : order.status === 'paid'
                                                                        ? 'bg-[#9370DB] animate-pulse'
                                                                        : 'bg-gray-300 dark:bg-gray-700'
                                                                    }`}>
                                                                    {(order.status === 'processing' || order.status === 'shipped' || order.status === 'delivered') && (
                                                                        <span className="material-symbols-outlined text-white text-[14px]">check</span>
                                                                    )}
                                                                </div>
                                                                <div className="flex-1 pt-0.5">
                                                                    <p className="text-sm font-bold text-brand-dark dark:text-white">Em Processamento</p>
                                                                    {order.status === 'processing' && (
                                                                        <p className="text-xs text-[#9370DB] dark:text-[#B399E8]">Preparando seu pedido...</p>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {/* Enviado */}
                                                            <div className="flex items-start gap-3">
                                                                <div className={`size-6 rounded-full flex items-center justify-center shrink-0 z-10 ${order.status === 'shipped' || order.status === 'delivered'
                                                                    ? 'bg-[#5B9BD5]'
                                                                    : order.status === 'processing'
                                                                        ? 'bg-[#9370DB] animate-pulse'
                                                                        : 'bg-gray-300 dark:bg-gray-700'
                                                                    }`}>
                                                                    {(order.status === 'shipped' || order.status === 'delivered') && (
                                                                        <span className="material-symbols-outlined text-white text-[14px]">check</span>
                                                                    )}
                                                                </div>
                                                                <div className="flex-1 pt-0.5">
                                                                    <p className="text-sm font-bold text-brand-dark dark:text-white">Enviado</p>
                                                                    {order.shipped_at && (
                                                                        <p className="text-xs text-gray-500 dark:text-gray-400">{formatDate(order.shipped_at)}</p>
                                                                    )}
                                                                    {order.status === 'shipped' && !order.delivered_at && (
                                                                        <p className="text-xs text-[#5B9BD5] dark:text-[#7DB3E8]">Em trânsito...</p>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {/* Entregue */}
                                                            <div className="flex items-start gap-3">
                                                                <div className={`size-6 rounded-full flex items-center justify-center shrink-0 z-10 ${order.status === 'delivered'
                                                                    ? 'bg-[#DAA520]'
                                                                    : 'bg-gray-300 dark:bg-gray-700'
                                                                    }`}>
                                                                    {order.status === 'delivered' && (
                                                                        <span className="material-symbols-outlined text-white text-[14px]">check</span>
                                                                    )}
                                                                </div>
                                                                <div className="flex-1 pt-0.5">
                                                                    <p className="text-sm font-bold text-brand-dark dark:text-white">Entregue</p>
                                                                    {order.delivered_at && (
                                                                        <p className="text-xs text-gray-500 dark:text-gray-400">{formatDate(order.delivered_at)}</p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Código de Rastreamento */}
                                                {order.tracking_code ? (
                                                    <div className="bg-white dark:bg-gray-900 p-4 rounded-lg">
                                                        <div className="mb-4">
                                                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Código de Rastreamento</p>
                                                            <div className="flex items-center gap-2">
                                                                <code className="text-sm font-mono font-bold text-primary bg-primary/10 px-3 py-1 rounded">
                                                                    {order.tracking_code}
                                                                </code>
                                                                <button
                                                                    onClick={() => navigator.clipboard.writeText(order.tracking_code!)}
                                                                    className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors"
                                                                    title="Copiar código"
                                                                >
                                                                    <span className="material-symbols-outlined text-[18px] text-gray-500">content_copy</span>
                                                                </button>
                                                            </div>
                                                        </div>

                                                        <a
                                                            href={`https://rastreamento.correios.com.br/app/index.php?objeto=${order.tracking_code}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex items-center justify-center gap-2 w-full bg-primary hover:bg-primary/90 text-white font-bold py-2 px-4 rounded-lg transition-colors"
                                                        >
                                                            <span className="material-symbols-outlined text-[20px]">open_in_new</span>
                                                            Rastrear nos Correios
                                                        </a>
                                                    </div>
                                                ) : (
                                                    <div className="bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-200 dark:border-yellow-800 p-4 rounded-lg">
                                                        <p className="text-sm text-yellow-800 dark:text-yellow-400">
                                                            <span className="material-symbols-outlined text-[16px] align-middle mr-1">info</span>
                                                            Código de rastreamento ainda não disponível.
                                                        </p>
                                                    </div>
                                                )}

                                                {/* Payment Info */}
                                                <div className="mt-4 bg-white dark:bg-gray-900 p-4 rounded-lg">
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Forma de Pagamento</p>
                                                    <p className="font-medium text-brand-dark dark:text-white capitalize">
                                                        {order.payment_method?.replace('_', ' ')}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </SimpleLayout>
    );
};

export default MyOrders;
