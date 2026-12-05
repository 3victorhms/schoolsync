CREATE TABLE "tb_usuario" (
  "id" varchar(255) PRIMARY KEY,
  "nome" varchar(150) NOT NULL,
  "email" varchar(200) UNIQUE NOT NULL,
  "senha" varchar(255) NOT NULL,
  "foto" text,
  "ativo" boolean NOT NULL DEFAULT true,
  "perfil" varchar(20) NOT NULL DEFAULT 'USUARIO',
  "credenciais_alteradas_em" timestamp,
  "google_id" varchar(64) UNIQUE
);

CREATE TABLE "tb_sala" (
  "id" varchar(255) PRIMARY KEY,
  "nome" varchar(150) NOT NULL,
  "codigo_convite" varchar(6) UNIQUE NOT NULL,
  "tipo_periodo" varchar(20) NOT NULL,
  "id_lider" varchar(255) NOT NULL
);

CREATE TABLE "tb_membros" (
  "id" varchar(255) PRIMARY KEY,
  "id_sala" varchar(255) NOT NULL,
  "id_usuario" varchar(255) NOT NULL,
  "data_entrada" timestamp NOT NULL
);

CREATE TABLE "tb_materia" (
  "id" varchar(255) PRIMARY KEY,
  "nome" varchar(100) NOT NULL,
  "id_sala" varchar(255) NOT NULL
);

CREATE TABLE "tb_periodo" (
  "id" varchar(255) PRIMARY KEY,
  "ordem" integer NOT NULL,
  "data_inicio" date NOT NULL,
  "data_fim" date NOT NULL,
  "pontuacao_maxima" double precision NOT NULL,
  "id_sala" varchar(255) NOT NULL
);

CREATE TABLE "tb_atividade" (
  "id" varchar(255) PRIMARY KEY,
  "titulo" varchar(150) NOT NULL,
  "descricao" varchar(1000),
  "data_entrega" date NOT NULL,
  "valor" double precision NOT NULL,
  "id_materia" varchar(255) NOT NULL,
  "id_periodo" varchar(255) NOT NULL,
  "id_sala" varchar(255) NOT NULL,
  "criada_por" varchar(255) NOT NULL
);

CREATE TABLE "tb_caderno" (
  "id" varchar(255) PRIMARY KEY,
  "id_atividade" varchar(255) NOT NULL,
  "id_usuario" varchar(255) NOT NULL,
  "status" varchar(20) NOT NULL,
  "data_adicionado" timestamp NOT NULL
);

CREATE TABLE "tb_comentario" (
  "id" varchar(255) PRIMARY KEY,
  "texto" varchar(1000) NOT NULL,
  "data_criacao" timestamp NOT NULL,
  "id_atividade" varchar(255) NOT NULL,
  "id_usuario" varchar(255) NOT NULL,
  "id_comentario_pai" varchar(255)
);

CREATE TABLE "tb_grupo" (
  "id" varchar(255) PRIMARY KEY,
  "nome" varchar(150) NOT NULL,
  "codigo_convite" varchar(6) UNIQUE NOT NULL,
  "id_sala" varchar(255) NOT NULL,
  "id_criador" varchar(255) NOT NULL
);

CREATE TABLE "tb_grupo_membro" (
  "id" varchar(255) PRIMARY KEY,
  "id_grupo" varchar(255) NOT NULL,
  "id_usuario" varchar(255) NOT NULL,
  "data_entrada" timestamp NOT NULL
);

CREATE TABLE "tb_tarefa" (
  "id" varchar(255) PRIMARY KEY,
  "titulo" varchar(150) NOT NULL,
  "status" varchar(20) NOT NULL,
  "data_criacao" timestamp NOT NULL,
  "prazo" date,
  "id_grupo" varchar(255) NOT NULL,
  "id_atividade" varchar(255) NOT NULL,
  "id_usuario_atribuido" varchar(255) NOT NULL,
  "id_criador" varchar(255) NOT NULL
);

