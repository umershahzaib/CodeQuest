/* CodeQuest — persistent progress store */
(function () {
  const CQ = (window.CQ = window.CQ || {});
  const KEY = "codequest.save.v1";

  const DEFAULTS = {
    xp: 0,
    plays: {},
    completed: [],
    perfect: 0,
    runs: 0,
    sound: true,
    achievements: []
  };

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return { ...DEFAULTS, plays: {}, completed: [], achievements: [] };
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULTS,
        ...parsed,
        plays: { ...(parsed.plays || {}) },
        completed: Array.isArray(parsed.completed) ? parsed.completed : [],
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements : []
      };
    } catch (err) {
      return { ...DEFAULTS, plays: {}, completed: [], achievements: [] };
    }
  }

  let state = read();
  const listeners = [];

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (err) {
      /* storage might be blocked — the app still works for this session */
    }
  }

  function emit() {
    listeners.forEach((fn) => {
      try { fn(state); } catch (err) { console.error(err); }
    });
  }

  CQ.store = {
    get state() { return state; },
    save,
    emit,
    subscribe(fn) {
      listeners.push(fn);
      return () => {
        const i = listeners.indexOf(fn);
        if (i >= 0) listeners.splice(i, 1);
      };
    },
    level() {
      return 1 + Math.floor(state.xp / 100);
    },
    levelProgress() {
      return state.xp % 100;
    },
    addXP(amount) {
      const n = Math.max(0, Math.round(amount || 0));
      if (!n) return;
      state.xp += n;
      save();
      emit();
    },
    finishGame(id, { bonus = 20, mistakes = 0 } = {}) {
      state.plays[id] = (state.plays[id] || 0) + 1;
      if (!state.completed.includes(id)) state.completed.push(id);
      if (mistakes === 0) state.perfect += 1;
      state.xp += Math.max(0, Math.round(bonus));
      save();
      emit();
    },
    recordRun() {
      state.runs += 1;
      save();
      emit();
    },
    setSound(value) {
      state.sound = !!value;
      save();
      emit();
    },
    reset() {
      state = { ...DEFAULTS, plays: {}, completed: [], achievements: [] };
      save();
      emit();
    }
  };
})();
