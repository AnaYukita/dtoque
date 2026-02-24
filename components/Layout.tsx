
import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { CATEGORIES } from '../constants';
import { supabase } from '../services/supabaseClient';
import { getCartItems } from '../services/cartService';

export const Header: React.FC = () => {
  const [user, setUser] = React.useState<any>(null);
  const [cartCount, setCartCount] = React.useState(0);
  const navigate = useNavigate();

  const fetchCartCount = React.useCallback(async () => {
    if (user) {
      const items = await getCartItems();
      setCartCount(items.length);
    } else {
      setCartCount(0);
    }
  }, [user]);

  React.useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    // Listen for cart updates
    window.addEventListener('cart-updated', fetchCartCount);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('cart-updated', fetchCartCount);
    };
  }, [fetchCartCount]);

  React.useEffect(() => {
    fetchCartCount();
  }, [user, fetchCartCount]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
    window.location.reload(); // Force reload to ensure clean state
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-solid border-[#e5e1da] bg-bg-light/80 backdrop-blur-md dark:bg-bg-dark/80 dark:border-[#22332a] px-4 py-2">
      <div className="w-full flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-4 group shrink-0">
          <img src="/logo-horizontal.png" alt="DToque Boutique Cristã" className="h-[120px] w-auto object-contain transition-transform group-hover:scale-105" />
        </Link>
        <div className="flex-1 max-w-lg hidden md:block">
          <div className="relative group">
            <div className="absolute inset-y-0 right-0 pr-5 flex items-center pointer-events-none text-[primary/70]">
              <span className="material-symbols-outlined">search</span>
            </div>
            <input
              className="block w-full pl-6 pr-14 py-3 border-none bg-white dark:bg-[#1a2e24] rounded-2xl focus:ring-2 focus:ring-primary shadow-md placeholder:text-[primary/70] text-base transition-all"
              placeholder="Buscar e-books, autores ou gêneros..."
              type="text"
            />
          </div>
        </div>
        <div className="flex items-center gap-4">
          <nav className="hidden lg:flex items-center gap-6">
            <NavLink to="/" className={({ isActive }) => `text-base font-bold hover:text-primary transition-colors ${isActive ? 'text-primary' : ''}`}>Explorar</NavLink>
            <NavLink to="/boutique" className={({ isActive }) => `text-base font-bold hover:text-primary transition-colors ${isActive ? 'text-primary' : ''}`}>Boutique</NavLink>
            <NavLink to="/library" className={({ isActive }) => `text-base font-bold hover:text-primary transition-colors ${isActive ? 'text-primary' : ''}`}>Minha Biblioteca</NavLink>
            {user?.email === 'sofaixinhas@gmail.com' && (
              <NavLink to="/creator" className={({ isActive }) => `text-base font-bold hover:text-primary transition-colors ${isActive ? 'text-primary' : ''}`}>Escritor IA</NavLink>
            )}
            {user?.email === 'sofaixinhas@gmail.com' && (
              <NavLink to="/daily-posts" className={({ isActive }) => `text-base font-bold hover:text-primary transition-colors ${isActive ? 'text-primary' : ''}`}>Posts Diários</NavLink>
            )}
            {user?.email === 'sofaixinhas@gmail.com' && (
              <NavLink to="/admin" className={({ isActive }) => `text-base font-black text-primary border border-primary/30 px-3 py-1.5 rounded-lg hover:bg-primary hover:text-brand-dark transition-all flex items-center gap-1.5 ${isActive ? 'bg-primary/10' : ''}`}>
                <span className="material-symbols-outlined text-[18px]">admin_panel_settings</span>
                Painel Admin
              </NavLink>
            )}
          </nav>
          <div className="flex items-center gap-4 border-l border-[#e5e1da] pl-4 dark:border-[#22332a]">
            {user ? (
              <div className="flex items-center gap-4">
                <button
                  onClick={() => window.dispatchEvent(new Event('toggle-cart'))}
                  className="relative p-2 rounded-full hover:bg-white dark:hover:bg-[#1a2e24] transition-colors"
                >
                  <span className="material-symbols-outlined">shopping_cart</span>
                  {cartCount > 0 && (
                    <span className="absolute top-0 right-0 size-4 bg-primary text-[10px] font-bold flex items-center justify-center rounded-full animate-in zoom-in duration-300">
                      {cartCount}
                    </span>
                  )}
                </button>
                <div className="group relative">
                  <Link
                    to="/profile"
                    className="flex items-center justify-center size-9 rounded-full bg-primary/10 border-2 border-primary cursor-pointer hover:scale-105 transition-transform overflow-hidden"
                  >
                    <span className="material-symbols-outlined text-3xl text-primary fill-icon">account_circle</span>
                  </Link>
                  <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-[#152a20] rounded-xl shadow-lg border border-[#e5e7eb] dark:border-[#2d3a33] py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-[60]">
                    <div className="px-4 py-2 border-b border-[#e5e7eb] dark:border-[#2d3a33]">
                      <p className="text-xs font-bold text-brand-dark dark:text-white truncate">{user.email}</p>
                    </div>
                    <Link to="/profile" className="w-full text-left px-4 py-2 text-sm text-brand-dark dark:text-white hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-2">
                      <span className="material-symbols-outlined text-sm fill-icon">account_circle</span>
                      Ver Perfil
                    </Link>
                    <Link to="/my-orders" className="w-full text-left px-4 py-2 text-sm text-brand-dark dark:text-white hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-2">
                      <span className="material-symbols-outlined text-sm">package_2</span>
                      Meus Pedidos
                    </Link>
                    {user?.email === 'sofaixinhas@gmail.com' && (
                      <Link to="/admin" className="w-full text-left px-4 py-2 text-sm text-primary hover:bg-primary/10 dark:hover:bg-primary/5 flex items-center gap-2 font-black border-y border-primary/10">
                        <span className="material-symbols-outlined text-sm">settings</span>
                        Painel Admin
                      </Link>
                    )}
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-sm">logout</span>
                      Sair
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <Link to="/auth" className="bg-primary text-brand-dark px-6 py-2 rounded-xl text-sm font-bold shadow-sm hover:shadow-md transition-all">
                Entrar
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export const Footer: React.FC = () => (
  <footer className="bg-white dark:bg-[#0a150f] border-t border-[#e5e1da] dark:border-[#22332a] mt-4 py-4">
    <div className="w-full px-6 flex flex-col md:flex-row justify-between gap-6">
      <div className="flex flex-col gap-3 max-w-xs">
        <div className="flex items-center gap-4">
          <img src="/logo-horizontal.png" alt="DToque Boutique Cristã" className="h-[100px] w-auto object-contain" />
        </div>
        <p className="text-[12px] text-[primary/70] leading-snug">Sua dose diária de inspiração e fé.</p>
      </div>
      <div className="grid grid-cols-2 gap-8">
        <div className="flex flex-col gap-2">
          <h4 className="font-bold text-xs">Produto</h4>
          <a className="text-xs text-[primary/70] hover:text-primary" href="#">E-books</a>
        </div>
        <div className="flex flex-col gap-2">
          <h4 className="font-bold text-xs">Suporte</h4>
          <a className="text-xs text-[primary/70] hover:text-primary" href="#">Central de Ajuda</a>
          <a className="text-xs text-[primary/70] hover:text-primary" href="#">Privacidade</a>
          <a className="text-xs text-[primary/70] hover:text-primary" href="#">Termos</a>
        </div>
      </div>
    </div>
    <div className="w-full px-6 pt-4 text-center text-[11px] text-[primary/70]">
      © 2024 Boutique DToque. Todos os direitos reservados.
    </div>
  </footer>
);

export const Sidebar: React.FC = () => (
  <aside className="w-64 shrink-0 hidden md:block">
    <div className="flex flex-col gap-8 sticky top-24">
      <div className="flex flex-col gap-2">
        <h4 className="px-3 text-[11px] font-bold uppercase tracking-[0.1em] text-[primary/70] mb-2">Categorias</h4>
        {CATEGORIES.map((cat, idx) => (
          <Link
            key={idx}
            to={['Camisetas', 'Canecas'].includes(cat.name) ? '/boutique' : '/'}
            className={`flex items-center gap-4 px-5 py-3 rounded-2xl hover:bg-white/50 dark:hover:bg-[#1a2e24]/50 transition-all font-bold text-base ${idx === 0 ? 'bg-white dark:bg-[#1a2e24] shadow-md border border-gray-100 dark:border-gray-800' : ''}`}
          >
            <span className={`material-symbols-outlined text-[24px] ${idx === 0 ? 'text-primary' : 'text-[primary/70]'}`}>{cat.icon}</span>
            <span className="truncate">{cat.name} {cat.name === 'Livros Cristãos' ? '(Virtual)' : ''}</span>
          </Link>
        ))}
      </div>
      <div className="flex flex-col gap-4 border-t border-[#e5e1da] pt-6 dark:border-[#22332a]">
        <h4 className="px-3 text-[11px] font-bold uppercase tracking-[0.1em] text-[primary/70]">Temas Inspiradores</h4>
        <div className="flex flex-wrap gap-2 px-3">
          <span className="bg-accent-lilac/30 text-[#5a4ea3] px-3 py-1 rounded-full text-[10px] font-bold border border-accent-lilac/50">#versiculododia</span>
          <span className="bg-accent-lilac/30 text-[#5a4ea3] px-3 py-1 rounded-full text-[10px] font-bold border border-accent-lilac/50">#oracao</span>
          <span className="bg-accent-lilac/30 text-[#5a4ea3] px-3 py-1 rounded-full text-[10px] font-bold border border-accent-lilac/50">#gratidao</span>
        </div>
      </div>
    </div>
  </aside>
);
