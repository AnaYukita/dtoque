const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = 'https://fzgjpcexjfnqoghjsgzf.supabase.co'
// For this script to work, the user must provide the service_role key
const serviceRoleKey = process.argv[2]

if (!serviceRoleKey) {
    console.error('Erro: Você deve fornecer a service_role key como argumento.')
    process.exit(1)
}

const supabase = createClient(supabaseUrl, serviceRoleKey)

async function purgeFolder(folderPath) {
    console.log(`Limpando pasta: ${folderPath}...`)

    const { data: files, error: listError } = await supabase.storage
        .from('marketing-posts')
        .list(folderPath, { limit: 1000 })

    if (listError) {
        console.error(`Erro ao listar ${folderPath}:`, listError)
        return
    }

    if (!files || files.length === 0) {
        console.log(`Pasta ${folderPath} está vazia.`)
        return
    }

    const pathsToDelete = files
        .filter(f => f.id !== null) // Ignorar pastas
        .map(f => `${folderPath}/${f.name}`)

    if (pathsToDelete.length > 0) {
        const { error: delError } = await supabase.storage
            .from('marketing-posts')
            .remove(pathsToDelete)

        if (delError) {
            console.error(`Erro ao deletar arquivos de ${folderPath}:`, delError)
        } else {
            console.log(`Sucesso! Removidos ${pathsToDelete.length} arquivos de ${folderPath}.`)
        }
    }
}

async function runPurge() {
    await purgeFolder('daily_posts/scheduled')
    await purgeFolder('daily_posts/frontend_gen')
    await purgeFolder('daily_posts/uploads')
    console.log('--- Limpeza concluída ---')
}

runPurge()
