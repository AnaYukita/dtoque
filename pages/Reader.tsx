import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { incrementDownloadCount } from '../services/purchaseService';
import { generateEbookPDF } from '../services/pdfService';

const Reader: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [book, setBook] = useState<any>(null);
    const [content, setContent] = useState<string>('');
    const [downloadCount, setDownloadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [exportingPDF, setExportingPDF] = useState(false);
    const [pdfProgress, setPdfProgress] = useState({ current: 0, total: 0 });
    const [userEmail, setUserEmail] = useState<string | null>(null);
    const version = "v3.0 - Vertical Scroll & Roboto";
    const ebookContentRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const fetchContent = async () => {
            setLoading(true);
            try {
                const { data: b } = await supabase.from('books').select('*').eq('id', id).single();
                setBook(b);
                const { data: { user } } = await supabase.auth.getUser();
                if (user) {
                    setUserEmail(user.email || null);
                    const { data: ub } = await supabase.from('user_books').select('download_count').eq('user_id', user.id).eq('book_id', id).single();
                    if (ub) setDownloadCount(ub.download_count || 0);
                }

                // BUSCA RASCUNHO (Sumário/Prefácio costumam estar aqui)
                const { data: draft } = await supabase.from('ai_drafts').select('content').eq('book_id', id).maybeSingle();

                // BUSCA CAPÍTULOS (O grosso do livro)
                const { data: chapters } = await supabase
                    .from('chapters')
                    .select('*')
                    .eq('book_id', id)
                    .order('order_index', { ascending: true });

                let combinedHTML = '';

                // Mescla rascunho (se existir) com os capítulos
                if (draft?.content) {
                    combinedHTML += draft.content;
                }

                if (chapters && chapters.length > 0) {
                    if (combinedHTML) combinedHTML += '<hr class="my-12 opacity-0" />';
                    for (const ch of chapters) {
                        if (ch.content_url) {
                            const res = await fetch(ch.content_url);
                            combinedHTML += await res.text();
                        } else {
                            combinedHTML += ch.content || '';
                        }
                    }
                }

                if (!combinedHTML) {
                    combinedHTML = 'Conteúdo não encontrado.';
                }

                setContent(combinedHTML);
                console.log(`Content Unified: ${chapters?.length || 0} chapters, ${combinedHTML.length} chars.`);

            } catch (err: any) { setError(err.message); } finally { setLoading(false); }
        };
        fetchContent();
    }, [id]);

    const handleExportPDF = async () => {
        if (!content) return;
        setExportingPDF(true);
        setPdfProgress({ current: 0, total: 0 });
        try {
            await generateEbookPDF({
                title: book.title,
                content: content,
                author: book.author,
                category: book.category,
                onProgress: (current, total) => setPdfProgress({ current, total })
            });

            await incrementDownloadCount(id!);
            setDownloadCount(prev => prev + 1);
            setExportingPDF(false);
            alert('PDF Gerado com sucesso!');
        } catch (err: any) {
            setExportingPDF(false);
            console.error('PDF Error:', err);
            alert(`Erro: ${err.message}`);
        }
    };

    if (loading) return <div className="flex-1 flex items-center justify-center dark:bg-bg-dark"><span className="material-symbols-outlined animate-spin text-5xl text-primary">cyclone</span></div>;

    return (
        <div className="flex-1 flex flex-col bg-bg-light dark:bg-bg-dark overflow-hidden h-screen">
            {exportingPDF && (
                <div className="fixed inset-0 z-[100] bg-brand-dark/90 backdrop-blur-md flex flex-col items-center justify-center text-white">
                    <div className="size-20 border-[6px] border-primary/20 border-t-primary rounded-full animate-spin mb-8 shadow-[0_0_30px_rgba(159,190,174,0.3)]"></div>
                    <div className="text-center space-y-3">
                        <h2 className="text-3xl font-black tracking-tight animate-pulse">Preparando seu E-book</h2>
                        {pdfProgress.total > 0 ? (
                            <p className="text-primary font-bold uppercase tracking-[0.2em] text-xs">
                                Processando Página {pdfProgress.current} de {pdfProgress.total}
                            </p>
                        ) : (
                            <p className="text-primary font-bold uppercase tracking-[0.3em] text-[10px]">Organizando páginas e diagramação...</p>
                        )}
                        <p className="text-white/40 text-[9px] mt-4 italic">Isso pode levar alguns segundos dependendo do tamanho do livro</p>
                    </div>
                </div>
            )}
            <div className="bg-white dark:bg-bg-dark border-b border-[#dbe6e0] dark:border-gray-800 px-8 py-4 flex items-center justify-between sticky top-0 z-10 shrink-0">
                <div className="flex items-center gap-4">
                    <Link to="/library" className="size-10 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                        <span className="material-symbols-outlined text-gray-400">arrow_back</span>
                    </Link>
                    <div>
                        <h1 className="text-lg font-bold text-brand-dark dark:text-white line-clamp-1">{book?.title}</h1>
                        <p className="text-xs font-medium text-gray-500 mt-0.5">{book?.category} • Leitura Contínua</p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    {userEmail === 'sofaixinhas@gmail.com' && (
                        <Link
                            to={`/creator?id=${id}`}
                            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border border-orange-500/30 bg-orange-500/10 text-orange-600 hover:bg-orange-500/20 transition-all shadow-sm"
                            title="Editar conteúdo deste livro"
                        >
                            <span className="material-symbols-outlined text-[20px]">edit</span>
                            Editar
                        </Link>
                    )}
                    <button onClick={handleExportPDF} disabled={exportingPDF || downloadCount >= 1} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all ${downloadCount >= 1 ? 'bg-gray-100 text-gray-400' : 'bg-primary text-white hover:bg-primary-dark hover:-translate-y-0.5 hover:shadow-md'}`}>
                        <span className="material-symbols-outlined text-[20px]">{exportingPDF ? 'sync' : (downloadCount >= 1 ? 'check_circle' : 'picture_as_pdf')}</span>
                        {exportingPDF ? 'Processando...' : (downloadCount >= 1 ? 'Baixado' : 'Baixar PDF')}
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-[#F9F9F9] dark:bg-[#121212] flex justify-center py-12 px-4 scroll-smooth">
                <div className="w-full max-w-3xl">
                    <div className="bg-white dark:bg-gray-900 shadow-xl rounded-xl border border-gray-200 dark:border-gray-800 relative mb-12">
                        <article
                            className="ebook-premium p-10 sm:p-14 md:p-20 lg:p-24"
                            style={{ paddingBottom: '8rem' }}
                        >
                            <div dangerouslySetInnerHTML={{ __html: content || '' }} />
                            <div className="mt-20 pt-8 border-t border-gray-100 dark:border-gray-800 text-center text-gray-400 text-xs italic">
                                E-book gerado por Lumina IA • Paginação automática inclusa no PDF
                            </div>
                        </article>
                    </div>

                    <div className="mb-20 text-center opacity-30">
                        <span className="material-symbols-outlined text-4xl text-primary">eco</span>
                        <p className="text-xs uppercase font-bold mt-2 text-primary tracking-widest">Fim do Livro</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Reader;
