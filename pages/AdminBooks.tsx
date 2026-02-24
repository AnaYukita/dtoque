import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getAllBooks, createBook, deleteBook, updateBook } from '../services/bookService';
import { CATEGORIES } from '../constants';
import { supabase } from '../services/supabaseClient';

const AdminBooks: React.FC = () => {
    const navigate = useNavigate();
    const [books, setBooks] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [selectedBooks, setSelectedBooks] = useState<string[]>([]);
    const [deleting, setDeleting] = useState(false);
    const [renderKey, setRenderKey] = useState(0);
    const [lastSynced, setLastSynced] = useState<Date | null>(null);

    useEffect(() => {
        const checkAdmin = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user || user.email !== 'sofaixinhas@gmail.com') {
                navigate('/');
            }
        };
        checkAdmin();
    }, [navigate]);

    const [formData, setFormData] = useState({
        title: '',
        author: '',
        price: '',
        category: CATEGORIES[0].name,
        image_url: '',
        tag: 'Novo',
        weight_g: '',
        width_cm: '',
        height_cm: '',
        length_cm: ''
    });

    const fetchBooks = async () => {
        setLoading(true);
        const data = await getAllBooks();
        setBooks(data);
        setLastSynced(new Date());
        setLoading(false);
    };

    useEffect(() => {
        fetchBooks();
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await createBook({
                ...formData,
                price: parseFloat(formData.price),
                weight_g: parseInt(formData.weight_g) || 0,
                width_cm: parseInt(formData.width_cm) || 0,
                height_cm: parseInt(formData.height_cm) || 0,
                length_cm: parseInt(formData.length_cm) || 0
            });
            alert('Livro cadastrado com sucesso!');
            setFormData({
                title: '',
                author: '',
                price: '',
                category: CATEGORIES[0].name,
                image_url: '',
                tag: 'Novo',
                weight_g: '',
                width_cm: '',
                height_cm: '',
                length_cm: ''
            });
            fetchBooks();
        } catch (err) {
            alert('Erro ao cadastrar livro.');
        } finally {
            setSubmitting(false);
        }
    };

    const handlePublish = async (book: any) => {
        const price = prompt(`Defina o preço de venda para "${book.title}":`, "29.90");
        if (price === null) return;

        const numericPrice = parseFloat(price);
        if (isNaN(numericPrice)) {
            alert("Preço inválido.");
            return;
        }

        try {
            await updateBook(book.id, {
                price: numericPrice,
                tag: 'Novo' // Change tag from 'rascunho' to 'Novo' to show in store
            });
            alert('Livro publicado com sucesso na loja!');
            fetchBooks();
        } catch (err) {
            alert('Erro ao publicar livro.');
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Deseja realmente excluir este livro?')) return;

        setDeleting(true);
        try {
            console.log('Deleting book:', id);
            await deleteBook(id);

            // 1. Update local state immediately for instant feedback
            setBooks(prev => prev.filter(book => String(book.id) !== String(id)));
            setSelectedBooks(prev => prev.filter(pkgId => String(pkgId) !== String(id)));

            console.log('Book removed from state');

            // 2. Safety re-fetch
            setTimeout(() => {
                fetchBooks();
            }, 1500);
        } catch (err: any) {
            console.error('Error deleting book:', err);
            alert(`Erro ao excluir livro: ${err.message || 'Erro desconhecido'}`);
            // If it failed, re-fetch to be sure
            await fetchBooks();
        } finally {
            setDeleting(false);
        }
    };

    const handleBulkDelete = async () => {
        if (selectedBooks.length === 0) return;

        const confirmDelete = window.confirm(`Tem certeza que deseja excluir ${selectedBooks.length} livro(s)?`);
        if (!confirmDelete) return;

        setDeleting(true);
        try {
            console.log('Bulk deleting books:', selectedBooks);
            // Delete all selected books
            await Promise.all(selectedBooks.map(id => deleteBook(id)));

            alert('Livros excluídos com sucesso!');

            // Clear selection and re-fetch everything to be safe
            setSelectedBooks([]);
            await fetchBooks();
        } catch (err: any) {
            console.error('Error in bulk delete:', err);
            alert(`Erro ao excluir alguns livros: ${err.message || 'Erro desconhecido'}`);
            await fetchBooks();
        } finally {
            setDeleting(false);
        }
    };

    const toggleBookSelection = (bookId: string) => {
        setSelectedBooks(prev =>
            prev.includes(bookId)
                ? prev.filter(id => id !== bookId)
                : [...prev, bookId]
        );
    };

    const toggleSelectAll = () => {
        if (selectedBooks.length === books.length) {
            setSelectedBooks([]);
        } else {
            setSelectedBooks(books.map(b => b.id));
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
                        <h1 className="text-4xl font-black text-brand-dark dark:text-white">Gerenciar Catálogo</h1>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex flex-col items-end">
                            <div className="flex items-center gap-2">
                                <div className={`size-2 rounded-full ${loading ? 'bg-primary animate-pulse' : 'bg-green-500'}`}></div>
                                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                                    {loading ? 'Sincronizando...' : 'Live Sync Ativo'}
                                </span>
                            </div>
                            {lastSynced && (
                                <span className="text-[10px] text-gray-400">
                                    Última atualização: {lastSynced.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                </span>
                            )}
                        </div>
                        <button
                            onClick={() => fetchBooks()}
                            disabled={loading}
                            className="bg-white dark:bg-[#152a20] size-10 rounded-xl border border-[#e5e7eb] dark:border-[#2d3a33] flex items-center justify-center hover:bg-gray-50 dark:hover:bg-white/5 transition-all shadow-sm"
                            title="Forçar Atualização"
                        >
                            <span className={`material-symbols-outlined text-xl ${loading ? 'animate-spin text-primary' : 'text-gray-400'}`}>
                                refresh
                            </span>
                        </button>
                    </div>
                </header>

                <div className="grid lg:grid-cols-3 gap-12">
                    {/* Form Section */}
                    <section className="lg:col-span-1">
                        <div className="bg-white dark:bg-[#152a20] p-8 rounded-3xl border border-[#e5e7eb] dark:border-[#2d3a33] shadow-sm sticky top-8">
                            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                                <span className="material-symbols-outlined text-primary">add_circle</span>
                                Novo E-book
                            </h2>
                            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-bold text-gray-400 uppercase ml-1">Título</label>
                                    <input required name="title" value={formData.title} onChange={handleChange} className="h-11 px-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border-none focus:ring-2 focus:ring-primary text-sm" placeholder="Ex: O Poder da Fé" />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-bold text-gray-400 uppercase ml-1">Autor</label>
                                    <input required name="author" value={formData.author} onChange={handleChange} className="h-11 px-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border-none focus:ring-2 focus:ring-primary text-sm" placeholder="Nome do autor" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs font-bold text-gray-400 uppercase ml-1">Preço (R$)</label>
                                        <input required name="price" type="number" step="0.01" value={formData.price} onChange={handleChange} className="h-11 px-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border-none focus:ring-2 focus:ring-primary text-sm" placeholder="0,00" />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs font-bold text-gray-400 uppercase ml-1">Categoria</label>
                                        <select name="category" value={formData.category} onChange={handleChange} className="h-11 px-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border-none focus:ring-2 focus:ring-primary text-sm outline-none">
                                            {CATEGORIES.map(cat => <option key={cat.name} value={cat.name}>{cat.name}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-bold text-gray-400 uppercase ml-1">URL da Capa</label>
                                    <input required name="image_url" value={formData.image_url} onChange={handleChange} className="h-11 px-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border-none focus:ring-2 focus:ring-primary text-sm" placeholder="https://..." />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-bold text-gray-400 uppercase ml-1">Tag (Opcional)</label>
                                    <input name="tag" value={formData.tag} onChange={handleChange} className="h-11 px-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border-none focus:ring-2 focus:ring-primary text-sm" placeholder="Ex: Novo, Destaque" />
                                </div>

                                <div className="border-t border-gray-100 dark:border-gray-800 pt-4 mt-2">
                                    <h3 className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-4 flex items-center gap-1">
                                        <span className="material-symbols-outlined text-xs">local_shipping</span>
                                        Dimensões para Frete
                                    </h3>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="flex flex-col gap-1">
                                            <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Peso (g)</label>
                                            <input name="weight_g" type="number" value={formData.weight_g} onChange={handleChange} className="h-10 px-3 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border-none focus:ring-2 focus:ring-primary text-xs" placeholder="500" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Comp. (cm)</label>
                                            <input name="length_cm" type="number" value={formData.length_cm} onChange={handleChange} className="h-10 px-3 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border-none focus:ring-2 focus:ring-primary text-xs" placeholder="25" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Largura (cm)</label>
                                            <input name="width_cm" type="number" value={formData.width_cm} onChange={handleChange} className="h-10 px-3 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border-none focus:ring-2 focus:ring-primary text-xs" placeholder="20" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Altura (cm)</label>
                                            <input name="height_cm" type="number" value={formData.height_cm} onChange={handleChange} className="h-10 px-3 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border-none focus:ring-2 focus:ring-primary text-xs" placeholder="2" />
                                        </div>
                                    </div>
                                </div>
                                <button disabled={submitting} type="submit" className="mt-4 bg-primary/10 border border-primary/20 text-primary hover:bg-primary hover:text-brand-dark font-black py-4 rounded-xl shadow-sm transition-all disabled:opacity-50">
                                    {submitting ? 'Cadastrando...' : 'Cadastrar Livro'}
                                </button>
                            </form>
                        </div>
                    </section>

                    {/* List Section */}
                    <section className="lg:col-span-2">
                        <div className="bg-white dark:bg-[#152a20] rounded-3xl border border-[#e5e7eb] dark:border-[#2d3a33] shadow-sm overflow-hidden">
                            <div className="px-8 py-6 border-b border-[#e5e7eb] dark:border-[#2d3a33] flex items-center justify-between">
                                <h2 className="font-bold text-lg">Livros no Catálogo</h2>
                                <div className="flex items-center gap-4">
                                    <span className="bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full text-xs font-bold text-gray-500">{books.length} Total</span>
                                    {books.length > 0 && (
                                        <>
                                            <button
                                                onClick={toggleSelectAll}
                                                className="text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-primary transition-colors flex items-center gap-1"
                                            >
                                                <span className="material-symbols-outlined text-sm">
                                                    {selectedBooks.length === books.length ? 'check_box' : 'check_box_outline_blank'}
                                                </span>
                                                {selectedBooks.length === books.length ? 'Desmarcar' : 'Selecionar Todos'}
                                            </button>
                                            {selectedBooks.length > 0 && (
                                                <button
                                                    onClick={handleBulkDelete}
                                                    disabled={deleting}
                                                    className="bg-red-500 hover:bg-red-600 text-white px-4 py-1.5 rounded-lg text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-2"
                                                >
                                                    <span className="material-symbols-outlined text-sm">delete</span>
                                                    {deleting ? 'Excluindo...' : `Excluir (${selectedBooks.length})`}
                                                </button>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="text-[10px] uppercase tracking-widest font-black text-gray-400 bg-gray-50/50 dark:bg-[#1a2e24]">
                                            <th className="px-4 py-4 w-12"></th>
                                            <th className="px-8 py-4">Livro</th>
                                            <th className="px-8 py-4">Categoria</th>
                                            <th className="px-8 py-4">Preço</th>
                                            <th className="px-8 py-4 text-right">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody key={renderKey} className="divide-y divide-gray-100 dark:divide-gray-800">
                                        {loading ? (
                                            <tr>
                                                <td colSpan={5} className="px-8 py-20 text-center">
                                                    <span className="material-symbols-outlined animate-spin text-primary">cyclone</span>
                                                </td>
                                            </tr>
                                        ) : books.map(book => (
                                            <tr key={book.id} className="hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors">
                                                <td className="px-4 py-4">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedBooks.includes(book.id)}
                                                        onChange={() => toggleBookSelection(book.id)}
                                                        className="w-4 h-4 rounded border-gray-300 cursor-pointer accent-primary"
                                                    />
                                                </td>
                                                <td className="px-8 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <img src={book.image_url} className="size-10 rounded-lg object-cover" alt="" />
                                                        <div>
                                                            <p className="text-sm font-bold text-brand-dark dark:text-white line-clamp-1">{book.title}</p>
                                                            <p className="text-xs text-[primary/70]">{book.author}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-4">
                                                    <span className="text-[10px] font-bold bg-accent-lilac/10 text-accent-lilac px-2 py-1 rounded-md">{book.category}</span>
                                                </td>
                                                <td className="px-8 py-4 font-bold text-sm">R$ {book.price?.toFixed(2)}</td>
                                                <td className="px-8 py-4 text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            onClick={() => handlePublish(book)}
                                                            className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter transition-all ${book.tag === 'rascunho' || !book.price
                                                                ? 'bg-primary text-brand-dark hover:bg-brand-dark hover:text-white'
                                                                : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                                                                }`}
                                                            title="Publicar na Loja"
                                                        >
                                                            {book.tag === 'rascunho' || !book.price ? 'Publicar' : 'Atualizar'}
                                                        </button>
                                                        {/* Removed Social Generator buttons */}
                                                        <button onClick={() => handleDelete(book.id)} className="size-8 rounded-full hover:bg-red-50 text-red-400 hover:text-red-600 transition-all">
                                                            <span className="material-symbols-outlined text-sm">delete</span>
                                                        </button>
                                                    </div>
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

export default AdminBooks;
