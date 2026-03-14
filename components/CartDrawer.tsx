import React, { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { getCartItems, removeFromCart } from '../services/cartService';
import { initiateCheckout } from '../services/paymentService';
import { calculateShipping, ShippingOption } from '../services/shippingService';

interface CartDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    onCheckoutSuccess: () => void;
}

const CartDrawer: React.FC<CartDrawerProps> = ({ isOpen, onClose, onCheckoutSuccess }) => {
    const [items, setItems] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [zipCode, setZipCode] = useState('');
    const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
    const [loadingShipping, setLoadingShipping] = useState(false);
    const [selectedShipping, setSelectedShipping] = useState<ShippingOption | null>(null);
    const [profile, setProfile] = useState<{ full_name: string; cpf: string } | null>(null);
    const [existingAddress, setExistingAddress] = useState<any>(null);
    const [checkingProfile, setCheckingProfile] = useState(false);

    const fetchItems = async () => {
        setLoading(true);
        const data = await getCartItems();
        setItems(data);
        setLoading(false);
    };

    useEffect(() => {
        if (isOpen) {
            fetchItems();
            checkUserProfile();
        }
    }, [isOpen]);

    const checkUserProfile = async () => {
        setCheckingProfile(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                const { data: profileData } = await supabase
                    .from('profiles')
                    .select('full_name, cpf')
                    .eq('id', user.id)
                    .single();

                const { data: addressData } = await supabase
                    .from('shipping_addresses')
                    .select('*')
                    .eq('user_id', user.id)
                    .maybeSingle();

                setProfile(profileData);
                setExistingAddress(addressData); // We need a state for this
            }
        } catch (err) {
            console.error('Error checking profile:', err);
        } finally {
            setCheckingProfile(false);
        }
    };

    const handleRemove = async (id: string) => {
        try {
            await removeFromCart(id);
            setItems(items.filter(item => item.id !== id));
            // Dispatch event to update header count correctly
            window.dispatchEvent(new Event('cart-updated'));
            // Reset shipping if items change
            setShippingOptions([]);
            setSelectedShipping(null);
        } catch (err) {
            alert('Erro ao remover item.');
        }
    };

    const handleUpdateQuantity = async (id: string, currentQuantity: number, delta: number) => {
        const newQuantity = currentQuantity + delta;
        if (newQuantity < 1) {
            // If quantity would be 0, remove item instead
            await handleRemove(id);
            return;
        }

        try {
            const { error } = await supabase
                .from('cart_items')
                .update({ quantity: newQuantity })
                .eq('id', id);

            if (error) throw error;

            // Update local state
            setItems(items.map(item =>
                item.id === id ? { ...item, quantity: newQuantity } : item
            ));
        } catch (err) {
            console.error('Erro ao atualizar quantidade:', err);
            alert('Erro ao atualizar quantidade.');
        }
    };

    const handleZipCodeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value.replace(/\D/g, '').slice(0, 8);
        setZipCode(val);

        if (val.length === 8) {
            setLoadingShipping(true);
            try {
                // Filtramos apenas os produtos físicos (Boutique) para o cálculo de frete
                const shippingItems = items
                    .filter(i => !!i.products)
                    .map(i => ({
                        id: i.products.id,
                        width_cm: i.products.width_cm || 20,
                        height_cm: i.products.height_cm || 10,
                        length_cm: i.products.length_cm || 20,
                        weight_g: i.products.weight_g || 300,
                        price: i.products.price,
                        quantity: 1
                    }));

                if (shippingItems.length > 0) {
                    const options = await calculateShipping(val, shippingItems);
                    // Mostrar apenas Correios (PAC e SEDEX)
                    const correiosOptions = options.filter(opt => {
                        const name = opt.name.toUpperCase();
                        return (name.includes('PAC') || name.includes('SEDEX')) && !name.includes('PACKAGE');
                    });
                    setShippingOptions(correiosOptions);
                }
            } catch (err) {
                console.error('Erro ao buscar frete:', err);
            } finally {
                setLoadingShipping(false);
            }
        } else {
            setShippingOptions([]);
            setSelectedShipping(null);
        }
    };

    const handleCheckout = async () => {
        if (items.length === 0) return;
        setProcessing(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('Usuário não autenticado');

            // Pegar dados do perfil atualizados
            const { data: currentProfile } = await supabase
                .from('profiles')
                .select('full_name, cpf, phone')
                .eq('id', user.id)
                .single();

            if (!currentProfile?.full_name || !currentProfile?.cpf) {
                alert('Por favor, complete seu cadastro (Nome e CPF) no perfil para habilitar todas as formas de pagamento, incluindo Pix.');
                window.location.href = '/#/profile';
                return;
            }

            const checkoutItems = items.map(item => {
                const isBook = !!item.books;
                const resource = isBook ? item.books : item.products;
                return {
                    id: resource.id,
                    title: isBook ? resource.title : resource.name,
                    unit_price: resource.price || 0,
                    quantity: item.quantity || 1,
                    picture_url: resource.image_url
                };
            });

            // Add shipping as an item if selected
            if (selectedShipping) {
                checkoutItems.push({
                    id: `shipping-${selectedShipping.id}`,
                    title: `Frete: ${selectedShipping.name}`,
                    unit_price: parseFloat(selectedShipping.price),
                    quantity: 1,
                    picture_url: 'https://img.icons8.com/color/96/truck.png'
                });
            }

            const payerInfo: any = { email: user.email };

            // Separar Nome e Sobrenome (Mercado Pago prefere assim)
            if (currentProfile?.full_name) {
                const names = currentProfile.full_name.trim().split(' ');
                payerInfo.first_name = names[0];
                payerInfo.last_name = names.length > 1 ? names.slice(1).join(' ') : names[0];
            }

            if (currentProfile?.cpf) {
                payerInfo.identification = {
                    type: 'CPF',
                    number: currentProfile.cpf.replace(/\D/g, '')
                };
            }

            if (currentProfile?.phone) {
                const purePhone = currentProfile.phone.replace(/\D/g, '');
                if (purePhone.length >= 10) {
                    payerInfo.phone = {
                        area_code: purePhone.substring(0, 2),
                        number: purePhone.substring(2)
                    };
                }
            }

            // Adicionar Endereço (Melhora Score de Risco para Pix)
            const { data: addr } = await supabase
                .from('shipping_addresses')
                .select('*')
                .eq('user_id', user.id)
                .maybeSingle();

            if (addr) {
                const streetNumber = parseInt(addr.number?.replace(/\D/g, '')) || 0;
                payerInfo.address = {
                    zip_code: addr.zip_code?.replace(/\D/g, ''),
                    street_name: addr.street,
                    street_number: streetNumber > 0 ? streetNumber : 0,
                    neighborhood: addr.neighborhood,
                    city: addr.city,
                    federal_unit: addr.state
                };
            }

            // 0. Criar registro do Pedido (Persistência)
            console.log('0. Criando registro do pedido no banco...');
            const orderNumber = `LUM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

            const { data: order, error: orderError } = await supabase
                .from('orders')
                .insert({
                    user_id: user.id,
                    order_number: orderNumber,
                    status: 'pending',
                    subtotal: subtotal,
                    shipping_cost: shippingPrice,
                    total: total,
                    shipping_address_id: addr?.id,
                    shipping_method: selectedShipping?.name
                })
                .select()
                .single();

            if (orderError) throw new Error(`Erro ao criar pedido: ${orderError.message}`);

            // 0.1 Inserir itens do pedido
            const orderItemsData = items.map(item => {
                const isBook = !!item.books;
                const resource = isBook ? item.books : item.products;
                return {
                    order_id: order.id,
                    book_id: isBook ? resource.id : null,
                    product_id: !isBook ? resource.id : null,
                    item_name: isBook ? resource.title : resource.name,
                    item_price: resource.price || 0,
                    quantity: item.quantity || 1
                };
            });

            const { error: itemsError } = await supabase
                .from('order_items')
                .insert(orderItemsData);

            if (itemsError) throw new Error(`Erro ao salvar itens do pedido: ${itemsError.message}`);

            console.log('--- ENVIANDO PARA MERCADO PAGO ---');
            console.log('Order ID:', order.id);
            console.log('Payer Info:', payerInfo);
            console.log('Items:', checkoutItems);

            const result = await initiateCheckout(checkoutItems, payerInfo, order.id);

            if (result.debug_mp) {
                console.log('--- DEBUG MERCADO PAGO ---');
                console.log(result.debug_mp);
            }

            const { initPoint } = result;

            if (initPoint) {
                // Redirect user to Mercado Pago
                window.location.href = initPoint;
            } else {
                throw new Error('Falha ao gerar link de pagamento');
            }
        } catch (err: any) {
            console.error('Checkout error:', err);
            alert(err.message || 'Erro ao finalizar compra com Mercado Pago.');
        } finally {
            setProcessing(false);
        }
    };

    const hasPhysicalItems = items.some(item => !!item.products);

    const subtotal = items.reduce((acc, item) => {
        const price = (item.books?.price || item.products?.price || 0);
        const quantity = item.quantity || 1;
        return acc + (price * quantity);
    }, 0);
    const shippingPrice = selectedShipping ? parseFloat(selectedShipping.price) : 0;
    const total = subtotal + shippingPrice;

    if (!isOpen) return null;

    return (
        <div className={`fixed inset-0 z-[100] transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose}></div>

            <div className={`absolute inset-y-0 right-0 w-full max-w-md transform transition-transform duration-300 ease-out bg-white dark:bg-[#111814] shadow-2xl flex flex-col ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                <header className="px-6 py-6 border-b border-[#e5e7eb] dark:border-[#2d3a33] flex items-center justify-between shrink-0">
                    <h2 className="text-xl font-bold text-brand-dark dark:text-white flex items-center gap-2">
                        <span className="material-symbols-outlined">shopping_cart</span>
                        Seu Carrinho

                    </h2>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors">
                        <span className="material-symbols-outlined text-gray-500">close</span>
                    </button>
                </header>

                <div className="flex-1 overflow-y-auto px-6 py-4 min-h-0">
                    {loading ? (
                        <div className="h-full flex items-center justify-center py-20">
                            <span className="material-symbols-outlined animate-spin text-3xl text-primary">cyclone</span>
                        </div>
                    ) : items.length > 0 ? (
                        <div className="flex flex-col gap-6 py-4">
                            {items.map((item) => {
                                const isBook = !!item.books;
                                const resource = isBook ? item.books : item.products;
                                return (
                                    <div key={item.id} className="flex gap-4 group">
                                        <div className="size-20 rounded-xl overflow-hidden shadow-sm border dark:border-gray-800 shrink-0">
                                            <img src={resource.image_url} className="w-full h-full object-cover" alt={isBook ? resource.title : resource.name} />
                                        </div>
                                        <div className="flex-1 flex flex-col justify-center gap-0.5">
                                            <h3 className="text-sm font-bold text-brand-dark dark:text-white line-clamp-1">{isBook ? resource.title : resource.name}</h3>
                                            <p className="text-xs text-[primary/70]">{isBook ? resource.author : resource.category}</p>
                                            <span className="text-sm font-bold text-primary mt-1">R$ {resource.price?.toFixed(2).replace('.', ',')}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {/* Quantity controls */}
                                            <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
                                                <button
                                                    onClick={() => handleUpdateQuantity(item.id, item.quantity || 1, -1)}
                                                    className="size-6 rounded flex items-center justify-center text-brand-dark dark:text-white hover:bg-white dark:hover:bg-gray-700 transition-colors"
                                                >
                                                    <span className="material-symbols-outlined text-[16px]">remove</span>
                                                </button>
                                                <span className="text-xs font-bold text-brand-dark dark:text-white min-w-[20px] text-center">{item.quantity || 1}</span>
                                                <button
                                                    onClick={() => handleUpdateQuantity(item.id, item.quantity || 1, 1)}
                                                    className="size-6 rounded flex items-center justify-center text-brand-dark dark:text-white hover:bg-white dark:hover:bg-gray-700 transition-colors"
                                                >
                                                    <span className="material-symbols-outlined text-[16px]">add</span>
                                                </button>
                                            </div>
                                            {/* Delete button */}
                                            <button
                                                onClick={() => handleRemove(item.id)}
                                                className="size-8 rounded-full flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all font-bold md:opacity-0 group-hover:opacity-100"
                                            >
                                                <span className="material-symbols-outlined text-[20px]">delete</span>
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}

                            {/* Shipping Calculation Section - Only for Boutique items */}
                            {hasPhysicalItems ? (
                                <div className="mt-4 p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-dashed border-gray-200 dark:border-gray-700">
                                    <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 block">
                                        Simular Frete (CEP)
                                    </label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            placeholder="00000-000"
                                            value={zipCode}
                                            onChange={handleZipCodeChange}
                                            className="flex-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                                        />
                                        {loadingShipping && (
                                            <span className="material-symbols-outlined animate-spin text-primary self-center">cyclone</span>
                                        )}
                                    </div>

                                    {shippingOptions.length > 0 && (
                                        <div className="mt-4 flex flex-col gap-2">
                                            {shippingOptions.map(option => (
                                                <button
                                                    key={option.id}
                                                    onClick={() => setSelectedShipping(option)}
                                                    className={`flex items-center justify-between p-3 rounded-xl border transition-all text-left ${selectedShipping?.id === option.id
                                                        ? 'border-primary bg-primary/5 dark:bg-primary/10'
                                                        : 'border-gray-100 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                                                        }`}
                                                >
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-bold dark:text-white">{option.name}</span>
                                                        <span className="text-[10px] text-gray-500">Até {option.delivery_time} dias úteis</span>
                                                    </div>
                                                    <span className="text-sm font-black text-primary">R$ {option.price.replace('.', ',')}</span>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="mt-4 p-4 rounded-xl bg-primary/5 border border-primary/20 flex gap-3 items-center">
                                    <span className="material-symbols-outlined text-primary">download</span>
                                    <p className="text-[11px] text-[primary/70] font-medium leading-relaxed">
                                        Este pedido contém apenas produtos digitais. O conteúdo estará disponível na sua <strong>Biblioteca</strong> após a confirmação.
                                    </p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center gap-6 py-20 opacity-50">
                            <div className="size-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
                                <span className="material-symbols-outlined text-4xl">shopping_basket</span>
                            </div>
                            <p className="text-sm font-medium">Carrinho vazio por enquanto.</p>
                            <button
                                onClick={onClose}
                                className="text-primary text-xs font-bold uppercase tracking-widest hover:underline"
                            >
                                Voltar às Compras
                            </button>
                        </div>
                    )}
                </div>

                {isOpen && profile && (!profile.full_name || !profile.cpf || !existingAddress) && (
                    <div className="mx-6 mb-2 p-3 bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-900/20 rounded-xl flex items-start gap-3">
                        <span className="material-symbols-outlined text-amber-600 text-sm mt-0.5">warning</span>
                        <div className="flex-1">
                            <p className="text-[11px] font-bold text-amber-800 dark:text-amber-400">Dados Incompletos</p>
                            <p className="text-[10px] text-amber-700 dark:text-amber-500 leading-tight mt-0.5">
                                Complete seu Nome, CPF e Endereço no <a href="/#/profile" className="underline font-bold">Perfil</a> para liberar o pagamento via **Pix**.
                            </p>
                        </div>
                    </div>
                )}

                <footer className="px-6 py-8 border-t border-[#e5e7eb] dark:border-[#2d3a33] bg-gray-50/50 dark:bg-[#152a20]/50 shrink-0">
                    <div className="flex flex-col gap-4 mb-8">
                        <div className="flex items-center justify-between text-sm font-medium">
                            <span className="text-gray-500">Subtotal</span>
                            <span className="text-brand-dark dark:text-white">R$ {subtotal.toFixed(2).replace('.', ',')}</span>
                        </div>
                        {selectedShipping && (
                            <div className="flex items-center justify-between text-sm font-medium">
                                <span className="text-gray-500">Frete ({selectedShipping.name})</span>
                                <span className="text-brand-dark dark:text-white">R$ {shippingPrice.toFixed(2).replace('.', ',')}</span>
                            </div>
                        )}
                        <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-500 font-medium">Itens</span>
                            <span className="text-brand-dark dark:text-white">{items.length}</span>
                        </div>
                        <div className="border-t border-[#e5e7eb] dark:border-[#2d3a33] pt-4 flex items-center justify-between text-xl font-black">
                            <span className="text-brand-dark dark:text-white">Total</span>
                            <span className="text-brand-dark dark:text-white">R$ {total.toFixed(2).replace('.', ',')}</span>
                        </div>
                    </div>

                    <button
                        onClick={handleCheckout}
                        disabled={items.length === 0 || processing}
                        className="w-full bg-primary hover:bg-primary-dark text-brand-dark font-black py-4 rounded-xl shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2"
                    >
                        {processing ? (
                            <>
                                <span className="material-symbols-outlined animate-spin text-sm">cyclone</span>
                                Processando...
                            </>
                        ) : (
                            'Finalizar Compra'
                        )}
                    </button>
                </footer>
            </div>
        </div>
    );
};

export default CartDrawer;
