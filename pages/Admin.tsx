import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';

const Admin: React.FC = () => {
    const navigate = useNavigate();

    useEffect(() => {
        const checkAdmin = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user || user.email !== 'sofaixinhas@gmail.com') {
                navigate('/');
            }
        };
        checkAdmin();
    }, [navigate]);
    const tools = [
        {
            title: 'Escritor IA',
            description: 'Crie novos e-books do zero com a potência da inteligência artificial.',
            icon: 'edit_note',
            path: '/creator',
            color: 'bg-[#5a4ea3]',
            textColor: 'text-white'
        },
        {
            title: 'Gerenciar Boutique',
            description: 'Cadastre camisetas, canecas e outros produtos físicos da Lumina.',
            icon: 'shopping_bag',
            path: '/admin/products',
            color: 'bg-primary',
            textColor: 'text-brand-dark'
        },
        {
            title: 'Gerenciar Catálogo',
            description: 'Cadastre novos e-books, edite preços ou remova títulos da loja.',
            icon: 'library_add',
            path: '/admin/books',
            color: 'bg-[#152a20]',
            textColor: 'text-primary'
        },
        {
            title: 'Posts Diários',
            description: 'Gere carrosséis de 5 slides com mensagens divinas para hoje.',
            icon: 'calendar_month',
            path: '/daily-posts',
            color: 'bg-white',
            textColor: 'text-primary'
        },
        {
            title: 'Controle de Vendas',
            description: 'Visualize todas as compras realizadas e o histórico de receita.',
            icon: 'analytics',
            path: '/admin/sales',
            color: 'bg-accent-lilac',
            textColor: 'text-white'
        },
        {
            title: 'Gerenciar Categorias',
            description: 'Cadastre categorias personalizadas para a Loja como "Lembrancinhas".',
            icon: 'category',
            path: '/admin/categories',
            color: 'bg-orange-500',
            textColor: 'text-white'
        },
        {
            title: 'Gerenciar Banners',
            description: 'Configure os banners rotativos da tela inicial, cupons e avisos.',
            icon: 'view_carousel',
            path: '/admin/banners',
            color: 'bg-indigo-600',
            textColor: 'text-white'
        },
    ];

    return (
        <div className="flex-1 bg-bg-light dark:bg-bg-dark p-8 md:p-12">
            <div className="max-w-[1600px] mx-auto">
                <header className="mb-12">
                    <h1 className="text-4xl font-black tracking-tight text-brand-dark dark:text-white mb-2">
                        Painel Administrativo
                    </h1>
                    <p className="text-[primary/70] dark:text-gray-400 text-lg">
                        Gerencie suas ferramentas de criação e redes sociais em um só lugar.
                    </p>
                </header>

                <div className="grid md:grid-cols-2 gap-8">
                    {tools.map((tool) => (
                        <Link
                            key={tool.path}
                            to={tool.path}
                            className="group relative overflow-hidden bg-white dark:bg-[#152a20] rounded-3xl p-8 border border-[#e5e7eb] dark:border-[#2d3a33] shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                        >
                            <div className={`size-14 ${tool.color} rounded-2xl flex items-center justify-center ${tool.textColor} mb-6 transition-transform duration-300 group-hover:scale-110`}>
                                <span className="material-symbols-outlined text-3xl font-bold">{tool.icon}</span>
                            </div>
                            <h2 className="text-2xl font-bold text-brand-dark dark:text-white mb-3">
                                {tool.title}
                            </h2>
                            <p className="text-[primary/70] dark:text-gray-400 leading-relaxed mb-6">
                                {tool.description}
                            </p>
                            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-primary">
                                Acessar Ferramenta
                                <span className="material-symbols-outlined text-sm">arrow_forward</span>
                            </div>

                            {/* Subtle background decoration */}
                            <div className={`absolute -right-8 -bottom-8 size-40 ${tool.color} opacity-5 rounded-full blur-3xl group-hover:opacity-10 transition-opacity`}></div>
                        </Link>
                    ))}
                </div>

                <section className="mt-16 bg-white/50 dark:bg-[#1a2e24]/50 rounded-3xl p-8 border border-dashed border-[#dbe6e0] dark:border-gray-800">
                    <div className="flex flex-col items-center text-center py-8">
                        <div className="size-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-4 text-gray-400">
                            <span className="material-symbols-outlined text-3xl">add</span>
                        </div>
                        <h3 className="text-lg font-bold text-gray-400">Novas ferramentas em breve</h3>
                        <p className="text-sm text-gray-400 max-w-xs mt-2">
                            Estamos preparando mais utilitários de IA para potencializar sua experiência Lumina.
                        </p>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default Admin;
