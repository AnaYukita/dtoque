import React, { useState, useEffect } from 'react';
import { Sidebar } from '../components/Layout';
import { getAllProducts, Product } from '../services/productService';
import { addToCart } from '../services/cartService';

const Boutique: React.FC = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [dbLoading, setDbLoading] = useState(true);
    const [loading, setLoading] = useState<string | null>(null);
    const [message, setMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null);

    useEffect(() => {
        const fetchProducts = async () => {
            setDbLoading(true);
            try {
                const data = await getAllProducts();
                setProducts(data);
            } catch (err) {
                console.error('Falha ao carregar produtos:', err);
            } finally {
                setDbLoading(false);
            }
        };
        fetchProducts();
    }, []);

    const handleAddToCart = async (productId: string) => {
        setLoading(productId);
        setMessage(null);
        try {
            await addToCart(productId);
            setMessage({ text: 'Produto adicionado ao carrinho!', type: 'success' });
            window.dispatchEvent(new Event('cart-updated'));
            setTimeout(() => setMessage(null), 3000);
        } catch (err: any) {
            setMessage({ text: err.message || 'Erro ao adicionar ao carrinho.', type: 'error' });
            setTimeout(() => setMessage(null), 5000);
        } finally {
            setLoading(null);
        }
    };

    return (
        <div className="w-full flex gap-8 px-6 py-8">
            <Sidebar />
            <main className="flex-1 flex flex-col gap-10">
                <section className="relative overflow-hidden rounded-3xl bg-[#111814] text-white min-h-[320px] flex items-center group">
                    <div className="absolute inset-0 opacity-40 group-hover:scale-105 transition-transform duration-700 bg-cover bg-center" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=1200&auto=format&fit=crop')" }}></div>
                    <div className="absolute inset-0 bg-gradient-to-r from-[#111814] via-[#111814]/70 to-transparent"></div>
                    <div className="relative z-10 px-12 py-12 max-w-2xl flex flex-col gap-4">
                        <div className="flex flex-col gap-2">
                            <span className="text-primary font-bold uppercase tracking-widest text-xs">Boutique Lumina</span>
                            <h1 className="text-5xl font-serif leading-tight text-white">Estética Cristã em Cada Detalhe</h1>
                            <p className="text-lg text-white/70">Camisetas, canecas e artigos que expressam sua fé com propósito.</p>
                        </div>
                    </div>
                </section>

                <section className="flex flex-col gap-6">
                    <div className="flex items-center justify-between px-2">
                        <h2 className="text-3xl font-serif font-bold">Coleção Exclusiva</h2>
                        {message && (
                            <div className={`px-4 py-2 rounded-lg text-sm font-bold border animate-bounce ${message.type === 'success' ? 'bg-primary/20 border-primary text-brand-dark' : 'bg-red-500/20 border-red-500 text-red-600'
                                }`}>
                                {message.text}
                            </div>
                        )}
                    </div>

                    <div className="flex gap-3 px-2 overflow-x-auto no-scrollbar pb-2">
                        <button className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-xl bg-primary text-white px-5 text-sm font-bold shadow-sm">Todos</button>
                        <button className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-xl bg-white dark:bg-[#1a2e24] px-5 text-sm font-medium shadow-sm hover:shadow-md transition-shadow">Camisetas</button>
                        <button className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-xl bg-white dark:bg-[#1a2e24] px-5 text-sm font-medium shadow-sm hover:shadow-md transition-shadow">Canecas</button>
                        <button className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-xl bg-white dark:bg-[#1a2e24] px-5 text-sm font-medium shadow-sm hover:shadow-md transition-shadow">Acessórios</button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-8">
                        {dbLoading ? (
                            [1, 2, 3, 4].map((i) => (
                                <div key={i} className="bg-white dark:bg-[#1a2e24] rounded-2xl overflow-hidden shadow-sm h-[450px] animate-pulse">
                                    <div className="aspect-square bg-gray-100 dark:bg-gray-800"></div>
                                    <div className="p-5 flex flex-col gap-4">
                                        <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded w-2/3"></div>
                                        <div className="h-3 bg-gray-50 dark:bg-gray-800 rounded w-1/2"></div>
                                    </div>
                                </div>
                            ))
                        ) : products.length === 0 ? (
                            <div className="col-span-full py-20 text-center opacity-50 bg-gray-50 dark:bg-gray-900/20 rounded-3xl border-2 border-dashed border-gray-200 dark:border-gray-800">
                                <span className="material-symbols-outlined text-6xl mb-4 text-primary">shopping_bag</span>
                                <p className="text-lg font-medium">Nossa boutique está sendo preparada.</p>
                                <p className="text-sm">Novas coleções de camisetas e canecas chegam em breve!</p>
                            </div>
                        ) : (
                            products.map((product) => (
                                <div key={product.id} className="group bg-white dark:bg-[#1a2e24] rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col border border-transparent dark:border-gray-800">
                                    <div className="relative aspect-square p-5 pb-0 overflow-hidden bg-gray-50 dark:bg-black/20">
                                        <div className="w-full h-full rounded-2xl overflow-hidden shadow-inner bg-white dark:bg-gray-900/50">
                                            <img className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" src={product.image_url} alt={product.name} />
                                        </div>
                                        {product.category !== 'Importação Manual' && product.category !== 'Manual Mode' && (
                                            <div className="absolute top-7 left-7">
                                                <span className="bg-primary/20 backdrop-blur-md text-brand-dark px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm">{product.category}</span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="p-5 flex flex-col flex-1 gap-4">
                                        <div className="flex flex-col gap-1">
                                            <h3 className="font-bold text-lg leading-tight line-clamp-2 font-['Roboto']">{product.name}</h3>
                                            <p className="text-sm text-primary/70 line-clamp-2 min-h-[40px]">{product.description}</p>
                                        </div>
                                        <div className="mt-auto pt-4 border-t border-gray-100 dark:border-gray-800 flex flex-col gap-4">
                                            <div className="flex items-center justify-between">
                                                <div className="flex flex-col">
                                                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Preço Individual</span>
                                                    <span className="text-xl font-bold font-['Roboto'] whitespace-nowrap">R$ {product.price?.toFixed(2).replace('.', ',')}</span>
                                                </div>
                                                <div className="size-8 rounded-lg bg-gray-50 dark:bg-gray-800 flex items-center justify-center text-primary/70 opacity-50">
                                                    <span className="material-symbols-outlined text-sm">local_shipping</span>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => handleAddToCart(product.id)}
                                                disabled={loading === product.id}
                                                className="w-full bg-primary hover:bg-primary-dark text-white px-3 py-2.5 rounded-xl font-['Roboto'] text-base transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/20 disabled:opacity-50 hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap"
                                            >
                                                {loading === product.id ? 'PROCESSANDO...' : 'COMPRAR AGORA'}
                                                <span className="material-symbols-outlined text-[20px]">add_shopping_cart</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
};

export default Boutique;
