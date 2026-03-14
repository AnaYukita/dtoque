import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://fzgjpcexjfnqoghjsgzf.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ6Z2pwY2V4amZucW9naGpzZ3pmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk0NDMxNzUsImV4cCI6MjA4NTAxOTE3NX0.LL3KqyIXNiPSZw7dSNIocXoDkEt4EkYzKKzuixCUJos';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function findAndFix() {
    const searchString = '%fonte manuscrita%';
    let found = false;

    // Search in chapters
    const { data: chapters, error: errC } = await supabase.from('chapters').select('id, title, content').ilike('content', searchString);
    if (chapters && chapters.length > 0) {
        console.log(`Found ${chapters.length} chapters.`);
        for (const ch of chapters) {
            const newContent = ch.content.replace(/<[a-z1-6]+[^>]*>\s*Título:[^<]*\(em fonte manuscrita, elegante e orgânica[^<]*\)\.?\s*<\/[a-z1-6]+>/gi, '')
                .replace(/Título:[^\n<]*\(em fonte manuscrita, elegante e orgânica[^\n<]*\)\.?/gi, '');
            const { error: updErr } = await supabase.from('chapters').update({ content: newContent }).eq('id', ch.id);
            console.log('Update chapter', ch.id, 'error?', updErr);
        }
        found = true;
    }

    // Search in ai_drafts
    const { data: drafts, error: errD } = await supabase.from('ai_drafts').select('id, book_id, content').ilike('content', searchString);
    if (drafts && drafts.length > 0) {
        console.log(`Found ${drafts.length} drafts.`);
        for (const draft of drafts) {
            const newContent = draft.content.replace(/<[a-z1-6]+[^>]*>\s*Título:[^<]*\(em fonte manuscrita, elegante e orgânica[^<]*\)\.?\s*<\/[a-z1-6]+>/gi, '')
                .replace(/Título:[^\n<]*\(em fonte manuscrita, elegante e orgânica[^\n<]*\)\.?/gi, '');
            const { error: updErr } = await supabase.from('ai_drafts').update({ content: newContent }).eq('id', draft.id);
            console.log('Update draft for book', draft.book_id, 'error?', updErr);
        }
        found = true;
    }

    if (!found) console.log('String not found in content.');
}

findAndFix();
