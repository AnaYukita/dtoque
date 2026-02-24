
-- Verify if "anafyukita@gmail.com" still has "Intimidade com Deus"
SELECT 
    u.email,
    b.title,
    ub.progress,
    ub.last_read
FROM user_books ub
JOIN auth.users u ON ub.user_id = u.id
JOIN books b ON ub.book_id = b.id
WHERE u.email = 'anafyukita@gmail.com'
AND b.title ILIKE '%Intimidade com Deus%';
