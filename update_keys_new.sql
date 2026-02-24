-- Script para atualizar as 6 novas chaves de API Gemini (13/02)
-- Cada chave pertence a um e-mail/projeto diferente para maximizar a cota disponível

UPDATE app_settings
SET value = 'AIzaSyBXlcsqGp3TIFaZehXhbSwc_xbS_nrVZiI,AIzaSyDb4YtRauoOAxejUzvGw94dxyK0ofpLiKA,AIzaSyDaAmH-sx-ez0I3vfPR7_6oKGOJHrH4Ad8,AIzaSyC6Zk6z7Ru7BQ8-x-YfqVMqr5wrC5E-T2k,AIzaSyDsm2pICTyaT-wkUv8QQJ8xilLBsIoxEDs'
WHERE key = 'gemini_api_keys';

-- Caso não exista a entrada (segurança), este comando insere o valor inicial
INSERT INTO app_settings (key, value)
VALUES ('gemini_api_keys', 'AIzaSyBXlcsqGp3TIFaZehXhbSwc_xbS_nrVZiI,AIzaSyDb4YtRauoOAxejUzvGw94dxyK0ofpLiKA,AIzaSyDaAmH-sx-ez0I3vfPR7_6oKGOJHrH4Ad8,AIzaSyC6Zk6z7Ru7BQ8-x-YfqVMqr5wrC5E-T2k,AIzaSyDsm2pICTyaT-wkUv8QQJ8xilLBsIoxEDs')
ON CONFLICT (key) DO UPDATE SET value = 'AIzaSyBXlcsqGp3TIFaZehXhbSwc_xbS_nrVZiI,AIzaSyDb4YtRauoOAxejUzvGw94dxyK0ofpLiKA,AIzaSyDaAmH-sx-ez0I3vfPR7_6oKGOJHrH4Ad8,AIzaSyC6Zk6z7Ru7BQ8-x-YfqVMqr5wrC5E-T2k,AIzaSyDsm2pICTyaT-wkUv8QQJ8xilLBsIoxEDs';

-- Garante que o modelo padrão no banco é o 2.0-flash
UPDATE app_settings
SET value = 'gemini-2.0-flash'
WHERE key = 'gemini_model';
