-- Ensure storage buckets exist
INSERT INTO storage.buckets (id, name, public) 
VALUES ('ebook-contents', 'ebook-contents', true)
ON CONFLICT (id) DO UPDATE SET public = true;

INSERT INTO storage.buckets (id, name, public) 
VALUES ('marketing-posts', 'marketing-posts', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Policies for ebook-contents
DO $$ 
BEGIN
    -- Select Policy
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public Access' AND tablename = 'objects') THEN
        CREATE POLICY "Public Access" ON storage.objects FOR SELECT USING (bucket_id = 'ebook-contents');
    END IF;

    -- Insert Policy
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Authenticated Upload' AND tablename = 'objects') THEN
        CREATE POLICY "Authenticated Upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'ebook-contents');
    END IF;

    -- Update Policy
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Owner Update' AND tablename = 'objects') THEN
        CREATE POLICY "Owner Update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'ebook-contents');
    END IF;

    -- Delete Policy
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Owner Delete' AND tablename = 'objects') THEN
        CREATE POLICY "Owner Delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'ebook-contents');
    END IF;
END $$;

-- Policies for marketing-posts
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public Access Posts' AND tablename = 'objects') THEN
        CREATE POLICY "Public Access Posts" ON storage.objects FOR SELECT USING (bucket_id = 'marketing-posts');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Authenticated Upload Posts' AND tablename = 'objects') THEN
        CREATE POLICY "Authenticated Upload Posts" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'marketing-posts');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Owner Delete Posts' AND tablename = 'objects') THEN
        CREATE POLICY "Owner Delete Posts" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'marketing-posts');
    END IF;
END $$;
