-- FIX RLS POLICIES FOR BOOKS AND CHAPTERS
-- Allows both admins AND owners to manage their content

-- 1. Enable RLS (already enabled but just in case)
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_books ENABLE ROW LEVEL SECURITY;

-- 2. Books Policies
DROP POLICY IF EXISTS "Public read books" ON public.books;
CREATE POLICY "Public read books" ON public.books FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users manage own books" ON public.books;
CREATE POLICY "Users manage own books" ON public.books FOR ALL TO authenticated 
USING (auth.uid() = created_by OR is_admin())
WITH CHECK (auth.uid() = created_by OR is_admin());

-- 3. Chapters Policies
DROP POLICY IF EXISTS "Users manage own chapters" ON public.chapters;
CREATE POLICY "Users manage own chapters" ON public.chapters FOR ALL TO authenticated 
USING (
  EXISTS (SELECT 1 FROM public.books WHERE id = chapters.book_id AND (created_by = auth.uid() OR is_admin()))
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.books WHERE id = chapters.book_id AND (created_by = auth.uid() OR is_admin()))
);

-- 4. User Books Policies
DROP POLICY IF EXISTS "Users manage own user_books" ON public.user_books;
CREATE POLICY "Users manage own user_books" ON public.user_books FOR ALL TO authenticated 
USING (user_id = auth.uid() OR is_admin())
WITH CHECK (user_id = auth.uid() OR is_admin());

-- 5. Ensure sofaixinhas@gmail.com is admin in profiles
UPDATE public.profiles SET is_admin = true WHERE email = 'sofaixinhas@gmail.com';
