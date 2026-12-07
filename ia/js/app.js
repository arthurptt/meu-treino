/* Interface: telas, formulários, sessão de treino. Usa Library, Engine e Store. */
(function () {
  'use strict';
  const L = window.Library, E = window.Engine, Store = window.Store;
  let S = Store.load();
  const save = () => { if (!Store.save(S)) toast('Não foi possível salvar no aparelho. Exporte um backup.'); };

  // ---------- utilitários ----------
  const $ = s => document.querySelector(s);
  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pad = n => String(n).padStart(2, '0');
  const todayStr = () => E.ymd(new Date());
  const nowHM = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const fmt = (s, o) => E.parseYmd(s).toLocaleDateString('pt-BR', o);
  const dm = s => fmt(s, { day: '2-digit', month: '2-digit' });
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const WD = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const sortActs = arr => arr.slice().sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')));

  const P = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const IC = {
    home: P('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>'),
    dumbbell: P('<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>'),
    cal: P('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    chart: P('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    user: P('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
    plus: P('<path d="M12 5v14M5 12h14"/>'),
    check: P('<path d="M5 12l5 5L20 7"/>'),
    flame: P('<path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 1.5 1 2.5 2.5 3 4 .5-3-1-5 0-8z"/>'),
    racket: P('<circle cx="10" cy="9" r="6"/><path d="M14.5 13.5L20 19M8 7h.01M12 7h.01M10 10h.01M8 11h.01M12 11h.01"/>'),
    run: P('<circle cx="14" cy="4" r="2"/><path d="M6 21l4-6 3 2 1-6 3 3h3M9 10l3-3 3 1"/>'),
    moon: P('<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>'),
    leaf: P('<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15M5 19l7-7"/>'),
    clock: P('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    swap: P('<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>'),
    alert: P('<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>'),
    left: P('<path d="M15 18l-6-6 6-6"/>'), right: P('<path d="M9 18l6-6-6-6"/>'),
    elbow: P('<path d="M4 6l6 6-2 8M10 12l10-2"/><circle cx="10" cy="12" r="2"/>'),
    info: P('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>')
  };
  const TYPE = {
    gym: { l: 'Musculação', k: 'gym', i: 'dumbbell' }, hyrox: { l: 'HYROX', k: 'hyrox', i: 'flame' },
    padel: { l: 'Padel', k: 'padel', i: 'racket' }, other: { l: 'Outra', k: 'other', i: 'run' }, disp: { l: 'Disponibilidade', k: 'rest', i: 'clock' }
  };
  const KIND = {
    completo: { l: 'Treino completo', k: 'gym', i: 'dumbbell' }, reduzido: { l: 'Treino reduzido', k: 'gym', i: 'dumbbell' },
    hyrox: { l: 'HYROX', k: 'hyrox', i: 'flame' }, padel: { l: 'Padel', k: 'padel', i: 'racket' },
    leve: { l: 'Atividade leve', k: 'rest', i: 'leaf' }, recuperacao: { l: 'Recuperação', k: 'rest', i: 'leaf' },
    descanso: { l: 'Descanso', k: 'rest', i: 'moon' }, feito: { l: 'Concluído', k: 'gym', i: 'check' }
  };
  const MORDER = ['dorsais', 'trapezio', 'ombros', 'biceps', 'triceps', 'peito', 'antebraco', 'quadriceps', 'posteriores', 'gluteos', 'panturrilhas', 'core', 'lombar'];

  function actTitle(a) {
    if (a.type === 'gym') return a.split && L.SPLITS[a.split] ? `Treino ${a.split} — ${L.SPLITS[a.split].title}` : 'Musculação';
    if (a.type === 'other') return (L.OTHER_TYPES[a.subtype] || {}).label || 'Atividade';
    return TYPE[a.type].l;
  }
  function actSub(a) {
    const p = [];
    if (a.duration) p.push(a.duration + ' min');
    if (a.rpe) p.push('RPE ' + a.rpe);
    if (a.type === 'gym') p.push((a.exercises || []).reduce((n, e) => n + e.sets.filter(s => s.done).length, 0) + ' séries');
    if (a.elbow) p.push('cotovelo ' + a.elbow + '/10');
    return p.join(' · ');
  }
  const icoBox = (i, k) => `<div class="ico k-${k}">${IC[i]}</div>`;

  function chipsHTML(name, opts, sel, o) {
    o = o || {};
    const selArr = Array.isArray(sel) ? sel.map(String) : [String(sel)];
    return `<div class="chips" data-name="${name}"${o.multi ? ' data-multi="1"' : ''}${o.on ? ` data-on="${o.on}"` : ''}>` +
      opts.map(([v, l]) => `<button type="button" class="chip${selArr.includes(String(v)) ? ' on' : ''}" data-v="${esc(v)}">${l}</button>`).join('') + '</div>';
  }
  function readChips(name) {
    const g = $('#sheetBody').querySelector(`.chips[data-name="${name}"]`) || document.querySelector(`.chips[data-name="${name}"]`);
    if (!g) return undefined;
    const v = [...g.querySelectorAll('.chip.on')].map(x => x.dataset.v);
    return g.dataset.multi ? v : v[0];
  }
  const fv = name => { const el = $('#sheetBody').querySelector(`[name="${name}"]`); return el ? el.value : undefined; };
  const rangeHTML = (name, min, max, val) => `<div class="range"><input type="range" name="${name}" min="${min}" max="${max}" value="${val}" oninput="this.nextElementSibling.textContent=this.value"><output>${val}</output></div>`;

  document.addEventListener('click', e => {
    const ch = e.target.closest('.chip');
    if (!ch) return;
    const g = ch.closest('.chips');
    if (!g) return;
    if (g.dataset.multi) ch.classList.toggle('on');
    else { g.querySelectorAll('.chip').forEach(x => x.classList.remove('on')); ch.classList.add('on'); }
    if (g.dataset.on && App[g.dataset.on]) App[g.dataset.on](ch.dataset.v, g);
  });

  // ---------- toast / sheet ----------
  let toastT;
  function toast(msg, ms) {
    const t = $('#toast'); t.innerHTML = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms || 4200);
  }
  function openSheet(html) { $('#sheetBody').innerHTML = '<div class="grab"></div>' + html; $('#sheet').classList.add('open'); $('#sheetBody').scrollTop = 0; }
  function closeSheet() { $('#sheet').classList.remove('open'); }
  let askYes = null;
  function ask(msg, fn, yes, danger) {
    askYes = fn;
    openSheet(`<h2>Confirmar</h2><p>${msg}</p><div class="btns"><button class="btn" onclick="App.closeSheet()">Cancelar</button><button class="btn ${danger ? 'danger' : 'pri'}" onclick="App._yes()">${yes || 'Confirmar'}</button></div>`);
  }
  function _yes() { const f = askYes; askYes = null; closeSheet(); if (f) f(); }

  // ---------- contexto e recálculo ----------
  function ctx() {
    const t = todayStr(), ci = S.checkins[t] || null;
    const now = new Date();
    return { t, ci, now, rec: E.recommend(S, t, { checkin: ci, now }), proj: E.projectWeek(S, t, ci, now) };
  }
  function withRecalc(fn, msg) {
    const t = todayStr(), ci = S.checkins[t] || null;
    const before = E.projectWeek(S, t, ci, new Date());
    fn();
    save();
    const after = E.projectWeek(S, t, ci, new Date());
    const diff = E.diffProjection(before, after);
    const d = diff.length ? '<br><span class="mu sm">Semana recalculada: ' + diff.map(x => `${WD[E.weekday(x.date)]} ${x.from} → <b>${x.to}</b>`).join(' · ') + '</span>'
      : '<br><span class="mu sm">Semana recalculada — plano mantido.</span>';
    toast((msg || 'Salvo.') + d, 5500);
    render();
  }

  // ---------- navegação ----------
  const TABS = [['inicio', 'Início', 'home'], ['treinos', 'Treinos', 'dumbbell'], ['calendario', 'Calendário', 'cal'], ['evolucao', 'Evolução', 'chart'], ['perfil', 'Perfil', 'user']];
  function renderTabs() {
    $('#tabs').innerHTML = TABS.map(([id, l, i]) => `<button class="${S.ui.tab === id ? 'on' : ''}" onclick="App.tab('${id}')">${IC[i]}<span>${l}</span></button>`).join('');
    $('#fab').innerHTML = IC.plus;
    $('#fab').classList.toggle('hide', S.ui.tab === 'inicio' || S.ui.tab === 'perfil');
  }
  function render() {
    applyTheme();
    renderTabs();
    const scr = { inicio: home, treinos: treinos, calendario: calendario, evolucao: evolucao, perfil: perfil }[S.ui.tab] || home;
    $('#app').innerHTML = scr();
    if (S.session && sessionOpen) renderSession();
  }
  function tab(id) { S.ui.tab = id; save(); render(); window.scrollTo(0, 0); }

  // ================= INÍCIO =================
  function home() {
    const { t, ci, rec, proj } = ctx();
    const h = new Date().getHours();
    const greet = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    let html = `<div class="top"><div class="mu sm">${cap(fmt(t, { weekday: 'long', day: 'numeric', month: 'long' }))}</div><h1>${greet}${S.profile.name ? ', ' + esc(S.profile.name) : ''}</h1></div>`;
    if (S.session) html += `<div class="card row between k-gym"><div><div class="b">Sessão em andamento</div><div class="mu sm">Treino ${esc(S.session.split || '')} · ${S.session.exercises.reduce((n, e) => n + e.sets.filter(s => s.done).length, 0)} séries feitas</div></div><button class="btn pri sm" onclick="App.openSession()">Continuar</button></div>`;
    if (!ci) html += `<div class="card row between"><div><div class="b">Check-in de hoje</div><div class="mu sm">7 perguntas rápidas para ajustar a recomendação.</div></div><button class="btn pri sm" onclick="App.checkin()">Fazer</button></div>`;
    html += heroCard(rec, ci);
    // recuperação
    html += `<div class="sec-t"><h2>Recuperação muscular</h2><span class="mu xs">agora</span></div><div class="card"><div class="rec-grid">` +
      MORDER.map(m => { const r = rec.recovery[m]; return `<div class="rec-i" onclick="App.muscleInfo('${m}')"><div class="row between"><span>${L.MUSCLES[m].short}</span><span class="st-${r.status} b">${r.pct}%</span></div><div class="bar"><i class="bg-${r.status}" style="width:${r.pct}%"></i></div></div>`; }).join('') +
      `</div><div class="legend"><span><i class="dot bg-ok" style="--k:var(--ok)"></i>≥80% pronto</span><span><i class="dot" style="--k:var(--warn)"></i>60–79% parcial</span><span><i class="dot" style="--k:var(--bad)"></i>&lt;60% fadigado</span></div></div>`;
    // próximas
    html += `<div class="sec-t"><h2>Próximos dias</h2><button class="mu sm" onclick="App.tab('calendario')">Calendário ›</button></div><div class="card list">`;
    const next = proj.filter(p => p.date > t);
    let upcoming = next;
    if (upcoming.length < 4) {
      const nm = E.addDays(E.weekStart(t), 7);
      upcoming = upcoming.concat(E.projectWeek(S, nm, null, E.at(nm, '08:00')).slice(0, 4 - upcoming.length));
    }
    html += upcoming.map(p => {
      const pl = p.planned.filter(x => !x.doneId && x.type !== 'disp');
      const k = p.rec ? KIND[p.rec.kind] : KIND.descanso;
      const sum = E.summarizeDay(p);
      const extra = pl.map(x => `${TYPE[x.type].l}${x.time ? ' ' + x.time : ''}`).join(' · ');
      return `<div class="it" onclick="App.dayDetail('${p.date}')">${icoBox(k.i, k.k)}<div class="grow"><div class="b">${WD[E.weekday(p.date)]} ${dm(p.date)} · ${sum}</div><div class="mu sm">${extra || (p.rec ? esc(p.rec.objective || '') : '')}</div></div><span class="mu">${IC.right}</span></div>`;
    }).join('') + '</div>';
    // créditos e cotovelo
    const cr = E.hyroxCredits(S, t);
    const el = rec.elbow;
    const elC = { ok: 'ok', 'atenção': 'parcial', alto: 'fadigado', severo: 'fadigado', 'sem dados': 'ok' }[el.level];
    html += `<div class="grid2"><div class="card tight row" onclick="App.tab('calendario')"><div class="ring" style="--p:${Math.max(0, cr.remaining) / cr.total * 100}"><span>${Math.max(0, cr.remaining)}</span></div><div><div class="b">HYROX</div><div class="mu xs">créditos restantes de ${cr.total} · ${cr.planned} agendada(s)</div></div></div>` +
      `<div class="card tight row" onclick="App.elbowSheet()"><div class="ico k-${el.level === 'ok' || el.level === 'sem dados' ? 'padel' : 'bad'}">${IC.elbow}</div><div><div class="b">Cotovelo</div><div class="xs st-${elC}">${el.current === null ? 'sem registro recente' : el.current + '/10 · ' + el.level}${el.worsening ? ' · piorando' : ''}</div></div></div></div>`;
    const wk = E.weekCounts(S, t);
    html += `<div class="card tight row between"><div class="mu sm">Semana: musculação <b class="b" style="color:var(--tx)">${wk.gym}/${S.profile.gymPerWeek}</b> · HYROX <b style="color:var(--tx)">${wk.hyrox}/${S.profile.hyroxPerWeek}</b> · padel <b style="color:var(--tx)">${wk.padel}</b></div></div>`;
    return html;
  }

  function heroCard(rec, ci) {
    const k = KIND[rec.kind] || KIND.descanso;
    let actions = '';
    if (rec.kind === 'completo' || rec.kind === 'reduzido') actions = `<button class="btn pri" onclick="App.startSession('${rec.split}','${rec.kind}')">${IC.dumbbell} Iniciar treino</button><button class="btn" onclick="App.previewWorkout()">Ver exercícios</button>`;
    else if (rec.kind === 'hyrox') actions = `<button class="btn k" onclick="App.logForm('hyrox',{planId:'${rec.planId}'})">Registrar aula</button>`;
    else if (rec.kind === 'padel') actions = `<button class="btn k" onclick="App.logForm('padel',{planId:'${rec.planId}'})">Registrar partida</button>`;
    else if (rec.kind === 'leve' || rec.kind === 'recuperacao') actions = `<button class="btn k" onclick="App.recoverySheet()">Ver sessão leve</button>`;
    else if (rec.kind === 'descanso') actions = `<button class="btn ghost" onclick="App.chooseSplit(true)">Treinar mesmo assim</button>`;
    const muscles = (rec.muscles || []).map(m => `<span class="tag">${L.MUSCLES[m].short}</span>`).join('');
    return `<div class="hero k-${k.k}"><span class="badge">${IC[k.i].replace('<svg', '<svg width="14" height="14"')} ${k.l}</span>
      <h1>${esc(rec.title)}</h1><div class="mu">${esc(rec.objective || '')}</div>
      <div class="meta">${rec.minutes ? `<span>${IC.clock.replace('<svg', '<svg width="15" height="15" style="vertical-align:-3px"')} <b>~${rec.minutes} min</b></span>` : ''}<span>Check-in: <b>${ci ? 'feito' : 'pendente'}</b></span>${rec.time ? `<span>Horário: <b>${rec.time}</b></span>` : ''}</div>
      ${muscles ? `<div class="tags">${muscles}</div>` : ''}
      ${rec.alerts.map(a => `<div class="alert">${esc(a)}</div>`).join('')}
      <details class="why"><summary>${IC.info.replace('<svg', '<svg width="14" height="14" style="vertical-align:-2px"')} Por que esta recomendação?</summary><ul>${rec.reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul></details>
      <div class="btns">${actions}</div>
      <button class="btn ghost full" style="margin-top:10px" onclick="App.quickAdd()">${IC.plus} Registrar atividade não programada</button></div>`;
  }

  function muscleInfo(m) {
    const { rec } = ctx();
    const r = rec.recovery[m];
    const src = r.sources.sort((a, b) => b.amount - a.amount).slice(0, 6);
    openSheet(`<h2>${L.MUSCLES[m].label}</h2><div class="row"><div class="kpi grow"><div class="v st-${r.status}">${r.pct}%</div><div class="l">recuperação estimada</div></div></div>
      <p class="mu sm">Calculado a partir do volume, proximidade da falha (RIR), intensidade das atividades e decaimento ao longo do tempo (meia-vida ~${Math.round(L.MUSCLES[m].tau * 0.69)} h).${r.notes.length ? ' Ajustado por ' + r.notes.join(', ') + '.' : ''}</p>
      <h3>O que ainda pesa</h3><div class="list">${src.length ? src.map(s => { const a = S.activities.find(x => x.id === s.id); return `<div class="it">${icoBox(TYPE[s.type].i, TYPE[s.type].k)}<div class="grow"><div>${a ? esc(actTitle(a)) : s.type}</div><div class="mu sm">${dm(s.date)} · carga residual ${s.amount.toFixed(1)}</div></div></div>`; }).join('') : '<div class="empty">Nenhuma carga recente.</div>'}</div>`);
  }

  function recoverySheet() {
    openSheet(`<h2>Sessão leve / recuperação</h2><p class="mu sm">Sem dor, em ritmo confortável.</p><div class="list">${L.RECOVERY_SESSION.map(x => `<div class="it">${icoBox('leaf', 'rest')}<div><div class="b">${x.name}</div><div class="mu sm">${x.detail}</div></div></div>`).join('')}</div>
      <div class="btns"><button class="btn pri" onclick="App.logRecovery()">Registrar como feito</button></div>`);
  }
  function logRecovery() {
    withRecalc(() => { S.activities.push({ id: uid(), type: 'other', subtype: 'mobilidade', date: todayStr(), time: nowHM(), duration: 25, rpe: 3 }); }, 'Recuperação registrada.');
    closeSheet();
  }

  // ================= CHECK-IN =================
  function checkin() {
    const c = S.checkins[todayStr()] || {};
    const sev = c.soreLevel || 0;
    openSheet(`<h2>Check-in de hoje</h2><p class="mu sm">Nenhuma resposta sozinha libera ou bloqueia o treino: as regras combinam os sinais.</p>
      <div class="field"><label>1. Como está sua disposição hoje?</label>${chipsHTML('energy', [[1, 'Muito baixa'], [2, 'Baixa'], [3, 'Normal'], [4, 'Boa'], [5, 'Ótima']], c.energy || 3)}</div>
      <div class="field"><label>2. Como foi sua noite de sono?</label>${chipsHTML('sleep', [[1, 'Péssima'], [2, 'Ruim'], [3, 'Razoável'], [4, 'Boa'], [5, 'Ótima']], c.sleep || 4)}</div>
      <div class="field"><label>3. Está sentindo dores musculares?</label>${chipsHTML('soreLevel', [[0, 'Não'], [2, 'Leve'], [3, 'Moderada'], [4, 'Forte']], sev, { on: 'soreToggle' })}
        <div id="soreBox" style="margin-top:10px;${sev ? '' : 'display:none'}"><div class="mu xs" style="margin-bottom:6px">Onde?</div>${chipsHTML('sore', MORDER.map(m => [m, L.MUSCLES[m].short]), c.sore || [], { multi: 1 })}</div></div>
      <div class="field"><label>4. Desconforto no cotovelo (0 = nenhum, 10 = máximo)</label>${rangeHTML('elbow', 0, 10, c.elbow || 0)}</div>
      <div class="field"><label>5. Qual o nível de cansaço?</label>${chipsHTML('fatigue', [[1, 'Nenhum'], [2, 'Leve'], [3, 'Moderado'], [4, 'Alto'], [5, 'Exausto']], c.fatigue || 2)}</div>
      <div class="field"><label>6. Quanto tempo você tem hoje?</label>${chipsHTML('time', [[20, '20 min'], [30, '30'], [45, '45'], [60, '60'], [75, '75'], [90, '90+']], c.time || S.profile.defaultMinutes)}</div>
      <div class="field"><label>7. Fez alguma atividade física ontem?</label>${chipsHTML('yesterday', [['nao', 'Não'], ['gym', 'Musculação'], ['hyrox', 'HYROX'], ['padel', 'Padel'], ['other', 'Outra']], c.yesterday || 'nao')}</div>
      <button class="btn pri full" onclick="App.saveCheckin()">Salvar e ver recomendação</button>`);
  }
  function soreToggle(v) { $('#soreBox').style.display = Number(v) ? '' : 'none'; }
  function saveCheckin() {
    const t = todayStr();
    const c = {
      energy: +readChips('energy'), sleep: +readChips('sleep'), soreLevel: +readChips('soreLevel'),
      sore: +readChips('soreLevel') ? readChips('sore') : [], elbow: +fv('elbow'), fatigue: +readChips('fatigue'),
      time: +readChips('time'), yesterday: readChips('yesterday'), at: nowHM()
    };
    const y = E.addDays(t, -1);
    const missing = c.yesterday && c.yesterday !== 'nao' && !S.activities.some(a => a.date === y && a.type === c.yesterday);
    withRecalc(() => {
      S.checkins[t] = c;
      S.elbowLog = S.elbowLog.filter(e => !(e.date === t && e.context === 'check-in'));
      if (c.elbow > 0 || S.elbowLog.length) S.elbowLog.push({ id: uid(), date: t, time: c.at, pain: c.elbow, context: 'check-in' });
    }, 'Check-in salvo.');
    closeSheet();
    if (missing) setTimeout(() => {
      if (c.yesterday === 'gym') ask('Você treinou musculação ontem e ainda não registrou. Registrar agora? Isso melhora o cálculo de recuperação.', () => chooseSplit(false, y), 'Registrar');
      else logForm(c.yesterday, { date: y, hint: 'Registre a atividade de ontem: ela entra no cálculo de recuperação.' });
    }, 400);
  }

  // ================= REGISTRO RÁPIDO =================
  function quickAdd(date) {
    const d = date || todayStr();
    const opt = (fn, i, k, t, s) => `<div class="it" onclick="${fn}">${icoBox(i, k)}<div class="grow"><div class="b">${t}</div><div class="mu sm">${s}</div></div><span class="mu">${IC.right}</span></div>`;
    openSheet(`<h2>Registrar atividade</h2><p class="mu sm">${d === todayStr() ? 'Hoje' : cap(fmt(d, { weekday: 'long', day: 'numeric', month: 'short' }))} · o plano é recalculado ao salvar.</p><div class="list">
      ${opt(`App.logForm('padel',{date:'${d}'})`, 'racket', 'padel', 'Partida de padel', 'Registro rápido: duração, intensidade e desconfortos')}
      ${opt(`App.logForm('hyrox',{date:'${d}'})`, 'flame', 'hyrox', 'Aula de HYROX', 'Desconta 1 crédito do mês')}
      ${opt(`App.chooseSplit(false,'${d}')`, 'dumbbell', 'gym', 'Musculação', 'Abrir sessão e registrar séries')}
      ${opt(`App.logForm('other',{date:'${d}'})`, 'run', 'other', 'Outra atividade', 'Corrida, bike, futebol, mobilidade…')}
      ${opt(`App.elbowSheet()`, 'elbow', 'bad', 'Sintoma no cotovelo', 'Registrar desconforto e acompanhar evolução')}
    </div>`);
  }

  function logForm(type, o) {
    o = o || {};
    const a = o.editId ? S.activities.find(x => x.id === o.editId) : null;
    const plan = o.planId ? S.plan.find(p => p.id === o.planId) : null;
    const d = a ? a.date : plan ? plan.date : o.date || todayStr();
    const tm = a ? a.time : plan && plan.time ? plan.time : nowHM();
    const dur = a ? a.duration : plan && plan.minutes ? plan.minutes : type === 'padel' ? 90 : 60;
    const rpe = a ? a.rpe : type === 'padel' ? 7 : 7;
    let html = `<h2>${a ? 'Editar' : 'Registrar'} ${type === 'other' ? 'atividade' : TYPE[type].l}</h2>${o.hint ? `<div class="alert i">${esc(o.hint)}</div>` : ''}
      <div class="grid2"><div class="field"><label>Data</label><input type="date" name="date" value="${d}"></div><div class="field"><label>Horário</label><input type="time" name="time" value="${tm}"></div></div>`;
    if (type === 'other') html += `<div class="field"><label>Tipo</label>${chipsHTML('subtype', Object.entries(L.OTHER_TYPES).map(([k, v]) => [k, v.label]), a ? a.subtype : 'corrida')}</div>`;
    html += `<div class="field"><label>Duração (min)</label>${chipsHTML('durc', [[45, '45'], [60, '60'], [90, '90'], [120, '120']], dur, { on: 'durPick' })}<input type="number" name="duration" inputmode="numeric" value="${dur}" style="margin-top:8px"></div>`;
    if (type === 'padel') html += `<div class="field"><label>Intensidade</label>${chipsHTML('intensity', [['leve', 'Leve'], ['moderada', 'Moderada'], ['intensa', 'Intensa']], a ? a.intensity || 'moderada' : 'moderada', { on: 'intPick' })}</div>`;
    html += `<div class="field"><label>Percepção de esforço (RPE 1–10)</label>${rangeHTML('rpe', 1, 10, rpe)}</div>`;
    if (type === 'hyrox') {
      html += `<div class="field"><label>Exercícios/estações realizados</label>${chipsHTML('stations', Object.entries(L.HYROX_STATIONS).map(([k, v]) => [k, v.label]), a ? a.stations || [] : [], { multi: 1 })}</div>
        <div class="field"><label>Grupos musculares mais exigidos (opcional)</label>${chipsHTML('muscles', MORDER.map(m => [m, L.MUSCLES[m].short]), a ? a.muscles || [] : [], { multi: 1 })}</div>
        <div class="field"><label>Fadiga após a aula</label>${chipsHTML('fatigue', [[1, 'Mínima'], [2, 'Leve'], [3, 'Moderada'], [4, 'Alta'], [5, 'Exausto']], a ? a.fatigue || 3 : 3)}</div>`;
    }
    html += `<div class="field"><label>Desconforto no cotovelo (0–10)</label>${rangeHTML('elbow', 0, 10, a ? a.elbow || 0 : 0)}</div>
      <div class="field"><label>Outros desconfortos (durante ou depois)</label><input name="discomfort" placeholder="ex.: ombro direito, punho, lombar" value="${esc(a ? a.discomfort : '')}"></div>
      <div class="field"><label>Observações</label><textarea name="notes">${esc(a ? a.notes : '')}</textarea></div>
      <button class="btn pri full" onclick="App.saveActivity('${type}','${o.editId || ''}','${o.planId || ''}')">Salvar</button>`;
    openSheet(html);
  }
  function durPick(v) { $('#sheetBody [name=duration]').value = v; }
  function intPick(v) { const r = $('#sheetBody [name=rpe]'); r.value = { leve: 5, moderada: 7, intensa: 9 }[v]; r.nextElementSibling.textContent = r.value; }

  function saveActivity(type, editId, planId) {
    const date = fv('date'), time = fv('time');
    if (!date) return toast('Informe a data.');
    const a = editId ? S.activities.find(x => x.id === editId) : { id: uid(), type };
    Object.assign(a, { date, time, duration: +fv('duration') || 60, rpe: +fv('rpe'), elbow: +fv('elbow'), discomfort: fv('discomfort'), notes: fv('notes') });
    if (type === 'padel') a.intensity = readChips('intensity');
    if (type === 'hyrox') { a.stations = readChips('stations'); a.muscles = readChips('muscles'); a.fatigue = +readChips('fatigue'); }
    if (type === 'other') a.subtype = readChips('subtype');
    if (date > todayStr()) return toast('Para datas futuras use “Agendar” no calendário.');
    withRecalc(() => {
      if (!editId) S.activities.push(a);
      // vincula ao agendamento (do próprio planId ou do mesmo tipo no mesmo dia)
      const pl = planId ? S.plan.find(p => p.id === planId) : S.plan.find(p => p.type === type && p.date === date && !p.doneId);
      if (pl && !editId) pl.doneId = a.id;
      syncElbow(a, type === 'other' ? (L.OTHER_TYPES[a.subtype] || {}).label : TYPE[type].l);
    }, ({ hyrox: 'Aula de HYROX registrada.', padel: 'Partida de padel registrada.', other: 'Atividade registrada.' })[type] + (type === 'hyrox' ? ` Créditos restantes: ${E.hyroxCredits(S, date).remaining - (editId ? 0 : 1)}.` : ''));
    closeSheet();
    if (a.elbow >= 5) setTimeout(() => toast('Desconforto no cotovelo ≥ 5/10. Treinos com preensão serão evitados. Se persistir ou piorar, procure fisioterapeuta ou médico.', 7000), 6000);
  }
  function syncElbow(a, ctxLabel) {
    S.elbowLog = S.elbowLog.filter(e => e.actId !== a.id);
    if (a.elbow > 0) S.elbowLog.push({ id: uid(), date: a.date, time: a.time, pain: a.elbow, context: ctxLabel, actId: a.id });
  }

  // ================= SESSÃO DE MUSCULAÇÃO =================
  let sessionOpen = false, tick = null, restEnd = 0;
  function chooseSplit(force, date) {
    const { rec } = ctx();
    const d = date || todayStr();
    openSheet(`<h2>Escolher treino</h2>${force ? `<div class="alert w">A recomendação de hoje é <b>${KIND[rec.kind].l.toLowerCase()}</b>. Se treinar, prefira a versão reduzida.</div>` : ''}
      <p class="mu sm">${d === todayStr() ? 'Hoje' : 'Data: ' + dm(d)}</p><div class="list">` +
      ['A', 'B', 'C'].map(s => { const sp = L.SPLITS[s]; const avg = Math.round(sp.primary.reduce((x, m) => x + rec.recovery[m].pct, 0) / 3); return `<div class="it">${icoBox('dumbbell', 'gym')}<div class="grow"><div class="b">${sp.name} — ${sp.title}</div><div class="mu sm">recuperação ${avg}%</div></div></div><div class="btns" style="margin:0 0 8px"><button class="btn sm" onclick="App.startSession('${s}','reduzido','${d}')">Reduzido</button><button class="btn sm pri" onclick="App.startSession('${s}','completo','${d}')">Completo</button></div>`; }).join('') + '</div>');
  }
  function startSession(split, mode, date, forced) {
    if (S.session && !forced) { ask('Há uma sessão em andamento. Descartá-la e iniciar outra?', () => startSession(split, mode, date, true), 'Descartar e iniciar', true); return; }
    const { ci, rec } = ctx();
    const w = E.buildWorkout(S, split, { mode, minutes: (ci && ci.time) || S.profile.defaultMinutes, recovery: rec.recovery, elbowLevel: rec.elbow.level });
    S.session = {
      id: uid(), date: date || todayStr(), time: nowHM(), split, mode, startedAt: Date.now(), notes: w.notes,
      exercises: w.exercises.map(e => ({ exId: e.exId, target: { sets: e.sets, reps: e.reps, rest: e.rest, rir: e.rir }, suggestion: e.suggestion, why: e.why, sets: Array.from({ length: e.sets }, () => ({ kg: e.suggestionKg || '', reps: '', rir: '', done: false })) }))
    };
    save(); closeSheet(); openSession();
  }
  function editGym(id, forced) {
    const a = S.activities.find(x => x.id === id);
    if (!a) return;
    if (S.session && !forced) { ask('Há uma sessão em andamento. Descartá-la para editar este treino?', () => editGym(id, true), 'Descartar', true); return; }
    S.session = { id: a.id, editing: true, date: a.date, time: a.time, split: a.split, mode: a.mode, startedAt: Date.now() - (a.duration || 60) * 60000, rpe: a.rpe, elbow: a.elbow, notesText: a.notes,
      exercises: a.exercises.map(e => { const d = L.EX[e.exId]; return { exId: e.exId, target: { sets: e.sets.length, reps: d.reps, rest: d.rest, rir: '1–2' }, suggestion: '', note: e.note, pain: e.pain, sets: e.sets.map(s => Object.assign({}, s)) }; }) };
    save(); closeSheet(); openSession();
  }
  function openSession() {
    sessionOpen = true; $('#session').classList.add('open'); renderSession();
    clearInterval(tick); tick = setInterval(updateTimers, 500);
  }
  function minimizeSession() { sessionOpen = false; $('#session').classList.remove('open'); render(); }
  function renderSession() {
    const s = S.session; if (!s) return;
    const el = $('#session'); const sc = el.scrollTop;
    const sp = L.SPLITS[s.split];
    let html = `<div class="s-head"><button class="btn sm ghost" onclick="App.minimizeSession()">${IC.left.replace('<svg', '<svg width="18" height="18"')}</button><div class="grow" style="text-align:center"><div class="b">${sp ? sp.name + ' · ' + sp.title : 'Musculação'}</div><div class="mu xs"><span id="elapsed"></span> · ${s.mode === 'reduzido' ? 'reduzido · RIR 2–3' : 'completo · RIR 1–2'}</div></div><button class="btn sm pri" onclick="App.finishSession()">Finalizar</button></div>
      <div class="row" style="margin:4px 0 12px"><span class="mu sm">Data</span><input type="date" value="${s.date}" style="max-width:170px" onchange="App.sessField('date',this.value)"></div>`;
    (s.notes || []).forEach(n => { html += `<div class="alert w">${esc(n)}</div>`; });
    s.exercises.forEach((ex, i) => {
      const d = L.EX[ex.exId];
      html += `<div class="ex${ex.pain ? ' pain' : ''}"><div class="row between"><div class="grow" onclick="App.exInfo('${ex.exId}')"><div class="b" style="font-size:16px">${esc(d.name)}</div><div class="mu sm">${L.MUSCLES[d.primary].short} · ${ex.target.sets}×${esc(ex.target.reps)} · descanso ${ex.target.rest}s · RIR ${ex.target.rir}</div></div><button class="btn sm ghost" onclick="App.swapSheet(${i})" aria-label="Trocar">${IC.swap.replace('<svg', '<svg width="18" height="18"')}</button></div>
        ${ex.suggestion ? `<div class="mu xs" style="margin-top:6px">${esc(ex.suggestion)}</div>` : ''}${ex.why ? `<div class="xs st-parcial">${esc(ex.why)}</div>` : ''}${ex.pain ? '<div class="xs st-fadigado b">Marcado como doloroso — interrompa se houver dor.</div>' : ''}${ex.note ? `<div class="xs mu">Nota: ${esc(ex.note)}</div>` : ''}
        <table class="sets"><tr><th></th><th>kg</th><th>reps</th><th>RIR</th><th></th></tr>` +
        ex.sets.map((st, j) => `<tr class="${st.done ? 'done' : ''}"><td class="n">${j + 1}</td><td><input inputmode="decimal" value="${esc(st.kg)}" onchange="App.setVal(${i},${j},'kg',this.value)"></td><td><input inputmode="numeric" value="${esc(st.reps)}" placeholder="${esc(String(ex.target.reps).split('-')[0])}" onchange="App.setVal(${i},${j},'reps',this.value)"></td><td><select onchange="App.setVal(${i},${j},'rir',this.value)">${['', '0', '1', '2', '3', '4'].map(v => `<option value="${v}"${String(st.rir) === v ? ' selected' : ''}>${v === '' ? '—' : v === '4' ? '4+' : v}</option>`).join('')}</select></td><td><button class="chk${st.done ? ' on' : ''}" onclick="App.toggleSet(${i},${j})">${IC.check.replace('<svg', '<svg width="20" height="20"')}</button></td></tr>`).join('') +
        `</table><div class="row wrap" style="gap:6px;margin-top:4px"><button class="btn sm" onclick="App.addSet(${i})">+ Série</button><button class="btn sm" onclick="App.noteSheet(${i})">Dificuldade</button><button class="btn sm danger" onclick="App.flagPain(${i})">Dor</button><button class="btn sm ghost" onclick="App.removeEx(${i})">Remover</button></div></div>`;
    });
    html += `<button class="btn ghost full" onclick="App.addExerciseSheet()">${IC.plus} Adicionar exercício</button>
      <button class="btn danger full" style="margin-top:10px" onclick="App.discardSession()">${s.editing ? 'Cancelar edição' : 'Descartar sessão'}</button>`;
    el.innerHTML = html; el.scrollTop = sc;
    updateTimers();
  }
  function updateTimers() {
    const s = S.session;
    const e = $('#elapsed');
    if (s && e) { const sec = Math.floor((Date.now() - s.startedAt) / 1000); e.textContent = `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`; }
    const rb = $('#restbar');
    if (restEnd && sessionOpen) {
      const left = Math.ceil((restEnd - Date.now()) / 1000);
      if (left <= 0) { restEnd = 0; rb.classList.remove('on'); try { navigator.vibrate && navigator.vibrate(300); } catch (x) { } toast('Descanso concluído — próxima série.', 2000); return; }
      rb.classList.add('on');
      rb.innerHTML = `<div class="grow"><div class="mu xs">Descanso</div><div class="t">${pad(Math.floor(left / 60))}:${pad(left % 60)}</div></div><button class="btn sm" onclick="App.restAdd(15)">+15s</button><button class="btn sm pri" onclick="App.restAdd(-999)">Pular</button>`;
    } else rb.classList.remove('on');
    if (!s) { clearInterval(tick); tick = null; }
  }
  function restAdd(n) { restEnd = n < -100 ? 0 : restEnd + n * 1000; updateTimers(); }
  function sessField(k, v) { S.session[k] = v; save(); }
  function setVal(i, j, k, v) { S.session.exercises[i].sets[j][k] = v; save(); }
  function toggleSet(i, j) {
    const ex = S.session.exercises[i], st = ex.sets[j];
    st.done = !st.done;
    if (st.done && !st.reps) st.reps = String(ex.target.reps).split('-')[0].replace(/\D.*/, '');
    if (st.done) restEnd = Date.now() + ex.target.rest * 1000;
    save(); renderSession();
  }
  function addSet(i) { const ex = S.session.exercises[i]; const last = ex.sets[ex.sets.length - 1] || {}; ex.sets.push({ kg: last.kg || '', reps: '', rir: '', done: false }); save(); renderSession(); }
  function removeEx(i) { ask('Remover este exercício da sessão?', () => { S.session.exercises.splice(i, 1); save(); renderSession(); }, 'Remover', true); }
  function noteSheet(i) {
    const ex = S.session.exercises[i];
    openSheet(`<h2>Dificuldade / observação</h2><p class="mu sm">${esc(L.EX[ex.exId].name)}</p><textarea name="note" placeholder="ex.: técnica instável na última série, pegada cansou">${esc(ex.note || '')}</textarea><button class="btn pri full" style="margin-top:12px" onclick="App.saveNote(${i})">Salvar</button>`);
  }
  function saveNote(i) { S.session.exercises[i].note = fv('note'); save(); closeSheet(); renderSession(); }
  function flagPain(i) {
    const ex = S.session.exercises[i];
    ask(`Marcar <b>${esc(L.EX[ex.exId].name)}</b> como exercício que provoca dor? Ele deixará de ser recomendado (dá para desfazer no Perfil).`, () => flagPainYes(i), 'Marcar', true);
  }
  function flagPainYes(i) {
    const ex = S.session.exercises[i];
    ex.pain = true;
    if (!S.painfulExercises.includes(ex.exId)) S.painfulExercises.push(ex.exId);
    save(); renderSession();
    toast('Exercício bloqueado nas próximas recomendações. Interrompa se houver dor e, se persistir, procure avaliação profissional.', 6000);
    setTimeout(() => swapSheet(i), 600);
  }
  function blockedSet() {
    const { rec } = ctx();
    const lv = rec.elbow.level; const max = lv === 'severo' || lv === 'alto' ? 0 : lv === 'atenção' ? 1 : 2;
    return { max, painful: new Set(S.painfulExercises) };
  }
  function swapSheet(i) {
    const ex = S.session.exercises[i], d = L.EX[ex.exId];
    const { max, painful } = blockedSet();
    const alts = L.EXERCISES.filter(e => e.id !== ex.exId && (e.primary === d.primary)).sort((a, b) => a.elbow - b.elbow);
    openSheet(`<h2>Trocar exercício</h2><p class="mu sm">Alternativas para ${L.MUSCLES[d.primary].label.toLowerCase()} · atual: ${esc(d.name)}</p>
      <label class="row sm" style="margin:6px 0 10px"><input type="checkbox" id="remember" checked style="width:auto"> Lembrar esta troca nos próximos treinos</label><div class="list">` +
      alts.map(e => { const bl = painful.has(e.id) ? 'marcado como doloroso' : e.elbow > max ? 'evitar: exige preensão/punho' : ''; return `<div class="it" ${bl ? 'style="opacity:.45"' : `onclick="App.doSwap(${i},'${e.id}')"`}>${icoBox('dumbbell', bl ? 'bad' : 'gym')}<div class="grow"><div class="b">${esc(e.name)}</div><div class="mu sm">${esc(e.equipment)}${bl ? ' · ' + bl : ''}</div></div></div>`; }).join('') + '</div>');
  }
  function doSwap(i, id) {
    const ex = S.session.exercises[i], old = ex.exId, d = L.EX[id];
    if ($('#remember') && $('#remember').checked) {
      const sp = L.SPLITS[S.session.split];
      const slot = sp && sp.slots.find(sl => sl.includes(old));
      if (slot) S.swapPrefs[slot[0]] = id;
    }
    const sug = E.loadSuggestion(S, id, S.session.mode);
    ex.exId = id; ex.target = { sets: ex.target.sets, reps: d.reps, rest: d.rest, rir: ex.target.rir }; ex.suggestion = sug.text; ex.pain = false;
    ex.sets = ex.sets.map(s => s.done ? s : { kg: sug.kg || '', reps: '', rir: '', done: false });
    save(); closeSheet(); renderSession();
  }
  function addExerciseSheet() {
    openSheet(`<h2>Adicionar exercício</h2><input class="search" placeholder="Buscar" oninput="App.filterAdd(this.value)"><div class="list" id="addList">${addList('')}</div>`);
  }
  function addList(q) {
    q = q.toLowerCase();
    const { max, painful } = blockedSet();
    return L.EXERCISES.filter(e => !q || e.name.toLowerCase().includes(q) || L.MUSCLES[e.primary].label.toLowerCase().includes(q)).map(e => { const bl = painful.has(e.id) || e.elbow > max; return `<div class="it" onclick="App.doAdd('${e.id}')">${icoBox('dumbbell', bl ? 'bad' : 'gym')}<div class="grow"><div class="b">${esc(e.name)}</div><div class="mu sm">${L.MUSCLES[e.primary].short}${bl ? ' · atenção: cotovelo/dor' : ''}</div></div></div>`; }).join('');
  }
  function filterAdd(q) { $('#addList').innerHTML = addList(q); }
  function doAdd(id) {
    const d = L.EX[id], sug = E.loadSuggestion(S, id, S.session.mode);
    S.session.exercises.push({ exId: id, target: { sets: d.sets, reps: d.reps, rest: d.rest, rir: S.session.mode === 'reduzido' ? '2–3' : '1–2' }, suggestion: sug.text, sets: Array.from({ length: d.sets }, () => ({ kg: sug.kg || '', reps: '', rir: '', done: false })) });
    save(); closeSheet(); renderSession();
  }
  function discardSession() {
    ask(S.session.editing ? 'Cancelar a edição? As alterações não serão salvas.' : 'Descartar esta sessão? As séries não serão salvas.', () => { S.session = null; restEnd = 0; save(); minimizeSession(); }, 'Descartar', true);
  }
  function finishSession() {
    const s = S.session;
    const done = s.exercises.reduce((n, e) => n + e.sets.filter(x => x.done).length, 0);
    if (!done) return toast('Marque ao menos uma série como concluída (✓) antes de finalizar.');
    const mins = Math.max(10, Math.round((Date.now() - s.startedAt) / 60000));
    openSheet(`<h2>Finalizar treino</h2><p class="mu sm">${done} séries concluídas.</p>
      <div class="field"><label>Duração (min)</label><input type="number" name="duration" inputmode="numeric" value="${s.editing ? Math.round((Date.now() - s.startedAt) / 60000) : mins}"></div>
      <div class="field"><label>Esforço geral da sessão (RPE 1–10)</label>${rangeHTML('rpe', 1, 10, s.rpe || 8)}</div>
      <div class="field"><label>Desconforto no cotovelo (0–10)</label>${rangeHTML('elbow', 0, 10, s.elbow || 0)}</div>
      <div class="field"><label>Observações</label><textarea name="notes">${esc(s.notesText || '')}</textarea></div>
      <button class="btn pri full" onclick="App.saveSession()">Salvar treino</button>`);
  }
  function saveSession() {
    const s = S.session;
    const act = {
      id: s.id, type: 'gym', date: s.date, time: s.time, split: s.split, mode: s.mode,
      duration: +fv('duration') || 60, rpe: +fv('rpe'), elbow: +fv('elbow'), notes: fv('notes'),
      exercises: s.exercises.filter(e => e.sets.some(x => x.done)).map(e => ({ exId: e.exId, sets: e.sets.map(x => ({ kg: x.kg, reps: x.reps, rir: x.rir, done: !!x.done })), note: e.note || '', pain: !!e.pain }))
    };
    withRecalc(() => {
      const idx = S.activities.findIndex(a => a.id === act.id);
      if (idx >= 0) S.activities[idx] = act; else S.activities.push(act);
      const pl = S.plan.find(p => p.type === 'gym' && p.date === act.date && !p.doneId);
      if (pl) pl.doneId = act.id;
      syncElbow(act, 'Musculação');
      S.session = null;
    }, 'Treino salvo no histórico.');
    restEnd = 0; closeSheet(); sessionOpen = false; $('#session').classList.remove('open'); render();
  }

  // ================= TREINOS =================
  function treinos() {
    const tt = S.ui.tTab || 'hoje';
    const seg = `<div class="seg">${[['hoje', 'Hoje'], ['divisoes', 'Divisões'], ['biblioteca', 'Biblioteca'], ['historico', 'Histórico']].map(([k, l]) => `<button class="${tt === k ? 'on' : ''}" onclick="App.tTab('${k}')">${l}</button>`).join('')}</div>`;
    let html = `<div class="top"><h1>Treinos</h1></div>` + seg;
    if (tt === 'hoje') html += workoutToday();
    if (tt === 'divisoes') html += splitsView();
    if (tt === 'biblioteca') html += libraryView();
    if (tt === 'historico') html += historyView();
    return html;
  }
  function tTab(k) { S.ui.tTab = k; save(); render(); }
  function exRow(e) {
    const d = L.EX[e.exId];
    return `<div class="it" onclick="App.exInfo('${e.exId}')">${icoBox('dumbbell', 'gym')}<div class="grow"><div class="b">${esc(d.name)}</div><div class="mu sm">${e.sets}×${esc(e.reps)} · ${e.rest}s · RIR ${e.rir}</div><div class="mu xs">${esc(e.suggestion || '')}</div>${e.why ? `<div class="xs st-parcial">${esc(e.why)}</div>` : ''}</div></div>`;
  }
  function workoutToday() {
    const { rec } = ctx();
    if (rec.workout) return `<div class="card"><div class="row between"><div><div class="b">${esc(rec.title)}</div><div class="mu sm">~${rec.minutes} min · ${rec.workout.exercises.length} exercícios</div></div></div><div class="list">${rec.workout.exercises.map(exRow).join('')}</div>${rec.workout.notes.map(n => `<div class="alert w">${esc(n)}</div>`).join('')}<button class="btn pri full" style="margin-top:10px" onclick="App.startSession('${rec.split}','${rec.kind}')">Iniciar treino</button></div>`;
    return `<div class="card"><div class="b">${esc(rec.title)}</div><p class="mu sm">${esc(rec.reasons[rec.reasons.length - 1] || '')}</p><button class="btn ghost full" onclick="App.chooseSplit(true)">Escolher treino manualmente</button></div>`;
  }
  function previewWorkout() { S.ui.tab = 'treinos'; S.ui.tTab = 'hoje'; save(); render(); window.scrollTo(0, 0); }
  function splitsView() {
    const { rec, ci } = ctx();
    return ['A', 'B', 'C'].map(s => {
      const sp = L.SPLITS[s];
      const w = E.buildWorkout(S, s, { mode: 'completo', minutes: (ci && ci.time) || S.profile.defaultMinutes, recovery: rec.recovery, elbowLevel: rec.elbow.level });
      const avg = Math.round(sp.primary.reduce((x, m) => x + rec.recovery[m].pct, 0) / 3);
      return `<div class="card"><div class="row between"><div><div class="b">${sp.name} — ${sp.title}</div><div class="mu sm">${esc(sp.objective)} · recuperação ${avg}%</div></div></div><div class="list">${w.exercises.map(exRow).join('')}</div><div class="btns"><button class="btn sm" onclick="App.startSession('${s}','reduzido')">Reduzido</button><button class="btn sm pri" onclick="App.startSession('${s}','completo')">Iniciar</button></div></div>`;
    }).join('') + `<p class="mu xs">A divisão inicial (A/B/C) é ajustada automaticamente: o motor escolhe a de músculos mais recuperados, evita pernas na véspera do HYROX e reduz puxadas com cotovelo sensível.</p>`;
  }
  function libraryView() {
    const g = S.ui.libGroup || 'todos', q = (S.ui.libQ || '').toLowerCase();
    const groups = [['todos', 'Todos']].concat(L.GROUPS.map(x => [x.id, x.label]));
    const grp = L.GROUPS.find(x => x.id === g);
    const list = L.EXERCISES.filter(e => (!grp || grp.muscles.includes(e.primary)) && (!q || e.name.toLowerCase().includes(q)));
    return `<input class="search" placeholder="Buscar exercício" value="${esc(S.ui.libQ || '')}" onchange="App.libQ(this.value)">${chipsHTML('libg', groups, g, { on: 'libGroup' })}<div class="card list" style="margin-top:12px">${list.map(e => `<div class="it" onclick="App.exInfo('${e.id}')">${icoBox('dumbbell', S.painfulExercises.includes(e.id) ? 'bad' : 'gym')}<div class="grow"><div class="b">${esc(e.name)}</div><div class="mu sm">${L.MUSCLES[e.primary].short}${e.secondary.length ? ' + ' + e.secondary.map(m => L.MUSCLES[m].short).join(', ') : ''}</div></div><span class="mu">${IC.right}</span></div>`).join('') || '<div class="empty">Nada encontrado.</div>'}</div>`;
  }
  function libGroup(v) { S.ui.libGroup = v; save(); render(); }
  function libQ(v) { S.ui.libQ = v; save(); render(); }
  function exInfo(id) {
    const e = L.EX[id];
    const hist = E.exerciseHistory(S, id).slice(0, 6);
    const best = E.e1rmSeries(S, id).reduce((m, x) => Math.max(m, x.top), 0);
    const yt = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(e.name + ' execução correta');
    const painful = S.painfulExercises.includes(id);
    openSheet(`<h2>${esc(e.name)}</h2>
      <a class="btn full" href="${yt}" target="_blank" rel="noopener">▶ Ver vídeo demonstrativo</a>
      <div class="grid2" style="margin-top:12px"><div class="kpi"><div class="l">Músculo principal</div><div class="b">${L.MUSCLES[e.primary].label}</div></div><div class="kpi"><div class="l">Secundários</div><div class="b sm">${e.secondary.map(m => L.MUSCLES[m].short).join(', ') || '—'}</div></div>
      <div class="kpi"><div class="l">Séries × repetições</div><div class="b">${e.sets} × ${esc(e.reps)}</div></div><div class="kpi"><div class="l">Descanso</div><div class="b">${e.rest} s</div></div></div>
      <div class="field"><label>Equipamento</label>${esc(e.equipment)}</div>
      <div class="field"><label>Execução</label>${esc(e.cues)}</div>
      <div class="field"><label>Erros comuns</label>${esc(e.mistakes)}</div>
      <div class="field"><label>Exigência de preensão/punho</label>${['Baixa', 'Moderada', 'Alta'][e.elbow]}</div>
      <h3>Seu histórico ${best ? `· melhor carga ${best} kg` : ''}</h3><div class="list">${hist.length ? hist.map(h => `<div class="it"><div class="grow"><div>${dm(h.date)}</div><div class="mu sm">${h.sets.map(s => `${s.kg || '—'}kg×${s.reps || '?'}${s.rir !== '' && s.rir !== undefined ? ' @' + s.rir : ''}`).join(' · ')}</div></div></div>`).join('') : '<div class="empty">Ainda sem registros.</div>'}</div>
      <button class="btn ${painful ? '' : 'danger'} full" style="margin-top:12px" onclick="App.togglePainful('${id}')">${painful ? 'Desmarcar como doloroso' : 'Marcar como exercício que provoca dor'}</button>`);
  }
  function togglePainful(id) {
    const i = S.painfulExercises.indexOf(id);
    withRecalc(() => { if (i >= 0) S.painfulExercises.splice(i, 1); else S.painfulExercises.push(id); }, i >= 0 ? 'Exercício liberado.' : 'Exercício não será mais recomendado.');
    exInfo(id);
  }
  function historyView() {
    const acts = sortActs(S.activities);
    if (!acts.length) return '<div class="empty">Nenhuma atividade registrada ainda.</div>';
    let html = '', cur = '';
    acts.forEach(a => {
      const mk = a.date.slice(0, 7);
      if (mk !== cur) { if (cur) html += '</div>'; cur = mk; html += `<div class="sec-t"><h2>${cap(fmt(a.date, { month: 'long', year: 'numeric' }))}</h2></div><div class="card list">`; }
      const t = TYPE[a.type];
      html += `<div class="it" onclick="App.actDetail('${a.id}')">${icoBox(t.i, t.k)}<div class="grow"><div class="b">${esc(actTitle(a))}</div><div class="mu sm">${WD[E.weekday(a.date)]} ${dm(a.date)} · ${actSub(a)}</div></div><span class="mu">${IC.right}</span></div>`;
    });
    return html + '</div>';
  }
  function actDetail(id) {
    const a = S.activities.find(x => x.id === id); if (!a) return;
    let body = `<h2>${esc(actTitle(a))}</h2><p class="mu sm">${cap(fmt(a.date, { weekday: 'long', day: 'numeric', month: 'long' }))}${a.time ? ' · ' + a.time : ''} · ${actSub(a)}</p>`;
    if (a.type === 'gym') body += `<div class="list">${a.exercises.map(e => `<div class="it"><div class="grow"><div class="b">${esc(L.EX[e.exId] ? L.EX[e.exId].name : e.exId)}${e.pain ? ' <span class="st-fadigado xs">dor</span>' : ''}</div><div class="mu sm">${e.sets.filter(s => s.done).map(s => `${s.kg || '—'}kg×${s.reps || '?'}${s.rir !== '' && s.rir !== undefined ? ' @' + s.rir : ''}`).join(' · ')}</div>${e.note ? `<div class="xs mu">${esc(e.note)}</div>` : ''}</div></div>`).join('')}</div>`;
    if (a.type === 'hyrox') body += `<p class="sm">Estações: ${(a.stations || []).map(s => L.HYROX_STATIONS[s].label).join(', ') || '—'}<br>Grupos exigidos: ${(a.muscles || []).map(m => L.MUSCLES[m].short).join(', ') || '—'}<br>Fadiga após: ${a.fatigue || '—'}/5</p>`;
    if (a.type === 'padel') body += `<p class="sm">Intensidade: ${a.intensity || '—'}</p>`;
    if (a.discomfort) body += `<p class="sm">Desconfortos: ${esc(a.discomfort)}</p>`;
    if (a.notes) body += `<p class="sm mu">${esc(a.notes)}</p>`;
    const load = E.activityLoad(a);
    const top = Object.entries(load).sort((x, y) => y[1] - x[1]).slice(0, 5);
    if (top.length) body += `<h3>Impacto estimado</h3>${top.map(([m, v]) => `<div class="hbar"><span>${L.MUSCLES[m].short}</span><div class="t"><i style="width:${Math.min(100, v / L.MUSCLES[m].cap * 100)}%"></i></div><span class="xs mu">${v.toFixed(1)}</span></div>`).join('')}`;
    body += `<div class="btns"><button class="btn" onclick="${a.type === 'gym' ? `App.editGym('${a.id}')` : `App.logForm('${a.type}',{editId:'${a.id}'})`}">Editar</button><button class="btn danger" onclick="App.deleteAct('${a.id}')">Excluir</button></div>`;
    openSheet(body);
  }
  function deleteAct(id) {
    ask('Excluir esta atividade do histórico?', () => deleteActYes(id), 'Excluir', true);
  }
  function deleteActYes(id) {
    withRecalc(() => {
      S.activities = S.activities.filter(a => a.id !== id);
      S.elbowLog = S.elbowLog.filter(e => e.actId !== id);
      S.plan.forEach(p => { if (p.doneId === id) p.doneId = null; });
    }, 'Atividade excluída.');
  }

  // ================= CALENDÁRIO =================
  function calendario() {
    const mode = S.ui.calMode || 'semana';
    const ref = S.ui.calRef || todayStr();
    const t = todayStr();
    let html = `<div class="top row between"><h1>Calendário</h1><button class="btn sm pri" onclick="App.planForm('hyrox','${ref < t ? t : ref}')">${IC.plus} Agendar</button></div>
      <div class="seg"><button class="${mode === 'semana' ? 'on' : ''}" onclick="App.calMode('semana')">Semana</button><button class="${mode === 'mes' ? 'on' : ''}" onclick="App.calMode('mes')">Mês</button></div>`;
    if (mode === 'semana') {
      const days = E.weekDays(ref);
      let proj = null;
      if (days[6] >= t) {
        const { ci } = ctx();
        proj = days[0] <= t ? E.projectWeek(S, t, ci, new Date()) : E.projectWeek(S, days[0], null, E.at(days[0], '08:00'));
      }
      html += `<div class="row between" style="margin-bottom:8px"><button class="btn sm ghost" onclick="App.calNav(-1)">${IC.left.replace('<svg', '<svg width="18" height="18"')}</button><div class="b">${dm(days[0])} – ${dm(days[6])}</div><button class="btn sm ghost" onclick="App.calNav(1)">${IC.right.replace('<svg', '<svg width="18" height="18"')}</button></div><div class="card wk">`;
      days.forEach(d => {
        const done = S.activities.filter(a => a.date === d);
        const pl = S.plan.filter(p => p.date === d && !p.doneId);
        const pj = proj && proj.find(p => p.date === d && p.rec);
        let pills = done.map(a => `<span class="pill done k-${TYPE[a.type].k}">${esc(a.type === 'gym' && a.split ? 'Treino ' + a.split : actTitle(a))}</span>`).join('');
        pills += pl.map(p => `<span class="pill plan k-${TYPE[p.type].k}">${p.type === 'disp' ? (Number(p.minutes) === 0 ? 'Indisponível' : p.minutes + ' min livres') : TYPE[p.type].l + (p.type === 'gym' && p.split ? ' ' + p.split : '')}${p.time ? ' ' + p.time : ''}</span>`).join('');
        if (pj && !done.length && !['hyrox', 'padel', 'feito'].includes(pj.rec.kind)) {
          const k = KIND[pj.rec.kind];
          pills += `<span class="pill proj" style="${k.k === 'rest' ? 'color:var(--rest);border-color:var(--rest)' : ''}">Sugestão: ${E.summarizeDay(pj)}</span>`;
        }
        html += `<div class="day${d === t ? ' today' : ''}" onclick="App.dayDetail('${d}')"><div class="dn"><div class="w">${WD[E.weekday(d)]}</div><div class="d">${E.parseYmd(d).getDate()}</div></div><div class="grow">${pills || '<span class="mu sm">—</span>'}</div></div>`;
      });
      html += `</div><div class="legend"><span><i class="dot" style="--k:var(--gym)"></i>feito</span><span><i class="dot o" style="--k:var(--hyrox)"></i>agendado</span><span><i class="dot o" style="--k:var(--mu)"></i>sugestão do motor</span><span><i class="dot" style="--k:var(--rest)"></i>recuperação</span></div>`;
    } else {
      const r = E.parseYmd(ref); const first = E.ymd(new Date(r.getFullYear(), r.getMonth(), 1));
      const start = E.weekStart(first); const mon = r.getMonth();
      html += `<div class="row between" style="margin-bottom:8px"><button class="btn sm ghost" onclick="App.calNav(-1)">${IC.left.replace('<svg', '<svg width="18" height="18"')}</button><div class="b">${cap(fmt(first, { month: 'long', year: 'numeric' }))}</div><button class="btn sm ghost" onclick="App.calNav(1)">${IC.right.replace('<svg', '<svg width="18" height="18"')}</button></div>
        <div class="mgrid">${['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(x => `<div class="h">${x}</div>`).join('')}`;
      for (let i = 0; i < 42; i++) {
        const d = E.addDays(start, i);
        const done = S.activities.filter(a => a.date === d);
        const pl = S.plan.filter(p => p.date === d && !p.doneId && p.type !== 'disp');
        html += `<div class="c${E.parseYmd(d).getMonth() !== mon ? ' out' : ''}${d === t ? ' today' : ''}" onclick="App.dayDetail('${d}')"><span>${E.parseYmd(d).getDate()}</span><div class="dots">${done.map(a => `<i class="dot k-${TYPE[a.type].k}"></i>`).join('')}${pl.map(p => `<i class="dot o k-${TYPE[p.type].k}"></i>`).join('')}</div></div>`;
      }
      const cr = E.hyroxCredits(S, ref < t ? ref : t);
      html += `</div><div class="legend"><span><i class="dot k-gym"></i>Musculação</span><span><i class="dot k-hyrox"></i>HYROX</span><span><i class="dot k-padel"></i>Padel</span><span><i class="dot k-other"></i>Outra</span><span><i class="dot o k-hyrox"></i>agendado</span></div>
        <div class="card row" style="margin-top:14px"><div class="ring" style="--p:${Math.max(0, cr.remaining) / cr.total * 100}"><span>${Math.max(0, cr.remaining)}</span></div><div><div class="b">Créditos HYROX do mês</div><div class="mu sm">${cr.used} usados · ${cr.planned} agendados · ${cr.afterPlanned} livres após agendamentos</div></div></div>`;
    }
    html += `<button class="btn ghost full" style="margin-top:12px" onclick="App.weekPlanSheet()">Ver plano da semana com explicações</button>`;
    return html;
  }
  function calMode(m) { S.ui.calMode = m; save(); render(); }
  function calNav(n) {
    const ref = S.ui.calRef || todayStr();
    if ((S.ui.calMode || 'semana') === 'semana') S.ui.calRef = E.addDays(ref, 7 * n);
    else { const r = E.parseYmd(ref); S.ui.calRef = E.ymd(new Date(r.getFullYear(), r.getMonth() + n, 1)); }
    save(); render();
  }
  function dayDetail(d) {
    const t = todayStr();
    const done = S.activities.filter(a => a.date === d);
    const pl = S.plan.filter(p => p.date === d);
    let pj = null;
    if (d >= t && d <= E.weekDays(t)[6]) { const { ci } = ctx(); pj = E.projectWeek(S, t, ci, new Date()).find(p => p.date === d); }
    else if (d > t) pj = E.projectWeek(S, E.weekStart(d), null, E.at(E.weekStart(d), '08:00')).find(p => p.date === d);
    let html = `<h2>${cap(fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }))}</h2>`;
    if (pj && pj.rec) html += `<div class="card tight k-${KIND[pj.rec.kind].k}"><span class="badge">${KIND[pj.rec.kind].l}</span><div class="b" style="margin-top:6px">${esc(pj.rec.title)}</div><ul class="mu sm" style="padding-left:18px;margin:6px 0 0">${pj.rec.reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul>${pj.rec.alerts.map(a => `<div class="alert">${esc(a)}</div>`).join('')}</div>`;
    html += `<h3>Registrado</h3><div class="list">${done.length ? done.map(a => `<div class="it" onclick="App.actDetail('${a.id}')">${icoBox(TYPE[a.type].i, TYPE[a.type].k)}<div class="grow"><div class="b">${esc(actTitle(a))}</div><div class="mu sm">${actSub(a)}</div></div></div>`).join('') : '<div class="mu sm" style="padding:6px 0">Nada registrado.</div>'}</div>`;
    html += `<h3 style="margin-top:14px">Agendado</h3><div class="list">${pl.length ? pl.map(p => `<div class="it">${icoBox(TYPE[p.type].i, TYPE[p.type].k)}<div class="grow"><div class="b">${p.type === 'disp' ? (Number(p.minutes) === 0 ? 'Indisponível' : p.minutes + ' min disponíveis') : TYPE[p.type].l + (p.split ? ' ' + p.split : '')}${p.doneId ? ' ✓' : ''}</div><div class="mu sm">${p.time || ''} ${esc(p.note || '')}</div></div>${!p.doneId && p.type !== 'disp' && d <= t ? `<button class="btn sm pri" onclick="App.logFromPlan('${p.id}')">Registrar</button>` : ''}<button class="btn sm ghost" onclick="App.planForm('${p.type}','${d}','${p.id}')">Editar</button></div>`).join('') : '<div class="mu sm" style="padding:6px 0">Nada agendado.</div>'}</div>`;
    if (d >= t) html += `<div class="grid2" style="margin-top:14px"><button class="btn sm" onclick="App.planForm('hyrox','${d}')">+ HYROX</button><button class="btn sm" onclick="App.planForm('padel','${d}')">+ Padel</button><button class="btn sm" onclick="App.planForm('gym','${d}')">Fixar musculação</button><button class="btn sm" onclick="App.planForm('disp','${d}')">Disponibilidade</button></div>`;
    if (d <= t) html += `<button class="btn pri full" style="margin-top:10px" onclick="App.quickAdd('${d}')">Registrar atividade neste dia</button>`;
    openSheet(html);
  }
  function planForm(type, date, editId) {
    const p = editId ? S.plan.find(x => x.id === editId) : null;
    const tp = p ? p.type : type;
    let html = `<h2>${p ? 'Editar agendamento' : 'Agendar'}</h2>${p ? '' : `<div class="field"><label>Tipo</label>${chipsHTML('ptype', [['hyrox', 'HYROX'], ['padel', 'Padel'], ['gym', 'Musculação'], ['disp', 'Disponibilidade']], tp, { on: 'planTypeSwitch' })}</div>`}
      <div class="grid2"><div class="field"><label>Data</label><input type="date" name="date" value="${p ? p.date : date}"></div><div class="field" id="ptime"><label>Horário</label><input type="time" name="time" value="${p ? p.time || '' : tp === 'hyrox' ? '07:00' : tp === 'padel' ? '19:00' : '18:00'}"></div></div>
      <div id="pextra">${planExtra(tp, p)}</div>
      <div class="field"><label>Observação</label><input name="note" value="${esc(p ? p.note : '')}"></div>
      <button class="btn pri full" onclick="App.savePlan('${tp}','${editId || ''}')">Salvar</button>${p ? `<button class="btn danger full" style="margin-top:10px" onclick="App.deletePlan('${p.id}')">Remover agendamento</button>` : ''}`;
    openSheet(html);
  }
  function planExtra(tp, p) {
    if (tp === 'padel') return `<div class="field"><label>Duração prevista (min)</label>${chipsHTML('pmin', [[60, '60'], [90, '90'], [120, '120']], p ? p.minutes || 90 : 90)}</div>`;
    if (tp === 'gym') return `<div class="field"><label>Divisão</label>${chipsHTML('psplit', [['', 'Automática'], ['A', 'A'], ['B', 'B'], ['C', 'C']], p ? p.split || '' : '')}</div><p class="mu xs">Fixar a musculação faz o motor priorizar este dia; ele ainda pode sugerir versão reduzida conforme a recuperação.</p>`;
    if (tp === 'disp') return `<div class="field"><label>Tempo disponível</label>${chipsHTML('pmin', [[0, 'Indisponível'], [30, '30 min'], [45, '45'], [60, '60'], [90, '90']], p ? p.minutes : 0)}</div>`;
    const cr = E.hyroxCredits(S, todayStr());
    return `<p class="mu sm">Créditos: ${cr.remaining} restantes, ${cr.planned} já agendado(s) neste mês.</p>`;
  }
  function planTypeSwitch(v) { $('#pextra').innerHTML = planExtra(v, null); const b = $('#sheetBody .btn.pri'); b.setAttribute('onclick', `App.savePlan('${v}','')`); }
  function savePlan(type, editId) {
    const t = readChips('ptype') || type;
    const date = fv('date');
    if (!date) return toast('Informe a data.');
    const p = editId ? S.plan.find(x => x.id === editId) : { id: uid(), type: t };
    Object.assign(p, { date, time: fv('time'), note: fv('note') });
    if (t === 'padel' || t === 'disp') p.minutes = +readChips('pmin');
    if (t === 'gym') p.split = readChips('psplit') || '';
    if (t === 'disp') S.plan = S.plan.filter(x => !(x.type === 'disp' && x.date === date && x.id !== p.id));
    withRecalc(() => { if (!editId) S.plan.push(p); }, 'Agendamento salvo.');
    if (t === 'hyrox') { const cr = E.hyroxCredits(S, todayStr()); if (cr.afterPlanned < 0) setTimeout(() => toast(`Atenção: aulas agendadas excedem os créditos do mês (${cr.total}).`, 5000), 5600); }
    closeSheet();
  }
  function deletePlan(id) { withRecalc(() => { S.plan = S.plan.filter(p => p.id !== id); }, 'Agendamento removido.'); closeSheet(); }
  function logFromPlan(id) {
    const p = S.plan.find(x => x.id === id); if (!p) return;
    if (p.type === 'gym') { const { rec } = ctx(); startSession(p.split || rec.split || 'A', 'completo', p.date); return; }
    logForm(p.type, { planId: id });
  }
  function weekPlanSheet() {
    const { proj, t } = ctx();
    openSheet(`<h2>Plano da semana</h2><p class="mu sm">Recalculado a cada registro. Dias futuros assumem que você seguirá as sugestões anteriores; o check-in do dia ajusta a recomendação final.</p>` +
      proj.map(p => {
        if (p.past) return `<div class="card tight"><div class="b">${WD[E.weekday(p.date)]} ${dm(p.date)}</div><div class="mu sm">${p.done.length ? p.done.map(actTitle).join(', ') : 'Sem atividade'}</div></div>`;
        const k = KIND[p.rec.kind];
        return `<div class="card tight k-${k.k}"><div class="row between"><div class="b">${WD[E.weekday(p.date)]} ${dm(p.date)}${p.date === t ? ' · hoje' : ''}</div><span class="badge">${k.l}</span></div><div style="margin-top:4px">${esc(p.rec.title)}</div><ul class="mu xs" style="padding-left:16px;margin:6px 0 0">${p.rec.reasons.slice(0, 4).map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>`;
      }).join(''));
  }

  // ================= EVOLUÇÃO =================
  function svgBars(data, keys, colors, h) {
    h = h || 140; const w = 320, pb = 18, pt = 8;
    const max = Math.max(1, ...data.map(d => keys.reduce((s, k) => s + (d[k] || 0), 0)));
    const bw = (w - 10) / data.length;
    let g = '';
    data.forEach((d, i) => {
      let y = h - pb;
      keys.forEach((k, ki) => {
        const v = d[k] || 0; if (!v) return;
        const bh = v / max * (h - pb - pt);
        y -= bh;
        g += `<rect x="${5 + i * bw + bw * .18}" y="${y}" width="${bw * .64}" height="${bh}" rx="2" fill="${colors[ki]}"><title>${esc(d.label)}: ${v}</title></rect>`;
      });
      if (data.length <= 13 || i % 2 === 0) g += `<text x="${5 + i * bw + bw / 2}" y="${h - 4}" text-anchor="middle">${esc(d.label)}</text>`;
    });
    g += `<text x="2" y="${pt + 8}">${max}</text>`;
    return `<div class="chart"><svg viewBox="0 0 ${w} ${h}">${g}</svg></div>`;
  }
  function svgLine(pts, color, h, maxY) {
    h = h || 140; const w = 320, pb = 18, pt = 10, pl = 26;
    if (!pts.length) return '<div class="empty">Sem dados no período.</div>';
    const ys = pts.map(p => p.y);
    const max = maxY !== undefined ? maxY : Math.max(...ys) * 1.05, min = maxY !== undefined ? 0 : Math.min(...ys) * .95;
    const X = i => pl + (pts.length === 1 ? (w - pl) / 2 : i * (w - pl - 8) / (pts.length - 1));
    const Y = v => pt + (1 - (v - min) / ((max - min) || 1)) * (h - pb - pt);
    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
    let g = `<line x1="${pl}" x2="${w}" y1="${h - pb}" y2="${h - pb}" stroke="var(--line)"/><path d="${path}" fill="none" stroke="${color}" stroke-width="2.2"/>`;
    pts.forEach((p, i) => { g += `<circle cx="${X(i)}" cy="${Y(p.y)}" r="3" fill="${color}"><title>${esc(p.label)}: ${p.y}</title></circle>`; });
    const step = Math.ceil(pts.length / 6);
    pts.forEach((p, i) => { if (i % step === 0 || i === pts.length - 1) g += `<text x="${X(i)}" y="${h - 4}" text-anchor="middle">${esc(p.label)}</text>`; });
    g += `<text x="2" y="${pt + 4}">${Math.round(max)}</text><text x="2" y="${h - pb}">${Math.round(min)}</text>`;
    return `<div class="chart"><svg viewBox="0 0 ${w} ${h}">${g}</svg></div>`;
  }
  function evolucao() {
    const weeks = S.ui.evoWeeks || 8, off = S.ui.evoOff || 0;
    const t = todayStr();
    const end = E.addDays(t, -7 * weeks * off);
    const ws = E.weeklySeries(S, end, weeks);
    const from = ws[0].start, to = E.addDays(ws[ws.length - 1].start, 6);
    const tgtG = S.profile.gymPerWeek, tgtH = S.profile.hyroxPerWeek;
    const firstAct = S.activities.reduce((m, a) => a.date < m ? a.date : m, '9999');
    const completeWeeks = ws.filter(w => (E.addDays(w.start, 6) < t || off > 0) && E.addDays(w.start, 6) >= firstAct);
    const consist = completeWeeks.length ? Math.round(completeWeeks.filter(w => w.gym >= tgtG).length / completeWeeks.length * 100) : null;
    const wkNow = E.weekCounts(S, t);
    const mk = t.slice(0, 7);
    const monthActs = S.activities.filter(a => a.date.slice(0, 7) === mk);
    const totalSets = ws.reduce((s, w) => s + w.sets, 0);
    let html = `<div class="top"><h1>Evolução</h1></div>
      ${chipsHTML('evw', [[4, '4 sem'], [8, '8 sem'], [12, '12 sem'], [26, '6 meses'], [52, '1 ano']], weeks, { on: 'evoWeeks' })}
      <div class="row between" style="margin:10px 0 12px"><button class="btn sm ghost" onclick="App.evoOff(1)">${IC.left.replace('<svg', '<svg width="18" height="18"')} anterior</button><span class="mu sm">${dm(from)} – ${dm(to)}</span><button class="btn sm ghost" ${off ? '' : 'disabled style="opacity:.3"'} onclick="App.evoOff(-1)">próximo ${IC.right.replace('<svg', '<svg width="18" height="18"')}</button></div>
      <div class="kpis"><div class="kpi"><div class="v">${wkNow.gym}/${tgtG}</div><div class="l">musculação nesta semana</div></div><div class="kpi"><div class="v">${wkNow.hyrox}/${tgtH}</div><div class="l">HYROX nesta semana</div></div>
      <div class="kpi"><div class="v">${monthActs.length}</div><div class="l">atividades neste mês</div></div><div class="kpi"><div class="v">${consist === null ? '—' : consist + '%'}</div><div class="l">semanas com meta de musculação (período)</div></div>
      <div class="kpi"><div class="v">${totalSets}</div><div class="l">séries de musculação (período)</div></div><div class="kpi"><div class="v">${ws.reduce((s, w) => s + w.padel, 0)}</div><div class="l">partidas de padel (período)</div></div></div>`;
    html += `<div class="card"><h3>Frequência semanal</h3>${svgBars(ws.map(w => Object.assign({ label: dm(w.start) }, w)), ['gym', 'hyrox', 'padel', 'other'], ['var(--gym)', 'var(--hyrox)', 'var(--padel)', 'var(--mu)'])}<div class="legend"><span><i class="dot k-gym"></i>Musculação</span><span><i class="dot k-hyrox"></i>HYROX</span><span><i class="dot k-padel"></i>Padel</span><span><i class="dot" style="--k:var(--mu)"></i>Outras</span></div></div>`;
    html += `<div class="card"><h3>Volume de treinamento (séries/semana)</h3>${svgLine(ws.map(w => ({ label: dm(w.start), y: w.sets })), 'var(--gym)', 130)}</div>`;
    const sm = E.setsByMuscle(S, from, to);
    const maxS = Math.max(1, ...Object.values(sm));
    html += `<div class="card"><h3>Séries por grupo muscular</h3><p class="mu xs">Séries concluídas em que o grupo é o músculo principal · média semanal entre parênteses</p>${MORDER.map(m => `<div class="hbar"><span>${L.MUSCLES[m].short}</span><div class="t"><i style="width:${sm[m] / maxS * 100}%"></i></div><span class="xs">${sm[m]} <span class="mu">(${(sm[m] / weeks).toFixed(1)})</span></span></div>`).join('')}</div>`;
    const exWith = L.EXERCISES.filter(e => E.exerciseHistory(S, e.id).length);
    const exSel = S.ui.evoEx && exWith.some(e => e.id === S.ui.evoEx) ? S.ui.evoEx : exWith[0] && exWith[0].id;
    html += `<div class="card"><h3>Evolução de cargas</h3>`;
    if (exSel) {
      const ser = E.e1rmSeries(S, exSel).filter(x => x.date >= from && x.date <= to);
      html += `<select onchange="App.evoEx(this.value)">${exWith.map(e => `<option value="${e.id}"${e.id === exSel ? ' selected' : ''}>${esc(e.name)}</option>`).join('')}</select>
        ${svgLine(ser.map(x => ({ label: dm(x.date), y: Math.round(x.e1rm * 10) / 10 })), 'var(--padel)', 140)}<p class="mu xs">1RM estimado (Epley). Maior carga no período: ${ser.length ? Math.max(...ser.map(x => x.top)) + ' kg' : '—'}.</p>`;
    } else html += '<div class="empty">Registre treinos para ver a evolução.</div>';
    html += '</div>';
    const months = [];
    for (let i = 5; i >= 0; i--) { const r = E.parseYmd(t); const d = new Date(r.getFullYear(), r.getMonth() - i, 1); const k = E.ymd(d).slice(0, 7); months.push({ label: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), hyrox: S.activities.filter(a => a.type === 'hyrox' && a.date.slice(0, 7) === k).length, padel: S.activities.filter(a => a.type === 'padel' && a.date.slice(0, 7) === k).length }); }
    html += `<div class="card"><h3>HYROX e padel por mês</h3>${svgBars(months, ['hyrox', 'padel'], ['var(--hyrox)', 'var(--padel)'], 120)}<div class="legend"><span><i class="dot k-hyrox"></i>HYROX (créditos: ${S.profile.hyroxCredits}/mês)</span><span><i class="dot k-padel"></i>Padel</span></div></div>`;
    const el = S.elbowLog.filter(e => e.date >= from && e.date <= to).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
    html += `<div class="card"><h3>Desconforto no cotovelo</h3>${svgLine(el.map(e => ({ label: dm(e.date), y: Number(e.pain) })), 'var(--bad)', 120, 10)}<button class="btn sm ghost full" style="margin-top:8px" onclick="App.elbowSheet()">Abrir acompanhamento do cotovelo</button></div>`;
    return html;
  }
  function evoWeeks(v) { S.ui.evoWeeks = +v; S.ui.evoOff = 0; save(); render(); }
  function evoOff(n) { S.ui.evoOff = Math.max(0, (S.ui.evoOff || 0) + n); save(); render(); }
  function evoEx(v) { S.ui.evoEx = v; save(); render(); }

  // ================= COTOVELO =================
  function elbowSheet() {
    const t = todayStr();
    const st = E.elbowStatus(S, t, S.checkins[t]);
    const assoc = E.elbowAssociations(S);
    const logs = S.elbowLog.slice().sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')));
    const prevDone = S.preventiveLog[t] || [];
    const cls = { ok: 'ok', 'atenção': 'parcial', alto: 'fadigado', severo: 'fadigado', 'sem dados': 'ok' }[st.level];
    const lbl = { padel: 'Padel', gym: 'Musculação', hyrox: 'HYROX' };
    openSheet(`<h2>Cotovelo direito</h2><p class="mu xs">Acompanhamento de sintomas. O app não diagnostica lesões nem prescreve tratamento; exercícios preventivos aqui devem ser os aprovados pelo seu fisioterapeuta ou médico.</p>
      <div class="kpis"><div class="kpi"><div class="v st-${cls}">${st.current === null ? '—' : st.current + '/10'}</div><div class="l">nível atual · ${st.level}</div></div><div class="kpi"><div class="v">${st.prevAvg === null ? '—' : st.prevAvg.toFixed(1)}</div><div class="l">média dos 10 dias anteriores</div></div></div>
      ${st.worsening ? '<div class="alert">Tendência de piora. Recomenda-se avaliação com fisioterapeuta ou médico.</div>' : ''}${st.current >= 7 ? '<div class="alert">Desconforto forte: evite atividades que provoquem dor e procure avaliação profissional.</div>' : ''}
      <h3>Registrar sintoma</h3><div class="field">${rangeHTML('pain', 0, 10, 3)}</div>
      <div class="field"><label>Contexto</label>${chipsHTML('ctx', [['Padel', 'Padel'], ['Musculação', 'Musculação'], ['HYROX', 'HYROX'], ['Dia a dia', 'Dia a dia'], ['Ao acordar', 'Ao acordar']], 'Dia a dia')}</div>
      <input name="enotes" placeholder="Observações (ex.: dor ao segurar a raquete)"><button class="btn pri full" style="margin-top:10px" onclick="App.saveElbow()">Salvar registro</button>
      <h3 style="margin-top:18px">Atividades associadas</h3><p class="mu xs">Maior dor registrada até 36 h após cada tipo de atividade.</p>${assoc.length ? assoc.map(a => `<div class="hbar"><span>${lbl[a.type] || (L.OTHER_TYPES[a.type] || {}).label || a.type}</span><div class="t"><i style="width:${a.avg * 10}%;background:var(--bad)"></i></div><span class="xs">${a.avg.toFixed(1)} <span class="mu">(${a.n})</span></span></div>`).join('') : '<div class="mu sm">Dados insuficientes.</div>'}
      <h3 style="margin-top:18px">Exercícios preventivos aprovados</h3><div class="list">${S.preventive.length ? S.preventive.map(p => `<div class="it"><button class="chk${prevDone.includes(p.id) ? ' on' : ''}" onclick="App.togglePrev('${p.id}')">${IC.check.replace('<svg', '<svg width="18" height="18"')}</button><div class="grow"><div class="b">${esc(p.name)}</div><div class="mu sm">${esc(p.dose)}${p.by ? ' · aprovado por ' + esc(p.by) : ''}</div>${p.notes ? `<div class="xs mu">${esc(p.notes)}</div>` : ''}</div><button class="btn sm ghost" onclick="App.delPrev('${p.id}')">×</button></div>`).join('') : '<div class="mu sm">Nenhum cadastrado. Adicione apenas exercícios orientados pelo seu profissional.</div>'}</div>
      <details class="why"><summary>+ Adicionar exercício preventivo</summary><div class="col" style="margin-top:8px"><input name="pname" placeholder="Nome do exercício"><input name="pdose" placeholder="Prescrição (ex.: 3×15, 1x/dia)"><input name="pby" placeholder="Profissional que aprovou"><input name="pnotes" placeholder="Observações"><button class="btn full" onclick="App.addPrev()">Adicionar</button></div></details>
      <h3 style="margin-top:18px">Histórico</h3><div class="list">${logs.slice(0, 20).map(e => `<div class="it"><div class="grow"><div><b class="st-${e.pain >= 5 ? 'fadigado' : e.pain >= 3 ? 'parcial' : 'ok'}">${e.pain}/10</b> · ${esc(e.context || '')}</div><div class="mu sm">${dm(e.date)} ${e.time || ''} ${esc(e.notes || '')}</div></div>${e.actId ? '' : `<button class="btn sm ghost" onclick="App.delElbow('${e.id}')">×</button>`}</div>`).join('') || '<div class="mu sm">Sem registros.</div>'}</div>`);
  }
  function saveElbow() {
    const pain = +fv('pain');
    withRecalc(() => { S.elbowLog.push({ id: uid(), date: todayStr(), time: nowHM(), pain, context: readChips('ctx'), notes: fv('enotes') }); }, 'Sintoma registrado.');
    elbowSheet();
  }
  function delElbow(id) { withRecalc(() => { S.elbowLog = S.elbowLog.filter(e => e.id !== id); }, 'Registro removido.'); elbowSheet(); }
  function addPrev() {
    const name = fv('pname'); if (!name) return toast('Informe o nome do exercício.');
    S.preventive.push({ id: uid(), name, dose: fv('pdose'), by: fv('pby'), notes: fv('pnotes') }); save(); elbowSheet();
  }
  function delPrev(id) { ask('Remover este exercício preventivo?', () => { S.preventive = S.preventive.filter(p => p.id !== id); save(); elbowSheet(); }, 'Remover', true); }
  function togglePrev(id) {
    const t = todayStr(); const arr = S.preventiveLog[t] = S.preventiveLog[t] || [];
    const i = arr.indexOf(id); if (i >= 0) arr.splice(i, 1); else arr.push(id); save(); elbowSheet();
  }

  // ================= PERFIL =================
  function perfil() {
    const p = S.profile;
    const step = (k, min, max) => `<div class="stepper"><button onclick="App.stepP('${k}',-1,${min},${max})">−</button><b>${p[k]}</b><button onclick="App.stepP('${k}',1,${min},${max})">+</button></div>`;
    const inp = (k, l, type) => `<div class="field"><label>${l}</label><input ${type === 'n' ? 'type="number" inputmode="decimal"' : ''} value="${esc(p[k])}" onchange="App.setP('${k}',this.value,${type === 'n'})"></div>`;
    return `<div class="top"><h1>Perfil</h1></div>
      <div class="card"><h2>Dados</h2>${inp('name', 'Nome')}<div class="grid2">${inp('age', 'Idade', 'n')}${inp('weight', 'Peso (kg)', 'n')}</div>${inp('height', 'Altura (cm)', 'n')}<div class="field"><label>Objetivo</label><textarea onchange="App.setP('goal',this.value)">${esc(p.goal)}</textarea></div></div>
      <div class="card"><h2>Programação</h2>
        <div class="row between field"><span>Musculação por semana</span>${step('gymPerWeek', 1, 6)}</div>
        <div class="row between field"><span>HYROX por semana</span>${step('hyroxPerWeek', 0, 4)}</div>
        <div class="row between field"><span>Créditos HYROX por mês</span>${step('hyroxCredits', 0, 20)}</div>
        <div class="field"><label>Tempo padrão por treino</label>${chipsHTML('defmin', [[45, '45 min'], [60, '60'], [75, '75'], [90, '90']], p.defaultMinutes, { on: 'setDefMin' })}</div>
        <div class="field"><label>Dias de descanso fixo</label>${chipsHTML('rest', [1, 2, 3, 4, 5, 6, 0].map(d => [d, WD[d]]), p.restDays, { multi: 1, on: 'setRest' })}</div></div>
      <div class="card"><h2>Saúde e prevenção</h2><div class="list">
        <div class="it" onclick="App.elbowSheet()">${icoBox('elbow', 'bad')}<div class="grow"><div class="b">Cotovelo direito</div><div class="mu sm">Sintomas, evolução, exercícios preventivos aprovados</div></div><span class="mu">${IC.right}</span></div>
        <div class="it" onclick="App.blockedSheet()">${icoBox('alert', 'hyrox')}<div class="grow"><div class="b">Exercícios bloqueados e trocas</div><div class="mu sm">${S.painfulExercises.length} marcados como dolorosos · ${Object.keys(S.swapPrefs).length} trocas salvas</div></div><span class="mu">${IC.right}</span></div></div></div>
      <div class="card"><h2>Lembretes e notificações</h2>
        <label class="row between field"><span>Abrir check-in automaticamente ao abrir o app</span><input type="checkbox" style="width:auto" ${S.settings.checkinReminder ? 'checked' : ''} onchange="App.setS('checkinReminder',this.checked)"></label>
        <div class="field"><label>Alarme antes das atividades (agenda exportada)</label>${chipsHTML('alarm', [[0, 'Sem alarme'], [15, '15 min'], [30, '30 min'], [60, '1 h'], [120, '2 h']], S.settings.alarmMinutes, { on: 'setAlarm' })}</div>
        <button class="btn full" onclick="App.exportICS()">${IC.cal} Exportar agenda para o Calendário do iPhone</button>
        <p class="mu xs">O Calendário do iOS dispara os alertas. Exporte de novo quando o plano mudar.</p></div>
      <div class="card"><h2>Aparência</h2>${chipsHTML('theme', [['dark', 'Escuro'], ['light', 'Claro'], ['auto', 'Automático']], S.settings.theme, { on: 'setTheme' })}</div>
      <div class="card"><h2>Dados</h2><p class="mu sm">${S.activities.length} atividades · ${Object.keys(S.checkins).length} check-ins · salvos neste aparelho.</p>
        <div class="col"><button class="btn" onclick="App.exportData()">Exportar backup (.json)</button><button class="btn" onclick="App.copyData()">Copiar backup (texto)</button><button class="btn" onclick="document.getElementById('imp').click()">Restaurar backup</button><input type="file" id="imp" accept="application/json,.json,text/plain" style="display:none" onchange="App.importData(this)"><button class="btn danger" onclick="App.resetAll()">Apagar todos os dados</button></div></div>
      <div class="card"><h2>Como as decisões são tomadas</h2><details class="why"><summary>Ver regras do motor</summary><ul>
        <li>Prioridade: segurança → recuperação → consistência → músculo → condicionamento → flexibilidade.</li>
        <li>Recuperação por grupo muscular = carga residual de cada atividade (séries × proximidade da falha; HYROX e padel por estações, duração e RPE), com decaimento exponencial de 22–32 h conforme o músculo. Sono ruim desacelera; dor relatada limita o percentual.</li>
        <li>Check-in: sono ≤ ruim, disposição baixa, cansaço alto, dor forte, 3+ dias seguidos e atividade intensa ontem são sinais. 3+ sinais → descanso; 2 → recuperação; 1 → treino reduzido. Nenhuma pontuação isolada autoriza o treino.</li>
        <li>Divisão escolhida pela recuperação média dos músculos principais (≥78% e mínimo ≥60% → completo; ≥60% → reduzido; abaixo → atividade leve), evitando pernas na véspera de HYROX.</li>
        <li>Cotovelo: ≥3/10 remove exercícios de alta exigência de preensão; ≥5 remove também os moderados; ≥7 ou piora em 3 registros seguidos → alerta para avaliação profissional. Exercícios marcados com dor nunca são recomendados.</li>
        <li>Meta semanal atingida → nada de sessões extras; sessões perdidas não são compensadas. Uma sessão de musculação por dia, sem somar com HYROX/padel.</li></ul></details></div>
      <p class="mu xs" style="text-align:center">Treino IA · v1.0 · dados apenas neste aparelho</p>`;
  }
  function setP(k, v, num) { withRecalc(() => { S.profile[k] = num ? Number(v) : v; }, 'Perfil atualizado.'); }
  function stepP(k, d, min, max) { withRecalc(() => { S.profile[k] = Math.max(min, Math.min(max, (Number(S.profile[k]) || 0) + d)); }, 'Programação atualizada.'); }
  function setDefMin(v) { withRecalc(() => { S.profile.defaultMinutes = +v; }, 'Tempo padrão atualizado.'); }
  function setRest(v, g) { withRecalc(() => { S.profile.restDays = [...g.querySelectorAll('.chip.on')].map(x => +x.dataset.v); }, 'Dias de descanso atualizados.'); }
  function setS(k, v) { S.settings[k] = v; save(); }
  function setAlarm(v) { S.settings.alarmMinutes = +v; save(); }
  function setTheme(v) { S.settings.theme = v; save(); applyTheme(); }
  function applyTheme() {
    const th = S.settings.theme;
    const light = th === 'light' || (th === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches);
    document.documentElement.classList.toggle('light', !!light);
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = light ? '#F3F4F7' : '#0A0C0F';
  }
  function blockedSheet() {
    openSheet(`<h2>Exercícios bloqueados</h2><div class="list">${S.painfulExercises.map(id => `<div class="it"><div class="grow">${esc(L.EX[id] ? L.EX[id].name : id)}</div><button class="btn sm" onclick="App.unblock('${id}')">Liberar</button></div>`).join('') || '<div class="mu sm">Nenhum.</div>'}</div>
      <h3 style="margin-top:16px">Trocas salvas</h3><div class="list">${Object.entries(S.swapPrefs).map(([a, b]) => `<div class="it"><div class="grow sm">${esc(L.EX[a].name)} → <b>${esc(L.EX[b].name)}</b></div><button class="btn sm" onclick="App.unswap('${a}')">Desfazer</button></div>`).join('') || '<div class="mu sm">Nenhuma.</div>'}</div>`);
  }
  function unblock(id) { S.painfulExercises = S.painfulExercises.filter(x => x !== id); save(); blockedSheet(); render(); }
  function unswap(id) { delete S.swapPrefs[id]; save(); blockedSheet(); render(); }

  function download(name, text, mime) {
    const blob = new Blob([text], { type: mime });
    try {
      const file = new File([blob], name, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: name }).catch(() => { }); return; }
    } catch (e) { /* segue para download */ }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function exportData() { download(`treino-backup-${todayStr()}.json`, Store.exportJSON(S), 'application/json'); }
  function copyData() {
    const txt = Store.exportJSON(S);
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => toast('Backup copiado. Cole em um lugar seguro (Notas, e-mail).'), () => toast('Não foi possível copiar.'));
  }
  function importData(input) {
    const f = input.files && input.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const n = Store.importJSON(r.result);
        ask(`Restaurar backup com ${n.activities.length} atividades? Os dados atuais serão substituídos.`, () => { S = n; S.session = null; save(); render(); toast('Backup restaurado.'); }, 'Restaurar', true);
      } catch (e) { toast('Arquivo inválido: ' + esc(e.message)); }
      input.value = '';
    };
    r.readAsText(f);
  }
  function resetAll() {
    ask('Apagar <b>todos</b> os dados? Faça um backup antes. Esta ação não pode ser desfeita.', () => setTimeout(() => ask('Tem certeza? Tudo será apagado.', () => { S = Store.defaults(); save(); render(); toast('Dados apagados.'); }, 'Apagar tudo', true), 300), 'Continuar', true);
  }
  function exportICS() {
    const t = todayStr();
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Treino IA//PT', 'CALSCALE:GREGORIAN'];
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const ev = (id, d, time, mins, title, desc) => {
      const dt = (d + 'T' + (time || '18:00').replace(':', '') + '00').replace(/-/g, '');
      const endD = E.at(d, time || '18:00'); endD.setMinutes(endD.getMinutes() + (mins || 60));
      const de = E.ymd(endD).replace(/-/g, '') + 'T' + pad(endD.getHours()) + pad(endD.getMinutes()) + '00';
      lines.push('BEGIN:VEVENT', `UID:${id}@treino-ia`, `DTSTAMP:${stamp}`, `DTSTART:${dt}`, `DTEND:${de}`, `SUMMARY:${title}`, `DESCRIPTION:${(desc || '').replace(/\n/g, '\\n').replace(/[,;]/g, ' ')}`);
      if (S.settings.alarmMinutes) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, `TRIGGER:-PT${S.settings.alarmMinutes}M`, 'END:VALARM');
      lines.push('END:VEVENT');
    };
    S.plan.filter(p => p.date >= t && !p.doneId && p.type !== 'disp').forEach(p => ev(p.id, p.date, p.time, p.type === 'padel' ? p.minutes || 90 : 60, p.type === 'gym' ? 'Musculação' + (p.split ? ' ' + p.split : '') : TYPE[p.type].l, p.note));
    const { ci } = ctx();
    E.projectWeek(S, t, ci, new Date()).filter(p => p.rec && (p.rec.kind === 'completo' || p.rec.kind === 'reduzido') && !p.planned.some(x => x.type === 'gym')).forEach(p => ev('sug-' + p.date, p.date, '18:00', p.rec.minutes, p.rec.title, 'Sugestão do Treino IA — confirme no check-in do dia.'));
    lines.push('END:VCALENDAR');
    download('treino-agenda.ics', lines.join('\r\n'), 'text/calendar');
  }

  // ---------- início ----------
  function init() {
    Store.requestPersistence();
    if (S.session) S.session = S.session; // sessão continua disponível
    render();
    const t = todayStr();
    if (S.settings.checkinReminder && !S.checkins[t] && S.ui.prompted !== t && !(E.weekday(t) === 0 && (S.profile.restDays || []).includes(0))) {
      S.ui.prompted = t; save(); setTimeout(checkin, 500);
    }
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude|anthropic/.test(location.host)) navigator.serviceWorker.register('sw.js').catch(() => { });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !sessionOpen) render(); });
  }

  window.App = {
    tab, render, closeSheet, _yes, checkin, soreToggle, saveCheckin, quickAdd, logForm, durPick, intPick, saveActivity, muscleInfo, recoverySheet, logRecovery,
    chooseSplit, startSession, editGym, openSession, minimizeSession, sessField, setVal, toggleSet, addSet, removeEx, noteSheet, saveNote, flagPain,
    swapSheet, doSwap, addExerciseSheet, filterAdd, doAdd, discardSession, finishSession, saveSession, restAdd,
    tTab, previewWorkout, libGroup, libQ, exInfo, togglePainful, actDetail, deleteAct,
    calMode, calNav, dayDetail, planForm, planTypeSwitch, savePlan, deletePlan, logFromPlan, weekPlanSheet,
    evoWeeks, evoOff, evoEx, elbowSheet, saveElbow, delElbow, addPrev, delPrev, togglePrev,
    setP, stepP, setDefMin, setRest, setS, setAlarm, setTheme, blockedSheet, unblock, unswap, exportData, copyData, importData, resetAll, exportICS,
    _state: () => S
  };
  init();
})();
