
-- Enable RLS if not already enabled
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;

-- Drop existing select policy for books if it exists (optional, to avoid conflicts)
DROP POLICY IF EXISTS "Permitir leitura pública de livros" ON public.books;

-- Create policy to allow anyone (anon and authenticated) to SELECT books
CREATE POLICY "Permitir leitura pública de livros" 
ON public.books 
FOR SELECT 
USING (true);

-- Ensure the same for chapters and products if needed
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir leitura pública de capítulos" ON public.chapters;
CREATE POLICY "Permitir leitura pública de capítulos" ON public.chapters FOR SELECT USING (true);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir leitura pública de produtos" ON public.products;
CREATE POLICY "Permitir leitura pública de produtos" ON public.products FOR SELECT USING (true);

-- Políticas de RLS atualizadas para permitir acesso público de leitura.
