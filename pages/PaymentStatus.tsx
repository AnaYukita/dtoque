
import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';

const PaymentStatus: React.FC = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [status, setStatus] = useState<'loading' | 'success' | 'failure' | 'pending'>('loading');

    const paymentId = searchParams.get('payment_id');
    const statusParam = searchParams.get('status');

    useEffect(() => {
        const processPayment = async () => {
            if (statusParam === 'approved') {
                setStatus('success');
                // The actual delivery of books should ideally be handled by a Supabase Webhook 
                // listening to Mercado Pago notifications to ensure reliability even if the user 
                // closes the browser. However, we show success here.
            } else if (statusParam === 'pending' || statusParam === 'in_process') {
                setStatus('pending');
            } else {
                setStatus('failure');
            }
        };

        processPayment();
    }, [statusParam, paymentId]);

    return (
        <div className="flex-1 bg-bg-light dark:bg-bg-dark flex items-center justify-center p-6">
            <div className="w-full max-w-md bg-white dark:bg-[#152a20] rounded-3xl p-10 border border-[#e5e7eb] dark:border-[#2d3a33] shadow-xl text-center">
                {status === 'loading' && (
                    <div className="flex flex-col items-center gap-4">
                        <span className="material-symbols-outlined animate-spin text-5xl text-primary">cyclone</span>
                        <h1 className="text-2xl font-black text-brand-dark dark:text-white">Verificando pagamento...</h1>
                    </div>
                )}

                {status === 'success' && (
                    <div className="flex flex-col items-center gap-6 animate-in fade-in zoom-in duration-500">
                        <div className="size-20 bg-primary/10 text-primary rounded-full flex items-center justify-center">
                            <span className="material-symbols-outlined text-5xl font-bold">check_circle</span>
                        </div>
                        <h1 className="text-3xl font-black text-brand-dark dark:text-white">Pagamento Aprovado!</h1>
                        <p className="text-[primary/70] dark:text-gray-400">
                            Parabéns! Seus novos e-books já foram adicionados à sua biblioteca.
                        </p>
                        <div className="flex flex-col w-full gap-3 pt-4">
                            <Link to="/library" className="w-full bg-primary text-brand-dark font-black py-4 rounded-xl shadow-lg hover:shadow-xl transition-all">
                                Ir para Minha Biblioteca
                            </Link>
                            <Link to="/" className="w-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-bold py-4 rounded-xl transition-all">
                                Continuar Comprando
                            </Link>
                        </div>
                    </div>
                )}

                {status === 'pending' && (
                    <div className="flex flex-col items-center gap-6">
                        <div className="size-20 bg-yellow-500/10 text-yellow-500 rounded-full flex items-center justify-center">
                            <span className="material-symbols-outlined text-5xl font-bold">pending</span>
                        </div>
                        <h1 className="text-3xl font-black text-brand-dark dark:text-white">Pagamento Pendente</h1>
                        <p className="text-[primary/70] dark:text-gray-400">
                            Seu pagamento está sendo processado. Assim que for aprovado, os livros aparecerão na sua biblioteca.
                        </p>
                        <Link to="/library" className="w-full bg-primary text-brand-dark font-black py-4 rounded-xl shadow-lg mt-4">
                            Ver Biblioteca
                        </Link>
                    </div>
                )}

                {status === 'failure' && (
                    <div className="flex flex-col items-center gap-6">
                        <div className="size-20 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center">
                            <span className="material-symbols-outlined text-5xl font-bold">error</span>
                        </div>
                        <h1 className="text-3xl font-black text-brand-dark dark:text-white">Ops! Algo deu errado.</h1>
                        <p className="text-[primary/70] dark:text-gray-400">
                            Não conseguimos processar seu pagamento. Por favor, tente novamente ou use outro método.
                        </p>
                        <button onClick={() => navigate(-1)} className="w-full bg-primary text-brand-dark font-black py-4 rounded-xl shadow-lg mt-4">
                            Tentar Novamente
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default PaymentStatus;
