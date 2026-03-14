-- NUCLEAR FIX FOR PERMISSIONS AND DATA
-- Run this in the Supabase SQL Editor

-- 1. Ensure the admin column exists
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT FALSE;

-- 2. Promote the user to Admin unconditionally
UPDATE public.profiles SET is_admin = TRUE WHERE email = 'sofaixinhas@gmail.com';

-- 3. Reset and fix RLS Policies for ALL relevant tables
DO $$ 
BEGIN
    -- Disable and Re-enable RLS to clear any grit
    ALTER TABLE public.books DISABLE ROW LEVEL SECURITY;
    ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.chapters DISABLE ROW LEVEL SECURITY;
    ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.storage.objects DISABLE ROW LEVEL SECURITY;
    ALTER TABLE public.storage.objects ENABLE ROW LEVEL SECURITY;
END $$;

-- Policies for BOOKS (Admin and Owner)
DROP POLICY IF EXISTS "Admin and Owner Manage Books" ON public.books;
CREATE POLICY "Admin and Owner Manage Books" ON public.books FOR ALL TO authenticated 
USING (created_by = auth.uid() OR (SELECT is_admin FROM profiles WHERE id = auth.uid()))
WITH CHECK (created_by = auth.uid() OR (SELECT is_admin FROM profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS "Public Read Books" ON public.books;
CREATE POLICY "Public Read Books" ON public.books FOR SELECT USING (true);

-- Policies for CHAPTERS
DROP POLICY IF EXISTS "Admin and Owner Manage Chapters" ON public.chapters;
CREATE POLICY "Admin and Owner Manage Chapters" ON public.chapters FOR ALL TO authenticated 
USING (EXISTS (SELECT 1 FROM books WHERE id = chapters.book_id AND (created_by = auth.uid() OR (SELECT is_admin FROM profiles WHERE id = auth.uid()))))
WITH CHECK (EXISTS (SELECT 1 FROM books WHERE id = chapters.book_id AND (created_by = auth.uid() OR (SELECT is_admin FROM profiles WHERE id = auth.uid()))));

-- Policies for STORAGE (Crucial for saving)
DROP POLICY IF EXISTS "Authenticated Manage Ebook Storage" ON storage.objects;
CREATE POLICY "Authenticated Manage Ebook Storage" ON storage.objects FOR ALL TO authenticated
USING (bucket_id = 'ebook-contents')
WITH CHECK (bucket_id = 'ebook-contents');

-- 4. FIX MALFORMED URLs (Those causing 404 in console)
UPDATE public.chapters 
SET content_url = 'https://ajnioawafsutcptgfuaq.supabase.co/storage/v1/object/public/ebook-contents/' || book_id || '/capitulo_1.html'
WHERE content_url IS NULL OR content_url NOT LIKE '%.html';

-- 5. Ensure the bucket is public
UPDATE storage.buckets SET public = true WHERE id = 'ebook-contents';
