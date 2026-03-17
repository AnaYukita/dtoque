import React, { useState, useEffect } from 'react';
import { Sidebar } from '../components/Layout';
import { getAllBooks } from '../services/bookService';
import { addToCart } from '../services/cartService';
import { Book } from '../types';
import { supabase } from '../services/supabaseClient';
import { getProfile } from '../services/profileService';
import { Link, useSearchParams } from 'react-router-dom';
import { getDailyMessage } from '../services/dailyMessageService';

const Home: React.FC = () => {
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<{ id: string, name: string }[]>([]);
  const [dbLoading, setDbLoading] = useState(true);
  const [loading, setLoading] = useState<string | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [message, setMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [banners, setBanners] = useState<any[]>([]);
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);
  const selectedCategory = searchParams.get('category') || 'Todos';
  const dailyMessage = getDailyMessage();

  useEffect(() => {
    const fetchData = async () => {
      setDbLoading(true);
      try {
        // Fetch user profile if logged in
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const prof = await getProfile();
          setProfile(prof);
        }

        // Fetch Categories, Products and Banners in parallel
        const [categoriesRes, productsData, bannersRes] = await Promise.all([
          supabase.from('categories').select('*').order('name'),
          supabase.from('products').select('*').order('created_at', { ascending: false }),
          supabase.from('app_settings').select('value').eq('key', 'home_banners').single()
        ]);

        if (categoriesRes.data) {
          // Filter categories to show only relevant ones
          const relevantCategories = categoriesRes.data.filter(c => 
            !c.name.toLowerCase().includes('livro') && 
            !c.name.toLowerCase().includes('devocional') &&
            !c.name.toLowerCase().includes('ebook')
          );
          setCategories(relevantCategories);
        }

        if (productsData.data) {
          setBooks(productsData.data as any);
        }

        if (bannersRes.data?.value) {
          setBanners(JSON.parse(bannersRes.data.value).filter((b: any) => b.active));
        } else {
          // Fallback if no banners in DB
          setBanners([
            {
              id: 'mother',
              title: "Especial Dia das Mães",
              description: "Surpreenda com flores que não murcham. Nossas velas e arranjos aromáticos são memórias afetivas em forma de luz.",
              cta: "Ver Coleção",
              link: '/boutique',
              image_url: "https://images.unsplash.com/photo-1590734005177-3e4b7858f967?q=80&w=1200",
              bg_color: "#fdf5e6"
            }
          ]);
        }
      } catch (err) {
        console.error('Home Fetch Error:', err);
      } finally {
        setDbLoading(false);
      }
    };
    fetchData();
  }, []);

  // Carousel Auto-rotation
  React.useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentBannerIndex(prev => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [banners.length]);

  const nextBanner = () => {
    setCurrentBannerIndex(prev => (prev + 1) % banners.length);
  };

  const prevBanner = () => {
    setCurrentBannerIndex(prev => (prev - 1 + banners.length) % banners.length);
  };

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
      {/* <Sidebar /> */}
      <main className="flex-1 flex flex-col gap-10">
        <section className="relative overflow-hidden rounded-[32px] min-h-[400px] flex items-center group shadow-2xl transition-all duration-500 hover:shadow-primary/5">
          {banners.map((banner, index) => (
            <div 
              key={banner.id}
              className={`absolute inset-0 transition-all duration-1000 ease-in-out flex items-center ${
                index === currentBannerIndex ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-full shadow-inner'
              }`}
              style={{ display: index === currentBannerIndex ? 'flex' : 'none' }}
            >
              {/* Background with Color and Image */}
              <div className="absolute inset-0 transition-transform duration-[10000ms] ease-out scale-110 group-hover:scale-100" style={{ backgroundColor: banner.bg_color }}>
                {banner.image_url && (
                    <img src={banner.image_url} className="w-full h-full object-cover opacity-60 mix-blend-multiply" alt="" />
                )}
              </div>
              
              {/* Dynamic Overlay based on text color */}
              <div className={`absolute inset-0 ${banner.text_color === 'white' ? 'bg-gradient-to-r from-black/60 via-black/20 to-transparent' : 'bg-gradient-to-r from-white/40 via-white/10 to-transparent'}`}></div>
              
              <div className="relative z-10 px-12 py-10 max-w-2xl flex flex-col gap-6 animate-in fade-in slide-in-from-left duration-1000">
                <div className={`flex flex-col gap-3 ${banner.text_color === 'white' ? 'text-white' : 'text-brand-dark'}`}>
                  <span className="text-primary font-black uppercase tracking-[0.3em] text-[10px] opacity-80">DToque Boutique</span>
                  <h1 className="text-5xl md:text-6xl font-serif font-black leading-[1.1] drop-shadow-sm">{banner.title}</h1>
                  <p className="text-lg md:text-xl font-medium opacity-80 leading-relaxed max-w-lg italic font-display">{banner.description}</p>
                </div>
                <div className="flex items-center gap-4">
                  <Link to={banner.link || '/'}>
                    <button className={`px-10 py-4 rounded-2xl font-black transition-all flex items-center gap-3 shadow-xl text-base hover:scale-105 active:scale-95 ${
                        banner.text_color === 'white' ? 'bg-white text-primary hover:bg-gray-100' : 'bg-primary text-white hover:bg-primary-dark'
                    }`}>
                      {banner.cta || 'Confira Agora'}
                      <span className="material-symbols-outlined font-bold">arrow_forward</span>
                    </button>
                  </Link>
                </div>
              </div>
            </div>
          ))}

          {/* Carousel Controls - More Minimalist */}
          {banners.length > 1 && (
            <>
              <div className="absolute bottom-8 left-12 z-20 flex items-center gap-2">
                {banners.map((_, i) => (
                  <button 
                    key={i}
                    onClick={() => setCurrentBannerIndex(i)}
                    className={`h-1.5 transition-all duration-700 rounded-full ${
                      i === currentBannerIndex ? 'w-10 bg-primary shadow-sm' : 'w-2 bg-white/40 hover:bg-white/60'
                    }`}
                  />
                ))}
              </div>
              <div className="absolute bottom-8 right-12 z-20 flex items-center gap-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <button 
                  onClick={prevBanner}
                  className="size-12 rounded-full border-2 border-white/20 flex items-center justify-center text-white hover:bg-white/20 backdrop-blur-md transition-all active:scale-90"
                >
                  <span className="material-symbols-outlined">chevron_left</span>
                </button>
                <button 
                  onClick={nextBanner}
                  className="size-12 rounded-full border-2 border-white/20 flex items-center justify-center text-white hover:bg-white/20 backdrop-blur-md transition-all active:scale-90"
                >
                  <span className="material-symbols-outlined">chevron_right</span>
                </button>
              </div>
            </>
          )}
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
            <h2 className="text-3xl font-serif font-bold">Lembranças e Mimos</h2>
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
            <button 
              onClick={() => setSearchParams({ category: 'Todos' })}
              className={`flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-xl px-5 text-sm font-bold shadow-sm transition-all ${selectedCategory === 'Todos' ? 'bg-primary text-white' : 'bg-white dark:bg-[#1a2e24] font-medium'}`}
            >
              Todos
            </button>
            {categories.map((cat) => (
              <button 
                key={cat.id} 
                onClick={() => setSearchParams({ category: cat.name })}
                className={`flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-xl px-5 text-sm shadow-sm hover:shadow-md transition-all ${selectedCategory === cat.name ? 'bg-primary text-white font-bold' : 'bg-white dark:bg-[#1a2e24] font-medium'}`}
              >
                {cat.name}
              </button>
            ))}
            <button
              onClick={() => window.location.hash = '#/boutique'}
              className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-xl bg-[#5a4ea3]/10 text-[#5a4ea3] border border-[#5a4ea3]/20 px-5 text-sm font-bold shadow-sm hover:bg-[#5a4ea3] hover:text-white transition-all"
            >
              Ver Tudo na Loja <span className="material-symbols-outlined text-[18px]">shopping_bag</span>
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
            ) : books.filter(b => selectedCategory === 'Todos' || b.category === selectedCategory).length === 0 ? (
              <div className="col-span-full py-20 text-center opacity-50">
                <span className="material-symbols-outlined text-6xl mb-4">inventory_2</span>
                <p>Nenhum item encontrado nesta categoria no momento.</p>
              </div>
            ) : (
              books
                .filter(book => selectedCategory === 'Todos' || book.category === selectedCategory)
                .map((book) => (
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
                        <span className="text-xs text-primary/70 font-bold uppercase tracking-widest opacity-60">Pronta Entrega</span>
                        <span className="text-xl font-bold font-['Roboto'] whitespace-nowrap">R$ {book.price?.toFixed(2).replace('.', ',')}</span>
                      </div>
                      <button
                        onClick={() => handleAddToCart(book.id)}
                        disabled={loading === book.id}
                        className="w-full bg-primary hover:bg-primary-dark text-white px-3 py-2.5 rounded-xl font-['Roboto'] text-base transition-all flex items-center justify-center gap-2 shadow-md shadow-primary/10 disabled:opacity-50 hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap"
                      >
                        {loading === book.id ? 'Adicionando...' : 'Comprar Agora'}
                        <span className="material-symbols-outlined text-[18px]">shopping_cart</span>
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
