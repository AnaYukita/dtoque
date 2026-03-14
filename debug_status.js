
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

// Load .env.local
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Missing Supabase credentials in .env.local');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function checkUserStatus() {
    console.log('Checking profiles for sofaixinhas@gmail.com...');
    const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', 'sofaixinhas@gmail.com')
        .maybeSingle();

    if (error) {
        console.error('Error fetching profile:', error);
    } else if (profile) {
        console.log('Profile found:');
        console.table(profile);
    } else {
        console.log('Profile not found for sofaixinhas@gmail.com');
    }

    console.log('\nChecking recent books...');
    const { data: books, error: bookError } = await supabase
        .from('books')
        .select('id, title, created_at, created_by')
        .order('created_at', { ascending: false })
        .limit(5);

    if (bookError) {
        console.error('Error fetching books:', bookError);
    } else {
        console.log('Recent Books:');
        console.table(books);
    }
}

checkUserStatus();
