/* Biblioteca de exercícios, grupos musculares e perfis de carga das modalidades.
   Módulo puro de dados: sem DOM, sem armazenamento. */
(function (G) {
  'use strict';

  // tau = constante de recuperação (horas); cap = séries "duras" que levam o grupo a 0% de recuperação
  const MUSCLES = {
    dorsais:      { label: 'Dorsais',       short: 'Dorsais',   tau: 30, cap: 10 },
    trapezio:     { label: 'Trapézio',      short: 'Trapézio',  tau: 26, cap: 9 },
    ombros:       { label: 'Ombros',        short: 'Ombros',    tau: 26, cap: 9 },
    peito:        { label: 'Peitoral',      short: 'Peito',     tau: 30, cap: 10 },
    biceps:       { label: 'Bíceps',        short: 'Bíceps',    tau: 22, cap: 8 },
    triceps:      { label: 'Tríceps',       short: 'Tríceps',   tau: 22, cap: 8 },
    antebraco:    { label: 'Antebraço/punho', short: 'Antebraço', tau: 22, cap: 8 },
    quadriceps:   { label: 'Quadríceps',    short: 'Quadríceps', tau: 32, cap: 10 },
    posteriores:  { label: 'Posteriores de coxa', short: 'Posteriores', tau: 32, cap: 9 },
    gluteos:      { label: 'Glúteos',       short: 'Glúteos',   tau: 30, cap: 10 },
    panturrilhas: { label: 'Panturrilhas',  short: 'Panturr.',  tau: 22, cap: 8 },
    core:         { label: 'Abdômen/core',  short: 'Core',      tau: 22, cap: 8 },
    lombar:       { label: 'Lombar',        short: 'Lombar',    tau: 32, cap: 7 }
  };

  const GROUPS = [
    { id: 'costas', label: 'Costas', muscles: ['dorsais'] },
    { id: 'trapezio', label: 'Trapézio', muscles: ['trapezio'] },
    { id: 'ombros', label: 'Ombros', muscles: ['ombros'] },
    { id: 'peito', label: 'Peito', muscles: ['peito'] },
    { id: 'biceps', label: 'Bíceps', muscles: ['biceps'] },
    { id: 'triceps', label: 'Tríceps', muscles: ['triceps'] },
    { id: 'pernas', label: 'Pernas', muscles: ['quadriceps', 'posteriores', 'gluteos', 'panturrilhas'] },
    { id: 'core', label: 'Core/Lombar', muscles: ['core', 'lombar'] }
  ];

  // elbow: exigência de preensão/extensão de punho (0 baixa, 1 moderada, 2 alta) — usada só para
  // filtrar quando há desconforto no cotovelo; não é diagnóstico.
  const E = (id, name, primary, secondary, equipment, sets, reps, rest, elbow, cues, mistakes) =>
    ({ id, name, primary, secondary, equipment, sets, reps, rest, elbow, cues, mistakes });

  const EXERCISES = [
    // COSTAS
    E('puxada_frente', 'Puxada frontal na polia', 'dorsais', ['biceps', 'trapezio', 'antebraco'], 'Polia alta + barra', 3, '8-12', 90, 1,
      'Peito alto, puxe a barra até a parte de cima do peito levando os cotovelos para baixo e para trás. Controle a volta até alongar as dorsais.',
      'Jogar o tronco para trás para roubar; puxar com os braços em vez de cotovelos; não alongar em cima.'),
    E('barra_fixa', 'Barra fixa pronada', 'dorsais', ['biceps', 'antebraco', 'core'], 'Barra fixa (ou graviton)', 3, '6-10', 120, 2,
      'Comece pendurado com escápulas ativas, suba até o queixo passar a barra, desça controlado até extensão quase completa.',
      'Meias repetições; balançar o corpo; encolher os ombros nas orelhas.'),
    E('remada_curvada', 'Remada curvada com barra', 'dorsais', ['trapezio', 'lombar', 'biceps', 'posteriores'], 'Barra livre', 3, '8-10', 120, 1,
      'Tronco ~45°, coluna neutra, puxe a barra em direção ao umbigo apertando as escápulas.',
      'Arredondar a lombar; levantar o tronco a cada repetição; carga excessiva.'),
    E('remada_unilateral', 'Remada unilateral com halter', 'dorsais', ['trapezio', 'biceps'], 'Halter + banco', 3, '10-12', 90, 1,
      'Apoie mão e joelho no banco, puxe o halter em direção ao quadril, cotovelo junto ao corpo.',
      'Girar o tronco; puxar para o peito em vez do quadril.'),
    E('remada_baixa', 'Remada baixa na polia (triângulo)', 'dorsais', ['trapezio', 'biceps'], 'Polia baixa + triângulo', 3, '10-12', 90, 1,
      'Tronco firme e levemente inclinado, puxe o triângulo até o abdômen e segure 1 s.',
      'Balançar o tronco para frente e para trás; encolher os ombros.'),
    E('remada_apoio', 'Remada na máquina com apoio no peito', 'dorsais', ['trapezio', 'biceps'], 'Máquina de remada', 3, '10-12', 90, 0,
      'Peito encostado no apoio, puxe com os cotovelos e aperte as escápulas no final.',
      'Tirar o peito do apoio; amplitude curta.'),
    E('pullover_polia', 'Pullover na polia (braços estendidos)', 'dorsais', ['triceps', 'core'], 'Polia alta + barra/corda', 3, '12-15', 60, 0,
      'Braços quase estendidos, leve a barra até as coxas usando as dorsais.',
      'Dobrar demais os cotovelos e transformar em tríceps.'),
    // TRAPÉZIO / PARTE SUPERIOR
    E('encolhimento_halter', 'Encolhimento com halteres', 'trapezio', ['antebraco'], 'Halteres (straps opcionais)', 3, '10-15', 60, 1,
      'Eleve os ombros em direção às orelhas, segure 1 s no topo, desça alongando.',
      'Girar os ombros; amplitude curta com carga alta.'),
    E('encolhimento_smith', 'Encolhimento no Smith', 'trapezio', ['antebraco'], 'Smith', 3, '10-15', 60, 1,
      'Barra junto ao corpo, suba os ombros em linha reta e pause no topo.',
      'Usar as pernas para impulsionar; dobrar os cotovelos.'),
    E('y_raise', 'Elevação em Y no banco inclinado', 'trapezio', ['ombros'], 'Banco inclinado + halteres leves', 3, '12-15', 60, 0,
      'Peito no banco, braços em Y, eleve os halteres com polegares para cima levando as escápulas para baixo.',
      'Carga pesada demais; encolher os ombros.'),
    E('face_pull', 'Face pull', 'ombros', ['trapezio'], 'Polia + corda', 3, '12-15', 60, 0,
      'Puxe a corda em direção ao rosto abrindo as mãos e girando os ombros para fora.',
      'Puxar baixo demais; usar impulso do tronco.'),
    // OMBROS
    E('desenvolvimento_halter', 'Desenvolvimento com halteres sentado', 'ombros', ['triceps', 'trapezio'], 'Halteres + banco', 3, '8-12', 90, 0,
      'Banco a ~80°, empurre os halteres acima da cabeça sem bater um no outro, desça até a linha das orelhas.',
      'Arquear demais a lombar; descer pouco.'),
    E('desenvolvimento_maquina', 'Desenvolvimento na máquina', 'ombros', ['triceps'], 'Máquina de desenvolvimento', 3, '8-12', 90, 0,
      'Ajuste o banco para a pegada ficar na altura do ombro; empurre de forma controlada.',
      'Travar os cotovelos com impacto; banco mal ajustado.'),
    E('elevacao_lateral', 'Elevação lateral com halteres', 'ombros', ['trapezio'], 'Halteres', 3, '12-20', 60, 0,
      'Leve inclinação à frente, eleve os braços até a linha dos ombros liderando com os cotovelos.',
      'Balançar o corpo; subir acima do ombro encolhendo o trapézio.'),
    E('elevacao_lateral_polia', 'Elevação lateral na polia', 'ombros', [], 'Polia baixa', 3, '12-15', 60, 0,
      'Cabo passando por trás ou à frente do corpo, eleve até a linha do ombro com tensão constante.',
      'Usar impulso; carga alta demais.'),
    E('crucifixo_inverso', 'Crucifixo inverso (peck deck)', 'ombros', ['trapezio', 'dorsais'], 'Peck deck', 3, '12-15', 60, 0,
      'Braços quase estendidos, abra até a linha do corpo focando no deltoide posterior.',
      'Juntar escápulas com força e transformar em remada.'),
    E('rotacao_externa', 'Rotação externa com elástico', 'ombros', [], 'Elástico ou polia', 2, '15-20', 45, 0,
      'Cotovelo junto ao corpo a 90°, gire o antebraço para fora devagar. Exercício de estabilidade para ombro (padel).',
      'Afastar o cotovelo do corpo; carga alta.'),
    // PEITO
    E('supino_reto', 'Supino reto com barra', 'peito', ['triceps', 'ombros'], 'Barra + banco', 3, '6-10', 120, 0,
      'Escápulas retraídas, pés firmes, desça a barra até a linha do peito e empurre.',
      'Quicar a barra no peito; cotovelos muito abertos; tirar o quadril do banco.'),
    E('supino_maquina', 'Supino na máquina', 'peito', ['triceps', 'ombros'], 'Máquina de supino', 3, '8-12', 90, 0,
      'Ajuste o banco para a pegada ficar na linha do peito; empurre e controle a volta.',
      'Amplitude curta; ombros projetados para frente.'),
    E('supino_inclinado_halter', 'Supino inclinado com halteres', 'peito', ['ombros', 'triceps'], 'Halteres + banco inclinado', 3, '8-12', 90, 0,
      'Banco a 30°, desça os halteres alinhados ao peito superior e empurre convergindo.',
      'Banco inclinado demais (vira ombro); descer pouco.'),
    E('crossover', 'Crucifixo na polia (crossover)', 'peito', ['ombros'], 'Polias', 3, '12-15', 60, 0,
      'Cotovelos levemente flexionados, feche os braços em arco à frente do peito.',
      'Transformar em supino dobrando os cotovelos.'),
    E('flexao', 'Flexão de braços', 'peito', ['triceps', 'ombros', 'core'], 'Peso corporal', 3, '10-20', 60, 0,
      'Corpo em prancha, desça até o peito quase tocar o chão.',
      'Quadril caído; amplitude curta.'),
    E('paralelas', 'Mergulho nas paralelas', 'triceps', ['peito', 'ombros'], 'Paralelas', 3, '6-12', 90, 1,
      'Tronco levemente inclinado, desça até ~90° de cotovelo e empurre.',
      'Descer demais forçando o ombro.'),
    // BÍCEPS
    E('rosca_direta', 'Rosca direta com barra', 'biceps', ['antebraco'], 'Barra reta ou W', 3, '8-12', 75, 1,
      'Cotovelos fixos ao lado do corpo, suba sem balançar e desça em 2-3 s.',
      'Balançar o tronco; adiantar os cotovelos.'),
    E('rosca_alternada', 'Rosca alternada com halteres', 'biceps', ['antebraco'], 'Halteres', 3, '10-12', 60, 0,
      'Supine o punho durante a subida; controle a descida.',
      'Usar impulso; encurtar a amplitude.'),
    E('rosca_inclinada', 'Rosca no banco inclinado', 'biceps', [], 'Halteres + banco inclinado', 3, '10-12', 60, 0,
      'Braços pendurados atrás do tronco, suba sem mover os ombros. Ótimo alongamento da cabeça longa.',
      'Levar os ombros à frente.'),
    E('rosca_polia', 'Rosca na polia', 'biceps', [], 'Polia baixa', 3, '10-15', 60, 0,
      'Tensão constante; cotovelos fixos, segure 1 s no topo.',
      'Inclinar o tronco para trás.'),
    E('rosca_scott', 'Rosca Scott na máquina', 'biceps', [], 'Máquina Scott', 3, '10-12', 60, 0,
      'Axilas encostadas no apoio, desça quase até estender e suba controlado.',
      'Estender totalmente com impacto.'),
    E('rosca_martelo', 'Rosca martelo', 'biceps', ['antebraco'], 'Halteres ou corda', 3, '10-12', 60, 1,
      'Pegada neutra, cotovelos fixos, suba até o halter chegar próximo ao ombro.',
      'Balançar; apertar demais a pegada.'),
    // TRÍCEPS
    E('triceps_corda', 'Tríceps na polia com corda', 'triceps', [], 'Polia alta + corda', 3, '10-15', 60, 0,
      'Cotovelos colados ao corpo, estenda e abra a corda no final.',
      'Mover os cotovelos; inclinar o tronco sobre a polia.'),
    E('triceps_barra', 'Tríceps na polia com barra', 'triceps', [], 'Polia alta + barra', 3, '10-12', 60, 0,
      'Cotovelos fixos, estenda totalmente e controle a volta.',
      'Usar o peso do corpo.'),
    E('triceps_frances', 'Tríceps francês com halter', 'triceps', [], 'Halter', 3, '10-12', 75, 1,
      'Halter atrás da cabeça, cotovelos apontando para cima, estenda até quase travar.',
      'Abrir os cotovelos; arquear a lombar.'),
    E('triceps_overhead_polia', 'Tríceps acima da cabeça na polia', 'triceps', [], 'Polia + corda', 3, '10-15', 60, 0,
      'De costas para a polia, estenda os braços à frente/acima mantendo os cotovelos estáveis.',
      'Mover os ombros junto.'),
    E('supino_fechado', 'Supino com pegada fechada', 'triceps', ['peito', 'ombros'], 'Barra ou Smith', 3, '8-10', 90, 0,
      'Mãos na largura dos ombros, cotovelos junto ao corpo.',
      'Pegada estreita demais (punhos).'),
    // PERNAS
    E('agachamento', 'Agachamento livre', 'quadriceps', ['gluteos', 'lombar', 'core'], 'Barra + rack', 3, '6-10', 150, 0,
      'Pés na largura dos ombros, desça com controle até pelo menos a paralela mantendo a coluna neutra.',
      'Joelhos colapsando para dentro; calcanhar saindo do chão; perder a coluna neutra.'),
    E('leg_press', 'Leg press 45°', 'quadriceps', ['gluteos'], 'Leg press', 3, '10-12', 120, 0,
      'Desça até ~90° sem tirar o quadril do banco e empurre com o pé inteiro.',
      'Travar os joelhos; descer tanto que a lombar sai do apoio.'),
    E('hack', 'Agachamento no hack', 'quadriceps', ['gluteos'], 'Hack machine', 3, '8-12', 120, 0,
      'Costas apoiadas, desça controlado e suba sem travar os joelhos.',
      'Amplitude curta; joelhos para dentro.'),
    E('bulgaro', 'Agachamento búlgaro', 'quadriceps', ['gluteos', 'core'], 'Halteres + banco', 3, '8-10', 90, 1,
      'Pé de trás no banco, desça o joelho de trás em direção ao chão mantendo o tronco estável.',
      'Passo curto demais; joelho da frente colapsando.'),
    E('extensora', 'Cadeira extensora', 'quadriceps', [], 'Cadeira extensora', 3, '12-15', 60, 0,
      'Estenda totalmente e segure 1 s, desça controlado.',
      'Chutar a carga; tirar o quadril do banco.'),
    E('terra_romeno', 'Levantamento terra romeno', 'posteriores', ['gluteos', 'lombar', 'trapezio', 'antebraco'], 'Barra ou halteres', 3, '8-10', 120, 1,
      'Joelhos levemente flexionados, leve o quadril para trás deslizando a barra rente às pernas até sentir o alongamento.',
      'Arredondar a coluna; transformar em agachamento.'),
    E('mesa_flexora', 'Mesa flexora', 'posteriores', [], 'Mesa flexora', 3, '10-12', 60, 0,
      'Quadril colado no banco, flexione até o fim e controle a descida.',
      'Levantar o quadril; descer rápido.'),
    E('cadeira_flexora', 'Cadeira flexora', 'posteriores', [], 'Cadeira flexora', 3, '10-12', 60, 0,
      'Coxa travada, flexione totalmente e segure 1 s.',
      'Amplitude curta.'),
    E('hip_thrust', 'Elevação pélvica (hip thrust)', 'gluteos', ['posteriores'], 'Barra + banco ou máquina', 3, '8-12', 90, 0,
      'Escápulas no banco, queixo levemente recolhido, suba o quadril até alinhar com o tronco e contraia.',
      'Hiperestender a lombar no topo.'),
    E('panturrilha_pe', 'Panturrilha em pé', 'panturrilhas', [], 'Máquina ou Smith', 3, '10-15', 60, 0,
      'Desça até alongar totalmente, pause 1 s, suba ao máximo.',
      'Quicar no fundo; amplitude curta.'),
    E('panturrilha_sentado', 'Panturrilha sentado', 'panturrilhas', [], 'Máquina sentado', 3, '12-15', 60, 0,
      'Amplitude completa com pausa embaixo.',
      'Movimentos rápidos.'),
    // CORE / LOMBAR
    E('pallof', 'Pallof press', 'core', [], 'Polia ou elástico', 3, '10-12 (cada lado)', 45, 0,
      'De lado para a polia, empurre as mãos à frente resistindo à rotação.',
      'Girar o tronco; prender a respiração.'),
    E('abdominal_polia', 'Abdominal na polia (crunch)', 'core', [], 'Polia alta + corda', 3, '12-15', 60, 0,
      'Ajoelhado, flexione o tronco levando os cotovelos aos joelhos.',
      'Puxar com os braços; mexer o quadril.'),
    E('prancha', 'Prancha', 'core', ['ombros'], 'Peso corporal', 3, '30-60 s', 45, 0,
      'Antebraços no chão, corpo alinhado, contraia glúteos e abdômen.',
      'Quadril alto ou caído.'),
    E('elevacao_pernas', 'Elevação de pernas no apoio', 'core', [], 'Paralela/cadeira do capitão', 3, '10-15', 60, 0,
      'Costas no apoio, eleve as pernas sem balançar, retroverta o quadril no topo.',
      'Balançar; usar impulso.'),
    E('extensao_lombar', 'Extensão lombar (banco romano)', 'lombar', ['gluteos', 'posteriores'], 'Banco romano', 3, '12-15', 60, 0,
      'Desça controlado e suba até alinhar o corpo, sem hiperestender.',
      'Hiperextensão no topo; impulso.')
  ];

  const EX = {};
  EXERCISES.forEach(e => { EX[e.id] = e; });

  // Divisões: cada "slot" é uma posição do treino com candidatos em ordem de preferência.
  // A ordem dos slots é a ordem de prioridade quando o tempo é curto.
  const SPLITS = {
    A: {
      id: 'A', name: 'Treino A', title: 'Costas, trapézio e bíceps',
      objective: 'Hipertrofia de dorsais, trapézio e bíceps',
      primary: ['dorsais', 'trapezio', 'biceps'],
      slots: [
        ['puxada_frente', 'barra_fixa', 'pullover_polia'],
        ['remada_apoio', 'remada_curvada', 'remada_baixa', 'remada_unilateral'],
        ['encolhimento_halter', 'encolhimento_smith', 'y_raise'],
        ['rosca_inclinada', 'rosca_alternada', 'rosca_polia', 'rosca_direta'],
        ['remada_unilateral', 'remada_baixa', 'pullover_polia'],
        ['face_pull', 'y_raise', 'crucifixo_inverso'],
        ['rosca_scott', 'rosca_polia', 'rosca_martelo']
      ]
    },
    B: {
      id: 'B', name: 'Treino B', title: 'Peito, ombros e tríceps',
      objective: 'Hipertrofia de ombros, peitoral e tríceps',
      primary: ['peito', 'ombros', 'triceps'],
      slots: [
        ['desenvolvimento_halter', 'desenvolvimento_maquina'],
        ['supino_inclinado_halter', 'supino_reto', 'supino_maquina'],
        ['elevacao_lateral', 'elevacao_lateral_polia'],
        ['triceps_corda', 'triceps_barra'],
        ['supino_maquina', 'supino_reto', 'crossover', 'flexao'],
        ['triceps_overhead_polia', 'triceps_frances', 'supino_fechado'],
        ['crucifixo_inverso', 'rotacao_externa', 'elevacao_lateral_polia']
      ]
    },
    C: {
      id: 'C', name: 'Treino C', title: 'Pernas e core',
      objective: 'Força e massa de pernas e glúteos, estabilidade de core',
      primary: ['quadriceps', 'posteriores', 'gluteos'],
      slots: [
        ['agachamento', 'hack', 'leg_press'],
        ['terra_romeno', 'hip_thrust'],
        ['leg_press', 'bulgaro', 'extensora'],
        ['mesa_flexora', 'cadeira_flexora'],
        ['pallof', 'abdominal_polia', 'prancha'],
        ['panturrilha_pe', 'panturrilha_sentado'],
        ['extensao_lombar', 'elevacao_pernas']
      ]
    }
  };

  // HYROX: carga por estação (séries-equivalentes por grupo, intensidade moderada)
  const HYROX_STATIONS = {
    corrida:    { label: 'Corrida', load: { quadriceps: 1.5, posteriores: 1, panturrilhas: 2, gluteos: 1 } },
    skierg:     { label: 'SkiErg', load: { dorsais: 2, triceps: 1, ombros: 1, core: 1.5 } },
    sled_push:  { label: 'Sled push', load: { quadriceps: 3, gluteos: 2, panturrilhas: 1.5, ombros: 0.5, triceps: 0.5, core: 1 } },
    sled_pull:  { label: 'Sled pull', load: { dorsais: 2, biceps: 1.5, antebraco: 2, trapezio: 1, posteriores: 1, lombar: 1.5 } },
    burpee:     { label: 'Burpee broad jump', load: { peito: 1.5, triceps: 1, quadriceps: 1.5, gluteos: 1, core: 1, ombros: 1 } },
    remo:       { label: 'Remo ergômetro', load: { dorsais: 2, posteriores: 1, quadriceps: 1, biceps: 1, antebraco: 1, lombar: 1 } },
    farmers:    { label: 'Farmers carry', load: { antebraco: 3, trapezio: 3, core: 1.5, ombros: 0.5 } },
    lunges:     { label: 'Sandbag lunges', load: { quadriceps: 3, gluteos: 2.5, core: 1, lombar: 1, ombros: 0.5 } },
    wall_balls: { label: 'Wall balls', load: { quadriceps: 2.5, ombros: 2.5, gluteos: 1.5, triceps: 1, core: 1 } },
    bike:       { label: 'Bike', load: { quadriceps: 1.5, gluteos: 0.5, panturrilhas: 0.5 } },
    kettlebell: { label: 'Kettlebell / funcional', load: { gluteos: 1.5, posteriores: 1, ombros: 1, core: 1, antebraco: 1, lombar: 0.5 } }
  };

  // Perfil padrão de uma aula de 60 min, RPE 7, quando as estações não foram informadas
  const HYROX_DEFAULT = { quadriceps: 5, gluteos: 3.5, posteriores: 2, panturrilhas: 2.5, ombros: 2.5, dorsais: 2, core: 3, antebraco: 2, trapezio: 1.5, triceps: 1.5, peito: 1, biceps: 1, lombar: 1.5 };

  // Padel: 60 min, intensidade moderada (RPE 7)
  const PADEL_LOAD = { antebraco: 3, ombros: 2.5, quadriceps: 2, panturrilhas: 2, core: 1.5, gluteos: 1.5, triceps: 0.5, dorsais: 0.5 };

  const OTHER_TYPES = {
    corrida:   { label: 'Corrida', load: { quadriceps: 2.5, posteriores: 1.5, panturrilhas: 3, gluteos: 1.5 } },
    caminhada: { label: 'Caminhada', load: { panturrilhas: 0.8, quadriceps: 0.5 } },
    bike:      { label: 'Bike', load: { quadriceps: 2.5, gluteos: 1, panturrilhas: 1 } },
    futebol:   { label: 'Futebol', load: { quadriceps: 3, posteriores: 2.5, panturrilhas: 2.5, gluteos: 2, core: 1 } },
    natacao:   { label: 'Natação', load: { dorsais: 2, ombros: 2.5, triceps: 1, core: 1 } },
    mobilidade:{ label: 'Mobilidade/alongamento', load: {} },
    outra:     { label: 'Outra', load: { quadriceps: 1, core: 1, ombros: 0.5 } }
  };

  // Sessão de recuperação/atividade leve (texto fixo, sem carga relevante)
  const RECOVERY_SESSION = [
    { name: 'Caminhada leve ou bike leve', detail: '15–20 min em ritmo de conversa' },
    { name: 'Mobilidade de quadril e torácica', detail: '2 voltas · 8–10 repetições por movimento' },
    { name: 'Mobilidade de ombros (sem dor)', detail: 'Círculos, deslizamentos na parede · 2×10' },
    { name: 'Alongamentos leves', detail: 'Peitoral, dorsais, posteriores, panturrilhas · 30 s cada' },
    { name: 'Respiração / relaxamento', detail: '3–5 min' }
  ];

  G.Library = { MUSCLES, GROUPS, EXERCISES, EX, SPLITS, HYROX_STATIONS, HYROX_DEFAULT, PADEL_LOAD, OTHER_TYPES, RECOVERY_SESSION };
})(typeof window !== 'undefined' ? window : globalThis);
