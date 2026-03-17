import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { Loader2, Plus, Trash2, Save, MoveUp, MoveDown, Image as ImageIcon, Eye, Palette, CheckCircle2, Upload } from 'lucide-react';
import { compressImage } from '../utils/imageUtils';
import { uploadProductImage } from '../services/productService';

export interface HomeBanner {
    id: string;
    title: string;
    description: string;
    cta: string;
    link: string;
    image_url: string;
    bg_color: string;
    text_color: 'white' | 'dark';
    active: boolean;
}

const AdminBanners: React.FC = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState<string | null>(null);
    const [banners, setBanners] = useState<HomeBanner[]>([]);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    useEffect(() => {
        const checkAdmin = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user || user.email !== 'sofaixinhas@gmail.com') {
                navigate('/');
            }
        };
        checkAdmin();
        loadBanners();
    }, [navigate]);

    const loadBanners = async () => {
        try {
            const { data, error } = await supabase
                .from('app_settings')
                .select('value')
                .eq('key', 'home_banners')
                .single();

            if (error && error.code !== 'PGRST116') throw error;

            if (data?.value) {
                setBanners(JSON.parse(data.value));
            } else {
                setBanners([
                    {
                        id: crypto.randomUUID(),
                        title: "Especial Dia das Mães",
                        description: "Flores que aquecem o coração. Conheça nossos arranjos de velas artesanais feitos para emocionar.",
                        cta: "Ver Coleção",
                        link: "/boutique",
                        image_url: "https://images.unsplash.com/photo-1590734005177-3e4b7858f967?q=80&w=1200",
                        bg_color: "#FDF5E6",
                        text_color: 'dark',
                        active: true
                    },
                    {
                        id: crypto.randomUUID(),
                        title: "Mimo e Afeto",
                        description: "Use o cupom AFETO10 e ganhe 10% OFF + FRETE GRÁTIS em pedidos acima de R$ 150.",
                        cta: "Quero meu Mimo",
                        link: "/boutique",
                        image_url: "https://images.unsplash.com/photo-1602873214901-f67024278f00?q=80&w=1200",
                        bg_color: "#5a4ea3",
                        text_color: 'white',
                        active: true
                    }
                ]);
            }
        } catch (err) {
            console.error('Erro ao carregar banners:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const { error } = await supabase
                .from('app_settings')
                .upsert({ 
                    key: 'home_banners', 
                    value: JSON.stringify(banners) 
                }, { onConflict: 'key' });

            if (error) throw error;
            setMessage({ type: 'success', text: 'Banners salvos com sucesso!' });
            setTimeout(() => setMessage(null), 3000);
        } catch (err: any) {
            console.error('Erro ao salvar banners:', err);
            setMessage({ 
                type: 'error', 
                text: `Falha ao salvar: ${err.message || 'Tente novamente.'}` 
            });
        } finally {
            setSaving(false);
        }
    };

    const addBanner = () => {
        const newBanner: HomeBanner = {
            id: crypto.randomUUID(),
            title: "Novo Banner",
            description: "Escreva uma frase que encante seu cliente...",
            cta: "Saiba Mais",
            link: "/",
            image_url: "",
            bg_color: "#FDF5E6",
            text_color: 'dark',
            active: true
        };
        setBanners([...banners, newBanner]);
    };

    const removeBanner = (id: string) => {
        if (window.confirm('Deseja realmente excluir este banner?')) {
            setBanners(banners.filter(b => b.id !== id));
        }
    };

    const updateBanner = (id: string, updates: Partial<HomeBanner>) => {
        setBanners(banners.map(b => b.id === id ? { ...b, ...updates } : b));
    };

    const handleFileUpload = async (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(id);
        try {
            const compressedBlob = await compressImage(file);
            const publicUrl = await uploadProductImage(compressedBlob, file.name);
            updateBanner(id, { image_url: publicUrl });
        } catch (err) {
            console.error('Erro no upload:', err);
            alert('Falha ao subir imagem. Tente novamente.');
        } finally {
            setUploading(null);
        }
    };

    const moveBanner = (index: number, direction: 'up' | 'down') => {
        const newBanners = [...banners];
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= newBanners.length) return;
        
        [newBanners[index], newBanners[targetIndex]] = [newBanners[targetIndex], newBanners[index]];
        setBanners(newBanners);
    };

    if (loading) {
        return (
            <div className="flex-1 flex items-center justify-center bg-[#FAF9F6]">
                <Loader2 className="animate-spin size-12 text-[#5a4ea3]" />
            </div>
        );
    }

    return (
        <div className="flex-1 bg-[#FAF9F6] p-6 md:p-12 overflow-y-auto">
            <div className="max-w-[1200px] mx-auto">
                <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#5a4ea3]/10 pb-8">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <span className="bg-[#5a4ea3]/10 text-[#5a4ea3] p-2 rounded-xl">
                                <Palette size={24} />
                            </span>
                            <h1 className="text-4xl font-serif font-black text-[#2D2A26]">Design da Vitrine</h1>
                        </div>
                        <p className="text-[#2D2A26]/60 font-medium">
                            Personalize os banners da sua loja com a estética delicada da DToque.
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={addBanner}
                            className="bg-white text-[#5a4ea3] border-2 border-[#5a4ea3]/20 hover:border-[#5a4ea3] px-6 py-3 rounded-2xl font-bold transition-all flex items-center gap-2 shadow-sm"
                        >
                            <Plus size={20} /> Novo Slide
                        </button>
                        <button 
                            onClick={handleSave}
                            disabled={saving}
                            className="bg-[#5a4ea3] hover:bg-[#4a3e93] text-white px-8 py-3 rounded-2xl font-black transition-all flex items-center gap-2 shadow-xl shadow-[#5a4ea3]/20 disabled:opacity-50"
                        >
                            {saving ? <Loader2 className="animate-spin size-20" /> : <Save size={20} />}
                            Publicar Alterações
                        </button>
                    </div>
                </header>

                {message && (
                    <div className={`mb-8 p-4 rounded-2xl border flex items-center gap-3 animate-in zoom-in duration-300 ${
                        message.type === 'success' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'
                    }`}>
                        <CheckCircle2 size={24} />
                        <span className="font-bold">{message.text}</span>
                    </div>
                )}

                <div className="grid gap-12">
                    {banners.length === 0 && (
                        <div className="text-center py-24 bg-white rounded-[40px] border-2 border-dashed border-[#5a4ea3]/10">
                            <ImageIcon size={48} className="mx-auto mb-4 text-[#5a4ea3]/20" />
                            <p className="text-[#2D2A26]/40 font-serif italic text-xl">Sua vitrine está vazia. Comece criando um novo slide!</p>
                        </div>
                    )}
                    
                    {banners.map((banner, index) => (
                        <div key={banner.id} className="bg-white rounded-[40px] p-8 shadow-sm border border-[#5a4ea3]/5 flex flex-col lg:grid lg:grid-cols-[1.2fr,1fr] gap-10 items-start">
                            
                            {/* Editor Form */}
                            <div className="w-full space-y-6">
                                <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                                    <div className="flex items-center gap-4">
                                        <span className="size-8 bg-[#5a4ea3] text-white rounded-full flex items-center justify-center font-bold text-sm shadow-md">
                                            {index + 1}
                                        </span>
                                        <h3 className="font-black text-xs uppercase tracking-[0.2em] text-[#5a4ea3]">Configurações do Slide</h3>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <button onClick={() => moveBanner(index, 'up')} className="p-2 hover:bg-gray-50 rounded-lg transition-colors text-gray-400 hover:text-[#5a4ea3]"><MoveUp size={20}/></button>
                                        <button onClick={() => moveBanner(index, 'down')} className="p-2 hover:bg-gray-50 rounded-lg transition-colors text-gray-400 hover:text-[#5a4ea3]"><MoveDown size={20}/></button>
                                        <button onClick={() => removeBanner(banner.id)} className="p-2 hover:bg-red-50 rounded-lg transition-colors text-gray-400 hover:text-red-500 ml-2"><Trash2 size={20}/></button>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-[10px] uppercase font-black text-gray-400 tracking-wider ml-1">Título Encantador</label>
                                        <input 
                                            type="text" 
                                            value={banner.title} 
                                            onChange={(e) => updateBanner(banner.id, { title: e.target.value })}
                                            className="w-full bg-[#FAF9F6] border-2 border-transparent focus:border-[#5a4ea3]/20 rounded-2xl px-5 py-3 focus:ring-0 font-serif text-xl text-[#2D2A26] placeholder:italic"
                                            placeholder="Ex: Especial Dia das Mães"
                                        />
                                    </div>

                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-[10px] uppercase font-black text-gray-400 tracking-wider ml-1">Mensagem de Afeto</label>
                                        <textarea 
                                            value={banner.description} 
                                            onChange={(e) => updateBanner(banner.id, { description: e.target.value })}
                                            className="w-full bg-[#FAF9F6] border-2 border-transparent focus:border-[#5a4ea3]/20 rounded-2xl px-5 py-3 focus:ring-0 text-sm text-[#2D2A26]/70 leading-relaxed resize-none h-24"
                                            placeholder="Descreva o sentimento ou a oferta..."
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-[10px] uppercase font-black text-gray-400 tracking-wider ml-1">Texto do Botão</label>
                                            <input 
                                                type="text" 
                                                value={banner.cta} 
                                                onChange={(e) => updateBanner(banner.id, { cta: e.target.value })}
                                                className="w-full bg-[#FAF9F6] border-2 border-transparent focus:border-[#5a4ea3]/20 rounded-2xl px-5 py-2.5 text-sm font-bold"
                                            />
                                        </div>
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-[10px] uppercase font-black text-gray-400 tracking-wider ml-1">Link de Destino</label>
                                            <input 
                                                type="text" 
                                                value={banner.link} 
                                                onChange={(e) => updateBanner(banner.id, { link: e.target.value })}
                                                className="w-full bg-[#FAF9F6] border-2 border-transparent focus:border-[#5a4ea3]/20 rounded-2xl px-5 py-2.5 text-sm"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-[10px] uppercase font-black text-gray-400 tracking-wider ml-1">Cor do Fundo</label>
                                            <div className="flex items-center gap-3">
                                                <input 
                                                    type="color" 
                                                    value={banner.bg_color} 
                                                    onChange={(e) => updateBanner(banner.id, { bg_color: e.target.value })}
                                                    className="size-11 rounded-xl overflow-hidden cursor-pointer border-none p-0 bg-transparent ring-2 ring-gray-100"
                                                />
                                                <input 
                                                    type="text" 
                                                    value={banner.bg_color} 
                                                    onChange={(e) => updateBanner(banner.id, { bg_color: e.target.value })}
                                                    className="flex-1 bg-[#FAF9F6] border-none rounded-xl px-4 py-2 text-xs font-mono"
                                                />
                                            </div>
                                        </div>
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-[10px] uppercase font-black text-gray-400 tracking-wider ml-1">Cor do Texto</label>
                                            <div className="flex gap-2">
                                                <button 
                                                    onClick={() => updateBanner(banner.id, { text_color: 'dark' })}
                                                    className={`flex-1 py-2.5 rounded-xl border-2 text-[10px] font-black uppercase transition-all ${banner.text_color === 'dark' ? 'border-[#5a4ea3] bg-[#5a4ea3]/5 text-[#5a4ea3]' : 'border-gray-100 text-gray-400'}`}
                                                >Escuro</button>
                                                <button 
                                                    onClick={() => updateBanner(banner.id, { text_color: 'white' })}
                                                    className={`flex-1 py-2.5 rounded-xl border-2 text-[10px] font-black uppercase transition-all ${banner.text_color === 'white' ? 'border-[#5a4ea3] bg-[#5a4ea3]/5 text-[#5a4ea3]' : 'border-gray-100 text-gray-400'}`}
                                                >Claro</button>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1.5 text-white">
                                        <label className="text-[10px] uppercase font-black text-gray-400 tracking-wider ml-1">Imagem de Fundo</label>
                                        <div className="flex items-center gap-3">
                                            <div className="flex-1 flex items-center gap-3 bg-[#FAF9F6] rounded-2xl px-5 py-3 border-2 border-transparent focus-within:border-[#5a4ea3]/20 transition-all">
                                                <ImageIcon size={20} className="text-gray-300 shrink-0" />
                                                <input 
                                                    type="text" 
                                                    value={banner.image_url} 
                                                    onChange={(e) => updateBanner(banner.id, { image_url: e.target.value })}
                                                    placeholder="URL ou suba uma foto..."
                                                    className="w-full bg-transparent border-none p-0 text-sm focus:ring-0 italic text-[#2D2A26]"
                                                />
                                            </div>
                                            <label className="shrink-0 cursor-pointer bg-[#5a4ea3]/10 hover:bg-[#5a4ea3]/20 text-[#5a4ea3] p-3 rounded-2xl transition-all flex items-center gap-2">
                                                {uploading === banner.id ? <Loader2 size={20} className="animate-spin" /> : <Upload size={20} />}
                                                <input 
                                                    type="file" 
                                                    className="hidden" 
                                                    accept="image/*"
                                                    onChange={(e) => handleFileUpload(banner.id, e)}
                                                />
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Refined Preview */}
                            <div className="w-full sticky top-8">
                                <div className="flex items-center gap-2 mb-4">
                                    <Eye size={16} className="text-[#5a4ea3]" />
                                    <span className="text-[10px] uppercase font-black tracking-widest text-[#5a4ea3]">Visualização Real (Home)</span>
                                </div>
                                <div className="aspect-[16/8] rounded-[32px] overflow-hidden shadow-2xl relative flex items-center group">
                                    {/* Static Banner Mockup */}
                                    <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-105" style={{ backgroundColor: banner.bg_color }}>
                                        {banner.image_url && (
                                            <img src={banner.image_url} className="w-full h-full object-cover opacity-60 mix-blend-multiply" alt="" />
                                        )}
                                    </div>
                                    
                                    {/* Glass Overlay Logic */}
                                    <div className={`absolute inset-0 ${banner.text_color === 'white' ? 'bg-gradient-to-r from-black/60 via-black/20 to-transparent' : 'bg-gradient-to-r from-white/40 to-transparent'}`}></div>
                                    
                                    <div className="relative z-10 p-8 md:p-12 max-w-[80%] flex flex-col gap-4">
                                        <div className={`flex flex-col gap-1 ${banner.text_color === 'white' ? 'text-white' : 'text-[#2D2A26]'}`}>
                                            <span className="text-[10px] uppercase font-black tracking-[0.3em] opacity-80 mb-2">DToque Boutique</span>
                                            <h4 className="text-4xl font-serif font-black leading-tight drop-shadow-sm">
                                                {banner.title || 'Título do seu Slide'}
                                            </h4>
                                            <p className="text-sm font-medium opacity-80 line-clamp-2 max-w-sm italic">
                                                {banner.description || 'Sua mensagem aparecerá aqui de forma elegante.'}
                                            </p>
                                        </div>
                                        <button className={`w-fit px-8 py-3 rounded-2xl font-black text-sm transition-all shadow-lg active:scale-95 ${
                                            banner.text_color === 'white' ? 'bg-white text-[#5a4ea3] hover:bg-gray-100' : 'bg-[#5a4ea3] text-white hover:bg-[#4a3e93]'
                                        }`}>
                                            {banner.cta || 'Botão'}
                                        </button>
                                    </div>
                                    
                                    {/* Carousel Dots Mockup */}
                                    <div className="absolute bottom-6 left-12 flex gap-2">
                                        <div className="h-1.5 w-6 rounded-full bg-white shadow-sm"></div>
                                        <div className="h-1.5 w-1.5 rounded-full bg-white/40"></div>
                                        <div className="h-1.5 w-1.5 rounded-full bg-white/40"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default AdminBanners;