CREATE TABLE "tb_nota" (
  "id" varchar(255) PRIMARY KEY,
  "id_usuario" varchar(255) NOT NULL,
  "id_sala" varchar(255) NOT NULL,
  "id_materia" varchar(255) NOT NULL,
  "id_periodo" varchar(255) NOT NULL,
  "id_atividade" varchar(255),
  "descricao" varchar(150),
  "valor_obtido" double precision NOT NULL,
  "valor_maximo" double precision NOT NULL,
  "data" date NOT NULL,
  "data_registro" timestamp NOT NULL
);

CREATE TABLE "tb_notificacao" (
  "id" varchar(255) PRIMARY KEY,
  "tipo" varchar(30) NOT NULL,
  "titulo" varchar(150) NOT NULL,
  "mensagem" varchar(500) NOT NULL,
  "lido" boolean NOT NULL,
  "horario" timestamp NOT NULL,
  "target_id" varchar(64),
  "id_usuario" varchar(255) NOT NULL
);

CREATE TABLE "tb_notificacao_configuracao" (
  "id" varchar(255) PRIMARY KEY,
  "id_usuario" varchar(255) UNIQUE NOT NULL,
  "no_aplicativo" boolean NOT NULL,
  "push" boolean NOT NULL,
  "lembrete_dias" integer NOT NULL
);

CREATE TABLE "tb_dispositivo_push" (
  "id" varchar(255) PRIMARY KEY,
  "usuario_id" varchar(255) NOT NULL,
  "token" varchar(512) UNIQUE NOT NULL,
  "plataforma" varchar(20) NOT NULL,
  "atualizado_em" timestamp NOT NULL
);

CREATE TABLE "tb_codigo_recuperacao_senha" (
  "id" varchar(255) PRIMARY KEY,
  "usuario_id" varchar(255) NOT NULL,
  "codigo_hash" varchar(100) NOT NULL,
  "criado_em" timestamp NOT NULL,
  "expira_em" timestamp NOT NULL,
  "tentativas" integer NOT NULL
);

CREATE TABLE "tb_configuracao_sistema" (
  "id" varchar(20) PRIMARY KEY,
  "manutencao" boolean NOT NULL,
  "mensagem" varchar(300),
  "previsao" varchar(60),
  "alterado_em" timestamp,
  "alterado_por" varchar(150)
);

CREATE UNIQUE INDEX ON "tb_membros" ("id_sala", "id_usuario");

CREATE UNIQUE INDEX ON "tb_caderno" ("id_atividade", "id_usuario");

CREATE UNIQUE INDEX ON "tb_grupo_membro" ("id_grupo", "id_usuario");

CREATE UNIQUE INDEX ON "tb_nota" ("id_usuario", "id_atividade");

CREATE INDEX "idx_dispositivo_push_usuario" ON "tb_dispositivo_push" ("usuario_id");

COMMENT ON TABLE "tb_usuario" IS 'Contas de usuário.';

COMMENT ON COLUMN "tb_usuario"."id" IS 'Chave primária (UUID)';

COMMENT ON COLUMN "tb_usuario"."nome" IS 'Nome do usuário';

COMMENT ON COLUMN "tb_usuario"."email" IS 'E-mail de login (único)';

COMMENT ON COLUMN "tb_usuario"."senha" IS 'Hash BCrypt da senha';

COMMENT ON COLUMN "tb_usuario"."foto" IS 'Endereço da foto de perfil';

COMMENT ON COLUMN "tb_usuario"."ativo" IS 'Indica se a conta está ativa (padrão: true)';

COMMENT ON COLUMN "tb_usuario"."perfil" IS 'Perfil de acesso: USUARIO ou ADMIN';

COMMENT ON COLUMN "tb_usuario"."credenciais_alteradas_em" IS 'Data da última troca de e-mail ou senha';

COMMENT ON COLUMN "tb_usuario"."google_id" IS 'Id da conta Google ligada (nulo se nunca entrou com Google)';

COMMENT ON TABLE "tb_sala" IS 'Salas de aula.';

COMMENT ON COLUMN "tb_sala"."id" IS 'Chave primária (UUID)';

COMMENT ON COLUMN "tb_sala"."nome" IS 'Nome da sala';

COMMENT ON COLUMN "tb_sala"."codigo_convite" IS 'Código para entrar na sala (único)';

