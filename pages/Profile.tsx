
import React, { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { getProfile, updateProfile } from '../services/profileService';
import { getLibraryBooks } from '../services/purchaseService';
import { getShippingAddress } from '../services/shippingService';
import CompleteRegistrationForm from '../components/CompleteRegistrationForm';

const Profile: React.FC = () => {
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [address, setAddress] = useState<any>(null);
    const [bookCount, setBookCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        setUser(user);

        if (user) {
            const prof = await getProfile();
            setProfile(prof);
            const addr = await getShippingAddress();
            setAddress(addr);
            const books = await getLibraryBooks();
            setBookCount(books.length);
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchData();
    }, []);

    const isProfileIncomplete = !profile?.full_name || !profile?.cpf;

    if (loading) {
        return (
            <div className="flex-1 flex items-center justify-center bg-bg-light dark:bg-bg-dark">
                <span className="material-symbols-outlined animate-spin text-4xl text-primary">cyclone</span>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center gap-6 bg-bg-light dark:bg-bg-dark">
                <div className="size-20 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined text-4xl">person</span>
                </div>
                <h1 className="text-2xl font-black text-brand-dark dark:text-white">Acesse sua conta</h1>
                <p className="text-primary/70 max-w-sm">Você precisa estar logado para visualizar seu perfil e estatísticas.</p>
                <a href="/auth" className="bg-primary text-brand-dark px-8 py-3 rounded-xl font-bold shadow-lg hover:shadow-xl transition-all">Entrar agora</a>
            </div>
        );
    }

    return (
        <div className="flex-1 bg-bg-light dark:bg-bg-dark p-8 md:p-12 overflow-y-auto">
            <div className="max-w-4xl mx-auto">
                <header className="flex flex-col md:flex-row items-center gap-8 mb-12">
                    <div className="relative group">
                        <div className="size-32 rounded-full bg-primary/10 flex items-center justify-center border-4 border-white dark:border-[#1a2e24] shadow-xl overflow-hidden">
                            <span className="material-symbols-outlined text-8xl text-primary fill-icon">account_circle</span>
                        </div>
                        <button
                            onClick={() => setIsEditing(true)}
                            className="absolute bottom-0 right-0 bg-primary text-brand-dark p-2 rounded-xl shadow-lg hover:scale-110 transition-transform z-10"
                        >
                            <span className="material-symbols-outlined text-sm">edit</span>
                        </button>
                    </div>
                    <div className="flex flex-col items-center md:items-start text-center md:text-left flex-1">
                        <h1 className="text-3xl font-black text-brand-dark dark:text-white mb-2">{profile?.full_name || user.email?.split('@')[0]}</h1>
                        <p className="text-primary/70 dark:text-gray-400 font-medium mb-4">{user.email}</p>
                        <div className="flex flex-wrap gap-2">
                            <span className="bg-accent-lilac/20 text-[#5a4ea3] px-4 py-1.5 rounded-full text-xs font-bold border border-accent-lilac/30">Membro Premium</span>
                            {isProfileIncomplete && (
                                <span className="bg-red-500/10 text-red-600 px-4 py-1.5 rounded-full text-xs font-bold border border-red-500/20">Cadastro Incompleto</span>
                            )}
                        </div>
                    </div>
                </header>

                {isEditing ? (
                    <section className="bg-white dark:bg-[#152a20] rounded-3xl border border-[#e5e7eb] dark:border-[#2d3a33] shadow-sm p-8 mb-12 animate-in fade-in slide-in-from-top-4 duration-500">
                        <div className="flex items-center justify-between mb-8">
                            <h2 className="text-xl font-bold text-brand-dark dark:text-white flex items-center gap-2">
                                <span className="material-symbols-outlined">badge</span>
                                Completar Cadastro
                            </h2>
                            <button onClick={() => setIsEditing(false)} className="text-sm font-bold text-primary hover:text-red-500 transition-colors">Cancelar</button>
                        </div>
                        <CompleteRegistrationForm
                            initialData={profile}
                            initialAddress={address}
                            onSuccess={() => {
                                setIsEditing(false);
                                fetchData();
                            }}
                        />
                    </section>
                ) : (
                    <>
                        {isProfileIncomplete && (
                            <section className="bg-primary/5 dark:bg-primary/10 border border-primary/20 rounded-3xl p-8 mb-12 flex flex-col md:flex-row items-center justify-between gap-6">
                                <div className="flex items-center gap-5">
                                    <div className="size-14 bg-primary text-brand-dark rounded-2xl flex items-center justify-center shadow-lg">
                                        <span className="material-symbols-outlined text-3xl">task_alt</span>
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-black text-brand-dark dark:text-white">Seu cadastro está incompleto</h2>
                                        <p className="text-sm text-primary/70">Complete seus dados para agilizar suas compras e envios.</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsEditing(true)}
                                    className="bg-primary hover:bg-primary-dark text-brand-dark font-black px-8 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all shrink-0"
                                >
                                    Completar Agora
                                </button>
                            </section>
                        )}
                    </>
                )}

                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
                    <div className="bg-white dark:bg-[#152a20] p-6 rounded-3xl border border-[#e5e7eb] dark:border-[#2d3a33] shadow-sm flex flex-col gap-4">
                        <div className="flex items-center gap-3 text-[#fbbf24]">
                            <span className="material-symbols-outlined fill-icon text-3xl">local_fire_department</span>
                            <span className="text-sm font-bold uppercase tracking-wider opacity-60">Sequência</span>
                        </div>
                        <div className="flex items-end gap-2">
                            <span className="text-4xl font-black text-brand-dark dark:text-white">{profile?.streak || 0}</span>
                            <span className="text-sm font-bold text-primary/70 mb-1">Días</span>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-[#152a20] p-6 rounded-3xl border border-[#e5e7eb] dark:border-[#2d3a33] shadow-sm flex flex-col gap-4">
                        <div className="flex items-center gap-3 text-primary">
                            <span className="material-symbols-outlined text-3xl">menu_book</span>
                            <span className="text-sm font-bold uppercase tracking-wider opacity-60">Livros</span>
                        </div>
                        <div className="flex items-end gap-2">
                            <span className="text-4xl font-black text-brand-dark dark:text-white">{bookCount}</span>
                            <span className="text-sm font-bold text-primary/70 mb-1">Coleção</span>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-[#152a20] p-6 rounded-3xl border border-[#e5e7eb] dark:border-[#2d3a33] shadow-sm flex flex-col gap-4">
                        <div className="flex items-center gap-3 text-accent-lilac">
                            <span className="material-symbols-outlined text-3xl">auto_stories</span>
                            <span className="text-sm font-bold uppercase tracking-wider opacity-60">Páginas</span>
                        </div>
                        <div className="flex items-end gap-2">
                            <span className="text-4xl font-black text-brand-dark dark:text-white">{profile?.pages_today || 0}</span>
                            <span className="text-sm font-bold text-primary/70 mb-1">Hoje</span>
                        </div>
                    </div>

                    <a
                        href="/#/my-orders"
                        className="bg-gradient-to-br from-primary to-secondary p-6 rounded-3xl shadow-lg hover:shadow-xl transition-all flex flex-col gap-4 group cursor-pointer"
                    >
                        <div className="flex items-center gap-3 text-white">
                            <span className="material-symbols-outlined text-3xl">package_2</span>
                            <span className="text-sm font-bold uppercase tracking-wider">Pedidos</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-2xl font-black text-white">Ver Meus Pedidos</span>
                            <span className="material-symbols-outlined text-white group-hover:translate-x-1 transition-transform">arrow_forward</span>
                        </div>
                    </a>
                </div>

                <section className="bg-white dark:bg-[#152a20] rounded-3xl border border-[#e5e7eb] dark:border-[#2d3a33] shadow-sm overflow-hidden">
                    <div className="px-8 py-6 border-b border-[#e5e7eb] dark:border-[#2d3a33] flex items-center justify-between bg-gray-50/50 dark:bg-[#1a2e24]">
                        <h2 className="font-bold text-lg text-brand-dark dark:text-white">Atividade Recente</h2>
                        <button className="text-xs font-bold text-primary uppercase hover:underline tracking-widest">Ver tudo</button>
                    </div>
                    <div className="p-8">
                        <div className="flex flex-col gap-6">
                            <div className="flex gap-4 items-center">
                                <div className="size-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                                    <span className="material-symbols-outlined">shopping_bag</span>
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-bold text-brand-dark dark:text-white">Nova aquisição</p>
                                    <p className="text-xs text-primary/70">Você adicionou 2 livros à sua biblioteca</p>
                                </div>
                                <span className="text-[10px] font-bold text-gray-400 uppercase">Hoje</span>
                            </div>
                            <div className="flex gap-4 items-center">
                                <div className="size-12 rounded-xl bg-accent-lilac/10 flex items-center justify-center text-accent-lilac">
                                    <span className="material-symbols-outlined">bolt</span>
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-bold text-brand-dark dark:text-white">Meta diária batida!</p>
                                    <p className="text-xs text-primary/70">Você leu mais de 30 páginas hoje</p>
                                </div>
                                <span className="text-[10px] font-bold text-gray-400 uppercase">Ontem</span>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default Profile;
