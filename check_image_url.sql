
SELECT id, title, image_url, CHAR_LENGTH(image_url) as url_len 
FROM books 
WHERE title ILIKE '%Intimidade com Deus%';
