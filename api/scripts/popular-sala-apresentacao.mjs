// monta uma sala completa pra apresentação do estágio, com a turma inteira da 3ª série de DS,
// as matérias do horário, os 4 bimestres, atividades, caderno, grupos com tarefas, comentários
// e o boletim de cada aluno (cada um com notas diferentes)
//
// tudo passa pelas rotas da própria API, então as regras de negócio valem:
// no máximo 15 pontos por atividade, o máximo do bimestre por matéria, datas dentro dos períodos...
//
// uso (Node 18 ou mais novo, sem instalar nada):
//   node scripts/popular-sala-apresentacao.mjs --verificar          só confere os dados, sem chamar a API
//   node scripts/popular-sala-apresentacao.mjs --senha SENHA_DO_LIDER
//
// opções:
//   --api URL              endereço da API (padrão: a do Render, ou a variável API_URL)
//   --email EMAIL          e-mail do líder da sala (padrão: victorhugomendesoares@gmail.com)
//   --senha SENHA          senha do líder (obrigatória, ou a variável SENHA_LIDER)
//   --senha-colegas SENHA  senha das contas dos colegas (padrão: schoolsync123)
//   --sala NOME            nome da sala (padrão: DS3)
//   --paralelo N           quantos alunos lançam notas ao mesmo tempo (padrão: 4)
//
// a senha do líder n fica no código de propósito, pra n ir parar no GitHub
// se o líder já tiver uma sala com esse nome, o script para sem duplicar nada

const args = {};
process.argv.slice(2).forEach((arg, i, todos) => {
  if (!arg.startsWith('--')) return;
  const valor = todos[i + 1];
  args[arg.slice(2)] = valor === undefined || valor.startsWith('--') ? true : valor;
});

const API = (args.api || process.env.API_URL || 'https://schoolsync-api-kvfx.onrender.com').replace(/\/$/, '');
const EMAIL_LIDER = args.email || 'victorhugomendesoares@gmail.com';
const SENHA_LIDER = args.senha || process.env.SENHA_LIDER;
const SENHA_COLEGAS = args['senha-colegas'] || 'schoolsync123';
const NOME_SALA = args.sala || 'DS3';
const PARALELO = Math.max(1, Number(args.paralelo) || 4);
const SO_VERIFICAR = Boolean(args.verificar);

// "hoje" pra decidir o que já passou. Dá pra forçar com --hoje AAAA-MM-DD (útil pra testar)
const HOJE = args.hoje || new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
// notas só das atividades com entrega até aqui (as mais recentes ainda estão sendo corrigidas)
const NOTAS_ATE = args['notas-ate'] || '2026-12-04';

// ---------------------------------------------------------------- turma

const NOMES = [
  'Alessandro Rodrigues Gonçalves', 'Andre Almeida Nunes', 'Ariel Teixeira Chaves',
  'Arthur Oliveira Ribeiro', 'Caio Breder Carvalho', 'Carlos Eduardo Martins Silva de Araújo',
  'Eduardo Gonçalves Silva Rocha', 'Emanuel Caetano Rangel', 'Felipe Jéstison Pereira do Nascimento',
  'Gabriel Dutra Marques', 'Gabriel Miranda Nascimento', 'Guilherme Andrade Eller',
  'Gustavo Ferreira Pedrosa', 'Henrique Lelis Costa', 'Henrique Samuel Oliveira Aguiar',
  'Jordan Santos', 'Lucas Fialho do Carmo', 'Marcos Daniel Vieira Benedito',
  'Marina Fernandes Ramos', 'Mario Arthur Souza de Mello Teles', 'Mateus Pereira Campos Carvalho',
  'Matheus Pretes Fidelis', 'Mellanie Victoria Rodrigues', 'Pedro Nicolini Jorge Magalhães',
  'Rharon Gomes da Silva', 'Rian Ramos Aires', 'Sophia Madeira da Costa',
  'Victor Hugo Mendes Soares', 'Vitor Mota Azevedo',
];
const NOME_LIDER = 'Victor Hugo Mendes Soares';

const semAcento = texto => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// chave = primeiro + último nome (ex: "gabriel.marques"), que tb vira o e-mail
const ALUNOS = NOMES.map(nome => {
  const partes = semAcento(nome).split(' ');
  const chave = nome === NOME_LIDER ? 'lider' : `${partes[0]}.${partes[partes.length - 1]}`;
  return {
    chave,
    nome,
    email: nome === NOME_LIDER ? EMAIL_LIDER : `${partes[0]}.${partes[partes.length - 1]}@example.com`,
  };
});
const ALUNO = Object.fromEntries(ALUNOS.map(a => [a.chave, a]));

// ---------------------------------------------------------------- matérias e períodos

const MATERIAS = {
  IHS: 'Infraestrutura de Hardware e Software II',
  SIHS: 'Sistemas Integrados de Hardware e Software',
  PP: 'Projeto Prático',
  ING: 'Língua Estrangeira: Inglês',
  POR: 'Língua Portuguesa',
  RED: 'Redação',
  QUI: 'Química',
  FIS: 'Física',
  MAT: 'Matemática',
  HIS: 'História',
  SOC: 'Sociologia',
  EMP: 'Empreendedorismo',
};

// quem costuma cadastrar as atividades de cada matéria (o 2º cadastra uma ou outra)
const RESPONSAVEIS = {
  IHS: ['lider', 'henrique.costa'], SIHS: ['marcos.benedito', 'lucas.carmo'], PP: ['lider', 'marcos.benedito'],
  ING: ['mellanie.rodrigues', 'andre.nunes'], POR: ['sophia.costa', 'pedro.magalhaes'],
  RED: ['marina.ramos', 'sophia.costa'], QUI: ['ariel.chaves', 'arthur.ribeiro'],
  FIS: ['felipe.nascimento', 'carlos.araujo'], MAT: ['pedro.magalhaes', 'vitor.azevedo'],
  HIS: ['caio.carvalho', 'eduardo.rocha'], SOC: ['rian.aires', 'gustavo.pedrosa'],
  EMP: ['emanuel.rangel', 'gabriel.marques'],
};

// ano letivo de 2026 em bimestres de 20, 30, 20 e 30 pontos (100 no ano, meta de 60%)
const PERIODOS = [
  { dataInicio: '2026-02-02', dataFim: '2026-04-30', pontuacaoMaxima: 20 },
  { dataInicio: '2026-05-04', dataFim: '2026-07-10', pontuacaoMaxima: 30 },
  { dataInicio: '2026-07-27', dataFim: '2026-10-02', pontuacaoMaxima: 20 },
  { dataInicio: '2026-10-05', dataFim: '2026-12-18', pontuacaoMaxima: 30 },
];

// dia da semana de cada matéria no horário (1 = segunda ... 5 = sexta), pras datas baterem com as aulas
const DIAS_DA_AULA = {
  RED: [1], EMP: [1], SOC: [1, 4], IHS: [2], SIHS: [2], HIS: [2],
  ING: [3], QUI: [3], MAT: [3], FIS: [4], POR: [5], PP: [5],
};

// ---------------------------------------------------------------- atividades
// [chave, matéria, data de entrega, valor, título, descrição]
// cada matéria distribui todos os pontos do bimestre; no 2º bimestre Inglês, Redação e Matemática
// distribuem 25 em atividades e os 5 que sobram viram nota avulsa

