-- Contas para demonstrar os dois perfis (ADMIN e USUARIO) sem precisar do Insomnia.
--
-- Como rodar:
--   1. Troque as duas senhas logo abaixo (8 a 72 caracteres, a mesma regra do app).
--   2. No Neon, abra o "SQL Editor", cole este arquivo inteiro e clique em "Run".
--   3. Não faça commit deste arquivo com as senhas preenchidas.
--
--   vhadmin@gmail.com   -> perfil ADMIN   (vê o Painel do administrador)
--   vhusuario@gmail.com -> perfil USUARIO (recebe 403 ao tentar abrir /admin)
--
-- Não existe rota na API pra virar ADMIN (de propósito), por isso o primeiro admin é criado direto no banco.
-- A senha é criptografada aqui mesmo com BCrypt (pgcrypto), igual a API faz no cadastro.
-- Pode rodar mais de uma vez: se a conta já existir, ela só recebe a senha e o perfil abaixo.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
  senha_admin   text := 'TROQUE_AQUI';
  senha_usuario text := 'TROQUE_AQUI';
BEGIN
  IF senha_admin = 'TROQUE_AQUI' OR senha_usuario = 'TROQUE_AQUI' THEN
    RAISE EXCEPTION 'Troque as duas senhas no começo do script antes de rodar.';
  END IF;
  IF length(senha_admin) NOT BETWEEN 8 AND 72 OR length(senha_usuario) NOT BETWEEN 8 AND 72 THEN
    RAISE EXCEPTION 'As senhas precisam ter entre 8 e 72 caracteres.';
  END IF;

  INSERT INTO tb_usuario (id, nome, email, senha, ativo, perfil)
  VALUES
    (gen_random_uuid()::text, 'VH Admin',   'vhadmin@gmail.com',   crypt(senha_admin,   gen_salt('bf', 10)), true, 'ADMIN'),
    (gen_random_uuid()::text, 'VH Usuário', 'vhusuario@gmail.com', crypt(senha_usuario, gen_salt('bf', 10)), true, 'USUARIO')
  ON CONFLICT (email) DO UPDATE
    SET senha  = EXCLUDED.senha,
        perfil = EXCLUDED.perfil,
        ativo  = true,
        credenciais_alteradas_em = now() AT TIME ZONE 'America/Sao_Paulo';  -- derruba sessões antigas (mesmo fuso da API)
END $$;

-- confere o resultado
SELECT nome, email, perfil, ativo
FROM tb_usuario
WHERE email IN ('vhadmin@gmail.com', 'vhusuario@gmail.com');
