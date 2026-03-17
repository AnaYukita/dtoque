
import React from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import { Header, Footer } from './components/Layout';
import Home from './pages/Home';
import Library from './pages/Library';
import Creator from './pages/Creator';
import SocialGenerator from './pages/SocialGenerator';
import Admin from './pages/Admin';
import AdminBooks from './pages/AdminBooks';
import AdminCategories from './pages/AdminCategories';
import AdminSales from './pages/AdminSales';
import AdminProducts from './pages/AdminProducts';
import Auth from './pages/Auth';
import Profile from './pages/Profile';
import Reader from './pages/Reader';
import DailyPostGenerator from './pages/DailyPostGenerator';
import Boutique from './pages/Boutique';
import MyOrders from './pages/MyOrders';
import PaymentStatus from './pages/PaymentStatus';
import AdminBanners from './pages/AdminBanners';
import { supabase } from './services/supabaseClient';
import CartDrawer from './components/CartDrawer';

const App: React.FC = () => {
  const [user, setUser] = React.useState<any>(null);
  const [isCartOpen, setIsCartOpen] = React.useState(false);

  React.useEffect(() => {
    // Listen for global cart toggle
    const toggleCart = () => setIsCartOpen(prev => !prev);
    window.addEventListener('toggle-cart', toggleCart);
    return () => window.removeEventListener('toggle-cart', toggleCart);
  }, []);

  React.useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <Router>
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex flex-col">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/library" element={<Library />} />
            <Route path="/creator" element={<Creator />} />
            <Route path="/social" element={<SocialGenerator />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/admin/books" element={<AdminBooks />} />
            <Route path="/admin/sales" element={<AdminSales />} />
            <Route path="/admin/products" element={<AdminProducts />} />
            <Route path="/admin/categories" element={<AdminCategories />} />
            <Route path="/admin/banners" element={<AdminBanners />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/reader/:id" element={<Reader />} />
            <Route path="/daily-posts" element={<DailyPostGenerator />} />
            <Route path="/payment-status" element={<PaymentStatus />} />
            <Route path="/boutique" element={<Boutique />} />
            <Route path="/my-orders" element={<MyOrders />} />
          </Routes>
        </main>
        <Footer />
        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          onCheckoutSuccess={() => {
            window.dispatchEvent(new Event('cart-updated'));
            alert('Parabéns! Livros adicionados à sua biblioteca.');
          }}
        />
      </div>
    </Router>
  );
};

export default App;
