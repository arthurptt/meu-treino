/* Motor de adaptação: regras explícitas e verificáveis.
   Recebe o estado (dados do usuário) e devolve recuperação, recomendação diária e projeção da semana.
   Não acessa DOM nem armazenamento. */
(function (G) {
  'use strict';
  const L = G.Library;
  const M = L.MUSCLES;
  const MUSCLE_IDS = Object.keys(M);

  // ---------- Datas ----------
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
  const at = (s, hhmm) => { const d = parseYmd(s); const [h, mi] = (hhmm || '12:00').split(':').map(Number); d.setHours(h || 0, mi || 0, 0, 0); return d; };
  const weekday = s => parseYmd(s).getDay(); // 0 dom
  const weekStart = s => { const wd = weekday(s); return addDays(s, wd === 0 ? -6 : 1 - wd); };
  const weekDays = s => { const w = weekStart(s); return [0, 1, 2, 3, 4, 5, 6].map(i => addDays(w, i)); };
  const monthKey = s => s.slice(0, 7);
  const diffDays = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 86400000);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // ---------- Carga por atividade ----------
  // Proximidade da falha: RIR 0 pesa mais que RIR 3+
  function rirFactor(rir) {
    if (rir === undefined || rir === null || rir === '') return 1.0;
    const r = Number(rir);
    if (r <= 0) return 1.2;
    if (r === 1) return 1.1;
    if (r === 2) return 1.0;
    if (r === 3) return 0.85;
    return 0.7;
  }

  function addLoad(target, src, k) {
    for (const m in src) target[m] = (target[m] || 0) + src[m] * k;
  }

  function activityLoad(act) {
    const load = {};
    const dur = Number(act.duration) || 60;
    const rpe = Number(act.rpe) || 7;
    if (act.type === 'gym') {
      (act.exercises || []).forEach(ex => {
        const def = L.EX[ex.exId];
        if (!def) return;
        (ex.sets || []).forEach(s => {
          if (!s.done) return;
          const f = rirFactor(s.rir);
          load[def.primary] = (load[def.primary] || 0) + f;
          def.secondary.forEach(m => { load[m] = (load[m] || 0) + 0.5 * f; });
        });
      });
      return load;
    }
    const intensity = (rpe / 7) * clamp(dur / 60, 0.3, 2.5);
    if (act.type === 'hyrox') {
      const total = Object.values(L.HYROX_DEFAULT).reduce((a, b) => a + b, 0);
      let dist = {};
      if (act.stations && act.stations.length) {
        act.stations.forEach(st => { const d = L.HYROX_STATIONS[st]; if (d) addLoad(dist, d.load, 1); });
        const sum = Object.values(dist).reduce((a, b) => a + b, 0) || 1;
        for (const m in dist) dist[m] = dist[m] / sum * total;
      } else {
        dist = Object.assign({}, L.HYROX_DEFAULT);
      }
      if (act.muscles && act.muscles.length) act.muscles.forEach(m => { dist[m] = (dist[m] || 1) * 1.4; });
      const fat = Number(act.fatigue) || 3;
      addLoad(load, dist, intensity * (0.85 + 0.05 * fat));
      return load;
    }
    if (act.type === 'padel') {
      addLoad(load, L.PADEL_LOAD, intensity);
      return load;
    }
    const o = L.OTHER_TYPES[act.subtype] || L.OTHER_TYPES.outra;
    addLoad(load, o.load, intensity);
    return load;
  }

  // ---------- Recuperação muscular ----------
  function statusOf(pct) { return pct >= 80 ? 'ok' : pct >= 60 ? 'parcial' : 'fadigado'; }

  function recoveryAt(state, when, checkin) {
    const res = {};
    MUSCLE_IDS.forEach(m => { res[m] = { residual: 0, sources: [] }; });
    const tauMult = checkin && Number(checkin.sleep) <= 2 ? 1.15 : 1; // sono ruim desacelera a recuperação
    (state.activities || []).forEach(act => {
      const t = at(act.date, act.time || '18:00');
      const h = (when - t) / 3600000;
      if (h < 0 || h > 24 * 7) return;
      const load = act._load || activityLoad(act);
      for (const m in load) {
        if (!res[m]) continue;
        const r = load[m] * Math.exp(-h / (M[m].tau * tauMult));
        res[m].residual += r;
        if (r > 0.3) res[m].sources.push({ id: act.id, type: act.type, date: act.date, amount: r });
      }
    });
    MUSCLE_IDS.forEach(m => {
      let pct = Math.round(100 * clamp(1 - res[m].residual / M[m].cap, 0, 1));
      const notes = [];
      if (checkin && Array.isArray(checkin.sore) && checkin.sore.includes(m)) {
        const lvl = Number(checkin.soreLevel) || 3;
        const cap = lvl >= 4 ? 45 : 65;
        if (pct > cap) { pct = cap; notes.push('dor muscular relatada'); }
      }
      res[m].pct = pct;
      res[m].status = statusOf(pct);
      res[m].notes = notes;
    });
    return res;
  }

  // ---------- Cotovelo ----------
  function elbowStatus(state, date, checkin) {
    const logs = (state.elbowLog || []).filter(e => e.date <= date).map(e => Object.assign({}, e));
    if (checkin && checkin.elbow !== undefined && checkin.elbow !== null && checkin.elbow !== '' && !logs.some(e => e.date === date && e.context === 'check-in'))
      logs.push({ date, time: checkin.at || '07:00', pain: Number(checkin.elbow), context: 'check-in' });
    logs.sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
    let current = null, source = null;
    const recent = logs.filter(e => diffDays(e.date, date) <= 3);
    if (recent.length) { const l = recent[recent.length - 1]; current = Number(l.pain); source = l.context || 'registro'; }
    const vals = logs.map(e => Number(e.pain));
    const last3 = vals.slice(-3);
    const worsening = last3.length === 3 && last3[0] < last3[1] && last3[1] < last3[2] && last3[2] >= 3;
    const prevWeek = logs.filter(e => { const dd = diffDays(e.date, date); return dd >= 1 && dd <= 10; }).map(e => Number(e.pain));
    const prevAvg = prevWeek.length ? prevWeek.reduce((a, b) => a + b, 0) / prevWeek.length : null;
    const jump = current !== null && prevAvg !== null && current - prevAvg >= 3;
    const level = current === null ? 'sem dados' : current >= 7 ? 'severo' : current >= 5 ? 'alto' : current >= 3 ? 'atenção' : 'ok';
    return { current, source, level, worsening: worsening || jump, prevAvg };
  }

  // Associação entre atividade e desconforto: média de dor registrada até 36h após cada tipo de atividade
  function elbowAssociations(state) {
    const out = {};
    const logs = state.elbowLog || [];
    (state.activities || []).forEach(a => {
      const t = at(a.date, a.time || '18:00');
      const after = logs.filter(e => { const h = (at(e.date, e.time || '20:00') - t) / 3600000; return h >= 0 && h <= 36; });
      if (!after.length) return;
      const k = a.type === 'other' ? (a.subtype || 'outra') : a.type;
      out[k] = out[k] || { sum: 0, n: 0 };
      out[k].sum += Math.max(...after.map(e => Number(e.pain)));
      out[k].n += 1;
    });
    return Object.entries(out).map(([k, v]) => ({ type: k, avg: v.sum / v.n, n: v.n })).sort((a, b) => b.avg - a.avg);
  }

  // ---------- Histórico e progressão ----------
  function exerciseHistory(state, exId) {
    return (state.activities || []).filter(a => a.type === 'gym' && (a.exercises || []).some(e => e.exId === exId))
      .sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')))
      .map(a => ({ date: a.date, actId: a.id, sets: a.exercises.find(e => e.exId === exId).sets.filter(s => s.done) }))
      .filter(h => h.sets.length);
  }

  function loadSuggestion(state, exId, mode) {
    const def = L.EX[exId];
    const hist = exerciseHistory(state, exId);
    if (!hist.length) return { kg: null, text: 'Primeira vez: escolha uma carga em que sobrem 2 repetições na reserva.' };
    const last = hist[0];
    const top = Math.max(...last.sets.map(s => Number(s.kg) || 0));
    const topRange = Number(String(def.reps).split('-')[1]) || Number(String(def.reps).split('-')[0]) || 12;
    const atTop = last.sets.filter(s => (Number(s.kg) || 0) === top);
    const allHit = atTop.length && atTop.every(s => Number(s.reps) >= topRange);
    const noFail = atTop.every(s => s.rir === undefined || s.rir === '' || Number(s.rir) >= 1);
    const lastTxt = `Última (${last.date.split('-').reverse().slice(0, 2).join('/')}): ${top || '—'} kg × ${last.sets.map(s => s.reps || '?').join(', ')}`;
    if (!top) return { kg: null, text: lastTxt };
    if (mode === 'reduzido') return { kg: top, text: `${lastTxt}. Hoje: mantenha ${top} kg, foco em técnica.` };
    if (allHit && noFail) {
      const inc = top >= 40 ? 2.5 : top >= 12 ? 2 : 1;
      return { kg: +(top + inc).toFixed(1), text: `${lastTxt}. Bateu o topo da faixa → tente ${+(top + inc).toFixed(1)} kg.` };
    }
    return { kg: top, text: `${lastTxt}. Mantenha ${top} kg e busque +1 repetição.` };
  }

  // ---------- Montagem do treino ----------
  function blockedExercises(state, elbowLevel) {
    const blocked = new Set(state.painfulExercises || []);
    const maxElbow = elbowLevel === 'severo' ? 0 : elbowLevel === 'alto' ? 0 : elbowLevel === 'atenção' ? 1 : 2;
    L.EXERCISES.forEach(e => { if (e.elbow > maxElbow) blocked.add(e.id); });
    return { blocked, maxElbow };
  }

  function buildWorkout(state, splitId, opts) {
    const split = L.SPLITS[splitId];
    const mode = opts.mode || 'completo';
    const minutes = opts.minutes || 60;
    const rec = opts.recovery || {};
    let n = minutes >= 75 ? 7 : minutes >= 60 ? 6 : minutes >= 45 ? 5 : minutes >= 35 ? 4 : 3;
    if (mode === 'reduzido') n = Math.min(n, 5);
    const { blocked } = blockedExercises(state, opts.elbowLevel);
    const prefs = state.swapPrefs || {};
    const chosen = [];
    const notes = [];
    for (const slot of split.slots) {
      if (chosen.length >= n) break;
      let pick = null;
      const pref = prefs[slot[0]];
      if (pref && !blocked.has(pref) && !chosen.some(c => c.exId === pref)) pick = pref;
      if (!pick) pick = slot.find(id => !blocked.has(id) && !chosen.some(c => c.exId === id));
      if (!pick) { notes.push(`Posição "${L.EX[slot[0]].name}" sem alternativa segura hoje — omitida.`); continue; }
      if (pick !== slot[0] && blocked.has(slot[0])) notes.push(`${L.EX[slot[0]].name} trocado por ${L.EX[pick].name} (menor exigência de preensão/punho ou marcado como doloroso).`);
      const def = L.EX[pick];
      let sets = def.sets;
      let why = '';
      if (mode === 'reduzido') { sets = Math.max(2, sets - 1); }
      const r = rec[def.primary];
      if (r && r.status === 'parcial' && mode !== 'reduzido') { sets = Math.max(2, sets - 1); why = `${M[def.primary].short} parcialmente recuperado (${r.pct}%) → −1 série`; }
      const sug = loadSuggestion(state, pick, mode);
      chosen.push({ exId: pick, sets, reps: def.reps, rest: def.rest, rir: mode === 'reduzido' ? '2–3' : '1–2', suggestionKg: sug.kg, suggestion: sug.text, why });
    }
    const est = estimateMinutes(chosen);
    return { split: splitId, mode, exercises: chosen, minutes: est, notes };
  }

  function estimateMinutes(list) {
    const sec = list.reduce((s, e) => s + e.sets * (45 + e.rest), 0);
    return Math.round(8 + sec / 60 + list.length * 1.5);
  }

  // ---------- Contagens ----------
  const actsOn = (state, d) => (state.activities || []).filter(a => a.date === d);
  const plannedOn = (state, d) => (state.plan || []).filter(p => p.date === d);

  function weekCounts(state, date, untilExclusive) {
    const days = weekDays(date);
    const end = untilExclusive || addDays(days[6], 1);
    const acts = (state.activities || []).filter(a => a.date >= days[0] && a.date < end);
    return {
      gym: acts.filter(a => a.type === 'gym').length,
      hyrox: acts.filter(a => a.type === 'hyrox').length,
      padel: acts.filter(a => a.type === 'padel').length,
      splits: acts.filter(a => a.type === 'gym' && a.split).map(a => a.split)
    };
  }

  function consecutiveDays(state, date) {
    let n = 0, d = addDays(date, -1);
    while (actsOn(state, d).some(a => !(a.type === 'other' && (a.subtype === 'mobilidade' || a.subtype === 'caminhada')))) { n++; d = addDays(d, -1); if (n > 14) break; }
    return n;
  }

  function hyroxCredits(state, date) {
    const mk = monthKey(date);
    const total = Number(state.profile.hyroxCredits) || 8;
    const used = (state.activities || []).filter(a => a.type === 'hyrox' && monthKey(a.date) === mk).length;
    const planned = (state.plan || []).filter(p => p.type === 'hyrox' && monthKey(p.date) === mk && p.date >= date && !p.doneId).length;
    return { total, used, planned, remaining: total - used, afterPlanned: total - used - planned };
  }

  // ---------- Recomendação diária ----------
  const NEUTRAL = { energy: 3, sleep: 4, fatigue: 2, sore: [], soreLevel: 0, elbow: null, time: null, yesterday: null, neutral: true };

  function recommend(state, date, opts) {
    opts = opts || {};
    const c = Object.assign({}, NEUTRAL, opts.checkin || {});
    const now = opts.now || at(date, '17:00');
    const P = state.profile;
    const reasons = [], alerts = [], flags = [];
    const recovery = recoveryAt(state, now, opts.checkin ? c : null);
    const elbow = elbowStatus(state, date, opts.checkin ? c : null);
    const done = actsOn(state, date);
    const planned = plannedOn(state, date).filter(p => !p.doneId);
    const credits = hyroxCredits(state, date);
    const base = { date, recovery, elbow, credits, reasons, alerts, flags, checkinUsed: !!opts.checkin && !c.neutral };

    // Segurança: cotovelo
    if (elbow.level === 'severo') alerts.push(`Desconforto forte no cotovelo (${elbow.current}/10). Evite qualquer atividade que provoque dor e procure avaliação com fisioterapeuta ou médico.`);
    else if (elbow.level === 'alto') alerts.push(`Desconforto no cotovelo em ${elbow.current}/10. Exercícios com preensão/punho foram removidos. Se persistir, procure avaliação profissional.`);
    if (elbow.worsening) alerts.push('O desconforto no cotovelo está aumentando nos últimos registros. Recomenda-se avaliação com fisioterapeuta ou médico.');

    // Já treinou hoje
    if (done.some(a => a.type === 'gym')) return Object.assign(base, { kind: 'feito', title: 'Musculação de hoje concluída', objective: 'Recuperar para a próxima sessão', minutes: 0, muscles: [], reasons: reasons.concat(['Já há uma sessão de musculação registrada hoje. Não acumular outra.']) });
    if (done.some(a => a.type === 'hyrox' || a.type === 'padel' || (a.type === 'other' && !['mobilidade', 'caminhada'].includes(a.subtype)))) {
      const what = done.map(a => a.type === 'hyrox' ? 'HYROX' : a.type === 'padel' ? 'padel' : (L.OTHER_TYPES[a.subtype] || {}).label || 'atividade').join(' + ');
      return Object.assign(base, { kind: 'feito', title: 'Atividade do dia concluída', objective: 'Recuperação', minutes: 0, muscles: [], reasons: reasons.concat([`Você já fez ${what} hoje. Musculação fica para os próximos dias, sem compensar com volume extra.`]) });
    }

    // Disponibilidade
    const disp = planned.find(p => p.type === 'disp');
    if (disp && Number(disp.minutes) === 0) return Object.assign(base, { kind: 'descanso', title: 'Dia indisponível', objective: 'Descanso', minutes: 0, muscles: [], reasons: ['Você marcou este dia como indisponível.'] });
    const minutes = Number(c.time) || (disp ? Number(disp.minutes) : 0) || Number(P.defaultMinutes) || 60;

    const hyroxToday = planned.find(p => p.type === 'hyrox');
    const padelToday = planned.find(p => p.type === 'padel');
    const restDay = (P.restDays || [0]).includes(weekday(date));
    if (restDay && !hyroxToday && !padelToday) return Object.assign(base, { kind: 'descanso', title: 'Descanso', objective: 'Recuperação completa', minutes: 0, muscles: [], reasons: ['Dia de descanso definido no seu perfil.'] });

    // Sinais do check-in (regras combinadas; nenhuma pontuação isolada autoriza o treino)
    if (Number(c.sleep) <= 2) flags.push('sono ruim');
    if (Number(c.energy) <= 2) flags.push('disposição baixa');
    if (Number(c.fatigue) >= 4) flags.push('cansaço alto');
    if (Number(c.soreLevel) >= 4) flags.push('dor muscular forte');
    const consec = consecutiveDays(state, date);
    if (consec >= 3) flags.push(`${consec} dias seguidos de atividade`);
    const yest = actsOn(state, addDays(date, -1));
    if (yest.some(a => a.type !== 'gym' && Number(a.rpe) >= 8)) flags.push('atividade intensa ontem');
    if (flags.length) reasons.push('Sinais de hoje: ' + flags.join(', ') + '.');

    if (flags.length >= 3 || elbow.level === 'severo' && flags.length >= 1) {
      return Object.assign(base, { kind: 'descanso', title: 'Descanso', objective: 'Recuperação completa', minutes: 0, muscles: [], reasons: reasons.concat(['Três ou mais sinais de fadiga juntos: o descanso traz mais resultado que treinar hoje.']).concat(hyroxToday ? ['Há aula de HYROX marcada: considere remarcar para não gastar crédito em um dia ruim.'] : []) });
    }
    if (flags.length === 2) {
      return Object.assign(base, { kind: 'recuperacao', title: 'Recuperação ativa', objective: 'Circulação, mobilidade e relaxamento', minutes: 25, muscles: [], session: L.RECOVERY_SESSION, reasons: reasons.concat(['Dois sinais de fadiga ao mesmo tempo: treino intenso hoje aumenta o risco sem ganho real.']).concat(hyroxToday ? ['Há aula de HYROX marcada: se for, faça em intensidade leve, ou remarque.'] : []) });
    }

    if (hyroxToday) {
      if (credits.remaining <= 0) alerts.push('Sem créditos de HYROX restantes neste mês.');
      if (flags.length === 1) reasons.push('Um sinal de fadiga: faça a aula em intensidade moderada (RPE ≤ 7).');
      if (elbow.level === 'alto' || elbow.level === 'severo') reasons.push('Evite estações que provoquem dor no cotovelo (ex.: sled pull, farmers carry) e avise o professor.');
      reasons.push('Aula de HYROX agendada para hoje. Musculação não é somada no mesmo dia.');
      return Object.assign(base, { kind: 'hyrox', title: 'Aula de HYROX', objective: 'Condicionamento, resistência e força funcional', minutes: 60, time: hyroxToday.time, planId: hyroxToday.id, muscles: ['quadriceps', 'gluteos', 'ombros', 'core', 'dorsais'] });
    }
    if (padelToday) {
      reasons.push('Padel agendado para hoje. Faça aquecimento de ombros, punhos e antebraços antes de jogar.');
      if (elbow.level !== 'ok' && elbow.level !== 'sem dados') reasons.push('Com desconforto no cotovelo, não jogue com dor; interrompa se piorar.');
      return Object.assign(base, { kind: 'padel', title: 'Padel', objective: 'Esporte + agilidade', minutes: Number(padelToday.minutes) || 90, time: padelToday.time, planId: padelToday.id, muscles: ['antebraco', 'ombros', 'quadriceps', 'panturrilhas'] });
    }

    // Meta semanal (não compensar)
    const wk = weekCounts(state, date, date);
    const target = Number(P.gymPerWeek) || 3;
    if (wk.gym >= target) {
      return Object.assign(base, { kind: 'leve', title: 'Atividade leve', objective: 'Movimento sem gerar fadiga', minutes: 30, muscles: [], session: L.RECOVERY_SESSION, reasons: reasons.concat([`Meta semanal de musculação já atingida (${wk.gym}/${target}). Sessões extras não são adicionadas.`]) });
    }
    if (minutes < 20) {
      return Object.assign(base, { kind: 'leve', title: 'Atividade leve', objective: 'Pouco tempo disponível', minutes, muscles: [], session: L.RECOVERY_SESSION.slice(0, 3), reasons: reasons.concat(['Menos de 20 minutos disponíveis: priorize mobilidade.']) });
    }

    // Escolha da divisão
    const tomorrow = plannedOn(state, addDays(date, 1));
    const hyroxTomorrow = tomorrow.some(p => p.type === 'hyrox');
    const padelSoon = tomorrow.some(p => p.type === 'padel');
    let candidates = ['A', 'B', 'C'].filter(s => !wk.splits.includes(s));
    if (!candidates.length) candidates = ['A', 'B', 'C'];
    const pinned = planned.find(p => p.type === 'gym' && p.split && candidates.includes(p.split));
    const scored = candidates.map(s => {
      const sp = L.SPLITS[s];
      const vals = sp.primary.map(m => recovery[m].pct);
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      const min = Math.min(...vals);
      let score = avg + ({ A: 4, B: 2, C: 0 })[s];
      const why = [];
      if (s === 'C' && hyroxTomorrow) { score -= 15; why.push('HYROX amanhã exige pernas'); }
      if (s === 'A' && padelSoon) { score -= 5; why.push('padel amanhã exige antebraço'); }
      if (s === 'A' && (elbow.level === 'alto' || elbow.level === 'severo')) { score -= 20; why.push('cotovelo sensível: evita puxadas'); }
      if (s === 'B' && (elbow.level === 'alto' || elbow.level === 'severo')) { score -= 8; }
      if (min < 50) score -= 10;
      if (pinned && pinned.split === s) score += 25;
      return { s, avg: Math.round(avg), min, score, why };
    }).sort((a, b) => b.score - a.score);
    const best = scored[0];
    const sp = L.SPLITS[best.s];

    let kind;
    if (best.avg >= 78 && best.min >= 60) kind = 'completo';
    else if (best.avg >= 60) kind = 'reduzido';
    else kind = 'leve';
    reasons.push(`${sp.name} (${sp.title}): recuperação média ${best.avg}% dos músculos principais.`);
    if (best.why.length) reasons.push('Ajustes: ' + best.why.join('; ') + '.');
    if (scored.length > 1) reasons.push('Outras opções: ' + scored.slice(1).map(x => `${x.s} ${x.avg}%`).join(', ') + '.');
    if (kind === 'leve') {
      return Object.assign(base, { kind: 'leve', title: 'Atividade leve', objective: 'Músculos principais ainda em recuperação', minutes: 30, muscles: [], session: L.RECOVERY_SESSION, reasons: reasons.concat(['Nenhuma divisão pendente tem músculos suficientemente recuperados (< 60%).']), alternatives: scored }); }
    if (kind === 'completo' && flags.length === 1) { kind = 'reduzido'; reasons.push('Um sinal de fadiga → treino reduzido (menos séries, RIR 2–3).'); }
    if (kind === 'completo' && minutes < 35) { kind = 'reduzido'; reasons.push(`Apenas ${minutes} min disponíveis → treino reduzido.`); }
    if (kind === 'reduzido' && best.avg < 78 && !flags.length) reasons.push('Recuperação parcial → treino reduzido.');
    const workout = buildWorkout(state, best.s, { mode: kind, minutes, recovery, elbowLevel: elbow.level });
    workout.notes.forEach(n => reasons.push(n));
    return Object.assign(base, {
      kind, split: best.s, title: `${sp.name} — ${sp.title}` + (kind === 'reduzido' ? ' (reduzido)' : ''),
      objective: sp.objective, minutes: workout.minutes, muscles: sp.primary, workout, alternatives: scored
    });
  }

  // ---------- Projeção da semana (recalcula a programação) ----------
  function projectWeek(state, today, checkinToday, now) {
    const days = weekDays(today);
    const sim = Object.assign({}, state, { activities: (state.activities || []).map(a => Object.assign({}, a, { _load: activityLoad(a) })) });
    const out = [];
    days.forEach(d => {
      if (d < today) { out.push({ date: d, past: true, done: actsOn(state, d), planned: plannedOn(state, d) }); return; }
      const isToday = d === today;
      const rec = recommend(sim, d, { checkin: isToday ? checkinToday : null, now: isToday ? (now || new Date()) : at(d, '17:00') });
      out.push({ date: d, today: isToday, done: actsOn(state, d), planned: plannedOn(state, d), rec });
      // adiciona atividades virtuais para simular os dias seguintes
      const virt = [];
      if ((rec.kind === 'completo' || rec.kind === 'reduzido') && rec.workout) {
        virt.push({ id: 'sim-' + d, type: 'gym', date: d, time: '18:00', split: rec.split, simulated: true,
          exercises: rec.workout.exercises.map(e => ({ exId: e.exId, sets: Array.from({ length: e.sets }, () => ({ done: true, rir: 2 })) })) });
      }
      if (rec.kind === 'hyrox') virt.push({ id: 'sim-h-' + d, type: 'hyrox', date: d, time: rec.time || '07:00', duration: 60, rpe: 7, simulated: true });
      if (rec.kind === 'padel') virt.push({ id: 'sim-p-' + d, type: 'padel', date: d, time: rec.time || '19:00', duration: rec.minutes || 90, rpe: 7, simulated: true });
      virt.forEach(v => { v._load = activityLoad(v); sim.activities.push(v); });
    });
    return out;
  }

  function summarizeDay(p) {
    if (!p || !p.rec) return '';
    const r = p.rec;
    if (r.kind === 'completo' || r.kind === 'reduzido') return `Treino ${r.split}${r.kind === 'reduzido' ? ' (reduzido)' : ''}`;
    return ({ hyrox: 'HYROX', padel: 'Padel', descanso: 'Descanso', recuperacao: 'Recuperação', leve: 'Leve', feito: 'Concluído' })[r.kind] || r.kind;
  }

  function diffProjection(before, after) {
    const ch = [];
    after.forEach((p, i) => {
      const b = before[i];
      if (!p.rec || !b || !b.rec) return;
      const s1 = summarizeDay(b), s2 = summarizeDay(p);
      if (s1 !== s2) ch.push({ date: p.date, from: s1, to: s2 });
    });
    return ch;
  }

  // ---------- Estatísticas ----------
  function setsByMuscle(state, from, to) {
    const out = {};
    MUSCLE_IDS.forEach(m => { out[m] = 0; });
    (state.activities || []).filter(a => a.type === 'gym' && a.date >= from && a.date <= to).forEach(a => {
      (a.exercises || []).forEach(e => { const d = L.EX[e.exId]; if (!d) return; out[d.primary] += (e.sets || []).filter(s => s.done).length; });
    });
    return out;
  }

  function e1rmSeries(state, exId) {
    return exerciseHistory(state, exId).map(h => ({
      date: h.date,
      e1rm: Math.max(...h.sets.map(s => (Number(s.kg) || 0) * (1 + (Number(s.reps) || 0) / 30))),
      top: Math.max(...h.sets.map(s => Number(s.kg) || 0)),
      volume: h.sets.reduce((v, s) => v + (Number(s.kg) || 0) * (Number(s.reps) || 0), 0)
    })).reverse();
  }

  function weeklySeries(state, endDate, weeks) {
    const res = [];
    let ws = weekStart(endDate);
    for (let i = weeks - 1; i >= 0; i--) {
      const s = addDays(ws, -7 * i), e = addDays(s, 6);
      const acts = (state.activities || []).filter(a => a.date >= s && a.date <= e);
      const vol = acts.filter(a => a.type === 'gym').reduce((v, a) => v + (a.exercises || []).reduce((x, ex) => x + (ex.sets || []).filter(st => st.done).length, 0), 0);
      res.push({ start: s, gym: acts.filter(a => a.type === 'gym').length, hyrox: acts.filter(a => a.type === 'hyrox').length, padel: acts.filter(a => a.type === 'padel').length, other: acts.filter(a => a.type === 'other').length, sets: vol });
    }
    return res;
  }

  G.Engine = {
    ymd, parseYmd, addDays, at, weekday, weekStart, weekDays, monthKey, diffDays,
    activityLoad, recoveryAt, statusOf, elbowStatus, elbowAssociations, exerciseHistory, loadSuggestion,
    buildWorkout, estimateMinutes, weekCounts, hyroxCredits, recommend, projectWeek, summarizeDay, diffProjection,
    setsByMuscle, e1rmSeries, weeklySeries, rirFactor, NEUTRAL
  };
})(typeof window !== 'undefined' ? window : globalThis);
