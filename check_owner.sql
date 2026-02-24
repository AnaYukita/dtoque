
SELECT 
    b.id as book_id, 
    b.title, 
    b.created_by as author_id,
    u.id as current_user_id,
    u.email as current_user_email
FROM books b, auth.users u
WHERE b.title ILIKE '%Intimidade com Deus%'
AND u.email = 'anafyukita@gmail.com';
