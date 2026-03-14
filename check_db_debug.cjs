const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = 'https://fzgjpcexjfnqoghjsgzf.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ6Z2pwY2V4amZucW9naGpzZ3pmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk0NDMxNzUsImV4cCI6MjA4NTAxOTE3NX0.LL3KqyIXNiPSZw7dSNIocXoDkEt4EkYzKKzuixCUJos'

const supabase = createClient(supabaseUrl, supabaseKey)

async function checkPosts() {
    const { data, error } = await supabase
        .from('daily_posts')
        .select('id, title, post_date, posted, created_at')
        .order('created_at', { ascending: false })
        .limit(5)

    if (error) {
        console.error('Erro ao buscar posts:', error)
        return
    }

    console.log('--- Últimos Posts Agendados ---')
    data.forEach(p => {
        console.log(`ID: ${p.id} | Título: ${p.title} | Data Post: ${p.post_date} | Postado? ${p.posted ? 'SIM' : 'NÃO'} | Criado em: ${p.created_at}`)
    })
}

checkPosts()
