
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

// Accurate parser for .env.local
const envContent = fs.readFileSync('.env.local', 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
    const index = line.indexOf('=');
    if (index > -1) {
        const key = line.substring(0, index).trim();
        const value = line.substring(index + 1).trim();
        env[key] = value;
    }
});

const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseKey = env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing environment variables in .env.local. Found:', Object.keys(env));
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function applyFix() {
    const sql = fs.readFileSync('fix_rls_final.sql', 'utf8');
    console.log('Applying RLS fix to:', supabaseUrl);

    // Some SQL commands might need to be run separately or through an RPC
    const { error } = await supabase.rpc('exec_sql', { sql_string: sql });

    if (error) {
        console.error('Error applying fix via RPC:', error);
        console.log('Attempting manual split execution...');
        
        const commands = sql.split('--').map(c => c.trim()).filter(c => c.length > 0);
        for (const cmdBlock of commands) {
            const lines = cmdBlock.split('\n').filter(l => !l.startsWith('--')).join('\n').trim();
            if (lines.length === 0) continue;
            
            const cmds = lines.split(';').map(c => c.trim()).filter(c => c.length > 0);
            for (const cmd of cmds) {
                console.log('Executing:', cmd.substring(0, 50) + '...');
                const { error: cmdError } = await supabase.rpc('exec_sql', { sql_string: cmd });
                if (cmdError) console.error(`Failed command: ${cmd}\nError:`, cmdError);
            }
        }
    } else {
        console.log('RLS Fix applied successfully!');
    }
}

applyFix();
