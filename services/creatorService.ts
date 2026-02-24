import { supabase } from './supabaseClient';

export const saveAiDraft = async (title: string, content: string, category: string = 'Rascunho IA', coverData?: string | Blob, authorName?: string) => {
    console.log('Starting saveAiDraft for:', title);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        throw new Error('Você precisa estar logado para salvar rascunhos.');
    }

    let bookId: string | null = null;

    try {
        // 1. Create the book draft entry
        console.log('1. Creating book entry in database...');
        const { data: book, error: bookError } = await supabase
            .from('books')
            .insert({
                title,
                author: authorName || (user.email?.split('@')[0] || 'Autor IA'),
                category,
                tag: 'rascunho',
                created_by: user.id
            })
            .select()
            .single();

        if (bookError) {
            console.error('Error in step 1 (book creation):', bookError);
            throw new Error(`Erro ao criar registro do livro: ${bookError.message}`);
        }

        bookId = book.id;
        let finalImageUrl = 'https://picsum.photos/seed/draft/400/600';

        // 1.1 Handle Cover upload if provided
        if (coverData) {
            console.log('1.1 Uploading cover data...');
            let coverBlob: Blob;
            let ext = 'svg';
            let contentType = 'image/svg+xml';

            if (coverData instanceof Blob) {
                coverBlob = coverData;
                contentType = coverData.type;
                // Try to get extension from content type
                if (contentType.includes('png')) ext = 'png';
                else if (contentType.includes('jpeg') || contentType.includes('jpg')) ext = 'jpg';
                else if (contentType.includes('svg')) ext = 'svg';
                else ext = 'bin';
            } else {
                coverBlob = new Blob([coverData], { type: 'image/svg+xml' });
            }

            const coverFileName = `${book.id}/cover.${ext}`;

            const { error: coverUploadError } = await supabase.storage
                .from('ebook-contents')
                .upload(coverFileName, coverBlob, {
                    contentType: contentType,
                    upsert: true
                });

            if (coverUploadError) {
                console.warn('Cover upload failed, continuing with placeholder:', coverUploadError);
            } else {
                const { data: { publicUrl: coverUrl } } = supabase.storage
                    .from('ebook-contents')
                    .getPublicUrl(coverFileName);

                finalImageUrl = coverUrl;
            }
        }

        // Update book with final image_url
        await supabase.from('books').update({ image_url: finalImageUrl }).eq('id', book.id);

        // 2. Upload the generated content to Supabase Storage
        console.log('2. Uploading book content (HTML) to storage...');
        const fileName = `${book.id}/capitulo_1.html`;
        const blob = new Blob([content], { type: 'text/html' });

        const { error: uploadError } = await supabase.storage
            .from('ebook-contents')
            .upload(fileName, blob, {
                contentType: 'text/html',
                upsert: true
            });

        if (uploadError) {
            console.error('Error in step 2 (content upload):', uploadError);
            throw new Error(`Erro no upload do conteúdo: ${uploadError.message}. Verifique se o bucket 'ebook-contents' existe.`);
        }

        // Get the public URL
        const { data: { publicUrl } } = supabase.storage
            .from('ebook-contents')
            .getPublicUrl(fileName);

        // 3. Save the chapter record
        console.log('3. Creating chapter record in database...');
        const { error: chapterError } = await supabase
            .from('chapters')
            .insert({
                book_id: book.id,
                title: 'Capítulo 1: Introdução',
                content_url: publicUrl,
                content: content.substring(0, 1000),
                order_index: 1
            });

        if (chapterError) {
            console.error('Error in step 3 (chapter record):', chapterError);
            throw new Error(`Erro ao criar registro do capítulo: ${chapterError.message}`);
        }

        // 4. Link user to book
        console.log('4. Linking user to book...');
        const { error: userBookError } = await supabase
            .from('user_books')
            .insert({
                user_id: user.id,
                book_id: book.id,
                progress: 0
            });

        if (userBookError) {
            console.error('Error in step 4 (user linking):', userBookError);
            throw new Error(`Erro ao vincular livro ao usuário: ${userBookError.message}`);
        }

        console.log('saveAiDraft completed successfully for:', book.id);
        return book;

    } catch (error: any) {
        console.error('Critical failure in saveAiDraft:', error);

        // ROLLBACK: If we created a book but failed later, delete the problematic book record
        if (bookId) {
            console.log('Cleaning up "hollow" book record due to failure:', bookId);
            await supabase.from('books').delete().eq('id', bookId);
        }

        throw error;
    }
};

export const getUserDrafts = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
        .from('books')
        .select(`
            *,
            chapters (
                id,
                title,
                content_url
            )
        `)
        .eq('created_by', user.id)
        .eq('tag', 'rascunho')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Erro ao buscar rascunhos:', error);
        return [];
    }

    return data;
};

export const getDraftFullContent = async (contentUrl: string) => {
    try {
        const response = await fetch(contentUrl);
        if (!response.ok) throw new Error('Não foi possível carregar o conteúdo do rascunho.');
        return await response.text();
    } catch (error) {
        console.error('Error fetching draft content:', error);
        throw error;
    }
};

export const deleteAiDraft = async (bookId: string) => {
    // 0. Clear cart_items
    await supabase.from('cart_items').delete().eq('book_id', bookId);

    // 1. Clear linkage
    await supabase.from('user_books').delete().eq('book_id', bookId);

    // 2. Clear chapters
    await supabase.from('chapters').delete().eq('book_id', bookId);

    // 3. Delete the book
    const { error } = await supabase
        .from('books')
        .delete()
        .eq('id', bookId);

    if (error) {
        console.error('Erro ao deletar rascunho:', error);
        throw error;
    }
};
