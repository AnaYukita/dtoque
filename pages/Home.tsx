import React, { useState, useEffect } from 'react';
import { Sidebar } from '../components/Layout';
import { getAllBooks } from '../services/bookService';
import { addToCart } from '../services/cartService';
import { Book } from '../types';
import { supabase } from '../services/supabaseClient';
import { getProfile } from '../services/profileService';
import { Link } from 'react-router-dom';
import { getDailyMessage } from '../services/dailyMessageService';

const Home: React.FC = () => {
  const [books, setBooks] = useState<Book[]>([]);
  const [dbLoading, setDbLoading] = useState(true);
  const [loading, setLoading] = useState<string | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [message, setMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null);
  const dailyMessage = getDailyMessage();

  useEffect(() => {
    const fetchData = async () => {
      setDbLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const prof = await getProfile();
        setProfile(prof);
      }
      const data = await getAllBooks();
      // Filter out drafts (books with tag 'rascunho' or price 0)
      const officialBooks = data.filter((b: any) => b.tag !== 'rascunho' && b.price > 0);
      setBooks(officialBooks);
      setDbLoading(false);
    };
    fetchData();
  }, []);

  const isProfileIncomplete = profile && (!profile.full_name || !profile.cpf);

  const handleAddToCart = async (bookId: string) => {
    setLoading(bookId);
    setMessage(null);
    try {
      await addToCart(bookId);
      setMessage({ text: 'Adicionado ao carrinho!', type: 'success' });
      // Notify header to update count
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
          <div className="absolute inset-0 opacity-50 group-hover:scale-105 transition-transform duration-700 bg-cover bg-center" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1490730141103-6ac277a5bf4e?q=80&w=1200&auto=format&fit=crop')" }}></div>
          <div className="absolute inset-0 bg-gradient-to-r from-[#111814] via-[#111814]/80 to-transparent"></div>
          <div className="relative z-10 px-12 py-10 max-w-2xl flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <span className="text-primary font-bold uppercase tracking-widest text-xs">Palavra do Dia</span>
              <h1 className="text-5xl font-serif leading-tight">{dailyMessage.title}</h1>
              <p className="text-lg text-white/70 line-clamp-2">{dailyMessage.description}</p>
            </div>
            <div className="flex items-center gap-4">
              <button className="bg-primary hover:bg-opacity-90 text-brand-dark px-6 py-2.5 rounded-xl font-bold transition-all flex items-center gap-2 shadow-lg shadow-primary/20 text-sm">
                {dailyMessage.cta}
                <span className="material-symbols-outlined text-base">arrow_right_alt</span>
              </button>
              <button className="border border-white/20 hover:bg-white/10 px-6 py-2.5 rounded-xl font-bold transition-all text-white backdrop-blur-sm text-sm">
                Saiba Mais
              </button>
            </div>
          </div>
        </section>

        {isProfileIncomplete && (
          <div className="bg-accent-lilac/20 border border-accent-lilac/40 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-4 animate-in fade-in slide-in-from-left duration-500">
            <div className="flex items-center gap-4">
              <div className="size-10 bg-[#5a4ea3] text-white rounded-xl flex items-center justify-center">
                <span className="material-symbols-outlined">notification_important</span>
              </div>
              <div>
                <p className="font-bold text-[#5a4ea3]">Complete seu cadastro!</p>
                <p className="text-xs text-[#5a4ea3]/80">Adicione seu nome, CPF e endereço para uma experiência completa.</p>
              </div>
            </div>
            <Link to="/profile" className="bg-[#5a4ea3] text-white px-6 py-2 rounded-xl text-sm font-bold hover:shadow-lg transition-all shrink-0">
              Completar Agora
            </Link>
          </div>
        )}

        <section className="flex flex-col gap-6">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-3xl font-serif font-bold">Destaques Espirituais</h2>
            {message && (
              <div className={`px-4 py-2 rounded-lg text-sm font-bold border animate-bounce ${message.type === 'success' ? 'bg-primary/20 border-primary text-brand-dark' : 'bg-red-500/20 border-red-500 text-red-600'
                }`}>
                {message.text}
              </div>
            )}
            <div className="flex gap-2">
              <button className="p-2 border border-[#e5e1da] rounded-lg hover:bg-white transition-colors dark:border-[#22332a] dark:hover:bg-gray-800">
                <span className="material-symbols-outlined">chevron_left</span>
              </button>
              <button className="p-2 border border-[#e5e1da] rounded-lg hover:bg-white transition-colors dark:border-[#22332a] dark:hover:bg-gray-800">
                <span className="material-symbols-outlined">chevron_right</span>
              </button>
            </div>
          </div>
          <div className="flex gap-3 px-2 overflow-x-auto no-scrollbar">
            <button className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-xl bg-primary text-white px-5 text-sm font-bold shadow-sm">Todos</button>
            <button className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-xl bg-white dark:bg-[#1a2e24] px-5 text-sm font-medium shadow-sm hover:shadow-md transition-shadow">Livros Cristãos (Virtual)</button>
            <button
              onClick={() => window.location.hash = '#/boutique'}
              className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-xl bg-[#5a4ea3]/10 text-[#5a4ea3] border border-[#5a4ea3]/20 px-5 text-sm font-bold shadow-sm hover:bg-[#5a4ea3] hover:text-white transition-all"
            >
              Boutique Cristã <span className="material-symbols-outlined text-[18px]">shopping_bag</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-8">
            {dbLoading ? (
              // Loading Skeleton
              [1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white dark:bg-[#1a2e24] rounded-2xl overflow-hidden shadow-sm h-[400px] animate-pulse">
                  <div className="aspect-[2/3] bg-gray-100 dark:bg-gray-800"></div>
                  <div className="p-5 flex flex-col gap-4">
                    <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded w-2/3"></div>
                    <div className="h-3 bg-gray-50 dark:bg-gray-800 rounded w-1/2"></div>
                  </div>
                </div>
              ))
            ) : books.length === 0 ? (
              <div className="col-span-full py-20 text-center opacity-50">
                <span className="material-symbols-outlined text-6xl mb-4">inventory_2</span>
                <p>Nenhum livro disponível no momento. Volte em breve!</p>
              </div>
            ) : (
              books.map((book) => (
                <div key={book.id} className="group bg-white dark:bg-[#1a2e24] rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col border border-transparent dark:border-gray-800">
                  <div className="relative aspect-[2/3] p-4 pb-0 overflow-hidden">
                    <div className="w-full h-full rounded-xl overflow-hidden shadow-inner bg-gray-50 dark:bg-gray-900/50">
                      <img className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" src={book.image_url} alt={book.title} />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                        <button className="size-10 rounded-full bg-white text-brand-dark flex items-center justify-center hover:bg-primary transition-colors">
                          <span className="material-symbols-outlined">visibility</span>
                        </button>
                      </div>
                    </div>
                    {book.category !== 'Importação Manual' && book.category !== 'Manual Mode' && (
                      <div className="absolute top-6 left-6">
                        <span className="bg-accent-lilac text-[#5a4ea3] px-2 py-1 rounded-md text-[10px] font-extrabold uppercase tracking-tighter shadow-sm">{book.category}</span>
                      </div>
                    )}
                  </div>
                  <div className="p-5 flex flex-col flex-1 gap-4">
                    <div className="flex flex-col gap-1">
                      <h3 className="font-bold text-lg leading-tight line-clamp-2 font-['Roboto']">{book.title}</h3>
                      <p className="text-sm text-primary/70 font-medium">{book.author}</p>
                    </div>
                    <div className="mt-auto pt-4 flex flex-col gap-4 border-t border-gray-100/50 dark:border-gray-800/50">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-primary/70 font-bold uppercase tracking-widest opacity-60">Digital</span>
                        <span className="text-xl font-bold font-['Roboto'] whitespace-nowrap">R$ {book.price?.toFixed(2).replace('.', ',')}</span>
                      </div>
                      <button
                        onClick={() => handleAddToCart(book.id)}
                        disabled={loading === book.id}
                        className="w-full bg-primary hover:bg-primary-dark text-white px-3 py-2.5 rounded-xl font-['Roboto'] text-base transition-all flex items-center justify-center gap-2 shadow-md shadow-primary/10 disabled:opacity-50 hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap"
                      >
                        {loading === book.id ? 'Adicionando...' : 'Adicionar ao Carrinho'}
                        <span className="material-symbols-outlined text-[18px]">add_shopping_cart</span>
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

export default Home;
