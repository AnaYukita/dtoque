-- 1. Ensure the bucket 'ebook-contents' exists
INSERT INTO storage.buckets (id, name, public)
VALUES ('ebook-contents', 'ebook-contents', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Clean up existing policies to avoid "already exists" errors
DROP POLICY IF EXISTS "Allow authenticated inserts to ebook-contents" ON storage.objects;
DROP POLICY IF EXISTS "Allow public select from ebook-contents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated updates in ebook-contents" ON storage.objects;

-- 3. Create policy to allow authenticated users to upload files to 'ebook-contents' bucket
CREATE POLICY "Allow authenticated inserts to ebook-contents"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK ( bucket_id = 'ebook-contents' );

-- 4. Create policy to allow public access to view files in 'ebook-contents'
CREATE POLICY "Allow public select from ebook-contents"
ON storage.objects
FOR SELECT
TO public
USING ( bucket_id = 'ebook-contents' );

-- 5. Create policy to allow authenticated users to update their own files in 'ebook-contents'
CREATE POLICY "Allow authenticated updates in ebook-contents"
ON storage.objects
FOR UPDATE
TO authenticated
USING ( bucket_id = 'ebook-contents' );

