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
                content: content, // Save FULL content in database as fallback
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

export const updateAiDraft = async (bookId: string, title: string, content: string, coverData?: string | Blob, authorName?: string) => {
    console.log('Starting updateAiDraft for:', bookId);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        throw new Error('Você precisa estar logado para editar rascunhos.');
    }

    try {
        // 1. Update book metadata
        console.log('1. Updating book metadata...');
        const { error: bookError } = await supabase
            .from('books')
            .update({
                title,
                author: authorName || (user.email?.split('@')[0] || 'Autor IA'),
            })
            .eq('id', bookId);

        if (bookError) throw new Error(`Erro ao atualizar livro: ${bookError.message}`);

        // 2. Handle Cover upload if provided
        if (coverData) {
            console.log('2. Updating cover...');
            let coverBlob: Blob;
            let ext = 'svg';
            let contentType = 'image/svg+xml';

            if (coverData instanceof Blob) {
                coverBlob = coverData;
                contentType = coverData.type;
                if (contentType.includes('png')) ext = 'png';
                else if (contentType.includes('jpeg') || contentType.includes('jpg')) ext = 'jpg';
                else if (contentType.includes('svg')) ext = 'svg';
            } else {
                coverBlob = new Blob([coverData], { type: 'image/svg+xml' });
            }

            const coverFileName = `${bookId}/cover.${ext}`;
            await supabase.storage.from('ebook-contents').upload(coverFileName, coverBlob, {
                contentType,
                upsert: true
            });

            const { data: { publicUrl: coverUrl } } = supabase.storage.from('ebook-contents').getPublicUrl(coverFileName);
            await supabase.from('books').update({ image_url: coverUrl }).eq('id', bookId);
        }

        // 3. Update Content in Storage
        console.log('3. Updating HTML content in storage...');
        const fileName = `${bookId}/capitulo_1.html`;
        const blob = new Blob([content], { type: 'text/html' });

        const { error: uploadError } = await supabase.storage
            .from('ebook-contents')
            .upload(fileName, blob, {
                contentType: 'text/html',
                upsert: true
            });

        if (uploadError) throw new Error(`Erro ao atualizar conteúdo: ${uploadError.message}`);

        // 4. Update Chapter record
        const { data: chapterData, error: chapterError } = await supabase
            .from('chapters')
            .update({
                content: content, // Save FULL content in database as fallback
                content_url: supabase.storage.from('ebook-contents').getPublicUrl(fileName).data.publicUrl
            })
            .eq('book_id', bookId)
            .eq('order_index', 1)
            .select();

        if (chapterError || !chapterData || chapterData.length === 0) {
            console.warn('Note: Chapter record update failed or did not exist, creating it now...');
            const { data: { publicUrl } } = supabase.storage.from('ebook-contents').getPublicUrl(fileName);
            const { error: insertError } = await supabase.from('chapters').insert({
                book_id: bookId,
                title: 'Capítulo 1: Conteúdo Atualizado',
                content_url: publicUrl,
                content: content,
                order_index: 1
            });
            if (insertError) {
                console.error('CRITICAL: Failed to create chapter record:', insertError);
                throw new Error(`Erro de permissão (RLS) ao criar registro do capítulo: ${insertError.message}`);
            }
        }

        // 5. Cleanup extra chapters to avoid duplicates if saving whole book as one
        // If the user modified the whole book, we keep it as chapter 1 and remove others
        const { error: deleteError } = await supabase
            .from('chapters')
            .delete()
            .eq('book_id', bookId)
            .gt('order_index', 1);
        
        if (deleteError) {
            console.warn('Note: Failed to delete extra chapters (might be RLS):', deleteError.message);
        }

        // 6. Update ai_drafts if it exists (some old logic might use it)
        try {
            await supabase.from('ai_drafts').update({ content }).eq('book_id', bookId);
        } catch (e) {
            console.warn('ai_drafts update skipped (might not exist)');
        }

        console.log('updateAiDraft completed successfully for:', bookId);
        return { success: true, id: bookId };
    } catch (error: any) {
        console.error('Failure in updateAiDraft:', error);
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

export const getFullBookContent = async (bookId: string) => {
    try {
        // BUSCA RASCUNHO (Sumário/Prefácio)
        const { data: draft } = await supabase.from('ai_drafts').select('content').eq('book_id', bookId).maybeSingle();

        // BUSCA CAPÍTULOS
        const { data: chapters } = await supabase
            .from('chapters')
            .select('*')
            .eq('book_id', bookId)
            .order('order_index', { ascending: true });

        let combinedHTML = '';
        
        // PRIORITIZE CHAPTERS (New structure)
        if (chapters && chapters.length > 0) {
            for (const ch of chapters) {
                try {
                  if (ch.content_url) {
                      console.log(`Fetching chapter content from: ${ch.content_url}`);
                      // Cache-busting to avoid stale storage content
                      const res = await fetch(`${ch.content_url}?t=${Date.now()}`);
                      if (res.ok) {
                        const fetched = await res.text();
                        // Verify if fetched content is not just an error page
                        if (fetched && !fetched.includes('<title>Supabase</title>') && !fetched.includes('{"error"')) {
                          combinedHTML += fetched;
                        } else {
                          combinedHTML += ch.content || '';
                        }
                      } else {
                        console.warn(`Fetch failed (status ${res.status}) for ${ch.content_url}. Using DB content.`);
                        combinedHTML += ch.content || '';
                      }
                  } else {
                      console.warn(`No content_url for chapter ${ch.id}. Using DB content.`);
                      combinedHTML += ch.content || '';
                  }
                  // Add separator between chapters if needed (avoid it at the end)
                  if (chapters.indexOf(ch) < chapters.length - 1) {
                    combinedHTML += '<hr class="my-12 opacity-0" />';
                  }
                } catch (chErr) {
                  console.warn(`Failed to fetch chapter ${ch.id}, using fallback content`, chErr);
                  combinedHTML += ch.content || '';
                }
            }
        } 
        // FALLBACK TO AI_DRAFTS (Old structure / Preface)
        else if (draft?.content) {
            combinedHTML = draft.content;
        }

        return combinedHTML;
    } catch (error) {
        console.error('Error fetching full book content:', error);
        throw error;
    }
};

export const deleteAiDraft = async (bookId: string) => {
    console.log('Starting cleanup for bookId:', bookId);

    try {
        // 1. Clear storage files in 'ebook-contents'
        console.log('1. Clearing storage files...');
        const { data: files, error: listError } = await supabase.storage
            .from('ebook-contents')
            .list(bookId);

        if (listError) {
            console.warn('Could not list files for deletion:', listError.message);
        } else if (files && files.length > 0) {
            const pathsToDelete = files.map(f => `${bookId}/${f.name}`);
            const { error: deleteError } = await supabase.storage
                .from('ebook-contents')
                .remove(pathsToDelete);

            if (deleteError) {
                console.error('Error deleting storage files:', deleteError.message);
            } else {
                console.log(`Deleted ${pathsToDelete.length} files from storage.`);
            }
        }

        // 2. Clear database records
        console.log('2. Clearing database records...');

        // 2.0 Clear cart_items
        await supabase.from('cart_items').delete().eq('book_id', bookId);

        // 2.1 Clear linkage
        await supabase.from('user_books').delete().eq('book_id', bookId);

        // 2.2 Clear chapters
        await supabase.from('chapters').delete().eq('book_id', bookId);

        // 2.3 Delete the book
        const { error } = await supabase
            .from('books')
            .delete()
            .eq('id', bookId);

        if (error) {
            console.error('Erro ao deletar rascunho no banco:', error);
            throw error;
        }

        console.log('Cleanup completed successfully for:', bookId);
    } catch (err) {
        console.error('Failed to fully delete AI draft:', err);
        throw err;
    }
};
