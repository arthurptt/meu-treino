# Treino IA — Personal Trainer Inteligente

Um app (PWA) para iPhone que organiza musculação, HYROX e padel e adapta a recomendação do dia com base na sua recuperação. Ele funciona offline, guarda os dados no próprio aparelho e não depende de servidor nem de Apple Health.

## Instalar no iPhone (recomendado: GitHub Pages)

1. Crie um repositório no GitHub (ex.: `treino-ia`) e envie **todo o conteúdo desta pasta**: `index.html`, `manifest.webmanifest`, `sw.js` e as pastas `css/`, `js/` e `icons/`.
2. No repositório: **Settings → Pages → Source: Deploy from a branch → main / (root) → Save**.
3. Em 1 a 2 minutos o app fica em `https://SEU-USUARIO.github.io/treino-ia/`.
4. No iPhone, abra o endereço **no Safari**, toque em **Compartilhar → Adicionar à Tela de Início**.
5. Abra o app pelo ícone. Ele roda em tela cheia e funciona offline depois da primeira abertura.

> Os dados ficam salvos no app instalado, que tem um armazenamento separado do Safari. Use **Perfil → Exportar backup** de vez em quando e antes de trocar de celular. Para restaurar, use **Perfil → Restaurar backup**.

### Testar no computador
```bash
cd treino-ia
python3 -m http.server 8000
# abra http://localhost:8000
```

### Atualizar o app
Envie os arquivos novos ao repositório e altere `CACHE` em `sw.js` (por exemplo, `treino-ia-v2`). Na próxima abertura o app pega a versão nova. Seus dados continuam salvos.

## Uso diário

1. **Abra o app** e responda o check-in de 7 perguntas, que aparece sozinho uma vez por dia.
2. **Início** mostra a recomendação do dia (treino completo, reduzido, leve, recuperação, descanso, HYROX ou padel). Toque em "Por que esta recomendação?" para ver as regras que decidiram.
3. **Iniciar treino** abre a sessão com cargas sugeridas pelo seu histórico. Preencha kg, repetições e RIR (repetições na reserva) e marque ✓; o descanso começa a contar sozinho. Você também pode **trocar** o exercício (↔), anotar uma **dificuldade** ou marcar **dor**. Um exercício marcado com dor nunca mais é recomendado.
4. Para algo **não programado** (padel de última hora, por exemplo), toque em **+**. Ao salvar, a semana é recalculada e uma mensagem mostra o que mudou.
5. No **Calendário** você agenda aulas de HYROX, partidas de padel, dias fixos de musculação e sua disponibilidade (inclusive "indisponível"). As sugestões do motor aparecem tracejadas.
6. **Perfil → Exportar agenda** gera um arquivo .ics. O Calendário do iPhone avisa antes de cada atividade.

## Estrutura do código

| Arquivo | Responsabilidade |
|---|---|
| `js/library.js` | Biblioteca: 13 grupos musculares, 49 exercícios, divisões A/B/C, perfis de carga do HYROX (por estação), do padel e de outras atividades |
| `js/engine.js` | Motor de regras: carga de cada atividade, recuperação por músculo, cotovelo, recomendação diária, projeção da semana e estatísticas. Não acessa a tela nem o armazenamento, por isso dá para testar isolado |
| `js/store.js` | Persistência local (localStorage), migração de versão, exportação e importação de backup |
| `js/app.js` | Interface: 5 abas, check-in, sessão de treino, formulários, calendário, gráficos e perfil |
| `css/app.css` | Tema escuro e claro, layout mobile com safe areas do iPhone |
| `sw.js` / `manifest.webmanifest` | Instalação e funcionamento offline |

## Como o motor decide (regras explícitas)

Ordem de prioridade: segurança → recuperação → consistência → desenvolvimento muscular → condicionamento → flexibilidade.

- **Carga de cada atividade.** Na musculação, cada série concluída soma 1 ao músculo principal e 0,5 aos secundários. O peso da série depende do RIR: 0 → ×1,2; 1 → ×1,1; 2 → ×1,0; 3 → ×0,85; 4+ → ×0,7. No HYROX, a carga é distribuída pelas estações feitas e ajustada pela duração, pelo RPE e pela fadiga relatada. No padel, a carga recai sobre antebraço, ombros, pernas e core e é ajustada pela duração e pelo RPE.
- **Recuperação.** A carga residual cai exponencialmente, com constante de 22 a 32 h conforme o músculo. O percentual de recuperação é 100 × (1 − residual ÷ capacidade). Sono ruim deixa o decaimento 15% mais lento, e dor muscular relatada limita o percentual a 45–65%.
- **Check-in.** Contam como sinais: sono ruim, disposição baixa, cansaço alto, dor forte, 3 ou mais dias seguidos de atividade e atividade intensa no dia anterior. Com 3 ou mais sinais, o motor recomenda descanso; com 2, recuperação ativa; com 1, rebaixa o treino para reduzido. Nenhuma pontuação isolada libera o treino.
- **Escolha da divisão.** Entre as divisões ainda não feitas na semana, vence a que tem a maior média de recuperação dos músculos principais. Com média ≥78% e nenhum músculo abaixo de 60%, o treino é completo; com média ≥60%, reduzido; abaixo disso, atividade leve. Pernas são evitadas na véspera de HYROX, e A recebe pequena prioridade por causa do seu objetivo.
- **Cotovelo.** A partir de 3/10, o motor remove exercícios de alta exigência de preensão/punho; a partir de 5, também os de exigência moderada. Com 7 ou mais, ou piora em 3 registros seguidos, aparece um alerta para avaliação com fisioterapeuta ou médico. O app não diagnostica nem prescreve.
- **Sem compensação.** Atingida a meta semanal, o motor não acrescenta sessões. Há no máximo uma sessão de musculação por dia, e ela não é somada a HYROX ou padel no mesmo dia.

## Limitações desta versão

- **Notificações:** apps web no iPhone só recebem notificações push com um servidor. Por isso os lembretes funcionam assim: o check-in abre sozinho quando você abre o app, e as atividades viram alertas pelo arquivo .ics importado no Calendário.
- **Vídeos:** cada exercício tem um botão que abre uma busca no YouTube. Não há vídeos próprios dentro do app.
- **IA:** as explicações vêm das próprias regras, que são determinísticas. Uma camada de IA generativa para interpretar padrões pode ser adicionada depois, sem mexer nas regras de segurança.
- **Dados em um único aparelho:** não há sincronização. Para levar os dados a outro aparelho, use o backup em JSON.
