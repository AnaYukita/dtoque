
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = "https://ajnioawafsutcptgfuaq.supabase.co";
const supabaseServiceRoleKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFqbmlvYXdhZnN1dGNwdGdmdWFxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImFub24iLCJpYXQiOjE3NzI2MTQ1NjAsImV4cCI6MjA4ODE5MDU2MH0.FXyEr76TZDPgzfHFiLtroDXhPTBufJ_oPHM4vx_guxA";

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

async function checkUserStatus() {
    console.log('--- ADMIN CHECK ---');
    const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', 'sofaixinhas@gmail.com')
        .maybeSingle();

    if (error) {
        console.error('Error fetching profile:', error);
    } else if (profile) {
        console.log('Profile found for sofaixinhas@gmail.com:');
        console.table({
            id: profile.id,
            email: profile.email,
            is_admin: profile.is_admin,
            created_at: profile.created_at
        });
    } else {
        console.log('Profile not found for sofaixinhas@gmail.com');
    }

    console.log('\n--- RECENT BOOKS ---');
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
