
const supabaseUrl = 'https://fzgjpcexjfnqoghjsgzf.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ6Z2pwY2V4amZucW9naGpzZ3pmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk0NDMxNzUsImV4cCI6MjA4NTAxOTE3NX0.LL3KqyIXNiPSZw7dSNIocXoDkEt4EkYzKKzuixCUJos';

async function updateKeys() {
    try {
        // 1. Fetch current keys
        const response = await fetch(`${supabaseUrl}/rest/v1/app_settings?key=eq.gemini_api_keys`, {
            headers: {
                'apikey': supabaseAnonKey,
                'Authorization': `Bearer ${supabaseAnonKey}`
            }
        });
        const data = await response.json();
        if (!data || data.length === 0) {
            console.error('Could not find gemini_api_keys setting.');
            return;
        }

        const currentKeys = data[0].value.split(',').map(k => k.trim()).filter(k => k.length > 0);

        // 2. Identify the new key from screenshot
        const newKey = 'AIzaSyAJX3_YptyQICeYcbHDdHYxSRMvcEvJZ5M';

        // 3. Filter out the old exhausted key (AIzaSyAvYrpXMq7EQWTxp7zUCS_dtQ85-XPd0nU)
        const oldKey = 'AIzaSyAvYrpXMq7EQWTxp7zUCS_dtQ85-XPd0nU';
        let filteredKeys = currentKeys.filter(k => k !== oldKey);

        // 4. Ensure newKey is FIRST and remove duplicates
        const finalKeys = [...new Set([newKey, ...filteredKeys])].join(',');

        // 5. Update DB
        const updateResponse = await fetch(`${supabaseUrl}/rest/v1/app_settings?key=eq.gemini_api_keys`, {
            method: 'PATCH',
            headers: {
                'apikey': supabaseAnonKey,
                'Authorization': `Bearer ${supabaseAnonKey}`,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify({ value: finalKeys })
        });

        if (updateResponse.ok) {
            console.log('SUCCESS: Database keys updated!');
            console.log('New pool starts with:', finalKeys.substring(0, 15), '...');
        } else {
            const err = await updateResponse.text();
            console.error('Update failed:', err);
        }

        // 6. Also ensure model is correct
        await fetch(`${supabaseUrl}/rest/v1/app_settings?key=eq.gemini_model`, {
            method: 'PATCH',
            headers: {
                'apikey': supabaseAnonKey,
                'Authorization': `Bearer ${supabaseAnonKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ value: 'gemini-2.0-flash' })
        });
        console.log('SUCCESS: Model set to gemini-2.0-flash');

    } catch (err) {
        console.error('Error:', err);
    }
}

updateKeys();
