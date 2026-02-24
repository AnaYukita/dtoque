
import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { generateSocialPost } from '../services/geminiService';

const SocialGenerator: React.FC = () => {
  const location = useLocation();
  const [bookTitle, setBookTitle] = useState(location.state?.bookTitle || 'As Crônicas de Echo Valley');
  const [bookCover, setBookCover] = useState(location.state?.bookCover || 'https://picsum.photos/seed/bookcover/100');
  const [instaCaption, setInstaCaption] = useState('');
  const [storyPhrase, setStoryPhrase] = useState('');
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateSocialPost(bookTitle);
      if (!result) throw new Error("A resposta da IA veio vazia.");
      setInstaCaption(result.instagramCaption);
      setStoryPhrase(result.storyPhrase);
      setHashtags(result.hashtags || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Erro ao gerar posts. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-bg-light dark:bg-bg-dark p-8 md:p-12 overflow-y-auto">
      <div className="max-w-6xl mx-auto">
        <header className="mb-12">
          <h1 className="text-4xl font-black text-brand-dark dark:text-white mb-2">Gerador Social</h1>
          <p className="text-gray-500">Crie ativos de promoção para "{bookTitle}"</p>
        </header>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Controls Section */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#152a20] p-8 rounded-3xl border border-[#e5e7eb] dark:border-[#2d3a33] shadow-sm">
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">settings</span>
                Configurações do Post
              </h2>

              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-semibold">Livro de Origem</label>
                  <input
                    value={bookTitle}
                    onChange={(e) => setBookTitle(e.target.value)}
                    className="w-full h-12 rounded-lg border border-[#dbe6e0] dark:border-[#1e3a2d] bg-white dark:bg-gray-900 px-4 text-sm"
                  />
                </div>

                <button
                  onClick={handleGenerate}
                  disabled={loading}
                  className="w-full bg-primary/10 border border-primary/20 text-primary hover:bg-primary hover:text-brand-dark font-black h-12 rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  <span className="material-symbols-outlined">refresh</span>
                  {loading ? 'Gerando...' : 'Gerar Posts'}
                </button>

                {error && (
                  <div className="p-3 bg-red-50 text-red-600 text-xs rounded-lg border border-red-100 flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm">error</span>
                    {error}
                  </div>
                )}
              </div>
            </div>

            {/* Captions/Hashtags Area (Moved here for better layout balance) */}
            <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-3xl border border-gray-200 dark:border-gray-700 flex flex-col gap-4">
              <h3 className="font-bold flex items-center gap-2 text-primary">
                <span className="material-symbols-outlined">edit_note</span>
                Legenda do Post
              </h3>
              <textarea
                className="w-full h-40 rounded-2xl border-gray-200 dark:border-gray-700 dark:bg-gray-900 text-sm focus:ring-primary"
                value={instaCaption || 'Aguardando geração...'}
                readOnly
              />
              <div className="flex flex-wrap gap-2">
                {hashtags.map((tag, i) => (
                  <span key={i} className="text-xs font-bold text-accent-lilac">{tag}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Preview Section */}
          <div className="space-y-6">
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center text-sm font-bold">
                <span>Post de Instagram</span>
                <span className="text-[10px] bg-primary/10 px-2 py-1 rounded text-primary">1080 x 1080</span>
              </div>
              <div className="aspect-square bg-white dark:bg-gray-900 rounded-3xl shadow-xl border dark:border-gray-800 relative overflow-hidden flex flex-col">
                <div className="h-full w-full absolute inset-0 bg-gradient-to-br from-primary/10 to-accent-lilac/20"></div>
                <div className="relative z-10 p-8 flex flex-col h-full justify-between">
                  <div className="bg-white/40 dark:bg-white/5 backdrop-blur-md p-6 rounded-2xl border border-white/20">
                    <p className="text-lg font-bold leading-tight">
                      {storyPhrase || "A história que você esperava finalmente chegou."}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="size-16 bg-white rounded shadow-md border-2 border-primary overflow-hidden">
                      <img src={bookCover} className="w-full h-full object-cover" alt="Capa" />
                    </div>
                    <div className="text-xs">
                      <p className="font-black text-primary uppercase">Novo Lançamento</p>
                      <p className="font-bold">Link na Bio</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SocialGenerator;
