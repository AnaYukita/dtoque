-- Enable RLS on storage.objects if not already enabled
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Create policy to allow authenticated users to upload files to 'marketing-posts' bucket
CREATE POLICY "Allow authenticated uploads to marketing-posts"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK ( bucket_id = 'marketing-posts' );

-- Create policy to allow public access to view files (if not already existing)
CREATE POLICY "Allow public view of marketing-posts"
ON storage.objects
FOR SELECT
TO public
USING ( bucket_id = 'marketing-posts' );

-- Ensure the bucket exists (idempotent-ish)
INSERT INTO storage.buckets (id, name, public)
VALUES ('marketing-posts', 'marketing-posts', true)
ON CONFLICT (id) DO NOTHING;
