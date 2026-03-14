import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing environment variables in .env.local');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function applySchema() {
    const schemaPath = path.resolve('full_migration_schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');

    console.log('Applying schema to:', supabaseUrl);

    // Split by common SQL separators if needed, but for simplicity we try as one block
    // Note: Some complex schemas need to be split.
    const { error } = await supabase.rpc('exec_sql', { sql_string: sql });

    if (error) {
        console.error('Error applying schema:', error);
        console.log('\nTIP: If the "exec_sql" RPC mapping fails, please copy the content of "full_migration_schema.sql" and paste it directly into the Supabase SQL Editor.');
    } else {
        console.log('Schema applied successfully!');
    }
}

applySchema();
