/* Projeto paralelo e apoio: Modelos, Prospecção, Clientes, Resultados, Financeiro */
(function () {
  'use strict';
  const PB = window.PB;
  const { esc, ico, S, today, addDays, fmtDM, rel, clip, sum, sel, brl, num } = PB;
  const ui = () => PB.state.ui;
  const flt = g => { const F = ui().filters; return F[g] || (F[g] = {}); };
  const wk = () => PB.state.settings;
  const pname = k => (PB.PLATFORMS[k] || {}).n || k;
  const setF = (g, k, v) => { flt(g)[k] = v; PB.save(); PB.render(); };

  /* ========== MODELOS ========== */
  PB.schemas.templates = {
    create: 'Novo modelo', edit: 'Editar modelo', wide: true,
    defaults: () => ({ category: flt('tpl').cat || 'briefing', name: '', body: '' }),
    sub: 'Use {{campos entre chaves}} para o que muda a cada uso.',
    fields: [
      { k: 'name', label: 'Nome do modelo', req: true, span: 2 },
      { k: 'category', label: 'Categoria', type: 'select', options: PB.TEMPLATE_CATS },
      { k: 'body', label: 'Conteúdo do modelo', type: 'textarea', rows: 16 }
    ]
  };

  PB.views.modelos = {
    title: 'Modelos', sub: 'Briefings, calendário editorial, posts, reels, vídeos e propostas — copie, edite ou transforme em tarefa/publicação.',
    render() {
      const f = flt('tpl'); const cat = f.cat || '';
      let l = S().templates;
      if (cat) l = l.filter(t => t.category === cat);
      if (f.q) { const q = f.q.toLowerCase(); l = l.filter(t => (t.name + ' ' + t.body).toLowerCase().includes(q)); }
      const counts = c => S().templates.filter(t => !c || t.category === c).length;
      return `
      <div class="tabs scroll" role="tablist" aria-label="Categoria de modelo">
        ${[''].concat(Object.keys(PB.TEMPLATE_CATS)).map(k => `<button type="button" role="tab" aria-selected="${cat === k}" class="tab${cat === k ? ' on' : ''}" data-act="setTplCat" data-v="${k}">${k ? esc(PB.TEMPLATE_CATS[k]) : 'Todos'} <span class="count-pill">${counts(k)}</span></button>`).join('')}
      </div>
      <div class="filters"><input type="search" placeholder="Buscar modelo…" data-f="tpl.q" data-k="fq-tpl" value="${esc(f.q || '')}" aria-label="Buscar modelo"><span class="spacer"></span><button class="btn primary" type="button" data-act="newTpl">${ico('plus', 15)} Novo modelo</button></div>
      ${l.length ? `<div class="cards">${l.map(t => `<article class="card tpl"><div class="card-h"><h3>${esc(t.name)}</h3></div><span class="tag">${esc(PB.TEMPLATE_CATS[t.category] || t.category)}</span>
        <pre class="prev">${esc(clip(t.body, 360))}</pre>
        <div class="row-actions"><button class="btn small primary" type="button" data-act="copyTpl" data-id="${t.id}">${ico('copy', 14)} Copiar</button><button class="btn small" type="button" data-act="useTpl" data-id="${t.id}">${ico('arrow', 14)} ${['post', 'reel', 'video'].includes(t.category) ? 'Criar publicação' : 'Criar tarefa'}</button><span class="spacer"></span><button class="btn small ghost" type="button" data-act="editTpl" data-id="${t.id}" aria-label="Editar">${ico('edit', 14)}</button><button class="btn small ghost" type="button" data-act="dupTpl" data-id="${t.id}" aria-label="Duplicar">${ico('plus', 14)}</button></div></article>`).join('')}</div>`
        : '<div class="empty">Nenhum modelo aqui. Crie um novo ou limpe a busca.</div>'}`;
    }
  };
  PB.act.setTplCat = el => setF('tpl', 'cat', el.dataset.v);
  PB.act.newTpl = () => PB.edit('templates', null);
  PB.act.editTpl = el => PB.edit('templates', el.dataset.id);
  PB.act.copyTpl = el => { const t = PB.find('templates', el.dataset.id); if (t) PB.copy(t.body, 'Modelo copiado'); };
  PB.act.dupTpl = el => { const t = PB.find('templates', el.dataset.id); if (!t) return; const c = Object.assign({}, t, { id: PB.uid(), name: t.name + ' (cópia)' }); S().templates.push(c); PB.commit(); PB.edit('templates', c.id); };
  PB.act.useTpl = el => {
    const t = PB.find('templates', el.dataset.id); if (!t) return;
    if (['post', 'reel', 'video'].includes(t.category)) PB.edit('posts', null, { caption: t.body, notes: 'Modelo: ' + t.name });
    else PB.edit('tasks', null, { title: 'Preencher: ' + t.name, notes: t.body, frente: ['proposta', 'prospeccao'].includes(t.category) ? 'paralelo' : 'bruno' });
  };

  /* ========== PROSPECÇÃO ========== */
  PB.schemas.leads = {
    create: 'Novo prospect', edit: 'Editar prospect',
    defaults: () => ({ name: '', niche: '', contact: '', source: '', stage: 'mapeado', value: 0, service: '', nextDate: addDays(today(), 2), nextStep: '', lastContact: '', notes: '', lostReason: '' }),
    fields: [
      { k: 'name', label: 'Empresa / pessoa', req: true, span: 2 },
      { k: 'niche', label: 'Segmento' },
      { k: 'contact', label: 'Contato (WhatsApp, @, e-mail)' },
      { k: 'source', label: 'Origem', type: 'combo', options: ['Indicação', 'Instagram', 'LinkedIn', 'Evento', 'Prospecção ativa', 'Outro'] },
      { k: 'stage', label: 'Etapa', type: 'select', options: PB.STAGES },
      { k: 'service', label: 'Serviço de interesse' },
      { k: 'value', label: 'Valor potencial (R$/mês)', type: 'money' },
      { k: 'nextDate', label: 'Próximo contato', type: 'date' },
      { k: 'nextStep', label: 'Próximo passo', span: 2 },
      { k: 'lastContact', label: 'Último contato', type: 'date' },
      { k: 'lostReason', label: 'Motivo da perda (se perdido)' },
      { k: 'notes', label: 'Observações', type: 'textarea', rows: 3 }
    ],
    extra: rec => rec && rec.stage !== 'fechado' ? [{ label: 'Fechou → virar cliente', onClick: () => { PB.act.leadWon({ dataset: { id: rec.id } }); } }] : [],
    after: r => { if (r.stage === 'fechado' && !r.clientId) PB.act.leadWon({ dataset: { id: r.id } }, true); }
  };

  const OPEN_STAGES = ['mapeado', 'abordado', 'conversando', 'proposta', 'negociacao'];
  PB.views.prospeccao = {
    title: 'Prospecção', sub: 'Funil do projeto paralelo — um próximo passo com data para cada prospect.',
    render() {
      const f = flt('leads'); const t0 = today();
      let l = S().leads;
      if (f.q) { const q = f.q.toLowerCase(); l = l.filter(x => (x.name + ' ' + x.niche + ' ' + x.service + ' ' + x.nextStep + ' ' + x.notes).toLowerCase().includes(q)); }
      const open = S().leads.filter(x => OPEN_STAGES.includes(x.stage));
      const late = open.filter(x => x.nextDate && x.nextDate < t0).length;
      const cols = Object.keys(PB.STAGES).map(st => {
        const items = l.filter(x => x.stage === st).sort((a, b) => (a.nextDate || '9999').localeCompare(b.nextDate || '9999'));
        return `<section class="col" aria-label="${esc(PB.STAGES[st])}"><h3>${esc(PB.STAGES[st])} <span class="count-pill">${items.length}</span></h3>
          ${items.map(x => { const r = x.nextDate ? rel(x.nextDate) : null; return `<article class="lead">
            <button type="button" class="linkish" data-act="editRec" data-coll="leads" data-id="${x.id}">${esc(x.name)}</button>
            <p class="muted">${esc([x.niche, x.service].filter(Boolean).join(' · ') || '—')}</p>
            ${x.value ? `<p><b>${brl(x.value)}</b>/mês</p>` : ''}
            ${x.nextStep ? `<p class="step-s">${esc(x.nextStep)}</p>` : ''}
            ${r && OPEN_STAGES.includes(x.stage) ? `<span class="tag ${r.c}">${esc(r.t)}</span>` : ''}
            <div class="lead-a">${sel(PB.STAGES, x.stage, `class="inl" aria-label="Mover ${esc(x.name)} de etapa" data-e="leads|${x.id}|stage" data-r="1" data-k="ls${x.id}"`)}
            ${OPEN_STAGES.includes(x.stage) ? `<button class="btn small" type="button" data-act="leadContact" data-id="${x.id}" title="Registra contato hoje e agenda o próximo">${ico('check', 13)} Contato feito</button>` : ''}</div></article>`; }).join('') || '<p class="muted tiny">—</p>'}
        </section>`;
      }).join('');
      return `
      <div class="kpis">
        <div class="stat"><span>Prospects em aberto</span><strong>${open.length}</strong></div>
        <div class="stat"><span>Valor potencial (mensal)</span><strong>${brl(sum(open, x => x.value))}</strong></div>
        <div class="stat"><span>Propostas em aberto</span><strong>${open.filter(x => x.stage === 'proposta' || x.stage === 'negociacao').length}</strong></div>
        <div class="stat ${late ? 'warn' : ''}"><span>Follow-ups atrasados</span><strong>${late}</strong></div>
      </div>
      <div class="filters"><input type="search" placeholder="Buscar prospect…" data-f="leads.q" data-k="fq-leads" value="${esc(f.q || '')}" aria-label="Buscar prospect"><span class="spacer"></span><button class="btn primary" type="button" data-act="newLead">${ico('plus', 15)} Novo prospect</button></div>
      <p class="muted tiny">Meta de ritmo: contatar de ${wk().followUpDays} em ${wk().followUpDays} dias. Use os modelos de prospecção e de proposta (aba Modelos).</p>
      <div class="kanban">${cols}</div>`;
    }
  };
  PB.act.newLead = () => PB.edit('leads', null);
  PB.act.editRec = el => PB.edit(el.dataset.coll, el.dataset.id);
  PB.act.leadContact = el => {
    const l = PB.find('leads', el.dataset.id); if (!l) return;
    l.lastContact = today(); l.nextDate = addDays(today(), wk().followUpDays || 7);
    PB.commit(); PB.toast(`Contato registrado. Próximo em ${fmtDM(l.nextDate)}.`);
  };
  PB.act.leadWon = (el, silent) => {
    const l = PB.find('leads', el.dataset.id); if (!l) return;
    if (!l.clientId) {
      const c = { id: PB.uid(), name: l.name, service: l.service, type: 'recorrente', fee: l.value || 0, status: 'onboarding', start: today(), contact: l.contact, nextDate: addDays(today(), 2), nextStep: 'Enviar contrato e briefing inicial', notes: l.notes };
      S().clients.push(c); l.clientId = c.id;
    }
    l.stage = 'fechado';
    if (!silent) { PB.commit(); PB.toast('Prospect fechado — cliente criado em Clientes'); }
  };
  PB.hooks.leads = (r, f) => { if (f === 'stage' && r.stage === 'fechado' && !r.clientId) PB.act.leadWon({ dataset: { id: r.id } }, true); };

  /* ========== CLIENTES ========== */
  const CL_STATUS = { onboarding: 'Onboarding', ativo: 'Ativo', pausado: 'Pausado', encerrado: 'Encerrado' };
  PB.schemas.clients = {
    create: 'Novo cliente', edit: 'Editar cliente',
    defaults: () => ({ name: '', service: '', type: 'recorrente', fee: 0, status: 'onboarding', start: today(), contact: '', nextDate: '', nextStep: '', notes: '' }),
    fields: [
      { k: 'name', label: 'Cliente', req: true, span: 2 },
      { k: 'service', label: 'Serviço contratado' },
      { k: 'type', label: 'Tipo', type: 'select', options: { recorrente: 'Recorrente (mensal)', projeto: 'Projeto avulso' } },
      { k: 'fee', label: 'Valor (R$)', type: 'money' },
      { k: 'status', label: 'Situação', type: 'select', options: CL_STATUS },
      { k: 'start', label: 'Início', type: 'date' },
      { k: 'contact', label: 'Contato' },
      { k: 'nextDate', label: 'Próximo contato / entrega', type: 'date' },
      { k: 'nextStep', label: 'Próximo passo', span: 2 },
      { k: 'notes', label: 'Observações', type: 'textarea', rows: 3 }
    ]
  };
  PB.views.clientes = {
    title: 'Clientes', sub: 'Quem já contratou, o que foi combinado e qual é o próximo passo.',
    render() {
      const f = flt('clients'); let l = S().clients;
      if (f.status) l = l.filter(c => c.status === f.status);
      if (f.q) { const q = f.q.toLowerCase(); l = l.filter(c => (c.name + c.service + c.notes + c.nextStep).toLowerCase().includes(q)); }
      const act = S().clients.filter(c => ['ativo', 'onboarding'].includes(c.status));
      const mrr = sum(act.filter(c => c.type === 'recorrente'), c => c.fee);
      return `
      <div class="kpis">
        <div class="stat"><span>Clientes ativos</span><strong>${act.length}</strong></div>
        <div class="stat"><span>Receita recorrente mensal</span><strong>${brl(mrr)}</strong></div>
        <div class="stat"><span>Meta mensal de renda extra</span><strong>${brl(wk().incomeGoal)}</strong></div>
        <div class="stat"><span>Falta para a meta</span><strong>${brl(Math.max(0, wk().incomeGoal - mrr))}</strong></div>
      </div>
      <div class="filters"><input type="search" placeholder="Buscar cliente…" data-f="clients.q" data-k="fq-clients" value="${esc(f.q || '')}" aria-label="Buscar cliente">${sel({ '': 'Todas as situações', ...CL_STATUS }, f.status || '', 'data-f="clients.status" aria-label="Situação"')}<span class="spacer"></span><button class="btn primary" type="button" data-act="newClient">${ico('plus', 15)} Novo cliente</button></div>
      ${l.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Cliente</th><th>Serviço</th><th>Valor</th><th>Situação</th><th>Próximo passo</th><th><span class="sr">Ações</span></th></tr></thead><tbody>
        ${l.map(c => { const r = c.nextDate ? rel(c.nextDate) : null; return `<tr>
          <td data-label="Cliente"><button type="button" class="linkish" data-act="editRec" data-coll="clients" data-id="${c.id}">${esc(c.name)}</button><div class="muted tiny">${esc(c.contact || '')}</div></td>
          <td data-label="Serviço">${esc(c.service)}<div class="muted tiny">${c.type === 'recorrente' ? 'Recorrente' : 'Projeto'}${c.start ? ' · desde ' + esc(PB.fmtDMY(c.start)) : ''}</div></td>
          <td data-label="Valor">${brl(c.fee)}${c.type === 'recorrente' ? '<span class="muted tiny">/mês</span>' : ''}</td>
          <td data-label="Situação">${sel(CL_STATUS, c.status, `class="inl" aria-label="Situação" data-e="clients|${c.id}|status" data-r="1" data-k="cs${c.id}"`)}</td>
          <td data-label="Próximo passo">${esc(c.nextStep || '—')} ${r ? `<span class="tag ${r.c}">${esc(r.t)}</span>` : ''}</td>
          <td class="c-act"><button class="btn small ghost" type="button" data-act="clientBill" data-id="${c.id}" title="Cria um lançamento de receita prevista">${ico('dollar', 14)} Lançar</button></td></tr>`; }).join('')}
      </tbody></table></div>` : `<div class="empty">${S().clients.length ? 'Nenhum cliente com esses filtros.' : 'Ainda sem clientes — o projeto está em estruturação. Quando fechar o primeiro, ele aparece aqui (ou ao marcar um prospect como “Fechou”).'}</div>`}`;
    }
  };
  PB.act.newClient = () => PB.edit('clients', null);
  PB.act.clientBill = el => {
    const c = PB.find('clients', el.dataset.id); if (!c) return;
    PB.edit('finance', null, { type: 'receita', category: 'Cliente', desc: `${c.name} — ${c.service || 'serviço'}`, value: c.fee, client: c.name, status: 'previsto', date: today() });
  };

  /* ========== RESULTADOS ========== */
  PB.schemas.results = {
    create: 'Registrar resultado', edit: 'Editar resultado',
    defaults: () => ({ date: today(), platform: 'instagram', frente: 'bruno', title: '', link: '', reach: 0, views: 0, likes: 0, comments: 0, shares: 0, saves: 0, clicks: 0, followers: 0, notes: '' }),
    fields: [
      { k: 'title', label: 'Publicação / campanha', req: true, span: 2 },
      { k: 'date', label: 'Data da publicação', type: 'date' },
      { k: 'platform', label: 'Plataforma', type: 'select', options: Object.fromEntries(PB.PKEYS.map(k => [k, pname(k)])) },
      { k: 'frente', label: 'Perfil', type: 'select', options: PB.FRENTE },
      { k: 'link', label: 'Link' },
      { k: 'reach', label: 'Alcance', type: 'number', step: 1, min: 0 },
      { k: 'views', label: 'Visualizações', type: 'number', step: 1, min: 0 },
      { k: 'likes', label: 'Curtidas', type: 'number', step: 1, min: 0 },
      { k: 'comments', label: 'Comentários', type: 'number', step: 1, min: 0 },
      { k: 'shares', label: 'Compartilhamentos', type: 'number', step: 1, min: 0 },
      { k: 'saves', label: 'Salvamentos', type: 'number', step: 1, min: 0 },
      { k: 'clicks', label: 'Cliques / assinaturas', type: 'number', step: 1, min: 0 },
      { k: 'followers', label: 'Novos seguidores', type: 'number', step: 1 },
      { k: 'notes', label: 'Aprendizado / observações', type: 'textarea', rows: 2 }
    ]
  };
  const inter = r => (r.likes || 0) + (r.comments || 0) + (r.shares || 0) + (r.saves || 0);

  PB.views.resultados = {
    title: 'Resultados', sub: 'O que funcionou: alcance, interações, cliques e seguidores por publicação e plataforma.',
    render() {
      const f = flt('results'); const range = f.range || '30'; const since = range === 'all' ? '' : addDays(today(), -(+range));
      let l = S().results.filter(r => (!since || r.date >= since) && (!f.platform || r.platform === f.platform) && (!f.frente || r.frente === f.frente));
      l = l.slice().sort((a, b) => b.date.localeCompare(a.date));
      const reach = sum(l, r => r.reach), it = sum(l, inter), clicks = sum(l, r => r.clicks), fol = sum(l, r => r.followers);
      const rate = reach ? it / reach * 100 : 0;
      const byP = PB.PKEYS.map(k => { const x = l.filter(r => r.platform === k); return { k, n: x.length, reach: sum(x, r => r.reach), it: sum(x, inter) }; }).filter(x => x.n);
      const maxR = Math.max(1, ...byP.map(x => x.reach));
      const top = l.slice().sort((a, b) => inter(b) - inter(a)).slice(0, 5);
      return `
      <div class="filters">
        ${sel({ 7: 'Últimos 7 dias', 30: 'Últimos 30 dias', 90: 'Últimos 90 dias', all: 'Todo o período' }, range, 'data-f="results.range" aria-label="Período"')}
        ${sel({ '': 'Todas as plataformas', ...Object.fromEntries(PB.PKEYS.map(k => [k, pname(k)])) }, f.platform || '', 'data-f="results.platform" aria-label="Plataforma"')}
        ${sel({ '': 'Todos os perfis', ...PB.FRENTE_SHORT }, f.frente || '', 'data-f="results.frente" aria-label="Perfil"')}
        <span class="spacer"></span><button class="btn primary" type="button" data-act="newResult">${ico('plus', 15)} Registrar resultado</button>
      </div>
      <div class="kpis">
        <div class="stat"><span>Publicações medidas</span><strong>${l.length}</strong></div>
        <div class="stat"><span>Alcance total</span><strong>${num(reach)}</strong></div>
        <div class="stat"><span>Interações</span><strong>${num(it)}</strong><small class="sm">${rate.toFixed(1).replace('.', ',')}% do alcance</small></div>
        <div class="stat"><span>Cliques / assinaturas</span><strong>${num(clicks)}</strong></div>
        <div class="stat"><span>Novos seguidores</span><strong>${num(fol)}</strong></div>
      </div>
      ${l.length ? `<div class="two">
        <section class="card"><div class="card-h"><h2>Alcance por plataforma</h2></div>${byP.map(x => `<div class="cad"><span>${PB.platBadge(x.k)}</span><div class="bar"><i style="width:${x.reach / maxR * 100}%"></i></div><b>${num(x.reach)}</b></div>`).join('')}</section>
        <section class="card"><div class="card-h"><h2>Top 5 por interações</h2></div><ol class="toplist">${top.map(r => `<li><button type="button" class="linkish" data-act="editRec" data-coll="results" data-id="${r.id}">${esc(clip(r.title, 48))}</button> <span class="muted">${esc(pname(r.platform))}</span> <b>${num(inter(r))}</b></li>`).join('')}</ol></section>
      </div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Data</th><th>Publicação</th><th>Plataforma</th><th>Alcance</th><th>Interações</th><th>Taxa</th><th>Cliques</th><th>Seguidores</th><th><span class="sr">Ações</span></th></tr></thead><tbody>
        ${l.map(r => `<tr><td data-label="Data">${fmtDM(r.date)}</td><td data-label="Publicação"><button type="button" class="linkish" data-act="editRec" data-coll="results" data-id="${r.id}">${esc(clip(r.title, 60))}</button>${r.notes ? `<div class="muted tiny">${esc(clip(r.notes, 80))}</div>` : ''}</td><td data-label="Plataforma">${PB.platBadge(r.platform)}</td><td data-label="Alcance">${num(r.reach)}</td><td data-label="Interações">${num(inter(r))}</td><td data-label="Taxa">${r.reach ? (inter(r) / r.reach * 100).toFixed(1).replace('.', ',') + '%' : '—'}</td><td data-label="Cliques">${num(r.clicks)}</td><td data-label="Seguidores">${num(r.followers)}</td><td class="c-act"><button class="btn icon ghost" type="button" data-act="delResult" data-id="${r.id}" aria-label="Excluir">${ico('trash', 15)}</button></td></tr>`).join('')}
      </tbody></table></div>` : '<div class="empty">Nenhum resultado neste período. Depois de publicar, registre alcance e interações para descobrir o que repetir.</div>'}`;
    }
  };
  PB.act.newResult = () => PB.edit('results', null);
  PB.act.delResult = el => PB.remove('results', el.dataset.id);
  PB.act.addResult = el => {
    const p = PB.find('posts', el.dataset.id); if (!p) return;
    PB.edit('results', null, { platform: p.platform, frente: p.frente, date: p.publishedAt || p.date || today(), title: clip(p.title || p.caption || p.format, 70), link: p.link });
  };

  /* ========== FINANCEIRO ========== */
  const CAT_REC = ['Cliente (mensalidade)', 'Projeto avulso', 'Freela', 'Outros'];
  const CAT_DESP = ['Ferramentas', 'Impostos / MEI', 'Equipamento', 'Marketing próprio', 'Cursos', 'Outros'];
  PB.schemas.finance = {
    create: 'Novo lançamento', edit: 'Editar lançamento',
    defaults: () => ({ date: today(), type: 'receita', category: 'Cliente (mensalidade)', desc: '', value: 0, status: 'previsto', client: '' }),
    fields: [
      { k: 'desc', label: 'Descrição', req: true, span: 2 },
      { k: 'type', label: 'Tipo', type: 'select', options: { receita: 'Receita (entrada)', despesa: 'Despesa (saída)' } },
      { k: 'value', label: 'Valor (R$)', type: 'money' },
      { k: 'date', label: 'Data', type: 'date' },
      { k: 'status', label: 'Situação', type: 'select', options: { previsto: 'Previsto', realizado: 'Realizado (pago/recebido)' } },
      { k: 'category', label: 'Categoria', type: 'combo', options: v => v.type === 'despesa' ? CAT_DESP : CAT_REC },
      { k: 'client', label: 'Cliente (se houver)' }
    ]
  };
  PB.views.financeiro = {
    title: 'Financeiro', sub: 'Controle simples da renda extra: entradas, saídas e meta mensal do projeto paralelo.',
    render() {
      const m = ui().finMonth, f = flt('fin');
      const inM = S().finance.filter(x => x.date.slice(0, 7) === m);
      const recReal = sum(inM.filter(x => x.type === 'receita' && x.status === 'realizado'), x => x.value);
      const recPrev = sum(inM.filter(x => x.type === 'receita' && x.status === 'previsto'), x => x.value);
      const despReal = sum(inM.filter(x => x.type === 'despesa' && x.status === 'realizado'), x => x.value);
      const despPrev = sum(inM.filter(x => x.type === 'despesa' && x.status === 'previsto'), x => x.value);
      const res = recReal - despReal, proj = recReal + recPrev - despReal - despPrev;
      const goal = wk().incomeGoal || 0, pct = goal ? Math.max(0, Math.min(100, res / goal * 100)) : 0;
      let l = inM.slice();
      if (f.type) l = l.filter(x => x.type === f.type);
      if (f.status) l = l.filter(x => x.status === f.status);
      l.sort((a, b) => a.date.localeCompare(b.date));
      const months = Array.from({ length: 6 }, (_, i) => PB.addMonths(m, i - 5));
      const series = months.map(mm => { const x = S().finance.filter(y => y.date.slice(0, 7) === mm && y.status === 'realizado'); return { mm, r: sum(x.filter(y => y.type === 'receita'), y => y.value), d: sum(x.filter(y => y.type === 'despesa'), y => y.value) }; });
      const mx = Math.max(1, ...series.map(s => Math.max(s.r, s.d)));
      return `
      <div class="weeknav">
        <button class="btn icon" type="button" data-act="finNav" data-d="-1" aria-label="Mês anterior">${ico('left')}</button>
        <div class="weeknav-t"><strong>${esc(PB.monthLabel(m))}</strong>${m !== today().slice(0, 7) ? '<button class="btn small" type="button" data-act="finNav" data-d="0">Mês atual</button>' : ''}</div>
        <button class="btn icon" type="button" data-act="finNav" data-d="1" aria-label="Próximo mês">${ico('right')}</button>
      </div>
      <div class="kpis">
        <div class="stat ok"><span>Receita recebida</span><strong>${brl(recReal)}</strong><small class="sm">+ ${brl(recPrev)} prevista</small></div>
        <div class="stat"><span>Despesas pagas</span><strong>${brl(despReal)}</strong><small class="sm">+ ${brl(despPrev)} prevista</small></div>
        <div class="stat ${res < 0 ? 'warn' : ''}"><span>Resultado do mês</span><strong>${brl(res)}</strong><small class="sm">Projeção: ${brl(proj)}</small></div>
        <div class="stat"><span>Meta de renda extra</span><strong>${brl(goal)}</strong><div class="mini-bar"><i style="width:${pct}%"></i></div><small class="sm">${Math.round(pct)}% da meta</small></div>
      </div>
      <section class="card"><div class="card-h"><h2>Últimos 6 meses (realizado)</h2><span class="legend"><span><i class="sw spent"></i>Receita</span><span><i class="sw exp"></i>Despesa</span></span></div>
        <div class="bars6" role="img" aria-label="Receita e despesa realizadas nos últimos seis meses">${series.map(s => `<div class="b6"><div class="b6-c"><i class="r" style="height:${s.r / mx * 100}%" title="Receita ${brl(s.r)}"></i><i class="d" style="height:${s.d / mx * 100}%" title="Despesa ${brl(s.d)}"></i></div><span>${PB.MONTHS[+s.mm.slice(5, 7) - 1].slice(0, 3)}</span></div>`).join('')}</div></section>
      <div class="filters">
        ${sel({ '': 'Entradas e saídas', receita: 'Só receitas', despesa: 'Só despesas' }, f.type || '', 'data-f="fin.type" aria-label="Tipo"')}
        ${sel({ '': 'Todas as situações', previsto: 'Previstos', realizado: 'Realizados' }, f.status || '', 'data-f="fin.status" aria-label="Situação"')}
        <span class="spacer"></span><button class="btn primary" type="button" data-act="newFin">${ico('plus', 15)} Novo lançamento</button>
      </div>
      ${l.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Valor</th><th>Situação</th><th><span class="sr">Ações</span></th></tr></thead><tbody>
        ${l.map(x => `<tr><td data-label="Data">${fmtDM(x.date)}</td><td data-label="Descrição"><button type="button" class="linkish" data-act="editRec" data-coll="finance" data-id="${x.id}">${esc(x.desc)}</button>${x.client ? `<div class="muted tiny">${esc(x.client)}</div>` : ''}</td><td data-label="Categoria">${esc(x.category)}</td><td data-label="Valor" class="${x.type === 'receita' ? 'pos' : 'neg'}">${x.type === 'receita' ? '+' : '−'} ${brl(x.value)}</td><td data-label="Situação">${sel({ previsto: 'Previsto', realizado: x.type === 'receita' ? 'Recebido' : 'Pago' }, x.status, `class="inl" aria-label="Situação" data-e="finance|${x.id}|status" data-r="1" data-k="fs${x.id}"`)}</td><td class="c-act"><button class="btn icon ghost" type="button" data-act="delFin" data-id="${x.id}" aria-label="Excluir">${ico('trash', 15)}</button></td></tr>`).join('')}
      </tbody></table></div>` : '<div class="empty">Nenhum lançamento neste mês.</div>'}
      <p class="muted tiny">Controle apenas do projeto paralelo. Para conciliar impostos e emissão de nota, consulte seu contador.</p>`;
    }
  };
  PB.act.finNav = el => { const d = +el.dataset.d; ui().finMonth = d === 0 ? today().slice(0, 7) : PB.addMonths(ui().finMonth, d); PB.commit(); };
  PB.act.newFin = () => PB.edit('finance', null, { date: ui().finMonth === today().slice(0, 7) ? today() : ui().finMonth + '-01' });
  PB.act.delFin = el => PB.remove('finance', el.dataset.id);
  PB.act.finReceived = el => { const x = PB.find('finance', el.dataset.id); if (x) { x.status = 'realizado'; PB.commit(); PB.toast('Recebimento confirmado'); } };
})();
