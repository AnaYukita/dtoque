import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://fzgjpcexjfnqoghjsgzf.supabase.co';
const supabaseKey = process.argv[2];

if (!supabaseKey) {
    console.error('Usage: node purge_orphaned_storage.js <SERVICE_ROLE_KEY> [--execute]');
    process.exit(1);
}

const execute = process.argv.includes('--execute');
const supabase = createClient(supabaseUrl, supabaseKey);

async function purgeMarketingPosts() {
    console.log('\n--- Checking marketing-posts bucket ---');

    // 1. Get all file paths in storage recursively
    const allFiles = [];
    async function listMarketingRecursive(path = '') {
        const { data: items, error: listError } = await supabase.storage.from('marketing-posts').list(path, { limit: 1000 });
        if (listError) throw listError;
        for (const item of items) {
            const fullPath = path ? `${path}/${item.name}` : item.name;
            if (item.id === null) { // Folder
                await listMarketingRecursive(fullPath);
            } else {
                allFiles.push(fullPath);
            }
        }
    }
    await listMarketingRecursive();

    // 2. Get all posts and parse image URLs from message_text JSON
    const { data: posts, error: dbError } = await supabase.from('daily_posts').select('message_text');
    if (dbError) throw dbError;

    const activeUrls = new Set();
    posts?.forEach(p => {
        try {
            const parsed = JSON.parse(p.message_text);
            if (parsed.remoteUrls && Array.isArray(parsed.remoteUrls)) {
                parsed.remoteUrls.forEach(url => activeUrls.add(decodeURIComponent(url)));
            }
        } catch (e) { }
    });

    const toDelete = [];
    for (const filePath of allFiles) {
        const { data: { publicUrl } } = supabase.storage.from('marketing-posts').getPublicUrl(filePath);
        if (!activeUrls.has(decodeURIComponent(publicUrl))) {
            toDelete.push(filePath);
        }
    }

    console.log(`Found ${toDelete.length} orphaned files in marketing-posts.`);
    if (execute && toDelete.length > 0) {
        console.log('Deleting...');
        // Bulk remove limited to 100 at a time for safety
        for (let i = 0; i < toDelete.length; i += 100) {
            const chunk = toDelete.slice(i, i + 100);
            const { error: delError } = await supabase.storage.from('marketing-posts').remove(chunk);
            if (delError) console.error('Deletion error in chunk:', delError);
        }
        console.log('Successfully purged marketing-posts.');
    } else if (toDelete.length > 0) {
        console.log('Dry run: Use --execute to delete these files.');
    }
}

async function purgeEbookContents() {
    console.log('\n--- Checking ebook-contents bucket ---');

    // 1. Get all top-level folders (book IDs)
    const { data: folders, error: listError } = await supabase.storage.from('ebook-contents').list();
    if (listError) throw listError;

    // 2. Get all valid book IDs from database
    const { data: books, error: dbError } = await supabase.from('books').select('id');
    if (dbError) throw dbError;

    const validBookIds = new Set(books?.map(b => b.id));
    const foldersToPurge = [];

    for (const folder of folders) {
        if (!validBookIds.has(folder.name)) {
            foldersToPurge.push(folder.name);
        }
    }

    console.log(`Found ${foldersToPurge.length} orphaned book folders in ebook-contents.`);

    if (execute && foldersToPurge.length > 0) {
        for (const bookId of foldersToPurge) {
            console.log(`Purging folder: ${bookId}`);
            const { data: files } = await supabase.storage.from('ebook-contents').list(bookId);
            if (files && files.length > 0) {
                const paths = files.map(f => `${bookId}/${f.name}`);
                await supabase.storage.from('ebook-contents').remove(paths);
            }
        }
        console.log('Successfully purged ebook-contents.');
    } else if (foldersToPurge.length > 0) {
        console.log('Dry run: Use --execute to delete these folders.');
    }
}

async function run() {
    try {
        await purgeMarketingPosts();
        await purgeEbookContents();
    } catch (e) {
        console.error('Error during purge:', e.message);
    }
}

run();
