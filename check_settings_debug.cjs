const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = 'https://fzgjpcexjfnqoghjsgzf.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ6Z2pwY2V4amZucW9naGpzZ3pmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk0NDMxNzUsImV4cCI6MjA4NTAxOTE3NX0.LL3KqyIXNiPSZw7dSNIocXoDkEt4EkYzKKzuixCUJos'

const supabase = createClient(supabaseUrl, supabaseKey)

async function checkSettings() {
    const { data, error } = await supabase
        .from('app_settings')
        .select('*')

    if (error) {
        console.error('Erro ao buscar settings:', error)
        return
    }

    console.log('--- App Settings ---')
    data.forEach(s => {
        console.log(`Key: ${s.key} | Value: ${s.value ? s.value.substring(0, 10) + '...' : 'NULL'}`)
    })
}

checkSettings()
