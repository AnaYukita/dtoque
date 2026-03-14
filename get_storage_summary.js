import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://fzgjpcexjfnqoghjsgzf.supabase.co';
const supabaseKey = process.argv[2];

if (!supabaseKey) {
    console.error('Usage: node get_storage_summary.js <SERVICE_ROLE_KEY>');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function analyzeBucket(bucketName) {
    console.log(`\n--- Analyzing Bucket: ${bucketName} ---`);
    let totalSize = 0;
    let fileCount = 0;

    async function listRecursive(path = '') {
        const { data, error } = await supabase.storage.from(bucketName).list(path, {
            limit: 100,
            offset: 0,
        });

        if (error) {
            console.error(`Error listing ${path}:`, error);
            return;
        }

        for (const item of data) {
            const itemPath = path ? `${path}/${item.name}` : item.name;
            if (item.id === null) { // Folder
                await listRecursive(itemPath);
            } else {
                fileCount++;
                const size = item.metadata.size || 0;
                totalSize += size;
                if (fileCount % 50 === 0) {
                    console.log(`  Processed ${fileCount} files...`);
                }
            }
        }
    }

    await listRecursive();
    console.log(`Final Stats for ${bucketName}:`);
    console.log(`Total Files: ${fileCount}`);
    console.log(`Total Size: ${(totalSize / 1024 / 1024).toFixed(2)} MB`);
}

async function run() {
    try {
        const { data: buckets, error } = await supabase.storage.listBuckets();
        if (error) throw error;

        console.log(`Found ${buckets.length} buckets: ${buckets.map(b => b.name).join(', ')}`);

        for (const bucket of buckets) {
            await analyzeBucket(bucket.name);
        }
    } catch (e) {
        console.error('Critical Error:', e.message);
    }
}

run();
