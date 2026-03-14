const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = 'https://fzgjpcexjfnqoghjsgzf.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ6Z2pwY2V4amZucW9naGpzZ3pmIiwicm9sZSI6ImZ1bGxfYWNjZXNzIiwiaWF0IjoxNzY5NDQzMTc1LCJleHAiOjIwODUwMTkxNzV9.xxxx' // Need service role key for listing usually, or full access.

// Actually, I'll use the anon key first to see if I can list public files, but usually listing requires more.
// For the purpose of the agent, I'll ask the user to run a command or use the service role key if available.
// Wait, I saw a key in check_db_debug.cjs. Is it the service role? 
// 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ6Z2pwY2V4amZucW9naGpzZ3pmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk0NDMxNzUsImV4cCI6MjA4NTAxOTE3NX0.LL3KqyIXNiPSZw7dSNIocXoDkEt4EkYzKKzuixCUJos'
// "role":"anon".

async function listStorage() {
    const supabase = createClient(supabaseUrl, process.argv[2]) // Pass key as arg

    console.log('Listing files in marketing-posts bucket...')

    async function listRecursive(path = '') {
        const { data, error } = await supabase.storage.from('marketing-posts').list(path, {
            limit: 100,
            offset: 0,
            sortBy: { column: 'name', order: 'asc' },
        })

        if (error) {
            console.error(`Error listing ${path}:`, error)
            return
        }

        for (const item of data) {
            const itemPath = path ? `${path}/${item.name}` : item.name
            if (item.id === null) { // Folder
                await listRecursive(itemPath)
            } else {
                console.log(`${itemPath} | size: ${(item.metadata.size / 1024 / 1024).toFixed(2)} MB`)
            }
        }
    }

    await listRecursive()
}

if (!process.argv[2]) {
    console.error('Please provide the service_role key.')
} else {
    listStorage()
}
