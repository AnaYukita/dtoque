import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { improvePrompt, generateFullEbook } from '../services/geminiService';
import { saveAiDraft, getUserDrafts, deleteAiDraft, getDraftFullContent, updateAiDraft, getFullBookContent } from '../services/creatorService';
import { generateEbookPDF } from '../services/pdfService';
import { Loader2, History, Trash2, FileText, PlusCircle, Heading1, Heading2, Bold, Italic, Underline as UnderlineIcon, AlignLeft, AlignCenter, AlignRight, AlignJustify, List, ListOrdered, Quote, RotateCcw, Scissors, FileDown } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { useEditor, EditorContent, Node, Extension, mergeAttributes } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Heading from '@tiptap/extension-heading';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';

const PageBreak = Node.create({
  name: 'pageBreak',
  group: 'block',
  selectable: true,
  draggable: true,
  atom: true,

  parseHTML() {
    return [
      { tag: 'div.page-break' },
      { tag: 'hr.page-break' },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { class: 'page-break' })];
  },

  addCommands() {
    return {
      setPageBreak: () => ({ chain }) => {
        return chain().focus().insertContent({ type: this.name }).run();
      },
    };
  },
});

const Spacing = Extension.create({
  name: 'spacing',

  addOptions() {
    return {
      types: ['paragraph', 'heading'],
      defaultLineHeight: '1.5',
      defaultParagraphSpacing: '16px',
    };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          lineHeight: {
            default: this.options.defaultLineHeight,
            parseHTML: element => element.getAttribute('data-line-height') || element.style.lineHeight || this.options.defaultLineHeight,
            renderHTML: attributes => {
              if (attributes.lineHeight === this.options.defaultLineHeight) return {};
              return { 
                'data-line-height': attributes.lineHeight,
                style: `line-height: ${attributes.lineHeight}`
              };
            },
          },
          paragraphSpacing: {
            default: this.options.defaultParagraphSpacing,
            parseHTML: element => element.getAttribute('data-paragraph-spacing') || element.style.marginBottom || this.options.defaultParagraphSpacing,
            renderHTML: attributes => {
              if (attributes.paragraphSpacing === this.options.defaultParagraphSpacing) return {};
              return { 
                'data-paragraph-spacing': attributes.paragraphSpacing,
                style: `margin-bottom: ${attributes.paragraphSpacing}`
              };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      setLineHeight: (value: string) => ({ commands }) => {
        return this.options.types.every(type => commands.updateAttributes(type, { lineHeight: value }));
      },
      setParagraphSpacing: (value: string) => ({ commands }) => {
        return this.options.types.every(type => commands.updateAttributes(type, { paragraphSpacing: value }));
      },
    };
  },
});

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
  const version = "v1.15 - Persistence Fix"; // Tag de verificação
  const ebookContentRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        horizontalRule: false,
        heading: false, // Disable default heading (with input rules)
      }),
      Heading.configure({
        levels: [1, 2],
      }).extend({
        // This is a common way to disable input rules in Tiptap
        addInputRules() {
          return [];
        },
      }),
      PageBreak,
      Spacing,
      Underline,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Placeholder.configure({
        placeholder: 'Comece a escrever seu e-book aqui...',
      }),
    ],
    content: content,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      if (html !== content) {
        setContent(html);
      }
    },
    editorProps: {
      attributes: {
        class: 'focus:outline-none min-h-[1100px] w-full text-zinc-900 dark:text-zinc-100'
      }
    }
  });

  // Sync content from outside (when loading drafts)
  useEffect(() => {
    if (editor && content && content !== editor.getHTML()) {
      editor.commands.setContent(content, false); // false = don't trigger update immediately to prevent loops
    }
  }, [content, editor]);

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

  // Helper to prepare a KDP-friendly HTML with TOC
  const prepareKdpHtml = (title: string, rawContent: string, authorName: string) => {
    const htmlContent = processTextToHtml(rawContent);
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${htmlContent}</div>`, 'text/html');
    // 0. Convert data-attributes from editor back to inline styles for the export
    const container = doc.body.firstChild as HTMLElement;
    container.querySelectorAll('[data-line-height]').forEach(el => {
      const lh = (el as HTMLElement).getAttribute('data-line-height');
      if (lh) (el as HTMLElement).style.lineHeight = lh;
      (el as HTMLElement).removeAttribute('data-line-height');
    });
    container.querySelectorAll('[data-paragraph-spacing]').forEach(el => {
      const ps = (el as HTMLElement).getAttribute('data-paragraph-spacing');
      if (ps) (el as HTMLElement).style.marginBottom = ps;
      (el as HTMLElement).removeAttribute('data-paragraph-spacing');
    });

    // 1. Add IDs to all H1 and H2 tags for linking
    const headers = Array.from(container.querySelectorAll('h1, h2'));
    const tocItems: { text: string; id: string; level: number }[] = [];

    headers.forEach((header, index) => {
      const id = `section-${index}`;
      header.setAttribute('id', id);
      tocItems.push({
        text: header.textContent || '',
        id: id,
        level: header.tagName === 'H1' ? 1 : 2
      });
    });

    // 2. Generate TOC HTML using standard <nav> for KDP
    let tocHtml = `
      <nav id="toc" style="page-break-after: always; margin-bottom: 50px;">
        <h1 style="text-align: center;">Sumário</h1>
        <ul style="list-style: none; padding: 0; line-height: 1.8;">
    `;

    tocItems.forEach(item => {
      const margin = item.level === 1 ? '0' : '20px';
      const weight = item.level === 1 ? 'bold' : 'normal';
      tocHtml += `<li style="margin-left: ${margin}; font-weight: ${weight};"><a href="#${item.id}" style="text-decoration: none; color: inherit;">${item.text}</a></li>`;
    });

    tocHtml += `</ul></nav>`;

    // 2.1 Add Landmarks for Kindle "Go To" menu
    const landmarksHtml = `
      <nav id="landmarks" style="display:none;">
        <ol>
            <li><a href="#toc">Sumário</a></li>
            <li><a href="#section-0">Início</a></li>
        </ol>
      </nav>
    `;

    // 3. Final Wrap
    const finalHtml = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <title>${title}</title>
    <style>
        body { font-family: 'Georgia', serif; color: #333; max-width: 800px; margin: 0 auto; padding: 20px; }
        h1 { text-align: center; margin-top: 50px; page-break-before: always; }
        h2 { margin-top: 30px; border-bottom: 1px solid #eee; padding-bottom: 5px; page-break-before: auto; }
        p { text-align: justify; }
        blockquote { font-style: italic; border-left: 4px solid #ccc; padding-left: 20px; margin: 20px 0; color: #666; }
        .toc-container { margin-bottom: 50px; }
        .author-page { text-align: center; margin-top: 100px; page-break-after: always; }
        .page-break { page-break-after: always; visibility: hidden; height: 1px; margin: 0; padding: 0; }
        @media print { .page-break { page-break-after: always; } }
    </style>
</head>
<body>
    ${landmarksHtml}
    
    <div class="author-page">
        <h1 style="font-size: 3em; margin-bottom: 0;">${title}</h1>
        <p style="font-size: 1.2em; color: #666;">Por ${authorName || 'Autor Desconhecido'}</p>
    </div>

    ${tocHtml}

    <div class="book-content">
        ${container.innerHTML}
    </div>
</body>
</html>
    `;
    return finalHtml;
  };

  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const editId = searchParams.get('id');
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user && user.email === 'sofaixinhas@gmail.com') {
        setIsAdmin(true);
      }
    };
    checkAdmin();
    fetchDrafts();
    if (editId) {
      loadExistingBook(editId);
    }
  }, [editId]);

  const loadExistingBook = async (id: string) => {
    setLoading(true);
    try {
      // 1. Get metadata
      const { data: book, error: bookError } = await supabase.from('books').select('*').eq('id', id).single();
      if (bookError) throw bookError;

      setTheme(book.title);
      setAuthor(book.author || '');
      setCover(book.image_url);

      // 2. Get full content
      console.log('Fetching full book content for id:', id);
      const fullContent = await getFullBookContent(id);
      setContent(fullContent);
      setEditing(true); // Auto-enable edit mode when loading existing
    } catch (err: any) {
      if (err.name === 'AbortError' || err.message?.includes('aborted')) {
        console.warn('Loading aborted (likely due to re-render):', err);
        return;
      }
      console.error('CRITICAL ERROR loading book for edit:', err);
      alert(`Erro ao carregar livro para edição: ${err.message || 'Erro de conexão'}`);
    } finally {
      setLoading(false);
    }
  };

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




  const handleSave = async (silent: boolean = false) => {
    // NUCLEAR: Get content directly from editor or textarea fallback
    let currentContent = editor ? editor.getHTML() : '';
    if (!currentContent || currentContent === '<p></p>') {
      currentContent = content; // Fallback to state if editor is not initialized
    }
    
    if (!currentContent || currentContent === '<p></p>') {
      if (!silent) alert('O conteúdo está vazio. Escreva algo antes de salvar.');
      return;
    }

    // AUDIT LOG
    console.log('--- SAVE PAYLOAD AUDIT v1.14 ---');
    console.log('Book ID:', editId);
    console.log('Content Length:', currentContent.length);
    console.log('Content Preview:', currentContent.substring(0, 100) + '...');
    
    setSaving(true);
    try {
      const coverData = creatorMode === 'manual' ? (manualCoverFile || cover) : cover;

      if (editId) {
        console.log('Updating existing book...');
        await updateAiDraft(
          editId,
          theme || 'Livro sem título',
          currentContent,
          coverData || undefined,
          author
        );
        if (!silent) alert('E-book atualizado com sucesso!');
      } else {
        console.log('Saving new book...');
        const book = await saveAiDraft(
          theme || 'Livro sem título',
          currentContent,
          creatorMode === 'manual' ? 'Livros Cristãos' : 'Devocionais',
          coverData || undefined,
          author
        );
        if (book?.id) {
          setSearchParams({ id: book.id });
        }
        if (!silent) alert('E-book salvo com sucesso na sua biblioteca!');
      }

      fetchDrafts();
    } catch (err: any) {
      console.error('CRITICAL SAVE ERROR:', err);
      if (!silent) alert(`Erro crítico ao salvar: ${err.message || 'Erro desconhecido'}`);
      throw err; // Re-throw to handle in handleFinishEditing
    } finally {
      setSaving(false);
    }
  };

  const handleFinishEditing = async () => {
    try {
      await handleSave(true);
      setEditing(false);
    } catch (err) {
      console.error('Failed to save during finish editing:', err);
      alert('Não foi possível salvar as alterações antes de fechar. Verifique sua conexão.');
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
      setSearchParams({ id: draft.id });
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
    const finalHtml = prepareKdpHtml(theme, content, author);
    const blob = new Blob([finalHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${theme.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.html`;
    a.click();
  };

  const handleExportPDF = async () => {
    if (!content) return;
    try {
      setExporting(true);
      await generateEbookPDF({
        title: theme || 'Livro sem título',
        content: content,
        author: author,
        onProgress: (cur, tot) => setProgress(Math.floor((cur / tot) * 100))
      });
      alert('PDF gerado com sucesso!');
    } catch (err: any) {
      console.error(err);
      alert('Erro ao gerar PDF: ' + err.message);
    } finally {
      setExporting(false);
      setProgress(0);
    }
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
            {editId && (
              <button
                onClick={() => {
                  setSearchParams({});
                  setTheme('');
                  setContent('');
                  setAuthor('');
                  setCover(null);
                }}
                className="w-full py-2 mb-4 border border-primary/20 bg-primary/5 text-primary rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-primary/10"
              >
                <PlusCircle size={14} />
                Novo E-book
              </button>
            )}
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
            {isAdmin && content && (
              <button
                onClick={() => setEditing(!editing)}
                className={`flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-bold transition-all shadow-sm ${editing ? 'bg-orange-500/10 border-orange-500/30 text-orange-600' : 'border-primary/20 bg-primary/5 text-primary hover:bg-primary/20'}`}
              >
                <span className="material-symbols-outlined text-[18px]">{editing ? 'visibility' : 'edit'}</span>
                {editing ? 'Visualizar' : 'Editar Conteúdo'}
              </button>
            )}
            {isAdmin && (
              <button
                onClick={handleSave}
                disabled={!content || saving || loading}
                className={`flex items-center gap-2 px-4 py-2 border border-primary/20 bg-primary/5 text-primary rounded-lg text-sm font-bold transition-all hover:bg-primary/20 shadow-sm disabled:opacity-50`}
              >
                <span className="material-symbols-outlined text-[18px]">{saving ? 'sync' : 'cloud_upload'}</span>
                {saving ? 'Salvando...' : 'Salvar na Biblioteca'}
              </button>
            )}
            <button
              onClick={handleExport}
              disabled={!content || exporting}
              className={`flex items-center gap-2 px-4 py-2 border border-[#dbe6e0] dark:border-gray-700 rounded-lg text-sm font-semibold transition-colors ${!content ? 'opacity-50 cursor-not-allowed text-gray-400' : 'hover:bg-white dark:hover:bg-gray-900 bg-transparent text-gray-700 dark:text-gray-200'}`}
              title="Exportar como HTML"
            >
              <span className="material-symbols-outlined text-[18px]">{exporting ? 'sync' : 'html'}</span>
              {exporting ? '...' : 'HTML'}
            </button>
            <button
              onClick={handleExportPDF}
              disabled={!content || exporting}
              className={`flex items-center gap-2 px-4 py-2 bg-brand-dark text-white rounded-lg text-sm font-bold transition-all hover:bg-black shadow-lg disabled:opacity-50`}
              title="Exportar como PDF Profissional"
            >
              <FileDown size={18} />
              {exporting ? 'Gerando...' : 'PDF'}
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
              editing ? (
                <div className="flex flex-col gap-4 h-full min-h-[1414px]">
                  <div className="flex items-center justify-between px-4 py-2 bg-orange-50 dark:bg-orange-900/10 border border-orange-200 dark:border-orange-900/30 rounded-xl">
                    <div className="flex items-center gap-2 text-orange-700 dark:text-orange-400 font-bold text-xs uppercase tracking-wider">
                      <span className="material-symbols-outlined text-[18px]">edit_note</span>
                      Modo de Edição Direta (HTML/Texto)
                    </div>
                    <button
                      onClick={handleFinishEditing}
                      disabled={saving}
                      className="flex items-center gap-2 text-[10px] font-black uppercase text-orange-600 hover:underline disabled:opacity-50"
                    >
                      {saving && <Loader2 className="size-3 animate-spin" />}
                      {saving ? 'Salvando...' : 'Concluir Edição'}
                    </button>
                  </div>
                  <div className="flex-1 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden flex flex-col min-h-[1200px]">
                    <style>{`
                      .tiptap-paper-editor {
                        flex: 1;
                        display: flex;
                        flex-direction: column;
                        background: #94a3b8; /* Desk background */
                        padding: 40px 0;
                        overflow-y: auto;
                        scroll-behavior: smooth;
                        position: relative;
                      }

                      .tiptap-paper-editor .ProseMirror {
                        background: #ffffff; /* Solid white paper */
                        background-image: repeating-linear-gradient(
                          transparent,
                          transparent 1122px,
                          #cbd5e1 1122px,
                          #cbd5e1 1123px
                        );
                        width: 100%;
                        max-width: 816px;
                        min-height: 1123px;
                        margin: 0 auto;
                        padding: 96px; /* Professional margins */
                        font-family: 'Times New Roman', Georgia, serif;
                         line-height: 1.5; /* Default controlled by extension */
                        color: #1a1a1a;
                        outline: none;
                        z-index: 1;
                        position: relative;
                        text-align: left;
                        box-shadow: 0 0 40px rgba(0,0,0,0.15); /* Paper depth */
                        border: 1px solid #e2e8f0;
                      }

                      .tiptap-paper-editor .ProseMirror p {
                        margin-top: 0;
                        margin-bottom: 16px; /* Default controlled by extension */
                      }

                      .tiptap-paper-editor .ProseMirror h1 { font-size: 2.25em; font-weight: 800; margin-bottom: 0.5em; line-height: 1.1; }
                      .tiptap-paper-editor .ProseMirror h2 { font-size: 1.5em; font-weight: 700; margin-top: 1.5em; margin-bottom: 0.5em; line-height: 1.2; }
                      
                      .tiptap-paper-editor .ProseMirror blockquote {
                        border-left: 4px solid #cbd5e1;
                        padding-left: 1.5rem;
                        font-style: italic;
                        color: #475569;
                        margin: 1.5rem 0;
                      }

                      .tiptap-paper-editor .ProseMirror ul, 
                      .tiptap-paper-editor .ProseMirror ol {
                        padding-left: 1.5rem;
                        margin-bottom: 1rem;
                      }

                      .tiptap-paper-editor .ProseMirror ul { list-style-type: disc; }
                      .tiptap-paper-editor .ProseMirror ol { list-style-type: decimal; }
                      
                      .editor-ruler {
                        position: sticky;
                        top: 0;
                        z-index: 10;
                        height: 40px;
                        background: #f8fafc;
                        border-bottom: 1px solid #cbd5e1;
                        display: flex;
                        align-items: flex-end;
                        justify-content: center;
                        pointer-events: none;
                        opacity: 0.8;
                      }

                      .ruler-marks {
                        width: 816px;
                        height: 20px;
                        display: flex;
                        border-left: 1px solid #94a3b8;
                        border-right: 1px solid #94a3b8;
                        position: relative;
                        background: white;
                      }

                      .ruler-marks::after {
                        content: '0  1  2  3  4  5  6  7  8  9  10 11 12 13 14 15 16 17 18 19 20 21';
                        font-family: monospace;
                        font-size: 8px;
                        color: #94a3b8;
                        letter-spacing: 28px;
                        position: absolute;
                        bottom: 2px;
                        left: 5px;
                      }

                      .dark .tiptap-paper-editor { background: #0f172a; }
                      .dark .tiptap-paper-editor .ProseMirror { 
                        background: #1e293b; 
                        background-image: repeating-linear-gradient(
                          transparent,
                          transparent 1122px,
                          #334155 1122px,
                          #334155 1123px
                        );
                        color: #f1f5f9; 
                        border-color: #334155; 
                        box-shadow: 0 0 40px rgba(0,0,0,0.5); 
                      }
                      .dark .editor-ruler { background: #0f172a; border-color: #1e293b; }
                      .dark .ruler-marks { background: #1e293b; color: #4a5568; }

                      /* Manual Page Break - Physical Separation style */
                      .tiptap-paper-editor .ProseMirror .page-break {
                        border: none;
                        border-top: 1px solid #cbd5e1;
                        border-bottom: 2px solid #64748b;
                        height: 48px; 
                        background: #94a3b8; 
                        margin: 64px -96px; 
                        position: relative;
                        cursor: default;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                      }
                      .tiptap-paper-editor .ProseMirror .page-break::after {
                        content: '✂️ QUEBRA MANUAL';
                        font-family: sans-serif;
                        font-size: 9px;
                        font-weight: 900;
                        color: #fff;
                        background: #64748b;
                        padding: 2px 10px;
                        border-radius: 4px;
                      }
                      .dark .tiptap-paper-editor .ProseMirror .page-break {
                        background: #1e293b;
                        border-color: #334155;
                      }
                      .editor-toolbar {
                        display: flex;
                        gap: 8px;
                        padding: 8px 16px;
                        background: white;
                        border-bottom: 1px solid #ddd;
                        position: sticky;
                        top: 0;
                        z-index: 10;
                        flex-wrap: wrap;
                      }
                      .dark .editor-toolbar {
                        background: #1a1a1a;
                        border-bottom: 1px solid #333;
                      }
                      .toolbar-btn {
                        padding: 6px;
                        border-radius: 4px;
                        color: #666;
                        transition: all 0.2s;
                      }
                      .dark .toolbar-btn {
                        color: #aaa;
                      }
                      .toolbar-btn:hover {
                        background: #f0f0f0;
                        color: #333;
                      }
                      .dark .toolbar-btn:hover {
                        background: #333;
                        color: #fff;
                      }
                      .toolbar-btn.is-active {
                        background: #eef2f1;
                        color: #1a1a1a;
                        font-weight: bold;
                      }
                      .dark .toolbar-btn.is-active {
                        background: #2a3a35;
                        color: #7ab39a;
                      }
                      .tiptap-paper-editor .ProseMirror [data-line-height="1.0"] { line-height: 1.0; }
                      .tiptap-paper-editor .ProseMirror [data-line-height="1.15"] { line-height: 1.15; }
                      .tiptap-paper-editor .ProseMirror [data-line-height="1.5"] { line-height: 1.5; }
                      .tiptap-paper-editor .ProseMirror [data-line-height="2.0"] { line-height: 2.0; }

                      .tiptap-paper-editor .ProseMirror [data-paragraph-spacing="0px"] { margin-bottom: 0px; }
                      .tiptap-paper-editor .ProseMirror [data-paragraph-spacing="8px"] { margin-bottom: 8px; }
                      .tiptap-paper-editor .ProseMirror [data-paragraph-spacing="16px"] { margin-bottom: 16px; }
                      .tiptap-paper-editor .ProseMirror [data-paragraph-spacing="24px"] { margin-bottom: 24px; }
                      .tiptap-paper-editor .ProseMirror [data-paragraph-spacing="32px"] { margin-bottom: 32px; }
                    `}</style>

                    <div className="editor-toolbar flex-wrap gap-y-2">
                      {/* Font Styles */}
                      <div className="flex gap-1 items-center bg-gray-50 dark:bg-gray-800/50 p-1 rounded-lg border border-gray-200 dark:border-gray-700">
                        <button
                          onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
                          className={`toolbar-btn ${editor?.isActive('heading', { level: 1 }) ? 'is-active' : ''}`}
                          title="Título 1"
                        >
                          <Heading1 size={18} />
                        </button>
                        <button
                          onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
                          className={`toolbar-btn ${editor?.isActive('heading', { level: 2 }) ? 'is-active' : ''}`}
                          title="Título 2"
                        >
                          <Heading2 size={18} />
                        </button>
                      </div>

                      <div className="flex gap-1 items-center bg-gray-50 dark:bg-gray-800/50 p-1 rounded-lg border border-gray-200 dark:border-gray-700">
                        <button
                          onClick={() => editor?.chain().focus().toggleBold().run()}
                          className={`toolbar-btn ${editor?.isActive('bold') ? 'is-active' : ''}`}
                          title="Negrito (Ctrl+B)"
                        >
                          <Bold size={18} />
                        </button>
                        <button
                          onClick={() => editor?.chain().focus().toggleItalic().run()}
                          className={`toolbar-btn ${editor?.isActive('italic') ? 'is-active' : ''}`}
                          title="Itálico (Ctrl+I)"
                        >
                          <Italic size={18} />
                        </button>
                        <button
                          onClick={() => editor?.chain().focus().toggleUnderline().run()}
                          className={`toolbar-btn ${editor?.isActive('underline') ? 'is-active' : ''}`}
                          title="Sublinhado (Ctrl+U)"
                        >
                          <UnderlineIcon size={18} />
                        </button>
                      </div>

                      {/* Alignment */}
                      <div className="flex gap-1 items-center bg-gray-50 dark:bg-gray-800/50 p-1 rounded-lg border border-gray-200 dark:border-gray-700">
                        <button
                          onClick={() => editor?.chain().focus().setTextAlign('left').run()}
                          className={`toolbar-btn ${editor?.isActive({ textAlign: 'left' }) ? 'is-active' : ''}`}
                          title="Alinhar à Esquerda"
                        >
                          <AlignLeft size={18} />
                        </button>
                        <button
                          onClick={() => editor?.chain().focus().setTextAlign('center').run()}
                          className={`toolbar-btn ${editor?.isActive({ textAlign: 'center' }) ? 'is-active' : ''}`}
                          title="Centralizar"
                        >
                          <AlignCenter size={18} />
                        </button>
                        <button
                          onClick={() => editor?.chain().focus().setTextAlign('right').run()}
                          className={`toolbar-btn ${editor?.isActive({ textAlign: 'right' }) ? 'is-active' : ''}`}
                          title="Alinhar à Direita"
                        >
                          <AlignRight size={18} />
                        </button>
                        <button
                          onClick={() => editor?.chain().focus().setTextAlign('justify').run()}
                          className={`toolbar-btn ${editor?.isActive({ textAlign: 'justify' }) ? 'is-active' : ''}`}
                          title="Justificar"
                        >
                          <AlignJustify size={18} />
                        </button>
                      </div>

                      {/* Spacing */}
                      <div className="flex gap-1 items-center bg-gray-50 dark:bg-gray-800/50 p-1 rounded-lg border border-gray-200 dark:border-gray-700">
                        <div className="flex flex-col px-1">
                          <span className="text-[8px] uppercase font-bold text-gray-400">Linha</span>
                          <select
                            className="bg-transparent text-[10px] font-bold text-gray-600 dark:text-gray-400 focus:outline-none cursor-pointer"
                            onChange={(e) => (editor as any)?.commands.setLineHeight(e.target.value)}
                            value={editor?.getAttributes('paragraph').lineHeight || editor?.getAttributes('heading').lineHeight || '1.5'}
                          >
                            <option value="1.0">1.0</option>
                            <option value="1.15">1.15</option>
                            <option value="1.5">1.5</option>
                            <option value="2.0">2.0</option>
                          </select>
                        </div>
                        <div className="w-[1px] h-4 bg-gray-300 dark:bg-gray-700 mx-1" />
                        <div className="flex flex-col px-1">
                          <span className="text-[8px] uppercase font-bold text-gray-400">Parágrafo</span>
                          <select
                            className="bg-transparent text-[10px] font-bold text-gray-600 dark:text-gray-400 focus:outline-none cursor-pointer"
                            onChange={(e) => (editor as any)?.commands.setParagraphSpacing(e.target.value)}
                            value={editor?.getAttributes('paragraph').paragraphSpacing || editor?.getAttributes('heading').paragraphSpacing || '16px'}
                          >
                            <option value="0px">0px</option>
                            <option value="8px">8px</option>
                            <option value="16px">16px</option>
                            <option value="24px">24px</option>
                            <option value="32px">32px</option>
                          </select>
                        </div>
                      </div>

                      {/* Lists & Others */}
                      <div className="flex gap-1 items-center bg-gray-50 dark:bg-gray-800/50 p-1 rounded-lg border border-gray-200 dark:border-gray-700">
                        <button
                          onClick={() => editor?.chain().focus().toggleBulletList().run()}
                          className={`toolbar-btn ${editor?.isActive('bulletList') ? 'is-active' : ''}`}
                          title="Tópicos"
                        >
                          <List size={18} />
                        </button>
                        <button
                          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                          className={`toolbar-btn ${editor?.isActive('orderedList') ? 'is-active' : ''}`}
                          title="Lista Numerada"
                        >
                          <ListOrdered size={18} />
                        </button>
                        <button
                          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
                          className={`toolbar-btn ${editor?.isActive('blockquote') ? 'is-active' : ''}`}
                          title="Citação"
                        >
                          <Quote size={18} />
                        </button>
                      </div>

                      <button
                        onClick={() => (editor as any)?.commands.setPageBreak()}
                        className="toolbar-btn bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-800 font-bold flex items-center gap-1 hover:bg-orange-200 dark:hover:bg-orange-800/60 transition-colors"
                        title="Dividir folha aqui"
                      >
                        <Scissors size={18} />
                        <span className="text-[10px]">PÁGINA</span>
                      </button>

                      <div className="flex-1" />

                      <button
                        onClick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()}
                        className="toolbar-btn opacity-50 hover:opacity-100"
                        title="Limpar Tudo"
                      >
                        <RotateCcw size={16} />
                      </button>
                    </div>

                    <div className="tiptap-paper-editor">
                      <div className="editor-ruler">
                        <div className="ruler-marks" />
                      </div>
                      <EditorContent editor={editor} />
                      
                      {/* Editor Pagination Indicator */}
                      <div className="sticky bottom-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 px-8 py-2 flex justify-between items-center text-[9px] font-black text-gray-400 uppercase tracking-widest z-10 transition-all opacity-80 hover:opacity-100">
                        <div className="flex items-center gap-4">
                          <span>DOCUMENTO: {theme || 'S/T'}</span>
                          <span className="text-primary/50">•</span>
                          <span>CARACTERES: {editor?.getText().length || 0}</span>
                        </div>
                        <div className="bg-primary/10 text-primary px-3 py-1 rounded-full">
                          PÁGINA {Math.ceil((editor?.getText().length || 0) / 3000)} ESTIMADA
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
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
                  
                  {/* Pagination Visual Indicator */}
                  <div className="mt-20 pt-8 border-t border-gray-100 flex justify-between items-center text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                    <span>Lumina AI • {theme}</span>
                    <span>Página {Math.ceil((content?.length || 0) / 3000)} estimada</span>
                  </div>
                </article>
              )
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