const ATIVIDADES_BRUTAS = [
  // 1º bimestre
  ['ihs1a', 'IHS', '2026-03-24', 10, 'Prova – instalação e configuração do Windows Server 2019', 'Instalação, papéis e recursos, configuração de rede e acesso remoto. Individual, no laboratório 20.'],
  ['ihs1b', 'IHS', '2026-04-14', 10, 'Laboratório – AD DS e DNS', 'Promover o servidor a controlador de domínio e configurar as zonas de DNS. Entregar os prints no SIGAA.'],
  ['sihs1a', 'SIHS', '2026-03-10', 10, 'Prática – semáforo com Arduino', 'Montar o circuito do semáforo com botão de pedestre e entregar o código comentado.'],
  ['sihs1b', 'SIHS', '2026-03-31', 10, 'Prova – arquitetura de sistemas embarcados', 'Microcontroladores, portas digitais e analógicas, PWM e leitura de esquemáticos.'],
  ['pp1a', 'PP', '2026-03-13', 10, 'Documento de visão e requisitos', 'Problema, público-alvo, requisitos funcionais e não funcionais do projeto. Entrega em PDF.'],
  ['pp1b', 'PP', '2026-04-24', 10, 'Apresentação da proposta do projeto', 'Apresentar a proposta para a banca: problema, solução, tecnologias e cronograma. 10 minutos por dupla.'],
  ['ing1a', 'ING', '2026-03-25', 15, 'Prova – reading strategies', 'Skimming, scanning, cognatos e inferência pelo contexto. Questões no modelo do ENEM.'],
  ['ing1b', 'ING', '2026-04-15', 5, 'Vocabulary quiz – false friends', 'Quiz rápido sobre falsos cognatos, no início da aula.'],
  ['por1a', 'POR', '2026-03-20', 10, 'Análise de trechos – Os Sertões', 'Análise de três trechos de Euclides da Cunha, em dupla. Mínimo de uma página por trecho.'],
  ['por1b', 'POR', '2026-04-10', 10, 'Prova – Pré-Modernismo e Semana de 22', 'Euclides da Cunha, Lima Barreto, Monteiro Lobato e a Semana de Arte Moderna.'],
  ['red1a', 'RED', '2026-03-16', 10, 'Redação 1 – valorização de comunidades e povos tradicionais', 'Texto dissertativo-argumentativo no modelo do ENEM, mínimo de 25 linhas.'],
  ['red1b', 'RED', '2026-04-13', 10, 'Redação 2 – combate à insegurança alimentar no Brasil', 'Texto dissertativo-argumentativo com proposta de intervenção completa.'],
  ['qui1a', 'QUI', '2026-03-11', 10, 'Lista – nomenclatura de hidrocarbonetos', 'Exercícios 1 a 30 da apostila, cap. 2. Entregar à mão.'],
  ['qui1b', 'QUI', '2026-04-08', 10, 'Prova – introdução à Química Orgânica', 'Postulados de Kekulé, classificação de cadeias carbônicas e hidrocarbonetos.'],
  ['fis1a', 'FIS', '2026-03-19', 10, 'Lista – Lei de Coulomb', 'Lista de 15 exercícios sobre força elétrica entre cargas puntiformes.'],
  ['fis1b', 'FIS', '2026-04-16', 10, 'Prova – eletrostática', 'Carga elétrica, processos de eletrização, Lei de Coulomb e campo elétrico.'],
  ['mat1a', 'MAT', '2026-03-04', 5, 'Lista – princípio fundamental da contagem', 'Exercícios 1 a 25 da apostila. Vale visto no caderno.'],
  ['mat1b', 'MAT', '2026-04-01', 15, 'Prova – análise combinatória', 'Arranjos, permutações (com e sem repetição) e combinações.'],
  ['his1a', 'HIS', '2026-03-17', 10, 'Fichamento – Revolta da Vacina', 'Fichamento do capítulo indicado, com contexto, causas e consequências.'],
  ['his1b', 'HIS', '2026-04-07', 10, 'Prova – Primeira República e Era Vargas', 'Coronelismo, política do café com leite, Revolução de 30 e Estado Novo.'],
  ['soc1a', 'SOC', '2026-03-23', 10, 'Resenha – curta "Ilha das Flores"', 'Resenha crítica relacionando o curta com os conceitos vistos em sala.'],
  ['soc1b', 'SOC', '2026-04-09', 10, 'Prova – Durkheim, Weber e Marx', 'Fato social, ação social, luta de classes e os métodos de cada autor.'],
  ['emp1a', 'EMP', '2026-03-09', 10, 'Trabalho – perfil empreendedor', 'Entrevistar um empreendedor da região e relacionar com as características do perfil empreendedor.'],
  ['emp1b', 'EMP', '2026-04-20', 10, 'Prova – empreendedorismo e inovação', 'Conceitos, tipos de inovação e o papel do empreendedor na economia.'],

  // 2º bimestre
  ['ihs2a', 'IHS', '2026-05-26', 15, 'Laboratório – políticas de grupo (GPO)', 'Criar e aplicar GPOs de senha, papel de parede e mapeamento de unidade.'],
  ['ihs2b', 'IHS', '2026-06-16', 15, 'Prova – Active Directory', 'Usuários, grupos, unidades organizacionais e delegação de controle.'],
  ['sihs2a', 'SIHS', '2026-06-02', 15, 'Projeto – estação meteorológica', 'Estação com Arduino lendo temperatura, umidade e luminosidade, mostrando no display LCD.'],
  ['sihs2b', 'SIHS', '2026-06-23', 15, 'Prova – sensores e atuadores', 'Tipos de sensores, conversão A/D, relés, motores e servos.'],
  ['pp2a', 'PP', '2026-05-29', 15, 'Diagramas de casos de uso e de classes', 'Entregar os diagramas atualizados do projeto, com descrição dos casos de uso principais.'],
  ['pp2b', 'PP', '2026-07-03', 15, 'Sprint review 1 – protótipo navegável', 'Demonstrar o protótipo das telas principais e o backlog da próxima sprint.'],
  ['ing2a', 'ING', '2026-05-27', 10, 'Oral presentation – career plans', 'Apresentação oral de 3 minutos sobre planos de carreira, em inglês.'],
  ['ing2b', 'ING', '2026-06-17', 15, 'Prova – reading comprehension', 'Interpretação de textos de jornais e revistas em inglês, modelo ENEM.'],
  ['por2a', 'POR', '2026-05-22', 15, 'Seminário – Vidas Secas', 'Seminário em grupo sobre o romance de Graciliano Ramos: estrutura, personagens e contexto.'],
  ['por2b', 'POR', '2026-06-12', 15, 'Prova – Modernismo: 1ª e 2ª fases', 'Oswald, Mário de Andrade, Drummond, Graciliano, Rachel de Queiroz e Jorge Amado.'],
  ['red2a', 'RED', '2026-05-18', 10, 'Redação 3 – o estigma associado às doenças mentais', 'Texto dissertativo-argumentativo, mínimo de 25 linhas.'],
  ['red2b', 'RED', '2026-06-15', 15, 'Redação 4 – democratização do acesso ao cinema', 'Redação valendo como avaliação bimestral, feita em sala na folha oficial.'],
  ['qui2a', 'QUI', '2026-05-20', 15, 'Relatório – identificação de funções orgânicas', 'Relatório da prática de laboratório, em grupos de até 4 pessoas.'],
  ['qui2b', 'QUI', '2026-06-24', 15, 'Prova – funções oxigenadas e nitrogenadas', 'Álcoois, fenóis, aldeídos, cetonas, ácidos, ésteres, aminas e amidas.'],
  ['fis2a', 'FIS', '2026-05-28', 15, 'Relatório – associação de resistores', 'Relatório do experimento com resistores em série e em paralelo.'],
  ['fis2b', 'FIS', '2026-06-18', 15, 'Prova – eletrodinâmica', 'Corrente elétrica, Leis de Ohm, potência e associação de resistores.'],
  ['mat2a', 'MAT', '2026-05-13', 10, 'Trabalho – estatística com dados da turma', 'Coletar dados da turma e calcular média, moda, mediana e desvio padrão, com gráficos.'],
  ['mat2b', 'MAT', '2026-06-10', 15, 'Prova – probabilidade', 'Probabilidade condicional, eventos independentes e distribuição binomial.'],
  ['his2a', 'HIS', '2026-05-19', 15, 'Seminário – Guerra Fria', 'Seminário em grupo: corrida armamentista, espacial e os conflitos indiretos.'],
  ['his2b', 'HIS', '2026-06-30', 15, 'Prova – República Populista', 'Governos de Dutra a Jango, desenvolvimentismo e o golpe de 1964.'],
  ['soc2a', 'SOC', '2026-05-25', 15, 'Pesquisa – consumo de mídia na escola', 'Pesquisa de campo com outras turmas e apresentação dos resultados em gráficos.'],
  ['soc2b', 'SOC', '2026-06-25', 15, 'Prova – cultura e indústria cultural', 'Cultura, ideologia, Escola de Frankfurt e indústria cultural.'],
  ['emp2a', 'EMP', '2026-05-11', 15, 'Canvas do modelo de negócio', 'Montar o Business Model Canvas da ideia de negócio do grupo.'],
  ['emp2b', 'EMP', '2026-06-29', 15, 'Pitch – apresentação da ideia de negócio', 'Pitch de 5 minutos para a banca, com problema, solução, mercado e modelo de receita.'],

  // 3º bimestre
  ['ihs3a', 'IHS', '2026-08-11', 10, 'Prova prática – usuários, grupos e compartilhamentos', 'Windows Server 2019: criar usuários e grupos e configurar compartilhamentos com permissões.'],
  ['ihs3b', 'IHS', '2026-09-15', 10, 'Trabalho – permissões NTFS e cotas de disco', 'Configurar permissões NTFS e cotas no servidor de arquivos e entregar os prints.'],
  ['sihs3a', 'SIHS', '2026-08-18', 10, 'Prática – controle de LED via Bluetooth', 'Controlar LEDs pelo celular usando o módulo HC-05.'],
  ['sihs3b', 'SIHS', '2026-09-22', 10, 'Prova – comunicação serial, I2C e SPI', 'Protocolos de comunicação entre microcontroladores e periféricos.'],
  ['pp3a', 'PP', '2026-09-04', 10, 'Sprint review 2 – API e banco de dados', 'Demonstrar a API funcionando com o banco e pelo menos um fluxo completo no app.'],
  ['pp3b', 'PP', '2026-09-25', 10, 'Relatório parcial do projeto', 'Relatório com o que já foi feito, dificuldades e o que falta até a entrega final.'],
  ['ing3a', 'ING', '2026-08-19', 10, 'Listening activity – TED Talk', 'Assistir à palestra indicada e responder às questões de compreensão.'],
  ['ing3b', 'ING', '2026-09-16', 10, 'Prova – passive voice e reported speech', 'Voz passiva, discurso indireto e interpretação de textos.'],
  ['por3a', 'POR', '2026-08-28', 10, 'Seminário – Vestido de Noiva (Nelson Rodrigues)', 'Seminário em grupo sobre a peça e os planos da realidade, da memória e da alucinação.'],
  ['por3b', 'POR', '2026-09-18', 10, 'Prova – Modernismo: 3ª fase', 'Clarice Lispector, Guimarães Rosa e João Cabral de Melo Neto.'],
  ['red3a', 'RED', '2026-08-17', 10, 'Redação 5 – trabalho de cuidado realizado pela mulher', 'Texto dissertativo-argumentativo, mínimo de 25 linhas.'],
  ['red3b', 'RED', '2026-09-21', 10, 'Simulado de redação – modelo ENEM', 'Simulado em sala, 1h30, folha oficial de 30 linhas.'],
  ['qui3a', 'QUI', '2026-08-26', 10, 'Lista – isomeria plana e espacial', 'Exercícios do capítulo 7, incluindo isomeria óptica.'],
  ['qui3b', 'QUI', '2026-09-23', 10, 'Prova – isomeria', 'Isomeria plana, geométrica e óptica.'],
  ['fis3a', 'FIS', '2026-08-20', 10, 'Lista – força magnética', 'Força magnética sobre cargas e fios, regra da mão direita.'],
  ['fis3b', 'FIS', '2026-09-24', 10, 'Prova – magnetismo e indução', 'Campo magnético, força magnética, Lei de Faraday e Lei de Lenz.'],
  ['mat3a', 'MAT', '2026-08-12', 10, 'Lista – ponto e distância', 'Distância entre pontos, ponto médio e condição de alinhamento.'],
  ['mat3b', 'MAT', '2026-09-09', 10, 'Prova – geometria analítica: ponto e reta', 'Equações da reta, coeficiente angular, retas paralelas e perpendiculares.'],
  ['his3a', 'HIS', '2026-08-25', 10, 'Análise de fontes – censura na Ditadura', 'Análise de jornais e canções censuradas no período, em dupla.'],
  ['his3b', 'HIS', '2026-09-29', 10, 'Prova – Ditadura Militar', 'Atos institucionais, milagre econômico, resistência e abertura política.'],
  ['soc3a', 'SOC', '2026-08-24', 10, 'Debate – desigualdade e meritocracia', 'Debate em sala; a nota vem da participação e do texto de preparação.'],
  ['soc3b', 'SOC', '2026-09-17', 10, 'Prova – movimentos sociais e cidadania', 'Movimentos sociais, direitos civis, políticos e sociais.'],
  ['emp3a', 'EMP', '2026-08-31', 10, 'Pesquisa de mercado', 'Pesquisa com pelo menos 50 respostas sobre o público-alvo do negócio.'],
  ['emp3b', 'EMP', '2026-09-28', 10, 'Plano de negócio – parte 1 (pnbox)', 'Sumário executivo, análise de mercado e plano de marketing no pnbox do Sebrae.'],

  // 4º bimestre (o atual)
  ['ihs4a', 'IHS', '2026-10-27', 15, 'Trabalho – servidor de arquivos e backup', 'Configurar o Windows Server Backup e documentar a rotina de cópias.'],
  ['ihs4b', 'IHS', '2026-12-15', 15, 'Prova final – administração do Windows Server', 'Prova prática com todo o conteúdo do ano: AD, GPO, compartilhamentos, NTFS e backup.'],
  ['sihs4a', 'SIHS', '2026-11-17', 15, 'Prova – IoT e protocolo MQTT', 'Arquitetura de IoT, broker MQTT, tópicos, publish e subscribe.'],
  ['sihs4b', 'SIHS', '2026-12-15', 15, 'Projeto final – automação com ESP32', 'Projeto em grupo com ESP32 conectado ao Wi-Fi, com pelo menos um sensor e um atuador.'],
  ['pp4a', 'PP', '2026-10-30', 15, 'Sprint review 3 – testes e deploy', 'Mostrar o sistema publicado e os testes automatizados rodando.'],
  ['pp4doc', 'PP', '2026-12-11', 0, 'Entrega da documentação final', 'Manual do usuário, diagramas atualizados e README. Não vale ponto, mas é obrigatória pra apresentar.'],
  ['pp4b', 'PP', '2026-12-18', 15, 'Apresentação final do projeto prático', 'Apresentação para a banca: 15 minutos de apresentação e 5 de perguntas.'],
  ['ing4a', 'ING', '2026-11-11', 15, 'Prova – ENEM reading', 'Interpretação de textos variados (charges, notícias, poemas) no modelo do ENEM.'],
  ['ing4b', 'ING', '2026-12-02', 10, 'Vocabulary quiz – phrasal verbs', 'Quiz com os 40 phrasal verbs da lista.'],
  ['ing4c', 'ING', '2026-12-16', 5, 'Simulado final de inglês', '15 questões de interpretação, 50 minutos.'],
  ['por4a', 'POR', '2026-11-20', 15, 'Prova – literatura contemporânea', 'Tendências da literatura brasileira contemporânea e poesia marginal.'],
  ['por4b', 'POR', '2026-12-11', 15, 'Seminário – poesia marginal', 'Cada grupo apresenta um poeta da geração mimeógrafo, com leitura e análise de poemas.'],
  ['red4a', 'RED', '2026-10-19', 15, 'Redação 6 – valorização da herança africana no Brasil', 'Texto dissertativo-argumentativo, mínimo de 25 linhas.'],
  ['red4b', 'RED', '2026-12-14', 15, 'Simulado final de redação', 'Simulado em sala com folha oficial, caneta preta e 1h30 de prova.'],
  ['qui4a', 'QUI', '2026-11-25', 15, 'Seminário – polímeros', 'Seminário em grupo sobre um polímero: estrutura, síntese, propriedades e aplicações.'],
  ['qui4b', 'QUI', '2026-12-16', 15, 'Prova – reações orgânicas', 'Reações de substituição, adição, eliminação e oxidação.'],
  ['fis4a', 'FIS', '2026-10-22', 10, 'Lista – espelhos e lentes', 'Equação de Gauss e aumento linear.'],
  ['fis4b', 'FIS', '2026-11-19', 15, 'Prova – ondulatória e óptica', 'Ondas, reflexão, refração, espelhos e lentes.'],
  ['fis4c', 'FIS', '2026-12-17', 5, 'Experimento – refração da luz', 'Medir o índice de refração do acrílico e entregar a folha de dados com os cálculos.'],
  ['mat4a', 'MAT', '2026-11-04', 15, 'Prova – circunferência', 'Equação reduzida e geral, posição relativa entre ponto, reta e circunferência.'],
  ['mat4b', 'MAT', '2026-12-09', 15, 'Lista – cônicas', 'Elipse, hipérbole e parábola. Exercícios 1 a 20.'],
  ['his4a', 'HIS', '2026-10-20', 15, 'Trabalho – Constituição de 1988', 'Pesquisa sobre a Assembleia Constituinte e os direitos garantidos pela Constituição.'],
  ['his4b', 'HIS', '2026-11-24', 15, 'Prova – Redemocratização e Nova República', 'Diretas Já, Constituição de 1988 e os governos da Nova República.'],
  ['soc4a', 'SOC', '2026-10-26', 15, 'Seminário – juventude e redes sociais', 'Seminário em grupo sobre os efeitos das redes sociais na juventude.'],
  ['soc4b', 'SOC', '2026-11-12', 15, 'Prova – globalização e mundo do trabalho', 'Globalização, uberização, precarização e novas formas de trabalho.'],
  ['emp4a', 'EMP', '2026-11-30', 15, 'Plano de negócio – versão final', 'Plano completo no pnbox: operacional, financeiro e cenários. Exportar em PDF.'],
  ['emp4b', 'EMP', '2026-12-14', 15, 'Feira de empreendedorismo', 'Exposição dos negócios no pátio, com cartaz ou banner e protótipo do produto.'],
];

