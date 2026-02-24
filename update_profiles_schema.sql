-- Adicionar colunas de nome completo e CPF à tabela de perfis
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS full_name TEXT,
ADD COLUMN IF NOT EXISTS cpf TEXT,
ADD COLUMN IF NOT EXISTS phone TEXT;

-- Garantir que as políticas de RLS permitam a atualização desses campos
-- (Geralmente as políticas existentes para 'UPDATE' já cobrem todos os campos, 
-- mas é bom revisar se houver restrições específicas).
