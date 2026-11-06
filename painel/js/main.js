/* Navegação, configurações, backup, resumo de WhatsApp e inicialização */
(function () {
  'use strict';
  const PB = window.PB;
  const { esc, ico, S, today, addDays, weekStart, fmtDM, fmtDow, clip, $, $$ } = PB;
  const ui = () => PB.state.ui;
  const pname = k => (PB.PLATFORMS[k] || {}).n || k;

  /* ---------- navegação ---------- */
  const NAV = [
    { g: 'Operação de conteúdo', items: [['semana', 'layout'], ['proximos', 'steps'], ['fila', 'send'], ['adaptar', 'layers'], ['calendario', 'calendar'], ['revisao', 'history'], ['modelos', 'file']] },
    { g: 'Projeto paralelo', items: [['prospeccao', 'target'], ['clientes', 'users'], ['resultados', 'chart'], ['financeiro', 'dollar']] }
  ];

  function badge(id) {
    const t0 = today(); let n = 0, cls = '';
    if (id === 'proximos') { n = S().tasks.filter(t => t.status !== 'done' && t.due && t.due <= t0).length + S().posts.filter(p => p.status === 'await').length; cls = 'warn'; }
    else if (id === 'fila') { n = S().posts.filter(p => p.status === 'await').length; }
    else if (id === 'revisao') { n = S().reviews.filter(r => r.status === 'pendente').length; }
    else if (id === 'prospeccao') { n = S().leads.filter(l => !['fechado', 'perdido'].includes(l.stage) && l.nextDate && l.nextDate <= t0).length; cls = 'warn'; }
    return n ? `<span class="nav-b ${cls}">${n}</span>` : '';
  }

  function effectiveTheme() { return document.documentElement.getAttribute('data-theme') || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); }

  PB.chrome = () => {
    const cur = ui().view, v = PB.views[cur];
    $('#nav').innerHTML = NAV.map(grp => `<div class="nav-g">${esc(grp.g)}</div>${grp.items.map(([id, ic]) => `<button type="button" class="nav-i${id === cur ? ' on' : ''}" data-act="go" data-v="${id}"${id === cur ? ' aria-current="page"' : ''}>${ico(ic, 18)}<span>${esc(PB.views[id].title)}</span>${badge(id)}</button>`).join('')}`).join('');
    $('#viewTitle').textContent = v.title;
    $('#viewSub').textContent = typeof v.sub === 'function' ? v.sub() : (v.sub || '');
    document.title = `${v.title} · Painel de Operação — Bruno Lima`;
    const sb = $$('.side-btn'); sb[0].innerHTML = `${ico('db', 16)} Dados e backup`; sb[1].innerHTML = `${ico('sliders', 16)} Configurações`;
    $('.menu-btn').innerHTML = ico('menu', 20);
    $('#btnWa').innerHTML = `${ico('msg', 15)} <span>Resumo WhatsApp</span>`;
    $('#btnTheme').innerHTML = ico(effectiveTheme() === 'dark' ? 'sun' : 'moon', 18);
    renderBanner();
    PB.updateSaved();
  };

  function hasDemo() { return ['tasks', 'posts', 'contents', 'reviews', 'leads', 'clients', 'results', 'finance'].some(k => S()[k].some(x => x.demo)); }
  function renderBanner() {
    const b = $('#banner'); let h = '';
    if (PB.saveFailed || PB.storageBlocked) h = `<div class="banner bad">${ico('alert', 16)} <span>Este navegador não está permitindo salvar. Use <b>Dados e backup → Exportar</b> antes de fechar.</span></div>`;
    else if (hasDemo() && !ui().bannerOff) h = `<div class="banner">${ico('alert', 16)} <span><b>Dados de exemplo carregados</b> (marcados como “exemplo”). Edite à vontade ou limpe tudo de uma vez.</span><button class="btn small" type="button" data-act="clearDemo">Limpar exemplos</button><button class="btn small ghost" type="button" data-act="hideBanner">Entendi</button></div>`;
    else {
      const lb = S().meta.lastBackup; const days = lb ? PB.diffDays(today(), lb) : null;
      if (!hasDemo() && (days == null || days > 14) && (S().tasks.length + S().posts.length) > 3 && !ui().bannerOff) h = `<div class="banner">${ico('download', 16)} <span>${lb ? `Último backup há ${days} dias.` : 'Você ainda não fez backup.'} Os dados ficam só neste navegador.</span><button class="btn small" type="button" data-act="exportJson">Exportar backup</button><button class="btn small ghost" type="button" data-act="hideBanner">Depois</button></div>`;
    }
    b.innerHTML = h;
  }

  PB.updateSaved = () => {
    const e = $('#saved'); if (!e) return;
    if (PB.saveFailed) { e.textContent = 'Não salvo'; e.className = 'saved bad'; }
    else if (PB.savedAt) { e.textContent = 'Salvo às ' + String(PB.savedAt.getHours()).padStart(2, '0') + ':' + String(PB.savedAt.getMinutes()).padStart(2, '0'); e.className = 'saved'; }
    else { e.textContent = ''; }
  };

  function apply(id) { ui().view = id; document.body.classList.remove('menu-open'); PB.save(); PB.render(); window.scrollTo(0, 0); }
  PB.go = id => { if (!PB.views[id]) return; if (location.hash === '#' + id) apply(id); else location.hash = id; };
  window.addEventListener('hashchange', () => { const id = location.hash.slice(1); if (PB.views[id] && id !== ui().view) apply(id); });
  PB.act.go = el => PB.go(el.dataset.v);
  PB.act.toggleMenu = () => document.body.classList.toggle('menu-open');
  PB.act.hideBanner = () => { ui().bannerOff = true; PB.save(); renderBanner(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('menu-open'); });

  PB.act.toggleTheme = () => {
    const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('painel-bruno-lima:theme', next); } catch (e) { /* ignore */ }
    PB.chrome();
  };

  /* ---------- resumo para WhatsApp ---------- */
  PB.waText = () => {
    const t0 = today(), w = weekStart(t0), e = addDays(w, 6), P = S().posts;
    const line = p => `• ${pname(p.platform)} · ${p.format}${p.date ? ' (' + fmtDow(p.date) + ')' : ''}${p.owner ? ' — ' + p.owner : ''}`;
    const pub = P.filter(p => p.status === 'published' && (p.publishedAt || p.date) >= w && (p.publishedAt || p.date) <= e);
    const aw = P.filter(p => p.status === 'await');
    const prod = P.filter(p => ['idea', 'prod', 'ready'].includes(p.status) && p.date && p.date >= t0).sort((a, b) => a.date.localeCompare(b.date) || PB.ORIGIN_RANK[a.origin] - PB.ORIGIN_RANK[b.origin]).slice(0, 8);
    const tasks = S().tasks.filter(t => t.frente === 'bruno' && t.status !== 'done' && t.week === w).sort((a, b) => PB.PRIO_W[b.prio] - PB.PRIO_W[a.prio]).slice(0, 5);
    const out = [`*Resumo da semana (${fmtDM(w)} a ${fmtDM(e)}) — Dep. Delegado Bruno Lima*`, ''];
    out.push(`✅ *Publicado (${pub.length})*`, pub.length ? pub.map(line).join('\n') : '• nada registrado ainda', '');
    out.push(`⏳ *Aguardando confirmação (${aw.length})*`, aw.length ? aw.map(line).join('\n') : '• nada pendente', '');
    out.push('🎨 *Para design/assessoria produzirem (próprio primeiro)*', prod.length ? prod.map(p => line(p) + ' — ' + PB.POST_STATUS[p.status] + (p.origin !== 'proprio' ? ' [' + PB.ORIGIN[p.origin] + ']' : '')).join('\n') : '• fila vazia', '');
    out.push('🎯 *Prioridades da semana*', tasks.length ? tasks.map(t => `• ${t.title}${t.due ? ' (até ' + fmtDM(t.due) + ')' : ''}`).join('\n') : '• sem tarefas abertas');
    return out.join('\n');
  };
  PB.act.waSummary = () => {
    PB.open(`<div class="mform"><header class="mhead"><div><h2>Resumo para o WhatsApp</h2><p>Pronto para colar no grupo da equipe de design e assessoria.</p></div><button type="button" class="btn icon ghost" data-act="closeDlg" aria-label="Fechar">${ico('x')}</button></header>
      <div class="mbody"><textarea id="waTxt" rows="16" readonly class="mono">${esc(PB.waText())}</textarea></div>
      <footer class="mfoot"><span class="spacer"></span><button type="button" class="btn ghost" data-act="closeDlg">Fechar</button><button type="button" class="btn primary" data-act="copyWa">${ico('copy', 15)} Copiar texto</button></footer></div>`);
  };
  PB.act.copyWa = () => PB.copy($('#waTxt').value, 'Resumo copiado para colar no WhatsApp');

  /* ---------- configurações ---------- */
  PB.act.openSettings = () => {
    const s = PB.state.settings;
    const lines = a => a.join('\n');
    const fields = [
      { k: 'hoursMin', label: 'Horas mínimas por semana', type: 'number', step: 0.5, min: 0 },
      { k: 'hoursMax', label: 'Horas máximas por semana', type: 'number', step: 0.5, min: 0 },
      { k: 'defaultHours', label: 'Horas disponíveis (padrão)', type: 'number', step: 0.5, min: 0 },
      { k: 'incomeGoal', label: 'Meta mensal de renda extra (R$)', type: 'money' },
      { k: 'followUpDays', label: 'Intervalo de follow-up (dias)', type: 'number', step: 1, min: 1 },
      ...PB.PKEYS.map(k => ({ k: 'cad_' + k, label: `Meta semanal — ${pname(k)} (posts)`, type: 'number', step: 1, min: 0 })),
      { k: 'owners', label: 'Responsáveis (um por linha)', type: 'textarea', rows: 4 },
      { k: 'pilares', label: 'Pilares editoriais (um por linha)', type: 'textarea', rows: 4 },
      { k: 'windows', label: 'Janelas de publicação (uma por linha)', type: 'textarea', rows: 4 },
      { k: 'checklist', label: 'Checklist padrão antes de publicar (um item por linha)', type: 'textarea', rows: 8 }
    ];
    const values = { hoursMin: s.hoursMin, hoursMax: s.hoursMax, defaultHours: s.defaultHours, incomeGoal: s.incomeGoal, followUpDays: s.followUpDays, owners: lines(s.owners), pilares: lines(s.pilares), windows: lines(s.windows), checklist: lines(s.checklist.map(c => c.text)) };
    PB.PKEYS.forEach(k => { values['cad_' + k] = s.cadence[k]; });
    PB.openForm({
      title: 'Configurações', sub: 'Ajuste faixas de horas, metas, listas e o checklist padrão.', wide: true, fields, values,
      onSubmit: v => {
        const arr = t => t.split('\n').map(x => x.trim()).filter(Boolean);
        s.hoursMin = Math.max(0, v.hoursMin); s.hoursMax = Math.max(s.hoursMin, v.hoursMax); s.defaultHours = Math.min(s.hoursMax, Math.max(s.hoursMin, v.defaultHours));
        s.incomeGoal = v.incomeGoal; s.followUpDays = Math.max(1, v.followUpDays || 7);
        PB.PKEYS.forEach(k => { s.cadence[k] = v['cad_' + k]; });
        s.owners = arr(v.owners); s.pilares = arr(v.pilares); s.windows = arr(v.windows);
        const old = s.checklist; s.checklist = arr(v.checklist).map((text, i) => ({ id: old[i] ? old[i].id : 'c' + PB.uid(), text }));
        PB.commit(); PB.toast('Configurações salvas');
      }
    });
  };

  /* ---------- dados e backup ---------- */
  PB.act.openData = () => {
    const lb = S().meta.lastBackup;
    PB.open(`<div class="mform"><header class="mhead"><div><h2>Dados e backup</h2><p>Tudo fica salvo neste navegador. Exporte um backup para não perder nada e para abrir em outro aparelho.</p></div><button type="button" class="btn icon ghost" data-act="closeDlg" aria-label="Fechar">${ico('x')}</button></header>
      <div class="mbody data-list">
        <div class="data-i"><div><b>Exportar backup (JSON)</b><span>Último backup: ${lb ? esc(PB.fmtDMY(lb)) : 'nunca'}</span></div><button type="button" class="btn primary" data-act="exportJson">${ico('download', 15)} Exportar</button></div>
        <div class="data-i"><div><b>Importar backup</b><span>Substitui todos os dados atuais pelos do arquivo.</span></div><button type="button" class="btn" data-act="importJson">Importar…</button></div>
        <div class="data-i"><div><b>Exportar fila de publicações (CSV)</b><span>Para compartilhar com design e assessoria no Excel/Sheets.</span></div><button type="button" class="btn" data-act="csvQueue">CSV</button></div>
        <div class="data-i"><div><b>Limpar dados de exemplo</b><span>Remove só o que está marcado como exemplo.</span></div><button type="button" class="btn" data-act="clearDemo">Limpar</button></div>
        <div class="data-i"><div><b>Carregar dados de exemplo</b><span>Adiciona exemplos para ver o painel funcionando.</span></div><button type="button" class="btn" data-act="loadDemo">Carregar</button></div>
        <div class="data-i"><div><b>Restaurar modelos padrão</b><span>Recria modelos padrão que tenham sido excluídos (não altera os seus).</span></div><button type="button" class="btn" data-act="restoreTpl">Restaurar</button></div>
        <div class="data-i danger"><div><b>Apagar tudo e começar do zero</b><span>Remove tarefas, fila, clientes, finanças e demais registros.</span></div><button type="button" class="btn danger" data-act="wipe">Apagar tudo</button></div>
      </div>
      <footer class="mfoot"><span class="spacer"></span><button type="button" class="btn" data-act="closeDlg">Fechar</button></footer></div>`);
  };
  PB.act.exportJson = () => { PB.download(`painel-bruno-lima-${today()}.json`, JSON.stringify(PB.state, null, 2)); S().meta.lastBackup = today(); PB.save(); renderBanner(); PB.toast('Backup exportado'); };
  PB.act.importJson = () => { $('#fileImport').value = ''; $('#fileImport').click(); };
  $('#fileImport').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = async () => {
      let data; try { data = JSON.parse(rd.result); } catch (er) { PB.toast('Arquivo inválido: não é um JSON'); return; }
      if (!data || typeof data !== 'object' || !Array.isArray(data.tasks) || !Array.isArray(data.posts)) { PB.toast('Arquivo não parece ser um backup deste painel'); return; }
      const ok = await PB.ask(`Importar “${f.name}”? Os dados atuais serão substituídos.`, { ok: 'Importar e substituir', danger: true });
      if (!ok) return;
      PB.state = PB.normalize(data); PB.save(true); PB.close(); PB.render(); PB.toast('Backup importado');
    };
    rd.readAsText(f);
  });
  PB.act.clearDemo = async () => {
    const ok = await PB.ask('Remover todos os itens marcados como exemplo? Seus próprios registros não serão tocados.', { ok: 'Limpar exemplos' });
    if (!ok) return;
    ['tasks', 'posts', 'contents', 'reviews', 'leads', 'clients', 'results', 'finance'].forEach(k => { S()[k] = S()[k].filter(x => !x.demo); });
    S().meta.demo = false; ui().contentId = ''; PB.close(); PB.commit(); PB.toast('Exemplos removidos');
  };
  PB.act.loadDemo = () => {
    const d = PB.demoData(); Object.keys(d).forEach(k => { S()[k] = S()[k].concat(d[k]); });
    S().meta.demo = true; ui().bannerOff = false; PB.close(); PB.commit(); PB.toast('Exemplos carregados');
  };
  PB.act.restoreTpl = () => {
    const have = new Set(S().templates.map(t => t.name)); let n = 0;
    PB.baseTemplates().forEach(t => { if (!have.has(t.name)) { S().templates.push(Object.assign({ id: PB.uid() }, t)); n++; } });
    PB.commit(); PB.toast(n ? `${n} modelo(s) restaurado(s)` : 'Todos os modelos padrão já existem');
  };
  PB.act.wipe = async () => {
    const ok = await PB.ask('Isso apaga TODOS os registros deste navegador. Exporte um backup antes se tiver dúvida. Continuar?', { title: 'Apagar tudo?', ok: 'Apagar tudo', danger: true });
    if (!ok) return;
    const keepSettings = S().settings; PB.state = PB.normalize(PB.blank()); PB.state.settings = keepSettings;
    PB.state.templates = PB.baseTemplates().map(t => Object.assign({ id: PB.uid() }, t));
    PB.save(true); PB.close(); PB.render(); PB.toast('Painel zerado');
  };

  /* ---------- inicialização ---------- */
  PB.load();
  const h = location.hash.slice(1);
  if (PB.views[h]) ui().view = h;
  document.getElementById('scrim');
  PB.render();
})();