const ATIVIDADES = (() => {
  const contagem = {};
  return ATIVIDADES_BRUTAS.map(([chave, materia, data, valor, titulo, descricao]) => {
    const n = (contagem[materia] = (contagem[materia] || 0) + 1);
    // a maioria pelo responsável principal, uma a cada três pelo segundo
    const criador = RESPONSAVEIS[materia][n % 3 === 0 ? 1 : 0];
    return { chave, materia, data, valor, titulo, descricao, criador };
  });
})();
const ATIVIDADE = Object.fromEntries(ATIVIDADES.map(a => [a.chave, a]));

// no 2º bimestre essas matérias distribuíram 25 pontos em atividades; os 5 restantes cada aluno
// lança como nota avulsa (mostra os dois jeitos de lançar nota no boletim)
const AVULSAS = [
  { materia: 'ING', data: '2026-07-08', valorMaximo: 5, descricao: 'Participação nas aulas – 2º bimestre' },
  { materia: 'RED', data: '2026-07-06', valorMaximo: 5, descricao: 'Reescrita das redações 3 e 4' },
  { materia: 'MAT', data: '2026-07-08', valorMaximo: 5, descricao: 'Vistos no caderno – 2º bimestre' },
];

// ---------------------------------------------------------------- grupos e tarefas
// diasAntes: prazo da tarefa X dias antes da entrega (se cair no passado, a tarefa fica sem prazo)

