import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getLibraryBooks } from '../services/purchaseService';
import { supabase } from '../services/supabaseClient';
import { generateEbookPDF } from '../services/pdfService';
import { incrementDownloadCount } from '../services/purchaseService';

const Library: React.FC = () => {
  const [books, setBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [activeFilter, setActiveFilter] = useState('Todos os Livros');
  const [selectedBooks, setSelectedBooks] = useState<number[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [exportingPDF, setExportingPDF] = useState(false);
  const [pdfProgress, setPdfProgress] = useState({ current: 0, total: 0 });

  const fetchUserAndLibrary = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);

    if (user) {
      let data = await getLibraryBooks();

      if (activeFilter === 'Rascunhos IA') {
        data = data.filter((item: any) => item.books.tag === 'rascunho');
      } else if (activeFilter === 'Em Progresso') {
        data = data.filter((item: any) => item.progress > 0 && item.progress < 100);
      } else if (activeFilter === 'Lidos') {
        data = data.filter((item: any) => item.progress === 100);
      }

      setBooks(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchUserAndLibrary();
  }, [activeFilter]);

  const handleDownload = async (item: any) => {
    if (item.download_count >= 1) {
      alert('Você já baixou este livro. O limite é de 1 download por obra.');
      return;
    }

    setExportingPDF(true);
    try {
      // 1. Fetch Draft (Prefácio/Sumário) and all chapters
      let bookContent = '';

      const { data: draft } = await supabase
        .from('ai_drafts')
        .select('content')
        .eq('book_id', item.book_id)
        .maybeSingle();

      const { data: chapters } = await supabase
        .from('chapters')
        .select('*')
        .eq('book_id', item.book_id)
        .order('order_index', { ascending: true });

      let fullHTML = '';

      if (draft?.content) {
        fullHTML += draft.content;
      }

      if (chapters && chapters.length > 0) {
        if (fullHTML) fullHTML += '<hr class="my-12 opacity-0" />';
        for (const ch of chapters) {
          if (ch.content_url) {
            const res = await fetch(ch.content_url);
            fullHTML += await res.text();
          } else {
            fullHTML += ch.content || '';
          }
        }
      }

      bookContent = fullHTML;

      if (!bookContent) throw new Error('Conteúdo não encontrado.');

      setPdfProgress({ current: 0, total: 0 });
      // 2. Usar o serviço unificado
      await generateEbookPDF({
        title: item.books.title,
        content: bookContent,
        author: item.books.author,
        category: item.books.category,
        onProgress: (current, total) => setPdfProgress({ current, total })
      });

      // Increment Count
      await incrementDownloadCount(item.book_id);

      setBooks(prev => prev.map(b => b.book_id === item.book_id ? { ...b, download_count: 1 } : b));
      setExportingPDF(false);
      alert('Lumina: Seu PDF está pronto!');
    } catch (err: any) {
      setExportingPDF(false);
      console.error('Erro no PDF da Biblioteca:', err);
      alert(`Erro: ${err.message || 'Não foi possível gerar este PDF.'}`);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedBooks.length === 0) return;

    const confirmDelete = confirm(`Tem certeza que deseja excluir ${selectedBooks.length} livro(s)?`);
    if (!confirmDelete) return;

    setDeleting(true);
    try {
      const { error } = await supabase
        .from('user_books')
        .delete()
        .in('book_id', selectedBooks);

      if (error) throw error;

      setBooks(prev => prev.filter(b => !selectedBooks.includes(b.book_id)));
      setSelectedBooks([]);
      alert('Livros excluídos com sucesso!');
    } catch (err) {
      console.error('Erro ao excluir livros:', err);
      alert('Erro ao excluir livros.');
    } finally {
      setDeleting(false);
    }
  };

  const toggleBookSelection = (bookId: number) => {
    setSelectedBooks(prev =>
      prev.includes(bookId)
        ? prev.filter(id => id !== bookId)
        : [...prev, bookId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedBooks.length === books.length) {
      setSelectedBooks([]);
    } else {
      setSelectedBooks(books.map(b => b.book_id));
    }
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-64px)] overflow-hidden">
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
      <aside className="w-full lg:w-64 border-r border-[#e5e7eb] dark:border-[#2d3a33] bg-white dark:bg-[#152a20] flex flex-col p-6">
        <div className="flex flex-col gap-8">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full bg-cover bg-center border-2 border-accent-lilac/30" style={{ backgroundImage: user?.user_metadata?.avatar_url ? `url('${user.user_metadata.avatar_url}')` : "url('https://picsum.photos/seed/user123/100')" }}></div>
            <div className="flex flex-col">
              <h1 className="text-sm font-semibold leading-tight truncate max-w-[120px]">{user?.email?.split('@')[0] || 'Convidado'}</h1>
              <p className="text-xs text-[primary/70] dark:text-gray-400">Leitor Premium</p>
            </div>
          </div>
          <nav className="flex flex-col gap-1">
            <Link className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-primary/10 text-brand-dark dark:text-white" to="/library">
              <span className="material-symbols-outlined fill-icon !text-brand-dark">library_books</span>
              <span className="text-sm font-medium">Minha Biblioteca</span>
            </Link>
            <Link className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 transition-colors" to="/profile">
              <span className="material-symbols-outlined text-gray-400">person</span>
              <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Perfil</span>
            </Link>
            <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 transition-colors" href="#">
              <span className="material-symbols-outlined text-gray-400">favorite</span>
              <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Lista de Desejos</span>
            </a>
          </nav>
        </div>
        <div className="mt-auto pt-6 flex flex-col gap-1">
          <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 transition-colors" href="#">
            <span className="material-symbols-outlined text-gray-400">settings</span>
            <span className="text-sm font-medium text-gray-600">Configurações</span>
          </a>
          <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 transition-colors" href="#">
            <span className="material-symbols-outlined text-gray-400">help</span>
            <span className="text-sm font-medium text-gray-600">Central de Ajuda</span>
          </a>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-y-auto bg-bg-light dark:bg-bg-dark">
        <div className="px-10 pt-10 pb-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-black text-brand-dark dark:text-white flex items-center gap-3">
                Minha Biblioteca
                <span className="text-[10px] bg-primary/20 text-primary px-2 py-0.5 rounded-full font-black">v2.8 - Page Density Fix</span>
              </h1>
              <p className="text-[primary/70] dark:text-gray-400">
                {user ? `Bem-vindo de volta. Você tem ${books.length} livros em sua coleção.` : 'Faça login para ver sua coleção.'}
              </p>
            </div>
            {user && (
              <div className="flex gap-6 p-4 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400">Sequência Atual</span>
                  <span className="text-xl font-bold flex items-center gap-1">1 Dia <span className="material-symbols-outlined !text-primary fill-icon">local_fire_department</span></span>
                </div>
                <div className="w-px h-10 bg-gray-200 dark:bg-gray-700"></div>
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400">Páginas Hoje</span>
                  <span className="text-xl font-bold">0</span>
                </div>
              </div>
            )}
          </div>
          <div className="flex border-b border-gray-200 dark:border-gray-800 mt-8 gap-8 items-center">
            <div className="flex gap-8 flex-1">
              {['Todos os Livros', 'Em Progresso', 'Lidos', 'Rascunhos IA'].map(filter => (
                <button
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  className={`pb-3 text-sm font-medium transition-all border-b-2 ${activeFilter === filter
                    ? 'border-primary text-brand-dark dark:text-white font-bold'
                    : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                    }`}
                >
                  {filter}
                </button>
              ))}
            </div>
            {books.length > 0 && (
              <div className="flex items-center gap-4 pb-3">
                <button
                  onClick={toggleSelectAll}
                  className="text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-primary transition-colors flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-sm">
                    {selectedBooks.length === books.length ? 'check_box' : 'check_box_outline_blank'}
                  </span>
                  {selectedBooks.length === books.length ? 'Desmarcar Todos' : 'Selecionar Todos'}
                </button>
                {selectedBooks.length > 0 && (
                  <button
                    onClick={handleBulkDelete}
                    disabled={deleting}
                    className="bg-red-500 hover:bg-red-600 text-white px-4 py-1.5 rounded-lg text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-sm">delete</span>
                    {deleting ? 'Excluindo...' : `Excluir (${selectedBooks.length})`}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="px-10 pb-12">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <span className="material-symbols-outlined animate-spin text-4xl text-primary">cyclone</span>
            </div>
          ) : books.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-8">
              {books.map((item) => (
                <div key={item.book_id} className="group cursor-pointer relative">
                  <div className="absolute top-2 left-2 z-10">
                    <input
                      type="checkbox"
                      checked={selectedBooks.includes(item.book_id)}
                      onChange={() => toggleBookSelection(item.book_id)}
                      className="w-5 h-5 rounded border-2 border-white shadow-lg cursor-pointer accent-primary"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  <div className="relative aspect-[3/4] rounded-xl overflow-hidden shadow-sm transition-transform duration-300 group-hover:-translate-y-2 border dark:border-gray-800">
                    <img src={item.books.image_url || 'https://picsum.photos/seed/book/400/600'} className="absolute inset-0 w-full h-full object-cover" alt={item.books.title} />
                    <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-gray-200/50 backdrop-blur-sm">
                      <div className="h-full bg-accent-lilac" style={{ width: `${item.progress}%` }}></div>
                    </div>
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-2 transition-opacity">
                      <Link
                        to={`/reader/${item.books.id}`}
                        className="bg-primary text-brand-dark px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest w-24 flex items-center justify-center"
                      >
                        Ler
                      </Link>
                      {user?.email === 'sofaixinhas@gmail.com' && (
                        <Link
                          to={`/creator?id=${item.books.id}`}
                          className="bg-orange-500 text-white px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest w-24 flex items-center justify-center"
                        >
                          Editar
                        </Link>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownload(item);
                        }}
                        disabled={item.download_count >= 1}
                        className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest transition-all w-24 flex items-center justify-center gap-1 ${item.download_count >= 1
                          ? 'bg-gray-400/50 text-gray-200 cursor-not-allowed'
                          : 'bg-white/20 backdrop-blur-md text-white border border-white/30 hover:bg-white/40'
                          }`}
                      >
                        <span className="material-symbols-outlined text-[14px]">
                          {item.download_count >= 1 ? 'check_circle' : 'download'}
                        </span>
                        {item.download_count >= 1 ? 'Baixado' : 'Baixar'}
                      </button>
                    </div>
                  </div>
                  <div className="mt-3">
                    <h3 className="text-sm font-bold leading-tight group-hover:text-primary transition-colors line-clamp-1">{item.books.title}</h3>
                    <p className="text-xs text-[primary/70] dark:text-gray-400 mt-1">{item.books.author}</p>
                    <p className="text-[10px] font-bold text-accent-lilac mt-1">{item.progress}% CONCLUÍDO</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center gap-4 bg-white/50 dark:bg-gray-800/30 rounded-3xl border border-dashed border-gray-200 dark:border-gray-700">
              <span className="material-symbols-outlined text-6xl text-gray-300">library_add</span>
              <div className="flex flex-col gap-1">
                <h3 className="text-lg font-bold text-brand-dark dark:text-white">Sua biblioteca está vazia</h3>
                <p className="text-sm text-[primary/70] max-w-xs">Explore nossa coleção e comece sua jornada de leitura hoje mesmo.</p>
              </div>
              <Link to="/" className="mt-2 bg-primary/10 border border-primary/20 text-primary px-6 py-2.5 rounded-xl text-sm font-black shadow-sm hover:bg-primary hover:text-brand-dark transition-all">
                Explorar Livros
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Library;
