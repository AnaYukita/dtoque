
const supabaseUrl = 'https://fzgjpcexjfnqoghjsgzf.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ6Z2pwY2V4amZucW9naGpzZ3pmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk0NDMxNzUsImV4cCI6MjA4NTAxOTE3NX0.LL3KqyIXNiPSZw7dSNIocXoDkEt4EkYzKKzuixCUJos';

async function checkKeys() {
    try {
        const response = await fetch(`${supabaseUrl}/rest/v1/app_settings?select=*`, {
            headers: {
                'apikey': supabaseAnonKey,
                'Authorization': `Bearer ${supabaseAnonKey}`
            }
        });
        const data = await response.json();
        const apiKeys = data.find(s => s.key === 'gemini_api_keys')?.value || '';
        const model = data.find(s => s.key === 'gemini_model')?.value || '';

        console.log('--- Database Settings ---');
        console.log('Model:', model);
        console.log('Keys in DB:');
        apiKeys.split(',').forEach((key, i) => {
            console.log(`${i + 1}: ${key.substring(0, 12)}...`);
        });

        const screenshotKey = 'AlzaSyAJX3_YptyQICeYcbHDdHYxSRMvcEvJZ5M'; // From user screenshot
        if (apiKeys.includes(screenshotKey)) {
            console.log('\nSUCCESS: The key from your screenshot IS in the database.');
        } else {
            console.log('\nWARNING: The key from your screenshot is NOT in the database.');
        }
    } catch (err) {
        console.error('Fetch error:', err);
    }
}

checkKeys();
