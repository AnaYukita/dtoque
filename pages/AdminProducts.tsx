import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getAllProducts, createProduct, deleteProduct, updateProduct, Product, uploadProductImage } from '../services/productService';
import { supabase } from '../services/supabaseClient';
import { compressImage } from '../utils/imageUtils';

const AdminProducts: React.FC = () => {
    const navigate = useNavigate();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        price: '',
        category: 'camisetas' as 'camisetas' | 'canecas' | 'outros',
        image_url: '',
        stock: '0'
    });

    useEffect(() => {
        const checkAdmin = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user || user.email !== 'sofaixinhas@gmail.com') {
                navigate('/');
            }
        };
        checkAdmin();
    }, [navigate]);

    const fetchProducts = async () => {
        setLoading(true);
        const data = await getAllProducts();
        setProducts(data);
        setLoading(false);
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!imageFile && !formData.image_url) {
            alert('Por favor, selecione uma imagem.');
            return;
        }

        setSubmitting(true);
        try {
            let finalImageUrl = formData.image_url;

            // Se houver arquivo selecionado, comprime e sobe
            if (imageFile) {
                const compressedBlob = await compressImage(imageFile);
                finalImageUrl = await uploadProductImage(compressedBlob, imageFile.name);
            }

            await createProduct({
                name: formData.name,
                description: formData.description,
                price: parseFloat(formData.price),
                category: formData.category,
                image_url: finalImageUrl,
                stock: parseInt(formData.stock)
            });

            alert('Produto cadastrado com sucesso!');
            setFormData({
                name: '',
                description: '',
                price: '',
                category: 'camisetas',
                image_url: '',
                stock: '0'
            });
            setImageFile(null);
            setImagePreview(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
            fetchProducts();
        } catch (err: any) {
            console.error(err);
            alert(`Erro ao cadastrar produto: ${err.message || 'Erro desconhecido'}`);
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('Deseja realmente excluir este produto?')) {
            try {
                await deleteProduct(id);
                setProducts(prev => prev.filter(p => p.id !== id));
            } catch (err) {
                alert('Erro ao excluir produto.');
            }
        }
    };

    return (
        <div className="flex-1 bg-bg-light dark:bg-bg-dark p-8 md:p-12 overflow-y-auto">
            <div className="max-w-[1600px] mx-auto">
                <header className="flex items-center justify-between mb-12">
                    <div>
                        <Link to="/admin" className="text-primary font-bold text-sm flex items-center gap-1 mb-2 hover:underline">
                            <span className="material-symbols-outlined text-sm">arrow_back</span>
                            Voltar ao Painel
                        </Link>
                        <h1 className="text-4xl font-black text-brand-dark dark:text-white">Gerenciar Boutique</h1>
                    </div>
                </header>

                <div className="grid lg:grid-cols-3 gap-12">
                    {/* Form Section */}
                    <section className="lg:col-span-1">
                        <div className="bg-white dark:bg-[#152a20] p-8 rounded-3xl border border-[#e5e7eb] dark:border-[#2d3a33] shadow-sm sticky top-8">
                            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                                <span className="material-symbols-outlined text-primary">add_shopping_cart</span>
                                Novo Produto
                            </h2>
                            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-bold text-gray-400 uppercase ml-1">Nome do Produto</label>
                                    <input required name="name" value={formData.name} onChange={handleChange} className="h-11 px-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border-none focus:ring-2 focus:ring-primary text-sm" placeholder="Ex: Camiseta Fé Inabalável" />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-bold text-gray-400 uppercase ml-1">Descrição</label>
                                    <textarea name="description" value={formData.description} onChange={handleChange} className="p-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border-none focus:ring-2 focus:ring-primary text-sm min-h-[100px]" placeholder="Detalhes do produto..."></textarea>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs font-bold text-gray-400 uppercase ml-1">Preço (R$)</label>
                                        <input required name="price" type="number" step="0.01" value={formData.price} onChange={handleChange} className="h-11 px-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border-none focus:ring-2 focus:ring-primary text-sm" placeholder="0,00" />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs font-bold text-gray-400 uppercase ml-1">Estoque</label>
                                        <input required name="stock" type="number" value={formData.stock} onChange={handleChange} className="h-11 px-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border-none focus:ring-2 focus:ring-primary text-sm" placeholder="0" />
                                    </div>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-bold text-gray-400 uppercase ml-1">Categoria</label>
                                    <select name="category" value={formData.category} onChange={handleChange} className="h-11 px-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border-none focus:ring-2 focus:ring-primary text-sm outline-none">
                                        <option value="camisetas">Camisetas</option>
                                        <option value="canecas">Canecas</option>
                                        <option value="outros">Outros Artigos</option>
                                    </select>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-bold text-gray-400 uppercase ml-1">Imagem do Produto</label>
                                    <div
                                        onClick={() => fileInputRef.current?.click()}
                                        className="mt-1 cursor-pointer aspect-square rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center gap-2 hover:border-primary/50 transition-all overflow-hidden bg-gray-50/50 dark:bg-white/5"
                                    >
                                        {imagePreview ? (
                                            <img src={imagePreview} className="w-full h-full object-cover" alt="Preview" />
                                        ) : (
                                            <>
                                                <span className="material-symbols-outlined text-gray-400 text-3xl">add_a_photo</span>
                                                <span className="text-[10px] font-bold text-gray-400">UPLOAD DE FOTO</span>
                                            </>
                                        )}
                                    </div>
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleFileChange}
                                        accept="image/*"
                                        className="hidden"
                                    />
                                </div>
                                <button disabled={submitting} type="submit" className="mt-4 bg-primary text-brand-dark font-black py-4 rounded-xl shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50">
                                    {submitting ? 'Cadastrando...' : 'CADASTRAR PRODUTO'}
                                </button>
                            </form>
                        </div>
                    </section>

                    {/* List Section */}
                    <section className="lg:col-span-2">
                        <div className="bg-white dark:bg-[#152a20] rounded-3xl border border-[#e5e7eb] dark:border-[#2d3a33] shadow-sm overflow-hidden">
                            <div className="px-8 py-6 border-b border-[#e5e7eb] dark:border-[#2d3a33] flex items-center justify-between">
                                <h2 className="font-bold text-lg">Itens na Boutique</h2>
                                <span className="bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full text-xs font-bold text-gray-500">{products.length} Total</span>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="text-[10px] uppercase tracking-widest font-black text-gray-400 bg-gray-50/50 dark:bg-[#1a2e24]">
                                            <th className="px-8 py-4">Produto</th>
                                            <th className="px-8 py-4">Categoria</th>
                                            <th className="px-8 py-4">Estoque</th>
                                            <th className="px-8 py-4">Preço</th>
                                            <th className="px-8 py-4 text-right">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                        {loading ? (
                                            <tr>
                                                <td colSpan={5} className="px-8 py-20 text-center">
                                                    <span className="material-symbols-outlined animate-spin text-primary">cyclone</span>
                                                </td>
                                            </tr>
                                        ) : products.length === 0 ? (
                                            <tr>
                                                <td colSpan={5} className="px-8 py-20 text-center text-gray-400">Nenhum produto cadastrado.</td>
                                            </tr>
                                        ) : products.map(product => (
                                            <tr key={product.id} className="hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors">
                                                <td className="px-8 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <img src={product.image_url} className="size-10 rounded-lg object-cover" alt="" />
                                                        <div>
                                                            <p className="text-sm font-bold text-brand-dark dark:text-white line-clamp-1">{product.name}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-4">
                                                    <span className="text-[10px] font-bold bg-primary/10 text-brand-dark dark:text-primary px-2 py-1 rounded-md uppercase tracking-tighter">{product.category}</span>
                                                </td>
                                                <td className="px-8 py-4 font-medium text-sm">{product.stock} un.</td>
                                                <td className="px-8 py-4 font-bold text-sm text-primary">R$ {product.price?.toFixed(2)}</td>
                                                <td className="px-8 py-4 text-right">
                                                    <button onClick={() => handleDelete(product.id)} className="size-8 rounded-full hover:bg-red-50 text-red-400 hover:text-red-600 transition-all">
                                                        <span className="material-symbols-outlined text-sm">delete</span>
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
};

export default AdminProducts;