const GRUPOS = [
  {
    criador: 'lider', nome: 'Projeto Prático – SchoolSync', membros: ['marcos.benedito'],
    tarefas: [
      { atividade: 'pp4doc', para: 'marcos.benedito', status: 'concluido', titulo: 'Revisar o manual do usuário' },
      { atividade: 'pp4doc', para: 'lider', status: 'em_andamento', titulo: 'Atualizar os diagramas e o README', diasAntes: 0 },
      { atividade: 'pp4b', para: 'lider', status: 'concluido', titulo: 'Popular a sala de demonstração' },
      { atividade: 'pp4b', para: 'lider', status: 'em_andamento', titulo: 'Montar os slides da apresentação final', diasAntes: 2 },
      { atividade: 'pp4b', para: 'marcos.benedito', status: 'em_andamento', titulo: 'Gravar o vídeo de demonstração do app', diasAntes: 2 },
      { atividade: 'pp4b', para: 'lider', status: 'pendente', titulo: 'Gerar o APK final e testar no celular', diasAntes: 1 },
      { atividade: 'pp4b', para: 'marcos.benedito', status: 'pendente', titulo: 'Ensaiar as respostas para a banca', diasAntes: 1 },
    ],
  },
  {
    criador: 'sophia.costa', nome: 'Projeto Prático – BiblioTech', membros: ['marina.ramos', 'mellanie.rodrigues', 'rian.aires'],
    tarefas: [
      { atividade: 'pp4doc', para: 'marina.ramos', status: 'concluido', titulo: 'Escrever o manual do usuário' },
      { atividade: 'pp4b', para: 'sophia.costa', status: 'em_andamento', titulo: 'Finalizar a tela de reservas', diasAntes: 4 },
      { atividade: 'pp4b', para: 'rian.aires', status: 'pendente', titulo: 'Corrigir o envio de e-mail de devolução', diasAntes: 4 },
      { atividade: 'pp4b', para: 'mellanie.rodrigues', status: 'em_andamento', titulo: 'Montar a apresentação', diasAntes: 2 },
    ],
  },
  {
    criador: 'pedro.magalhaes', nome: 'Projeto Prático – RU Online', membros: ['vitor.azevedo', 'gabriel.nascimento', 'lucas.carmo'],
    tarefas: [
      { atividade: 'pp4doc', para: 'gabriel.nascimento', status: 'em_andamento', titulo: 'Atualizar o diagrama de classes', diasAntes: 0 },
      { atividade: 'pp4b', para: 'pedro.magalhaes', status: 'concluido', titulo: 'Publicar a API no Render' },
      { atividade: 'pp4b', para: 'vitor.azevedo', status: 'em_andamento', titulo: 'Cadastrar os cardápios da semana de teste', diasAntes: 3 },
      { atividade: 'pp4b', para: 'lucas.carmo', status: 'pendente', titulo: 'Gravar o vídeo de demonstração', diasAntes: 2 },
    ],
  },
  {
    criador: 'caio.carvalho', nome: 'Projeto Prático – Carona Solidária', membros: ['arthur.ribeiro', 'eduardo.rocha', 'jordan.santos'],
    tarefas: [
      { atividade: 'pp4doc', para: 'jordan.santos', status: 'pendente', titulo: 'Escrever o README e o manual', diasAntes: 0 },
      { atividade: 'pp4b', para: 'caio.carvalho', status: 'em_andamento', titulo: 'Integrar o mapa nas telas de carona', diasAntes: 4 },
      { atividade: 'pp4b', para: 'arthur.ribeiro', status: 'concluido', titulo: 'Tela de login e cadastro' },
      { atividade: 'pp4b', para: 'eduardo.rocha', status: 'em_andamento', titulo: 'Testes da API de caronas', diasAntes: 3 },
    ],
  },
  {
    criador: 'henrique.costa', nome: 'Projeto Prático – Monitoria CEFET', membros: ['henrique.aguiar', 'guilherme.eller', 'matheus.fidelis'],
    tarefas: [
      { atividade: 'pp4doc', para: 'henrique.aguiar', status: 'concluido', titulo: 'Manual do usuário e README' },
      { atividade: 'pp4b', para: 'guilherme.eller', status: 'em_andamento', titulo: 'Agenda de horários dos monitores', diasAntes: 4 },
      { atividade: 'pp4b', para: 'matheus.fidelis', status: 'pendente', titulo: 'Notificações de monitoria confirmada', diasAntes: 3 },
      { atividade: 'pp4b', para: 'henrique.costa', status: 'pendente', titulo: 'Slides e roteiro da apresentação', diasAntes: 2 },
    ],
  },
  {
    criador: 'emanuel.rangel', nome: 'Feira – SolarVale (energia solar)', membros: ['lider', 'gabriel.marques', 'alessandro.goncalves'],
    tarefas: [
      { atividade: 'emp4a', para: 'emanuel.rangel', status: 'concluido', titulo: 'Fechar o plano financeiro no pnbox' },
      { atividade: 'emp4a', para: 'lider', status: 'concluido', titulo: 'Exportar o plano de negócio em PDF' },
      { atividade: 'emp4b', para: 'gabriel.marques', status: 'em_andamento', titulo: 'Fazer o cartaz da feira', diasAntes: 1 },
      { atividade: 'emp4b', para: 'alessandro.goncalves', status: 'pendente', titulo: 'Montar a maquete do painel solar', diasAntes: 1 },
      { atividade: 'emp4b', para: 'lider', status: 'em_andamento', titulo: 'Simulador de economia na conta de luz', diasAntes: 1 },
    ],
  },
  {
    criador: 'mellanie.rodrigues', nome: 'Feira – Brechó Digital', membros: ['sophia.costa', 'marina.ramos', 'rharon.silva'],
    tarefas: [
      { atividade: 'emp4b', para: 'sophia.costa', status: 'concluido', titulo: 'Criar a identidade visual' },
      { atividade: 'emp4b', para: 'marina.ramos', status: 'em_andamento', titulo: 'Separar as peças para exposição', diasAntes: 1 },
      { atividade: 'emp4b', para: 'rharon.silva', status: 'pendente', titulo: 'Imprimir o cartaz e os QR codes', diasAntes: 1 },
    ],
  },
  {
    criador: 'marcos.benedito', nome: 'SIHS – Casa inteligente com ESP32', membros: ['lider', 'lucas.carmo', 'felipe.nascimento'],
    tarefas: [
      { atividade: 'sihs4b', para: 'lucas.carmo', status: 'concluido', titulo: 'Montar a maquete da casa' },
      { atividade: 'sihs4b', para: 'lider', status: 'em_andamento', titulo: 'Programar o controle das luzes por MQTT', diasAntes: 2 },
      { atividade: 'sihs4b', para: 'felipe.nascimento', status: 'em_andamento', titulo: 'Ligar o sensor de presença', diasAntes: 2 },
      { atividade: 'sihs4b', para: 'marcos.benedito', status: 'pendente', titulo: 'Testar tudo junto no laboratório 47', diasAntes: 1 },
    ],
  },
  {
    criador: 'ariel.chaves', nome: 'SIHS – Estufa automatizada', membros: ['carlos.araujo', 'andre.nunes', 'mario.teles'],
    tarefas: [
      { atividade: 'sihs4b', para: 'carlos.araujo', status: 'concluido', titulo: 'Comprar a bomba d\'água e as mangueiras' },
      { atividade: 'sihs4b', para: 'andre.nunes', status: 'em_andamento', titulo: 'Calibrar o sensor de umidade do solo', diasAntes: 2 },
      { atividade: 'sihs4b', para: 'mario.teles', status: 'pendente', titulo: 'Painel web com os dados da estufa', diasAntes: 1 },
    ],
  },
  {
    criador: 'pedro.magalhaes', nome: 'Seminário – Paulo Leminski', membros: ['lider', 'gustavo.pedrosa', 'rharon.silva'],
    tarefas: [
      { atividade: 'por4b', para: 'gustavo.pedrosa', status: 'concluido', titulo: 'Biografia e contexto da geração mimeógrafo' },
      { atividade: 'por4b', para: 'lider', status: 'em_andamento', titulo: 'Análise de três poemas', diasAntes: 0 },
      { atividade: 'por4b', para: 'rharon.silva', status: 'em_andamento', titulo: 'Montar os slides', diasAntes: 0 },
    ],
  },
  {
    criador: 'arthur.ribeiro', nome: 'Seminário de Química – Nylon e Teflon', membros: ['ariel.chaves', 'mateus.carvalho', 'emanuel.rangel'],
    tarefas: [
      { atividade: 'qui4a', para: 'ariel.chaves', status: 'concluido', titulo: 'Estrutura e síntese do nylon' },
      { atividade: 'qui4a', para: 'mateus.carvalho', status: 'concluido', titulo: 'Propriedades e usos do teflon' },
      { atividade: 'qui4a', para: 'emanuel.rangel', status: 'concluido', titulo: 'Impacto ambiental dos polímeros' },
      { atividade: 'qui4a', para: 'arthur.ribeiro', status: 'concluido', titulo: 'Slides e ensaio do seminário' },
    ],
  },
];

