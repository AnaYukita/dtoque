-- Adiciona colunas para o Autopilot na tabela profiles
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS autopilot_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS autopilot_last_run TEXT,
ADD COLUMN IF NOT EXISTS autopilot_format TEXT DEFAULT 'feed',
ADD COLUMN IF NOT EXISTS instagram_access_token TEXT,
ADD COLUMN IF NOT EXISTS instagram_account_id TEXT;

-- Cria tabela de histórico se não existir
CREATE TABLE IF NOT EXISTS marketing_carousels (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id),
    theme TEXT,
    slides JSONB,
    caption TEXT,
    hashtags TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Ativa o RLS (Segurança) mas permite inserção pela Edge Function (service_role)
ALTER TABLE marketing_carousels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own carousels" 
ON marketing_carousels FOR SELECT 
USING (auth.uid() = user_id);
