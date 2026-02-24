-- Corrigir o nome do modelo Gemini na tabela de configurações
-- Definido como 'gemini-2.0-flash' (working with v1/v1beta)
UPDATE app_settings
SET value = 'gemini-2.0-flash'
WHERE key = 'gemini_model';

-- Caso não exista a chave, insere com o valor correto
INSERT INTO app_settings (key, value)
VALUES ('gemini_model', 'gemini-2.0-flash')
ON CONFLICT (key) DO UPDATE SET value = 'gemini-2.0-flash';




