import React, { useState, useEffect } from 'react';
import { updateProfile } from '../services/profileService';
import { saveShippingAddress, getShippingAddress } from '../services/shippingService';
import { maskCPF, maskPhone, maskCEP, unmask } from '../utils/maskUtils';
import { supabase } from '../services/supabaseClient';

interface CompleteRegistrationFormProps {
    onSuccess: () => void;
    initialData?: any;
    initialAddress?: any;
}

const CompleteRegistrationForm: React.FC<CompleteRegistrationFormProps> = ({ onSuccess, initialData, initialAddress }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [searchingCep, setSearchingCep] = useState(false);

    const [formData, setFormData] = useState({
        full_name: initialData?.full_name || '',
        cpf: initialData?.cpf ? maskCPF(initialData.cpf) : '',
        phone: initialData?.phone ? maskPhone(initialData.phone) : '',
    });

    const [addressData, setAddressData] = useState({
        zip_code: initialAddress?.zip_code ? maskCEP(initialAddress.zip_code) : '',
        street: initialAddress?.street || '',
        number: initialAddress?.number || '',
        complement: initialAddress?.complement || '',
        neighborhood: initialAddress?.neighborhood || '',
        city: initialAddress?.city || '',
        state: initialAddress?.state || '',
    });

    useEffect(() => {
        if (initialData) {
            setFormData({
                full_name: initialData.full_name || '',
                cpf: initialData.cpf ? maskCPF(initialData.cpf) : '',
                phone: initialData.phone ? maskPhone(initialData.phone) : '',
            });
        }
    }, [initialData]);

    useEffect(() => {
        if (initialAddress) {
            setAddressData({
                zip_code: initialAddress.zip_code ? maskCEP(initialAddress.zip_code) : '',
                street: initialAddress.street || '',
                number: initialAddress.number || '',
                complement: initialAddress.complement || '',
                neighborhood: initialAddress.neighborhood || '',
                city: initialAddress.city || '',
                state: initialAddress.state || '',
            });
        }
    }, [initialAddress]);

    const fetchAddress = async (zip: string) => {
        setSearchingCep(true);
        try {
            const response = await fetch(`https://viacep.com.br/ws/${zip}/json/`);
            const data = await response.json();
            if (!data.erro) {
                setAddressData(prev => ({
                    ...prev,
                    street: data.logradouro,
                    neighborhood: data.bairro,
                    city: data.localidade,
                    state: data.uf
                }));
            }
        } catch (err) {
            console.error('Erro ao buscar CEP:', err);
        } finally {
            setSearchingCep(false);
        }
    };

    useEffect(() => {
        const zip = unmask(addressData.zip_code);
        if (zip.length === 8) {
            fetchAddress(zip);
        }
    }, [addressData.zip_code]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            // Reforçar verificação da sessão para evitar "usuário não autenticado"
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                throw new Error('Sua sessão expirou. Por favor, faça login novamente.');
            }

            await updateProfile({
                full_name: formData.full_name,
                cpf: unmask(formData.cpf),
                phone: unmask(formData.phone),
            });

            await saveShippingAddress({
                ...addressData,
                zip_code: unmask(addressData.zip_code)
            });

            onSuccess();
        } catch (err: any) {
            setError(err.message || 'Ocorreu um erro ao salvar os dados.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Nome Completo</label>
                    <input
                        type="text"
                        required
                        className="h-12 px-4 rounded-xl border border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary outline-none"
                        value={formData.full_name}
                        onChange={e => setFormData({ ...formData, full_name: e.target.value })}
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">CPF</label>
                    <input
                        type="text"
                        required
                        placeholder="000.000.000-00"
                        className="h-12 px-4 rounded-xl border border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary outline-none"
                        value={formData.cpf}
                        onChange={e => setFormData({ ...formData, cpf: maskCPF(e.target.value) })}
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Telefone</label>
                    <input
                        type="text"
                        required
                        placeholder="(00) 00000-0000"
                        className="h-12 px-4 rounded-xl border border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary outline-none"
                        value={formData.phone}
                        onChange={e => setFormData({ ...formData, phone: maskPhone(e.target.value) })}
                    />
                </div>
            </div>

            <hr className="border-[#e5e7eb] dark:border-[#2d3a33]" />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">CEP</label>
                    <div className="relative">
                        <input
                            type="text"
                            required
                            placeholder="00000-000"
                            className={`h-12 px-4 w-full rounded-xl border border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary outline-none ${searchingCep ? 'opacity-50' : ''}`}
                            value={addressData.zip_code}
                            onChange={e => setAddressData({ ...addressData, zip_code: maskCEP(e.target.value) })}
                        />
                        {searchingCep && (
                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                <span className="material-symbols-outlined animate-spin text-primary text-sm">cyclone</span>
                            </div>
                        )}
                    </div>
                </div>
                <div className="md:col-span-2 flex flex-col gap-2">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Logradouro (Rua/Avenida)</label>
                    <input
                        type="text"
                        required
                        className="h-12 px-4 rounded-xl border border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary outline-none"
                        value={addressData.street}
                        onChange={e => setAddressData({ ...addressData, street: e.target.value })}
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Número</label>
                    <input
                        type="text"
                        required
                        className="h-12 px-4 rounded-xl border border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary outline-none"
                        value={addressData.number}
                        onChange={e => setAddressData({ ...addressData, number: e.target.value })}
                    />
                </div>
                <div className="md:col-span-2 flex flex-col gap-2">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Complemento</label>
                    <input
                        type="text"
                        className="h-12 px-4 rounded-xl border border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary outline-none"
                        value={addressData.complement}
                        onChange={e => setAddressData({ ...addressData, complement: e.target.value })}
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Bairro</label>
                    <input
                        type="text"
                        required
                        className="h-12 px-4 rounded-xl border border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary outline-none"
                        value={addressData.neighborhood}
                        onChange={e => setAddressData({ ...addressData, neighborhood: e.target.value })}
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Cidade</label>
                    <input
                        type="text"
                        required
                        className="h-12 px-4 rounded-xl border border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary outline-none"
                        value={addressData.city}
                        onChange={e => setAddressData({ ...addressData, city: e.target.value })}
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Estado (UF)</label>
                    <input
                        type="text"
                        required
                        maxLength={2}
                        className="h-12 px-4 rounded-xl border border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary outline-none"
                        value={addressData.state}
                        onChange={e => setAddressData({ ...addressData, state: e.target.value.toUpperCase() })}
                    />
                </div>
            </div>

            {error && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-600 rounded-xl text-sm font-medium text-center">
                    {error}
                </div>
            )}

            <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary-dark text-brand-dark font-black py-4 rounded-xl shadow-lg hover:shadow-xl transition-all disabled:opacity-50 mt-4"
            >
                {loading ? 'Salvando...' : 'Salvar Cadastro'}
            </button>
        </form>
    );
};

export default CompleteRegistrationForm;
