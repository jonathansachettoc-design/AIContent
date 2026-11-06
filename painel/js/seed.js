/* Dados de exemplo (todos marcados com demo:true e removíveis em "Dados") e modelos reutilizáveis */
(function () {
  'use strict';
  const PB = window.PB;

  PB.TEMPLATE_CATS = {
    briefing: 'Briefings',
    calendario: 'Calendário editorial',
    post: 'Posts',
    reel: 'Reels',
    video: 'Vídeos',
    proposta: 'Propostas comerciais',
    prospeccao: 'Prospecção e clientes'
  };

  /* Modelos padrão: ficam no painel como itens normais (editáveis, duplicáveis, excluíveis). */
  PB.baseTemplates = () => [
    {
      category: 'briefing', name: 'Briefing — Pacote completo (Reels + legenda + 5 stories + WhatsApp)',
      body: `BRIEFING — PACOTE DE CONTEÚDO
Tema / ideia bruta: {{tema}}
Pilar: {{Segurança Pública | Causa Animal | Ação legislativa | Bastidores}}
Data-alvo e janela: {{data}} · {{janela}}

FATOS VALIDADOS (fonte + data, 2026)
- {{dado 1 — fonte — link}}
- {{dado 2 — fonte — link}}

OBJETIVO
{{indignar contra a impunidade | mobilizar | prestar contas | informar}}

AÇÃO DO DEPUTADO (a solução concreta)
{{projeto de lei, requerimento, fiscalização, denúncia, ofício…}}

CTA PRINCIPAL
{{assinar petição | compartilhar | comentar | seguir}}

ENTREGÁVEIS
1) Reels 30s — Gancho (0–3s) · Problema (3–15s) · Solução/Ação (15–27s) · CTA (27–30s)
2) Legenda de feed com CTA de engajamento ou assinatura
3) 5 stories — 1 Fato · 2 Opinião · 3 Enquete · 4 Bastidores/Ação · 5 Link/CTA
4) Resumo de WhatsApp para design e assessoria

TOM
Firme e autoritário, humano com as vítimas, sem juridiquês.

CUIDADOS
{{imagens sensíveis, menores, direito de uso, termos jurídicos}}

RESPONSÁVEIS E PRAZOS
Roteiro: {{quem}} até {{quando}} · Arte/vídeo: {{quem}} até {{quando}} · Aprovação: {{quem}} até {{quando}}`
    },
    {
      category: 'briefing', name: 'Briefing curto — Post para X e Threads',
      body: `BRIEFING CURTO
Tese em uma frase: {{tese}}
Dado que sustenta (com fonte): {{dado}}
Ação / posição do Deputado: {{ação}}
Pergunta para o Threads (gera resposta): {{pergunta}}
CTA: {{CTA}}
Janela: {{data}} · {{janela}}
Responsável: {{nome}}`
    },
    {
      category: 'briefing', name: 'Briefing — Vídeo (YouTube / Shorts)',
      body: `BRIEFING DE VÍDEO
Formato: {{Shorts | vídeo longo | live}}
Título provisório (até 100 caracteres): {{título}}
Promessa do vídeo (o que a pessoa leva): {{promessa}}
Estrutura: Gancho → Contexto → Prova/dado → Ação do Deputado → CTA
Fontes e dados (2026): {{fontes}}
Material de apoio (imagens, trechos, tribuna, entrevistas): {{material}}
Capa / thumbnail: {{ideia}}
Descrição: resumo + fontes + links + CTA
Responsáveis: Roteiro {{}} · Edição {{}} · Capa {{}} · Aprovação {{}}
Prazo de entrega: {{data}}`
    },
    {
      category: 'calendario', name: 'Calendário editorial — Semana',
      body: `CALENDÁRIO EDITORIAL — SEMANA {{dd/mm a dd/mm}}
REGRA: conteúdo próprio primeiro; repost e collab só entram em janelas livres.

SEG — {{pilar}}: {{tema}} → X · Instagram · Threads
TER — {{pilar}}: {{tema}} → TikTok · Instagram (stories)
QUA — {{pilar}}: {{tema}} → X · Threads · YouTube Shorts
QUI — {{pilar}}: {{tema}} → Instagram (Reels) · TikTok
SEX — Prestação de contas / balanço da semana → Instagram · X
SÁB — Bastidores / causa animal → Stories · Threads
DOM — Descanso (apenas monitoramento e respostas)

Metas da semana: {{N}} conteúdos próprios · {{N}} reposts · {{N}} collabs
Aprovação até: {{dia/hora}}`
    },
    {
      category: 'calendario', name: 'Calendário editorial — Mês (pilares)',
      body: `CALENDÁRIO EDITORIAL — {{mês/ano}}
Pilares e peso: Segurança Pública {{%}} · Causa Animal {{%}} · Ação legislativa {{%}} · Bastidores {{%}} · Prestação de contas {{%}}
Datas fixas / efemérides: {{lista}}
Pautas do Legislativo previstas: {{lista}}
Semana 1: {{foco}}
Semana 2: {{foco}}
Semana 3: {{foco}}
Semana 4: {{foco}}
Campanha em andamento (petição / mobilização): {{nome}} — meta: {{número}}`
    },
    {
      category: 'post', name: 'Post — Legenda de feed (indignação + ação + CTA)',
      body: `{{GANCHO em 1 linha — o fato que revolta}}

{{Contexto em 2–3 linhas, linguagem simples, sem juridiquês.}}

O que eu estou fazendo: {{ação do Deputado, concreta e verificável}}.

{{Frase de posicionamento firme, humana com a vítima.}}

👉 {{CTA: assine a petição / compartilhe / comente SIM}}
🔗 {{link}}`
    },
    {
      category: 'post', name: 'Post — X (até 280 caracteres) e Threads',
      body: `X: {{tese direta}}. {{dado}}. {{ação}}. {{CTA}}

THREADS: {{opinião em 2–3 frases}}

E você, {{pergunta aberta}}?`
    },
    {
      category: 'post', name: 'Post — Sequência de 5 stories',
      body: `STORY 1 — FATO: {{notícia em 1 frase + print/fonte}}
STORY 2 — OPINIÃO: {{posição firme do Deputado em vídeo curto}}
STORY 3 — ENQUETE: {{pergunta SIM/NÃO}}
STORY 4 — BASTIDORES / AÇÃO: {{o que está sendo feito agora}}
STORY 5 — LINK / CTA: {{petição, link na bio, compartilhe}}`
    },
    {
      category: 'reel', name: 'Reels 30s — Gancho + Problema + Ação',
      body: `REELS 30s
GANCHO (0–3s): {{frase que prende — pergunta, número ou fato chocante}}
PROBLEMA (3–15s): {{o que aconteceu / quem sofre / por que a impunidade permite}}
SOLUÇÃO / AÇÃO DO DEPUTADO (15–27s): {{o que o Deputado fez ou vai fazer}}
CTA (27–30s): {{assine, compartilhe, comente}}

Texto na tela: {{3 palavras-chave}}
Áudio / trilha: {{sem direitos de terceiros}}
Legenda: {{usar modelo de legenda de feed}}`
    },
    {
      category: 'video', name: 'Roteiro — Vídeo longo (YouTube)',
      body: `ROTEIRO — VÍDEO LONGO
0:00 Gancho: {{promessa + prova rápida}}
0:20 Contexto: {{o caso / o problema}}
1:30 O que a lei diz hoje e onde falha: {{linguagem simples}}
3:00 O que o Deputado propõe/fez: {{ação}}
5:00 Como o público ajuda: {{CTA}}
Encerramento: {{chamada final + próximo vídeo}}
Fontes na descrição: {{lista}}`
    },
    {
      category: 'proposta', name: 'Proposta comercial — Completa',
      body: `PROPOSTA COMERCIAL — {{Cliente}}
Data: {{data}} · Validade: {{15 dias}}

1. CONTEXTO E OBJETIVO
{{o que o cliente quer alcançar e o ponto de partida}}

2. DIAGNÓSTICO RÁPIDO
{{3 observações sobre presença digital atual}}

3. ESCOPO E ENTREGAS (mensal)
- {{N}} posts/reels por semana em {{plataformas}}
- Calendário editorial mensal
- Roteiros e legendas
- Relatório mensal de resultados

4. NÃO ESTÁ INCLUÍDO
{{tráfego pago, captação de vídeo presencial, etc.}}

5. PRAZOS E PROCESSO
Briefing → calendário (dia {{}}) → aprovação em {{}} horas → publicação.

6. INVESTIMENTO
{{R$ valor}} por mês · contrato mínimo de {{3}} meses · pagamento até dia {{}} via {{Pix/boleto}}

7. PRÓXIMO PASSO
Responder esta proposta até {{data}} para iniciar em {{data}}.`
    },
    {
      category: 'proposta', name: 'Proposta comercial — 1 página (enxuta)',
      body: `{{Cliente}} · Proposta de gestão de conteúdo
Objetivo: {{objetivo em 1 frase}}
Entregas por mês: {{N posts · N reels · calendário · relatório}}
Investimento: {{R$ / mês}} (mín. {{3}} meses)
Início: {{data}} · Validade: {{15 dias}}
Para aceitar, responda "de acordo" e eu envio o contrato e o briefing inicial.`
    },
    {
      category: 'prospeccao', name: 'Mensagem de prospecção — primeiro contato',
      body: `Oi {{nome}}, tudo bem? Vi o perfil da {{empresa}} e percebi {{observação específica e positiva}}.
Trabalho com conteúdo para redes sociais e vi uma oportunidade em {{ponto concreto}}.
Posso te mandar 2 ideias práticas, sem compromisso?`
    },
    {
      category: 'prospeccao', name: 'Follow-up de proposta',
      body: `Oi {{nome}}! Passando para saber se você conseguiu ver a proposta que enviei em {{data}}.
Se fizer sentido, podemos começar em {{data}}. Se preferir ajustar algo (escopo ou valor), me diga que eu adapto.`
    },
    {
      category: 'prospeccao', name: 'Relatório mensal ao cliente',
      body: `RELATÓRIO — {{Cliente}} · {{mês/ano}}
Publicações: {{N}} · Alcance: {{N}} · Interações: {{N}} · Cliques: {{N}} · Novos seguidores: {{N}}
Destaques: {{3 melhores conteúdos e por quê}}
O que não funcionou: {{aprendizado}}
Próximo mês: {{3 prioridades}}`
    }
  ];

  PB.demoData = () => {
    const t = PB.today(), d = n => PB.addDays(t, n), w = PB.weekStart(t);
    const D = o => Object.assign({ id: PB.uid(), demo: true }, o);
    const c = PB.defaultSettings().checklist;

    const tasks = [
      D({ title: 'Pacote do tema da semana (Reels 30s + legenda + 5 stories + resumo WhatsApp)', frente: 'bruno', prio: 'alta', status: 'doing', week: w, due: d(1), est: 2, spent: 0.5, next: 'Fechar gancho e validar dados 2026', notes: '' }),
      D({ title: 'Validar dados e fontes do tema (Perplexity/Manus) e registrar a fonte', frente: 'bruno', prio: 'alta', status: 'todo', week: w, due: d(0), est: 1, spent: 0, next: 'Conferir números oficiais de 2026', notes: '' }),
      D({ title: 'Adaptar o conteúdo-mãe para X, Threads e TikTok', frente: 'bruno', prio: 'media', status: 'todo', week: w, due: d(2), est: 1.5, spent: 0, next: 'Usar a aba "Adaptar conteúdo"', notes: '' }),
      D({ title: 'Revisar legendas antigas (3 anos) pendentes', frente: 'bruno', prio: 'media', status: 'todo', week: w, due: d(3), est: 1, spent: 0, next: 'Começar pelas que citam leis e números', notes: '' }),
      D({ title: 'Fechar a fila: confirmar o que foi publicado e o que aguarda confirmação', frente: 'bruno', prio: 'alta', status: 'todo', week: w, due: d(4), est: 0.5, spent: 0, next: '', notes: '' }),
      D({ title: 'Definir a oferta única do serviço (o que vendo, para quem, preço-base)', frente: 'paralelo', prio: 'alta', status: 'doing', week: w, due: d(2), est: 1.5, spent: 0.5, next: 'Escolher 1 nicho para começar', notes: '' }),
      D({ title: 'Montar lista de 20 prospects do nicho escolhido', frente: 'paralelo', prio: 'media', status: 'todo', week: w, due: d(4), est: 1, spent: 0, next: '', notes: '' }),
      D({ title: 'Escrever a proposta comercial modelo v1', frente: 'paralelo', prio: 'media', status: 'todo', week: w, due: d(5), est: 1, spent: 0, next: 'Partir do modelo da aba Modelos', notes: '' }),
      D({ title: 'Criar portfólio simples com amostras próprias (sem material do mandato)', frente: 'paralelo', prio: 'baixa', status: 'todo', week: w, due: '', est: 1.5, spent: 0, next: '', notes: '' })
    ];

    const P = o => Object.assign({ id: PB.uid(), demo: true, origin: 'proprio', frente: 'bruno', owner: '', cta: '', notes: '', link: '', publishedAt: '', pilar: '', check: {}, window: 'Flexível' }, o);
    const posts = [
      P({ platform: 'instagram', format: 'Reels', prio: 'alta', status: 'ready', date: d(1), window: 'Noite (19h–22h)', owner: 'Equipe de design', pilar: 'Causa Animal', caption: 'EXEMPLO — Impunidade não pode virar rotina. Quem maltrata um animal comete crime, e crime tem que ter consequência. Eu estou cobrando mudança na lei. Assine e compartilhe.', cta: 'Assine a petição (link na bio)', check: { c1: true, c2: true, c3: true, c4: true } }),
      P({ platform: 'x', format: 'Post', prio: 'alta', status: 'ready', date: d(1), window: 'Manhã (7h–10h)', owner: 'Eu', pilar: 'Causa Animal', caption: 'EXEMPLO — Maus-tratos a animais é crime. Impunidade é escolha. Estou cobrando punição e lei mais dura. Assine a petição e compartilhe.', cta: 'Link na bio' }),
      P({ platform: 'threads', format: 'Conversa / pergunta', prio: 'media', status: 'prod', date: d(1), window: 'Almoço (11h30–14h)', owner: 'Eu', pilar: 'Causa Animal', caption: 'EXEMPLO — Para você, qual deveria ser a pena para quem maltrata animal? Responde aqui.', cta: 'Responda nos comentários' }),
      P({ platform: 'tiktok', format: 'Vídeo vertical', prio: 'media', status: 'prod', date: d(2), window: 'Noite (19h–22h)', owner: 'Editor de vídeo', pilar: 'Segurança Pública', caption: 'EXEMPLO — Roteiro adaptado do Reels com gancho novo nos 2 primeiros segundos.', cta: 'Siga para acompanhar' }),
      P({ platform: 'youtube', format: 'Shorts', prio: 'baixa', status: 'idea', date: d(3), window: 'Tarde (15h–18h)', owner: 'Editor de vídeo', pilar: 'Segurança Pública', caption: '', cta: 'Inscreva-se' }),
      P({ platform: 'instagram', format: 'Stories', prio: 'alta', status: 'await', date: d(0), window: 'Manhã (7h–10h)', owner: 'Assessoria', pilar: 'Ação legislativa', caption: 'EXEMPLO — Sequência de 5 stories: fato, opinião, enquete, bastidores e link.', cta: 'Link no último story', notes: 'Aguardando OK final da assessoria' }),
      P({ platform: 'x', format: 'Quote / resposta', origin: 'repost', prio: 'baixa', status: 'idea', date: d(4), window: 'Flexível', owner: 'Eu', caption: '', notes: 'Repost de parceiro — só entra se houver janela livre' }),
      P({ platform: 'instagram', format: 'Collab (Reels)', origin: 'collab', prio: 'media', status: 'prod', date: d(5), window: 'Tarde (15h–18h)', owner: 'Assessoria', pilar: 'Causa Animal', caption: '', notes: 'Combinar data e legenda com o parceiro' }),
      P({ platform: 'instagram', format: 'Carrossel', prio: 'media', status: 'published', date: d(-2), window: 'Noite (19h–22h)', owner: 'Equipe de design', pilar: 'Prestação de contas', caption: 'EXEMPLO — Balanço da semana em 6 cards.', cta: 'Salve para consultar', publishedAt: d(-2), check: Object.fromEntries(c.map(x => [x.id, true])) }),
      P({ platform: 'x', format: 'Thread', prio: 'media', status: 'published', date: d(-3), window: 'Manhã (7h–10h)', owner: 'Eu', pilar: 'Ação legislativa', caption: 'EXEMPLO — Thread explicando o projeto em linguagem simples.', cta: 'Compartilhe', publishedAt: d(-3), check: Object.fromEntries(c.map(x => [x.id, true])) })
    ];

    const mother = D({
      title: 'Tema da semana (exemplo)', pilar: 'Causa Animal', frente: 'bruno', date: d(1), status: 'adaptando',
      hook: 'Maltratar animal é crime — e quase ninguém é punido.',
      message: 'A impunidade encoraja novos casos. Quem sofre é o animal e a família que o ama. Precisamos de punição de verdade.',
      facts: '[Inserir dado oficial de 2026 + fonte e link]',
      action: 'O Deputado cobra endurecimento da punição e fiscaliza a aplicação da lei.',
      cta: 'Assine a petição e compartilhe.', link: '',
      v: {
        x: { format: 'Post', title: '', text: '', script: '', cta: '' }, instagram: { format: 'Reels', title: '', text: '', script: '', cta: '' },
        threads: { format: 'Conversa / pergunta', title: '', text: '', script: '', cta: '' }, tiktok: { format: 'Vídeo vertical', title: '', text: '', script: '', cta: '' },
        youtube: { format: 'Shorts', title: '', text: '', script: '', cta: '' }
      }, queued: {}
    });

    const reviews = [D({
      platform: 'instagram', date: PB.addMonths(t.slice(0, 7), -37) + '-15', url: '',
      original: 'EXEMPLO FICTÍCIO — Em 2023, o projeto prevê pena de 2 a 5 anos. Hoje o Congresso vota e este ano vamos aprovar! Acesse www.exemplo.com.br e assine. @perfilantigo',
      revised: '', chk: {}, decision: 'pendente', status: 'pendente', notes: 'Substitua pelo texto real da legenda antiga.'
    })];

    const leads = [
      D({ name: 'Clínica veterinária [exemplo]', niche: 'Pet / saúde animal', contact: '@clinica_exemplo', source: 'Instagram', stage: 'abordado', value: 800, service: 'Gestão de Instagram', nextDate: d(1), nextStep: 'Enviar 2 ideias de conteúdo', lastContact: d(-2), notes: '', lostReason: '' }),
      D({ name: 'ONG de proteção animal [exemplo]', niche: 'Terceiro setor', contact: 'contato@ong.exemplo', source: 'Indicação', stage: 'conversando', value: 600, service: 'Calendário + Reels', nextDate: d(3), nextStep: 'Reunião de diagnóstico', lastContact: d(-1), notes: '', lostReason: '' }),
      D({ name: 'Loja pet de bairro [exemplo]', niche: 'Varejo local', contact: '(00) 00000-0000', source: 'Indicação', stage: 'proposta', value: 500, service: 'Pacote mensal básico', nextDate: d(0), nextStep: 'Follow-up da proposta enviada', lastContact: d(-5), notes: '', lostReason: '' }),
      D({ name: 'Escritório de advocacia [exemplo]', niche: 'Serviços jurídicos', contact: 'LinkedIn', source: 'LinkedIn', stage: 'mapeado', value: 1200, service: 'Conteúdo educativo', nextDate: d(5), nextStep: 'Fazer primeiro contato', lastContact: '', notes: '', lostReason: '' })
    ];

    const results = [
      D({ date: d(-2), platform: 'instagram', frente: 'bruno', title: 'Carrossel — balanço da semana (exemplo)', link: '', reach: 12400, views: 15800, likes: 980, comments: 74, shares: 210, saves: 165, clicks: 88, followers: 140, notes: 'Números fictícios para demonstração' }),
      D({ date: d(-3), platform: 'x', frente: 'bruno', title: 'Thread — projeto em linguagem simples (exemplo)', link: '', reach: 8200, views: 9100, likes: 410, comments: 36, shares: 120, saves: 40, clicks: 150, followers: 55, notes: 'Números fictícios para demonstração' }),
      D({ date: d(-9), platform: 'tiktok', frente: 'bruno', title: 'Vídeo vertical — gancho novo (exemplo)', link: '', reach: 21000, views: 26000, likes: 1900, comments: 120, shares: 330, saves: 210, clicks: 0, followers: 260, notes: 'Números fictícios para demonstração' })
    ];

    const m = t.slice(0, 7);
    const finance = [
      D({ date: m + '-02', type: 'despesa', category: 'Ferramentas', desc: 'Ferramentas de agendamento e design (exemplo)', value: 89.9, status: 'realizado', client: '' }),
      D({ date: m + '-05', type: 'despesa', category: 'Impostos / MEI', desc: 'Guia MEI (exemplo)', value: 75.9, status: 'realizado', client: '' }),
      D({ date: d(10), type: 'receita', category: 'Cliente', desc: 'Primeiro cliente — mensalidade prevista (exemplo)', value: 600, status: 'previsto', client: 'Loja pet de bairro [exemplo]' })
    ];

    return { tasks, posts, contents: [mother], reviews, leads, clients: [], results, finance };
  };

  PB.seed = () => {
    const st = PB.blank();
    Object.assign(st, PB.demoData());
    st.templates = PB.baseTemplates().map(x => Object.assign({ id: PB.uid() }, x));
    st.meta.demo = true;
    return st;
  };
})();
