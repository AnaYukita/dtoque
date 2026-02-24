
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getGlobalSales } from '../services/bookService';
import { supabase } from '../services/supabaseClient';

const AdminSales: React.FC = () => {
    const navigate = useNavigate();
    const [sales, setSales] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkAdmin = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user || user.email !== 'sofaixinhas@gmail.com') {
                navigate('/');
            }
        };
        checkAdmin();
    }, [navigate]);

    useEffect(() => {
        const fetchSales = async () => {
            setLoading(true);
            const data = await getGlobalSales();
            setSales(data);
            setLoading(false);
        };
        fetchSales();
    }, []);

    const totalRevenue = sales.reduce((acc, sale) => acc + (sale.books?.price || 0), 0);

    return (
        <div className="flex-1 bg-bg-light dark:bg-bg-dark p-8 md:p-12 overflow-y-auto">
            <div className="max-w-6xl mx-auto">
                <header className="flex items-center justify-between mb-12">
                    <div>
                        <Link to="/admin" className="text-primary font-bold text-sm flex items-center gap-1 mb-2 hover:underline">
                            <span className="material-symbols-outlined text-sm">arrow_back</span>
                            Voltar ao Painel
                        </Link>
                        <h1 className="text-4xl font-black text-brand-dark dark:text-white">Relatório de Vendas</h1>
                    </div>
                    <div className="bg-primary/10 border border-primary/20 text-primary px-8 py-4 rounded-3xl shadow-sm text-center min-w-[200px]">
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-80">Receita Total</p>
                        <p className="text-3xl font-black">R$ {totalRevenue.toFixed(2)}</p>
                    </div>
                </header>

                <div className="bg-white dark:bg-[#152a20] rounded-3xl border border-[#e5e7eb] dark:border-[#2d3a33] shadow-sm overflow-hidden">
                    <div className="px-8 py-6 border-b border-[#e5e7eb] dark:border-[#2d3a33] flex items-center justify-between bg-gray-50/50 dark:bg-[#1a2e24]">
                        <h2 className="font-bold text-lg">Histórico de Transações</h2>
                        <span className="bg-primary/20 text-primary px-3 py-1 rounded-full text-xs font-bold">{sales.length} Vendas</span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="text-[10px] uppercase tracking-widest font-black text-gray-400 bg-gray-100/30 dark:bg-[#1a2e24]">
                                    <th className="px-8 py-4">Data</th>
                                    <th className="px-8 py-4">Cliente</th>
                                    <th className="px-8 py-4">Livro</th>
                                    <th className="px-8 py-4 text-right">Valor</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {loading ? (
                                    <tr>
                                        <td colSpan={4} className="px-8 py-20 text-center">
                                            <span className="material-symbols-outlined animate-spin text-primary">cyclone</span>
                                        </td>
                                    </tr>
                                ) : sales.length > 0 ? (
                                    sales.map(sale => (
                                        <tr key={sale.id} className="hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors">
                                            <td className="px-8 py-4 text-xs font-medium text-gray-500">
                                                {new Date(sale.created_at).toLocaleDateString()}
                                            </td>
                                            <td className="px-8 py-4">
                                                <p className="text-sm font-bold text-brand-dark dark:text-white">{sale.profiles?.email}</p>
                                            </td>
                                            <td className="px-8 py-4">
                                                <p className="text-sm font-medium text-gray-600 dark:text-gray-300">{sale.books?.title}</p>
                                            </td>
                                            <td className="px-8 py-4 text-right">
                                                <span className="text-sm font-black text-primary">R$ {sale.books?.price?.toFixed(2)}</span>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={4} className="px-8 py-20 text-center text-gray-400 font-medium">Nenhuma venda registrada ainda.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminSales;