// ---------------------------------------------------------------- comentários

const COMENTARIOS = [
  { atividade: 'pp4b', autor: 'sophia.costa', texto: 'Já saiu a ordem das apresentações do projeto final?', respostas: [
    { autor: 'lider', texto: 'Vai ser sorteada no início da aula. São 15 minutos pra apresentar e mais 5 de perguntas da banca.' },
    { autor: 'marina.ramos', texto: 'Dá pra usar o notebook da gente ou tem que ser o do laboratório?' },
    { autor: 'lider', texto: 'Pode levar o seu, só testa o HDMI antes porque o projetor da sala 40 é chato.' },
  ] },
  { atividade: 'pp4doc', autor: 'lider', texto: 'Lembrando: essa entrega não vale ponto, mas sem ela o grupo não apresenta no dia 18.', respostas: [
    { autor: 'mario.teles', texto: 'O manual do usuário entra nessa entrega também?' },
    { autor: 'lider', texto: 'Entra sim, junto com o diagrama de classes atualizado e o README.' },
  ] },
  { atividade: 'qui4b', autor: 'ariel.chaves', texto: 'Vai cair substituição em aromáticos ou só adição e eliminação?', respostas: [
    { autor: 'arthur.ribeiro', texto: 'Ele falou que cai o capítulo 9 inteiro, então aromáticos também.' },
    { autor: 'ariel.chaves', texto: 'Valeu! Vou fazer um resumo das reações e mando no grupo da turma.' },
  ] },
  { atividade: 'ihs4b', autor: 'henrique.costa', texto: 'A prova final vai ser no laboratório 20 mesmo?', respostas: [
    { autor: 'lider', texto: 'Isso, nos dois horários de terça. Leva a ISO num pendrive por garantia.' },
  ] },
  { atividade: 'red4b', autor: 'marina.ramos', texto: 'O simulado é na folha oficial de 30 linhas e só vale caneta preta.', respostas: [
    { autor: 'mellanie.rodrigues', texto: 'Vai ter texto motivador igual no ENEM?' },
    { autor: 'marina.ramos', texto: 'Vai sim, a professora falou em quatro textos motivadores.' },
  ] },
  { atividade: 'emp4b', autor: 'emanuel.rangel', texto: 'Cada grupo precisa levar banner ou pode ser cartaz?', respostas: [
    { autor: 'gabriel.marques', texto: 'No regulamento está banner OU cartaz, os dois valem.' },
    { autor: 'emanuel.rangel', texto: 'Então vamos de cartaz mesmo.' },
  ] },
  { atividade: 'sihs4b', autor: 'marcos.benedito', texto: 'Quem precisar de ESP32 a mais, o laboratório 47 tem alguns pra emprestar até sexta.', respostas: [
    { autor: 'lucas.carmo', texto: 'Tem sensor de umidade também?' },
    { autor: 'marcos.benedito', texto: 'Só o DHT11. O de umidade do solo acabou.' },
  ] },
  { atividade: 'por4b', autor: 'sophia.costa', texto: 'Divisão dos poetas: Cacaso, Chacal, Ana Cristina Cesar, Paulo Leminski e Francisco Alvim. Confiram no grupo de vocês.', respostas: [
    { autor: 'pedro.magalhaes', texto: 'A gente ficou com o Leminski, certo?' },
    { autor: 'sophia.costa', texto: 'Certo!' },
  ] },
  { atividade: 'ing4c', autor: 'mellanie.rodrigues', texto: 'O simulado final tem 15 questões de interpretação e vale 5 pontos.' },
  { atividade: 'fis4c', autor: 'felipe.nascimento', texto: 'Precisa entregar relatório ou só a folha de dados?', respostas: [
    { autor: 'carlos.araujo', texto: 'Só a folha preenchida, mas com os cálculos do índice de refração.' },
  ] },
  { atividade: 'mat4b', autor: 'pedro.magalhaes', texto: 'Alguém conseguiu fazer a 14? A da elipse com centro fora da origem.', respostas: [
    { autor: 'vitor.azevedo', texto: 'Completa quadrado nos dois termos primeiro. Fica (x − 2)²/9 + (y + 1)²/4 = 1.' },
    { autor: 'pedro.magalhaes', texto: 'Agora deu certo, valeu!' },
  ] },
  { atividade: 'fis4b', autor: 'felipe.nascimento', texto: 'A questão 7 foi anulada, todo mundo ganhou o ponto.', respostas: [
    { autor: 'andre.nunes', texto: 'Então a prova continua valendo 15?' },
    { autor: 'felipe.nascimento', texto: 'Continua, ele só redistribuiu o valor da questão.' },
  ] },
  { atividade: 'qui4a', autor: 'ariel.chaves', texto: 'As notas do seminário de polímeros já estão no SIGAA.' },
  { atividade: 'his4b', autor: 'caio.carvalho', texto: 'Ele vai devolver as provas corrigidas na próxima aula.', respostas: [
    { autor: 'jordan.santos', texto: 'Vai ter vista de prova?' },
    { autor: 'caio.carvalho', texto: 'Vai, no fim da aula.' },
  ] },
  { atividade: 'soc4b', autor: 'rian.aires', texto: 'Quem faltou na prova tem até o fim do bimestre pra pedir segunda chamada na coordenação.' },
  { atividade: 'mat4a', autor: 'pedro.magalhaes', texto: 'O gabarito da prova de circunferência está na pasta da turma.' },
  { atividade: 'emp4a', autor: 'emanuel.rangel', texto: 'Quem ainda não exportou o plano do pnbox, lembra de mandar em PDF.', respostas: [
    { autor: 'alessandro.goncalves', texto: 'Precisa mandar os cenários junto ou só o plano?' },
    { autor: 'emanuel.rangel', texto: 'Tudo num PDF só, cenários no final.' },
  ] },
  { atividade: 'red4a', autor: 'marina.ramos', texto: 'As redações voltaram corrigidas com a nota de cada uma das cinco competências.' },
  { atividade: 'ihs3a', autor: 'lider', texto: 'Pra quem for estudar pra prova final: o roteiro dessa prova prática é uma boa revisão de usuários e compartilhamentos.' },
];

