
-- 1. Remove Duplicates (Keep the newest one)
DELETE FROM books 
WHERE id IN (
    SELECT id 
    FROM (
        SELECT id, ROW_NUMBER() OVER (PARTITION BY title ORDER BY created_at DESC) as rnum 
        FROM books 
        WHERE title ILIKE '%Intimidade com Deus%'
    ) t 
    WHERE t.rnum > 1
);

-- 2. Fix Cover for the remaining one (Force a placeholder since the upload likely failed)
UPDATE books
SET image_url = 'https://picsum.photos/seed/intimidade/400/600'
WHERE title ILIKE '%Intimidade com Deus%';
