/* Persistência local (no aparelho), migração de versão, backup e restauração. */
(function (G) {
  'use strict';
  const KEY = 'pt-inteligente-v1';
  const VERSION = 1;

  function defaults() {
    return {
      version: VERSION,
      profile: {
        name: 'Arthur', age: 29, height: 178, weight: 76,
        goal: 'Ganhar massa muscular — prioridade costas, trapézio, ombros, bíceps e tríceps; pernas fortes; condicionamento via HYROX; padel como esporte.',
        gymPerWeek: 3, hyroxPerWeek: 2, hyroxCredits: 8, defaultMinutes: 60, restDays: [0]
      },
      settings: { theme: 'dark', checkinReminder: true, alarmMinutes: 30 },
      activities: [],   // {id,type:'gym'|'hyrox'|'padel'|'other',date,time,duration,rpe,...}
      plan: [],         // {id,type:'hyrox'|'padel'|'gym'|'disp',date,time,minutes,split,note,doneId}
      checkins: {},     // {'YYYY-MM-DD': {...}}
      elbowLog: [],     // {id,date,time,pain,context,notes}
      preventive: [],   // exercícios preventivos aprovados por profissional
      preventiveLog: {},// {'YYYY-MM-DD': [ids]}
      painfulExercises: [],
      swapPrefs: {},
      session: null,
      ui: { tab: 'inicio' }
    };
  }

  function migrate(s) {
    const d = defaults();
    const out = Object.assign({}, d, s);
    out.profile = Object.assign({}, d.profile, s.profile || {});
    out.settings = Object.assign({}, d.settings, s.settings || {});
    out.ui = Object.assign({}, d.ui, s.ui || {});
    ['activities', 'plan', 'elbowLog', 'preventive', 'painfulExercises'].forEach(k => { if (!Array.isArray(out[k])) out[k] = []; });
    ['checkins', 'preventiveLog', 'swapPrefs'].forEach(k => { if (!out[k] || typeof out[k] !== 'object') out[k] = {}; });
    out.version = VERSION;
    return out;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      return migrate(JSON.parse(raw));
    } catch (e) {
      console.warn('Falha ao carregar dados', e);
      return defaults();
    }
  }

  let ok = true;
  function save(state) {
    try {
      const copy = Object.assign({}, state, { activities: state.activities.map(a => { const c = Object.assign({}, a); delete c._load; return c; }) });
      localStorage.setItem(KEY, JSON.stringify(copy));
      ok = true;
    } catch (e) {
      ok = false;
      console.warn('Falha ao salvar', e);
    }
    return ok;
  }

  function exportJSON(state) {
    const copy = Object.assign({}, state);
    delete copy.session;
    return JSON.stringify({ app: 'personal-trainer-inteligente', exportedAt: new Date().toISOString(), data: copy }, null, 2);
  }

  function importJSON(text) {
    const obj = JSON.parse(text);
    const data = obj && obj.data ? obj.data : obj;
    if (!data || !data.profile || !Array.isArray(data.activities)) throw new Error('Arquivo de backup inválido.');
    return migrate(data);
  }

  function requestPersistence() {
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignora */ }
  }

  G.Store = { KEY, load, save, defaults, migrate, exportJSON, importJSON, requestPersistence, isOk: () => ok };
})(typeof window !== 'undefined' ? window : globalThis);