// ---------------------------------------------------------------- notas de cada aluno
// cada aluno tem um nível geral, afinidade com cada matéria e uma tendência ao longo do ano,
// mais uma variação por avaliação. Tudo sai de uma semente fixa: rodar de novo gera as mesmas notas

function sementeDe(texto) {
  let h = 1779033703 ^ texto.length;
  for (let i = 0; i < texto.length; i++) {
    h = Math.imul(h ^ texto.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

// os níveis vão de 50% a 96% e são sorteados entre os colegas; o líder tem um perfil fixo
const PERFIS = (() => {
  const colegas = ALUNOS.filter(a => a.chave !== 'lider')
    .map(a => ({ chave: a.chave, ordem: sementeDe('ordem:' + a.chave)() }))
    .sort((a, b) => a.ordem - b.ordem);
  const perfis = {};
  colegas.forEach(({ chave }, i) => {
    const aleatorio = sementeDe('perfil:' + chave);
    const afinidade = {};
    for (const m of Object.keys(MATERIAS)) afinidade[m] = (aleatorio() - 0.5) * 0.26;
    perfis[chave] = {
      nivel: 0.5 + (0.46 * i) / (colegas.length - 1),
      afinidade,
      tendencia: (aleatorio() - 0.4) * 0.08, // ganho (ou perda) por bimestre
      lancaTudo: aleatorio() > 0.12, // alguns não lançam todas as notas no app
    };
  });
  perfis.lider = {
    nivel: 0.85,
    afinidade: { IHS: 0.1, SIHS: 0.08, PP: 0.12, ING: 0.04, POR: 0, RED: 0.03, QUI: -0.07, FIS: -0.03, MAT: 0, HIS: 0.02, SOC: 0.01, EMP: 0.05 },
    tendencia: 0.015,
    lancaTudo: true,
  };
  return perfis;
})();

const bimestreDa = data => PERIODOS.findIndex(p => data >= p.dataInicio && data <= p.dataFim);
const arredondar = (valor, maximo) => Math.min(maximo, Math.max(0, Math.round(valor * 2) / 2));

function notaDe(chaveAluno, chaveAvaliacao, materia, data, maximo) {
  const perfil = PERFIS[chaveAluno];
  const aleatorio = sementeDe(`nota:${chaveAluno}:${chaveAvaliacao}`);
  const variacao = (aleatorio() + aleatorio() + aleatorio() - 1.5) * 0.12;
  const proporcao = perfil.nivel + perfil.afinidade[materia] + perfil.tendencia * bimestreDa(data) + variacao;
  return arredondar(Math.min(1, Math.max(0.15, proporcao)) * maximo, maximo);
}

const NOTAS = (() => {
  const notas = {};
  for (const aluno of ALUNOS) {
    const perfil = PERFIS[aluno.chave];
    const pular = sementeDe('pular:' + aluno.chave);
    notas[aluno.chave] = {
      atividades: ATIVIDADES
        .filter(a => a.valor > 0 && a.data <= NOTAS_ATE)
        .filter(() => perfil.lancaTudo || pular() > 0.3)
        .map(a => ({ chave: a.chave, valorObtido: notaDe(aluno.chave, a.chave, a.materia, a.data, a.valor) })),
      avulsas: AVULSAS
        .filter(() => perfil.lancaTudo || pular() > 0.3)
        .map(n => ({ ...n, valorObtido: notaDe(aluno.chave, 'avulsa:' + n.materia, n.materia, n.data, n.valorMaximo) })),
    };
  }
  return notas;
})();

// ---------------------------------------------------------------- caderno
// cada aluno coloca no caderno parte das atividades que ainda estão abertas, com status variados

const ABERTAS = ATIVIDADES.filter(a => a.data > NOTAS_ATE);

function cadernoDe(chaveAluno) {
  const aleatorio = sementeDe('caderno:' + chaveAluno);
  const itens = [];
  for (const a of ABERTAS) {
    const ehCriador = a.criador === chaveAluno;
    if (chaveAluno !== 'lider' && !ehCriador && aleatorio() > 0.75) continue;
    const jaPassou = a.data < HOJE;
    const sorteio = aleatorio();
    const status = jaPassou ? 'concluido'
      : sorteio < 0.3 ? 'nao_iniciada'
      : sorteio < 0.8 ? 'em_andamento'
      : 'concluido';
    itens.push({ chave: a.chave, adicionar: !ehCriador, status });
  }
  return itens;
}

// ---------------------------------------------------------------- conferência dos dados

function somarDias(data, dias) {
  const d = new Date(data + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

function prazoDaTarefa(tarefa) {
  if (tarefa.diasAntes === undefined) return undefined;
  const prazo = somarDias(ATIVIDADE[tarefa.atividade].data, -tarefa.diasAntes);
  return prazo >= HOJE ? prazo : undefined;
}

function conferir() {
  const erros = [];
  const avisos = [];

  const emails = new Set();
  for (const a of ALUNOS) {
    if (emails.has(a.email)) erros.push(`e-mail repetido: ${a.email}`);
    emails.add(a.email);
  }
  if (ALUNOS.length > 50) erros.push('a sala aceita no máximo 50 alunos');
  if (Object.keys(MATERIAS).length > 30) erros.push('a sala aceita no máximo 30 matérias');

  const chavesAtividade = new Set();
  const somaPorMateriaEBimestre = {};
  for (const a of ATIVIDADES) {
    if (chavesAtividade.has(a.chave)) erros.push(`atividade repetida: ${a.chave}`);
    chavesAtividade.add(a.chave);
    if (!MATERIAS[a.materia]) erros.push(`${a.chave}: matéria ${a.materia} não existe`);
    if (!ALUNO[a.criador]) erros.push(`${a.chave}: criador ${a.criador} não existe`);
    if (a.valor < 0 || a.valor > 15) erros.push(`${a.chave}: valor ${a.valor} fora de 0 a 15`);
    if (a.titulo.length > 150) erros.push(`${a.chave}: título com mais de 150 caracteres`);
    if (a.descricao.length > 1000) erros.push(`${a.chave}: descrição com mais de 1000 caracteres`);
    const b = bimestreDa(a.data);
    if (b < 0) { erros.push(`${a.chave}: ${a.data} fora dos bimestres`); continue; }
    const chave = `${a.materia}|${b}`;
    somaPorMateriaEBimestre[chave] = (somaPorMateriaEBimestre[chave] || 0) + a.valor;
    const diaDaSemana = new Date(a.data + 'T12:00:00Z').getUTCDay();
    if (!DIAS_DA_AULA[a.materia].includes(diaDaSemana)) avisos.push(`${a.chave}: ${a.data} não cai em dia de aula de ${a.materia}`);
  }
  for (const n of AVULSAS) {
    const b = bimestreDa(n.data);
    if (b < 0) erros.push(`avulsa de ${n.materia}: data fora dos bimestres`);
    if (n.data > HOJE) erros.push(`avulsa de ${n.materia}: data no futuro`);
    if (n.descricao.length > 150) erros.push(`avulsa de ${n.materia}: descrição longa`);
    const chave = `${n.materia}|${b}`;
    somaPorMateriaEBimestre[chave] = (somaPorMateriaEBimestre[chave] || 0) + n.valorMaximo;
  }
  for (const [chave, soma] of Object.entries(somaPorMateriaEBimestre)) {
    const [materia, b] = chave.split('|');
    if (soma > PERIODOS[b].pontuacaoMaxima) erros.push(`${materia} no ${+b + 1}º bimestre soma ${soma} pontos (máximo ${PERIODOS[b].pontuacaoMaxima})`);
  }
  for (const m of Object.keys(MATERIAS)) {
    PERIODOS.forEach((p, b) => {
      const soma = somaPorMateriaEBimestre[`${m}|${b}`] || 0;
      if (soma !== p.pontuacaoMaxima) avisos.push(`${m} no ${b + 1}º bimestre distribui ${soma} de ${p.pontuacaoMaxima} pontos`);
    });
  }

  for (const g of GRUPOS) {
    const pessoas = [g.criador, ...g.membros];
    if (new Set(pessoas).size !== pessoas.length) erros.push(`${g.nome}: membro repetido`);
    for (const p of pessoas) if (!ALUNO[p]) erros.push(`${g.nome}: aluno ${p} não existe`);
    if (g.nome.length > 150) erros.push(`${g.nome}: nome longo`);
    for (const t of g.tarefas) {
      if (!ATIVIDADE[t.atividade]) erros.push(`${g.nome}: atividade ${t.atividade} não existe`);
      if (!pessoas.includes(t.para)) erros.push(`${g.nome}: tarefa "${t.titulo}" pra quem não está no grupo`);
      if (!['pendente', 'em_andamento', 'concluido'].includes(t.status)) erros.push(`${g.nome}: status ${t.status}`);
      if (t.titulo.length > 150) erros.push(`${g.nome}: título de tarefa longo`);
    }
  }

  for (const c of COMENTARIOS) {
    if (!ATIVIDADE[c.atividade]) erros.push(`comentário em atividade inexistente: ${c.atividade}`);
    for (const x of [c, ...(c.respostas || [])]) {
      if (!ALUNO[x.autor]) erros.push(`autor de comentário não existe: ${x.autor}`);
      if (x.texto.length > 1000) erros.push('comentário com mais de 1000 caracteres');
    }
  }

  for (const [aluno, { atividades, avulsas }] of Object.entries(NOTAS)) {
    for (const n of atividades) {
      if (n.valorObtido < 0 || n.valorObtido > ATIVIDADE[n.chave].valor) erros.push(`${aluno}/${n.chave}: nota ${n.valorObtido} inválida`);
    }
    for (const n of avulsas) {
      if (n.valorObtido < 0 || n.valorObtido > n.valorMaximo) erros.push(`${aluno}/avulsa ${n.materia}: nota inválida`);
    }
  }

  return { erros, avisos };
}

function resumoDasNotas() {
  const linhas = ALUNOS.map(aluno => {
    const { atividades, avulsas } = NOTAS[aluno.chave];
    const porMateria = {};
    for (const n of atividades) {
      const a = ATIVIDADE[n.chave];
      porMateria[a.materia] ??= { obtido: 0, maximo: 0 };
      porMateria[a.materia].obtido += n.valorObtido;
      porMateria[a.materia].maximo += a.valor;
    }
    for (const n of avulsas) {
      porMateria[n.materia] ??= { obtido: 0, maximo: 0 };
      porMateria[n.materia].obtido += n.valorObtido;
      porMateria[n.materia].maximo += n.valorMaximo;
    }
    const percentuais = Object.values(porMateria).map(m => m.obtido / m.maximo);
    const media = percentuais.reduce((s, p) => s + p, 0) / percentuais.length;
    const abaixo = percentuais.filter(p => p < 0.6).length;
    return { nome: aluno.nome, notas: atividades.length + avulsas.length, media, abaixo };
  });
  return linhas.sort((a, b) => b.media - a.media);
}

// ---------------------------------------------------------------- acesso à API

async function chamar(metodo, caminho, { token, corpo, tentativas = 3 } = {}) {
  for (let tentativa = 1; ; tentativa++) {
    let resposta;
    try {
      resposta = await fetch(API + caminho, {
        method: metodo,
        headers: {
          ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
        signal: AbortSignal.timeout(90_000),
      });
    } catch (erro) {
      // nem chegou resposta (ex: o Render ainda está acordando)
      if (tentativa >= tentativas) throw erro;
      console.log(`  API não respondeu (${erro.message}), tentando de novo...`);
      await new Promise(r => setTimeout(r, 5_000));
      continue;
    }
    const texto = await resposta.text();
    let dados = null;
    try { dados = texto ? JSON.parse(texto) : null; } catch { dados = null; }
    if (resposta.ok) return dados;

    // 502/503/504 costumam ser o Render engasgando: espera um pouco e repete
    if ([502, 503, 504].includes(resposta.status) && tentativa < tentativas) {
      await new Promise(r => setTimeout(r, 3_000 * tentativa));
      continue;
    }
    const erro = new Error(`${metodo} ${caminho} → ${resposta.status}: ${dados?.message || texto.slice(0, 300)}`);
    erro.status = resposta.status;
    erro.mensagem = dados?.message || '';
    throw erro;
  }
}

// roda fn em cada item, no máximo `limite` ao mesmo tempo
async function emParalelo(itens, limite, fn) {
  let proximo = 0;
  const trabalhadores = Array.from({ length: Math.min(limite, itens.length) }, async () => {
    while (proximo < itens.length) {
      const i = proximo++;
      await fn(itens[i], i);
    }
  });
  await Promise.all(trabalhadores);
}

async function garantirConta({ nome, email }, senha) {
  try {
    await chamar('POST', '/usuarios', { corpo: { nome, email, senha } });
  } catch (erro) {
    if (!(erro.status === 400 && /cadastrado/i.test(erro.mensagem))) throw erro;
  }
  try {
    const login = await chamar('POST', '/usuarios/autenticar', { corpo: { email, senha } });
    return { token: login.token, id: login.usuario.id };
  } catch (erro) {
    if (erro.status === 401) throw new Error(`A conta ${email} já existe com outra senha. Use a senha certa ou outro e-mail.`);
    throw erro;
  }
}

// ---------------------------------------------------------------- execução

async function main() {
  const { erros, avisos } = conferir();
  if (erros.length) {
    console.error('Os dados têm problemas:\n  ' + erros.join('\n  '));
    process.exit(1);
  }

  const totalNotas = Object.values(NOTAS).reduce((s, n) => s + n.atividades.length + n.avulsas.length, 0);
  const totalComentarios = COMENTARIOS.reduce((s, c) => s + 1 + (c.respostas?.length || 0), 0);
  const totalTarefas = GRUPOS.reduce((s, g) => s + g.tarefas.length, 0);

  if (SO_VERIFICAR) {
    if (avisos.length) console.log('Avisos:\n  ' + avisos.join('\n  ') + '\n');
    console.log(`Sala "${NOME_SALA}" (hoje = ${HOJE}, notas até ${NOTAS_ATE})`);
    console.log(`  ${ALUNOS.length} alunos, ${Object.keys(MATERIAS).length} matérias, ${PERIODOS.length} bimestres`);
    console.log(`  ${ATIVIDADES.length} atividades (${ATIVIDADES.filter(a => a.data >= HOJE).length} ainda por vir)`);
    console.log(`  ${GRUPOS.length} grupos com ${totalTarefas} tarefas, ${totalComentarios} comentários`);
    console.log(`  ${totalNotas} notas lançadas no total\n`);
    console.log('Média de aproveitamento por aluno (matérias abaixo de 60%):');
    for (const l of resumoDasNotas()) {
      console.log(`  ${(l.media * 100).toFixed(1).padStart(5)}%  ${String(l.abaixo).padStart(2)} abaixo  ${String(l.notas).padStart(3)} notas  ${l.nome}`);
    }
    return;
  }

  if (!SENHA_LIDER) {
    console.error('Informe a senha do líder: node scripts/popular-sala-apresentacao.mjs --senha SUA_SENHA');
    process.exit(1);
  }

  console.log(`API: ${API}`);
  console.log('Acordando a API (no plano gratuito do Render pode levar até 1 minuto)...');
  await chamar('GET', `/usuarios/verificar-login?email=${encodeURIComponent(EMAIL_LIDER)}`, { tentativas: 12 });

  console.log(`Contas (${ALUNOS.length})...`);
  const pessoas = { lider: await garantirConta(ALUNO.lider, SENHA_LIDER) };
  const salasDoLider = await chamar('GET', '/salas', { token: pessoas.lider.token });
  if (salasDoLider.some(sala => sala.nome === NOME_SALA)) {
    console.log(`\nO líder já tem uma sala "${NOME_SALA}". Nada foi alterado para não duplicar os dados.`);
    console.log('Para criar outra, use --sala "outro nome" ou exclua a sala pelo app.');
    return;
  }
  // criar conta faz BCrypt, que pesa no Render, então vai com calma
  await emParalelo(ALUNOS.filter(a => a.chave !== 'lider'), 3, async aluno => {
    pessoas[aluno.chave] = await garantirConta(aluno, SENHA_COLEGAS);
  });
  const token = chave => pessoas[chave].token;

  console.log(`Sala "${NOME_SALA}"...`);
  const sala = await chamar('POST', '/salas', {
    token: token('lider'),
    corpo: {
      nome: NOME_SALA,
      tipoPeriodo: 'BIMESTRE',
      materias: Object.values(MATERIAS).map(nome => ({ nome })),
      periodos: PERIODOS,
    },
  });
  const idMateria = sigla => sala.materias.find(m => m.nome === MATERIAS[sigla]).id;

  // entram na ordem da lista de chamada
  for (const aluno of ALUNOS) {
    if (aluno.chave !== 'lider') {
      await chamar('POST', `/salas/entrar?codigoConvite=${sala.codigoConvite}`, { token: token(aluno.chave) });
    }
  }
  console.log(`  código de convite: ${sala.codigoConvite} (${ALUNOS.length} membros)`);

  console.log(`Atividades (${ATIVIDADES.length})...`);
  const idAtividade = {};
  for (const a of [...ATIVIDADES].sort((x, y) => x.data.localeCompare(y.data))) {
    const criada = await chamar('POST', '/atividades', {
      token: token(a.criador),
      corpo: {
        idSala: sala.id, idMateria: idMateria(a.materia), titulo: a.titulo,
        descricao: a.descricao, dataEntrega: a.data, valor: a.valor,
      },
    });
    idAtividade[a.chave] = criada.id;
  }

  console.log('Caderno de cada aluno...');
  await emParalelo(ALUNOS, PARALELO, async aluno => {
    for (const item of cadernoDe(aluno.chave)) {
      const id = idAtividade[item.chave];
      if (item.adicionar) await chamar('POST', `/atividades/${id}/caderno`, { token: token(aluno.chave) });
      if (item.status !== 'nao_iniciada') {
        await chamar('PUT', `/atividades/${id}/status?status=${item.status}`, { token: token(aluno.chave) });
      }
    }
  });

  console.log(`Grupos (${GRUPOS.length}) e tarefas (${totalTarefas})...`);
  for (const g of GRUPOS) {
    const grupo = await chamar('POST', '/grupos', { token: token(g.criador), corpo: { nome: g.nome, idSala: sala.id } });
    for (const membro of g.membros) {
      await chamar('POST', `/grupos/entrar?codigoConvite=${grupo.codigoConvite}`, { token: token(membro) });
    }
    for (const t of g.tarefas) {
      const tarefa = await chamar('POST', `/grupos/${grupo.id}/tarefas`, {
        token: token(g.criador),
        corpo: {
          titulo: t.titulo, idAtividade: idAtividade[t.atividade],
          idUsuarioAtribuido: pessoas[t.para].id, prazo: prazoDaTarefa(t),
        },
      });
      if (t.status !== 'pendente') {
        await chamar('PUT', `/tarefas/${tarefa.id}/status`, { token: token(t.para), corpo: { status: t.status } });
      }
    }
  }

  console.log(`Comentários (${totalComentarios})...`);
  for (const c of COMENTARIOS) {
    const id = idAtividade[c.atividade];
    const comentario = await chamar('POST', `/atividades/${id}/comentarios`, {
      token: token(c.autor), corpo: { texto: c.texto },
    });
    for (const r of c.respostas || []) {
      await chamar('POST', `/atividades/${id}/comentarios`, {
        token: token(r.autor), corpo: { texto: r.texto, idComentarioPai: comentario.id },
      });
    }
  }

  console.log(`Boletins (${totalNotas} notas, pode levar alguns minutos)...`);
  let lancadas = 0;
  await emParalelo(ALUNOS, PARALELO, async aluno => {
    const { atividades, avulsas } = NOTAS[aluno.chave];
    for (const n of atividades) {
      try {
        await chamar('POST', `/salas/${sala.id}/notas`, {
          token: token(aluno.chave), corpo: { idAtividade: idAtividade[n.chave], valorObtido: n.valorObtido },
        });
      } catch (erro) {
        if (erro.status !== 409) throw erro; // 409 = já lançada (ex: repetiu depois de um timeout)
      }
      lancadas++;
    }
    for (const n of avulsas) {
      await chamar('POST', `/salas/${sala.id}/notas`, {
        token: token(aluno.chave),
        corpo: { idMateria: idMateria(n.materia), descricao: n.descricao, valorMaximo: n.valorMaximo, data: n.data, valorObtido: n.valorObtido },
      });
      lancadas++;
    }
    console.log(`  ${aluno.nome}: ok (${lancadas}/${totalNotas})`);
  });

  // lembrete 1 dia antes, pra já aparecer lembrete das atividades da semana
  const configuracao = await chamar('GET', '/notificacoes/configuracoes', { token: token('lider') });
  await chamar('PUT', '/notificacoes/configuracoes', { token: token('lider'), corpo: { ...configuracao, lembreteDias: 1 } });

  console.log(`
Pronto! Sala "${NOME_SALA}" criada.
  Código de convite: ${sala.codigoConvite}
  Líder: ${EMAIL_LIDER} (a senha que você informou)
  Colegas: <primeiro.ultimo>@example.com, senha ${SENHA_COLEGAS} (ex: ${ALUNO['marcos.benedito'].email})`);
}

main().catch(erro => {
  console.error(`\nFalhou: ${erro.message}`);
  process.exit(1);
});
