-- FULL SCHEMA MIGRATION FOR LUMINA PLATFORM
-- Project: ajnioawafsutcptgfuaq

-- 0. Enable Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_cron";
CREATE EXTENSION IF NOT EXISTS "pg_net";

-- 1. Profiles Table (Linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT,
    cpf TEXT,
    phone TEXT,
    address TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    autopilot_enabled BOOLEAN DEFAULT FALSE,
    autopilot_last_run TEXT,
    autopilot_format TEXT DEFAULT 'feed',
    instagram_access_token TEXT,
    instagram_account_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Trigger to create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Books Table
CREATE TABLE IF NOT EXISTS public.books (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    price DECIMAL(10, 2),
    category TEXT,
    image_url TEXT,
    tag TEXT,
    created_by UUID REFERENCES auth.users(id),
    weight_g INTEGER DEFAULT 0,
    width_cm INTEGER DEFAULT 0,
    height_cm INTEGER DEFAULT 0,
    length_cm INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Chapters Table
CREATE TABLE IF NOT EXISTS public.chapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    book_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content_url TEXT,
    content TEXT,
    order_index INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Products Table
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    image_url TEXT,
    category TEXT CHECK (category IN ('camisetas', 'canecas', 'outros')),
    stock INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. User Books (Purchased/Drafts)
CREATE TABLE IF NOT EXISTS public.user_books (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    book_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
    progress INTEGER DEFAULT 0,
    last_read TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, book_id)
);

-- 6. App Settings
CREATE TABLE IF NOT EXISTS public.app_settings (
    key TEXT PRIMARY KEY,
    value TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Daily Posts
CREATE TABLE IF NOT EXISTS public.daily_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    post_date DATE NOT NULL,
    message_text JSONB NOT NULL,
    title TEXT,
    posted BOOLEAN DEFAULT FALSE,
    posted_at TIMESTAMP WITH TIME ZONE,
    instagram_post_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Shipping Addresses
CREATE TABLE IF NOT EXISTS public.shipping_addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    street TEXT NOT NULL,
    number TEXT NOT NULL,
    complement TEXT,
    neighborhood TEXT NOT NULL,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    zip_code TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- 9. Orders
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    order_number TEXT UNIQUE NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    subtotal DECIMAL(10, 2) NOT NULL,
    shipping_cost DECIMAL(10, 2) DEFAULT 0,
    total DECIMAL(10, 2) NOT NULL,
    payment_id TEXT,
    payment_status TEXT,
    payment_method TEXT,
    shipping_address_id UUID REFERENCES public.shipping_addresses(id),
    shipping_method TEXT,
    tracking_code TEXT,
    shipped_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. Order Items
CREATE TABLE IF NOT EXISTS public.order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
    book_id UUID REFERENCES public.books(id),
    product_id UUID REFERENCES public.products(id),
    item_name TEXT NOT NULL,
    item_price DECIMAL(10, 2) NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. Cart Items
CREATE TABLE IF NOT EXISTS public.cart_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    book_id UUID REFERENCES public.books(id),
    product_id UUID REFERENCES public.products(id),
    quantity INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 12. Marketing Carousels
CREATE TABLE IF NOT EXISTS public.marketing_carousels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id),
    theme TEXT,
    slides JSONB,
    caption TEXT,
    hashtags TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 13. Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_carousels ENABLE ROW LEVEL SECURITY;

-- 14. Policies (Simplified for migration)
CREATE POLICY "Public read books" ON public.books FOR SELECT USING (true);
CREATE POLICY "Public read products" ON public.products FOR SELECT USING (true);
CREATE POLICY "Users view own profiles" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users update own profiles" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users view own user_books" ON public.user_books FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users view own shipping" ON public.shipping_addresses FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users manage own shipping" ON public.shipping_addresses FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users view own orders" ON public.orders FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users view own daily_posts" ON public.daily_posts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own daily_posts" ON public.daily_posts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own daily_posts" ON public.daily_posts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own daily_posts" ON public.daily_posts FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Users manage own cart" ON public.cart_items FOR ALL USING (auth.uid() = user_id);

-- 15. Create Storage Buckets (Via SQL if allowed, otherwise dashboard)
-- Note: Requires storage schema permissions
INSERT INTO storage.buckets (id, name, public) 
VALUES 
    ('ebook-contents', 'ebook-contents', true),
    ('marketing-posts', 'marketing-posts', true),
    ('profile-images', 'profile-images', true),
    ('products', 'products', true)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies (Public Access)
CREATE POLICY "Public Access ebook-contents" ON storage.objects FOR SELECT USING (bucket_id = 'ebook-contents');
CREATE POLICY "Authenticated Upload ebook-contents" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'ebook-contents' AND auth.role() = 'authenticated');
-- Repeat for other buckets or use more generic policy
CREATE POLICY "Public Access marketing-posts" ON storage.objects FOR SELECT USING (bucket_id = 'marketing-posts');
CREATE POLICY "Public Access profile-images" ON storage.objects FOR SELECT USING (bucket_id = 'profile-images');
CREATE POLICY "Public Access products" ON storage.objects FOR SELECT USING (bucket_id = 'products');

CREATE POLICY "Authenticated Upload" ON storage.objects FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- 16. Seed Initial Data
INSERT INTO public.app_settings (key, value)
VALUES 
    ('gemini_api_keys', 'AIzaSyAzW0xTHG20xhZrQ-nZ_2JGs4OkVeSltk8'), -- Using the key from your .env as a primary fallback
    ('gemini_model', 'gemini-2.0-flash')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