COMMENT ON COLUMN "tb_sala"."tipo_periodo" IS 'Divisão do ano: BIMESTRE, TRIMESTRE ou SEMESTRE';

COMMENT ON COLUMN "tb_sala"."id_lider" IS 'FK para tb_usuario: líder da sala';

COMMENT ON TABLE "tb_membros" IS 'Membros de cada sala.';

COMMENT ON COLUMN "tb_membros"."id" IS 'Chave primária (UUID)';

COMMENT ON COLUMN "tb_membros"."id_sala" IS 'FK para tb_sala';

COMMENT ON COLUMN "tb_membros"."id_usuario" IS 'FK para tb_usuario';

COMMENT ON COLUMN "tb_membros"."data_entrada" IS 'Data de entrada na sala';

COMMENT ON TABLE "tb_materia" IS 'Matérias de cada sala.';

COMMENT ON COLUMN "tb_materia"."id" IS 'Chave primária (UUID)';

COMMENT ON COLUMN "tb_materia"."nome" IS 'Nome da matéria';

COMMENT ON COLUMN "tb_materia"."id_sala" IS 'FK para tb_sala';

COMMENT ON TABLE "tb_periodo" IS 'Períodos letivos de cada sala.';

COMMENT ON COLUMN "tb_periodo"."id" IS 'Chave primária (UUID)';

COMMENT ON COLUMN "tb_periodo"."ordem" IS 'Número do período (1º, 2º, ...)';

COMMENT ON COLUMN "tb_periodo"."data_inicio" IS 'Início do período';

COMMENT ON COLUMN "tb_periodo"."data_fim" IS 'Fim do período';

COMMENT ON COLUMN "tb_periodo"."pontuacao_maxima" IS 'Pontos máximos por matéria no período';

COMMENT ON COLUMN "tb_periodo"."id_sala" IS 'FK para tb_sala';

COMMENT ON TABLE "tb_atividade" IS 'Atividades cadastradas nas salas.';

COMMENT ON COLUMN "tb_atividade"."id" IS 'Chave primária (UUID)';

COMMENT ON COLUMN "tb_atividade"."titulo" IS 'Título da atividade';

COMMENT ON COLUMN "tb_atividade"."descricao" IS 'Descrição da atividade';

COMMENT ON COLUMN "tb_atividade"."data_entrega" IS 'Data de entrega';

COMMENT ON COLUMN "tb_atividade"."valor" IS 'Valor em pontos (até 15)';

COMMENT ON COLUMN "tb_atividade"."id_materia" IS 'FK para tb_materia';

COMMENT ON COLUMN "tb_atividade"."id_periodo" IS 'FK para tb_periodo';

COMMENT ON COLUMN "tb_atividade"."id_sala" IS 'FK para tb_sala';

COMMENT ON COLUMN "tb_atividade"."criada_por" IS 'FK para tb_usuario: autor da atividade';

COMMENT ON TABLE "tb_caderno" IS 'Atividades no caderno de cada usuário.';

COMMENT ON COLUMN "tb_caderno"."id" IS 'Chave primária (UUID)';

COMMENT ON COLUMN "tb_caderno"."id_atividade" IS 'FK para tb_atividade';

COMMENT ON COLUMN "tb_caderno"."id_usuario" IS 'FK para tb_usuario';

COMMENT ON COLUMN "tb_caderno"."status" IS 'nao_iniciada, em_andamento ou concluido';

COMMENT ON COLUMN "tb_caderno"."data_adicionado" IS 'Data em que a atividade entrou no caderno';

COMMENT ON TABLE "tb_comentario" IS 'Comentários e respostas nas atividades.';

COMMENT ON COLUMN "tb_comentario"."id" IS 'Chave primária (UUID)';

COMMENT ON COLUMN "tb_comentario"."texto" IS 'Texto do comentário';

COMMENT ON COLUMN "tb_comentario"."data_criacao" IS 'Data do comentário';

COMMENT ON COLUMN "tb_comentario"."id_atividade" IS 'FK para tb_atividade';

COMMENT ON COLUMN "tb_comentario"."id_usuario" IS 'FK para tb_usuario: autor';

