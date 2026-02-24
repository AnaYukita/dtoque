import React, { useState, useRef } from 'react';
import { improvePrompt, generateFullEbook } from '../services/geminiService';
import { saveAiDraft, getUserDrafts, deleteAiDraft, getDraftFullContent } from '../services/creatorService';
import { Loader2, History, Trash2, FileText } from 'lucide-react';

const Creator: React.FC = () => {
  const [theme, setTheme] = useState('');
  const [style, setStyle] = useState('Pastor / Mentor Espiritual');
  const [audience, setAudience] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [cover, setCover] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [improvingPrompt, setImprovingPrompt] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [drafts, setDrafts] = useState<any[]>([]);
  const [loadingDrafts, setLoadingDrafts] = useState(false);
  const [creatorMode, setCreatorMode] = useState<'ai' | 'manual'>('ai');
  const [manualCoverFile, setManualCoverFile] = useState<File | null>(null);
  const [manualCoverPreview, setManualCoverPreview] = useState<string | null>(null);
  const [author, setAuthor] = useState('');
  const version = "v1.7 - Pseudonyms"; // Tag de verificação
  const ebookContentRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helper to detect if content is likely HTML
  const isHtml = (text: string) => /<[a-z][\s\S]*>/i.test(text);

  // Helper to convert plain text to basic HTML (paragraphs and line breaks)
  const processTextToHtml = (text: string) => {
    if (isHtml(text)) return text;
    return text
      .split('\n')
      .map(line => line.trim() ? `<p>${line}</p>` : '<br/>')
      .join('');
  };

  React.useEffect(() => {
    fetchDrafts();
  }, []);

  const fetchDrafts = async () => {
    setLoadingDrafts(true);
    try {
      const data = await getUserDrafts();
      setDrafts(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDrafts(false);
    }
  };


  const handleImprovePrompt = async () => {
    if (!theme) {
      alert('Por favor, defina um tema primeiro.');
      return;
    }
    setImprovingPrompt(true);
    try {
      const improved = await improvePrompt(theme, style, audience, customPrompt);
      setCustomPrompt(improved);
    } catch (err: any) {
      console.error(err);
      alert(`Erro ao melhorar o prompt: ${err.message || 'Erro desconhecido'}`);
    } finally {
      setImprovingPrompt(false);
    }
  };




  const handleSave = async () => {
    if (!content || saving) return;
    setSaving(true);
    try {
      // Prioritize manual cover file if in manual mode, otherwise use AI cover
      const coverData = creatorMode === 'manual' ? (manualCoverFile || cover) : cover;

      await saveAiDraft(
        theme || 'Livro sem título',
        processTextToHtml(content),
        creatorMode === 'manual' ? 'Livros Cristãos' : 'Devocionais',
        coverData || undefined,
        author
      );

      if (creatorMode === 'manual') {
        setManualCoverPreview(null);
        setManualCoverFile(null);
      }

      alert('E-book salvo com sucesso na sua biblioteca!');
      fetchDrafts();
    } catch (err: any) {
      console.error(err);
      alert(`Erro ao salvar e-book: ${err.message || 'Erro desconhecido'}`);
    } finally {
      setSaving(false);
    }
  };

  // Helper to convert basic HTML back to plain text for editing
  const processHtmlToText = (html: string) => {
    if (!html) return '';
    // Replace <br/> with newline
    let text = html.replace(/<br\s*\/?>/gi, '\n');
    // Replace </p> with newline
    text = text.replace(/<\/p>/gi, '\n');
    // Remove <p> tags
    text = text.replace(/<p>/gi, '');
    // Remove other tags if any (basic strip)
    text = text.replace(/<[^>]+>/g, '');
    // Decode entities if needed (basic ones)
    text = text.replace(/&nbsp;/g, ' ');
    return text.trim();
  };

  const handleSelectDraft = async (draft: any) => {
    if (loading) return;
    try {
      setLoading(true);
      setError(null);
      setProgress(10);

      const chapter = draft.chapters?.[0];
      if (!chapter) throw new Error('Este rascunho está incompleto (sem capítulos). Provavelmente houve um erro durante a geração.');
      if (!chapter.content_url) throw new Error('Rascunho sem URL de conteúdo.');

      const fullContent = await getDraftFullContent(chapter.content_url);

      setTheme(draft.title);

      // If it's a manual draft, try to convert back to plain text for better editing experience
      if (draft.category === 'Importação Manual' || draft.category === 'Manual Mode') {
        setContent(processHtmlToText(fullContent));
        setCreatorMode('manual');
      } else {
        setContent(fullContent);
        // Keep current mode or switch to AI if it was AI generated? 
        // Usually AI generated content is complex HTML, so we might want to stay in AI mode 
        // (which hides the input textarea) or go to Manual but show raw HTML.
        // Let's default to switch to manual if user wants to see/edit content, 
        // but for AI drafts maybe we should just show it.
        // The requested feature is for "the one I saved" which is manual.
        if (creatorMode === 'manual') {
          // If already in manual mode, they might see HTML tags for AI drafts, which is expected/acceptable for power users
        }
      }

      setCover(draft.image_url);
      setProgress(100);
    } catch (err: any) {
      console.error(err);
      setError(`Erro ao carregar rascunho: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDraft = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!window.confirm('Excluir este rascunho permanentemente?')) return;
    try {
      await deleteAiDraft(id);
      setDrafts(prev => prev.filter(d => d.id !== id));
    } catch (err) {
      alert('Erro ao excluir rascunho.');
    }
  };

  const handleExport = () => {
    const finalContent = processTextToHtml(content);
    const blob = new Blob([finalContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${theme.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.html`;
    a.click();
  };

  const handleGenerate = async () => {
    if (!theme) {
      alert('Por favor, defina um tema primeiro.');
      return;
    }

    setLoading(true);
    setError(null);
    setProgress(0);
    setContent('');
    setCover(null);

    try {
      const interval = setInterval(() => {
        setProgress(prev => Math.min(prev + 1, 99));
      }, 500);

      const result = await generateFullEbook(theme, style, audience, customPrompt);

      clearInterval(interval);
      setContent(result.content);
      setCover(result.cover);
      setProgress(100);
    } catch (err: any) {
      console.error(err);
      setError(`Erro ao gerar e-book: ${err.message || 'Erro desconhecido'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-1 overflow-hidden h-[calc(100vh-64px)] bg-[#f8faf9] dark:bg-[#0a110d]">
      <aside className="w-80 shrink-0 bg-white dark:bg-[#0f1a15] border-r border-[#dbe6e0] dark:border-gray-800 flex flex-col shadow-xl z-20 overflow-y-auto">
        <div className="p-8 space-y-8">
          <div>
            <h2 className="text-xl font-black text-brand-dark dark:text-white mb-2">Configuração</h2>
            <div className="flex bg-gray-100 dark:bg-[#1a2e24] p-1 rounded-xl mb-4">
              <button
                onClick={() => setCreatorMode('ai')}
                className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${creatorMode === 'ai' ? 'bg-white dark:bg-[#0f1a15] text-primary shadow-sm' : 'text-gray-400'}`}
              >
                Gerador IA
              </button>
              <button
                onClick={() => setCreatorMode('manual')}
                className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${creatorMode === 'manual' ? 'bg-white dark:bg-[#0f1a15] text-primary shadow-sm' : 'text-gray-400'}`}
              >
                Modo Manual
              </button>
            </div>
          </div>

          <div className="space-y-6">
            {creatorMode === 'ai' ? (
              <>
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-semibold">Tema do E-book</span>
                  <input
                    className="w-full h-11 px-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border border-[#dbe6e0] dark:border-gray-800 focus:ring-2 focus:ring-primary text-sm outline-none"
                    placeholder="ex: O Futuro da Energia..."
                    value={theme}
                    onChange={(e) => setTheme(e.target.value)}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-semibold">Estilo de Escrita</span>
                  <select
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                    className="w-full h-11 px-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border border-[#dbe6e0] dark:border-gray-800 focus:ring-2 focus:ring-primary text-sm outline-none"
                  >
                    <option>Pastor / Mentor Espiritual</option>
                    <option>Estudo Bíblico Acadêmico</option>
                    <option>Narrativa / Parábola</option>
                    <option>Devocional Inspirativo</option>
                    <option>Teológico e Profundo</option>
                  </select>
                </label>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-400 uppercase ml-1">Público-Alvo</label>
                  <input
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    className="h-11 px-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border border-[#dbe6e0] dark:border-gray-800 focus:ring-2 focus:ring-primary text-sm"
                    placeholder="Ex: Jovens, Famílias, Líderes"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between mb-1 px-1">
                    <label className="text-xs font-bold text-gray-400 uppercase">Instruções Pró / Prompt</label>
                    <button
                      onClick={handleImprovePrompt}
                      disabled={improvingPrompt || !theme}
                      className="text-[10px] font-bold text-primary hover:text-brand-dark flex items-center gap-1 uppercase tracking-tighter disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-[14px]">auto_awesome</span>
                      Melhorar com IA
                    </button>
                  </div>
                  <textarea
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    className="w-full h-32 p-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border border-[#dbe6e0] dark:border-gray-800 focus:ring-2 focus:ring-primary text-sm resize-none outline-none"
                    placeholder="Especifique detalhes extras que você deseja no livro..."
                  />
                </div>
              </>
            ) : (
              <>
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-semibold">Título do Livro</span>
                  <input
                    className="w-full h-11 px-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border border-[#dbe6e0] dark:border-gray-800 focus:ring-2 focus:ring-primary text-sm outline-none"
                    placeholder="Nome da sua obra..."
                    value={theme}
                    onChange={(e) => setTheme(e.target.value)}
                  />
                </label>

                <label className="flex flex-col gap-2">
                  <span className="text-sm font-semibold">Nome do Autor (Pseudônimo)</span>
                  <input
                    className="w-full h-11 px-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border border-[#dbe6e0] dark:border-gray-800 focus:ring-2 focus:ring-primary text-sm outline-none"
                    placeholder="Ex: Ana Eloah, Ana de Deus..."
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                  />
                </label>

                <div className="flex flex-col gap-2">
                  <span className="text-sm font-semibold">Capa Personalizada (Opcional)</span>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setManualCoverFile(file);
                        const reader = new FileReader();
                        reader.onloadend = () => setManualCoverPreview(reader.result as string);
                        reader.readAsDataURL(file);
                      }
                    }}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-4 border-2 border-dashed border-[#dbe6e0] dark:border-gray-800 rounded-2xl hover:border-primary transition-all flex flex-col items-center justify-center gap-2 group"
                  >
                    {manualCoverPreview ? (
                      <img src={manualCoverPreview} className="w-20 h-28 object-cover rounded shadow-md" alt="Preview" />
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-gray-400 group-hover:text-primary">add_photo_alternate</span>
                        <span className="text-[10px] font-bold uppercase text-gray-400 group-hover:text-primary">Subir Imagem Canva</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-sm font-semibold mb-1 px-1">Conteúdo do E-book</label>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full h-64 p-4 rounded-xl bg-gray-50 dark:bg-[#1a2e24] border border-[#dbe6e0] dark:border-gray-800 focus:ring-2 focus:ring-primary text-sm resize-none outline-none"
                    placeholder="Cole aqui o texto gerado no ChatGPT, Claude ou AI Studio..."
                  />
                </div>
              </>
            )}
          </div>

          <button
            onClick={creatorMode === 'manual' ? handleSave : handleGenerate}
            disabled={loading || (creatorMode === 'ai' && !theme) || (creatorMode === 'manual' && !content) || saving}
            className="w-full bg-primary text-brand-dark py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-lg shadow-primary/20 hover:bg-brand-dark hover:text-white transition-all transform active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3 mt-4"
          >
            {loading || saving ? (
              <span className="material-symbols-outlined animate-spin">cyclone</span>
            ) : (
              <span className="material-symbols-outlined text-[18px]">{creatorMode === 'manual' ? 'save' : 'auto_fix_high'}</span>
            )}
            {loading ? 'Escrevendo Obra...' : saving ? 'Salvando...' : creatorMode === 'manual' ? 'Salvar E-book Manual' : 'Gerar E-book Completo'}
          </button>

          <div className="pt-8 border-t border-[#dbe6e0] dark:border-gray-800">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-black text-brand-dark dark:text-white uppercase tracking-wider flex items-center gap-2">
                <History className="size-4 text-primary" />
                Histórico
              </h3>
              {loadingDrafts && <Loader2 className="size-4 animate-spin text-primary" />}
            </div>

            <div className="space-y-3">
              {drafts.length === 0 && !loadingDrafts && (
                <p className="text-xs text-gray-400 italic">Nenhum rascunho gerado.</p>
              )}
              {drafts.map((draft) => (
                <div
                  key={draft.id}
                  onClick={() => handleSelectDraft(draft)}
                  className="group relative p-4 rounded-2xl bg-gray-50 dark:bg-[#1a2e24] border border-[#dbe6e0] dark:border-gray-800 hover:border-primary/50 cursor-pointer transition-all hover:shadow-md"
                >
                  <div className="flex items-start gap-3">
                    <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <FileText className="size-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold text-brand-dark dark:text-white truncate mb-1">{draft.title}</h4>
                      <p className="text-[10px] text-gray-500 font-medium">
                        {new Date(draft.created_at).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <button
                      onClick={(e) => handleDeleteDraft(e, draft.id)}
                      className="opacity-0 group-hover:opacity-100 p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg transition-all"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>

      <section className="flex-1 flex flex-col bg-[#f8faf9] dark:bg-[#0a110d] relative shadow-inner">
        <div className="bg-white/80 dark:bg-[#0f1a15]/80 backdrop-blur-md border-b border-[#dbe6e0] dark:border-gray-800 px-8 py-4 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-brand-dark dark:text-white flex items-center gap-2">
              Escritor IA <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full">{version}</span>
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={handleSave}
              disabled={!content || saving || loading}
              className={`flex items-center gap-2 px-4 py-2 border border-primary/20 bg-primary/5 text-primary rounded-lg text-sm font-bold transition-all hover:bg-primary/20 shadow-sm disabled:opacity-50`}
            >
              <span className="material-symbols-outlined text-[18px]">{saving ? 'sync' : 'cloud_upload'}</span>
              {saving ? 'Salvando...' : 'Salvar na Biblioteca'}
            </button>
            <button
              onClick={handleExport}
              disabled={!content || exporting}
              className={`flex items-center gap-2 px-4 py-2 border border-[#dbe6e0] dark:border-gray-700 rounded-lg text-sm font-semibold transition-colors ${!content ? 'opacity-50 cursor-not-allowed text-gray-400' : 'hover:bg-white dark:hover:bg-gray-900 bg-transparent text-gray-700 dark:text-gray-200'}`}
              title="Exportar como HTML"
            >
              <span className="material-symbols-outlined text-[18px]">{exporting ? 'sync' : 'html'}</span>
              {exporting ? '...' : 'HTML'}
            </button>
          </div>
        </div>



        <div className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-16 ebook-premium-print-container">
          {error && (
            <div className="max-w-4xl mx-auto mb-8 p-4 bg-red-500/10 border border-red-500/20 text-red-600 rounded-xl text-sm font-medium text-center">
              {error}
            </div>
          )}
          <div
            ref={ebookContentRef}
            className="max-w-4xl mx-auto bg-white dark:bg-gray-900 min-h-[1414px] shadow-2xl rounded-sm p-12 md:p-20 border border-gray-200 dark:border-gray-800 print:shadow-none print:border-none print:p-0"
          >
            {!content && !loading && (
              <div className="text-center text-gray-400 mt-20">
                <span className="material-symbols-outlined text-6xl mb-4">menu_book</span>
                <p>Configure os parâmetros ao lado e clique em "Gerar E-book Completo" para que a IA escreva toda a obra para você.</p>
              </div>
            )}
            {loading && (
              <div className="flex flex-col gap-6 animate-pulse">
                <div className="h-10 bg-gray-100 dark:bg-gray-800 rounded w-2/3"></div>
                <div className="h-4 bg-gray-50 dark:bg-gray-800 rounded w-full"></div>
                <div className="h-4 bg-gray-50 dark:bg-gray-800 rounded w-full"></div>
                <div className="h-4 bg-gray-50 dark:bg-gray-800 rounded w-5/6"></div>
              </div>
            )}
            {content && (
              <article className="ebook-premium max-w-none bg-white p-1">
                {(manualCoverPreview || cover) && (
                  <div className="mb-20 flex justify-center bg-white page-break">
                    <div
                      className="w-full max-w-[550px] aspect-[2/3] shadow-2xl overflow-hidden border border-gray-100"
                    >
                      {((manualCoverPreview || cover || '').startsWith('<svg') || (manualCoverPreview || cover || '').startsWith('<?xml') || (manualCoverPreview || cover || '').startsWith('<div')) ? (
                        <div className="w-full h-full [&_svg]:w-full [&_svg]:h-full" dangerouslySetInnerHTML={{ __html: (manualCoverPreview || cover || '') }} />
                      ) : (
                        <img src={(manualCoverPreview || cover || '')} className="w-full h-full object-cover" alt="Capa do E-book" />
                      )}
                    </div>
                  </div>
                )}
                <div dangerouslySetInnerHTML={{ __html: processTextToHtml(content) }} />
              </article>
            )}
          </div>
        </div>

        {loading && (
          <div className="absolute inset-x-0 bottom-0 p-8 bg-gradient-to-t from-white dark:from-[#0a110d] to-transparent">
            <div className="max-w-4xl mx-auto bg-white dark:bg-[#0f1a15] p-6 rounded-2xl shadow-2xl border border-primary/20">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-primary animate-spin">cyclone</span>
                  <span className="text-sm font-bold text-brand-dark dark:text-white">Gerando seu E-book Missionário...</span>
                </div>
                <span className="text-sm font-black text-primary">{progress}%</span>
              </div>
              <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-500 ease-out shadow-[0_0_10px_rgba(159,190,174,0.5)]"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default Creator;
