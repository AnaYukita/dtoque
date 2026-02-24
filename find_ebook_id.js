
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://fzgjpcexjfnqoghjsgzf.supabase.co';
// Trying with the key from services/supabaseClient.ts or .env.local if available
// Since the anon key should work for reading public books
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ6Z2pwY2V4amZucW9naGpzZ3pmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk0NDMxNzUsImV4cCI6MjA4NTAxOTE3NX0.LL3KqyIXNiPSZw7dSNIocXoDkEt4EkYzKKzuixCUJos';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function listRecentBooks() {
    // Try to list from 'books' table without filters first
    const { data: books, error } = await supabase
        .from('books')
        .select('*')
        .limit(5);

    if (error) {
        console.error('Error listing books:', error);
        return;
    }

    console.log('Books found:', books);

    if (books && books.length > 0) {
        console.log('Sample book title:', books[0].title);
    } else {
        console.log('No books found. Check RLS policies?');
    }
}

listRecentBooks();