COMMENT ON COLUMN "tb_comentario"."id_comentario_pai" IS 'FK para tb_comentario: comentário respondido';

COMMENT ON TABLE "tb_grupo" IS 'Grupos dentro das salas.';

COMMENT ON COLUMN "tb_grupo"."id" IS 'Chave primária (UUID)';

COMMENT ON COLUMN "tb_grupo"."nome" IS 'Nome do grupo';

COMMENT ON COLUMN "tb_grupo"."codigo_convite" IS 'Código para entrar no grupo (único)';

COMMENT ON COLUMN "tb_grupo"."id_sala" IS 'FK para tb_sala';

COMMENT ON COLUMN "tb_grupo"."id_criador" IS 'FK para tb_usuario: líder do grupo';

COMMENT ON TABLE "tb_grupo_membro" IS 'Membros de cada grupo.';

COMMENT ON COLUMN "tb_grupo_membro"."id" IS 'Chave primária (UUID)';

COMMENT ON COLUMN "tb_grupo_membro"."id_grupo" IS 'FK para tb_grupo';

COMMENT ON COLUMN "tb_grupo_membro"."id_usuario" IS 'FK para tb_usuario';

COMMENT ON COLUMN "tb_grupo_membro"."data_entrada" IS 'Data de entrada no grupo';

COMMENT ON TABLE "tb_tarefa" IS 'Tarefas atribuídas nos grupos.';

COMMENT ON COLUMN "tb_tarefa"."id" IS 'Chave primária (UUID)';

COMMENT ON COLUMN "tb_tarefa"."titulo" IS 'Título da tarefa';

COMMENT ON COLUMN "tb_tarefa"."status" IS 'pendente, em_andamento ou concluido';

COMMENT ON COLUMN "tb_tarefa"."data_criacao" IS 'Data de criação';

COMMENT ON COLUMN "tb_tarefa"."prazo" IS 'Prazo da tarefa';

COMMENT ON COLUMN "tb_tarefa"."id_grupo" IS 'FK para tb_grupo';

COMMENT ON COLUMN "tb_tarefa"."id_atividade" IS 'FK para tb_atividade';

COMMENT ON COLUMN "tb_tarefa"."id_usuario_atribuido" IS 'FK para tb_usuario: responsável';

COMMENT ON COLUMN "tb_tarefa"."id_criador" IS 'FK para tb_usuario: quem criou a tarefa';

COMMENT ON TABLE "tb_nota" IS 'Notas do boletim de cada usuário.';

COMMENT ON COLUMN "tb_nota"."id" IS 'Chave primária (UUID)';

COMMENT ON COLUMN "tb_nota"."id_usuario" IS 'FK para tb_usuario';

COMMENT ON COLUMN "tb_nota"."id_sala" IS 'FK para tb_sala';

COMMENT ON COLUMN "tb_nota"."id_materia" IS 'FK para tb_materia';

COMMENT ON COLUMN "tb_nota"."id_periodo" IS 'FK para tb_periodo';

COMMENT ON COLUMN "tb_nota"."id_atividade" IS 'FK para tb_atividade (vazio na nota avulsa)';

COMMENT ON COLUMN "tb_nota"."descricao" IS 'Descrição da avaliação (nota avulsa)';

COMMENT ON COLUMN "tb_nota"."valor_obtido" IS 'Nota obtida';

COMMENT ON COLUMN "tb_nota"."valor_maximo" IS 'Valor da avaliação';

COMMENT ON COLUMN "tb_nota"."data" IS 'Data da avaliação';

COMMENT ON COLUMN "tb_nota"."data_registro" IS 'Data do lançamento';

COMMENT ON TABLE "tb_notificacao" IS 'Notificações enviadas aos usuários.';

COMMENT ON COLUMN "tb_notificacao"."id" IS 'Chave primária (UUID)';

COMMENT ON COLUMN "tb_notificacao"."tipo" IS 'Tipo da notificação (ATIVIDADE, TAREFA, GRUPO, LEMBRETE_ATIVIDADE, ...)';

COMMENT ON COLUMN "tb_notificacao"."titulo" IS 'Título';

