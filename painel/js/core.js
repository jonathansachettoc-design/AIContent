/* Painel de Operação — núcleo: utilitários, estado, persistência, formulários, diálogos */
(function () {
  'use strict';
  const PB = window.PB = { act: {}, chg: {}, sub: {}, live: {}, views: {}, schemas: {}, hooks: {} };
  const KEY = 'painel-bruno-lima:v1';
  PB.KEY = KEY;

  /* ---------- utilitários ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  PB.$ = $; PB.$$ = $$; PB.esc = esc;
  PB.uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
  PB.sum = (arr, fn) => arr.reduce((a, x) => a + (Number(fn(x)) || 0), 0);
  PB.clip = (s, n) => { s = String(s || '').trim(); if (s.length <= n) return s; const cut = s.slice(0, n - 1); const sp = cut.lastIndexOf(' '); return (sp > n * 0.6 ? cut.slice(0, sp) : cut).trimEnd() + '…'; };
  PB.S = () => PB.state;

  /* ---------- datas (sempre strings AAAA-MM-DD, no fuso local) ---------- */
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => iso(new Date());
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const weekStart = s => { const d = parse(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
  const diffDays = (a, b) => Math.round((parse(a) - parse(b)) / 86400000);
  const DOW = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
  const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const dowOf = s => DOW[(parse(s).getDay() + 6) % 7];
  const fmtDM = s => s ? `${s.slice(8, 10)}/${s.slice(5, 7)}` : '—';
  const fmtDMY = s => s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—';
  const fmtDow = s => s ? `${dowOf(s)} ${fmtDM(s)}` : 'sem data';
  const monthLabel = ym => `${MONTHS[+ym.slice(5, 7) - 1]} de ${ym.slice(0, 4)}`;
  const addMonths = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
  const rel = s => {
    if (!s) return { t: 'Sem data', c: 'none' };
    const n = diffDays(s, today());
    if (n < 0) return { t: n === -1 ? 'Ontem' : `Atrasado ${-n}d`, c: 'late' };
    if (n === 0) return { t: 'Hoje', c: 'today' };
    if (n === 1) return { t: 'Amanhã', c: 'soon' };
    if (n <= 7) return { t: fmtDow(s), c: 'soon' };
    return { t: fmtDM(s), c: 'later' };
  };
  Object.assign(PB, { pad, iso, parse, today, addDays, weekStart, diffDays, DOW, MONTHS, dowOf, fmtDM, fmtDMY, fmtDow, monthLabel, addMonths, rel });

  const brl = n => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const num = n => Number(n || 0).toLocaleString('pt-BR');
  const hrs = n => (Math.round((Number(n) || 0) * 10) / 10).toString().replace('.', ',') + ' h';
  Object.assign(PB, { brl, num, hrs });

  /* ---------- ícones ---------- */
  const IC = {
    layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
    steps: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/>',
    layers: '<path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    history: '<path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    chart: '<path d="M18 20V10M12 20V4M6 20v-6"/>',
    dollar: '<path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    menu: '<path d="M3 12h18M3 6h18M3 18h18"/>',
    left: '<path d="M15 18l-6-6 6-6"/>',
    right: '<path d="M9 18l6-6-6-6"/>',
    sun: '<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    msg: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>'
  };
  PB.ico = (n, s = 18) => `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;

  /* ---------- constantes de domínio ---------- */
  PB.PLATFORMS = {
    x: { n: 'X', limit: 280, formats: ['Post', 'Thread', 'Vídeo curto', 'Quote / resposta', 'Enquete'], tip: 'Direto e curto: tese na 1ª linha, uma única ideia, CTA no fim. Thread só se houver sequência de fatos.' },
    instagram: { n: 'Instagram', limit: 2200, formats: ['Reels', 'Carrossel', 'Foto', 'Stories', 'Collab (Reels)', 'Live'], tip: 'Gancho nos 3 primeiros segundos, legenda com CTA de engajamento, stories para opinião, enquete e link.' },
    threads: { n: 'Threads', limit: 500, formats: ['Post', 'Conversa / pergunta', 'Foto / vídeo'], tip: 'Tom de conversa: opinião + pergunta aberta para gerar resposta. Evite tom de comunicado.' },
    tiktok: { n: 'TikTok', limit: 2200, formats: ['Vídeo vertical', 'Carrossel de fotos', 'Collab / dueto'], tip: 'Vertical 9:16, gancho em 2 segundos, ritmo rápido, legenda curta. Reaproveite o Reels, mas refaça o gancho.' },
    youtube: { n: 'YouTube', limit: 5000, titleLimit: 100, formats: ['Shorts', 'Vídeo longo', 'Live', 'Comunidade'], tip: 'Título claro (até 100 caracteres), descrição com fontes e links, capa legível. Shorts = corte do Reels.' }
  };
  PB.PKEYS = ['x', 'instagram', 'threads', 'tiktok', 'youtube'];
  PB.PRIO = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };
  PB.PRIO_W = { alta: 3, media: 2, baixa: 1 };
  PB.TASK_STATUS = { todo: 'A fazer', doing: 'Em andamento', wait: 'Aguardando', done: 'Concluída' };
  PB.POST_STATUS = { idea: 'Ideia', prod: 'Em produção', ready: 'Pronto p/ publicar', await: 'Aguardando confirmação', published: 'Publicado', cancelled: 'Cancelado' };
  PB.ORIGIN = { proprio: 'Conteúdo próprio', collab: 'Collab', repost: 'Repost' };
  PB.ORIGIN_RANK = { proprio: 0, collab: 1, repost: 2 };
  PB.FRENTE = { bruno: 'Delegado Bruno Lima', paralelo: 'Projeto paralelo' };
  PB.FRENTE_SHORT = { bruno: 'Bruno Lima', paralelo: 'Paralelo' };
  PB.STAGES = { mapeado: 'Mapeado', abordado: 'Abordado', conversando: 'Conversando', proposta: 'Proposta enviada', negociacao: 'Negociação', fechado: 'Fechado', perdido: 'Perdido' };
  PB.opts = o => Object.entries(o).map(([v, l]) => ({ v, l }));
  PB.platBadge = k => { const p = PB.PLATFORMS[k]; return p ? `<span class="plat" data-p="${k}"><i></i>${esc(p.n)}</span>` : ''; };
  PB.sel = (o, value, attrs = '') => `<select ${attrs}>${PB.opts(o).map(x => `<option value="${esc(x.v)}"${x.v === value ? ' selected' : ''}>${esc(x.l)}</option>`).join('')}</select>`;

  /* ---------- estado e persistência ---------- */
  PB.defaultSettings = () => ({
    hoursMin: 5, hoursMax: 10, defaultHours: 8, hoursByWeek: {}, incomeGoal: 2000, followUpDays: 7,
    cadence: { x: 5, instagram: 4, threads: 5, tiktok: 3, youtube: 1 },
    owners: ['Eu', 'Equipe de design', 'Assessoria', 'Editor de vídeo', 'Head de Comunicação'],
    pilares: ['Segurança Pública', 'Causa Animal', 'Ação legislativa', 'Bastidores do mandato', 'Prestação de contas'],
    windows: ['Manhã (7h–10h)', 'Almoço (11h30–14h)', 'Tarde (15h–18h)', 'Noite (19h–22h)', 'Flexível'],
    checklist: [
      'Fatos, dados e números conferidos em fonte oficial (2026) e a fonte está registrada',
      'Nome, cargo e @ do Deputado corretos',
      'Tom certo: firme com o crime, humano com as vítimas (pessoas e animais)',
      'Legenda final revisada (ortografia, clareza, sem juridiquês)',
      'CTA claro e link/petição testado',
      'Adaptado para a plataforma (formato, proporção, limite de caracteres) — nada de copiar e colar cego',
      'Legenda/texto na tela e áudio legíveis (acessibilidade)',
      'Imagens, vídeos e músicas com direito de uso e autorização',
      'Cenas sensíveis (violência, vítimas, menores) tratadas com cuidado e aviso quando necessário',
      'Marcações, hashtags e collabs conferidos',
      'Responsável confirmou e a janela de publicação está reservada'
    ].map((text, i) => ({ id: 'c' + (i + 1), text }))
  });
  PB.blank = () => ({
    v: 1, meta: { demo: false, lastBackup: '' }, settings: PB.defaultSettings(),
    ui: { view: 'semana', week: weekStart(today()), month: today().slice(0, 7), finMonth: today().slice(0, 7), filters: {}, contentId: '', theme: '' },
    tasks: [], posts: [], contents: [], reviews: [], templates: [], leads: [], clients: [], results: [], finance: []
  });

  PB.normalize = st => {
    const base = PB.blank();
    const out = Object.assign({}, base, st);
    out.settings = Object.assign(PB.defaultSettings(), st.settings || {});
    out.settings.cadence = Object.assign(PB.defaultSettings().cadence, (st.settings || {}).cadence || {});
    out.ui = Object.assign(base.ui, st.ui || {});
    out.meta = Object.assign({ demo: false, lastBackup: '' }, st.meta || {});
    ['tasks', 'posts', 'contents', 'reviews', 'templates', 'leads', 'clients', 'results', 'finance'].forEach(k => { if (!Array.isArray(out[k])) out[k] = []; });
    out.ui.week = weekStart(today());
    out.ui.month = today().slice(0, 7);
    out.ui.finMonth = today().slice(0, 7);
    if (!PB.views[out.ui.view]) out.ui.view = 'semana';
    return out;
  };

  PB.load = () => {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { PB.storageBlocked = true; }
    if (raw) {
      try { PB.state = PB.normalize(JSON.parse(raw)); return; } catch (e) { console.warn('Dados salvos ilegíveis; iniciando com exemplos.', e); }
    }
    PB.state = PB.normalize(PB.seed());
    PB.save(true);
  };

  let saveT;
  PB.flush = () => {
    clearTimeout(saveT);
    try { localStorage.setItem(KEY, JSON.stringify(PB.state)); PB.savedAt = new Date(); PB.saveFailed = false; }
    catch (e) { PB.saveFailed = true; }
    PB.updateSaved && PB.updateSaved();
  };
  PB.save = now => { clearTimeout(saveT); if (now) PB.flush(); else saveT = setTimeout(PB.flush, 200); };
  window.addEventListener('pagehide', () => PB.flush());
  document.addEventListener('visibilitychange', () => { if (document.hidden) PB.flush(); });

  PB.find = (coll, id) => PB.state[coll].find(x => x.id === id);
  PB.commit = () => { PB.save(); PB.render(); };
  let idleT;
  // salva já, mas só redesenha quando o foco sair dos campos (evita perder o cursor ao digitar/tabular)
  PB.softCommit = () => {
    PB.save();
    clearTimeout(idleT);
    idleT = setTimeout(function tick() {
      const a = document.activeElement;
      if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && $('#view').contains(a)) { idleT = setTimeout(tick, 700); return; }
      PB.render();
    }, 500);
  };

  PB.remove = (coll, id) => {
    const arr = PB.state[coll]; const i = arr.findIndex(x => x.id === id);
    if (i < 0) return;
    const rec = arr.splice(i, 1)[0];
    PB.commit();
    PB.toast('Item excluído', { undo: () => { arr.splice(Math.min(i, arr.length), 0, rec); PB.commit(); } });
  };

  /* ---------- render ---------- */
  PB.render = () => {
    const v = PB.views[PB.state.ui.view] || PB.views.semana;
    const main = $('#view');
    const a = document.activeElement;
    const key = a && a.dataset ? a.dataset.k : null;
    const caret = key && a.selectionStart != null && a.type !== 'number' && a.type !== 'date' ? a.selectionStart : null;
    const y = window.scrollY;
    main.innerHTML = v.render();
    window.scrollTo(0, y);
    if (key) {
      const n = main.querySelector(`[data-k="${key}"]`);
      if (n) { n.focus({ preventScroll: true }); if (caret != null) { try { n.setSelectionRange(caret, caret); } catch (e) { /* ignore */ } } }
    }
    if (v.after) v.after();
    PB.chrome && PB.chrome();
  };

  /* ---------- diálogos ---------- */
  PB.open = (html, o = {}) => {
    const d = $('#dlg');
    d.className = 'modal ' + (o.cls || '');
    d.innerHTML = html;
    if (!d.open) d.showModal();
    return d;
  };
  PB.close = () => { const d = $('#dlg'); if (d.open) d.close(); };
  PB.act.closeDlg = () => PB.close();

  PB.ask = (msg, o = {}) => new Promise(res => {
    const d = $('#dlg2');
    d.innerHTML = `<div class="mform"><div class="mbody"><h2>${esc(o.title || 'Confirmar')}</h2><p>${esc(msg)}</p></div><footer class="mfoot"><span class="spacer"></span><button type="button" class="btn ghost" data-r="0">Cancelar</button><button type="button" class="btn ${o.danger ? 'danger' : 'primary'}" data-r="1">${esc(o.ok || 'Confirmar')}</button></footer></div>`;
    let done = false;
    const fin = v => { if (done) return; done = true; if (d.open) d.close(); res(v); };
    d.onclick = e => { const b = e.target.closest('[data-r]'); if (b) fin(b.dataset.r === '1'); else if (e.target === d) fin(false); };
    d.onclose = () => fin(false);
    d.showModal();
  });

  PB.toast = (msg, o = {}) => {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `<span>${esc(msg)}</span>${o.undo ? '<button type="button" class="btn small">Desfazer</button>' : ''}`;
    const kill = () => { t.classList.add('out'); setTimeout(() => t.remove(), 250); };
    if (o.undo) $('button', t).onclick = () => { o.undo(); kill(); };
    $('#toasts').appendChild(t);
    setTimeout(kill, o.undo ? 7000 : 3200);
  };

  PB.copy = async (text, okMsg = 'Copiado!') => {
    try { await navigator.clipboard.writeText(text); PB.toast(okMsg); return true; }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (er) { /* ignore */ }
      ta.remove(); PB.toast(ok ? okMsg : 'Não foi possível copiar — selecione e copie manualmente'); return ok;
    }
  };

  PB.download = (name, text, type = 'application/json') => {
    const blob = new Blob([text], { type: type + ';charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  /* ---------- construtor de formulários ---------- */
  const normOpts = (o, vals) => {
    if (typeof o === 'function') o = o(vals);
    if (!o) return [];
    if (Array.isArray(o)) return o.map(x => typeof x === 'object' ? x : { v: x, l: x });
    return Object.entries(o).map(([v, l]) => ({ v, l }));
  };
  const optHTML = (opts, v) => opts.map(o => `<option value="${esc(o.v)}"${String(o.v) === String(v) ? ' selected' : ''}>${esc(o.l)}</option>`).join('');

  function fieldHTML(f, vals) {
    const raw = vals[f.k]; const v = raw == null ? '' : raw; const id = 'ff_' + f.k;
    const req = f.req ? ' required' : '';
    let ctl;
    switch (f.type) {
      case 'textarea': ctl = `<textarea id="${id}" name="${f.k}" rows="${f.rows || 4}" placeholder="${esc(f.ph || '')}"${req}>${esc(v)}</textarea>`; break;
      case 'select': ctl = `<select id="${id}" name="${f.k}"${req}>${optHTML(normOpts(f.options, vals), v)}</select>`; break;
      case 'combo': ctl = `<input id="${id}" name="${f.k}" list="dl_${f.k}" value="${esc(v)}" placeholder="${esc(f.ph || '')}" autocomplete="off"><datalist id="dl_${f.k}">${normOpts(f.options, vals).map(o => `<option value="${esc(o.v)}">`).join('')}</datalist>`; break;
      case 'number': ctl = `<input id="${id}" name="${f.k}" type="number" inputmode="decimal" step="${f.step || 'any'}"${f.min != null ? ` min="${f.min}"` : ''}${f.max != null ? ` max="${f.max}"` : ''} value="${esc(v)}">`; break;
      case 'money': ctl = `<input id="${id}" name="${f.k}" type="number" inputmode="decimal" step="0.01" min="0" value="${esc(v)}">`; break;
      case 'date': ctl = `<input id="${id}" name="${f.k}" type="date" value="${esc(v)}"${req}>`; break;
      default: ctl = `<input id="${id}" name="${f.k}" type="text" value="${esc(v)}" placeholder="${esc(f.ph || '')}"${req} autocomplete="off">`;
    }
    const span = f.span === 2 || f.type === 'textarea' ? ' span2' : '';
    return `<div class="field${span}"><label for="${id}">${esc(f.label)}${f.req ? ' *' : ''}</label>${ctl}${f.limit ? `<small class="count" data-count-for="${f.k}"></small>` : ''}${f.hint ? `<small>${esc(f.hint)}</small>` : ''}</div>`;
  }

  PB.openForm = o => {
    const vals = Object.assign({}, o.values || {});
    const fields = o.fields;
    const html = `<form class="mform" novalidate>
      <header class="mhead"><div><h2>${esc(o.title)}</h2>${o.sub ? `<p>${esc(o.sub)}</p>` : ''}</div><button type="button" class="btn icon ghost" data-act="closeDlg" aria-label="Fechar">${PB.ico('x')}</button></header>
      <div class="mbody fgrid">${fields.map(f => fieldHTML(f, vals)).join('')}</div>
      <footer class="mfoot">${o.onDelete ? '<button type="button" class="btn danger ghost" data-m="del">Excluir</button>' : ''}<span class="spacer"></span>${(o.extra || []).map((x, i) => `<button type="button" class="btn" data-m="x${i}">${esc(x.label)}</button>`).join('')}<button type="button" class="btn ghost" data-act="closeDlg">Cancelar</button><button type="submit" class="btn primary">${esc(o.submit || 'Salvar')}</button></footer>
    </form>`;
    const d = PB.open(html, { cls: o.wide ? 'wide' : '' });
    const form = $('form', d);
    const read = () => {
      const out = {};
      fields.forEach(f => {
        const el = form.elements[f.k]; if (!el) return;
        let v = el.value;
        if (f.type === 'number' || f.type === 'money') v = v === '' ? 0 : parseFloat(v);
        out[f.k] = v;
      });
      return out;
    };
    const counts = () => {
      const cur = read();
      fields.filter(f => f.limit).forEach(f => {
        const lim = f.limit(cur); const el = form.elements[f.k]; const sp = $(`[data-count-for="${f.k}"]`, form);
        if (!sp || !lim) return;
        sp.textContent = `${el.value.length} / ${lim} caracteres`;
        sp.classList.toggle('over', el.value.length > lim);
      });
    };
    form.addEventListener('input', counts);
    form.addEventListener('change', () => {
      const cur = read();
      fields.filter(f => typeof f.options === 'function').forEach(f => {
        const el = form.elements[f.k]; const opts = normOpts(f.options, cur);
        if (f.type === 'select') { const keep = opts.some(x => String(x.v) === String(el.value)) ? el.value : (opts[0] ? opts[0].v : ''); el.innerHTML = optHTML(opts, keep); }
        else if (f.type === 'combo') { $('#dl_' + f.k, form).innerHTML = opts.map(x => `<option value="${esc(x.v)}">`).join(''); }
      });
      counts();
    });
    counts();
    form.addEventListener('submit', e => {
      e.preventDefault();
      const miss = fields.find(f => f.req && !String(form.elements[f.k].value).trim());
      if (miss) { const el = form.elements[miss.k]; el.classList.add('invalid'); el.focus(); PB.toast(`Preencha: ${miss.label}`); return; }
      if (o.onSubmit(read()) !== false) PB.close();
    });
    form.addEventListener('click', e => {
      const b = e.target.closest('[data-m]'); if (!b) return;
      if (b.dataset.m === 'del') { PB.close(); o.onDelete(); }
      else { const x = o.extra[+b.dataset.m.slice(1)]; if (x.onClick(read()) !== false) PB.close(); }
    });
    const first = form.querySelector('input:not([type=hidden]),textarea,select');
    if (first) setTimeout(() => first.focus(), 30);
    return d;
  };

  PB.edit = (coll, id, preset = {}) => {
    const sc = PB.schemas[coll];
    const rec = id ? PB.find(coll, id) : null;
    if (id && !rec) return;
    PB.openForm({
      title: rec ? sc.edit : sc.create, sub: sc.sub, wide: sc.wide,
      fields: sc.fields, values: rec || Object.assign(sc.defaults(), preset),
      onDelete: rec ? () => PB.remove(coll, id) : null,
      extra: sc.extra ? sc.extra(rec) : [],
      onSubmit: vals => {
        let r = rec;
        if (r) Object.assign(r, vals); else { r = Object.assign({ id: PB.uid() }, vals); PB.state[coll].push(r); }
        if (sc.after) sc.after(r, !rec);
        PB.commit(); PB.toast('Salvo');
      }
    });
  };

  /* ---------- eventos globais ---------- */
  const setPath = (obj, path, val) => { const p = path.split('.'); let o = obj; while (p.length > 1) { const k = p.shift(); if (o[k] == null || typeof o[k] !== 'object') o[k] = {}; o = o[k]; } o[p[0]] = val; };
  PB.setPath = setPath;

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const fn = PB.act[el.dataset.act];
    if (fn) { if (el.tagName === 'A') e.preventDefault(); fn(el, e); }
  });

  document.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.e) { // edição inline: coleção|id|campo
      const [coll, id, field] = el.dataset.e.split('|');
      const rec = PB.find(coll, id); if (!rec) return;
      let v = el.type === 'checkbox' ? el.checked : el.value;
      if (el.dataset.t === 'num') v = v === '' ? 0 : (parseFloat(String(v).replace(',', '.')) || 0);
      setPath(rec, field, v);
      if (PB.hooks[coll]) PB.hooks[coll](rec, field);
      if (el.dataset.r === '1') PB.commit(); else if (el.dataset.r === 'n') PB.save(); else PB.softCommit();
    } else if (el.dataset.f) { // filtros: grupo.campo
      const [g, k] = el.dataset.f.split('.');
      const F = PB.state.ui.filters; F[g] = F[g] || {}; F[g][k] = el.value;
      PB.save(); PB.render();
    } else if (el.dataset.chg && PB.chg[el.dataset.chg]) {
      PB.chg[el.dataset.chg](el);
    }
  });

  let searchT;
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.f && el.type === 'search') {
      const [g, k] = el.dataset.f.split('.');
      clearTimeout(searchT);
      searchT = setTimeout(() => { const F = PB.state.ui.filters; F[g] = F[g] || {}; F[g][k] = el.value; PB.save(); PB.render(); }, 220);
    } else if (el.dataset.live && PB.live[el.dataset.live]) {
      PB.live[el.dataset.live](el);
    }
    if (el.dataset.count) { // contador de caracteres ao vivo
      const lim = +el.dataset.count; const out = el.parentElement.querySelector('.count');
      if (out) { out.textContent = `${el.value.length} / ${lim}`; out.classList.toggle('over', el.value.length > lim); }
    }
  });

  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-sub]');
    if (f && PB.sub[f.dataset.sub]) { e.preventDefault(); PB.sub[f.dataset.sub](f); }
  });

  $('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') PB.close(); });
})();
