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
    const [pages, setPages] = useState<string[]>([]);
    const [currentPage, setCurrentPage] = useState(0);
    const version = "v2.8 - Page Density Fix";
    const ebookContentRef = useRef<HTMLDivElement>(null);

    // Função para simular a paginação do PDF no leitor
    const paginateContent = (htmlContent: string) => {
        const tempDiv = document.createElement('div');
        tempDiv.className = 'ebook-premium max-w-none pdf-export-mode';
        Object.assign(tempDiv.style, {
            width: '800px',
            height: 'auto', // Permite crescimento dinâmico para cálculo
            padding: '60px 80px 40px 80px',
            position: 'absolute',
            visibility: 'hidden',
            background: '#fff'
        });
        document.body.appendChild(tempDiv);

        const sourceDiv = document.createElement('div');
        sourceDiv.innerHTML = htmlContent;

        // Função recursiva para "planificar" elementos (evita que containers grandes causem truncagem)
        const flatten = (node: Node): HTMLElement[] => {
            let res: HTMLElement[] = [];
            const blockTags = ['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'IMG', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'HR', 'TABLE'];
            node.childNodes.forEach(child => {
                if (child.nodeType === Node.ELEMENT_NODE) {
                    const el = child as HTMLElement;
                    const hasElementChildren = Array.from(el.childNodes).some(c => c.nodeType === Node.ELEMENT_NODE);
                    if (blockTags.includes(el.tagName) || !hasElementChildren) {
                        res.push(el);
                    } else {
                        res = res.concat(flatten(el));
                    }
                }
            });
            return res;
        };

        const elements = flatten(sourceDiv);

        const newPages: string[] = [];
        let currentPageHTML = '';
        const pxPageLimit = 1110;

        for (const el of elements) {
            const elHTML = el.outerHTML;
            const isMainTitle = el.tagName === 'H1';

            tempDiv.innerHTML = currentPageHTML + elHTML;

            // Só quebra a página se:
            // 1. Estourar o limite de pixels (Densidade)
            // 2. OU se for um Título Novo Principal (H1) e já tiver conteúdo acumulado
            const shouldBreak = (tempDiv.offsetHeight > pxPageLimit && currentPageHTML !== '') ||
                (isMainTitle && currentPageHTML !== '');

            if (shouldBreak) {
                newPages.push(currentPageHTML);
                currentPageHTML = elHTML;
            } else {
                currentPageHTML += elHTML;
            }
        }

        if (currentPageHTML) newPages.push(currentPageHTML);
        document.body.removeChild(tempDiv);
        return newPages;
    };

    useEffect(() => {
        const fetchContent = async () => {
            setLoading(true);
            try {
                const { data: b } = await supabase.from('books').select('*').eq('id', id).single();
                setBook(b);
                const { data: { user } } = await supabase.auth.getUser();
                if (user) {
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
                const paginated = paginateContent(combinedHTML);
                setPages(paginated);
                console.log(`Content Unified: ${chapters?.length || 0} chapters, ${combinedHTML.length} chars, ${paginated.length} pages.`);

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
        <div className="flex-1 flex flex-col bg-bg-light dark:bg-bg-dark overflow-hidden">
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
            <div className="bg-white dark:bg-bg-dark border-b border-[#dbe6e0] dark:border-gray-800 px-8 py-3 flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-4">
                    <Link to="/library" className="size-10 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                        <span className="material-symbols-outlined text-gray-400">arrow_back</span>
                    </Link>
                    <div>
                        <h1 className="text-sm font-bold text-brand-dark dark:text-white line-clamp-1">{book?.title} <span className="text-[9px] bg-primary/20 text-primary px-2 py-0.5 rounded-full ml-2 font-black">{version}</span></h1>
                        <p className="text-[10px] font-bold text-primary tracking-wider">{book?.category} • {pages.length} Páginas</p>
                    </div>
                </div>

                <div className="hidden md:flex items-center gap-6 bg-gray-100 dark:bg-white/5 px-4 py-1.5 rounded-full border border-gray-200 dark:border-white/10">
                    <button
                        onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
                        disabled={currentPage === 0}
                        className="material-symbols-outlined text-gray-400 hover:text-primary disabled:opacity-20 transition-colors"
                    >
                        arrow_back_ios
                    </button>
                    <span className="text-xs font-black uppercase tracking-widest text-brand-dark dark:text-gray-300 min-w-[100px] text-center">
                        Página {currentPage + 1} de {pages.length}
                    </span>
                    <button
                        onClick={() => setCurrentPage(p => Math.min(pages.length - 1, p + 1))}
                        disabled={currentPage === pages.length - 1}
                        className="material-symbols-outlined text-gray-400 hover:text-primary disabled:opacity-20 transition-colors"
                    >
                        arrow_forward_ios
                    </button>
                </div>

                <button onClick={handleExportPDF} disabled={exportingPDF || downloadCount >= 1} className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase shadow-sm ${downloadCount >= 1 ? 'bg-gray-100 text-gray-400' : 'bg-primary text-brand-dark hover:bg-brand-dark hover:text-white'}`}>
                    <span className="material-symbols-outlined text-[18px]">{exportingPDF ? 'sync' : (downloadCount >= 1 ? 'check_circle' : 'picture_as_pdf')}</span>
                    {exportingPDF ? 'Processando...' : (downloadCount >= 1 ? 'Baixado' : 'Baixar PDF')}
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-12 bg-gray-50/50 dark:bg-bg-dark">
                <div className="max-w-4xl mx-auto">
                    {/* Visualizador de Página A4 */}
                    <div className="bg-white dark:bg-gray-900 shadow-2xl rounded-sm border border-gray-200 dark:border-gray-800 relative min-h-[1100px]">
                        <article className="ebook-premium pdf-export-mode p-12 md:p-20">
                            <div dangerouslySetInnerHTML={{ __html: pages[currentPage] || '' }} />
                        </article>

                        {/* Indicador de número de página no rodapé do leitor */}
                        <div className="absolute bottom-8 left-0 right-0 text-center pointer-events-none opacity-30">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-brand-dark dark:text-white">
                                — {currentPage + 1} —
                            </span>
                        </div>
                    </div>

                    {/* Controles Mobile */}
                    <div className="flex md:hidden items-center justify-between mt-8">
                        <button
                            onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
                            disabled={currentPage === 0}
                            className="bg-white dark:bg-gray-800 size-12 rounded-full shadow-md flex items-center justify-center disabled:opacity-30"
                        >
                            <span className="material-symbols-outlined">arrow_back</span>
                        </button>
                        <span className="text-xs font-bold uppercase">Página {currentPage + 1} de {pages.length}</span>
                        <button
                            onClick={() => setCurrentPage(p => Math.min(pages.length - 1, p + 1))}
                            disabled={currentPage === pages.length - 1}
                            className="bg-white dark:bg-gray-800 size-12 rounded-full shadow-md flex items-center justify-center disabled:opacity-30"
                        >
                            <span className="material-symbols-outlined">arrow_forward</span>
                        </button>
                    </div>

                    <div className="mt-12 mb-20 text-center opacity-20">
                        <span className="material-symbols-outlined text-4xl text-primary">eco</span>
                        <p className="text-[10px] uppercase font-bold mt-2 text-primary">Lumina Reader {version}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Reader;