COMMENT ON COLUMN "tb_notificacao"."mensagem" IS 'Texto da notificação';

COMMENT ON COLUMN "tb_notificacao"."lido" IS 'Indica se já foi lida';

COMMENT ON COLUMN "tb_notificacao"."horario" IS 'Data e hora de envio';

COMMENT ON COLUMN "tb_notificacao"."target_id" IS 'Id da atividade, do grupo ou da tarefa que a notificação abre';

COMMENT ON COLUMN "tb_notificacao"."id_usuario" IS 'FK para tb_usuario: destinatário';

COMMENT ON TABLE "tb_notificacao_configuracao" IS 'Preferências de notificação de cada usuário.';

COMMENT ON COLUMN "tb_notificacao_configuracao"."id" IS 'Chave primária (UUID)';

COMMENT ON COLUMN "tb_notificacao_configuracao"."id_usuario" IS 'FK para tb_usuario (única)';

COMMENT ON COLUMN "tb_notificacao_configuracao"."no_aplicativo" IS 'Notificações no aplicativo ativas';

COMMENT ON COLUMN "tb_notificacao_configuracao"."push" IS 'Notificações push ativas';

COMMENT ON COLUMN "tb_notificacao_configuracao"."lembrete_dias" IS 'Antecedência dos lembretes em dias (1, 3 ou 7)';

COMMENT ON TABLE "tb_dispositivo_push" IS 'Aparelhos registrados para receber notificações push.';

COMMENT ON COLUMN "tb_dispositivo_push"."id" IS 'Chave primária (UUID)';

COMMENT ON COLUMN "tb_dispositivo_push"."usuario_id" IS 'FK para tb_usuario';

COMMENT ON COLUMN "tb_dispositivo_push"."token" IS 'Token do aparelho no Firebase (único)';

COMMENT ON COLUMN "tb_dispositivo_push"."plataforma" IS 'ANDROID ou IOS';

COMMENT ON COLUMN "tb_dispositivo_push"."atualizado_em" IS 'Data da última atualização';

COMMENT ON TABLE "tb_codigo_recuperacao_senha" IS 'Códigos de recuperação de senha.';

COMMENT ON COLUMN "tb_codigo_recuperacao_senha"."id" IS 'Chave primária (UUID)';

COMMENT ON COLUMN "tb_codigo_recuperacao_senha"."usuario_id" IS 'FK para tb_usuario (apagado junto com o usuário)';

COMMENT ON COLUMN "tb_codigo_recuperacao_senha"."codigo_hash" IS 'Hash BCrypt do código de 6 dígitos enviado por e-mail';

COMMENT ON COLUMN "tb_codigo_recuperacao_senha"."criado_em" IS 'Data do pedido';

COMMENT ON COLUMN "tb_codigo_recuperacao_senha"."expira_em" IS 'Fim da validade (padrão: 15 minutos depois do pedido)';

COMMENT ON COLUMN "tb_codigo_recuperacao_senha"."tentativas" IS 'Tentativas erradas (o código é descartado depois de 5)';

COMMENT ON TABLE "tb_configuracao_sistema" IS 'Configurações gerais do sistema (modo manutenção).';

COMMENT ON COLUMN "tb_configuracao_sistema"."id" IS 'Chave da configuração (só existe a linha "geral")';

COMMENT ON COLUMN "tb_configuracao_sistema"."manutencao" IS 'Modo manutenção ligado';

COMMENT ON COLUMN "tb_configuracao_sistema"."mensagem" IS 'Mensagem mostrada na tela de manutenção';

COMMENT ON COLUMN "tb_configuracao_sistema"."previsao" IS 'Previsão de volta, em texto livre';

COMMENT ON COLUMN "tb_configuracao_sistema"."alterado_em" IS 'Data da última mudança';

COMMENT ON COLUMN "tb_configuracao_sistema"."alterado_por" IS 'Nome do administrador que fez a última mudança';

ALTER TABLE "tb_sala" ADD FOREIGN KEY ("id_lider") REFERENCES "tb_usuario" ("id");

ALTER TABLE "tb_membros" ADD FOREIGN KEY ("id_sala") REFERENCES "tb_sala" ("id");

