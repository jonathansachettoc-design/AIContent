/* Operação de conteúdo: Semana, Próximos passos, Fila, Adaptar, Calendário, Revisão (3 anos) */
(function () {
  'use strict';
  const PB = window.PB;
  const { esc, ico, S, today, addDays, weekStart, fmtDM, fmtDow, rel, hrs, clip, sum, platBadge, sel } = PB;
  const ui = () => PB.state.ui;
  const flt = g => { const F = ui().filters; return F[g] || (F[g] = {}); };
  const wk = () => PB.state.settings;
  const pname = k => (PB.PLATFORMS[k] || {}).n || k;

  /* ========== esquemas (formulários) ========== */
  PB.schemas.tasks = {
    create: 'Nova tarefa', edit: 'Editar tarefa',
    defaults: () => ({ title: '', frente: 'bruno', prio: 'media', status: 'todo', week: ui().week, due: '', est: 1, spent: 0, next: '', notes: '' }),
    fields: [
      { k: 'title', label: 'Tarefa', req: true, span: 2 },
      { k: 'frente', label: 'Frente', type: 'select', options: PB.FRENTE },
      { k: 'prio', label: 'Prioridade', type: 'select', options: PB.PRIO },
      { k: 'status', label: 'Status', type: 'select', options: PB.TASK_STATUS },
      { k: 'due', label: 'Prazo', type: 'date' },
      { k: 'week', label: 'Semana de execução (qualquer dia da semana)', type: 'date', hint: 'Define em qual semana a tarefa entra no controle de horas.' },
      { k: 'est', label: 'Horas estimadas', type: 'number', step: 0.25, min: 0 },
      { k: 'spent', label: 'Horas gastas', type: 'number', step: 0.25, min: 0 },
      { k: 'next', label: 'Próximo passo', span: 2 },
      { k: 'notes', label: 'Observações', type: 'textarea', rows: 3 }
    ],
    after: r => { r.week = weekStart(r.week || r.due || today()); if (r.status === 'done' && !r.doneAt) r.doneAt = today(); }
  };
  PB.hooks.tasks = (r, f) => { if (f === 'status' && r.status === 'done' && !r.doneAt) r.doneAt = today(); if (f === 'week' && r.week) r.week = weekStart(r.week); };

  PB.schemas.posts = {
    create: 'Nova publicação', edit: 'Editar publicação', wide: true,
    defaults: () => ({ platform: flt('posts').platform || 'instagram', format: '', origin: 'proprio', prio: 'media', frente: 'bruno', status: 'idea', date: '', window: 'Flexível', owner: '', pilar: '', title: '', caption: '', cta: '', notes: '', link: '', publishedAt: '', check: {} }),
    fields: [
      { k: 'platform', label: 'Plataforma', type: 'select', options: Object.fromEntries(PB.PKEYS.map(k => [k, pname(k)])) },
      { k: 'format', label: 'Formato', type: 'combo', options: v => (PB.PLATFORMS[v.platform] || PB.PLATFORMS.x).formats },
      { k: 'origin', label: 'Origem do conteúdo', type: 'select', options: PB.ORIGIN, hint: 'Conteúdo próprio sai primeiro; repost e collab ocupam janelas livres.' },
      { k: 'prio', label: 'Prioridade', type: 'select', options: PB.PRIO },
      { k: 'frente', label: 'Perfil / frente', type: 'select', options: PB.FRENTE },
      { k: 'status', label: 'Status', type: 'select', options: PB.POST_STATUS },
      { k: 'date', label: 'Data prevista', type: 'date' },
      { k: 'window', label: 'Janela prevista', type: 'combo', options: () => wk().windows },
      { k: 'owner', label: 'Responsável', type: 'combo', options: () => wk().owners },
      { k: 'pilar', label: 'Pilar editorial', type: 'combo', options: () => wk().pilares },
      { k: 'title', label: 'Título (YouTube)', span: 2, hint: 'Opcional para as demais plataformas.' },
      { k: 'caption', label: 'Legenda final', type: 'textarea', rows: 6, limit: v => (PB.PLATFORMS[v.platform] || PB.PLATFORMS.x).limit },
      { k: 'cta', label: 'CTA (chamada para ação)', span: 2 },
      { k: 'notes', label: 'Observações', type: 'textarea', rows: 2 },
      { k: 'publishedAt', label: 'Publicado em', type: 'date' },
      { k: 'link', label: 'Link da publicação' }
    ],
    after: r => { if (r.status === 'published' && !r.publishedAt) r.publishedAt = today(); if (!r.format) r.format = (PB.PLATFORMS[r.platform] || {}).formats[0]; }
  };
  PB.hooks.posts = (r, f) => { if (f === 'status' && r.status === 'published' && !r.publishedAt) r.publishedAt = today(); };

  /* ========== SEMANA ========== */
  const hoursFor = w => { const v = wk().hoursByWeek[w]; return v == null ? wk().defaultHours : v; };
  const loadOf = t => t.status === 'done' ? (t.spent || t.est || 0) : Math.max(t.est || 0, t.spent || 0);
  const weekTasks = w => S().tasks.filter(t => t.week === w);

  function taskFiltered(w) {
    const f = flt('tasks');
    let l = weekTasks(w);
    if (f.frente) l = l.filter(t => t.frente === f.frente);
    if (f.status) l = l.filter(t => t.status === f.status);
    if (f.prio) l = l.filter(t => t.prio === f.prio);
    if (f.q) { const q = f.q.toLowerCase(); l = l.filter(t => (t.title + ' ' + t.next + ' ' + t.notes).toLowerCase().includes(q)); }
    return l.sort((a, b) => (a.status === 'done') - (b.status === 'done') || PB.PRIO_W[b.prio] - PB.PRIO_W[a.prio] || (a.due || '9999').localeCompare(b.due || '9999'));
  }

  function cutSuggestion(w) {
    const avail = hoursFor(w);
    let deficit = sum(weekTasks(w), loadOf) - avail;
    if (deficit <= 0.01) return [];
    const cand = weekTasks(w).filter(t => t.status === 'todo').sort((a, b) => PB.PRIO_W[a.prio] - PB.PRIO_W[b.prio] || (b.est || 0) - (a.est || 0));
    const out = [];
    for (const t of cand) { if (deficit <= 0.01) break; out.push(t); deficit -= (t.est || 0); }
    return out;
  }

  function hoursPanel(w) {
    const st = S().settings, avail = hoursFor(w), tasks = weekTasks(w);
    const load = sum(tasks, loadOf), spent = sum(tasks, t => t.spent), free = avail - load;
    const scale = Math.max(avail, load, spent, 1);
    const pc = x => Math.max(0, Math.min(100, x / scale * 100));
    const byF = f => sum(tasks.filter(t => t.frente === f), loadOf);
    let msg, cls = 'ok';
    if (load > avail + 0.01) { cls = 'bad'; msg = `Você comprometeu ${hrs(load - avail)} a mais do que tem. Adie ou corte tarefas.`; }
    else if (load < st.hoursMin) { cls = 'info'; msg = `Abaixo do mínimo de ${st.hoursMin} h: há espaço para puxar tarefas do backlog.`; }
    else { msg = free > 0.01 ? `Dentro da meta. Ainda cabem ${hrs(free)}.` : 'Semana fechada: horas totalmente alocadas.'; }
    const cut = cutSuggestion(w);
    return `<section class="card hours" aria-labelledby="hTitle">
      <div class="card-h"><h2 id="hTitle">Controle de horas</h2><span class="muted">Faixa de referência: ${st.hoursMin}–${st.hoursMax} h/semana</span></div>
      <div class="hours-grid">
        <div class="kpi"><label for="availIn">Horas disponíveis</label><div class="kpi-in"><input id="availIn" type="number" inputmode="decimal" min="${st.hoursMin}" max="${st.hoursMax}" step="0.5" value="${avail}" data-chg="hours" data-k="availIn"><span>h</span></div></div>
        <div class="kpi"><label>Comprometidas</label><strong class="${load > avail + 0.01 ? 'neg' : ''}">${hrs(load)}</strong></div>
        <div class="kpi"><label>Registradas</label><strong>${hrs(spent)}</strong></div>
        <div class="kpi"><label>Livres</label><strong class="${free < 0 ? 'neg' : 'pos'}">${hrs(free)}</strong></div>
      </div>
      <div class="hbar" role="img" aria-label="${hrs(spent)} registradas e ${hrs(load)} comprometidas de ${hrs(avail)} disponíveis">
        <div class="seg spent" style="width:${pc(spent)}%"></div><div class="seg plan" style="width:${pc(Math.max(0, load - spent))}%"></div>
        <span class="mark" style="left:${pc(avail)}%" title="Horas disponíveis"></span>
      </div>
      <div class="legend"><span><i class="sw spent"></i>Registradas</span><span><i class="sw plan"></i>Comprometidas (estimadas)</span><span><i class="sw mark"></i>Disponíveis</span></div>
      <p class="note ${cls}">${esc(msg)}</p>
      <div class="split"><span>${PB.FRENTE.bruno}: <b>${hrs(byF('bruno'))}</b></span><span>${PB.FRENTE.paralelo}: <b>${hrs(byF('paralelo'))}</b></span></div>
      ${cut.length ? `<div class="cut"><b>Sugestão de corte</b> (baixa prioridade, ainda não iniciadas): ${cut.map(t => `<em>${esc(clip(t.title, 46))} (${hrs(t.est)})</em>`).join(', ')}.
        <button class="btn small" data-act="postponeCut" type="button">Adiar sugeridas para a próxima semana</button></div>` : ''}
    </section>`;
  }

  function weekStrip(w) {
    const t0 = today();
    const cols = Array.from({ length: 7 }, (_, i) => addDays(w, i)).map(d => {
      const tasks = S().tasks.filter(t => t.due === d);
      const posts = S().posts.filter(p => p.date === d && p.status !== 'cancelled').sort((a, b) => PB.ORIGIN_RANK[a.origin] - PB.ORIGIN_RANK[b.origin]);
      const items = posts.map(p => `<button type="button" class="mini mini-p" data-p="${p.platform}" data-act="editPost" data-id="${p.id}" title="${esc(pname(p.platform) + ' · ' + p.format + ' — ' + PB.POST_STATUS[p.status])}"><i></i><span>${esc(p.format)}</span><b class="st st-${p.status}">${p.status === 'published' ? '✓' : p.status === 'await' ? '…' : ''}</b></button>`).join('') +
        tasks.map(t => `<button type="button" class="mini mini-t${t.status === 'done' ? ' done' : ''}" data-act="editTask" data-id="${t.id}"><span>${esc(clip(t.title, 34))}</span></button>`).join('');
      return `<div class="day${d === t0 ? ' today' : ''}"><div class="day-h"><b>${PB.dowOf(d)}</b> ${fmtDM(d)}</div>${items || '<span class="muted tiny">—</span>'}</div>`;
    }).join('');
    return `<section class="card" aria-label="Semana por dia"><div class="card-h"><h2>Semana por dia</h2><span class="muted">Prazos de tarefas e publicações previstas</span></div><div class="strip">${cols}</div></section>`;
  }

  function taskRow(t) {
    const done = t.status === 'done';
    const r = !done && t.due ? rel(t.due) : null;
    return `<tr class="${done ? 'is-done' : ''}">
      <td data-label="Concluir" class="c-chk"><input type="checkbox" aria-label="Concluir tarefa" ${done ? 'checked' : ''} data-chg="taskDone" data-id="${t.id}"></td>
      <td data-label="Tarefa" class="c-main"><input class="inl strong" aria-label="Título" data-e="tasks|${t.id}|title" data-k="tt${t.id}" value="${esc(t.title)}"><input class="inl sub" aria-label="Próximo passo" placeholder="Próximo passo…" data-e="tasks|${t.id}|next" data-k="tn${t.id}" value="${esc(t.next)}"></td>
      <td data-label="Frente">${sel(PB.FRENTE_SHORT, t.frente, `class="inl" aria-label="Frente" data-e="tasks|${t.id}|frente" data-r="1" data-k="tf${t.id}"`)}</td>
      <td data-label="Prioridade">${sel(PB.PRIO, t.prio, `class="inl prio-${t.prio}" aria-label="Prioridade" data-e="tasks|${t.id}|prio" data-r="1" data-k="tp${t.id}"`)}</td>
      <td data-label="Status">${sel(PB.TASK_STATUS, t.status, `class="inl" aria-label="Status" data-e="tasks|${t.id}|status" data-r="1" data-k="ts${t.id}"`)}</td>
      <td data-label="Prazo"><input type="date" class="inl" aria-label="Prazo" data-e="tasks|${t.id}|due" data-r="1" data-k="td${t.id}" value="${esc(t.due)}">${r && r.c === 'late' ? `<span class="tag late">${esc(r.t)}</span>` : ''}</td>
      <td data-label="Est. (h)" class="c-num"><input type="number" class="inl num" step="0.25" min="0" aria-label="Horas estimadas" data-t="num" data-e="tasks|${t.id}|est" data-k="te${t.id}" value="${t.est}"></td>
      <td data-label="Gasto (h)" class="c-num"><input type="number" class="inl num" step="0.25" min="0" aria-label="Horas gastas" data-t="num" data-e="tasks|${t.id}|spent" data-k="tg${t.id}" value="${t.spent}"></td>
      <td class="c-act"><button class="btn icon ghost" type="button" data-act="editTask" data-id="${t.id}" aria-label="Editar tarefa">${ico('edit', 16)}</button><button class="btn icon ghost" type="button" data-act="delTask" data-id="${t.id}" aria-label="Excluir tarefa">${ico('trash', 16)}</button></td>
    </tr>`;
  }

  PB.views.semana = {
    title: 'Semana', sub: () => `Semana de ${PB.weekRangeLabel(ui().week)}`,
    render() {
      const w = ui().week, cur = weekStart(today()), f = flt('tasks');
      const tasks = weekTasks(w), done = tasks.filter(t => t.status === 'done').length;
      const posts = S().posts.filter(p => p.date >= w && p.date <= addDays(w, 6) && p.status !== 'cancelled');
      const pub = posts.filter(p => p.status === 'published').length, aw = S().posts.filter(p => p.status === 'await').length;
      const list = taskFiltered(w);
      const prev = w >= cur ? S().tasks.filter(t => t.week < w && t.status !== 'done') : [];
      return `
      <div class="weeknav">
        <button class="btn icon" type="button" data-act="weekNav" data-d="-7" aria-label="Semana anterior">${ico('left')}</button>
        <div class="weeknav-t"><strong>${PB.weekRangeLabel(w)}</strong>${w === cur ? '<span class="tag today">Esta semana</span>' : `<button class="btn small" type="button" data-act="weekNav" data-d="0">Voltar para esta semana</button>`}</div>
        <button class="btn icon" type="button" data-act="weekNav" data-d="7" aria-label="Próxima semana">${ico('right')}</button>
      </div>
      <div class="kpis">
        <div class="stat"><span>Tarefas concluídas</span><strong>${done}<small>/${tasks.length}</small></strong></div>
        <div class="stat"><span>Publicações da semana</span><strong>${pub}<small>/${posts.length} publicadas</small></strong></div>
        <div class="stat ${aw ? 'warn' : ''}"><span>Aguardando confirmação</span><strong>${aw}</strong></div>
        <div class="stat"><span>Prospects abertos</span><strong>${S().leads.filter(l => !['fechado', 'perdido'].includes(l.stage)).length}</strong></div>
      </div>
      ${hoursPanel(w)}
      ${weekStrip(w)}
      ${prev.length ? `<section class="card carry"><div class="card-h"><h2>Pendências de semanas anteriores (${prev.length})</h2><button class="btn small" type="button" data-act="bringAll">Trazer todas para esta semana</button></div>
        <ul class="plain">${prev.map(t => `<li><span class="tag ${t.frente}">${esc(PB.FRENTE_SHORT[t.frente])}</span> ${esc(t.title)} <span class="muted">(semana de ${fmtDM(t.week)}, ${hrs(t.est)})</span> <button class="btn small ghost" type="button" data-act="bringTask" data-id="${t.id}">Trazer</button></li>`).join('')}</ul></section>` : ''}
      <section class="card">
        <div class="card-h"><h2>Tarefas da semana</h2><button class="btn small primary" type="button" data-act="newTask">${ico('plus', 15)} Nova tarefa</button></div>
        <form class="quick" data-sub="quickTask" autocomplete="off">
          <input name="title" placeholder="Adicionar tarefa rápida e apertar Enter…" aria-label="Nova tarefa rápida" data-k="quickTitle" required>
          ${sel(PB.FRENTE_SHORT, f.frente || 'bruno', 'name="frente" aria-label="Frente"')}
          ${sel(PB.PRIO, 'media', 'name="prio" aria-label="Prioridade"')}
          <input name="est" type="number" min="0" step="0.25" value="1" aria-label="Horas estimadas" class="num">
          <button class="btn primary" type="submit">Adicionar</button>
        </form>
        <div class="filters">
          <label class="sr">Buscar</label><input type="search" placeholder="Buscar tarefa…" data-f="tasks.q" data-k="fq-tasks" value="${esc(f.q || '')}">
          ${sel({ '': 'Todas as frentes', ...PB.FRENTE_SHORT }, f.frente || '', 'data-f="tasks.frente" aria-label="Filtrar por frente"')}
          ${sel({ '': 'Todos os status', ...PB.TASK_STATUS }, f.status || '', 'data-f="tasks.status" aria-label="Filtrar por status"')}
          ${sel({ '': 'Todas as prioridades', ...PB.PRIO }, f.prio || '', 'data-f="tasks.prio" aria-label="Filtrar por prioridade"')}
        </div>
        ${list.length ? `<div class="tbl-wrap"><table class="tbl tasks"><thead><tr><th class="c-chk"><span class="sr">Concluir</span></th><th>Tarefa e próximo passo</th><th>Frente</th><th>Prioridade</th><th>Status</th><th>Prazo</th><th>Est. (h)</th><th>Gasto (h)</th><th><span class="sr">Ações</span></th></tr></thead><tbody>${list.map(taskRow).join('')}</tbody></table></div>`
          : `<div class="empty">${tasks.length ? 'Nenhuma tarefa com esses filtros.' : 'Nenhuma tarefa nesta semana. Adicione acima ou traga pendências.'}</div>`}
      </section>`;
    }
  };

  PB.weekRangeLabel = w => `${fmtDM(w)} a ${fmtDM(addDays(w, 6))}`;

  PB.act.weekNav = el => { const d = +el.dataset.d; ui().week = d === 0 ? weekStart(today()) : addDays(ui().week, d); PB.commit(); };
  PB.act.newTask = () => PB.edit('tasks', null);
  PB.act.editTask = el => PB.edit('tasks', el.dataset.id);
  PB.act.delTask = el => PB.remove('tasks', el.dataset.id);
  PB.act.bringTask = el => { const t = PB.find('tasks', el.dataset.id); if (t) { t.week = ui().week; PB.commit(); } };
  PB.act.bringAll = () => { S().tasks.filter(t => t.week < ui().week && t.status !== 'done').forEach(t => { t.week = ui().week; }); PB.commit(); PB.toast('Pendências trazidas para esta semana'); };
  PB.act.postponeCut = () => { const c = cutSuggestion(ui().week); c.forEach(t => { t.week = addDays(t.week, 7); }); PB.commit(); PB.toast(`${c.length} tarefa(s) adiada(s) para a próxima semana`); };
  PB.chg.taskDone = el => { const t = PB.find('tasks', el.dataset.id); if (!t) return; t.status = el.checked ? 'done' : 'todo'; if (el.checked) t.doneAt = today(); PB.commit(); };
  PB.chg.hours = el => { const st = wk(); let v = parseFloat(String(el.value).replace(',', '.')); if (isNaN(v)) v = st.defaultHours; v = Math.max(st.hoursMin, Math.min(st.hoursMax, v)); st.hoursByWeek[ui().week] = v; PB.commit(); };
  PB.sub.quickTask = f => {
    const e = f.elements; const title = e.title.value.trim(); if (!title) return;
    S().tasks.push({ id: PB.uid(), title, frente: e.frente.value, prio: e.prio.value, status: 'todo', week: ui().week, due: '', est: parseFloat(e.est.value) || 0, spent: 0, next: '', notes: '' });
    PB.commit();
  };

  /* ========== PRÓXIMOS PASSOS ========== */
  const KIND = { task: ['steps', 'Tarefa'], post: ['send', 'Publicação'], lead: ['target', 'Prospecção'], client: ['users', 'Cliente'], review: ['history', 'Revisão 3 anos'], fin: ['dollar', 'Financeiro'] };

  function collectSteps() {
    const t0 = today(), soon = addDays(t0, 7), L = [], st = S();
    st.tasks.filter(t => t.status !== 'done').forEach(t => L.push({ kind: 'task', id: t.id, coll: 'tasks', title: t.title, sub: t.next ? 'Próximo passo: ' + t.next : '', date: t.due || '', prio: t.prio, frente: t.frente, extra: hrs(t.est) }));
    st.posts.forEach(p => {
      if (p.status === 'published' || p.status === 'cancelled') return;
      if (!(p.status === 'await' || p.status === 'ready' || (p.date && p.date <= soon))) return;
      const verb = { await: 'Confirmar publicação', ready: 'Publicar', prod: 'Finalizar produção', idea: 'Definir e produzir' }[p.status];
      L.push({ kind: 'post', id: p.id, coll: 'posts', status: p.status, title: `${verb}: ${pname(p.platform)} · ${p.format}`, sub: clip(p.caption, 100) || (p.notes ? p.notes : ''), date: p.date || '', prio: p.prio, frente: p.frente, extra: PB.ORIGIN[p.origin] });
    });
    st.leads.filter(l => !['fechado', 'perdido'].includes(l.stage)).forEach(l => {
      if (!l.nextDate || l.nextDate > addDays(t0, 7)) return;
      L.push({ kind: 'lead', id: l.id, coll: 'leads', title: `Follow-up: ${l.name}`, sub: l.nextStep, date: l.nextDate, prio: l.stage === 'proposta' || l.stage === 'negociacao' ? 'alta' : 'media', frente: 'paralelo', extra: PB.STAGES[l.stage] });
    });
    st.clients.filter(c => c.status !== 'encerrado' && c.nextDate && c.nextDate <= addDays(t0, 14)).forEach(c => L.push({ kind: 'client', id: c.id, coll: 'clients', title: `Cliente ${c.name}: ${c.nextStep || 'próximo contato'}`, sub: c.service, date: c.nextDate, prio: 'alta', frente: 'paralelo', extra: '' }));
    st.reviews.filter(r => r.status === 'pendente').forEach(r => L.push({ kind: 'review', id: r.id, coll: 'reviews', title: `Revisar legenda antiga (${pname(r.platform)})`, sub: clip(r.original, 90), date: '', prio: 'media', frente: 'bruno', extra: '' }));
    st.finance.filter(x => x.type === 'receita' && x.status === 'previsto' && x.date && x.date <= soon).forEach(x => L.push({ kind: 'fin', id: x.id, coll: 'finance', title: `Confirmar recebimento: ${x.desc}`, sub: PB.brl(x.value), date: x.date, prio: 'media', frente: 'paralelo', extra: '' }));
    return L;
  }

  function bucketOf(d) { const t0 = today(); if (!d) return 4; if (d < t0) return 0; if (d === t0) return 1; if (d <= addDays(t0, 7)) return 2; return 3; }
  const BUCKETS = ['Atrasados', 'Hoje', 'Próximos 7 dias', 'Mais adiante', 'Sem data'];

  function stepActions(s) {
    const b = [];
    if (s.kind === 'task') b.push(`<button class="btn small" type="button" data-act="stepDone" data-id="${s.id}">${ico('check', 14)} Concluir</button>`);
    if (s.kind === 'post' && (s.status === 'await' || s.status === 'ready')) b.push(`<button class="btn small" type="button" data-act="publish" data-id="${s.id}">${ico('check', 14)} Registrar publicado</button>`);
    if (s.kind === 'lead') b.push(`<button class="btn small" type="button" data-act="leadContact" data-id="${s.id}">${ico('check', 14)} Contato feito</button>`);
    if (s.kind === 'fin') b.push(`<button class="btn small" type="button" data-act="finReceived" data-id="${s.id}">${ico('check', 14)} Recebido</button>`);
    b.push(`<button class="btn small ghost" type="button" data-act="openEntity" data-coll="${s.coll}" data-id="${s.id}">Abrir</button>`);
    return b.join('');
  }

  function stepRow(s) {
    const r = rel(s.date);
    return `<li class="step"><span class="ks k-${s.kind}">${ico(KIND[s.kind][0], 16)}</span>
      <div class="step-b"><div class="step-t">${esc(s.title)}</div>${s.sub ? `<div class="step-s">${esc(s.sub)}</div>` : ''}
      <div class="step-m"><span class="tag ${s.frente}">${esc(PB.FRENTE_SHORT[s.frente])}</span><span class="tag prio-${s.prio}">${esc(PB.PRIO[s.prio])}</span><span class="tag ${r.c}">${esc(r.t)}</span>${s.extra ? `<span class="muted">${esc(s.extra)}</span>` : ''}</div></div>
      <div class="step-a">${stepActions(s)}</div></li>`;
  }

  PB.views.proximos = {
    title: 'Próximos passos', sub: 'Tudo o que precisa de ação, em ordem de urgência — atualize e siga.',
    render() {
      const f = flt('next');
      let L = collectSteps();
      if (f.frente) L = L.filter(s => s.frente === f.frente);
      if (f.kind) L = L.filter(s => s.kind === f.kind);
      L.sort((a, b) => bucketOf(a.date) - bucketOf(b.date) || PB.PRIO_W[b.prio] - PB.PRIO_W[a.prio] || (a.date || '9999').localeCompare(b.date || '9999'));
      const top = L.filter(s => bucketOf(s.date) <= 1 || (s.kind === 'post' && s.status === 'await')).slice(0, 3);
      const topSet = new Set(top);
      const groups = BUCKETS.map((n, i) => ({ n, i, items: L.filter(s => bucketOf(s.date) === i && !topSet.has(s)) })).filter(g => g.items.length);
      return `
      <div class="filters">
        ${sel({ '': 'Todas as frentes', ...PB.FRENTE_SHORT }, f.frente || '', 'data-f="next.frente" aria-label="Filtrar frente"')}
        ${sel({ '': 'Todos os tipos', ...Object.fromEntries(Object.entries(KIND).map(([k, v]) => [k, v[1]])) }, f.kind || '', 'data-f="next.kind" aria-label="Filtrar tipo"')}
        <span class="spacer"></span><button class="btn" type="button" data-act="waSummary">${ico('msg', 16)} Resumo para o WhatsApp</button>
      </div>
      ${top.length ? `<section class="card focus"><div class="card-h"><h2>Faça primeiro</h2><span class="muted">Até 3 itens que destravam o resto</span></div><ul class="steps">${top.map(stepRow).join('')}</ul></section>` : ''}
      ${groups.length ? groups.map(g => `<section class="card"><div class="card-h"><h2>${g.n} <span class="count-pill">${g.items.length}</span></h2></div><ul class="steps">${g.items.map(stepRow).join('')}</ul></section>`).join('')
        : '<div class="empty">Nada pendente. Aproveite para adiantar a próxima semana.</div>'}`;
    }
  };

  PB.act.openEntity = el => {
    const { coll, id } = el.dataset;
    if (coll === 'reviews') PB.go('revisao'); else PB.edit(coll, id);
  };
  PB.act.stepDone = el => { const t = PB.find('tasks', el.dataset.id); if (t) { t.status = 'done'; t.doneAt = today(); PB.commit(); PB.toast('Tarefa concluída'); } };
  PB.act.editPost = el => PB.edit('posts', el.dataset.id);

  /* ========== FILA DE PUBLICAÇÕES ========== */
  const checkCount = p => wk().checklist.filter(c => (p.check || {})[c.id]).length;

  function ownGaps() {
    const own = new Set();
    S().posts.forEach(p => { if (p.origin === 'proprio' && p.status !== 'cancelled' && p.date) own.add(p.platform + '|' + p.date); });
    const gaps = new Set();
    S().posts.forEach(p => { if (p.origin !== 'proprio' && !['published', 'cancelled'].includes(p.status) && p.date && !own.has(p.platform + '|' + p.date)) gaps.add(p.id); });
    return gaps;
  }

  function sortPosts(list, mode) {
    const open = p => (p.status === 'published' || p.status === 'cancelled') ? 1 : 0;
    const d = p => p.date || '9999-99-99';
    const R = p => PB.ORIGIN_RANK[p.origin];
    const W = p => 4 - PB.PRIO_W[p.prio];
    const cmp = {
      regra: (a, b) => open(a) - open(b) || d(a).localeCompare(d(b)) || R(a) - R(b) || W(a) - W(b),
      proprio: (a, b) => open(a) - open(b) || R(a) - R(b) || d(a).localeCompare(d(b)) || W(a) - W(b),
      prio: (a, b) => open(a) - open(b) || W(a) - W(b) || d(a).localeCompare(d(b)),
      data: (a, b) => d(a).localeCompare(d(b)) || R(a) - R(b)
    }[mode || 'regra'];
    return list.sort(cmp);
  }

  const STATUS_GROUPS = { '': 'Todos os status', open: 'Em aberto (não publicados)', idea: 'Ideia', prod: 'Em produção', ready: 'Prontos', await: 'Aguardando confirmação', published: 'Publicados', cancelled: 'Cancelados' };

  function postCard(p, gaps) {
    const total = wk().checklist.length, cc = checkCount(p);
    const r = p.date ? rel(p.date) : null;
    const lateOpen = p.date && p.date < today() && !['published', 'cancelled'].includes(p.status);
    return `<article class="post st-${p.status}" data-p="${p.platform}">
      <header class="post-h">
        ${platBadge(p.platform)}<b class="fmt">${esc(p.format)}</b>
        <span class="tag org-${p.origin}">${esc(PB.ORIGIN[p.origin])}</span>
        <span class="tag prio-${p.prio}">${esc(PB.PRIO[p.prio])}</span>
        <span class="tag ${p.frente}">${esc(PB.FRENTE_SHORT[p.frente])}</span>
        ${gaps.has(p.id) ? `<span class="tag warn" title="Não há conteúdo próprio previsto nessa plataforma e data. Priorize conteúdo próprio.">${ico('alert', 12)} sem conteúdo próprio no dia</span>` : ''}
        <span class="spacer"></span>
        ${sel(PB.POST_STATUS, p.status, `class="inl st-sel st-${p.status}" aria-label="Status da publicação" data-e="posts|${p.id}|status" data-r="1" data-k="ps${p.id}"`)}
      </header>
      <div class="post-m">
        <span>${ico('calendar', 14)} ${p.date ? esc(fmtDow(p.date)) : 'sem data'}${p.window ? ' · ' + esc(p.window) : ''}</span>
        ${lateOpen ? `<span class="tag late">${esc(r.t)}</span>` : ''}
        <span>${ico('users', 14)} ${esc(p.owner || 'sem responsável')}</span>
        ${p.pilar ? `<span class="muted">Pilar: ${esc(p.pilar)}</span>` : ''}
      </div>
      ${p.title ? `<p class="post-title"><b>Título:</b> ${esc(p.title)}</p>` : ''}
      <p class="cap${p.caption ? '' : ' empty-cap'}">${p.caption ? esc(clip(p.caption, 280)) : 'Legenda final ainda não escrita.'}</p>
      ${p.cta ? `<p class="cta"><b>CTA:</b> ${esc(p.cta)}</p>` : ''}
      ${p.notes ? `<p class="obs"><b>Obs.:</b> ${esc(p.notes)}</p>` : ''}
      ${p.status === 'published' ? `<p class="pub">${ico('check', 14)} Publicado em ${esc(PB.fmtDMY(p.publishedAt || p.date))}${p.link ? ` · <a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">ver publicação</a>` : ''}</p>` : ''}
      ${p.status === 'await' ? `<p class="pub await">${ico('clock', 14)} Aguardando confirmação${p.owner ? ' de ' + esc(p.owner) : ''}.</p>` : ''}
      <footer class="post-f">
        <button class="btn small" type="button" data-act="checklist" data-id="${p.id}">${ico('list', 14)} Checklist ${cc}/${total}</button>
        ${p.status !== 'published' ? `<button class="btn small" type="button" data-act="publish" data-id="${p.id}">${ico('check', 14)} Registrar publicado</button>` : `<button class="btn small" type="button" data-act="addResult" data-id="${p.id}">${ico('chart', 14)} Registrar resultado</button>`}
        <span class="spacer"></span>
        <button class="btn small ghost" type="button" data-act="editPost" data-id="${p.id}">${ico('edit', 14)} Editar</button>
        <button class="btn small ghost" type="button" data-act="dupPost" data-id="${p.id}" aria-label="Duplicar">${ico('copy', 14)}</button>
        <button class="btn small ghost" type="button" data-act="copyCaption" data-id="${p.id}" aria-label="Copiar legenda e CTA" title="Copiar legenda + CTA">${ico('msg', 14)}</button>
        <button class="btn small ghost" type="button" data-act="delPost" data-id="${p.id}" aria-label="Excluir">${ico('trash', 14)}</button>
      </footer>
    </article>`;
  }

  PB.views.fila = {
    title: 'Fila de publicações', sub: 'X · Instagram · Threads · TikTok · YouTube — conteúdo próprio primeiro, depois repost e collab.',
    render() {
      const f = flt('posts'), t0 = today(), w = weekStart(t0);
      let base = S().posts.slice();
      const gaps = ownGaps();
      const counts = { '': base.length }; PB.PKEYS.forEach(k => { counts[k] = base.filter(p => p.platform === k).length; });
      let l = base;
      if (f.platform) l = l.filter(p => p.platform === f.platform);
      if (f.status === 'open') l = l.filter(p => !['published', 'cancelled'].includes(p.status)); else if (f.status) l = l.filter(p => p.status === f.status);
      if (f.prio) l = l.filter(p => p.prio === f.prio);
      if (f.origin) l = l.filter(p => p.origin === f.origin);
      if (f.frente) l = l.filter(p => p.frente === f.frente);
      if (f.owner) l = l.filter(p => (p.owner || '') === f.owner);
      if (f.period === 'hoje') l = l.filter(p => p.date === t0);
      else if (f.period === 'semana') l = l.filter(p => p.date >= w && p.date <= addDays(w, 6));
      else if (f.period === 'atrasados') l = l.filter(p => p.date && p.date < t0 && !['published', 'cancelled'].includes(p.status));
      else if (f.period === 'semdata') l = l.filter(p => !p.date);
      if (f.q) { const q = f.q.toLowerCase(); l = l.filter(p => (p.caption + ' ' + p.cta + ' ' + p.notes + ' ' + p.format + ' ' + p.title).toLowerCase().includes(q)); }
      sortPosts(l, f.sort);
      const owners = [...new Set(S().posts.map(p => p.owner).filter(Boolean))];
      const nAwait = base.filter(p => p.status === 'await').length, nPub = base.filter(p => p.status === 'published').length;
      const nLate = base.filter(p => p.date && p.date < t0 && !['published', 'cancelled'].includes(p.status)).length;
      return `
      <div class="tabs" role="tablist" aria-label="Plataforma">
        ${[''].concat(PB.PKEYS).map(k => `<button role="tab" type="button" aria-selected="${(f.platform || '') === k}" class="tab${(f.platform || '') === k ? ' on' : ''}" data-act="setPlat" data-v="${k}">${k ? esc(pname(k)) : 'Todas'} <span class="count-pill">${counts[k]}</span></button>`).join('')}
      </div>
      <div class="chips">
        <button type="button" class="chipf${f.status === 'await' ? ' on' : ''}" data-act="setStatusF" data-v="await">${ico('clock', 14)} Aguardando confirmação <b>${nAwait}</b></button>
        <button type="button" class="chipf${f.status === 'published' ? ' on' : ''}" data-act="setStatusF" data-v="published">${ico('check', 14)} Publicados <b>${nPub}</b></button>
        <button type="button" class="chipf${f.period === 'atrasados' ? ' on' : ''}" data-act="setPeriodF" data-v="atrasados">${ico('alert', 14)} Atrasados <b>${nLate}</b></button>
        <button type="button" class="chipf" data-act="clearPostF">Limpar filtros</button>
        <span class="spacer"></span>
        <button class="btn small" type="button" data-act="csvQueue">${ico('download', 14)} Exportar CSV</button>
        <button class="btn small primary" type="button" data-act="newPost">${ico('plus', 14)} Nova publicação</button>
      </div>
      <div class="filters">
        <input type="search" placeholder="Buscar em legenda, CTA, observações…" data-f="posts.q" data-k="fq-posts" value="${esc(f.q || '')}" aria-label="Buscar">
        ${sel(STATUS_GROUPS, f.status || '', 'data-f="posts.status" aria-label="Status"')}
        ${sel({ '': 'Todas as prioridades', ...PB.PRIO }, f.prio || '', 'data-f="posts.prio" aria-label="Prioridade"')}
        ${sel({ '': 'Toda origem', ...PB.ORIGIN }, f.origin || '', 'data-f="posts.origin" aria-label="Origem"')}
        ${sel({ '': 'Todos os perfis', ...PB.FRENTE_SHORT }, f.frente || '', 'data-f="posts.frente" aria-label="Perfil"')}
        ${sel({ '': 'Qualquer responsável', ...Object.fromEntries(owners.map(o => [o, o])) }, f.owner || '', 'data-f="posts.owner" aria-label="Responsável"')}
        ${sel({ '': 'Qualquer data', hoje: 'Hoje', semana: 'Esta semana', atrasados: 'Atrasados', semdata: 'Sem data' }, f.period || '', 'data-f="posts.period" aria-label="Período"')}
        ${sel({ regra: 'Ordem: data → próprio primeiro', proprio: 'Ordem: próprio → collab → repost', prio: 'Ordem: prioridade', data: 'Ordem: data' }, f.sort || 'regra', 'data-f="posts.sort" aria-label="Ordenação"')}
      </div>
      ${gaps.size ? `<p class="note warn">${ico('alert', 14)} ${gaps.size} repost/collab sem conteúdo próprio previsto no mesmo dia e plataforma. Regra do painel: produza o conteúdo próprio antes.</p>` : ''}
      <div class="posts">${l.length ? l.map(p => postCard(p, gaps)).join('') : '<div class="empty">Nenhuma publicação com esses filtros. Use “Nova publicação” ou envie uma adaptação para a fila.</div>'}</div>`;
    }
  };

  const setF = (g, k, v) => { flt(g)[k] = v; PB.save(); PB.render(); };
  PB.act.setPlat = el => setF('posts', 'platform', el.dataset.v);
  PB.act.setStatusF = el => setF('posts', 'status', flt('posts').status === el.dataset.v ? '' : el.dataset.v);
  PB.act.setPeriodF = el => setF('posts', 'period', flt('posts').period === el.dataset.v ? '' : el.dataset.v);
  PB.act.clearPostF = () => { ui().filters.posts = {}; PB.save(); PB.render(); };
  PB.act.newPost = () => PB.edit('posts', null);
  PB.act.delPost = el => PB.remove('posts', el.dataset.id);
  PB.act.dupPost = el => {
    const p = PB.find('posts', el.dataset.id); if (!p) return;
    const c = Object.assign({}, p, { id: PB.uid(), demo: false, status: 'idea', date: '', publishedAt: '', link: '', check: {} });
    S().posts.push(c); PB.commit(); PB.toast('Publicação duplicada como ideia'); PB.edit('posts', c.id);
  };
  PB.act.copyCaption = el => { const p = PB.find('posts', el.dataset.id); if (p) PB.copy([p.title, p.caption, p.cta].filter(Boolean).join('\n\n'), 'Legenda e CTA copiados'); };

  PB.act.publish = el => {
    const p = PB.find('posts', el.dataset.id); if (!p) return;
    const total = wk().checklist.length, cc = checkCount(p);
    const go = () => PB.openForm({
      title: 'Registrar publicação', sub: `${pname(p.platform)} · ${p.format}`,
      fields: [{ k: 'publishedAt', label: 'Publicado em', type: 'date' }, { k: 'link', label: 'Link da publicação', span: 2 }, { k: 'notes', label: 'Observações', type: 'textarea', rows: 2 }],
      values: { publishedAt: today(), link: p.link, notes: p.notes }, submit: 'Marcar como publicado',
      onSubmit: v => { Object.assign(p, v, { status: 'published' }); PB.commit(); PB.toast('Registrado como publicado'); }
    });
    if (cc < total) PB.ask(`O checklist está incompleto (${cc}/${total}). Registrar como publicado mesmo assim?`, { ok: 'Registrar mesmo assim' }).then(ok => { if (ok) go(); });
    else go();
  };

  function openChecklist(id) {
    const p = PB.find('posts', id); if (!p) return;
    const items = wk().checklist;
    PB.open(`<div class="mform">
      <header class="mhead"><div><h2>Checklist antes de publicar</h2><p>${esc(pname(p.platform))} · ${esc(p.format)}${p.date ? ' · ' + esc(fmtDow(p.date)) : ''}</p></div><button type="button" class="btn icon ghost" data-act="closeDlg" aria-label="Fechar">${ico('x')}</button></header>
      <div class="mbody"><p class="cl-prog" id="clProg"></p>
        <ul class="checklist">${items.map(c => `<li><label><input type="checkbox" data-chg="chk" data-id="${p.id}" data-c="${c.id}" ${(p.check || {})[c.id] ? 'checked' : ''}><span>${esc(c.text)}</span></label></li>`).join('')}</ul>
        <p class="muted tiny">Edite os itens padrão em Configurações.</p></div>
      <footer class="mfoot"><button type="button" class="btn ghost" data-act="chkAll" data-id="${p.id}">Marcar tudo</button><span class="spacer"></span><button type="button" class="btn" data-act="closeDlg">Fechar</button><button type="button" class="btn primary" data-act="publish" data-id="${p.id}">Registrar publicação</button></footer></div>`);
    updClProg(p);
  }
  function updClProg(p) { const e = PB.$('#clProg'); if (e) { const t = wk().checklist.length, c = checkCount(p); e.innerHTML = c === t ? `<span class="tag ok">Tudo conferido (${c}/${t})</span> Pronto para publicar.` : `<b>${c}/${t}</b> itens conferidos.`; } }
  PB.act.checklist = el => openChecklist(el.dataset.id);
  PB.act.chkAll = el => { const p = PB.find('posts', el.dataset.id); wk().checklist.forEach(c => { p.check[c.id] = true; }); PB.save(); PB.$$('input[data-chg="chk"]').forEach(i => { i.checked = true; }); updClProg(p); PB.render(); };
  PB.chg.chk = el => { const p = PB.find('posts', el.dataset.id); if (!p) return; p.check = p.check || {}; p.check[el.dataset.c] = el.checked; PB.save(); updClProg(p); PB.render(); };

  PB.act.csvQueue = () => {
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const head = ['Plataforma', 'Formato', 'Origem', 'Prioridade', 'Perfil', 'Status', 'Data prevista', 'Janela', 'Responsável', 'Título', 'Legenda final', 'CTA', 'Observações', 'Publicado em', 'Link'];
    const rows = sortPosts(S().posts.slice(), 'regra').map(p => [pname(p.platform), p.format, PB.ORIGIN[p.origin], PB.PRIO[p.prio], PB.FRENTE_SHORT[p.frente], PB.POST_STATUS[p.status], p.date, p.window, p.owner, p.title, p.caption, p.cta, p.notes, p.publishedAt, p.link]);
    PB.download(`fila-publicacoes-${today()}.csv`, '﻿' + [head, ...rows].map(r => r.map(q).join(';')).join('\r\n'), 'text/csv');
  };

  /* ========== ADAPTAR CONTEÚDO ========== */
  PB.schemas.contents = {};
  const newContent = () => ({
    id: PB.uid(), title: 'Novo conteúdo-mãe', pilar: '', frente: 'bruno', date: '', status: 'rascunho', hook: '', message: '', facts: '', action: '', cta: '', link: '',
    v: Object.fromEntries(PB.PKEYS.map(k => [k, { format: PB.PLATFORMS[k].formats[0], title: '', text: '', script: '', cta: '' }])), queued: {}
  });
  const CSTATUS = { rascunho: 'Rascunho', adaptando: 'Adaptando', fila: 'Na fila', concluido: 'Concluído' };

  function scaffold(c, k) {
    const hook = (c.hook || c.title || '').trim(), msg = (c.message || '').trim(), act = (c.action || '').trim(), facts = (c.facts || '').trim(), cta = (c.cta || '').trim(), link = (c.link || '').trim();
    const j = (...a) => a.filter(Boolean).join('\n\n');
    const lim = PB.PLATFORMS[k].limit;
    const reel = `GANCHO (0–3s): ${hook}\nPROBLEMA (3–15s): ${msg}\nSOLUÇÃO / AÇÃO DO DEPUTADO (15–27s): ${act}\nCTA (27–30s): ${cta}`;
    switch (k) {
      case 'x': return { text: PB.clip(j(hook, msg, cta), lim), script: '', cta };
      case 'threads': return { text: PB.clip(j(hook, msg, 'E você, o que pensa disso? Responde aqui.'), lim), script: '', cta: 'Responda nos comentários' };
      case 'instagram': return { text: PB.clip(j(hook, msg, facts && '📌 ' + facts, act && '✅ ' + act, cta && '👉 ' + cta), lim), script: reel, cta };
      case 'tiktok': return { text: PB.clip(j(hook, cta), lim), script: reel.replace('GANCHO (0–3s)', 'GANCHO (0–2s — refaça para o TikTok)'), cta };
      case 'youtube': return { title: PB.clip(hook, 100), text: PB.clip(j(msg, facts && 'Fontes e dados: ' + facts, act, cta, link), lim), script: reel, cta };
      default: return {};
    }
  }

  function platPanel(c, k) {
    const P = PB.PLATFORMS[k], v = c.v[k] || (c.v[k] = { format: P.formats[0], title: '', text: '', script: '', cta: '' });
    const post = c.queued[k] && PB.find('posts', c.queued[k]);
    const b = `contents|${c.id}|v.${k}.`;
    const lim = P.limit, len = (v.text || '').length;
    return `<section class="card pp" data-p="${k}">
      <div class="pp-h">${platBadge(k)}${post ? `<span class="tag ok">na fila · ${esc(PB.POST_STATUS[post.status])}</span>` : ''}</div>
      <p class="tip">${esc(P.tip)}</p>
      <div class="field"><label>Formato</label><select data-e="${b}format" data-r="n">${P.formats.map(f => `<option${f === v.format ? ' selected' : ''}>${esc(f)}</option>`).join('')}</select></div>
      ${k === 'youtube' ? `<div class="field"><label>Título (até ${P.titleLimit})</label><input data-e="${b}title" data-r="n" data-count="${P.titleLimit}" value="${esc(v.title)}"><small class="count${(v.title || '').length > P.titleLimit ? ' over' : ''}">${(v.title || '').length} / ${P.titleLimit}</small></div>` : ''}
      <div class="field"><label>${k === 'youtube' ? 'Descrição' : k === 'x' || k === 'threads' ? 'Texto final' : 'Legenda final'}</label><textarea rows="6" data-e="${b}text" data-r="n" data-count="${lim}">${esc(v.text)}</textarea><small class="count${len > lim ? ' over' : ''}">${len} / ${lim}</small></div>
      <div class="field"><label>Roteiro / estrutura</label><textarea rows="4" data-e="${b}script" data-r="n">${esc(v.script)}</textarea></div>
      <div class="field"><label>CTA</label><input data-e="${b}cta" data-r="n" value="${esc(v.cta)}"></div>
      <div class="pp-f"><button class="btn small primary" type="button" data-act="toQueue" data-id="${c.id}" data-p="${k}">${post ? 'Atualizar na fila' : 'Enviar para a fila'}</button>${post ? `<button class="btn small ghost" type="button" data-act="editPost" data-id="${post.id}">Abrir na fila</button>` : ''}</div>
    </section>`;
  }

  function contentEditor(c) {
    const e = (f, o = '') => `data-e="contents|${c.id}|${f}" data-r="n" ${o}`;
    return `
    <div class="filters"><button class="btn" type="button" data-act="backContents">${ico('left', 16)} Todos os conteúdos</button><span class="spacer"></span>
      <button class="btn" type="button" data-act="genDrafts" data-id="${c.id}" data-mode="empty">Gerar rascunhos nas plataformas vazias</button>
      <button class="btn ghost" type="button" data-act="genDrafts" data-id="${c.id}" data-mode="all">Refazer todos</button>
      <button class="btn primary" type="button" data-act="queueAll" data-id="${c.id}">Enviar tudo para a fila</button></div>
    <section class="card">
      <div class="card-h"><h2>1 · Conteúdo-mãe</h2><span class="muted">Escreva uma vez; adapte para cada plataforma.</span></div>
      <div class="fgrid">
        <div class="field span2"><label>Tema / título interno</label><input ${e('title')} value="${esc(c.title)}"></div>
        <div class="field"><label>Pilar editorial</label><input list="dlPilar" ${e('pilar')} value="${esc(c.pilar)}"><datalist id="dlPilar">${wk().pilares.map(x => `<option value="${esc(x)}">`).join('')}</datalist></div>
        <div class="field"><label>Perfil</label>${sel(PB.FRENTE, c.frente, e('frente'))}</div>
        <div class="field"><label>Data-alvo</label><input type="date" ${e('date')} value="${esc(c.date)}"></div>
        <div class="field"><label>Situação</label>${sel(CSTATUS, c.status, e('status'))}</div>
        <div class="field span2"><label>Gancho (a frase que prende)</label><input ${e('hook')} value="${esc(c.hook)}" placeholder="Ex.: o fato que revolta, em uma linha"></div>
        <div class="field span2"><label>Mensagem central (problema)</label><textarea rows="3" ${e('message')}>${esc(c.message)}</textarea></div>
        <div class="field span2"><label>Fatos validados + fonte (2026)</label><textarea rows="2" ${e('facts')} placeholder="Dado — fonte — link. Confirme em fonte oficial antes de publicar.">${esc(c.facts)}</textarea></div>
        <div class="field span2"><label>Ação do Deputado (solução)</label><textarea rows="2" ${e('action')}>${esc(c.action)}</textarea></div>
        <div class="field"><label>CTA base</label><input ${e('cta')} value="${esc(c.cta)}"></div>
        <div class="field"><label>Link (petição, matéria…)</label><input ${e('link')} value="${esc(c.link)}"></div>
      </div>
    </section>
    <div class="rule-box"><b>Regra de prioridade:</b> publique primeiro o conteúdo próprio de cada plataforma. Reposts e collabs só entram nas janelas livres. Nada de copiar e colar: cada plataforma tem formato, tom e limite de caracteres próprios.</div>
    <h2 class="sec-t">2 · Adaptações por plataforma</h2>
    <div class="pp-grid">${PB.PKEYS.map(k => platPanel(c, k)).join('')}</div>`;
  }

  PB.views.adaptar = {
    title: 'Adaptar conteúdo', sub: 'Um conteúdo-mãe, cinco versões — cada uma no formato e no limite da plataforma.',
    render() {
      const c = ui().contentId && PB.find('contents', ui().contentId);
      if (c) return contentEditor(c);
      const f = flt('contents');
      const l = S().contents.filter(x => !f.status || x.status === f.status).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
      return `<div class="filters">${sel({ '': 'Todas as situações', ...CSTATUS }, f.status || '', 'data-f="contents.status" aria-label="Situação"')}<span class="spacer"></span><button class="btn primary" type="button" data-act="newContent">${ico('plus', 15)} Novo conteúdo-mãe</button></div>
      <div class="rule-box"><b>Fluxo:</b> 1) escreva o conteúdo-mãe e valide os fatos → 2) gere os rascunhos e ajuste cada plataforma → 3) envie para a fila → 4) cumpra o checklist e publique. <b>Prioridade:</b> conteúdo próprio antes de reposts e collabs.</div>
      ${l.length ? `<div class="cards">${l.map(x => `<article class="card cont"><div class="card-h"><h3>${esc(x.title)}</h3><span class="tag">${esc(CSTATUS[x.status] || x.status)}</span></div>
        <p class="muted">${esc(x.pilar || 'sem pilar')} · ${x.date ? esc(fmtDow(x.date)) : 'sem data'}</p>
        <p>${esc(clip(x.hook || x.message, 140))}</p>
        <div class="plats">${PB.PKEYS.map(k => `<span class="pdot${x.queued[k] ? ' q' : (x.v[k] && x.v[k].text ? ' d' : '')}" data-p="${k}" title="${esc(pname(k))}: ${x.queued[k] ? 'na fila' : (x.v[k] && x.v[k].text ? 'rascunhado' : 'vazio')}">${esc(pname(k)[0] === 'Y' ? 'YT' : pname(k).slice(0, 2))}</span>`).join('')}</div>
        <div class="row-actions"><button class="btn small primary" type="button" data-act="openContent" data-id="${x.id}">Abrir</button><button class="btn small ghost" type="button" data-act="delContent" data-id="${x.id}" aria-label="Excluir">${ico('trash', 14)}</button></div></article>`).join('')}</div>`
        : '<div class="empty">Nenhum conteúdo-mãe ainda. Crie um para começar a adaptação.</div>'}`;
    }
  };

  PB.act.newContent = () => { const c = newContent(); S().contents.push(c); ui().contentId = c.id; PB.commit(); window.scrollTo(0, 0); };
  PB.act.openContent = el => { ui().contentId = el.dataset.id; PB.commit(); window.scrollTo(0, 0); };
  PB.act.backContents = () => { ui().contentId = ''; PB.commit(); };
  PB.act.delContent = el => PB.remove('contents', el.dataset.id);
  PB.act.genDrafts = el => {
    const c = PB.find('contents', el.dataset.id); if (!c) return;
    if (!(c.hook || c.message || c.title)) { PB.toast('Preencha ao menos o gancho ou a mensagem central'); return; }
    const all = el.dataset.mode === 'all';
    const run = () => { PB.PKEYS.forEach(k => { const v = c.v[k]; if (all || !(v.text || '').trim()) Object.assign(v, scaffold(c, k)); }); if (c.status === 'rascunho') c.status = 'adaptando'; PB.commit(); PB.toast('Rascunhos gerados — revise e ajuste cada plataforma'); };
    if (all && PB.PKEYS.some(k => (c.v[k].text || '').trim())) PB.ask('Isso substitui o texto já escrito nas plataformas. Continuar?', { ok: 'Substituir tudo', danger: true }).then(ok => ok && run()); else run();
  };

  function sendToQueue(c, k, silent) {
    const v = c.v[k];
    if (!(v.text || '').trim() && !(v.title || '').trim()) { if (!silent) PB.toast(`Escreva a legenda de ${pname(k)} antes de enviar`); return false; }
    let p = c.queued[k] && PB.find('posts', c.queued[k]);
    const data = { platform: k, format: v.format, caption: v.text, cta: v.cta, title: v.title || '', pilar: c.pilar, frente: c.frente, contentId: c.id };
    if (p) Object.assign(p, data);
    else { p = Object.assign({ id: PB.uid(), origin: 'proprio', prio: 'media', status: 'prod', date: c.date || '', window: 'Flexível', owner: '', notes: 'Origem: conteúdo-mãe “' + c.title + '”', link: '', publishedAt: '', check: {} }, data); S().posts.push(p); }
    c.queued[k] = p.id;
    return true;
  }
  PB.act.toQueue = el => { const c = PB.find('contents', el.dataset.id); const had = c.queued[el.dataset.p]; if (sendToQueue(c, el.dataset.p)) { PB.commit(); PB.toast(had ? 'Fila atualizada' : 'Enviado para a fila (Em produção)'); } };
  PB.act.queueAll = el => { const c = PB.find('contents', el.dataset.id); let n = 0; PB.PKEYS.forEach(k => { if (sendToQueue(c, k, true)) n++; }); if (n) { c.status = 'fila'; PB.commit(); PB.toast(`${n} plataforma(s) na fila`); } else PB.toast('Nenhuma plataforma com texto para enviar'); };

  /* ========== CALENDÁRIO EDITORIAL ========== */
  PB.views.calendario = {
    title: 'Calendário editorial', sub: 'Publicações e prazos no mês — clique em um dia para ver ou agendar.',
    render() {
      const ym = ui().month, f = flt('cal'), t0 = today();
      const first = ym + '-01', start = weekStart(first);
      let days = Array.from({ length: 42 }, (_, i) => addDays(start, i));
      if (days[35].slice(0, 7) !== ym) days = days.slice(0, 35);
      let posts = S().posts.filter(p => p.status !== 'cancelled' && p.date);
      if (f.platform) posts = posts.filter(p => p.platform === f.platform);
      if (f.frente) posts = posts.filter(p => p.frente === f.frente);
      const showT = f.tasks !== '0';
      const cells = days.map(d => {
        const dp = posts.filter(p => p.date === d).sort((a, b) => PB.ORIGIN_RANK[a.origin] - PB.ORIGIN_RANK[b.origin]);
        const dt = showT ? S().tasks.filter(t => t.due === d && (!f.frente || t.frente === f.frente)) : [];
        const items = [...dp.map(p => `<button type="button" class="chip-p" data-p="${p.platform}" data-act="editPost" data-id="${p.id}" title="${esc(pname(p.platform) + ' · ' + p.format + ' — ' + PB.POST_STATUS[p.status] + ' (' + PB.ORIGIN[p.origin] + ')')}"><i></i><span>${esc(p.format)}</span>${p.status === 'published' ? '<b>✓</b>' : p.status === 'await' ? '<b>…</b>' : ''}</button>`),
          ...dt.map(t => `<button type="button" class="chip-t${t.status === 'done' ? ' done' : ''}" data-act="editTask" data-id="${t.id}">${esc(clip(t.title, 24))}</button>`)];
        const shown = items.slice(0, 3);
        return `<div class="cell${d.slice(0, 7) !== ym ? ' out' : ''}${d === t0 ? ' today' : ''}">
          <button type="button" class="cell-n" data-act="dayOpen" data-d="${d}" aria-label="Dia ${fmtDM(d)}: ${items.length} item(ns)">${+d.slice(8, 10)}</button>
          ${shown.join('')}${items.length > 3 ? `<button type="button" class="more" data-act="dayOpen" data-d="${d}">+${items.length - 3} mais</button>` : ''}</div>`;
      }).join('');
      // cadência da semana atual
      const w = weekStart(t0), cad = wk().cadence;
      const inW = S().posts.filter(p => p.status !== 'cancelled' && p.date >= w && p.date <= addDays(w, 6));
      const cadRows = PB.PKEYS.map(k => { const n = inW.filter(p => p.platform === k).length, goal = cad[k] || 0, pct = goal ? Math.min(100, n / goal * 100) : 0; return `<div class="cad"><span>${platBadge(k)}</span><div class="bar"><i style="width:${pct}%"></i></div><b class="${n < goal ? 'neg' : 'pos'}">${n}/${goal}</b></div>`; }).join('');
      // mix de pilares
      const mp = S().posts.filter(p => p.status !== 'cancelled' && p.date && p.date.slice(0, 7) === ym);
      const pil = {}; mp.forEach(p => { const k = p.pilar || 'Sem pilar'; pil[k] = (pil[k] || 0) + 1; });
      const pilRows = Object.entries(pil).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<div class="cad"><span>${esc(k)}</span><div class="bar"><i style="width:${n / mp.length * 100}%"></i></div><b>${n}</b></div>`).join('');
      return `
      <div class="weeknav">
        <button class="btn icon" type="button" data-act="monthNav" data-d="-1" aria-label="Mês anterior">${ico('left')}</button>
        <div class="weeknav-t"><strong>${esc(PB.monthLabel(ym))}</strong>${ym !== t0.slice(0, 7) ? '<button class="btn small" type="button" data-act="monthNav" data-d="0">Mês atual</button>' : ''}</div>
        <button class="btn icon" type="button" data-act="monthNav" data-d="1" aria-label="Próximo mês">${ico('right')}</button>
      </div>
      <div class="filters">
        ${sel({ '': 'Todas as plataformas', ...Object.fromEntries(PB.PKEYS.map(k => [k, pname(k)])) }, f.platform || '', 'data-f="cal.platform" aria-label="Plataforma"')}
        ${sel({ '': 'Todos os perfis', ...PB.FRENTE_SHORT }, f.frente || '', 'data-f="cal.frente" aria-label="Perfil"')}
        ${sel({ 1: 'Mostrar prazos de tarefas', 0: 'Ocultar tarefas' }, f.tasks === '0' ? '0' : '1', 'data-f="cal.tasks" aria-label="Tarefas"')}
        <span class="spacer"></span><button class="btn small primary" type="button" data-act="newPost">${ico('plus', 14)} Nova publicação</button>
      </div>
      <div class="cal" role="grid" aria-label="Calendário de ${esc(PB.monthLabel(ym))}">
        ${PB.DOW.map(d => `<div class="cal-h" role="columnheader">${d}</div>`).join('')}${cells}
      </div>
      <div class="two">
        <section class="card"><div class="card-h"><h2>Cadência desta semana</h2><span class="muted">${PB.weekRangeLabel(w)} · meta em Configurações</span></div>${cadRows}</section>
        <section class="card"><div class="card-h"><h2>Mix de pilares no mês</h2></div>${pilRows || '<div class="empty small">Sem publicações datadas neste mês.</div>'}</section>
      </div>`;
    }
  };
  PB.act.monthNav = el => { const d = +el.dataset.d; ui().month = d === 0 ? today().slice(0, 7) : PB.addMonths(ui().month, d); PB.commit(); };
  PB.act.dayOpen = el => {
    const d = el.dataset.d;
    const ps = S().posts.filter(p => p.date === d && p.status !== 'cancelled').sort((a, b) => PB.ORIGIN_RANK[a.origin] - PB.ORIGIN_RANK[b.origin]);
    const ts = S().tasks.filter(t => t.due === d);
    PB.open(`<div class="mform"><header class="mhead"><div><h2>${esc(PB.dowOf(d))}, ${esc(PB.fmtDMY(d))}</h2><p>${ps.length} publicação(ões) · ${ts.length} tarefa(s) com prazo</p></div><button type="button" class="btn icon ghost" data-act="closeDlg" aria-label="Fechar">${ico('x')}</button></header>
      <div class="mbody">${ps.length ? `<h3 class="sec-t">Publicações (próprio primeiro)</h3><ul class="plain">${ps.map(p => `<li>${platBadge(p.platform)} <b>${esc(p.format)}</b> <span class="tag org-${p.origin}">${esc(PB.ORIGIN[p.origin])}</span> <span class="muted">${esc(PB.POST_STATUS[p.status])}${p.window ? ' · ' + esc(p.window) : ''}</span> <button class="btn small ghost" type="button" data-act="editPostFromDay" data-id="${p.id}">Editar</button></li>`).join('')}</ul>` : '<p class="muted">Nenhuma publicação neste dia.</p>'}
      ${ts.length ? `<h3 class="sec-t">Tarefas</h3><ul class="plain">${ts.map(t => `<li>${esc(t.title)} <button class="btn small ghost" type="button" data-act="editTaskFromDay" data-id="${t.id}">Editar</button></li>`).join('')}</ul>` : ''}</div>
      <footer class="mfoot"><span class="spacer"></span><button type="button" class="btn" data-act="newTaskOn" data-d="${d}">Nova tarefa neste dia</button><button type="button" class="btn primary" data-act="newPostOn" data-d="${d}">Nova publicação neste dia</button></footer></div>`);
  };
  PB.act.editPostFromDay = el => { PB.close(); PB.edit('posts', el.dataset.id); };
  PB.act.editTaskFromDay = el => { PB.close(); PB.edit('tasks', el.dataset.id); };
  PB.act.newPostOn = el => { PB.close(); PB.edit('posts', null, { date: el.dataset.d }); };
  PB.act.newTaskOn = el => { PB.close(); PB.edit('tasks', null, { due: el.dataset.d, week: weekStart(el.dataset.d) }); };

  /* ========== REVISÃO DA LEGENDA DE 3 ANOS ========== */
  const RV_CHECK = [
    'Fatos e números atualizados, com fonte de 2026',
    'Cargo, título e partido corretos hoje',
    'Situação de leis/projetos citados (aprovado, arquivado, sancionado?)',
    'Links e @ menções funcionando',
    'Tom alinhado à linha atual: firme, humano, sem juridiquês',
    'Nada superado ou impreciso que gere questionamento ou pedido de retratação',
    'Imagem, vídeo e música com direito de uso e consentimento',
    'Decisão tomada: manter, atualizar, republicar, arquivar ou apagar'
  ];
  const RV_DECISION = { pendente: 'Decidir…', manter: 'Manter como está', atualizar: 'Atualizar e manter', republicar: 'Republicar revisada', arquivar: 'Arquivar (ocultar)', apagar: 'Apagar do perfil' };
  const RV_STATUS = { pendente: 'Pendente', revisada: 'Revisada', aprovada: 'Aprovada' };

  PB.scanText = txt => {
    const out = []; const t = String(txt || ''); if (!t.trim()) return out;
    const yr = new Date().getFullYear();
    const years = [...new Set([...t.matchAll(/\b(?:19|20)\d{2}\b/g)].map(m => +m[0]).filter(y => y <= yr - 1))];
    if (years.length) out.push(['warn', 'Anos citados: ' + years.join(', ')]);
    if (/R\$\s?[\d.,]+/.test(t)) out.push(['warn', 'Valores em R$']);
    if (/\d+(?:[.,]\d+)?\s?%/.test(t)) out.push(['warn', 'Percentuais']);
    const stripped = t.replace(/\b(?:19|20)\d{2}\b/g, '').replace(/R\$\s?[\d.,]+/g, '').replace(/\d+(?:[.,]\d+)?\s?%/g, '');
    if (/\b\d{1,3}(?:\.\d{3})+\b|\b\d{2,}\b/.test(stripped)) out.push(['warn', 'Números e estatísticas (confirmar fonte)']);
    if (/\b(hoje|ontem|amanhã|este ano|neste ano|ano passado|atualmente|recentemente|agora|esta semana|nesta semana|mês passado|último|últimos)\b/i.test(t)) out.push(['warn', 'Tempo relativo (“hoje”, “este ano”…) perde o sentido']);
    if (/\b(PL\s?\d+|projeto de lei|Lei\s?n?[º°.]?\s?[\d.]+|art\.?\s?\d+|decreto|medida provisória|emenda)\b/i.test(t)) out.push(['bad', 'Referência legal — checar vigência e andamento']);
    if (/\b(deputado|delegado|candidato|pré-candidato|vereador|prefeito|governador|senador|presidente|ministro|secretário)\b/i.test(t)) out.push(['warn', 'Cargos e títulos — confirmar quem ocupa hoje']);
    if (/https?:\/\/\S+|www\.\S+/i.test(t)) out.push(['warn', 'Links — testar se ainda funcionam']);
    if (/@\w+/.test(t)) out.push(['warn', 'Menções — perfis ainda ativos?']);
    if (/#\w+/.test(t)) out.push(['info', 'Hashtags — ainda fazem sentido?']);
    return out;
  };
  const flagsHTML = txt => { const f = PB.scanText(txt); return f.length ? f.map(([c, s]) => `<span class="flag ${c}">${esc(s)}</span>`).join('') : '<span class="muted tiny">Cole a legenda original para ver os pontos de atenção.</span>'; };
  PB.live.flags = el => { const box = PB.$(`[data-flags-for="${el.dataset.rid}"]`); if (box) box.innerHTML = flagsHTML(el.value); };

  const ageMonths = ds => { if (!ds) return null; const a = PB.parse(ds), b = new Date(); let m = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()); if (b.getDate() < a.getDate()) m--; return Math.max(0, m); };
  const ageLabel = m => { if (m == null) return 'data não informada'; const y = Math.floor(m / 12), r = m % 12; const ys = y ? `${y} ano${y > 1 ? 's' : ''}` : ''; const ms = r ? `${r} ${r > 1 ? 'meses' : 'mês'}` : ''; return [ys, ms].filter(Boolean).join(' e ') || 'menos de 1 mês'; };

  PB.schemas.reviews = {};
  function reviewCard(r) {
    const m = ageMonths(r.date), done = RV_CHECK.filter((_, i) => (r.chk || {})[i]).length, e = (f, rr = 'n') => `data-e="reviews|${r.id}|${f}" data-r="${rr}"`;
    const rl = (r.revised || '').length, lim = (PB.PLATFORMS[r.platform] || PB.PLATFORMS.x).limit;
    return `<article class="card review">
      <div class="card-h"><h3>${platBadge(r.platform)} Legenda de ${esc(ageLabel(m))} atrás</h3><span class="tag ${m != null && m >= 36 ? 'late' : 'soon'}">${m != null ? (m >= 36 ? '3+ anos' : 'menos de 3 anos') : 'sem data'}</span></div>
      <div class="fgrid rv-meta">
        <div class="field"><label>Plataforma</label>${sel(Object.fromEntries(PB.PKEYS.map(k => [k, pname(k)])), r.platform, e('platform', '1'))}</div>
        <div class="field"><label>Data da publicação original</label><input type="date" ${e('date', '1')} value="${esc(r.date)}"></div>
        <div class="field"><label>Link da publicação</label><input ${e('url')} value="${esc(r.url)}"></div>
        <div class="field"><label>Decisão</label>${sel(RV_DECISION, r.decision, e('decision', '1'))}</div>
        <div class="field"><label>Situação</label>${sel(RV_STATUS, r.status, e('status', '1'))}</div>
      </div>
      <div class="rv-grid">
        <div class="field"><label>Legenda original (como está publicada)</label><textarea rows="9" ${e('original')} data-live="flags" data-rid="${r.id}">${esc(r.original)}</textarea>
          <div class="flags" data-flags-for="${r.id}">${flagsHTML(r.original)}</div></div>
        <div class="field"><label>Legenda revisada (versão de hoje)</label><textarea rows="9" ${e('revised')} data-count="${lim}">${esc(r.revised)}</textarea><small class="count${rl > lim ? ' over' : ''}">${rl} / ${lim}</small></div>
      </div>
      <details class="rv-chk" open><summary>Checklist de revisão <b>${done}/${RV_CHECK.length}</b></summary><ul class="checklist">${RV_CHECK.map((t, i) => `<li><label><input type="checkbox" data-chg="rvChk" data-id="${r.id}" data-i="${i}" ${(r.chk || {})[i] ? 'checked' : ''}><span>${esc(t)}</span></label></li>`).join('')}</ul></details>
      <div class="field"><label>Notas da revisão</label><textarea rows="2" ${e('notes')}>${esc(r.notes)}</textarea></div>
      <div class="row-actions"><button class="btn small" type="button" data-act="rvCopy" data-id="${r.id}">${ico('copy', 14)} Copiar revisada</button><button class="btn small primary" type="button" data-act="rvQueue" data-id="${r.id}">${ico('send', 14)} Enviar para a fila</button><span class="spacer"></span><button class="btn small ghost" type="button" data-act="rvDel" data-id="${r.id}">${ico('trash', 14)} Excluir</button></div>
    </article>`;
  }

  PB.views.revisao = {
    title: 'Revisão de legendas (3 anos)', sub: 'Antes de manter ou republicar uma legenda antiga, confira o que mudou de lá para cá.',
    render() {
      const f = flt('reviews');
      const all = S().reviews;
      const l = all.filter(r => !f.status || r.status === f.status).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
      return `<div class="rule-box"><b>Por que revisar:</b> em três anos mudam leis, números, cargos, links e o contexto político. Use o painel para: 1) colar a legenda original, 2) ver os pontos de atenção automáticos, 3) escrever a versão de hoje, 4) cumprir o checklist e decidir (manter, atualizar, republicar, arquivar ou apagar).</div>
      <div class="filters">${sel({ '': 'Todas as situações', ...RV_STATUS }, f.status || '', 'data-f="reviews.status" aria-label="Situação"')}<span class="spacer"></span><span class="muted">${all.filter(r => r.status === 'pendente').length} pendente(s) de ${all.length}</span><button class="btn primary" type="button" data-act="newReview">${ico('plus', 15)} Nova revisão</button></div>
      ${l.length ? l.map(reviewCard).join('') : '<div class="empty">Nenhuma legenda para revisar com esse filtro.</div>'}`;
    }
  };
  PB.act.newReview = () => {
    const d = PB.addMonths(today().slice(0, 7), -36) + '-01';
    S().reviews.unshift({ id: PB.uid(), platform: 'instagram', date: d, url: '', original: '', revised: '', chk: {}, decision: 'pendente', status: 'pendente', notes: '' });
    PB.commit(); PB.toast('Revisão criada — ajuste a data original');
  };
  PB.act.rvDel = el => PB.remove('reviews', el.dataset.id);
  PB.act.rvCopy = el => { const r = PB.find('reviews', el.dataset.id); if (r) PB.copy(r.revised || r.original, 'Legenda copiada'); };
  PB.act.rvQueue = el => {
    const r = PB.find('reviews', el.dataset.id); if (!r) return;
    const m = ageMonths(r.date);
    PB.edit('posts', null, { platform: r.platform, caption: r.revised || r.original, status: 'prod', notes: `Republicação revisada (original de ${PB.fmtDMY(r.date)}, ${ageLabel(m)} atrás).` });
  };
  PB.chg.rvChk = el => { const r = PB.find('reviews', el.dataset.id); if (!r) return; r.chk = r.chk || {}; r.chk[el.dataset.i] = el.checked; PB.commit(); };
})();
