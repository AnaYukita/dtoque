-- UPDATE: Change author name from 'sofaixinhas' to 'Ana F.'
-- This updates existing records in the database.

UPDATE books 
SET author = 'Ana F. Y.' 
WHERE author = 'sofaixinhas';

-- Also check for any 'Autor IA' or similar if needed, but the user specifically asked for the 'sofaixinhas' ones.
-- UPDATE books SET author = 'Ana F.' WHERE author = 'Autor IA';