ALTER TABLE "tb_membros" ADD FOREIGN KEY ("id_usuario") REFERENCES "tb_usuario" ("id");

ALTER TABLE "tb_materia" ADD FOREIGN KEY ("id_sala") REFERENCES "tb_sala" ("id");

ALTER TABLE "tb_periodo" ADD FOREIGN KEY ("id_sala") REFERENCES "tb_sala" ("id");

ALTER TABLE "tb_atividade" ADD FOREIGN KEY ("id_materia") REFERENCES "tb_materia" ("id");

ALTER TABLE "tb_atividade" ADD FOREIGN KEY ("id_periodo") REFERENCES "tb_periodo" ("id");

ALTER TABLE "tb_atividade" ADD FOREIGN KEY ("id_sala") REFERENCES "tb_sala" ("id");

ALTER TABLE "tb_atividade" ADD FOREIGN KEY ("criada_por") REFERENCES "tb_usuario" ("id");

ALTER TABLE "tb_caderno" ADD FOREIGN KEY ("id_atividade") REFERENCES "tb_atividade" ("id");

ALTER TABLE "tb_caderno" ADD FOREIGN KEY ("id_usuario") REFERENCES "tb_usuario" ("id");

ALTER TABLE "tb_comentario" ADD FOREIGN KEY ("id_atividade") REFERENCES "tb_atividade" ("id");

ALTER TABLE "tb_comentario" ADD FOREIGN KEY ("id_usuario") REFERENCES "tb_usuario" ("id");

ALTER TABLE "tb_comentario" ADD FOREIGN KEY ("id_comentario_pai") REFERENCES "tb_comentario" ("id");

ALTER TABLE "tb_grupo" ADD FOREIGN KEY ("id_sala") REFERENCES "tb_sala" ("id");

ALTER TABLE "tb_grupo" ADD FOREIGN KEY ("id_criador") REFERENCES "tb_usuario" ("id");

ALTER TABLE "tb_grupo_membro" ADD FOREIGN KEY ("id_grupo") REFERENCES "tb_grupo" ("id");

ALTER TABLE "tb_grupo_membro" ADD FOREIGN KEY ("id_usuario") REFERENCES "tb_usuario" ("id");

ALTER TABLE "tb_tarefa" ADD FOREIGN KEY ("id_grupo") REFERENCES "tb_grupo" ("id");

ALTER TABLE "tb_tarefa" ADD FOREIGN KEY ("id_atividade") REFERENCES "tb_atividade" ("id");

ALTER TABLE "tb_tarefa" ADD FOREIGN KEY ("id_usuario_atribuido") REFERENCES "tb_usuario" ("id");

ALTER TABLE "tb_tarefa" ADD FOREIGN KEY ("id_criador") REFERENCES "tb_usuario" ("id");

ALTER TABLE "tb_nota" ADD FOREIGN KEY ("id_usuario") REFERENCES "tb_usuario" ("id");

ALTER TABLE "tb_nota" ADD FOREIGN KEY ("id_sala") REFERENCES "tb_sala" ("id");

ALTER TABLE "tb_nota" ADD FOREIGN KEY ("id_materia") REFERENCES "tb_materia" ("id");

ALTER TABLE "tb_nota" ADD FOREIGN KEY ("id_periodo") REFERENCES "tb_periodo" ("id");

ALTER TABLE "tb_nota" ADD FOREIGN KEY ("id_atividade") REFERENCES "tb_atividade" ("id");

ALTER TABLE "tb_notificacao" ADD FOREIGN KEY ("id_usuario") REFERENCES "tb_usuario" ("id");

ALTER TABLE "tb_dispositivo_push" ADD FOREIGN KEY ("usuario_id") REFERENCES "tb_usuario" ("id");

ALTER TABLE "tb_codigo_recuperacao_senha" ADD FOREIGN KEY ("usuario_id") REFERENCES "tb_usuario" ("id") ON DELETE CASCADE;

ALTER TABLE "tb_notificacao_configuracao" ADD FOREIGN KEY ("id_usuario") REFERENCES "tb_usuario" ("id");
