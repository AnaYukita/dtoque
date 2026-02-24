-- Atualizar as chaves de API Gemini no banco de dados
-- Substitua as chaves abaixo pelas suas chaves separadas por vírgula em uma única string
UPDATE app_settings
SET value = 'AIzaSyB3iGqnFg5doWEvOunydAFh9Sgkp_rAQb8,AIzaSyAC4NBrvSwMJTwJRbcCLE4VPX4KIg7j_QQ,AIzaSyCEOIExBoV4CxdV2-XJZH2I2JZjrGutgp0,AIzaSyCjfNFnKoOkUN_eliQ4VNTTgpJtKjgmsg,AIzaSyCy09KHdRL2hAnW6_oJZXnC7xc1XqMQrb'
WHERE key = 'gemini_api_keys';

-- Caso não exista, insere os valores
INSERT INTO app_settings (key, value)
VALUES ('gemini_api_keys', 'AIzaSyB3iGqnFg5doWEvOunydAFh9Sgkp_rAQb8,AIzaSyAC4NBrvSwMJTwJRbcCLE4VPX4KIg7j_QQ,AIzaSyCEOIExBoV4CxdV2-XJZH2I2JZjrGutgp0,AIzaSyCjfNFnKoOkUN_eliQ4VNTTgpJtKjgmsg,AIzaSyCy09KHdRL2hAnW6_oJZXnC7xc1XqMQrb')
ON CONFLICT (key) DO UPDATE SET value = 'AIzaSyB3iGqnFg5doWEvOunydAFh9Sgkp_rAQb8,AIzaSyAC4NBrvSwMJTwJRbcCLE4VPX4KIg7j_QQ,AIzaSyCEOIExBoV4CxdV2-XJZH2I2JZjrGutgp0,AIzaSyCjfNFnKoOkUN_eliQ4VNTTgpJtKjgmsg,AIzaSyCy09KHdRL2hAnW6_oJZXnC7xc1XqMQrb';
