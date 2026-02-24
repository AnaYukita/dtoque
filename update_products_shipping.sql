-- Adicionar colunas de frete para produtos da boutique
ALTER TABLE products ADD COLUMN IF NOT EXISTS weight_g INTEGER;
ALTER TABLE products ADD COLUMN IF NOT EXISTS width_cm INTEGER;
ALTER TABLE products ADD COLUMN IF NOT EXISTS height_cm INTEGER;
ALTER TABLE products ADD COLUMN IF NOT EXISTS length_cm INTEGER;

-- Atualizar produtos existentes com valores padrão razoáveis
UPDATE products SET 
    weight_g = COALESCE(weight_g, 300),
    width_cm = COALESCE(width_cm, 20),
    height_cm = COALESCE(height_cm, 10),
    length_cm = COALESCE(length_cm, 20);