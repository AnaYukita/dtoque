
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { maskCPF, maskPhone, unmask } from '../utils/maskUtils';

const Auth: React.FC = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [cpf, setCpf] = useState('');
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const navigate = useNavigate();

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            if (isLogin) {
                const { error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) throw error;
            } else {
                const { data, error } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            full_name: fullName,
                        }
                    }
                });
                if (error) throw error;

                // Salvar dados no perfil
                if (data.user) {
                    const { error: profileError } = await supabase
                        .from('profiles')
                        .upsert({
                            id: data.user.id,
                            full_name: fullName,
                            cpf: unmask(cpf),
                            phone: unmask(phone),
                            updated_at: new Date().toISOString()
                        });
                    if (profileError) console.error('Erro ao salvar perfil:', profileError);
                }
            }

            if (email === 'sofaixinhas@gmail.com') {
                navigate('/admin');
            } else {
                navigate('/');
            }
        } catch (err: any) {
            setError(err.message || 'Ocorreu um erro.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex-1 flex items-center justify-center p-6 bg-bg-light dark:bg-bg-dark">
            <div className="w-full max-w-md bg-white dark:bg-[#152a20] rounded-3xl p-10 border border-[#e5e7eb] dark:border-[#2d3a33] shadow-xl">
                <div className="flex flex-col items-center gap-4 mb-10">
                    <div className="size-12 bg-primary rounded-2xl flex items-center justify-center text-brand-dark">
                        <span className="material-symbols-outlined text-3xl font-bold">lock_open</span>
                    </div>
                    <h1 className="text-3xl font-black tracking-tight text-brand-dark dark:text-white">
                        {isLogin ? 'Bem-vindo de volta' : 'Crie sua conta'}
                    </h1>
                    <p className="text-[primary/70] dark:text-gray-400 text-center">
                        {isLogin ? 'Acesse seus e-books e progresso de leitura.' : 'Junte-se à revolução dos e-books com IA.'}
                    </p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-600 rounded-xl text-sm font-medium text-center">
                        {error}
                    </div>
                )}

                <form onSubmit={handleAuth} className="flex flex-col gap-5">
                    {!isLogin && (
                        <>
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-bold text-gray-700 dark:text-gray-300 ml-1">Nome Completo</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full h-12 px-4 rounded-xl border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary focus:border-transparent transition-all outline-none"
                                    placeholder="João Silva"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                />
                            </div>
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-bold text-gray-700 dark:text-gray-300 ml-1">CPF</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full h-12 px-4 rounded-xl border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary focus:border-transparent transition-all outline-none"
                                    placeholder="000.000.000-00"
                                    value={cpf}
                                    onChange={(e) => setCpf(maskCPF(e.target.value))}
                                />
                            </div>
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-bold text-gray-700 dark:text-gray-300 ml-1">Telefone</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full h-12 px-4 rounded-xl border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary focus:border-transparent transition-all outline-none"
                                    placeholder="(00) 00000-0000"
                                    value={phone}
                                    onChange={(e) => setPhone(maskPhone(e.target.value))}
                                />
                            </div>
                        </>
                    )}
                    <div className="flex flex-col gap-2">
                        <label className="text-sm font-bold text-gray-700 dark:text-gray-300 ml-1">E-mail</label>
                        <input
                            type="email"
                            required
                            className="w-full h-12 px-4 rounded-xl border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary focus:border-transparent transition-all outline-none"
                            placeholder="seu@email.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>
                    <div className="flex flex-col gap-2">
                        <label className="text-sm font-bold text-gray-700 dark:text-gray-300 ml-1">Senha</label>
                        <input
                            type="password"
                            required
                            className="w-full h-12 px-4 rounded-xl border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary focus:border-transparent transition-all outline-none"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-primary hover:bg-primary-dark text-brand-dark font-black py-4 rounded-xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:translate-y-0"
                    >
                        {loading ? 'Aguarde...' : isLogin ? 'Entrar' : 'Cadastrar'}
                    </button>
                </form>

                <div className="mt-8 text-center text-sm">
                    <p className="text-[primary/70] dark:text-gray-400">
                        {isLogin ? 'Não tem uma conta?' : 'Já possui uma conta?'}
                        <button
                            onClick={() => setIsLogin(!isLogin)}
                            className="ml-2 text-primary font-bold hover:underline"
                        >
                            {isLogin ? 'Cadastre-se agora' : 'Faça login'}
                        </button>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Auth;
