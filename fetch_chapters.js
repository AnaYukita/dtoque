
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

// Manually parse .env.local
const envContent = fs.readFileSync('.env.local', 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
    const [key, value] = line.split('=');
    if (key && value) {
        env[key.trim()] = value.trim();
    }
});

const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Missing Supabase credentials in .env.local');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);
const bookId = 'cdfbebec-c377-4eef-adc6-3a92e9eaabc3';

async function fetchEbook() {
    console.log(`Checking storage for chapters 1 to 31 for book ID: ${bookId}...`);

    let fullContent = '';
    const baseUrl = `${supabaseUrl}/storage/v1/object/public/ebook-contents/${bookId}`;

    for (let i = 1; i <= 31; i++) {
        const chapterUrl = `${baseUrl}/capitulo_${i}.html`;
        console.log(`Checking ${chapterUrl}...`);
        try {
            const response = await fetch(chapterUrl);
            if (response.ok) {
                const text = await response.text();
                console.log(`Found Chapter ${i}!`);
                fullContent += `\n\n=== CAPÍTULO ${i} ===\n\n${text}\n\n`;
            } else {
                console.log(`Chapter ${i} not found.`);
            }
        } catch (err) {
            console.error(`Error checking Chapter ${i}:`, err.message);
        }
    }

    fs.writeFileSync('full_ebook_content.txt', fullContent);
    console.log('Successfully saved to full_ebook_content.txt');
}

fetchEbook();
