DO $$
BEGIN
    -- Adicionar coluna updated_at se não existir
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='shipping_addresses' AND column_name='updated_at') THEN
        ALTER TABLE shipping_addresses ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now());
    END IF;

    -- Adicionar restrição única no user_id se não existir
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shipping_addresses_user_id_key') THEN
        ALTER TABLE shipping_addresses ADD CONSTRAINT shipping_addresses_user_id_key UNIQUE (user_id);
    END IF;
END $$;
