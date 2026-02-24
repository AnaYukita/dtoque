
-- Find the ID of the ebook "Intimidade com Deus"
-- Ordered by creation date (newest first) to help identify the latest one
SELECT id, title, created_at 
FROM books 
WHERE title ILIKE '%Intimidade com Deus%'
ORDER BY created_at DESC;
