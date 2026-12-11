(function () {
  const P = window.P;

  // ---------- Vocabulary ----------
  const PROG = [
    { k: 'todo', n: 'Not started', h: 'none', d: "Haven't started yet" },
    { k: 'next', n: 'Up next', h: 'yellow', d: 'Lined up to do soon' },
    { k: 'doing', n: 'In progress', h: 'blue', d: 'Working on it now' },
    { k: 'done', n: 'Done', h: 'green', d: 'Finished (may still need turning in)' },
    { k: 'waiting', n: 'Waiting', h: 'purple', d: 'Do it once I get the book or packet, or see the teacher' },
    { k: 'tracking', n: 'Just tracking', h: 'gray', d: "Doesn't matter much, but keep it on the list" }
  ];
  const TURN = [
    { k: 'no', n: 'Not turned in', h: 'red', d: 'Still needs to be handed in' },
    { k: 'yes', n: 'Turned in', h: 'green', d: 'Handed in' },
    { k: 'na', n: 'Nothing to turn in', h: 'gray', d: 'Study, talking to a teacher, and so on' }
  ];
  const TYPES = [
    { k: 'homework', n: 'Homework', h: 'teal' },
    { k: 'study', n: 'Study', h: 'blue' },
    { k: 'project', n: 'Project', h: 'orange' },
    { k: 'retake', n: 'Retake', h: 'magenta' },
    { k: 'makeup', n: 'Make-up', h: 'green' },
    { k: 'talk', n: 'Talk to teacher', h: 'yellow' },
    { k: 'maybe', n: 'Maybe', h: 'purple', d: 'Might not actually be required' }
  ];
  const CYCLE = ['todo', 'next', 'doing', 'done'];
  const EVENT_TYPES = [
    { k: 'Test', i: 'flag' }, { k: 'Quiz', i: 'flag' }, { k: 'Project due', i: 'flag' },
    { k: 'Half day', i: 'half' }, { k: 'No school', i: 'off' }, { k: 'Other', i: 'cal' }
  ];
  const OLD_PROG = { Unstarted: 'todo', Queued: 'next', Doing: 'doing', Finished: 'done', 'Beyond scope': 'waiting', Ignored: 'tracking' };
  const OLD_TURN = { No: 'no', Yes: 'yes', 'Not Assigned': 'na' };
  const OLD_TYPE = { Work: 'homework', Study: 'study', Project: 'project', Retake: 'retake', 'Make-up': 'makeup', Discuss: 'talk', Maybe: 'maybe' };
  const THEMES = [
    { k: 'default', n: 'Default', l: ['#F4F5F7', '#FFFFFF', '#1D4ED8'], d: ['#0F1115', '#171A21', '#8AB4FF'] },
    { k: 'forest', n: 'Forest', l: ['#E4EFE2', '#F6FBF4', '#1E7A3C'], d: ['#0D1711', '#142219', '#5FD38A'] },
    { k: 'coffee', n: 'Coffee', l: ['#F3ECE4', '#FFFBF6', '#7A4A2B'], d: ['#17110D', '#211913', '#D9A066'] },
    { k: 'paper', n: 'Paper', l: ['#F7F3E8', '#FFFDF6', '#2B4C8C'], d: ['#1A1C22', '#22252D', '#9DB7F0'] },
    { k: 'sand', n: 'Sand', l: ['#F3EAD8', '#FFF9EC', '#1F7A78'], d: ['#1A1712', '#24201A', '#5CC8C2'] },
    { k: 'ocean', n: 'Ocean', l: ['#E6F0F5', '#F7FBFD', '#0E6E8C'], d: ['#0B141A', '#121F27', '#4FC3E8'] },
    { k: 'lavender', n: 'Lavender', l: ['#EFEBF7', '#FBF9FE', '#6B46C1'], d: ['#13111A', '#1C1926', '#B79CFF'] },
    { k: 'custom', n: 'Custom', l: ['#F4F5F7', '#FFFFFF', 'var(--custom-accent, #E4572E)'], d: ['#0F1115', '#171A21', 'var(--custom-accent, #E4572E)'] }
  ];
  const BUILTIN_VIEWS = [
    { id: 'main', name: 'Active', f: { prog: 'nottracking' } },
    { id: 'active', name: 'To do', f: { prog: 'active' } },
    { id: 'turnin', name: 'To turn in', f: { prog: 'done', turned: 'no' } },
    { id: 'late', name: 'Late', f: { due: 'late' } },
    { id: 'all', name: 'All', f: { prog: 'any' } },
    { id: 'archived', name: 'Archived', f: { prog: 'any', arch: true } },
  ];
  const FILTER_KEYS = ['cls', 'prog', 'type', 'turned', 'due', 'event'];
  const FILTER_NAMES = { cls: 'Class', prog: 'Progress', type: 'Type', turned: 'Turned in', due: 'Due', event: 'Event' };
  const DUE_OPTS = [{ k: 'late', n: 'Late' }, { k: 'week', n: 'Next 7 days' }, { k: '14', n: 'Next 14 days' }, { k: 'has', n: 'Has a due date' }, { k: 'none', n: 'No due date' }];
  const SORTS = [{ k: 'priority', n: 'Priority' }, { k: 'due', n: 'Due date' }, { k: 'class', n: 'Class' }];
  const CLASS_HUES = ['blue', 'green', 'orange', 'purple', 'teal', 'magenta', 'yellow', 'red'];
  function classHue(p) {
    if (!p) return 'gray';
    const mode = U().classColor || 'custom';
    if (mode === 'day') return p.day === 'every' || !isAB() ? 'blue' : dayHue(p.day);
    if (mode === 'random') { let h = (U().colorSeed || 0) * 7919; for (const ch of p.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return CLASS_HUES[h % CLASS_HUES.length]; }
    return p.color || 'blue';
  }
  const classChip = (p) => U().classLabel === 'name' ? '<span class="cdot" style="background:var(--h-' + classHue(p) + '-fg)"></span>' + esc(p.short || p.name) : esc(p.code + ' ' + (p.short || p.name));
  const U = () => (S && S.settings.ui) || {};
  const EMPTY_FILTER = { q: '', cls: '', prog: '', type: '', turned: '', due: '', event: '', sort: 'priority', arch: false };
  const progOf = (k) => PROG.find((x) => x.k === k) || PROG[0];
  const turnOf = (k) => TURN.find((x) => x.k === k) || TURN[0];
  const typeOf = (k) => TYPES.find((x) => x.k === k) || { k, n: k, h: 'gray' };

  // ---------- Icons ----------
  const svg = (d, s) => '<svg width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const I = {
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    plusBig: svg('<path d="M12 5v14M5 12h14"/>', 26),
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>', 18),
    home: svg('<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>'),
    list: svg('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'),
    cal: svg('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    timeline: svg('<path d="M12 3v18"/><circle cx="12" cy="7" r="2"/><circle cx="12" cy="17" r="2"/><path d="M14 7h6M4 17h6"/>'),
    book: svg('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/>'),
    preset: svg('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'),
    gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    more: svg('<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'),
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    moon: svg('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
    grip: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
    check: svg('<path d="M5 12l5 5 9-10"/>', 18),
    play: svg('<path d="M7 4l12 8-12 8z"/>', 16),
    caret: svg('<path d="M6 9l6 6 6-6"/>', 14),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    alert: svg('<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/>'),
    flag: svg('<path d="M5 21V4h11l-1.5 4L16 12H5"/>'),
    half: svg('<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>'),
    off: svg('<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>'),
    inbox: svg('<path d="M4 13l2-8h12l2 8v6H4z"/><path d="M4 13h5l1 2h4l1-2h5"/>'),
    send: svg('<path d="M4 12l16-8-6 16-2-6z"/>'),
    dl: svg('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
    ul: svg('<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', 18),
    save: svg('<path d="M5 12l5 5 9-10"/>', 18),
    pencil: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>', 16),
    lock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', 16),
    unlock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>', 16),
    logout: svg('<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>', 16),
    filter: svg('<path d="M4 5h16l-6 8v6l-4-2v-4z"/>', 16),
    bookmark: svg('<path d="M6 4h12v17l-6-4-6 4z"/>', 16),
    up: svg('<path d="M12 19V5M6 11l6-6 6 6"/>', 16),
    down: svg('<path d="M12 5v14M6 13l6 6 6-6"/>', 16),
    top: svg('<path d="M6 4h12M12 20V8M6 14l6-6 6 6"/>', 16),
    bottom: svg('<path d="M6 20h12M12 4v12M6 10l6 6 6-6"/>', 16),
    arrowR: svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 18),
    arrowL: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>', 18),
    chevDown: svg('<path d="M6 9l6 6 6-6"/>', 16),
    eye: svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    camera: svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', 18),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', 16),
    sort: svg('<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>', 16),
    undo: svg('<path d="M9 14l-5-5 5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>', 16),
    tag: svg('<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>', 16),
    month: svg('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>'),
    bell: svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
    repeat: svg('<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>', 16),
    archive: svg('<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/>', 16),
    bolt: svg('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', 16),
    chevL: svg('<path d="M15 6l-6 6 6 6"/>', 18),
    chevR: svg('<path d="M9 6l6 6-6 6"/>', 18),
    sparkle: svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>')
  };
  const evIcon = (t) => I[(EVENT_TYPES.find((x) => x.k === t) || { i: 'cal' }).i];

  // ---------- Helpers ----------
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const pad = (n) => String(n).padStart(2, '0');
  const ds = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const pd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => ds(new Date());
  const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ds(d); };
  const diff = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const fmtShort = (s) => (s ? DOW[pd(s).getDay()] + ' ' + pd(s).getDate() : 'No date');
  const fmtMed = (s) => (s ? DOW[pd(s).getDay()] + ', ' + MON[pd(s).getMonth()] + ' ' + pd(s).getDate() : 'No date');
  const fmtLong = (s) => DOWL[pd(s).getDay()] + ', ' + MONL[pd(s).getMonth()] + ' ' + pd(s).getDate();
  const flip = (d) => (d === 'red' ? 'black' : 'red');
  const dayName = (d) => ((S && S.settings.dayLabels) || {})[d] || (d === 'red' ? 'Red' : 'Black');
  const dayHue = (d) => ((S && S.settings.dayHues) || {})[d] || (d === 'red' ? 'red' : 'gray');
  const dayCls = (d) => 'h-' + dayHue(d);
  const art = (w) => (/^[aeiou8]/i.test(w) ? 'an' : 'a');
  const DN = () => dayName('red') + ' / ' + dayName('black');

  // ---------- State ----------
  let S = null, user = null, pinHash = null, unsub = null, saveTimer = null;
  const ui = { sheet: null, menu: null, work: Object.assign({}, EMPTY_FILTER, { prog: 'nottracking' }), workView: 'main', loginMsg: '', pendingNew: null, dragId: null, showFilters: false, tlDays: 28, openSteps: {} };

  const period = (id) => S.periods.find((p) => p.id === id);
  const preset = (id) => S.presets.find((p) => p.id === id);
  const event = (id) => S.events.find((e) => e.id === id);
  const isAB = () => S.settings.schedule.mode === 'ab';
  const sortedPeriods = () => S.periods.slice().sort((a, b) => {
    if (isAB() && a.day !== b.day) return a.day === 'red' ? -1 : 1;
    return a.code.localeCompare(b.code, undefined, { numeric: true });
  });

  function migrate(s) {
    const b = P.blankState();
    s = Object.assign(b, s || {});
    const st = Object.assign(P.blankState().settings, s.settings || {});
    st.schedule = Object.assign(P.blankState().settings.schedule, st.schedule || {});
    if (st.anchor && !st.schedule.anchor) { st.schedule.anchor = st.anchor; }
    delete st.anchor;
    if (!st.overrides) st.overrides = {};
    if (st.onboarded === undefined) st.onboarded = true;
    if (st.theme === 'clean') st.theme = 'default';
    if (st.theme === 'dark') { st.theme = 'default'; st.mode = st.mode || 'dark'; }
    if (st.theme === 'espresso') { st.theme = 'coffee'; st.mode = st.mode || 'dark'; }
    if (!THEMES.find((t) => t.k === st.theme)) st.theme = 'default';
    s.settings = st;
    ['periods', 'presets', 'assignments', 'events', 'views'].forEach((k) => { if (!Array.isArray(s[k])) s[k] = []; });
    const mt = (arr) => (arr || []).map((t) => OLD_TYPE[t] || t).filter((t, i, a) => a.indexOf(t) === i);
    s.assignments.forEach((a, i) => {
      a.types = mt(a.types); a.fields = a.fields || {}; a.subtasks = Array.isArray(a.subtasks) ? a.subtasks : []; a.photos = Array.isArray(a.photos) ? a.photos : [];
      a.progress = OLD_PROG[a.progress] || a.progress || 'todo';
      a.turnedIn = OLD_TURN[a.turnedIn] || a.turnedIn || 'no';
      if (a.order == null) a.order = i + 1;
    });
    s.presets.forEach((p) => { p.types = mt(p.types); p.progress = OLD_PROG[p.progress] || p.progress || 'todo'; p.classIds = p.classIds || []; p.fields = p.fields || []; });
    s.periods.forEach((p, i) => { if (!p.day) p.day = 'every'; if (!p.color) p.color = CLASS_HUES[i % CLASS_HUES.length]; });
    s.settings.ui = Object.assign({ contrast: 'normal', textSize: 'm', density: 'roomy', classLabel: 'code', showAgo: true, showTypes: true, showHero: true, focusDash: false, reduceMotion: false, celebrate: true }, s.settings.ui || {});
    s.views.forEach((v) => { const f = v.f || {}; if (f.prog && OLD_PROG[f.prog]) f.prog = OLD_PROG[f.prog]; if (f.prog === 'notignored') f.prog = 'nottracking'; if (f.turned && OLD_TURN[f.turned]) f.turned = OLD_TURN[f.turned]; if (f.type && OLD_TYPE[f.type]) f.type = OLD_TYPE[f.type]; });
    s.settings.reminders = Object.assign({ night: false, nightAt: '19:00', atTime: false }, s.settings.reminders || {});
    s.v = 2;
    return s;
  }

  // ---------- School days ----------
  const eventsOn = (s) => S.events.filter((e) => e.date === s);
  const isNoSchool = (s) => S.events.some((e) => e.type === 'No school' && e.date === s);
  const isHalfDay = (s) => S.events.some((e) => e.type === 'Half day' && e.date === s);
  const isWeekend = (s) => { const d = pd(s).getDay(); return d === 0 || d === 6; };
  const isSchoolDay = (s) => !isWeekend(s) && !isNoSchool(s);
  function nextSchoolDay(s) { let d = s; for (let i = 0; i < 30; i++) { d = addDays(d, 1); if (isSchoolDay(d)) return d; } return addDays(s, 1); }
  const mondayOf = (s) => addDays(s, -((pd(s).getDay() + 6) % 7));
  function baseDayType(s) {
    const sc = S.settings.schedule;
    if (sc.pattern === 'daily') {
      const a = sc.anchor; if (!a) return null;
      const dir = s >= a.date ? 1 : -1; let cur = a.date, n = 0, g = 0;
      while (cur !== s && g++ < 1000) { cur = addDays(cur, dir); if (isSchoolDay(cur)) n++; }
      return n % 2 === 0 ? a.day : flip(a.day);
    }
    const r = sc.week[pd(s).getDay()];
    if (r === 'red' || r === 'black') return r;
    if (r === 'alt') {
      if (!sc.alt) return null;
      const n = Math.round(diff(mondayOf(sc.alt.date), mondayOf(s)) / 7);
      return Math.abs(n) % 2 === 0 ? sc.alt.day : flip(sc.alt.day);
    }
    return null;
  }
  function dayType(s) {
    if (!isAB() || !isSchoolDay(s)) return null;
    return S.settings.overrides[s] || baseDayType(s);
  }
  function needDayInfo() {
    if (!isAB() || !S.periods.length) return null;
    const sc = S.settings.schedule;
    if (sc.pattern === 'daily') { if (sc.anchor) return null; const t = today(); return { kind: 'daily', date: isSchoolDay(t) ? t : nextSchoolDay(t) }; }
    if (sc.alt || !Object.values(sc.week).includes('alt')) return null;
    let d = today();
    for (let i = 0; i < 21; i++) { if (sc.week[pd(d).getDay()] === 'alt' && isSchoolDay(d)) return { kind: 'alt', date: d }; d = addDays(d, 1); }
    return null;
  }
  function nextClassDate(classId, from) {
    from = from || today();
    const p = period(classId);
    let first = null;
    for (let i = 1; i <= 40; i++) {
      const d = addDays(from, i);
      if (!isSchoolDay(d)) continue;
      if (!first) first = d;
      if (!isAB() || !p || p.day === 'every') return d;
      if (dayType(d) === p.day) return d;
    }
    return first;
  }
  function answerDay(kind, date, day) {
    const sc = S.settings.schedule;
    if (kind === 'alt') sc.alt = { date, day }; else sc.anchor = { date, day };
    commit();
    toast(fmtMed(date) + ' is ' + art(dayName(day)) + ' ' + dayName(day) + ' day. The app works out the rest.');
  }
  function dayBadge(s, big) {
    const dt = dayType(s);
    const parts = [];
    if (dt) parts.push('<span class="pill ' + dayCls(dt) + '"' + (big ? ' style="font-size:13px"' : '') + '>' + dayName(dt) + ' day</span>');
    if (isNoSchool(s)) parts.push('<span class="pill h-gray">No school</span>');
    else if (isHalfDay(s)) parts.push('<span class="pill h-orange">Half day</span>');
    return parts.join(' ');
  }

  // ---------- Assignment logic ----------
  const inactive = (a) => a.progress === 'tracking' || a.progress === 'waiting';
  const nowHM = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const isLate = (a) => a.due && (a.due < today() || (a.due === today() && a.dueTime && a.dueTime < nowHM())) && a.turnedIn === 'no' && a.progress !== 'tracking';
  const fmtTime = (t) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return ((h + 11) % 12 + 1) + ':' + pad(m) + (h < 12 ? ' AM' : ' PM'); };
  const dueText = (a) => dueLabel(a.due) + (a.due && a.dueTime ? ' · ' + fmtTime(a.dueTime) : '');
  const isReady = (a) => a.progress === 'done' && a.turnedIn === 'no';
  function dueClass(a) {
    if (!a.due) return 'na';
    if (a.turnedIn === 'yes') return '';
    if (isLate(a)) return 'late';
    return diff(today(), a.due) <= 1 ? 'soon' : '';
  }
  function dueLabel(s) {
    if (!s) return 'No date';
    const n = diff(today(), s);
    if (n < 0) return n === -1 ? 'Yesterday' : -n + 'd late';
    if (n === 0) return 'Today';
    if (n === 1) return 'Tomorrow';
    return fmtShort(s);
  }
  function agoLabel(s) {
    if (!s) return '';
    const n = diff(s, today());
    if (n < 0) return 'assigned ' + fmtShort(s);
    if (n === 0) return 'assigned today';
    if (n === 1) return 'assigned yesterday';
    if (n < 7) return 'assigned ' + n + ' days ago';
    const w = Math.floor(n / 7), d = n % 7;
    return 'assigned ' + w + (w === 1 ? ' week' : ' weeks') + (d ? ' ' + d + (d === 1 ? ' day' : ' days') : '') + ' ago';
  }
  const showDone = () => !!S.settings.showTurnedIn;
  const stepCount = (a) => (a.subtasks && a.subtasks.length ? a.subtasks.filter((x) => x.done).length + '/' + a.subtasks.length + ' steps' : '');
  function stepsList(a) {
    return '<div class="steps">' + a.subtasks.map((x) => '<button type="button" class="step ' + (x.done ? 'done' : '') + '" data-a="subcheck" data-id="' + a.id + '" data-v="' + x.id + '" role="checkbox" aria-checked="' + !!x.done + '"><span class="box">' + (x.done ? I.check : '') + '</span><span class="st">' + esc(x.title) + '</span></button>').join('') + '</div>';
  }
  function autoProgress(a) {
    const n = a.subtasks.length, d = a.subtasks.filter((x) => x.done).length;
    if (!n) return;
    if (d === n && a.progress !== 'done') a.progress = 'done';
    else if (d > 0 && d < n && (a.progress === 'todo' || a.progress === 'next' || a.progress === 'done')) a.progress = 'doing';
    else if (d === 0 && a.progress === 'done') a.progress = 'todo';
  }
  function stepsEditor(m) {
    return '<div class="field"><span class="lbl">Steps</span>' + (m.subtasks || []).map((x, i) => '<div class="step-edit"><button type="button" class="step-box ' + (x.done ? 'done' : '') + '" data-a="sheetsub" data-v="' + i + '" aria-label="Done">' + (x.done ? I.check : '') + '</button><input class="inp" data-m="subtasks.' + i + '.title" value="' + esc(x.title) + '" placeholder="Step ' + (i + 1) + '"><button type="button" class="icon-btn" data-a="delsub" data-v="' + i + '" aria-label="Remove step">' + I.x + '</button></div>').join('') +
      '<button type="button" class="btn sm" style="align-self:flex-start" data-a="addsub">' + I.plus + 'Add step</button></div>';
  }
  const uiSwitch = (key, label) => '<button type="button" class="switch-row" data-a="uitoggle" data-v="' + key + '" role="switch" aria-checked="' + !!U()[key] + '"><span class="switch ' + (U()[key] ? 'on' : '') + '"><span></span></span>' + label + '</button>';
  const switchHtml = (on, label) => '<button type="button" class="switch-row" data-a="toggleturned" role="switch" aria-checked="' + on + '"><span class="switch ' + (on ? 'on' : '') + '"><span></span></span>' + label + '</button>';
  function buildDesc(pr, vals) {
    if (!pr) return '';
    const parts = [];
    if (pr.title) parts.push(pr.title);
    pr.fields.forEach((f, i) => { const v = (vals[i] || '').trim(); if (v) parts.push((f.prefix ? f.prefix + ' ' : '') + v); });
    return parts.join(' · ');
  }
  function resolveDue(m) {
    if (m.due === 'next') return nextClassDate(m.classId);
    if (m.due === 'tomorrow') return nextSchoolDay(today());
    if (m.due === 'pick') return m.dueDate || null;
    return null;
  }
  const byOrder = (a, b) => a.order - b.order;
  function orderUndo(label) {
    const snap = S.assignments.map((a) => [a.id, a.order]);
    return () => { const mp = new Map(snap); S.assignments.forEach((a) => { if (mp.has(a.id)) a.order = mp.get(a.id); }); commit(); toast('Order restored'); };
  }
  function moveTask(id, how) {
    const list = S.assignments.slice().sort(byOrder);
    const i = list.findIndex((a) => a.id === id); if (i < 0) return;
    const [a] = list.splice(i, 1);
    const j = how === 'top' ? 0 : how === 'bottom' ? list.length : how === 'up' ? Math.max(0, i - 1) : Math.min(list.length, i + 1);
    list.splice(j, 0, a); list.forEach((x, k) => (x.order = k + 1));
    commit();
  }
  function dropTask(dragId, targetId) {
    if (dragId === targetId) return;
    const list = S.assignments.slice().sort(byOrder);
    const i = list.findIndex((a) => a.id === dragId); const [a] = list.splice(i, 1);
    const j = list.findIndex((x) => x.id === targetId);
    list.splice(j, 0, a); list.forEach((x, k) => (x.order = k + 1));
    commit();
  }

  // ---------- Save / sync ----------
  function stateMap() { const mp = {}; (S ? S.assignments : []).forEach((a) => (mp[a.id] = a.progress + '|' + a.turnedIn)); return mp; }
  function commit(opts) {
    spawnRepeats();
    try {
      const prev = ui.lastStates || {}; let done = 0, turned = 0;
      S.assignments.forEach((a) => { const o = prev[a.id]; if (!o) return; const [op, ot] = o.split('|'); if (a.turnedIn === 'yes' && ot !== 'yes') turned++; else if (a.progress === 'done' && op !== 'done') done++; });
      ui.lastStates = stateMap();
      if (turned) celebrate('turnin'); else if (done) celebrate('done');
    } catch (e) {}
    S.updatedAt = Date.now();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 350);
    if (!(opts && opts.noRender)) render();
  }
  async function save() {
    if (ui.viewOnly) return;
    writeReminderSnapshot();
    try { await P.store.save(user, { pinHash, data: S, updatedAt: S.updatedAt }); }
    catch (e) { console.warn(e); toast('Could not sync right now. Saved on this device.'); }
  }

  // ---------- Toast ----------
  let toastTimer = null, toastUndo = null;
  function toast(msg, undo) {
    const t = $('#toast');
    toastUndo = undo || null;
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button data-a="undo">Undo</button>' : '');
    t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), undo ? 5000 : 3000);
  }

  // ---------- Theme ----------
  function currentMode() {
    const m = (S && S.settings.mode) || localStorage.getItem('planner:mode');
    if (m === 'light' || m === 'dark') return m;
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function applyTheme() {
    const th = (S && S.settings.theme) || localStorage.getItem('planner:theme') || 'default';
    const mode = currentMode();
    const isCustom = th === 'custom';
    document.documentElement.dataset.theme = isCustom ? 'default' : (THEMES.find((t) => t.k === th) ? th : 'default');
    document.documentElement.dataset.custom = isCustom ? '1' : '0';
    const acc = (S && S.settings.accent) || localStorage.getItem('planner:accent') || '#E4572E';
    document.documentElement.style.setProperty('--custom-accent', acc);
    if (isCustom) {
      const hex = acc.replace('#', ''); const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const dark = currentMode() === 'dark';
      const base = dark && lum < 0.55 ? 'color-mix(in srgb, ' + acc + ' 65%, white)' : (!dark && lum > 0.6 ? 'color-mix(in srgb, ' + acc + ' 60%, black)' : acc);
      document.documentElement.style.setProperty('--accent', base);
      document.documentElement.style.setProperty('--on-accent', dark ? '#0b0b0b' : (lum > 0.6 ? '#111' : '#fff'));
      localStorage.setItem('planner:accent', acc);
    } else { document.documentElement.style.removeProperty('--accent'); document.documentElement.style.removeProperty('--on-accent'); }
    document.documentElement.dataset.mode = mode;
    const u = U();
    document.documentElement.dataset.contrast = u.contrast || 'normal';
    document.documentElement.dataset.density = u.density || 'roomy';
    document.documentElement.dataset.motion = u.reduceMotion ? 'reduce' : 'full';
    document.documentElement.dataset.types = u.showTypes === false ? 'hide' : 'show';
    document.documentElement.style.setProperty('--zoom', { s: 0.92, m: 1, l: 1.1, xl: 1.22 }[u.textSize || 'm'] || 1);
    localStorage.setItem('planner:theme', th);
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    const m = $('meta[name=theme-color]'); if (m && bg) m.setAttribute('content', bg);
    // tab icon follows the theme too
    const cs = getComputedStyle(document.documentElement);
    const ic = cs.getPropertyValue('--accent-soft').trim(), fg = cs.getPropertyValue('--accent').trim();
    const svgIcon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="' + (mode === 'dark' ? bg : fg) + '"/><rect x="16" y="16" width="32" height="32" rx="8" fill="none" stroke="' + (mode === 'dark' ? fg : '#fff') + '" stroke-width="4.5"/><path d="M24.5 32.5l5.5 5.5 10-11" fill="none" stroke="' + (mode === 'dark' ? fg : '#fff') + '" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const li = $('link[rel=icon]'); if (li && fg) li.setAttribute('href', 'data:image/svg+xml,' + encodeURIComponent(svgIcon));
    const tg = $('#mode-toggle');
    if (tg) { tg.innerHTML = mode === 'dark' ? I.sun : I.moon; tg.setAttribute('aria-label', mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); tg.title = tg.getAttribute('aria-label'); }
  }
  function setMode(mode) {
    localStorage.setItem('planner:mode', mode);
    if (S) { S.settings.mode = mode; applyTheme(); commit(); } else applyTheme();
  }

  function filterOpts(key) {
    if (key === 'cls') return sortedPeriods().map((p) => ({ k: p.id, n: p.code + ' · ' + p.name }));
    if (key === 'prog') return [{ k: 'active', n: 'To do (not done)' }, { k: 'any', n: 'Everything, even tracking' }].concat(PROG);
    if (key === 'type') return TYPES;
    if (key === 'turned') return TURN;
    if (key === 'due') return DUE_OPTS;
    if (key === 'event') return S.events.map((e) => ({ k: e.id, n: e.title }));
    if (key === 'sort') return SORTS;
    return [];
  }
  function filterLabel(key, v) {
    const o = filterOpts(key).find((x) => x.k === v);
    return FILTER_NAMES[key] + ': ' + (o ? (key === 'cls' ? (period(v) || {}).name || o.n : o.n) : v);
  }

  // ---------- Pieces ----------
  function classPill(id) {
    const p = period(id);
    if (U().classLabel === 'name') return p ? '<span class="cname" style="color:var(--h-' + classHue(p) + '-fg)" title="' + esc(p.code) + '">' + esc(p.short || p.name) + '</span>' : '<span class="cname muted">No class</span>';
    if (!p) return '<span class="pill blk">—</span>';
    const cls = isAB() && p.day !== 'every' ? dayCls(p.day) : 'h-blue';
    return '<span class="pill ' + cls + '" title="' + esc(p.name) + '">' + esc(p.code) + '</span>';
  }
  const className = (id) => (period(id) ? period(id).name : 'No class');
  const progPill = (k) => { const p = progOf(k); return '<span class="pill h-' + p.h + '">' + esc(p.n) + '</span>'; };
  const turnPill = (k) => { const t = turnOf(k); return '<span class="pill h-' + t.h + '">' + esc(t.n) + '</span>'; };
  const typePills = (arr) => '<span class="tags">' + arr.map((k) => { const t = typeOf(k); return '<span class="pill h-' + t.h + '">' + esc(t.n) + '</span>'; }).join('') + '</span>';
  // dropdown trigger: kind = prog|turn|types; target = task:<id> | sheet
  function dd(kind, target, value, field) {
    const inner = kind === 'prog' ? progPill(value) : kind === 'turn' ? turnPill(value) : (value.length ? typePills(value) : '<span class="pill h-none">+ type</span>');
    if (field) return '<button type="button" class="dd-field" data-a="menu" data-kind="' + kind + '" data-target="' + target + '">' + (kind === 'types' && !value.length ? '<span class="ph">Pick types</span>' : inner) + '<span class="caret">' + I.caret + '</span></button>';
    return '<button type="button" class="dd" data-a="menu" data-kind="' + kind + '" data-target="' + target + '" aria-label="Change ' + (kind === 'prog' ? 'progress' : kind === 'turn' ? 'turned in' : 'type') + '">' + inner + '<span class="caret">' + I.caret + '</span></button>';
  }
  function taskRow(a, right) {
    const subs = [period(a.classId) ? period(a.classId).short || period(a.classId).name : 'No class'];
    if (a.progress !== 'todo') subs.push(progOf(a.progress).n);
    if (a.subtasks && a.subtasks.length) subs.push(stepCount(a));
    if (a.photos && a.photos.length) subs.push('📷 ' + a.photos.length);
    if (a.grade) subs.push('grade ' + a.grade);
    if (a.repeat) subs.push('↻ ' + (a.repeat === 'week' ? 'weekly' : 'each class'));
    if (a.types && a.types.includes('talk') && period(a.classId) && period(a.classId).teacher) subs.push('see ' + period(a.classId).teacher);
    const ln = lastNote(a);
    return '<div class="row clickable" data-a="edit" data-id="' + a.id + '">' + classPill(a.classId) +
      '<div class="row-main"><div class="row-title">' + esc(a.description) + '</div><div class="row-sub">' + esc(subs.join(' · ')) + '</div>' + (ln ? '<div class="row-note">' + I.pencil + esc(ln.text) + '</div>' : '') + '</div>' +
      (right != null ? right : '<div class="due ' + dueClass(a) + '">' + dueText(a) + '</div>') + '</div>';
  }
  const cardHead = (icon, title, link) => '<h2><span class="h2l">' + I[icon] + title + '</span>' + (link || '') + '</h2>';


  // ---------- Quick add ----------
  const WD = { sun: 0, mon: 1, tue: 2, tues: 2, wed: 3, thu: 4, thur: 4, thurs: 4, fri: 5, sat: 6 };
  function classAliases(p) {
    const al = [p.code, p.short, p.name, (p.name || '').split(' ')[0], (p.short || '').split(' ')[0]].filter(Boolean).map((x) => x.toLowerCase().trim());
    return al.filter((x, i) => x.length >= 2 && al.indexOf(x) === i);
  }
  function parseQuick(text) {
    let t = ' ' + text.trim() + ' ';
    const r = { classId: '', due: null, dueTime: '', dueWhy: '', types: null, desc: '' };
    let best = null;
    S.periods.forEach((p) => classAliases(p).forEach((al) => {
      const re = new RegExp('\\s' + al.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[\\s:,])', 'i');
      const mm = re.exec(t);
      if (mm && (!best || mm.index < best.i || (mm.index === best.i && al.length > best.len))) best = { id: p.id, i: mm.index, len: al.length + 1 };
    }));
    if (best) { r.classId = best.id; t = t.slice(0, best.i) + ' ' + t.slice(best.i + best.len); }
    const tm = /\s(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)(?=\s)/i.exec(t) || /\sat\s+(\d{1,2}):(\d{2})()(?=\s)/i.exec(t);
    if (tm) { let h = +tm[1] % 12; if ((tm[3] || '').toLowerCase() === 'pm') h += 12; if (!tm[3] && h < 7) h += 12; r.dueTime = pad(h) + ':' + (tm[2] || '00'); t = t.replace(tm[0], ' '); }
    const dm = /\s(?:due\s+)?(today|tonight|tomorrow|tmrw|tmr|next class|mon(?:day)?|tues?(?:day)?|wed(?:nesday)?|thu(?:rs?)?(?:day)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?|(\d{1,2})\/(\d{1,2}))(?=\s)/i.exec(t);
    if (dm) {
      const w = dm[1].toLowerCase(), td = today();
      if (w === 'today' || w === 'tonight') r.due = td;
      else if (w === 'tomorrow' || w === 'tmrw' || w === 'tmr') r.due = addDays(td, 1);
      else if (w === 'next class') { r.due = r.classId ? nextClassDate(r.classId) : null; r.dueWhy = 'next class'; }
      else if (dm[2]) { const y = new Date().getFullYear(); let d = y + '-' + pad(+dm[2]) + '-' + pad(+dm[3]); if (d < addDays(td, -60)) d = (y + 1) + d.slice(4); r.due = d; }
      else { const k = w.slice(0, w.startsWith('thu') ? (w.startsWith('thurs') ? 5 : w.startsWith('thur') ? 4 : 3) : w.startsWith('tues') ? 4 : 3); const want = WD[k]; let d = addDays(td, 1); for (let i = 0; i < 7 && pd(d).getDay() !== want; i++) d = addDays(d, 1); r.due = d; }
      t = t.replace(dm[0], ' ');
    } else if (r.classId) { r.due = nextClassDate(r.classId); r.dueWhy = 'next class'; }
    if (/\b(study|studying)\b/i.test(t)) r.types = ['study'];
    else if (/\bproject\b/i.test(t)) r.types = ['project'];
    else if (/\bretake\b/i.test(t)) r.types = ['retake'];
    r.desc = t.replace(/\s+/g, ' ').replace(/^[\s:,-]+|[\s:,-]+$/g, '').trim();
    if (r.desc) r.desc = r.desc[0].toUpperCase() + r.desc.slice(1);
    return r;
  }
  function quickPreview(text) {
    if (!text.trim()) return '<span class="muted">Start with the class, then what to do. Add a day like <b>fri</b> or <b>tomorrow</b>.</span>';
    const q = parseQuick(text);
    return (q.classId ? classPill(q.classId) : '<span class="pill h-gray">No class</span>') + ' <b>' + esc(q.desc || '…') + '</b> <span class="muted">· ' + (q.due ? 'due ' + esc(fmtShort(q.due)) + (q.dueTime ? ' ' + fmtTime(q.dueTime) : '') + (q.dueWhy ? ' (' + q.dueWhy + ')' : '') : 'no due date') + '</span>';
  }
  function quickAdd() {
    if (!S.periods.length) return '';
    return '<form class="quick" data-form="quick" autocomplete="off"><span class="qi">' + I.bolt + '</span><input name="q" data-qa enterkeyhint="done" placeholder="Quick add: alg 5.4 pg 280 #1-15 fri" aria-label="Quick add an assignment" value="' + esc(ui.qaText || '') + '"><button class="btn sm primary" type="submit">' + I.plus + 'Add</button></form>' +
      '<div class="quick-pv" id="qa-pv"' + (ui.qaText ? '' : ' hidden') + '>' + quickPreview(ui.qaText || '') + '</div>';
  }
  function doQuickAdd(text) {
    const q = parseQuick(text);
    if (!q.desc) { toast('Type what the assignment is, too.'); return false; }
    const maxOrder = S.assignments.reduce((x, a) => Math.max(x, a.order), 0);
    const pr = presetsFor(q.classId)[0];
    const types = q.types || (pr && pr.types.length ? pr.types.slice() : ['homework']);
    const a = { id: uid(), order: maxOrder + 1, classId: q.classId, description: q.desc, presetId: null, fields: {}, types, progress: 'todo', turnedIn: types.includes('study') ? 'na' : 'no',
      assigned: today(), due: q.due, dueTime: q.due ? q.dueTime : '', eventId: null, notes: '', subtasks: [], photos: [], createdAt: Date.now() };
    S.assignments.push(a); if (q.classId) S.settings.lastClass = q.classId;
    ui.qaText = '';
    commit();
    toast('Added: ' + a.description + (a.due ? ' · due ' + fmtShort(a.due) : ''), () => { S.assignments = S.assignments.filter((x) => x.id !== a.id); commit(); });
    const inp = $('[data-qa]'); if (inp) inp.focus();
    return true;
  }

  // ---------- Before class ----------
  function beforeClass() {
    if (!S.periods.length) return '';
    const t = today();
    let d = t;
    const late = new Date().getHours() >= 15;
    if (!isSchoolDay(t) || late) d = nextSchoolDay(t);
    const dt = dayType(d);
    const ps = sortedPeriods().filter((p) => !isAB() || p.day === 'every' || p.day === dt);
    if (!ps.length) return '';
    const label = d === t ? "Today's classes" : d === addDays(t, 1) ? "Tomorrow's classes" : DOWL[pd(d).getDay()] + "'s classes";
    const rows = ps.map((p) => {
      const due = S.assignments.filter((a) => a.classId === p.id && a.due && a.due <= d && a.turnedIn === 'no' && a.progress !== 'tracking' && !a.archived && (a.due === d || isLate(a))).sort(byOrder);
      const evs = eventsOn(d).filter((e) => e.classId === p.id);
      const items = evs.map((e) => '<div class="bc-it ev clickable" data-a="editevent" data-id="' + e.id + '"><span class="ico">' + evIcon(e.type) + '</span>' + esc(e.title) + '</div>').concat(due.map((a) => '<div class="bc-it"><span class="bc-t clickable" data-a="edit" data-id="' + a.id + '">' + esc(a.description) + (a.due < d ? ' <span class="due late">' + dueText(a) + '</span>' : '') + '</span>' +
        (a.progress === 'done' ? '<button class="btn sm" data-a="turnin" data-id="' + a.id + '">' + I.send + 'Turn in</button>' : '<button class="btn sm ghost" data-a="setprog" data-id="' + a.id + '" data-v="done">' + I.check + 'Done</button>') + '</div>'));
      return items.length ? '<div class="bc-row"><div class="bc-c">' + classPill(p.id) + '<span class="bc-n">' + esc(p.short || p.name) + '</span></div><div class="bc-items">' + items.join('') + '</div></div>' : { free: p };
    });
    const free = rows.filter((x) => typeof x !== 'string').map((x) => x.free);
    rows.splice(0, rows.length, ...rows.filter((x) => typeof x === 'string'));
    if (free.length) rows.push('<div class="bc-free">' + I.check + '<span>' + (rows.length ? 'Nothing due in ' : 'Nothing due in any class: ') + free.map((p) => esc(p.short || p.name)).join(', ') + '</span></div>');
    return '<section class="card bc">' + cardHead('book', label + (dt ? ' <span class="pill ' + dayCls(dt) + '">' + dayName(dt) + '</span>' : ''), '<a href="#/calendar" data-a="calgo" data-v="' + d + '">' + esc(fmtShort(d)) + '</a>') + rows.join('') + '</section>';
  }

  // ---------- Calendar ----------
  function calItems(d) {
    const evs = eventsOn(d);
    const due = S.assignments.filter((a) => a.due === d && a.progress !== 'tracking' && !a.archived).sort((a, b) => (a.turnedIn === 'yes') - (b.turnedIn === 'yes') || byOrder(a, b));
    return { evs, due };
  }
  function pageCalendar() {
    const t = today();
    if (!ui.calMonth) ui.calMonth = t.slice(0, 8) + '01';
    if (!ui.calSel) ui.calSel = t;
    const first = ui.calMonth, fd = pd(first);
    const start = addDays(first, -fd.getDay());
    const lastDay = new Date(fd.getFullYear(), fd.getMonth() + 1, 0).getDate();
    const weeks = Math.ceil((fd.getDay() + lastDay) / 7);
    const phone = window.innerWidth <= 760;
    const maxIt = phone ? 2 : 4;
    let cells = '';
    for (let i = 0; i < weeks * 7; i++) {
      const d = addDays(start, i), dd = pd(d);
      const out = dd.getMonth() !== fd.getMonth();
      const dt = dayType(d);
      const { evs, due } = calItems(d);
      const items = evs.map((e) => '<span class="ci ev' + (e.type === 'No school' ? ' off' : '') + '">' + esc(e.title) + '</span>')
        .concat(due.map((a) => { const p = period(a.classId); return '<span class="ci' + (a.turnedIn === 'yes' || (a.progress === 'done' && a.turnedIn === 'na') ? ' done' : isLate(a) ? ' late' : '') + '" style="--ch:var(--h-' + (p ? classHue(p) : 'gray') + '-fg)">' + esc(phone && p ? (p.short || p.name) : a.description) + '</span>'; }));
      const more = items.length > maxIt ? '<span class="ci-more">+' + (items.length - maxIt) + '</span>' : '';
      const num = '<span class="cnw"><span class="cn' + (dt ? ' ' + dayCls(dt) : '') + '">' + dd.getDate() + '</span>' + (dt && !phone ? '<span class="cdn" style="color:var(--h-' + dayHue(dt) + '-fg)">' + esc(dayName(dt)) + '</span>' : '') + '</span>';
      cells += '<button type="button" class="cc' + (out ? ' out' : '') + (d === t ? ' today' : '') + (d === ui.calSel ? ' sel' : '') + (!isSchoolDay(d) ? ' noschool' : '') + (isHalfDay(d) ? ' half' : '') + '" data-a="calday" data-v="' + d + '" aria-label="' + esc(fmtLong(d)) + (dt ? ', ' + dayName(dt) + ' day' : '') + ', ' + (evs.length + due.length) + ' items">' + num + '<span class="cis">' + items.slice(0, maxIt).join('') + more + '</span></button>';
    }
    const legend = isAB() ? '<div class="cal-legend"><span><i class="cn ' + dayCls('red') + '">&nbsp;</i>' + esc(dayName('red')) + ' day</span><span><i class="cn ' + dayCls('black') + '">&nbsp;</i>' + esc(dayName('black')) + ' day</span></div>' : '';
    const sel = ui.calSel, sdt = dayType(sel), si = calItems(sel);
    const panel = '<section class="card cal-day"><h2><span class="h2l">' + esc(fmtLong(sel)) + '</span>' + (sel !== t ? '<button class="linkish" data-a="caltoday">Today</button>' : '') + '</h2>' +
      '<div class="cal-badges">' + (dayBadge(sel) || '<span class="muted small">' + (isWeekend(sel) ? 'Weekend' : 'School day') + '</span>') + '</div>' +
      (si.evs.map(eventRow).join('') + si.due.map((a) => taskRow(a, isReady(a) ? '<button class="btn sm" data-a="turnin" data-id="' + a.id + '">' + I.send + 'Turn in</button>' : '<span class="due ' + dueClass(a) + '">' + (a.turnedIn === 'yes' ? 'Turned in' : a.dueTime ? fmtTime(a.dueTime) : progOf(a.progress).n) + '</span>')).join('') || '<div class="empty">Nothing on this day.</div>') +
      '<div class="chips" style="margin-top:4px"><button class="chip" data-a="caladd" data-v="' + sel + '">' + I.plus + 'Assignment due</button><button class="chip" data-a="calevent" data-v="' + sel + '">' + I.cal + 'Event</button></div></section>';
    return '<header class="head cal-head"><div><h1>' + MONL[fd.getMonth()] + ' <span class="muted" style="font-weight:500">' + fd.getFullYear() + '</span></h1>' + legend + '</div>' +
      '<div class="actions" style="display:flex"><button class="icon-btn" data-a="calmove" data-v="-1" aria-label="Previous month">' + I.chevL + '</button><button class="btn sm" data-a="caltoday">Today</button><button class="icon-btn" data-a="calmove" data-v="1" aria-label="Next month">' + I.chevR + '</button></div></header>' +
      '<div class="cal-wrap"><section class="card cal"><div class="cal-dow">' + DOW.map((x) => '<span>' + (phone ? x[0] : x) + '</span>').join('') + '</div><div class="cal-grid" style="grid-template-rows:repeat(' + weeks + ',1fr)">' + cells + '</div></section>' + panel + '</div>';
  }

  // ---------- Recurring ----------
  function spawnRepeats() {
    if (!S) return 0;
    const t = today(); let n = 0;
    S.assignments.slice().forEach((a) => {
      if (!a.repeat || a.spawned || !a.due) return;
      const finished = a.turnedIn === 'yes' || (a.progress === 'done' && a.turnedIn === 'na');
      if (!finished && a.due >= t) return;
      let next = a.due;
      for (let i = 0; i < 60; i++) { next = a.repeat === 'week' ? addDays(next, 7) : (nextClassDate(a.classId, next) || addDays(next, 1)); if (next >= t) break; }
      const maxOrder = S.assignments.reduce((x, b) => Math.max(x, b.order), 0);
      S.assignments.push({ id: uid(), order: maxOrder + 1, classId: a.classId, description: a.description, presetId: a.presetId || null, fields: Object.assign({}, a.fields || {}), types: a.types.slice(), progress: 'todo', turnedIn: a.turnedIn === 'na' ? 'na' : 'no',
        assigned: t, due: next, dueTime: a.dueTime || '', eventId: null, notes: a.notes || '', subtasks: (a.subtasks || []).map((x) => ({ id: uid(), title: x.title, done: false })), photos: [], repeat: a.repeat, createdAt: Date.now() });
      a.spawned = true; n++;
    });
    return n;
  }
  const repeatField = (m) => '<div class="field"><span class="lbl">Repeat</span><div class="chips sm">' + chip(!m.repeat, 'set', 'repeat', '', 'Never') + chip(m.repeat === 'week', 'set', 'repeat', 'week', I.repeat + 'Every week') + chip(m.repeat === 'class', 'set', 'repeat', 'class', I.repeat + 'Every class') + '</div>' + (m.repeat ? '<div class="help">When this one is done or its day passes, the next one is added for ' + (m.repeat === 'week' ? 'a week later' : 'the next time the class meets') + '.</div>' : '') + '</div>';

  // ---------- Reminders ----------
  const REM_CACHE = 'planner-rem';
  const remSupported = () => 'Notification' in window && 'serviceWorker' in navigator;
  async function remSent(key, set) {
    try {
      const c = await caches.open(REM_CACHE);
      const r = await c.match('/rem-sent.json'); const j = r ? await r.json() : {};
      if (set) { j[key] = Date.now(); Object.keys(j).forEach((k) => { if (Date.now() - j[k] > 7 * 864e5) delete j[k]; }); await c.put('/rem-sent.json', new Response(JSON.stringify(j))); }
      return !!j[key];
    } catch (e) { const k = 'planner:remsent:' + key; if (set) localStorage.setItem(k, '1'); return !!localStorage.getItem(k); }
  }
  function remItems() {
    return S.assignments.filter((a) => a.due && a.turnedIn !== 'yes' && a.progress !== 'tracking' && !a.archived && !(a.progress === 'done' && a.turnedIn === 'na'))
      .map((a) => ({ id: a.id, d: a.due, t: a.dueTime || '', title: (period(a.classId) ? (period(a.classId).short || period(a.classId).name) + ': ' : '') + a.description }));
  }
  async function writeReminderSnapshot() {
    try {
      if (!S || !('caches' in window)) return;
      const r = S.settings.reminders;
      const c = await caches.open(REM_CACHE);
      await c.put('/rem.json', new Response(JSON.stringify({ user, night: r.night, nightAt: r.nightAt, atTime: r.atTime, items: r.night || r.atTime ? remItems() : [] })));
    } catch (e) {}
  }
  async function notify(title, body, tag) {
    try { const reg = await navigator.serviceWorker.ready; await reg.showNotification(title, { body, tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' }); }
    catch (e) { try { new Notification(title, { body, tag }); } catch (x) {} }
  }
  async function checkReminders() {
    if (!S || !remSupported() || Notification.permission !== 'granted') return;
    const r = S.settings.reminders, t = today(), now = nowHM();
    if (r.night && now >= r.nightAt) {
      const key = user + ':night:' + t;
      if (!(await remSent(key))) {
        const tm = addDays(t, 1), items = remItems().filter((x) => x.d === tm);
        await remSent(key, true);
        if (items.length) notify(items.length === 1 ? 'Due tomorrow' : items.length + ' things due tomorrow', items.slice(0, 5).map((x) => x.title).join('\n') + (items.length > 5 ? '\n+' + (items.length - 5) + ' more' : ''), 'night-' + t);
      }
    }
    if (r.atTime) {
      for (const x of remItems().filter((y) => y.d === t && y.t)) {
        const [h, mi] = x.t.split(':').map(Number); const mins = h * 60 + mi - 30; const at = pad(Math.floor(mins / 60)) + ':' + pad(mins % 60);
        if (now >= at && now <= x.t) { const key = user + ':at:' + x.id + ':' + t; if (!(await remSent(key))) { await remSent(key, true); notify('Due at ' + fmtTime(x.t), x.title, 'at-' + x.id); } }
      }
    }
  }
  async function enableReminders(kind) {
    const r = S.settings.reminders;
    if (r[kind]) { r[kind] = false; commit(); return; }
    if (!remSupported()) { toast(/iPhone|iPad/.test(navigator.userAgent) ? 'On iPhone, add the app to your Home Screen first (Share, then Add to Home Screen).' : 'This browser can\'t show notifications.'); return; }
    let perm = Notification.permission;
    if (perm === 'default') perm = await Notification.requestPermission();
    if (perm !== 'granted') { toast('Notifications are blocked. Allow them for this site in your browser settings.'); return; }
    r[kind] = true; commit();
    try { const reg = await navigator.serviceWorker.ready; if (reg.periodicSync) await reg.periodicSync.register('planner-rem', { minInterval: 60 * 60 * 1000 }); } catch (e) {}
    toast(kind === 'night' ? 'You\'ll get a reminder at ' + fmtTime(r.nightAt) + ' about work due the next day.' : 'You\'ll get a reminder 30 minutes before a due time.');
  }
  setInterval(checkReminders, 30000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkReminders(); });
  function remCard() {
    const r = S.settings.reminders;
    const perm = remSupported() ? Notification.permission : 'unsupported';
    const sw = (k, label) => '<button type="button" class="switch-row" data-a="remtoggle" data-v="' + k + '" role="switch" aria-checked="' + !!r[k] + '"><span class="switch ' + (r[k] ? 'on' : '') + '"><span></span></span>' + label + '</button>';
    return '<section class="card">' + cardHead('bell', 'Reminders') +
      '<div class="toggles">' + sw('night', 'The night before something is due') + (r.night ? '<label class="field inline" style="margin-left:52px"><span class="lbl">At</span><input type="time" class="inp" data-a2="remat" value="' + esc(r.nightAt) + '"></label>' : '') + sw('atTime', '30 minutes before a due time') + '</div>' +
      '<div class="help">' + (perm === 'denied' ? 'Notifications are blocked for this site. Allow them in your browser settings.' : perm === 'unsupported' ? 'This browser can\'t show notifications.' + (/iPhone|iPad/.test(navigator.userAgent) ? ' On iPhone, add the app to your Home Screen first.' : '') : 'Reminders show while the app is open or was opened recently. Your phone may delay them when it hasn\'t been used for a while.') + '</div>' +
      ((r.night || r.atTime) && perm === 'granted' ? '<button class="chip" style="align-self:flex-start" data-a="remtest">' + I.bell + 'Send a test</button>' : '') + '</section>';
  }

  // ---------- Archive ----------
  const isFinished = (a) => a.turnedIn === 'yes' || (a.progress === 'done' && a.turnedIn === 'na') || a.progress === 'tracking';
  const archCandidates = (before) => S.assignments.filter((a) => !a.archived && isFinished(a) && (a.due || a.assigned || '0000') < before);
  function sheetArchive(m) {
    const n = archCandidates(m.before || today()).length, have = S.assignments.filter((a) => a.archived).length;
    return '<div class="sheet-head"><h2>Archive old work</h2><button class="icon-btn" data-a="close" aria-label="Close">' + I.x + '</button></div>' +
      '<div class="help">Hides finished and turned-in work so lists stay short. Nothing is deleted. See it any time in All work, then <b>Archived</b>.</div>' +
      '<label class="field"><span class="lbl">Archive work due before</span><input type="date" class="inp" data-m="before" data-live value="' + esc(m.before || today()) + '"></label>' +
      '<div class="preview"><div class="t">' + n + ' task' + (n === 1 ? '' : 's') + ' will be archived</div>' + (have ? '<div class="small muted">' + have + ' already archived</div>' : '') + '</div>' +
      '<div class="sheet-foot">' + (have ? '<button class="btn" data-a="unarchiveall">Unarchive all</button>' : '') + '<button class="btn primary" data-a="doarchive"' + (n ? '' : ' disabled') + '>' + I.archive + 'Archive</button></div>';
  }

  // ---------- Undo helper ----------
  function snapshotUndo(label) {
    const snap = JSON.stringify({ assignments: S.assignments, events: S.events, periods: S.periods, presets: S.presets });
    return () => { const o = JSON.parse(snap); Object.assign(S, o); commit(); toast('Undone: ' + label); };
  }


  // ---------- Ranks & admin ----------
  // Founder > Overseer > Admin > Mod > Member. Ranks live in a locked record ("zz-roles") nobody can sign in to.
  const DAY = 864e5, ROLES_DOC = 'zz-roles', FOUNDER = 'admin';
  const RANKS = [{ k: 0, n: 'Member', h: 'gray' }, { k: 1, n: 'Mod', h: 'teal' }, { k: 2, n: 'Admin', h: 'blue' }, { k: 3, n: 'Overseer', h: 'purple' }, { k: 4, n: 'Founder', h: 'orange' }];
  const RESERVED = [FOUNDER, 'kam', ROLES_DOC];
  const actor = () => (ui.returnTo ? ui.returnTo.name : user);
  function roleOf(name) {
    const r = Object.assign({ rank: 0, inv: false, over: false }, (ui.roles || {})[name] || {});
    if (name === FOUNDER) return { rank: 4, inv: true, over: true, hard: true };
    if (name === 'kam' && r.rank < 3) r.rank = 3;
    if (r.rank >= 4) { r.inv = true; r.over = true; }
    return r;
  }
  const rankOf = (name) => roleOf(name).rank;
  const rankPill = (k) => { const r = RANKS[k]; return k ? '<span class="pill h-' + r.h + '">' + r.n + '</span>' : ''; };
  function canLogin(act, t) {
    if (!t || t === act || t === ROLES_DOC) return false;
    const ar = rankOf(act), tr = rankOf(t);
    if (t === FOUNDER) return ar === 4;
    if (roleOf(t).over) return roleOf(act).over && ar >= 3 && ar >= tr;
    return ar >= 2 && tr < ar;
  }
  function canView(act, t, hasPin) {
    if (canLogin(act, t)) return true;
    if (!t || t === act || t === FOUNDER) return false;
    const ar = rankOf(act), tr = rankOf(t);
    return ar >= 1 && tr < ar && !roleOf(t).over && (ar >= 2 || !hasPin);
  }
  const canDelete = (act, t) => t !== act && t !== FOUNDER && rankOf(act) >= 2 && rankOf(t) < rankOf(act) && !roleOf(t).inv;
  const canSetRank = (act, t) => t !== act && t !== FOUNDER && rankOf(act) >= 3 && (rankOf(act) === 4 || rankOf(t) < rankOf(act));
  const ranksFor = (act, t) => RANKS.filter((r) => r.k <= (rankOf(act) === 4 ? 4 : 3) && !(t === 'kam' && r.k < 3));
  const canFlags = (act) => act === FOUNDER;
  async function loadRoles() {
    try { const rec = await P.store.load(ROLES_DOC); ui.roles = (rec && rec.data && rec.data.roles) || {}; } catch (e) { ui.roles = ui.roles || {}; }
    return ui.roles;
  }
  async function saveRole(name, patch) {
    const rec = (await P.store.load(ROLES_DOC)) || { pinHash: 'locked-' + uid() + uid(), data: { roles: {} } };
    rec.data = rec.data || {}; rec.data.roles = rec.data.roles || {};
    const cur = Object.assign({ rank: 0, inv: false, over: false }, rec.data.roles[name] || {}, patch);
    if (!cur.rank && !cur.inv && !cur.over) delete rec.data.roles[name]; else rec.data.roles[name] = cur;
    rec.updatedAt = Date.now();
    await P.store.save(ROLES_DOC, rec);
    ui.roles = rec.data.roles;
  }
  async function loadAdmin() {
    ui.adminList = 'loading';
    try {
      await loadRoles();
      const list = (await P.store.list()).filter((x) => x.name !== ROLES_DOC);
      for (const a of list.filter((x) => x.deletedAt && Date.now() - x.deletedAt > DAY)) { try { await P.store.remove(a.name); } catch (e) {} }
      ui.adminList = list.filter((x) => !(x.deletedAt && Date.now() - x.deletedAt > DAY)).sort((x, y) => rankOf(y.name) - rankOf(x.name) || y.updatedAt - x.updatedAt);
    } catch (e) { console.warn(e); ui.adminList = 'error'; }
    if (route() === 'admin') render();
  }
  const ago = (ms) => { if (!ms) return 'never'; const m = Math.round((Date.now() - ms) / 6e4); if (m < 1) return 'just now'; if (m < 60) return m + ' min ago'; const h = Math.round(m / 60); if (h < 24) return h + ' h ago'; return Math.round(h / 24) + ' days ago'; };
  function pageAdmin() {
    if (!ui.adminList) { loadAdmin(); }
    const L = ui.adminList, me = actor(), myRank = rankOf(me);
    const head = '<header class="head"><div><h1>Admin</h1><div class="muted small">You are ' + (myRank ? RANKS[myRank].n : 'a member') + '. ' + ({ 1: 'You can view accounts without a PIN.', 2: 'You can open, view and delete Mod and Member accounts.', 3: 'You can open, view and delete Admin and lower, and set ranks.', 4: 'You can do everything.' }[myRank] || '') + '</div></div><div class="actions" style="display:flex"><button class="btn" data-a="adminreload">' + I.undo + 'Refresh</button></div></header>';
    if (L === 'loading' || !L) return head + '<section class="card"><div class="empty">Loading accounts…</div></section>';
    if (L === 'error') return head + '<section class="card"><div class="empty">Could not load accounts.</div></section>';
    const live = L.filter((x) => !x.deletedAt), gone = L.filter((x) => x.deletedAt);
    const row = (x) => {
      const r = roleOf(x.name), n = esc(x.name);
      const badges = (x.name === me ? '<span class="pill h-green">you</span>' : '') + rankPill(r.rank) +
        (r.inv ? '<span class="adm-ic" title="Protected: can\'t be deleted" aria-label="Protected">' + I.lock + '</span>' : '') + (r.over ? '<span class="adm-ic over" title="Overarching" aria-label="Overarching">' + I.eye + '</span>' : '');
      return '<div class="row clickable adm-row" data-acct="' + n + '" data-pin="' + (x.hasPin ? 1 : 0) + '" data-a="acctmenu" data-v="' + n + '" role="button" tabindex="0" aria-label="' + n + ', actions"><span class="adm-av">' + n.slice(0, 1).toUpperCase() + '</span><div class="row-main"><div class="row-title adm-t">' + n + badges + '</div><div class="row-sub">' + (x.hasPin ? 'PIN: <span class="pin-dots">•••••</span>' : 'No PIN') + '</div></div>' + (canLogin(me, x.name) || canView(me, x.name, x.hasPin) || canSetRank(me, x.name) || canDelete(me, x.name) || (canFlags(me) && x.name !== FOUNDER) ? '<span class="adm-more" aria-hidden="true">' + I.more + '</span>' : '') + '</div>';
    };
    const grow = (x) => { const left = Math.max(0, DAY - (Date.now() - x.deletedAt)); const h = Math.floor(left / 36e5), mi = Math.floor((left % 36e5) / 6e4);
      return '<div class="row"><span style="color:var(--muted);display:inline-flex">' + I.archive + '</span><div class="row-main"><div class="row-title">' + esc(x.name) + '</div><div class="row-sub">Deleted ' + ago(x.deletedAt) + ' · gone for good in ' + h + ' h ' + mi + ' min</div></div>' + (myRank >= 2 ? '<button class="btn sm" data-a="adminrestore" data-v="' + esc(x.name) + '">' + I.undo + 'Restore</button>' : '') + '</div>'; };
    return head + '<section class="card list-card">' + cardHead('user', 'Accounts (' + live.length + ')') + '<div class="help" style="margin:-4px 0 4px">Tap or hold an account for options.</div>' + (live.map(row).join('') || '<div class="empty">No accounts.</div>') + '</section>' +
      '<section class="card list-card">' + cardHead('archive', 'Archive') + '<div class="help" style="margin:-4px 0 6px">Deleted accounts stay here for 1 day, then they are removed for good.</div>' + (gone.map(grow).join('') || '<div class="empty">Nothing in the archive.</div>') + '</section>' +
      '<section class="card"><details><summary style="cursor:pointer;font-weight:600">How ranks work</summary><div class="help" style="margin-top:8px;line-height:1.6">' +
      '<b>Founder</b>: everything an Overseer can do. Always protected and overarching. Can make other Founders. The "admin" account is always Founder.<br>' +
      '<b>Overseer</b>: open, view and delete Admin and lower. Set anyone below them to Overseer, Admin, Mod or Member.<br>' +
      '<b>Admin</b>: open, view and delete Mod and Member accounts.<br><b>Mod</b>: view Member accounts that have no PIN.<br>' +
      '<b>Protected</b>: can\'t be deleted. <b>Overarching</b>: only overarching Overseers or Founders can open it. Only the admin account can set these.</div></details></section>';
  }
  function sheetAdminManage(m) {
    const me = actor(), r = roleOf(m.name);
    return '<div class="sheet-head"><h2>' + esc(m.name) + '</h2><button class="icon-btn" data-a="close" aria-label="Close">' + I.x + '</button></div>' +
      (canSetRank(me, m.name) ? '<div class="field"><span class="lbl">Rank</span><div class="chips">' + ranksFor(me, m.name).map((x) => chip(String(m.rank) === String(x.k), 'set', 'rank', String(x.k), x.n)).join('') + '</div>' + (m.name === 'kam' ? '<div class="help">kam is always at least Overseer.</div>' : '') + '</div>' : '<div class="help">Current rank: ' + RANKS[r.rank].n + '</div>') +
      (canFlags(me) ? '<div class="toggles">' +
        '<button type="button" class="switch-row" data-a="set" data-k="inv" data-v="' + (m.inv ? '' : '1') + '" role="switch" aria-checked="' + !!m.inv + '"' + (+m.rank >= 4 ? ' disabled' : '') + '><span class="switch ' + (m.inv || +m.rank >= 4 ? 'on' : '') + '"><span></span></span>Protected (can\'t be deleted)</button>' +
        '<button type="button" class="switch-row" data-a="set" data-k="over" data-v="' + (m.over ? '' : '1') + '" role="switch" aria-checked="' + !!m.over + '"' + (+m.rank >= 4 ? ' disabled' : '') + '><span class="switch ' + (m.over || +m.rank >= 4 ? 'on' : '') + '"><span></span></span>Overarching (only overarching Overseers can open it)</button></div>' + (+m.rank >= 4 ? '<div class="help">Founders are always protected and overarching.</div>' : '') : '') +
      '<div class="sheet-foot"><button class="btn" data-a="close">Cancel</button><button class="btn primary" data-a="adminsaverole">' + I.save + 'Save</button></div>';
  }
  function sheetAdminDel(m) {
    const left = Math.max(0, Math.ceil((m.until - Date.now()) / 1000));
    const ok = (m.typed || '').trim().toLowerCase() === m.name && left === 0;
    return '<div class="sheet-head"><h2>Delete "' + esc(m.name) + '"?</h2><button class="icon-btn" data-a="close" aria-label="Close">' + I.x + '</button></div>' +
      '<div class="banner" style="border-color:var(--danger)">' + I.alert + '<div style="flex:1">Are you sure? The account moves to the Admin archive. After 1 day it and all its work are gone for good.</div></div>' +
      '<label class="field"><span class="lbl">Type <b style="text-transform:none">' + esc(m.name) + '</b> to confirm</span><input class="inp" data-m="typed" data-adel value="' + esc(m.typed || '') + '" autocomplete="off" autocapitalize="off" data-focus></label>' +
      '<div class="sheet-foot"><button class="btn" data-a="close">Cancel</button><button class="btn danger" id="adel-btn" data-a="admindelgo"' + (ok ? '' : ' disabled') + '>' + I.trash + (left ? 'Wait ' + left + 's' : 'Delete') + '</button></div>';
  }
  function adelTick() {
    const m = ui.sheet, btn = $('#adel-btn'); if (!m || m.kind !== 'admindel' || !btn) return;
    const left = Math.max(0, Math.ceil((m.until - Date.now()) / 1000)), ok = (m.typed || '').trim().toLowerCase() === m.name && left === 0;
    btn.disabled = !ok; btn.innerHTML = I.trash + (left ? 'Wait ' + left + 's' : 'Delete');
  }
  setInterval(adelTick, 250);
  async function adminSetDeleted(name, when) {
    const rec = await P.store.load(name); if (!rec) return false;
    if (when) rec.data.deletedAt = when; else delete rec.data.deletedAt;
    rec.updatedAt = Date.now();
    await P.store.save(name, rec); return true;
  }
  async function enterAccount(name, viewOnly) {
    const rec = await P.store.load(name); if (!rec) { toast('Could not open ' + name); return; }
    ui.adminList = null;
    if (!viewOnly && rankOf(actor()) === 4 && rankOf(name) === 4) { await save(); location.hash = '#/dashboard'; startSession(name, rec.pinHash, rec.data); return; }
    if (!ui.returnTo) { await save(); ui.returnTo = { name: user, pinHash }; }
    ui.viewOnly = !!viewOnly;
    location.hash = '#/dashboard';
    startSession(name, rec.pinHash, rec.data, { temp: true });
  }
  async function backToMe() {
    const r = ui.returnTo; if (!r) return;
    ui.returnTo = null; ui.viewOnly = false;
    const rec = await P.store.load(r.name);
    if (!rec) { location.reload(); return; }
    location.hash = '#/more';
    startSession(r.name, rec.pinHash, rec.data);
  }
  const asBanner = () => ui.returnTo ? '<div class="as-banner">' + (ui.viewOnly ? I.eye : I.user) + '<span>' + (ui.viewOnly ? 'Viewing <b>' + esc(user) + '</b> (read only, changes aren\'t saved)' : 'Signed in as <b>' + esc(user) + '</b>') + '</span><button class="btn sm" data-a="backtome">' + I.arrowL + 'Back to ' + esc(ui.returnTo.name) + '</button></div>' : '';


  // ---------- Hold menus for classes, presets, events ----------
  function openHoldMenu(spec, x, y) {
    ui.menu = { kind: 'hctx', target: spec, rect: { left: x, right: x, top: y, bottom: y } };
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
    renderMenu();
  }
  function holdModel(spec) {
    const [kind, id] = spec.split(':');
    const it = (v, icon, label, cls) => ({ v, label: '<span class="ctx-i ' + (cls || '') + '">' + I[icon] + esc(label) + '</span>', plain: true });
    const sep = { sep: true };
    if (kind === 'class') { const c = period(id); if (!c) return { items: [] };
      return { head: c.name, items: [it('h-add', 'plus', 'Add assignment'), it('h-work', 'list', 'See its work'), sep, it('h-edit', 'pencil', 'Edit class'), it('h-dup', 'plus', 'Duplicate', 'blue'), it('h-del', 'trash', 'Delete', 'danger')] }; }
    if (kind === 'preset') { const pr = preset(id); if (!pr) return { items: [] };
      return { head: pr.name, items: [it('h-use', 'plus', 'Add with this preset'), it('h-edit', 'pencil', 'Edit preset'), sep, it('h-dup', 'plus', 'Duplicate', 'blue'), it('h-del', 'trash', 'Delete', 'danger')] }; }
    if (kind === 'event') { const ev = event(id); if (!ev) return { items: [] };
      return { head: ev.title, items: [it('h-prep', 'plus', 'Add prep task'), it('h-edit', 'pencil', 'Edit event'), sep, it('h-dup', 'plus', 'Duplicate', 'blue'), it('h-del', 'trash', 'Delete', 'danger')] }; }
    return { items: [] };
  }
  function holdAction(spec, v) {
    const [kind, id] = spec.split(':');
    const click = (a, extra) => { const b = document.createElement('button'); b.dataset.a = a; b.dataset.id = id; Object.assign(b.dataset, extra || {}); b.style.display = 'none'; document.body.appendChild(b); b.click(); b.remove(); };
    if (kind === 'class') {
      const c = period(id); if (!c) return;
      if (v === 'h-add') openSheet(newAdd(id));
      if (v === 'h-work') click('filterclass');
      if (v === 'h-edit') click('editperiod');
      if (v === 'h-dup') { const u = snapshotUndo('duplicate'); const n = Object.assign({}, c, { id: uid(), name: c.name + ' (copy)' }); S.periods.push(n); commit(); toast('Duplicated ' + c.name, u); }
      if (v === 'h-del') { const n = S.assignments.filter((x) => x.classId === id).length; const u = snapshotUndo('delete'); S.periods = S.periods.filter((x) => x.id !== id); commit(); toast('Deleted ' + c.name + (n ? '. Its ' + n + ' tasks now show "No class".' : ''), u); }
    }
    if (kind === 'preset') {
      const pr = preset(id); if (!pr) return;
      if (v === 'h-use') { const m = newAdd(pr.classIds[0]); pickPreset(m, id); m.presetTouched = true; openSheet(m); }
      if (v === 'h-edit') click('editpreset');
      if (v === 'h-dup') { const u = snapshotUndo('duplicate'); const n = JSON.parse(JSON.stringify(pr)); n.id = uid(); n.name = pr.name + ' (copy)'; S.presets.push(n); commit(); toast('Duplicated ' + pr.name, u); }
      if (v === 'h-del') { const u = snapshotUndo('delete'); S.presets = S.presets.filter((x) => x.id !== id); commit(); toast('Deleted preset ' + pr.name, u); }
    }
    if (kind === 'event') {
      const ev = event(id); if (!ev) return;
      if (v === 'h-prep') { ui.sheet = { kind: 'event', id }; click('addprep'); }
      if (v === 'h-edit') click('editevent');
      if (v === 'h-dup') { const u = snapshotUndo('duplicate'); const n = Object.assign({}, ev, { id: uid(), title: ev.title + ' (copy)' }); S.events.push(n); commit(); toast('Duplicated ' + ev.title, u); }
      if (v === 'h-del') { const u = snapshotUndo('delete'); S.events = S.events.filter((x) => x.id !== id); S.assignments.forEach((x) => { if (x.eventId === id) x.eventId = null; }); commit(); toast('Deleted ' + ev.title, u); }
    }
  }

  // ---------- Quick notes on tasks ----------
  const lastNote = (a) => (a.log && a.log.length ? a.log[a.log.length - 1] : null);
  const fmtWhen = (ms) => { const d = new Date(ms); return MON[d.getMonth()] + ' ' + d.getDate() + ', ' + fmtTime(pad(d.getHours()) + ':' + pad(d.getMinutes())); };
  function noteList(m, editable) {
    const log = m.log || [];
    return log.slice().reverse().map((n) => '<div class="note"><div class="note-t">' + esc(n.text) + '</div><div class="note-m">' + esc(fmtWhen(n.at)) + (editable ? ' · <button class="linkish" data-a="delnote" data-v="' + n.id + '">Remove</button>' : '') + '</div></div>').join('');
  }
  function sheetNote(m) {
    const t = S.assignments.find((x) => x.id === m.id);
    return '<div class="sheet-head"><h2>Note</h2><button class="icon-btn" data-a="close" aria-label="Close">' + I.x + '</button></div>' +
      '<div class="help">' + esc(t ? t.description : '') + '</div>' +
      '<label class="field"><span class="lbl">What did the teacher say?</span><textarea class="inp" data-m="draft" data-focus placeholder="Only #1-10 are required. Due after the break.">' + esc(m.draft || '') + '</textarea></label>' +
      (t && t.log && t.log.length ? '<div class="field"><span class="lbl">Earlier notes</span><div class="notes">' + noteList(t, true) + '</div></div>' : '') +
      '<div class="sheet-foot"><button class="btn" data-a="close">Cancel</button><button class="btn primary" data-a="savenote">' + I.save + 'Save note</button></div>';
  }


  // ---------- Celebrations ----------
  function celebrate(kind) {
    const u = U();
    if (u.celebrate === false || u.reduceMotion || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    const x = ui.tapX || innerWidth / 2, y = ui.tapY || innerHeight / 2;
    if (kind === 'done') confetti(x, y, 90);
    else { paperPlane(x, y); confetti(x, y, 40); }
  }
  function confetti(x0, y0, count) {
    const cv = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1);
    cv.className = 'fx-canvas'; cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    document.body.appendChild(cv);
    const cx = cv.getContext('2d'); cx.scale(dpr, dpr);
    const cs = getComputedStyle(document.documentElement);
    const cols = [cs.getPropertyValue('--accent').trim() || '#7aa2f7', '#ff6b6b', '#ffd93d', '#6bcB77', '#4d96ff', '#c77dff', '#ff9f43'];
    const ps = Array.from({ length: count }, () => { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 6 + Math.random() * 8;
      return { x: x0, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 5 + Math.random() * 5, h: 7 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[(Math.random() * cols.length) | 0], round: Math.random() < 0.25 }; });
    const t0 = performance.now();
    (function frame(t) {
      const el = t - t0; cx.clearRect(0, 0, innerWidth, innerHeight);
      ps.forEach((q) => { q.vy += 0.28; q.vx *= 0.985; q.vy *= 0.985; q.x += q.vx; q.y += q.vy; q.r += q.vr;
        cx.save(); cx.globalAlpha = Math.max(0, 1 - Math.max(0, el - 1200) / 600); cx.translate(q.x, q.y); cx.rotate(q.r); cx.fillStyle = q.c;
        if (q.round) { cx.beginPath(); cx.arc(0, 0, q.w / 2, 0, 7); cx.fill(); } else cx.fillRect(-q.w / 2, -q.h / 2 * Math.abs(Math.cos(q.r * 2)), q.w, q.h * Math.abs(Math.cos(q.r * 2)) + 1);
        cx.restore(); });
      if (el < 1800) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }
  function paperPlane(x0, y0) {
    const wrap = document.createElement('div'); wrap.className = 'fx-plane-wrap';
    const tx = innerWidth + 80 - x0, ty = -y0 - 80;
    const path = 'M ' + x0 + ' ' + y0 + ' C ' + (x0 + tx * 0.2) + ' ' + (y0 + 60) + ', ' + (x0 + tx * 0.55) + ' ' + (y0 + ty * 0.25) + ', ' + (x0 + tx) + ' ' + (y0 + ty);
    wrap.innerHTML = '<svg class="fx-trail" width="100%" height="100%"><path d="' + path + '" pathLength="1"/></svg>' +
      '<div class="fx-plane" style="offset-path: path(\'' + path + '\')"><svg width="34" height="34" viewBox="0 0 24 24"><path d="M2 11.5 21.5 3l-6.5 18-4-7.5z" fill="var(--accent)"/><path d="M11 13.5 21.5 3" stroke="var(--on-accent, #fff)" stroke-width="1.2" fill="none"/><path d="M11 13.5v5l2.6-2.8" fill="color-mix(in srgb, var(--accent) 70%, #000)"/></svg></div>' +
      '<div class="fx-stamp" style="left:' + Math.min(Math.max(x0, 90), innerWidth - 90) + 'px;top:' + Math.max(y0 - 50, 60) + 'px">' + I.send + 'Turned in!</div>';
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 1700);
  }

  // ---------- Layout ----------
  const MAIN_ROUTES = [['dashboard', 'Dashboard', 'home'], ['calendar', 'Calendar', 'month'], ['timeline', 'Timeline', 'timeline'], ['work', 'All work', 'list'], ['classes', 'Classes', 'book'], ['settings', 'Settings', 'gear']];
  function sideClasses() {
    const t = dayType(today());
    const grp = (label, ps, isToday) => !ps.length ? '' : '<div class="nav-head"><span>' + label + '</span>' + (isToday ? '<span style="color:var(--accent)">Today</span>' : '') + '</div>' +
      ps.map((p) => '<a class="nav" href="#/work" data-a="filterclass" data-id="' + p.id + '">' + (U().classLabel === 'name' ? '<span class="cdot" style="background:var(--h-' + classHue(p) + '-fg)"></span>' : classPill(p.id)) + esc(p.name) + '</a>').join('');
    if (!isAB()) return grp('Classes', sortedPeriods(), false);
    return grp(dayName('red') + ' day', sortedPeriods().filter((p) => p.day === 'red'), t === 'red') + grp(dayName('black') + ' day', sortedPeriods().filter((p) => p.day === 'black'), t === 'black') + grp('Every day', sortedPeriods().filter((p) => p.day === 'every'), false);
  }
  function shell(content) {
    const r = route();
    const bottomOn = (k) => (k === 'more' ? ['classes', 'presets', 'settings', 'more', 'admin'].includes(r) : k === 'timeline' ? (r === 'timeline' || r === 'events') : r === k) ? 'on' : '';
    return '<div class="app">' +
      '<nav class="side" aria-label="Main">' +
      '<div class="brand"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>Planner</div>' +
      MAIN_ROUTES.map(([k, n, ic]) => '<a class="nav ' + (r === k || (k === 'timeline' && r === 'events') || (k === 'classes' && r === 'presets') ? 'on' : '') + '" href="#/' + k + '"><span class="ico">' + I[ic] + '</span>' + n + '</a>').join('') +
      sideClasses() +
      '<div class="side-foot">Signed in as <b style="color:var(--text)">' + esc(user) + '</b><br>' + (P.store.mode === 'firebase' ? 'Synced across devices' : 'Saved on this device') + '</div>' +
      '</nav>' +
      '<main class="main" id="main">' + asBanner() + content + '</main>' +
      '<button class="fab" data-a="add" aria-label="Add assignment">' + I.plusBig + '</button>' +
      '<nav class="bottom" aria-label="Main">' +
      [['dashboard', 'Home', 'home'], ['calendar', 'Calendar', 'month'], ['timeline', 'Timeline', 'timeline'], ['work', 'All work', 'list'], ['more', 'More', 'more']].map(([k, n, ic]) => '<a href="#/' + k + '" class="' + bottomOn(k) + '">' + I[ic] + n + '</a>').join('') +
      '</nav></div>';
  }

  // ---------- Pages ----------
  function pageDashboard() {
    const t = today(), dt = dayType(t), school = isSchoolDay(t);
    const as = S.assignments;
    const late = as.filter(isLate).sort((a, b) => a.due.localeCompare(b.due));
    const soon = as.filter((a) => a.due && a.due >= t && diff(t, a.due) <= 7 && a.turnedIn !== 'yes' && a.progress !== 'tracking' && !(a.progress === 'done' && a.turnedIn === 'na'))
      .sort((a, b) => a.due.localeCompare(b.due) || byOrder(a, b));
    const queue = as.filter((a) => a.progress === 'doing' || a.progress === 'next').sort((a, b) => (a.progress === b.progress ? byOrder(a, b) : a.progress === 'doing' ? -1 : 1));
    const ready = as.filter(isReady).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
    const waiting = as.filter((a) => a.progress === 'waiting').sort(byOrder);
    const evs = S.events.filter((e) => !e.date || e.date >= t).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999')).slice(0, 5);

    let title = 'Today';
    if (dt) title = dayName(dt) + ' day';
    else if (!school) title = isNoSchool(t) ? 'No school' : 'Weekend';
    let badges = '';
    if (dt) badges = '<span class="pill ' + dayCls(dt) + '" style="font-size:13px">' + sortedPeriods().filter((p) => p.day === dt || p.day === 'every').map((p) => esc(p.code)).join(' · ') + '</span>';
    if (isHalfDay(t)) badges += ' <span class="pill h-orange" style="font-size:13px">Half day</span>';
    if (!school && isAB()) { const nd = nextSchoolDay(t), ndt = dayType(nd); if (ndt) badges += ' <span class="pill ' + dayCls(ndt) + '" style="font-size:13px">' + esc(fmtShort(nd)) + ' is ' + dayName(ndt) + '</span>'; }
    const swap = dt ? '<button class="linkish" data-a="swapday" data-v="' + t + '">Not ' + art(dayName(dt)) + ' ' + dayName(dt) + ' day? Switch today</button>' : '';

    let banner = '';
    const need = needDayInfo();
    if (!S.periods.length) banner = '<div class="banner">' + I.sparkle + '<div style="flex:1;min-width:200px"><b>Start by adding your classes.</b><div class="small muted">Add each period and which day it meets. Then pick your schedule in Settings.</div></div><a class="btn sm primary" href="#/classes">Add classes</a></div>';
    else if (need) banner = '<div class="banner">' + I.cal + '<div style="flex:1;min-width:200px"><b>Is ' + esc(need.date === t ? 'today' : fmtMed(need.date)) + ' ' + art(dayName('red')) + ' ' + dayName('red') + ' or ' + dayName('black') + ' day?</b><div class="small muted">' + (need.kind === 'alt' ? 'Wednesdays switch every week. Answer once and the app keeps track.' : 'Answer once and the app works out every other day.') + '</div></div>' +
      '<button class="btn sm" data-a="answerday" data-k="' + need.kind + '" data-d="' + need.date + '" data-v="red">Red</button><button class="btn sm" data-a="answerday" data-k="' + need.kind + '" data-d="' + need.date + '" data-v="black">Black</button></div>';

    const stat = (k, v, view, warn, icon) => '<a class="stat" href="#/work" data-a="view" data-v="' + view + '"><div class="k" style="display:flex;gap:6px;align-items:center">' + I[icon] + k + '</div><div class="v"' + (warn ? ' style="color:var(--warn)"' : '') + '>' + v + '</div></a>';
    const soonIds = new Set(late.concat(soon).map((a) => a.id));
    const turnBtn = (a) => '<button class="btn sm" data-a="turnin" data-id="' + a.id + '">' + I.send + 'Turn in</button>';
    const soonRow = (a) => isReady(a) ? taskRow(a, '<div class="stack-r"><span class="due ' + dueClass(a) + '">' + dueText(a) + '</span>' + turnBtn(a) + '</div>') : taskRow(a);
    const extraReady = ready.filter((a) => !soonIds.has(a.id));
    const mainSoon = late.map(soonRow).concat(soon.map(soonRow));
    const soonRows = (mainSoon.length || !extraReady.length ? mainSoon : ['<div class="empty">Nothing due in the next week.</div>']).concat(extraReady.length ? ['<div class="subhead">' + I.send + 'Also ready to turn in</div>'].concat(extraReady.slice(0, 6).map((a) => taskRow(a, turnBtn(a)))) : []);
    const heroId = U().showHero ? (queue[0] || late[0] || soon.find((x) => x.progress !== 'done') || {}).id : null;
    const nextRows = queue.filter((x) => x.id !== heroId).slice(0, 5).map((a, i) => '<div class="row clickable" data-a="edit" data-id="' + a.id + '"><div class="num ' + (i === 0 ? 'first' : '') + '">' + (i + 1) + '</div><div class="row-main"><div class="row-title">' + esc(a.description) + '</div><div class="row-sub">' + esc(className(a.classId)) + ' · ' + esc(progOf(a.progress).n) + (a.due ? ' · due ' + esc(fmtShort(a.due)) : '') + '</div></div>' +
      (a.progress === 'doing' ? '<button class="btn sm" data-a="setprog" data-id="' + a.id + '" data-v="done">' + I.check + 'Done</button>' : '<button class="btn sm" data-a="setprog" data-id="' + a.id + '" data-v="doing" title="Start">' + I.play + 'Start</button>') + '</div>');
    const evRows = evs.map(eventRow);
    const heroTask = queue[0] || late[0] || soon.find((a) => a.progress !== 'done') || null;
    const hero = !U().showHero || !heroTask ? '' : '<section class="hero" data-row="' + heroTask.id + '"><div class="hero-k">' + I.sparkle + 'Do this next</div>' +
      '<div class="hero-t clickable" data-a="edit" data-id="' + heroTask.id + '">' + esc(heroTask.description) + '</div>' +
      '<div class="hero-m">' + classPill(heroTask.classId) + (heroTask.due ? '<span class="due ' + dueClass(heroTask) + '">' + (isLate(heroTask) ? dueText(heroTask) : 'Due ' + (['Today', 'Tomorrow'].includes(dueLabel(heroTask.due)) ? dueText(heroTask).replace(/^(Today|Tomorrow)/, (x) => x.toLowerCase()) : dueText(heroTask))) + '</span>' : '') + (heroTask.subtasks.length ? '<span class="muted small">' + stepCount(heroTask) + '</span>' : '') + '</div>' +
      '<div class="hero-b">' + (heroTask.progress === 'doing' ? '<button class="btn primary" data-a="setprog" data-id="' + heroTask.id + '" data-v="done">' + I.check + 'Finish</button>' : '<button class="btn primary" data-a="setprog" data-id="' + heroTask.id + '" data-v="doing">' + I.play + 'Start</button>') +
      '<button class="btn ghost" data-a="skiphero" data-id="' + heroTask.id + '">Not now</button></div></section>';

    return '<header class="head"><div><div class="muted">' + esc(fmtLong(t)) + '</div><h1>' + title + ' ' + badges + '</h1>' + swap + '</div>' +
      '<div class="actions"><button class="btn" data-a="addevent">' + I.cal + 'Event</button><button class="btn primary" data-a="add">' + I.plus + 'Assignment</button></div></header>' + banner +
      quickAdd() + beforeClass() + hero + (U().focusDash ? '' : '<div class="stats">' + stat('Late', late.length, 'late', late.length, 'alert') + stat('Due this week', soon.length, 'active', 0, 'clock') + stat('To turn in', ready.length, 'turnin', ready.length, 'send') + '</div>') +
      '<div class="grid3">' +
      '<section class="card">' + cardHead('clock', 'Due soon', '<a href="#/calendar">Calendar</a>') + (soonRows.join('') || '<div class="empty">Nothing due in the next week.</div>') + '</section>' +
      '<section class="card">' + cardHead('list', 'Next up', '<a href="#/work" data-a="view" data-v="active">All</a>') + (nextRows.join('') || '<div class="empty">Nothing lined up. Set a task to <b>Up next</b> and it shows here.</div>') + '</section>' +
      (U().focusDash ? '' : '<section class="card">' + cardHead('cal', 'Upcoming events', '<a href="#/events">All</a>') + (evRows.join('') || '<div class="empty">No events yet. Add tests, quizzes, half days and days off.</div>') + '</section>') +
      '</div>';
  }

  function eventRow(e) {
    const linked = S.assignments.filter((a) => a.eventId === e.id);
    const done = linked.filter((a) => a.progress === 'done' || a.turnedIn === 'yes').length;
    const pct = linked.length ? Math.round((done / linked.length) * 100) : 0;
    const box = e.date ? '<div class="date-box"><div class="m">' + MON[pd(e.date).getMonth()] + '</div><div class="d">' + pd(e.date).getDate() + '</div></div>' : '<div class="date-box"><div class="m" style="color:var(--muted)">TBD</div><div class="d">–</div></div>';
    const sub = [(e.classId ? esc(className(e.classId)) : 'General'), esc(e.type)];
    if (e.date) { const n = diff(today(), e.date); sub.push(n === 0 ? 'today' : n === 1 ? 'tomorrow' : n > 0 ? 'in ' + n + ' days' : -n + ' days ago'); }
    if (e.time) sub.push(esc(e.time));
    if (linked.length) sub.push(done + ' of ' + linked.length + ' prep done');
    if (e.grade) sub.push('grade ' + esc(e.grade));
    return '<div class="row clickable" data-hold="event:' + e.id + '" data-a="editevent" data-id="' + e.id + '">' + box + '<div class="row-main"><div class="row-title" style="display:flex;gap:6px;align-items:center"><span style="color:var(--accent);display:inline-flex">' + evIcon(e.type) + '</span>' + esc(e.title) + '</div><div class="row-sub">' + sub.join(' · ') + '</div>' +
      (linked.length ? '<div class="bar"><div style="width:' + pct + '%"></div></div>' : '') + '</div>' + (e.classId ? classPill(e.classId) : '') + '</div>';
  }

  function pageTimeline() {
    const t = today(), kind = ui.tlKind || 'all', start = ui.tlStart && ui.tlStart > t ? ui.tlStart : t;
    const late = kind === 'events' || start !== t ? [] : S.assignments.filter((a) => isLate(a) && !a.archived).sort((a, b) => a.due.localeCompare(b.due));
    const item = (a) => '<div class="tl-item" data-a="edit" data-id="' + a.id + '">' + classPill(a.classId) + '<div class="row-main"><div class="row-title">' + esc(a.description) + '</div>' + (a.assigned && U().showAgo ? '<div class="row-sub">' + esc(agoLabel(a.assigned)) + '</div>' : '') + '</div>' + dd('prog', 'task:' + a.id, a.progress) + '</div>';
    const evItem = (e) => '<div class="tl-item ev" data-hold="event:' + e.id + '" data-a="editevent" data-id="' + e.id + '"><span class="ico">' + evIcon(e.type) + '</span><div class="row-main"><div class="row-title">' + esc(e.title) + '</div><div class="row-sub">' + esc((e.classId ? className(e.classId) + ' · ' : '') + e.type + (e.time ? ' · ' + e.time : '')) + '</div></div>' + (e.classId ? classPill(e.classId) : '') + '</div>';
    let html = '';
    if (late.length) html += '<div class="tl-day"><div class="tl-date"><span class="dn" style="color:var(--danger)">Late</span><span class="rel">' + late.length + ' item' + (late.length > 1 ? 's' : '') + '</span></div><div class="tl-items">' + late.map(item).join('') + '</div></div>';
    for (let i = 0; i < ui.tlDays; i++) {
      const d = addDays(start, i);
      const due = kind === 'events' ? [] : S.assignments.filter((a) => a.due === d && a.progress !== 'tracking' && !a.archived && (showDone() || a.turnedIn !== 'yes')).sort(byOrder);
      const evs = kind === 'work' ? [] : eventsOn(d);
      const we = isWeekend(d);
      if (kind === 'events' && !evs.length) continue;
      if (we && !due.length && !evs.length) { if (pd(d).getDay() === 6) html += '<div class="tl-day weekend"><div class="tl-date"><span class="dn">Weekend</span></div><div></div></div>'; continue; }
      const n = diff(t, d), rel = n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : 'in ' + n + ' days';
      html += '<div class="tl-day ' + (n === 0 ? 'today' : '') + '"><div class="tl-date"><span class="dn">' + esc(fmtMed(d)) + '</span><span class="rel">' + rel + '</span><span>' + dayBadge(d) + '</span></div><div class="tl-items">' +
        evs.map(evItem).join('') + due.map(item).join('') + (!due.length && !evs.length ? '<div class="tl-empty">Nothing due</div>' : '') + '</div></div>';
    }
    const nodate = S.assignments.filter((a) => !a.due && !a.archived && !['done', 'tracking'].includes(a.progress) && a.turnedIn !== 'yes').length;
    const tbd = kind === 'work' ? [] : S.events.filter((e) => !e.date);
    if (kind === 'events' && !html) html = '<div class="empty">No events in the next ' + ui.tlDays + ' days.</div>';
    if (tbd.length || kind !== 'events') html += '<div class="tl-day"><div class="tl-date"><span class="dn">No date</span></div><div class="tl-items">' + tbd.map(evItem).join('') +
      (kind === 'events' ? '' : '<a class="tl-item" href="#/work" data-a="nodate" style="text-decoration:none;color:inherit"><span class="ico">' + I.list + '</span><div class="row-main"><div class="row-title">' + nodate + ' open tasks without a due date</div></div></a>') + '</div></div>';
    const past = kind === 'events' ? S.events.filter((e) => e.date && e.date < t).sort((a, b) => b.date.localeCompare(a.date)) : [];
    const segB = (k, label) => '<button class="' + (kind === k ? 'on' : '') + '" data-a="tlkind" data-v="' + k + '">' + label + '</button>';
    const ctrls = '<div class="tl-ctrl"><div class="seg sm">' + segB('all', 'Everything') + segB('work', 'Assignments') + segB('events', 'Events') + '</div>' +
      '<label class="jump">' + I.cal + '<span>Jump to</span><input type="date" data-a2="tljump" value="' + esc(start) + '" aria-label="Jump to date"></label>' + (start !== t ? '<button class="chip sm" data-a="tljump0">Today</button>' : '') + (kind !== 'events' ? switchHtml(showDone(), 'Show turned in') : '') + '</div>';
    return '<header class="head"><div><h1>' + (kind === 'events' ? 'Events' : 'Timeline') + '</h1>' + (kind === 'events' ? '<div class="muted small">Tests, quizzes, half days and days off. "No school" days are skipped when counting ' + DN() + ' days.</div>' : '') + '</div>' +
      '<div class="actions"><button class="btn" data-a="addevent">' + I.cal + 'Event</button><button class="btn primary" data-a="add">' + I.plus + 'Assignment</button></div></header>' +
      ctrls + '<section class="card"><div class="tl">' + html + '</div>' + (ui.tlDays < 120 ? '<button class="btn sm" style="align-self:center;margin-top:8px" data-a="tlmore">' + I.chevDown + 'Show 4 more weeks</button>' : '') + '</section>' +
      (past.length ? '<details class="card"><summary style="cursor:pointer;font-weight:600">Past events (' + past.length + ')</summary>' + past.map(eventRow).join('') + '</details>' : '');
  }

  function matches(a, w) {
    if (!!a.archived !== !!w.arch) return false;
    if (!w.arch && !showDone() && a.turnedIn === 'yes') return false;
    if (w.q) { const q = w.q.toLowerCase(); if (!(a.description + ' ' + (a.notes || '') + ' ' + className(a.classId)).toLowerCase().includes(q)) return false; }
    if (w.cls && a.classId !== w.cls) return false;
    if (w.prog === 'nottracking') { if (a.progress === 'tracking') return false; }
    else if (w.prog === 'active') { if (!['todo', 'next', 'doing'].includes(a.progress)) return false; }
    else if (w.prog && w.prog !== 'any' && a.progress !== w.prog) return false;
    if (w.type && !a.types.includes(w.type)) return false;
    if (w.turned && a.turnedIn !== w.turned) return false;
    if (w.event && a.eventId !== w.event) return false;
    if (w.due) {
      const t = today();
      if (w.due === 'late' && !isLate(a)) return false;
      if (w.due === 'week' && !(a.due && a.due >= t && diff(t, a.due) <= 7)) return false;
      if (w.due === '14' && !(a.due && a.due >= t && diff(t, a.due) <= 14)) return false;
      if (w.due === 'none' && a.due) return false;
      if (w.due === 'has' && !a.due) return false;
    }
    return true;
  }
  function pageWork() {
    const w = ui.work;
    let list = S.assignments.filter((a) => matches(a, w));
    if (w.sort === 'due') list.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || byOrder(a, b));
    else if (w.sort === 'class') list.sort((a, b) => ((period(a.classId) || {}).code || 'Z').localeCompare((period(b.classId) || {}).code || 'Z', undefined, { numeric: true }) || byOrder(a, b));
    else list.sort(byOrder);
    const drag = false;
    if (ui.reorder) list.sort(byOrder);
    const views = BUILTIN_VIEWS.concat(S.views.map((v) => Object.assign({ custom: true }, v)));
    const fchip = (key, label) => '<span class="fchip"><button type="button" data-a="menu" data-kind="fval-' + key + '" data-target="filter">' + label + I.caret + '</button><button type="button" class="fx" data-a="clearf" data-v="' + key + '" aria-label="Remove filter">' + I.x + '</button></span>';
    const active = FILTER_KEYS.filter((k) => w[k] && !(k === 'prog' && w.prog === 'nottracking'));
    const filters = '<div class="filterbar"><label class="search">' + I.search + '<input type="search" placeholder="Search" value="' + esc(w.q) + '" data-w="q" aria-label="Search tasks"></label>' +
      '<div class="fchips">' + active.map((k) => fchip(k, esc(filterLabel(k, w[k])))).join('') +
      '<button type="button" class="chip addf" data-a="menu" data-kind="filteradd" data-target="filter">' + I.filter + (active.length ? 'Add' : 'Filter') + '</button>' +
      '<button type="button" class="chip" data-a="menu" data-kind="fval-sort" data-target="filter">' + I.sort + SORTS.find((x) => x.k === (w.sort || 'priority')).n + '</button></div></div>';
    const allV = views.find((v) => v.id === 'all');
    const viewChips = '<div class="views-wrap">' + (allV ? '<button class="chip pin-all ' + (ui.workView === 'all' ? 'on' : '') + '" data-a="view" data-v="all">' + esc(allV.name) + '</button>' : '') + '<div class="views chips scroll">' + views.filter((v) => v.id !== 'all').map((v) => '<button class="chip ' + (ui.workView === v.id ? 'on' : '') + '" data-a="view" data-v="' + esc(v.id) + '">' + esc(v.name) + (v.custom ? ' <span class="x" data-a="delview" data-v="' + esc(v.id) + '" aria-label="Delete view" title="Delete view">×</span>' : '') + '</button>').join('') +
      '<button class="chip" data-a="saveview" style="border-style:dashed">' + I.bookmark + 'Save view</button></div></div>';
    const head = '<div class="tr th"><div></div><div>#</div><div>Class</div><div>Progress</div><div>Task</div><div class="c-types">Type</div><div class="c-turn">Turned in</div><div>Due</div></div>';
    const rows = list.map((a) => '<div class="tr ' + (a.progress === 'tracking' ? 'dim' : '') + '" data-row="' + a.id + '"' + '' + '>' +
      '<div class="c-handle handle">' + (drag ? I.grip : '') + '</div><div class="c-num muted small">' + a.order + '</div>' +
      '<div class="c-class" style="display:flex;gap:6px;align-items:center;min-width:0">' + classPill(a.classId) + (U().classLabel === 'name' ? '' : '<span class="small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(period(a.classId) ? period(a.classId).short || period(a.classId).name : '') + '</span>') + '</div>' +
      '<span class="c-sep" aria-hidden="true"></span>' +
      '<div class="c-prog">' + dd('prog', 'task:' + a.id, a.progress) + '</div>' +
      '<div class="c-desc"><div class="clickable" data-a="edit" data-id="' + a.id + '"><div class="row-title">' + esc(a.description) + '</div><div class="row-sub">' + esc([U().showAgo ? agoLabel(a.assigned) : '', a.eventId && event(a.eventId) ? 'for ' + event(a.eventId).title : '', a.photos.length ? a.photos.length + (a.photos.length === 1 ? ' photo' : ' photos') : ''].filter(Boolean).join(' · ')) + '</div>' + (lastNote(a) ? '<div class="row-note">' + I.pencil + esc(lastNote(a).text) + '</div>' : '') + '</div>' +
      (a.subtasks.length ? '<button type="button" class="steps-toggle ' + (ui.openSteps[a.id] ? 'open' : '') + '" data-a="togglesteps" data-id="' + a.id + '">' + I.list + stepCount(a) + '<span class="caret">' + I.caret + '</span></button>' + (ui.openSteps[a.id] ? stepsList(a) : '') : '') + '</div>' +
      '<div class="c-types">' + dd('types', 'task:' + a.id, a.types) + '</div>' +
      '<div class="c-turn ' + ((a.progress === 'done' && a.turnedIn === 'no') || a.turnedIn === 'yes' ? 'show' : '') + '" style="display:flex;gap:4px;align-items:center;flex-wrap:wrap">' + (a.turnedIn === 'na' && a.progress !== 'done' ? '<span class="muted small" style="padding-left:4px">—</span>' : dd('turn', 'task:' + a.id, a.turnedIn)) + (a.grade ? '<span class="pill h-blue" title="Grade">' + esc(a.grade) + '</span>' : '') + '</div>' +
      '<div class="c-due due ' + dueClass(a) + '">' + dueText(a) + '</div></div>').join('');
    const hidden = showDone() ? 0 : S.assignments.filter((a) => a.turnedIn === 'yes').length;
    if (ui.reorder) {
      const ro = list.map((a, i) => '<div class="tr ro' + (ui.flash === a.id ? ' flash' : '') + '" data-row="' + a.id + '"><button type="button" class="drag-h" data-drag="' + a.id + '" aria-label="Drag to reorder ' + esc(a.description) + '">' + I.grip + '</button>' +
        '<div class="ro-main"><div class="row-title">' + esc(a.description) + '</div><div class="row-sub">' + classPill(a.classId) + (a.due ? ' <span class="due ' + dueClass(a) + '">' + dueText(a) + '</span>' : '') + '</div></div>' +
        '<div class="ro-arrows"><button type="button" class="icon-btn sm" data-a="move1" data-id="' + a.id + '" data-v="up" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>' + I.up + '</button><button type="button" class="icon-btn sm" data-a="move1" data-id="' + a.id + '" data-v="down" aria-label="Move down"' + (i === list.length - 1 ? ' disabled' : '') + '>' + I.down + '</button></div></div>').join('');
      return '<header class="head"><div><h1>Reorder</h1><div class="muted small">Drag the handle, or use the arrows. Top = do first.</div></div><div class="actions" style="display:flex"><button class="btn primary" data-a="reorder">' + I.check + 'Done</button></div></header>' +
        '<div class="table ro-list">' + (ro || '<div class="empty">Nothing to reorder.</div>') + '</div>';
    }
    return '<header class="head"><div><h1>All work</h1><div class="muted small">' + list.length + ' shown' + (hidden ? ' · ' + hidden + ' turned in hidden' : '') + '</div></div>' +
      '<div class="actions"><button class="btn" data-a="exportcsv">' + I.dl + 'Export CSV</button><button class="btn primary" data-a="add">' + I.plus + 'Assignment</button></div></header>' +
      viewChips + filters + '<div class="toolbar">' + switchHtml(showDone(), 'Show turned in') + '<button type="button" class="chip" data-a="reorder">' + I.sort + 'Reorder</button></div><div class="table">' + head + (rows || '<div class="tr"><div class="empty" style="grid-column:1/-1">Nothing matches these filters.</div></div>') + '</div>';
  }

  function pageEvents() {
    const t = today();
    const up = S.events.filter((e) => !e.date || e.date >= t).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
    const past = S.events.filter((e) => e.date && e.date < t).sort((a, b) => b.date.localeCompare(a.date));
    return '<header class="head"><div><h1>Events</h1><div class="muted small">Tests, quizzes, due dates, half days and days off. "No school" days are skipped when counting ' + DN() + ' days.</div></div><div class="actions" style="display:flex"><button class="btn primary" data-a="addevent">' + I.plus + 'Event</button></div></header>' +
      '<section class="card">' + cardHead('cal', 'Upcoming') + (up.map(eventRow).join('') || '<div class="empty">No upcoming events.</div>') + '</section>' +
      (past.length ? '<details class="card"><summary style="cursor:pointer;font-weight:600">Past events (' + past.length + ')</summary>' + past.map(eventRow).join('') + '</details>' : '');
  }

  function pageClasses() {
    const row = (p) => {
      const open = S.assignments.filter((a) => a.classId === p.id && ['todo', 'next', 'doing'].includes(a.progress)).length;
      return '<div class="row" data-hold="class:' + p.id + '">' + classPill(p.id) + '<div class="row-main clickable" data-a="filterclass" data-id="' + p.id + '"><div class="row-title">' + esc(p.name) + '</div><div class="row-sub">' + [open ? open + ' to do' : 'Nothing to do', p.teacher || ''].filter(Boolean).map(esc).join(' · ') + '</div></div>' +
        '<button class="btn sm" data-a="add" data-class="' + p.id + '" aria-label="Add assignment for ' + esc(p.name) + '" title="Add assignment">' + I.plus + '</button><button class="btn sm" data-a="editperiod" data-id="' + p.id + '">' + I.pencil + 'Edit</button></div>';
    };
    const grp = (title, ps, empty) => '<section class="card list-card">' + cardHead('book', title) + (ps.map(row).join('') || '<div class="empty">' + empty + '</div>') + '</section>';
    const sched = isAB() ? DN() + ' days' : 'same classes every day';
    const body = isAB()
      ? '<div class="two stack-phone" style="gap:16px;align-items:start">' + grp(dayName('red') + ' day', sortedPeriods().filter((p) => p.day === 'red'), 'No ' + dayName('red') + ' day classes yet.') + grp(dayName('black') + ' day', sortedPeriods().filter((p) => p.day === 'black'), 'No ' + dayName('black') + ' day classes yet.') + '</div>' + (S.periods.some((p) => p.day === 'every') ? grp('Every day', sortedPeriods().filter((p) => p.day === 'every'), '') : '')
      : grp('Periods', sortedPeriods(), 'No periods yet. Add Period 1, Period 2, and so on.');
    const presetCard = '<section class="card list-card" id="presets">' + cardHead('preset', 'Presets', '<button class="linkish" data-a="addpreset">' + I.plus + 'Preset</button>') + '<div class="help" style="margin:-4px 0 6px">Templates for adding assignments fast. You only type the parts that change.</div>' + S.presets.map((p) => {
        const ex = buildDesc(p, p.fields.map((f) => f.label.toLowerCase()));
        const cls = p.classIds.length ? p.classIds.map((id) => (period(id) ? period(id).code : '')).join(', ') : 'All classes';
        return '<div class="row clickable" data-hold="preset:' + p.id + '" data-a="editpreset" data-id="' + p.id + '"><span style="color:var(--accent);display:inline-flex">' + I.preset + '</span><div class="row-main"><div class="row-title">' + esc(p.name) + '</div><div class="row-sub">' + esc(cls) + ' · ' + esc(ex || 'No boxes') + '</div></div>' + typePills(p.types) + '</div>';
      }).join('') + '</section>';
    if (route() === 'presets') setTimeout(() => { const el = $('#presets'); if (el) el.scrollIntoView({ block: 'start' }); }, 30);
    return '<header class="head"><div><h1>Classes &amp; presets</h1><div class="muted small">Schedule: ' + sched + ' · <a href="#/settings">change</a></div></div><div class="actions" style="display:flex"><button class="btn primary" data-a="addperiod">' + I.plus + 'Class</button></div></header>' + body + presetCard;
  }

  function pagePresets() {
    return '<header class="head"><div><h1>Presets</h1><div class="muted small">Templates for adding assignments fast. You only type the parts that change.</div></div><div class="actions" style="display:flex"><button class="btn primary" data-a="addpreset">' + I.plus + 'Preset</button></div></header>' +
      '<section class="card list-card">' + S.presets.map((p) => {
        const ex = buildDesc(p, p.fields.map((f) => f.label.toLowerCase()));
        const cls = p.classIds.length ? p.classIds.map((id) => (period(id) ? period(id).code : '')).join(', ') : 'All classes';
        return '<div class="row clickable" data-hold="preset:' + p.id + '" data-a="editpreset" data-id="' + p.id + '"><span style="color:var(--accent);display:inline-flex">' + I.preset + '</span><div class="row-main"><div class="row-title">' + esc(p.name) + '</div><div class="row-sub">' + esc(cls) + ' · ' + esc(ex || 'No boxes') + '</div></div>' + typePills(p.types) + '<span class="tag" style="display:inline-flex;gap:4px;align-items:center;margin-left:8px">' + I.pencil + 'Edit</span></div>';
      }).join('') + '</section>';
  }

  function pageMore() {
    const link = (r, icon, t, sub) => '<a class="row clickable" href="#/' + r + '" style="text-decoration:none;color:inherit"><span style="color:var(--accent);display:inline-flex">' + I[icon] + '</span><div class="row-main"><div class="row-title">' + t + '</div><div class="row-sub">' + sub + '</div></div></a>';
    return '<header class="head"><h1>More</h1></header><section class="card list-card">' +
      link('classes', 'book', 'Classes &amp; presets', S.periods.length + ' classes · ' + S.presets.length + ' presets') + link('events', 'cal', 'Events', 'Tests, quizzes, half days, days off') + link('settings', 'gear', 'Settings', 'Theme, schedule, reminders, account') + '</section>' +
      (rankOf(actor()) >= 1 ? '<section class="card list-card admin-link">' + link('admin', 'lock', 'Admin', RANKS[rankOf(actor())].n + ' tools: accounts' + (rankOf(actor()) >= 2 ? ', open, delete, archive' : '')) + '</section>' : '');
  }

  function pageSettings() {
    const sc = S.settings.schedule, mode = currentMode();
    const themes = THEMES.map((th) => '<button class="theme-sw ' + (S.settings.theme === th.k ? 'on' : '') + '" data-a="theme" data-v="' + th.k + '"><span style="font-weight:600">' + th.n + '</span><span class="dots">' + th.l.map((c) => '<i style="background:' + c + '"></i>').join('') + '<span style="width:6px"></span>' + th.d.map((c) => '<i style="background:' + c + '"></i>').join('') + '</span></button>').join('');
    const segBtn = (on, a, v, label) => '<button class="' + (on ? 'on' : '') + '" data-a="' + a + '" data-v="' + v + '">' + label + '</button>';
    let schedule = '<div class="field"><span class="lbl">Schedule type</span><div class="seg">' + segBtn(isAB(), 'schedmode', 'ab', DN() + ' days') + segBtn(!isAB(), 'schedmode', 'standard', 'Same classes every day') + '</div>' +
      '<div class="help">' + (isAB() ? 'Classes meet on ' + dayName('red') + ' days or ' + dayName('black') + ' days.' : 'A regular schedule (for example 7 periods every day).') + '</div></div>';
    if (isAB()) {
      const summary = sc.pattern === 'daily' ? 'Switches every school day' : [1, 2, 3, 4, 5].map((w) => DOW[w] + ' ' + (sc.week[w] === 'alt' ? '⇄' : dayName(sc.week[w]))).join(' · ');
      const t = today();
      schedule += '<div class="field"><span class="lbl">Your week</span><div class="week-sum">' + [1, 2, 3, 4, 5].map((w) => { const d = addDays(mondayOf(t), w - 1); const dt = isSchoolDay(d) ? (S.settings.overrides[d] || baseDayType(d)) : null; return '<div class="wk ' + (d === t ? 'today' : '') + '"><span>' + DOW[w] + '</span><b class="pill ' + (dt ? dayCls(dt) : 'h-none') + '">' + (dt ? dayName(dt) : '–') + '</b></div>'; }).join('') + '</div>' +
        '<div class="help">' + esc(summary) + '</div><button class="btn sm" style="align-self:flex-start" data-a="editweek">' + I.pencil + 'Edit week</button></div>';
      const ov = Object.keys(S.settings.overrides).filter((d) => d >= today()).sort();
      if (ov.length) schedule += '<div class="help">Switched by hand: ' + ov.map((d) => esc(fmtShort(d)) + ' → ' + dayName(S.settings.overrides[d]) + ' <button class="linkish" data-a="clearov" data-v="' + d + '">undo</button>').join(', ') + '</div>';
    }
    schedule += '<div class="help">Add <b>No school</b> and <b>Half day</b> events on the <a href="#/events">Events</a> page.</div>';
    return '<header class="head"><h1>Settings</h1></header>' +
      '<section class="card">' + cardHead('sparkle', 'Look') + '<div class="field"><span class="lbl">Light or dark</span><div class="seg">' + segBtn(mode === 'light', 'setmode', 'light', I.sun + 'Light') + segBtn(mode === 'dark', 'setmode', 'dark', I.moon + 'Dark') + '</div></div>' +
      '<div class="field"><span class="lbl">Theme</span><div class="theme-grid">' + themes + '</div></div>' +
      (S.settings.theme === 'custom' ? '<div class="field"><span class="lbl">Your accent color</span><div class="accent-row"><input type="color" data-a2="accent" value="' + esc(S.settings.accent || '#E4572E') + '" aria-label="Accent color">' + ['#E4572E', '#F59E0B', '#10B981', '#06B6D4', '#3B82F6', '#8B5CF6', '#EC4899', '#64748B'].map((c) => '<button type="button" class="sw" data-a="accent" data-v="' + c + '" style="background:' + c + '" aria-label="' + c + '"></button>').join('') + '</div></div>' : '') +
      '</section>' +
      '<section class="card">' + cardHead('eye', 'Display') +
      '<div class="field"><span class="lbl">Contrast</span><div class="seg">' + segBtn(U().contrast !== 'high', 'uiset', 'contrast|normal', 'Normal') + segBtn(U().contrast === 'high', 'uiset', 'contrast|high', 'High contrast') + '</div></div>' +
      '<div class="field"><span class="lbl">Text size</span><div class="seg">' + [['s', 'Small'], ['m', 'Medium'], ['l', 'Large'], ['xl', 'Extra large']].map((o) => segBtn(U().textSize === o[0], 'uiset', 'textSize|' + o[0], o[1])).join('') + '</div></div>' +
      '<div class="field"><span class="lbl">Spacing</span><div class="seg">' + segBtn(U().density !== 'compact', 'uiset', 'density|roomy', 'Roomy') + segBtn(U().density === 'compact', 'uiset', 'density|compact', 'Compact') + '</div></div>' +
      '<div class="field"><span class="lbl">Class colors</span><div class="seg">' + segBtn((U().classColor || 'custom') === 'custom', 'uiset', 'classColor|custom', 'My colors') + segBtn(U().classColor === 'day', 'uiset', 'classColor|day', 'Day color') + segBtn(U().classColor === 'random', 'uiset', 'classColor|random', 'Random') + '</div>' + (U().classColor === 'random' ? '<button class="linkish" style="align-self:flex-start" data-a="reshuffle">Shuffle colors</button>' : '') + '</div>' +
      '<div class="field"><span class="lbl">Show classes as</span><div class="seg">' + segBtn(U().classLabel !== 'name', 'uiset', 'classLabel|code', 'Period tag (R2)') + segBtn(U().classLabel === 'name', 'uiset', 'classLabel|name', 'Colored name') + '</div><div class="help">Change a class color in Classes, then Edit.</div></div>' +
      '<div class="toggles">' + uiSwitch('showHero', '"Do this next" card on Home') + uiSwitch('focusDash', 'Focus mode: Home shows only the essentials') + '<button type="button" class="switch-row" data-a="uidetails" role="switch" aria-checked="' + (U().showAgo !== false) + '"><span class="switch ' + (U().showAgo !== false ? 'on' : '') + '"><span></span></span>Show extra details (types, "assigned … ago")</button>' + uiSwitch('celebrate', 'Confetti and turn-in animation') + uiSwitch('reduceMotion', 'Reduce motion') + '</div></section>' +
      '<section class="card">' + cardHead('cal', 'Schedule') + schedule + '</section>' + remCard() +
      '<section class="card">' + cardHead('user', 'Account') + '<div>Signed in as <b>' + esc(user) + '</b> · ' + (P.store.mode === 'firebase' ? 'synced across your devices' : 'saved on this device only') + '</div>' +
      '<div class="muted small">' + (pinHash ? 'This account has a PIN.' : 'No PIN. Anyone who types this username can open it.') + '</div>' +
      '<div class="chips" style="margin-top:8px"><button class="chip" data-a="rename">' + I.pencil + 'Change username</button><button class="chip" data-a="setpin">' + I.lock + (pinHash ? 'Change PIN' : 'Add a PIN') + '</button>' + (pinHash ? '<button class="chip" data-a="removepin">' + I.unlock + 'Remove PIN</button>' : '') + '<button class="chip" data-a="signout">' + I.logout + 'Sign out</button></div></section>' +
      '<section class="card">' + cardHead('dl', 'Data') + '<div class="chips"><button class="chip" data-a="exportcsv">' + I.dl + 'Export CSV</button><button class="chip" data-a="exportjson">' + I.dl + 'Back up</button><button class="chip" data-a="importjson">' + I.ul + 'Restore backup</button><button class="chip" data-a="archive">' + I.archive + 'Archive old work</button><button class="chip" data-a="onboard">' + I.sparkle + 'Run setup again</button></div>' +
      '<div class="help" style="margin-top:6px">Restoring a backup replaces everything in this account.</div></section>';
  }

  // ---------- Login ----------
  function pageLogin() {
    const pn = ui.pendingNew;
    const brand = '<div class="brand" style="padding:0"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>Planner</div>';
    if (pn) {
      return '<div class="login"><div class="card">' + brand + '<h1>New planner</h1><div class="muted">No planner called <b>' + esc(pn.name) + '</b> yet. ' + (pn.pin ? 'It will use the PIN you typed.' : 'It will have no PIN. You can add one later in Settings.') + '</div>' +
        '<button class="btn primary" data-a="create">' + I.sparkle + 'Create planner</button>' +
        '<button class="btn ghost" data-a="cancelnew">' + I.arrowL + 'Back</button></div></div>';
    }
    const last = (P.session.get() || {}).lastName || '';
    return '<div class="login"><form class="card" data-form="login" autocomplete="off">' + brand +
      '<h1>Open your planner</h1>' +
      '<label class="field"><span class="lbl">Username</span><input class="inp" name="name" value="' + esc(last) + '" autocapitalize="none" autocorrect="off" spellcheck="false" required></label>' +
      '<label class="field"><span class="lbl">PIN (optional)</span><input class="inp" name="pin" inputmode="numeric" pattern="[0-9]*" maxlength="8" type="password"></label>' +
      '<div class="err">' + esc(ui.loginMsg) + '</div>' +
      '<button class="btn primary" type="submit">Open' + I.arrowR + '</button>' +
      '<div class="muted small">New username? You\'ll get a fresh planner. ' + (P.store.mode === 'firebase' ? 'It syncs between every device you open it on.' : 'Local mode: saved in this browser only.') + '</div>' +
      '</form></div>';
  }

  async function doLogin(name, pin) {
    name = P.normalizeName(name);
    if (name.length < 2) { ui.loginMsg = 'Pick a username of at least 2 letters or numbers.'; return render(); }
    const h = P.hashPin(name, pin);
    ui.loginMsg = 'Opening…'; render();
    const rec = await P.store.load(name);
    if (!rec) { if (name === ROLES_DOC) { ui.loginMsg = 'That name is reserved.'; return render(); } if (RESERVED.includes(name) && !pin) { ui.loginMsg = 'The name "' + name + '" needs a PIN. Type one to create it.'; return render(); } ui.loginMsg = ''; ui.pendingNew = { name, pin: pin || '' }; return render(); }
    if (rec.data && rec.data.deletedAt) { ui.loginMsg = 'The account "' + name + '" was deleted. An admin can restore it for a day.'; return render(); }
    if (rec.pinHash && rec.pinHash !== h) { ui.loginMsg = 'Wrong PIN for ' + name + '.'; return render(); }
    startSession(name, rec.pinHash, rec.data);
  }
  function startSession(name, ph, data, opts) {
    user = name; pinHash = ph; S = migrate(data); ui.lastStates = stateMap(); ui.loginMsg = ''; ui.pendingNew = null;
    if (!S.settings.mode) S.settings.mode = localStorage.getItem('planner:mode') || null;
    if (!(opts && opts.temp)) { ui.returnTo = null; ui.viewOnly = false; P.session.set({ name, pinHash: ph, lastName: name }); }
    loadRoles().then(() => { if (route() === 'more' || route() === 'admin') render(true); });
    if (unsub) unsub();
    unsub = P.store.subscribe(name, (rec) => {
      if (rec.data && rec.data.deletedAt) { if (unsub) unsub(); S = null; user = null; pinHash = null; P.session.set({}); ui.loginMsg = 'This account was deleted by an admin.'; location.hash = ''; render(); return; }
      if (rec.updatedAt > (S.updatedAt || 0)) { S = migrate(rec.data); ui.lastStates = stateMap(); pinHash = rec.pinHash; applyTheme(); render(true); if (ui.sheet) renderSheet(); }
    });
    applyTheme();
    if (spawnRepeats()) commit({ noRender: true });
    if (!location.hash || location.hash === '#/') location.hash = '#/dashboard';
    render();
    writeReminderSnapshot(); setTimeout(checkReminders, 1500);
  }

  // ---------- Onboarding ----------
  const obSteps = () => (isAB() ? ['Schedule', 'Classes', 'Days', 'Look', 'Done'] : ['Schedule', 'Classes', 'Look', 'Done']);
  function obRows() {
    if (ui.ob.rows) return ui.ob.rows;
    if (S.periods.length) ui.ob.rows = S.periods.map((p) => ({ id: p.id, code: p.code, name: p.name, short: p.short, day: p.day }));
    else if (isAB()) ui.ob.rows = ['R1', 'R2', 'R3', 'R4', 'B1', 'B2', 'B3', 'B4'].map((c) => ({ code: c, name: '', short: '', day: c[0] === 'R' ? 'red' : 'black' }));
    else ui.ob.rows = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ code: 'P' + n, name: '', short: '', day: 'every' }));
    return ui.ob.rows;
  }
  function pageOnboard() {
    if (!ui.ob) ui.ob = { step: 0, rows: null };
    const steps = obSteps();
    if (ui.ob.step >= steps.length) ui.ob.step = steps.length - 1;
    const name = steps[ui.ob.step];
    const pick = (on, v, label, sub) => '<button class="theme-sw ' + (on ? 'on' : '') + '" data-a="ob" data-v="' + v + '" style="flex:1;min-width:180px"><span style="font-weight:600">' + label + '</span><span class="small muted">' + sub + '</span></button>';
    let body = '';
    if (name === 'Schedule') {
      body = '<h1>How does your school schedule work?</h1><div class="muted">You can change this later in Settings.</div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap">' + pick(isAB(), 'sched-ab', DN() + ' days', 'Different classes on alternating days') + pick(!isAB(), 'sched-standard', 'Regular', 'Same classes every day (like 7 periods)') + '</div>';
    } else if (name === 'Classes') {
      const rows = obRows();
      const group = (day, title, hint) => {
        const idx = rows.map((r, i) => i).filter((i) => (isAB() ? rows[i].day === day : true));
        return '<section class="ob-group"><div class="ob-ghead">' + (isAB() ? '<span class="pill ' + (day === 'red' ? 'red' : day === 'black' ? 'blk' : 'h-blue') + '">' + title + '</span>' : '<b>' + title + '</b>') + '<span class="help">' + hint + '</span></div>' +
          idx.map((i) => '<div class="ob-row"><input class="inp code" data-ob="' + i + '.code" value="' + esc(rows[i].code) + '" aria-label="Period code"><input class="inp" data-ob="' + i + '.name" value="' + esc(rows[i].name) + '" placeholder="Class name" aria-label="Class name for ' + esc(rows[i].code) + '"><button type="button" class="icon-btn sm" data-a="ob" data-v="delrow-' + i + '" aria-label="Remove ' + esc(rows[i].code) + '">' + I.x + '</button></div>').join('') +
          '<button class="btn sm ghost" style="align-self:flex-start" data-a="ob" data-v="addrow-' + day + '">' + I.plus + 'Add a class</button></section>';
      };
      body = '<h1>Add your classes</h1><div class="muted">Type each class name. Leave a box empty to skip that period.</div>' +
        (isAB() ? group('red', dayName('red') + ' day', 'R1, R2…') + group('black', dayName('black') + ' day', 'B1, B2…') + (rows.some((r) => r.day === 'every') ? group('every', 'Every day', '') : '') : group('every', 'Periods', 'Same classes every day'));
    } else if (name === 'Days') {
      const sc = S.settings.schedule, t = today();
      body = '<h1>Set up your week</h1><div class="muted">Tell the app which days are ' + esc(dayName('red')) + ' and ' + esc(dayName('black')) + ', and what you call them.</div>' +
        '<div class="week-sum">' + [1, 2, 3, 4, 5].map((w) => { const d = addDays(mondayOf(t), w - 1); const dt = isSchoolDay(d) ? (S.settings.overrides[d] || baseDayType(d)) : null; return '<div class="wk"><span>' + DOW[w] + '</span><b class="pill ' + (dt ? dayCls(dt) : 'h-none') + '">' + (dt ? esc(dayName(dt)) : (sc.week[w] === 'alt' ? '⇄' : '–')) + '</b></div>'; }).join('') + '</div>' +
        '<button class="btn primary" style="align-self:flex-start" data-a="editweek">' + I.pencil + 'Set up week</button>';
    } else if (name === 'Look') {
      const mode = currentMode();
      body = '<h1>Pick a look</h1>' +
        '<div class="seg"><button class="' + (mode === 'light' ? 'on' : '') + '" data-a="setmode" data-v="light">' + I.sun + 'Light</button><button class="' + (mode === 'dark' ? 'on' : '') + '" data-a="setmode" data-v="dark">' + I.moon + 'Dark</button></div>' +
        '<div class="theme-grid">' + THEMES.map((th) => '<button class="theme-sw ' + (S.settings.theme === th.k ? 'on' : '') + '" data-a="theme" data-v="' + th.k + '"><span style="font-weight:600">' + th.n + '</span><span class="dots">' + th.l.map((c) => '<i style="background:' + c + '"></i>').join('') + '<span style="width:6px"></span>' + th.d.map((c) => '<i style="background:' + c + '"></i>').join('') + '</span></button>').join('') + '</div>';
    } else {
      const tip = (icon, t, sub) => '<div class="row" style="border-top:0"><span style="color:var(--accent);display:inline-flex">' + I[icon] + '</span><div class="row-main"><div class="row-title">' + t + '</div><div class="row-sub">' + sub + '</div></div></div>';
      body = '<h1>You\'re all set</h1>' +
        tip('plus', 'Add assignments fast', 'Tap the + button (or press N on a computer). Pick a class and a preset, then type only what changes.') +
        tip('tag', 'Tap any colored tag to change it', 'Progress, type and turned in are all dropdowns.') +
        tip('timeline', 'See your week on the Timeline', 'Each day shows Red/Black, half days, events and what\'s due.') +
        tip('home', 'Put it on your phone', 'Open this site in Chrome, tap ⋮, then Add to Home screen. Log in with the same username.');
    }
    const dots = '<div style="display:flex;gap:6px" aria-label="Step ' + (ui.ob.step + 1) + ' of ' + steps.length + '">' + steps.map((x, i) => '<span style="width:' + (i === ui.ob.step ? 22 : 8) + 'px;height:8px;border-radius:4px;background:' + (i <= ui.ob.step ? 'var(--accent)' : 'var(--border2)') + '"></span>').join('') + '</div>';
    const last = ui.ob.step === steps.length - 1;
    return '<div class="login"><div class="card ob-card"><div style="display:flex;justify-content:space-between;align-items:center">' + dots + (last ? '' : '<button class="linkish" data-a="ob" data-v="skip">Skip setup</button>') + '</div>' + body +
      '<div class="sheet-foot">' + (ui.ob.step > 0 ? '<button class="btn" data-a="ob" data-v="back">' + I.arrowL + 'Back</button>' : '') + '<button class="btn primary" data-a="ob" data-v="' + (last ? 'finish' : 'next') + '">' + (last ? 'Go to my planner' : 'Next') + I.arrowR + '</button></div></div></div>';
  }
  function saveObRows() {
    if (!ui.ob || !ui.ob.rows) return;
    const keep = ui.ob.rows.filter((r) => r.name.trim() && r.code.trim());
    S.periods = keep.map((r, i) => ({ color: r.color || CLASS_HUES[i % CLASS_HUES.length], id: r.id || uid(), code: r.code.trim().toUpperCase(), name: r.name.trim(), short: (r.short || '').trim() || r.name.trim(), day: isAB() ? r.day : 'every' }));
  }
  function obAction(v) {
    if (!ui.ob) ui.ob = { step: 0, rows: null };
    const steps = obSteps();
    const name = steps[ui.ob.step];
    if (v === 'sched-ab' || v === 'sched-standard') {
      const m = v.slice(6);
      if (S.settings.schedule.mode !== m) { S.settings.schedule.mode = m; if (!S.periods.length) ui.ob.rows = null; }
      return commit();
    }
    if (v.startsWith('addrow')) {
      const day = v.split('-')[1] || (isAB() ? 'red' : 'every');
      const pre = day === 'red' ? 'R' : day === 'black' ? 'B' : 'P';
      const n = obRows().filter((r) => r.day === day).length + 1;
      obRows().push({ code: pre + n, name: '', short: '', day }); render();
      const ins = document.querySelectorAll('[data-ob$=".name"]'); if (ins.length && window.innerWidth > 760) ins[ins.length - 1].focus();
      return;
    }
    if (v.startsWith('delrow-')) { obRows().splice(+v.slice(7), 1); return render(); }
    if (name === 'Classes') saveObRows();
    if (v === 'next') ui.ob.step = Math.min(steps.length - 1, ui.ob.step + 1);
    if (v === 'back') ui.ob.step = Math.max(0, ui.ob.step - 1);
    if (v === 'skip' || v === 'finish') { S.settings.onboarded = true; ui.ob = null; location.hash = '#/dashboard'; }
    commit(); window.scrollTo(0, 0);
  }

  async function renameUser() {
    const raw = prompt('New username (letters, numbers, - _ .):', user); if (raw == null) return;
    const name = P.normalizeName(raw);
    if (name === user) return;
    if (name.length < 2) { toast('Pick a username of at least 2 letters or numbers.'); return; }
    if (RESERVED.includes(name)) { toast('That name is reserved.'); return; }
    const taken = await P.store.load(name);
    if (taken) { toast('"' + name + '" is already taken.'); return; }
    const old = user;
    S.updatedAt = Date.now();
    try {
      await P.store.save(name, { pinHash, data: S, updatedAt: S.updatedAt });
      if (unsub) unsub();
      user = name; P.session.set({ name, pinHash, lastName: name });
      unsub = P.store.subscribe(name, (rec) => { if (rec.updatedAt > (S.updatedAt || 0)) { S = migrate(rec.data); ui.lastStates = stateMap(); pinHash = rec.pinHash; applyTheme(); render(true); } });
      try { await P.store.remove(old); } catch (e) { console.warn('Could not remove the old username', e); }
      try { await loadRoles(); if (ui.roles[old]) { const r = ui.roles[old]; await saveRole(name, r); await saveRole(old, { rank: 0, inv: false, over: false }); } } catch (e) {}
      render(); toast('Username changed to ' + name + '. Use it to log in on your other devices.');
    } catch (e) { toast('Could not change the username right now.'); }
  }

  // ---------- Sheets ----------
  function openSheet(m) { closeMenu(); ui.sheet = m; renderSheet(); setTimeout(() => { const f = $('#sheet-root [data-focus]'); if (f && window.innerWidth > 760) f.focus(); }, 30); }
  function closeSheet() { closeMenu(); ui.sheet = null; renderSheet(); }

  function presetsFor(classId) { return S.presets.filter((p) => !p.classIds.length || p.classIds.includes(classId)).sort((a, b) => (b.classIds.includes(classId) ? 1 : 0) - (a.classIds.includes(classId) ? 1 : 0)); }
  function newAdd(classId, extra) {
    const t = dayType(today());
    const cls = classId || S.settings.lastClass || (sortedPeriods().find((p) => p.day === t) || sortedPeriods()[0] || {}).id || '';
    const m = { kind: 'add', classId: cls, presetId: null, vals: {}, due: 'next', dueDate: '', more: false, types: [], progress: 'todo', turnedIn: 'no', eventId: '', notes: '', subtasks: [] };
    pickPreset(m, (presetsFor(cls)[0] || {}).id);
    Object.assign(m, extra || {});
    return m;
  }
  function pickPreset(m, id) {
    const p = preset(id);
    m.presetId = id || null; m.vals = {};
    if (p) { m.types = p.types.slice(); m.progress = p.progress || 'todo'; m.due = p.due || 'none'; m.turnedIn = p.types.some((x) => x === 'study' || x === 'talk') && !p.types.includes('homework') ? 'na' : 'no'; }
  }
  const chip = (on, a, k, v, label, extra) => '<button type="button" class="chip ' + (on ? 'on' : '') + '" data-a="' + a + '" data-k="' + k + '" data-v="' + esc(v) + '"' + (extra || '') + '>' + label + '</button>';
  function dueChips(m) {
    const nd = m.classId ? nextClassDate(m.classId) : null;
    return chip(m.due === 'next', 'set', 'due', 'next', 'Next class' + (nd ? ' · ' + esc(fmtShort(nd)) : '')) +
      chip(m.due === 'tomorrow', 'set', 'due', 'tomorrow', 'Tomorrow') + chip(m.due === 'pick', 'set', 'due', 'pick', 'Pick date') + chip(m.due === 'none', 'set', 'due', 'none', 'None');
  }
  const ddRow = (m) => '<div class="field"><span class="lbl">Status</span><div class="tagrow">' + dd('prog', 'sheet', m.progress) + '<span class="tsep" aria-hidden="true"></span>' + dd('turn', 'sheet', m.turnedIn) + '</div></div>' +
    '<div class="field"><span class="lbl">Type</span><button type="button" class="tagrow typerow" data-a="menu" data-kind="types" data-target="sheet">' + (m.types.length ? m.types.map((k) => { const t = typeOf(k); return '<span class="pill h-' + t.h + '">' + esc(t.n) + '</span>'; }).join('') : '<span class="ph">Pick types</span>') + '<span class="caret">' + I.caret + '</span></button></div>';
  const timeChip = (m) => (m.dueTime || m.showTime) ? '' : chip(false, 'showtime', 'dueTime', '1', I.clock + 'Add time');
  const timeInput = (m) => (m.dueTime || m.showTime) ? '<span class="timebox"><input type="time" class="inp" data-m="dueTime" value="' + esc(m.dueTime || '') + '" aria-label="Due time"><button type="button" class="icon-btn sm" data-a="cleartime" aria-label="Remove time">' + I.x + '</button></span>' : '';

  function sheetAdd(m) {
    const t = dayType(today());
    const ps = sortedPeriods().sort((a, b) => (a.day === t ? -1 : 0) - (b.day === t ? -1 : 0));
    const p = preset(m.presetId);
    const fields = p ? p.fields : [{ label: 'Description', prefix: '' }];
    const inputs = fields.map((f, i) => '<label class="field"><span class="lbl">' + esc(f.label) + (f.prefix ? ' <span style="text-transform:none;font-weight:500">(' + esc(f.prefix) + ')</span>' : '') + '</span><input class="inp" data-m="vals.' + i + '" value="' + esc(m.vals[i] || '') + '"' + (i === 0 ? ' data-focus' : '') + ' enterkeyhint="' + (i === fields.length - 1 ? 'done' : 'next') + '"></label>');
    const fieldHtml = inputs.length >= 2 ? '<div class="two">' + inputs.slice(0, 2).join('') + '</div>' + inputs.slice(2).join('') : inputs.join('');
    const evOpts = S.events.filter((e) => !e.classId || e.classId === m.classId);
    const more = m.more ? (repeatField(m) + stepsEditor(m) +
      '<label class="field"><span class="lbl">For event</span><select class="inp" data-m="eventId"><option value="">None</option>' + evOpts.map((e) => '<option value="' + e.id + '"' + (m.eventId === e.id ? ' selected' : '') + '>' + esc(e.title) + '</option>').join('') + '</select></label>' +
      '<label class="field"><span class="lbl">Notes</span><textarea class="inp" data-m="notes">' + esc(m.notes) + '</textarea></label>'
    ) : '<button type="button" class="btn ghost" style="align-self:flex-start;padding:0" data-a="set" data-k="more" data-v="1">' + I.plus + 'Repeat, steps, event and notes</button>';
    return '<div class="sheet-head"><h2>New assignment</h2><button class="icon-btn" data-a="close" aria-label="Close">' + I.x + '</button></div>' +
      (ps.length ? '<div class="field"><span class="lbl">Class</span><div class="chips scroll">' + ps.map((x) => chip(m.classId === x.id, 'setclass', 'classId', x.id, classChip(x))).join('') + '</div></div>'
        : '<div class="banner"><div style="flex:1">No classes yet.</div><a class="btn sm" href="#/classes" data-a="close">Add classes</a></div>') +
      (presetsFor(m.classId).length ? '<div class="field"><span class="lbl">Preset</span><div class="chips scroll">' + presetsFor(m.classId).map((x) => chip(m.presetId === x.id, 'setpreset', 'presetId', x.id, esc(x.name))).join('') + '</div></div>' : '') +
      fieldHtml +
      '<div class="field"><span class="lbl">Due</span><div class="chips sm scroll">' + dueChips(m) + (m.due !== 'none' ? timeChip(m) : '') + '</div>' + ((m.due === 'pick' || ((m.dueTime || m.showTime) && m.due !== 'none')) ? '<div class="duebox">' + (m.due === 'pick' ? '<input type="date" class="inp" data-m="dueDate" value="' + esc(m.dueDate) + '" aria-label="Due date">' : '') + (m.due !== 'none' ? timeInput(m) : '') + '</div>' : '') + '</div>' +
      ddRow(m) +
      '<div class="preview"><div class="lbl">Will be saved as</div><div class="t" id="pv-t"></div><div class="small muted" id="pv-s"></div></div>' +
      more +
      '<div class="sheet-foot"><button class="btn" data-a="saveadd" data-v="another">' + I.plus + 'Save + new</button><button class="btn primary" data-a="saveadd">' + I.save + 'Save</button></div>';
  }
  function addPreview(m) {
    const d = buildDesc(preset(m.presetId), m.vals);
    const due = resolveDue(m);
    const tt = $('#pv-t'), ss = $('#pv-s'); if (!tt) return;
    tt.textContent = d || 'Fill in the boxes above';
    tt.style.color = d ? '' : 'var(--muted)';
    ss.textContent = [className(m.classId), due ? 'due ' + fmtMed(due) + (m.dueTime ? ' at ' + fmtTime(m.dueTime) : '') : 'no due date'].join(' · ');
  }
  function saveAdd(another) {
    const m = ui.sheet;
    const desc = buildDesc(preset(m.presetId), m.vals);
    if (!desc) { toast('Type at least one box first.'); const f = $('#sheet-root [data-focus]'); if (f) f.focus(); return; }
    const maxOrder = S.assignments.reduce((x, a) => Math.max(x, a.order), 0);
    const a = { id: uid(), order: maxOrder + 1, classId: m.classId, description: desc, presetId: m.presetId, fields: Object.assign({}, m.vals), types: m.types.slice(), progress: m.progress, turnedIn: m.turnedIn,
      assigned: today(), due: resolveDue(m), dueTime: m.due !== 'none' ? (m.dueTime || '') : '', eventId: m.eventId || null, notes: m.notes || '', subtasks: (m.subtasks || []).filter((x) => x.title.trim()).map((x) => ({ id: uid(), title: x.title.trim(), done: !!x.done })), photos: [], repeat: m.repeat || '', createdAt: Date.now() };
    S.assignments.push(a); S.settings.lastClass = m.classId;
    commit();
    toast('Added: ' + desc, () => { S.assignments = S.assignments.filter((x) => x.id !== a.id); commit(); });
    if (another) { m.vals = {}; m.subtasks = []; m.dueTime = ''; m.showTime = false; ui.fadeSheet = true; renderSheet(); const f = $('#sheet-root [data-focus]'); if (f && window.innerWidth > 760) f.focus(); }
    else closeSheet();
  }

  function sheetEdit(m) {
    const evOpts = S.events.filter((e) => !e.classId || e.classId === m.classId);
    return '<div class="sheet-head"><h2>Edit assignment</h2><button class="icon-btn" data-a="close" aria-label="Close">' + I.x + '</button></div>' +
      '<label class="field"><span class="lbl">Description</span><input class="inp" data-m="description" value="' + esc(m.description) + '" data-focus></label>' +
      '<label class="field"><span class="lbl">Class</span><select class="inp" data-m="classId"><option value="">No class</option>' + sortedPeriods().map((p) => '<option value="' + p.id + '"' + (m.classId === p.id ? ' selected' : '') + '>' + esc(p.code + ' ' + p.name) + '</option>').join('') + '</select>' + (period(m.classId) && period(m.classId).teacher ? '<span class="help">Teacher: ' + esc(period(m.classId).teacher) + '</span>' : '') + '</label>' +
      (m.archived ? '<div class="banner">' + I.archive + '<div style="flex:1">This task is archived.</div><button class="btn sm" data-a="unarchive">Unarchive</button></div>' : '') +
      ddRow(m) +
      '<div class="field"><span class="lbl">Due</span><div class="duebox"><input type="date" class="inp" data-m="due" value="' + esc(m.due || '') + '" aria-label="Due date">' + timeInput(m) + '</div>' +
      '<div class="chips sm scroll">' + chip(false, 'duequick', 'due', 'next', 'Next class') + chip(false, 'duequick', 'due', 'tomorrow', 'Tomorrow') + timeChip(m) + chip(false, 'duequick', 'due', 'none', 'No date') + '</div></div>' +
      '<label class="field inline"><span class="lbl">Assigned</span><input type="date" class="inp" data-m="assigned" value="' + esc(m.assigned || '') + '"></label>' +
      photoStrip(m) +
      '<div class="field"><span class="lbl">Notes from class</span>' + (m.log && m.log.length ? '<div class="notes">' + noteList(m, true) + '</div>' : '') + '<button type="button" class="btn sm" style="align-self:flex-start" data-a="addnoteedit">' + I.plus + 'Add note</button></div>' +
      repeatField(m) +
      stepsEditor(m) +
      '<label class="field"><span class="lbl">For event</span><select class="inp" data-m="eventId"><option value="">None</option>' + evOpts.map((e) => '<option value="' + e.id + '"' + (m.eventId === e.id ? ' selected' : '') + '>' + esc(e.title) + '</option>').join('') + '</select></label>' +
      '<label class="field"><span class="lbl">Grade (optional)</span><input class="inp" data-m="grade" value="' + esc(m.grade || '') + '" placeholder="95%, 18/20, A-"></label>' +
      '<label class="field"><span class="lbl">Details</span><textarea class="inp" data-m="notes">' + esc(m.notes || '') + '</textarea></label>' +
      (m.subtasks && m.subtasks.length ? '' : '<label class="field"><span class="lbl">Make this a step of another task</span><select class="inp" data-m="parentId"><option value="">Keep as its own task</option>' + S.assignments.filter((x) => x.id !== m.id && x.turnedIn !== 'yes').sort((x, y) => (x.classId === m.classId ? -1 : 0) - (y.classId === m.classId ? -1 : 0) || byOrder(x, y)).map((x) => '<option value="' + x.id + '"' + (m.parentId === x.id ? ' selected' : '') + '>' + esc((period(x.classId) ? period(x.classId).code + ' · ' : '') + x.description) + '</option>').join('') + '</select></label>') +
      '<div class="field"><span class="lbl">Priority · #' + (S.assignments.find((a) => a.id === m.id) || {}).order + '</span><div class="chips">' +
      ['top', 'up', 'down', 'bottom'].map((h) => '<button type="button" class="chip" data-a="move" data-v="' + h + '">' + I[h] + { top: 'To top', up: 'Up', down: 'Down', bottom: 'To bottom' }[h] + '</button>').join('') + '</div></div>' +
      '<div class="sheet-foot"><button class="btn danger" data-a="deltask">' + I.trash + 'Delete</button><button class="btn primary" data-a="saveedit">' + I.save + 'Save</button></div>';
  }

  function sheetEvent(m) {
    const linked = m.id ? S.assignments.filter((a) => a.eventId === m.id) : [];
    return '<div class="sheet-head"><h2>' + (m.isNew ? 'New event' : 'Edit event') + '</h2><button class="icon-btn" data-a="close" aria-label="Close">' + I.x + '</button></div>' +
      '<div class="field"><span class="lbl">Type</span><div class="chips">' + EVENT_TYPES.map((x) => chip(m.type === x.k, 'evtype', 'type', x.k, I[x.i] + esc(x.k))).join('') + '</div></div>' +
      '<label class="field"><span class="lbl">Title</span><input class="inp" data-m="title" value="' + esc(m.title) + '" placeholder="' + (m.type === 'Half day' || m.type === 'No school' ? m.type : 'Ch. 5 test') + '" data-focus></label>' +
      '<div class="field"><span class="lbl">Class</span><div class="chips scroll">' + chip(!m.classId, 'set', 'classId', '', 'General (no class)') + sortedPeriods().map((p) => chip(m.classId === p.id, 'set', 'classId', p.id, classChip(p))).join('') + '</div></div>' +
      '<div class="two"><label class="field"><span class="lbl">Date (blank = not set yet)</span><input type="date" class="inp" data-m="date" value="' + esc(m.date || '') + '"></label>' +
      '<label class="field"><span class="lbl">Time (optional)</span><input type="time" class="inp" data-m="time" value="' + esc(m.time || '') + '"></label></div>' +
      (m.type === 'No school' ? '<div class="help">This day is skipped when counting ' + DN() + ' days.</div>' : '') +
      '<label class="field"><span class="lbl">Grade (optional)</span><input class="inp" data-m="grade" value="' + esc(m.grade || '') + '" placeholder="95%, 18/20, A-"></label>' +
      '<label class="field"><span class="lbl">Notes</span><textarea class="inp" data-m="notes">' + esc(m.notes || '') + '</textarea></label>' +
      (m.isNew ? '' : '<div class="field"><span class="lbl">Prep tasks</span>' + (linked.map((a) => taskRow(a)).join('') || '<div class="empty">None linked yet.</div>') + '<button type="button" class="btn sm" style="align-self:flex-start" data-a="addprep">' + I.plus + 'Prep task</button></div>') +
      '<div class="sheet-foot">' + (m.isNew ? '' : '<button class="btn danger" data-a="delevent">' + I.trash + 'Delete</button>') + '<button class="btn primary" data-a="saveevent">' + I.save + 'Save</button></div>';
  }

  function sheetWeek(m) {
    const optBtn = (w, v, label) => '<button type="button" class="wbtn ' + (m.week[w] === v ? 'on ' + (v === 'alt' ? 'alt' : '') : '') + '"' + (m.week[w] === v && v !== 'alt' ? ' style="background:var(--h-' + m.hues[v] + '-bg);color:var(--h-' + m.hues[v] + '-fg)"' : '') + ' data-a="wkset" data-k="' + w + '" data-v="' + v + '">' + label + '</button>';
    const names = '<div class="two"><label class="field"><span class="lbl">First day name</span><input class="inp" data-m="labels.red" value="' + esc(m.labels.red) + '" placeholder="Red"></label><label class="field"><span class="lbl">Second day name</span><input class="inp" data-m="labels.black" value="' + esc(m.labels.black) + '" placeholder="Black"></label></div>' +
      '<div class="two"><div class="field"><span class="lbl">Color</span><div class="swatches">' + CLASS_HUES.concat(['gray']).map((h) => '<button type="button" class="sw sm ' + (m.hues.red === h ? 'on' : '') + '" data-a="set" data-k="hues.red" data-v="' + h + '" style="background:var(--h-' + h + '-fg)" aria-label="' + h + '"></button>').join('') + '</div></div>' +
      '<div class="field"><span class="lbl">Color</span><div class="swatches">' + CLASS_HUES.concat(['gray']).map((h) => '<button type="button" class="sw sm ' + (m.hues.black === h ? 'on' : '') + '" data-a="set" data-k="hues.black" data-v="' + h + '" style="background:var(--h-' + h + '-fg)" aria-label="' + h + '"></button>').join('') + '</div></div></div>';
    const R = esc(m.labels.red || 'Red'), B = esc(m.labels.black || 'Black');
    let body = '<div class="sheet-head"><h2>Your week</h2><button class="icon-btn" data-a="close" aria-label="Close">' + I.x + '</button></div>' +
      '<div class="field"><span class="lbl">What are your two days called?</span><div class="help">Most schools use Red/Black or A/B.</div></div>' + names +
      '<div class="divider"></div>' +
      '<div class="field"><span class="lbl">How do they repeat?</span><div class="seg">' + '<button class="' + (m.pattern === 'weekly' ? 'on' : '') + '" data-a="set" data-k="pattern" data-v="weekly">Same each week</button><button class="' + (m.pattern === 'daily' ? 'on' : '') + '" data-a="set" data-k="pattern" data-v="daily">Alternate daily</button></div></div>';
    if (m.pattern === 'weekly') {
      body += '<div class="wk-rows">' + [1, 2, 3, 4, 5].map((w) => '<div class="wk-row"><span class="wk-d">' + DOWL[w] + '</span><div class="wk-opts">' + optBtn(w, 'red', R) + optBtn(w, 'black', B) + optBtn(w, 'alt', 'Switches') + '</div></div>').join('') + '</div>' +
        '<div class="help">Pick <b>Switches</b> for a day that flips between ' + R + ' and ' + B + ' every week.</div>';
      if (Object.values(m.week).includes('alt')) {
        let d = today(); for (let i = 0; i < 14 && m.week[pd(d).getDay()] !== 'alt'; i++) d = addDays(d, 1);
        body += '<div class="field"><span class="lbl">Which is ' + esc(fmtMed(d)) + '?</span><div class="seg"><button class="' + (m.altDay === 'red' && m.altDate === d ? 'on' : '') + '" data-a="wkalt" data-k="' + d + '" data-v="red">' + R + '</button><button class="' + (m.altDay === 'black' && m.altDate === d ? 'on' : '') + '" data-a="wkalt" data-k="' + d + '" data-v="black">' + B + '</button></div></div>';
      }
    } else {
      const d = isSchoolDay(today()) ? today() : nextSchoolDay(today());
      body += '<div class="field"><span class="lbl">Which is ' + (d === today() ? 'today' : esc(fmtMed(d))) + '?</span><div class="seg"><button class="' + (m.anchorDay === 'red' && m.anchorDate === d ? 'on' : '') + '" data-a="wkanchor" data-k="' + d + '" data-v="red">' + R + '</button><button class="' + (m.anchorDay === 'black' && m.anchorDate === d ? 'on' : '') + '" data-a="wkanchor" data-k="' + d + '" data-v="black">' + B + '</button></div><div class="help">Every school day after that alternates. No school days are skipped.</div></div>';
    }
    return body + '<div class="sheet-foot"><button class="btn" data-a="close">Cancel</button><button class="btn primary" data-a="saveweek">' + I.save + 'Save</button></div>';
  }
  function sheetPeriod(m) {
    return '<div class="sheet-head"><h2>' + (m.isNew ? 'New class' : 'Edit class') + '</h2><button class="icon-btn" data-a="close" aria-label="Close">' + I.x + '</button></div>' +
      (isAB() ? '<div class="field"><span class="lbl">Meets on</span><div class="chips">' + chip(m.day === 'red', 'set', 'day', 'red', dayName('red') + ' days') + chip(m.day === 'black', 'set', 'day', 'black', dayName('black') + ' days') + chip(m.day === 'every', 'set', 'day', 'every', 'Every day') + '</div></div>' : '') +
      '<div class="two"><label class="field"><span class="lbl">Period code</span><input class="inp" data-m="code" value="' + esc(m.code) + '" placeholder="' + (isAB() ? 'R1' : 'P1') + '" data-focus></label>' +
      '<label class="field"><span class="lbl">Short name</span><input class="inp" data-m="short" value="' + esc(m.short) + '" placeholder="Alg 2"></label></div>' +
      '<div class="two"><label class="field"><span class="lbl">Class name</span><input class="inp" data-m="name" value="' + esc(m.name) + '" placeholder="Algebra 2"></label>' +
      '<label class="field"><span class="lbl">Teacher (optional)</span><input class="inp" data-m="teacher" value="' + esc(m.teacher || '') + '" placeholder="Mrs. Lopez"></label></div>' +
      '<div class="field"><span class="lbl">Color</span><div class="swatches">' + CLASS_HUES.map((h) => '<button type="button" class="sw ' + (m.color === h ? 'on' : '') + '" data-a="set" data-k="color" data-v="' + h + '" style="background:var(--h-' + h + '-fg)" aria-label="' + h + '"></button>').join('') + '</div></div>' +
      '<div class="sheet-foot">' + (m.isNew ? '' : '<button class="btn danger" data-a="delperiod">' + I.trash + 'Delete</button>') + '<button class="btn primary" data-a="saveperiod">' + I.save + 'Save</button></div>';
  }

  function sheetPreset(m) {
    const rows = m.fields.map((f, i) => '<div class="field-row"><input class="inp" data-m="fields.' + i + '.label" value="' + esc(f.label) + '" placeholder="Label (Pages)" aria-label="Box label"><input class="inp" data-m="fields.' + i + '.prefix" value="' + esc(f.prefix) + '" placeholder="Prefix (pg.)" aria-label="Prefix"><button type="button" class="icon-btn" data-a="delfield" data-v="' + i + '" aria-label="Remove box">' + I.x + '</button></div>').join('');
    const ex = buildDesc(m, m.fields.map((f) => (f.label ? f.label.toLowerCase() : '')));
    return '<div class="sheet-head"><h2>' + (m.isNew ? 'New preset' : 'Edit preset') + '</h2><button class="icon-btn" data-a="close" aria-label="Close">' + I.x + '</button></div>' +
      '<label class="field"><span class="lbl">Name</span><input class="inp" data-m="name" value="' + esc(m.name) + '" placeholder="Homework" data-focus></label>' +
      '<label class="field"><span class="lbl">Fixed text at the start (optional)</span><input class="inp" data-m="title" value="' + esc(m.title) + '" placeholder="Study guide"></label>' +
      '<div class="field"><span class="lbl">Boxes to fill in</span>' + rows + '<button type="button" class="btn sm" style="align-self:flex-start" data-a="addfield">' + I.plus + 'Box</button></div>' +
      '<div class="preview"><div class="lbl">Example</div><div class="t">' + esc(ex || '—') + '</div></div>' +
      '<div class="field"><span class="lbl">Classes (none picked = all)</span><div class="chips">' + sortedPeriods().map((p) => chip(m.classIds.includes(p.id), 'toggle', 'classIds', p.id, classChip(p))).join('') + '</div></div>' +
      '<div class="two"><div class="field"><span class="lbl">Default type</span>' + dd('types', 'sheet', m.types, true) + '</div><div class="field"><span class="lbl">Default progress</span>' + dd('prog', 'sheet', m.progress, true) + '</div></div>' +
      '<div class="field"><span class="lbl">Default due</span><div class="chips">' + chip(m.due === 'next', 'set', 'due', 'next', 'Next class') + chip(m.due === 'tomorrow', 'set', 'due', 'tomorrow', 'Tomorrow') + chip(m.due === 'none', 'set', 'due', 'none', 'None') + '</div></div>' +
      '<div class="sheet-foot">' + (m.isNew ? '' : '<button class="btn danger" data-a="delpreset">' + I.trash + 'Delete</button>') + '<button class="btn primary" data-a="savepreset">' + I.save + 'Save</button></div>';
  }

  function renderSheet() {
    const root = $('#sheet-root');
    const m = ui.sheet;
    if (!m) { root.innerHTML = ''; document.body.style.overflow = ''; return; }
    const prev = root.querySelector('.sheet'); const top = prev ? prev.scrollTop : 0;
    const body = { add: sheetAdd, edit: sheetEdit, event: sheetEvent, period: sheetPeriod, preset: sheetPreset, week: sheetWeek, archive: sheetArchive, admindel: sheetAdminDel, adminmanage: sheetAdminManage, note: sheetNote }[m.kind](m);
    const fade = ui.fadeSheet; ui.fadeSheet = false;
    if (prev && prev.dataset.kind === m.kind) {
      prev.innerHTML = '<div class="grabber"></div><div class="sheet-body' + (fade ? ' fade' : '') + '">' + body + '</div>';
    } else {
      root.innerHTML = '<div class="scrim" data-a="scrim"><div class="sheet" role="dialog" aria-modal="true" data-kind="' + m.kind + '"><div class="grabber"></div><div class="sheet-body">' + body + '</div></div></div>';
    }
    root.querySelector('.sheet').scrollTop = top;
    document.body.style.overflow = 'hidden';
    if (m.kind === 'add') addPreview(m);
    ui.lastPaint = Date.now();
    requestAnimationFrame(() => updateFades(root));
    root.querySelectorAll('.chips.scroll .chip.on').forEach((c) => { const box = c.parentElement; const x = c.offsetLeft - box.offsetLeft; if (x + c.offsetWidth > box.clientWidth) box.scrollLeft = x - 12; });
  }

  // ---------- Dropdown menus ----------
  function menuValue(mn) {
    if (mn.target === 'sheet') return ui.sheet[mn.kind === 'prog' ? 'progress' : mn.kind === 'turn' ? 'turnedIn' : 'types'];
    const a = S.assignments.find((x) => x.id === mn.target.slice(5));
    return a ? a[mn.kind === 'prog' ? 'progress' : mn.kind === 'turn' ? 'turnedIn' : 'types'] : null;
  }
  function openMenu(btn) {
    ui.menu = { kind: btn.dataset.kind, target: btn.dataset.target, rect: btn.getBoundingClientRect() };
    renderMenu();
  }
  function openContext(id, x, y) {
    if (!S.assignments.find((a) => a.id === id)) return;
    ui.menu = { kind: 'ctx', target: 'task:' + id, rect: { left: x, right: x, top: y, bottom: y } };
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
    renderMenu();
  }
  function openAcctMenu(el, x, y) {
    ui.menu = { kind: 'actx', target: el.dataset.acct, pin: el.dataset.pin === '1', rect: { left: x, right: x, top: y, bottom: y } };
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
    renderMenu();
  }
  function closeMenu() { ui.menu = null; const r = $('#menu-root'); if (r) r.innerHTML = ''; }
  function menuModel(mn) {
    if (mn.kind === 'prog' || mn.kind === 'turn' || mn.kind === 'types') {
      const val = menuValue(mn), multi = mn.kind === 'types';
      const list = mn.kind === 'prog' ? PROG : mn.kind === 'turn' ? TURN : TYPES;
      return { head: mn.kind === 'prog' ? 'Progress' : mn.kind === 'turn' ? 'Turned in' : 'Type (pick any)', multi,
        items: list.map((o) => ({ v: o.k, on: multi ? (val || []).includes(o.k) : val === o.k, label: '<span class="pill h-' + o.h + '">' + esc(o.n) + '</span>', d: o.d })) };
    }
    if (mn.kind === 'filteradd') {
      return { head: 'Filter by', items: FILTER_KEYS.filter((k) => k !== 'event' || S.events.length).map((k) => ({ v: k, label: FILTER_NAMES[k], on: false })) };
    }
    if (mn.kind.startsWith('fval-')) {
      const key = mn.kind.slice(5), cur = ui.work[key] || (key === 'sort' ? 'priority' : '');
      return { head: key === 'sort' ? 'Sort by' : FILTER_NAMES[key], items: filterOpts(key).map((o) => ({ v: o.k, on: cur === o.k, label: o.h ? '<span class="pill h-' + o.h + '">' + esc(o.n) + '</span>' : esc(o.n) })) };
    }
    if (mn.kind === 'hctx') return holdModel(mn.target);
    if (mn.kind === 'actx') {
      const n = mn.target, me = actor(), hasPin = mn.pin;
      const it = (v, icon, label, cls) => ({ v, label: '<span class="ctx-i ' + (cls || '') + '">' + I[icon] + esc(label) + '</span>', plain: true });
      const items = [];
      if (canLogin(me, n)) items.push(it('adminopen', 'arrowR', 'Open (sign in as ' + n + ')'));
      if (canView(me, n, hasPin)) items.push(it('adminview', 'eye', 'View (read only)'));
      if (canSetRank(me, n) || (canFlags(me) && n !== FOUNDER)) items.push(it('adminmanage', 'gear', 'Rank and settings…'));
      if (canLogin(me, n)) items.push(it('adminpin', 'lock', hasPin ? 'Reset PIN' : 'Add a PIN'));
      if (canDelete(me, n)) { if (items.length) items.push({ sep: true }); items.push(it('admindel', 'trash', 'Delete', 'danger')); }
      if (!items.length) items.push({ v: 'none', label: '<span class="ctx-i muted">' + (n === me ? 'This is you' : 'Your rank can\'t change this account') + '</span>', plain: true });
      return { head: n, items };
    }
    if (mn.kind === 'ctx') {
      const a = S.assignments.find((x) => x.id === mn.target.slice(5)); if (!a) return { items: [] };
      const it = (v, icon, label, cls) => ({ v, label: '<span class="ctx-i ' + (cls || '') + '">' + I[icon] + esc(label) + '</span>', plain: true });
      const sep = { sep: true };
      const items = [];
      // group 1: working state
      if (a.progress !== 'done') items.push(a.progress === 'doing' ? it('c-next', 'undo', 'Stop working on it') : it('c-doing', 'play', 'Start'));
      if (a.progress !== 'waiting') items.push(it('c-wait', 'inbox', 'Waiting on something'));
      if (items.length) items.push(sep);
      // group 2: finish / turn in
      items.push(a.progress !== 'done' ? it('c-done', 'check', 'Finish') : it('c-undone', 'undo', 'Mark not done'));
      items.push(a.turnedIn === 'yes' ? it('c-unturn', 'undo', 'Mark not turned in') : it('c-turn', 'send', 'Turn in'));
      items.push(it('c-photo', 'camera', a.photos.length ? 'Add photo (' + a.photos.length + ')' : 'Add photo'));
      items.push(it('c-note', 'pencil', a.log && a.log.length ? 'Add note (' + a.log.length + ')' : 'Add note'));
      items.push(sep, it('c-top', 'top', 'Move to top'), it('c-reorder', 'sort', 'Reorder…'), it('c-edit', 'pencil', 'Edit'), sep, it('c-dup', 'plus', 'Duplicate', 'blue'), it('c-del', 'trash', 'Delete', 'danger'));
      return { head: a.description, items };
    }
    return { items: [] };
  }
  function renderMenu() {
    let root = $('#menu-root');
    if (!root) { root = document.createElement('div'); root.id = 'menu-root'; document.body.appendChild(root); }
    const mn = ui.menu; if (!mn) { root.innerHTML = ''; return; }
    const md = menuModel(mn);
    root.innerHTML = '<div class="menu ' + (mn.kind === 'ctx' ? 'ctx' : '') + '" role="menu">' + (md.head ? '<div class="mh">' + esc(md.head) + '</div>' : '') + md.items.map((o) => o.sep ? '<div class="msep" role="separator"></div>' :
      '<button class="mi" role="menuitem" data-a="pick" data-v="' + esc(o.v) + '">' + (o.plain ? '' : '<span class="ck">' + (o.on ? I.check : '') + '</span>') + '<span class="mi-t"><span>' + o.label + '</span>' + (o.d ? '<span class="mi-d">' + esc(o.d) + '</span>' : '') + '</span></button>').join('') +
      (md.multi ? '<button class="mi" data-a="menuclose" style="justify-content:center;font-weight:600;color:var(--accent)">Done</button>' : '') + '</div>';
    const el = root.firstChild, r = mn.rect, vw = window.innerWidth, vh = window.innerHeight;
    const w = el.offsetWidth, h = el.offsetHeight;
    let left = Math.min(Math.max(12, r.left), vw - w - 12);
    let top = r.bottom + 6;
    if (top + h > vh - 12) top = Math.max(12, r.top - h - 6);
    el.style.left = left + 'px'; el.style.top = top + 'px';
    updateFades(root);
    ui.lastPaint = Date.now(); ui.menuY = window.scrollY;
  }
  function pickMenu(v) {
    const mn = ui.menu; if (!mn) return;
    if (mn.kind === 'filteradd') { ui.menu = { kind: 'fval-' + v, target: 'filter', rect: mn.rect }; return renderMenu(); }
    if (mn.kind.startsWith('fval-')) { const key = mn.kind.slice(5); ui.work[key] = v; if (key !== 'sort') ui.workView = ''; closeMenu(); return render(); }
    if (mn.kind === 'ctx') { closeMenu(); return ctxAction(mn.target.slice(5), v); }
    if (mn.kind === 'hctx') { const sp = mn.target; closeMenu(); return holdAction(sp, v); }
    if (mn.kind === 'actx') { const n = mn.target; closeMenu(); if (v === 'none') return; const b = document.createElement('button'); b.dataset.a = v; b.dataset.v = n; b.style.display = 'none'; document.body.appendChild(b); b.click(); b.remove(); return; }
    const key = mn.kind === 'prog' ? 'progress' : mn.kind === 'turn' ? 'turnedIn' : 'types';
    const obj = mn.target === 'sheet' ? ui.sheet : S.assignments.find((x) => x.id === mn.target.slice(5));
    if (!obj) return closeMenu();
    if (mn.kind === 'types') { const arr = obj.types; const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); }
    else obj[key] = v;
    if (mn.kind === 'prog' && v === 'done' && obj.turnedIn === 'no' && obj.types && obj.types.length && obj.types.every((x) => x === 'study' || x === 'talk' || x === 'maybe')) obj.turnedIn = 'na';
    if (mn.target === 'sheet') renderSheet(); else commit();
    if (mn.kind === 'types') {
      const sel = '[data-a="menu"][data-kind="types"][data-target="' + mn.target + '"]';
      const btn = document.querySelector((mn.target === 'sheet' ? '#sheet-root ' : '#app ') + sel);
      if (btn) mn.rect = btn.getBoundingClientRect();
      renderMenu();
    } else {
      if (mn.target !== 'sheet') toast((obj.description || 'Task') + ': ' + (mn.kind === 'prog' ? progOf(v).n : turnOf(v).n));
      closeMenu();
    }
  }
  function ctxAction(id, v) {
    const t = S.assignments.find((x) => x.id === id); if (!t) return;
    const prev = JSON.parse(JSON.stringify(t));
    const undo = () => { Object.assign(t, prev); commit(); };
    switch (v) {
      case 'c-doing': t.progress = 'doing'; commit(); toast('Started: ' + t.description, undo); break;
      case 'c-next': t.progress = 'next'; commit(); toast('Moved back to Up next', undo); break;
      case 'c-done': t.progress = 'done'; if (t.subtasks) t.subtasks.forEach((x) => (x.done = true)); if (t.turnedIn === 'no' && t.types.length && t.types.every((x) => x === 'study' || x === 'talk' || x === 'maybe')) t.turnedIn = 'na'; commit(); toast('Finished: ' + t.description, undo); break;
      case 'c-undone': t.progress = 'doing'; commit(); toast('Marked not done', undo); break;
      case 'c-turn': t.turnedIn = 'yes'; if (t.progress !== 'done') t.progress = 'done'; commit(); toast('Turned in: ' + t.description, undo); break;
      case 'c-unturn': t.turnedIn = 'no'; commit(); toast('Marked not turned in', undo); break;
      case 'c-wait': t.progress = 'waiting'; commit(); toast('Waiting: ' + t.description, undo); break;
      case 'c-photo': pickPhotos(id); break;
      case 'c-top': { const ut = orderUndo(); moveTask(id, 'top'); toast('Moved to the top', ut); break; }
      case 'c-reorder': ui.reorder = true; ui.flash = id; if (route() !== 'work') location.hash = '#/work'; else render(); setTimeout(() => { const r = document.querySelector('[data-row="' + id + '"]'); if (r) r.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => { ui.flash = null; }, 1500); }, 60); break;
      case 'c-note': openSheet({ kind: 'note', id: t.id, draft: '' }); break;
      case 'c-edit': openSheet(Object.assign({ kind: 'edit' }, JSON.parse(JSON.stringify(t)))); break;
      case 'c-dup': { const c = JSON.parse(JSON.stringify(t)); c.id = uid(); c.order = S.assignments.reduce((x, a) => Math.max(x, a.order), 0) + 1; c.turnedIn = c.turnedIn === 'yes' ? 'no' : c.turnedIn; c.progress = 'todo'; c.grade = ''; c.photos = []; (c.subtasks || []).forEach((x) => { x.id = uid(); x.done = false; }); S.assignments.push(c); commit(); toast('Duplicated: ' + c.description); break; }
      case 'c-del': { const idx = S.assignments.indexOf(t); S.assignments.splice(idx, 1); commit(); toast('Deleted: ' + t.description, () => { S.assignments.splice(idx, 0, t); commit(); }); break; }
    }
  }

  // ---------- Photos (proof of homework) ----------
  const fmtStamp = (ms) => { const d = new Date(ms); return DOW[d.getDay()] + ' ' + MON[d.getMonth()] + ' ' + d.getDate() + ', ' + fmtTime(pad(d.getHours()) + ':' + pad(d.getMinutes())); };
  function shrinkImage(file, maxSide, quality) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file); const img = new Image();
      img.onload = () => {
        const k = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        let q = quality, out = c.toDataURL('image/jpeg', q);
        while (out.length > 700000 && q > 0.35) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
        res({ data: out, w: c.width, h: c.height });
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad image')); };
      img.src = url;
    });
  }
  function pickPhotos(taskId) {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true;
    inp.onchange = async () => {
      const files = [...inp.files]; if (!files.length) return;
      toast('Adding ' + (files.length > 1 ? files.length + ' photos' : 'photo') + '…');
      let added = 0;
      for (const f of files) {
        try {
          const big = await shrinkImage(f, 1600, 0.72), thumb = await shrinkImage(f, 160, 0.6);
          const pid = uid().replace(/[^a-z0-9]/g, ''), key = user + '__' + pid, at = Date.now();
          await P.store.savePhoto(key, { owner: user, data: big.data, at });
          const t = S.assignments.find((x) => x.id === taskId); if (!t) continue;
          t.photos.push({ id: pid, key, at, thumb: thumb.data, w: big.w, h: big.h });
          if (ui.sheet && ui.sheet.id === taskId) ui.sheet.photos = JSON.parse(JSON.stringify(t.photos));
          added++;
        } catch (e) { console.warn(e); toast("Couldn't add that photo."); }
      }
      if (added) { commit(); if (ui.sheet && ui.sheet.id === taskId) renderSheet(); toast(added === 1 ? 'Photo added.' : added + ' photos added.'); }
    };
    inp.click();
  }
  function photoStrip(m) {
    return '<div class="field"><span class="lbl">Photos</span><div class="photos">' + (m.photos || []).map((ph) => '<button type="button" class="ph-thumb" data-a="viewphoto" data-id="' + m.id + '" data-v="' + ph.id + '"><img src="' + ph.thumb + '" alt="Photo from ' + esc(fmtStamp(ph.at)) + '"><span>' + esc(fmtStamp(ph.at)) + '</span></button>').join('') +
      '<button type="button" class="ph-add" data-a="addphoto" data-id="' + m.id + '">' + I.camera + '<span>Add photo</span></button></div><div class="help">Proof you did it. Each photo keeps the date and time it was added.</div></div>';
  }
  async function viewPhoto(taskId, pid) {
    const t = S.assignments.find((x) => x.id === taskId); const ph = t && t.photos.find((x) => x.id === pid); if (!ph) return;
    let v = $('#viewer'); if (!v) { v = document.createElement('div'); v.id = 'viewer'; document.body.appendChild(v); }
    v.innerHTML = '<div class="viewer" data-a="closeviewer"><div class="viewer-top"><div><b>' + esc(t.description) + '</b><div class="small">' + esc(fmtStamp(ph.at)) + '</div></div><button class="icon-btn" data-a="closeviewer" aria-label="Close">' + I.x + '</button></div>' +
      '<img class="viewer-img" src="' + ph.thumb + '" alt="">' +
      '<div class="viewer-bot"><button class="btn danger" data-a="delphoto" data-id="' + taskId + '" data-v="' + pid + '">' + I.trash + 'Delete photo</button></div></div>';
    try { const rec = await P.store.loadPhoto(ph.key); const img = v.querySelector('.viewer-img'); if (rec && img) img.src = rec.data; } catch (e) { toast("Couldn't load the full photo."); }
  }

  // ---------- Scroll hints ----------
  function updateFades(root) {
    (root || document).querySelectorAll('.chips.scroll, .fchips, .views').forEach((el) => {
      const can = el.scrollWidth > el.clientWidth + 2;
      el.classList.toggle('fade-l', can && el.scrollLeft > 4);
      el.classList.toggle('fade-r', can && el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    });
    document.querySelectorAll('.sheet, #menu-root .menu').forEach((el) => {
      const can = el.scrollHeight > el.clientHeight + 2;
      el.classList.toggle('more-above', can && el.scrollTop > 8);
      el.classList.toggle('more-below', can && el.scrollTop + el.clientHeight < el.scrollHeight - 8);
    });
  }
  document.addEventListener('scroll', (e) => { const t = e.target; if (t && t.classList && (t.matches('.chips.scroll, .fchips, .views, .sheet, .menu'))) updateFades(t.parentElement || document); }, true);
  window.addEventListener('resize', () => updateFades());

  // ---------- Main render ----------
  function route() { return (location.hash.replace(/^#\/?/, '').split('?')[0]) || 'dashboard'; }
  function render(keepSheet) {
    const app = $('#app');
    if (!S) { app.innerHTML = pageLogin(); ensureToggle(); return; }
    if (S.settings.onboarded === false) { app.innerHTML = pageOnboard(); ensureToggle(); return; }
    const r = route();
    const page = { dashboard: pageDashboard, calendar: pageCalendar, timeline: pageTimeline, work: pageWork, events: () => { ui.tlKind = 'events'; return pageTimeline(); }, classes: pageClasses, presets: pageClasses, settings: pageSettings, more: pageMore, admin: () => (rankOf(actor()) >= 1 ? pageAdmin() : pageMore()) }[r] || pageDashboard;
    const focusW = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.w : null;
    const caret = focusW === 'q' ? document.activeElement.selectionStart : null;
    app.innerHTML = shell(page());
    ensureToggle();
    ui.lastPaint = Date.now();
    requestAnimationFrame(() => updateFades());
    if (focusW) { const el = $('[data-w="' + focusW + '"]'); if (el) { el.focus(); if (caret != null) el.setSelectionRange(caret, caret); } }
    if (!keepSheet && ui.sheet && ui.sheet.kind === 'edit' && !S.assignments.find((a) => a.id === ui.sheet.id)) closeSheet();
  }
  function ensureToggle() {
    if (!$('#mode-toggle')) { const b = document.createElement('button'); b.id = 'mode-toggle'; b.className = 'mode-toggle'; b.dataset.a = 'togglemode'; document.body.appendChild(b); }
    applyTheme();
  }

  // ---------- Model binding ----------
  function setPath(obj, path, val) {
    const ks = path.split('.'); let o = obj;
    for (let i = 0; i < ks.length - 1; i++) { const k = ks[i]; if (o[k] == null) o[k] = {}; o = o[k]; }
    o[ks[ks.length - 1]] = val;
  }

  // ---------- Events ----------
  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (f.dataset.form === 'login') { e.preventDefault(); doLogin(f.name.value, f.pin.value.trim()); }
    if (f.dataset.form === 'quick') { e.preventDefault(); doQuickAdd(f.q.value); }
  });

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.a2 === 'weekday') { S.settings.schedule.week[el.dataset.w2] = el.value; commit(); }
    if (el.dataset.a2 === 'accent') { S.settings.accent = el.value; applyTheme(); commit(); }
    if (el.dataset.a2 === 'tljump' && el.value) { ui.tlStart = el.value; ui.keepKind = true; render(); }
    if (el.dataset.a2 === 'remat' && el.value) { S.settings.reminders.nightAt = el.value; commit(); }
  });

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.qa !== undefined) { ui.qaText = el.value; const pv = $('#qa-pv'); if (pv) { pv.hidden = !el.value; pv.innerHTML = quickPreview(el.value); } return; }
    if (el.dataset.ob && ui.ob) { const [i, k] = el.dataset.ob.split('.'); obRows()[+i][k] = el.value; return; }
    if (el.dataset.m && ui.sheet) {
      setPath(ui.sheet, el.dataset.m, el.value);
      if (ui.sheet.kind === 'add') addPreview(ui.sheet);
      if (el.dataset.live !== undefined) renderSheet();
      if (el.dataset.adel !== undefined) adelTick();
      if ((ui.sheet.kind === 'edit' && el.dataset.m === 'classId')) renderSheet();
      return;
    }
    if (el.dataset.w) {
      ui.work[el.dataset.w] = el.value; ui.workView = '';
      if (el.tagName === 'SELECT') render(); else { clearTimeout(ui.qT); ui.qT = setTimeout(() => render(), 150); }
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.acct) { e.preventDefault(); const r = e.target.getBoundingClientRect(); openAcctMenu(e.target, r.left + 40, r.bottom - 6); return; }
    if (e.key === 'Escape') { const vw = $('#viewer'); if (vw && vw.innerHTML) { vw.innerHTML = ''; return; } if (ui.menu) { closeMenu(); return; } if (ui.sheet) { closeSheet(); return; } }
    if (e.key === 'Enter' && ui.sheet && ui.sheet.kind === 'add' && e.target.dataset && e.target.dataset.m && e.target.dataset.m.startsWith('vals.')) {
      e.preventDefault();
      const inputs = [...document.querySelectorAll('#sheet-root [data-m^="vals."]')];
      const i = inputs.indexOf(e.target);
      if (i < inputs.length - 1) inputs[i + 1].focus(); else saveAdd(e.shiftKey);
      return;
    }
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (!typing && S && !ui.sheet && (e.key === 'n' || e.key === 'N') && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); openSheet(newAdd()); }
  });
  let lastPhone = window.innerWidth <= 760;
  window.addEventListener('resize', () => { closeMenu(); const ph = window.innerWidth <= 760; if (ph !== lastPhone && S && route() === 'calendar') render(true); lastPhone = ph; });
  // swipe months on the calendar
  let sw0 = null;
  document.addEventListener('touchstart', (e) => { if (e.target.closest('.cal-grid') && e.touches.length === 1) sw0 = { x: e.touches[0].clientX, y: e.touches[0].clientY }; else sw0 = null; }, { passive: true });
  document.addEventListener('touchend', (e) => { if (!sw0) return; const t = e.changedTouches[0], dx = t.clientX - sw0.x, dy = t.clientY - sw0.y; sw0 = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { const d = pd(ui.calMonth); d.setMonth(d.getMonth() + (dx < 0 ? 1 : -1)); ui.calMonth = ds(d); ui.swallowClick = true; setTimeout(() => (ui.swallowClick = false), 400); render(); } }, { passive: true });
  document.addEventListener('scroll', (e) => { if (!ui.menu || Date.now() - (ui.lastPaint || 0) < 250 || (e.target.closest && e.target.closest('#menu-root'))) return; if ((e.target === document || e.target === document.documentElement) && Math.abs(window.scrollY - (ui.menuY || 0)) < 40) return; closeMenu(); }, true);

  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-a]');
    if (ui.menu && !e.target.closest('#menu-root') && !(el && el.dataset.a === 'menu')) { closeMenu(); if (!el || el.dataset.a === 'scrim') return; }
    if (!el) return;
    const a = el.dataset.a, id = el.dataset.id, v = el.dataset.v, m = ui.sheet;
    if (a === 'scrim') { if (e.target === el) closeSheet(); return; }
    switch (a) {
      case 'undo': if (toastUndo) { toastUndo(); toastUndo = null; $('#toast').classList.remove('show'); } break;
      case 'menu': e.preventDefault(); e.stopPropagation(); if (ui.menu && ui.menu.target === el.dataset.target && ui.menu.kind === el.dataset.kind) closeMenu(); else openMenu(el); break;
      case 'pick': e.stopPropagation(); pickMenu(v); break;
      case 'menuclose': closeMenu(); break;
      case 'togglemode': setMode(currentMode() === 'dark' ? 'light' : 'dark'); break;
      case 'setmode': setMode(v); break;
      case 'close': closeSheet(); break;
      case 'add': e.preventDefault(); openSheet(newAdd(el.dataset.class)); break;
      case 'edit': {
        const t = S.assignments.find((x) => x.id === id); if (!t) return;
        openSheet(Object.assign({ kind: 'edit' }, JSON.parse(JSON.stringify(t))));
        break;
      }
      case 'setprog': { e.stopPropagation(); const t = S.assignments.find((x) => x.id === id); const prev = t.progress; t.progress = v; commit(); toast(t.description + ': ' + progOf(v).n, () => { t.progress = prev; commit(); }); break; }
      case 'turnin': { e.stopPropagation(); const t = S.assignments.find((x) => x.id === id); t.turnedIn = 'yes'; commit(); toast('Turned in: ' + t.description, () => { t.turnedIn = 'no'; commit(); }); break; }
      case 'answerday': answerDay(el.dataset.k, el.dataset.d, v); break;
      case 'swapday': { const cur = dayType(v); S.settings.overrides[v] = flip(cur); if (S.settings.overrides[v] === baseDayType(v)) delete S.settings.overrides[v]; commit(); toast('Today switched to a ' + dayName(flip(cur)) + ' day.', () => { if (flip(cur) === baseDayType(v)) S.settings.overrides[v] = cur; else delete S.settings.overrides[v]; commit(); }); break; }
      case 'clearov': delete S.settings.overrides[v]; commit(); break;
      case 'schedmode': S.settings.schedule.mode = v; commit(); break;
      case 'pattern': S.settings.schedule.pattern = v; commit(); break;
      case 'altday': { const [d, dt] = v.split('|'); S.settings.schedule.alt = { date: dt, day: d }; commit(); break; }
      case 'anchorday': { const [d, dt] = v.split('|'); S.settings.schedule.anchor = { date: dt, day: d }; commit(); break; }
      case 'tlmore': ui.tlDays += 28; render(); break;
      case 'nodate': e.preventDefault(); ui.work = Object.assign({}, EMPTY_FILTER, { prog: 'active', due: 'none' }); ui.workView = ''; location.hash = '#/work'; break;
      case 'view': {
        e.stopPropagation();
        if (e.target.closest('[data-a="delview"]')) return;
        const vw = BUILTIN_VIEWS.concat(S.views).find((x) => x.id === v);
        if (vw) { ui.work = Object.assign({}, EMPTY_FILTER, vw.f); ui.workView = v; }
        if (route() !== 'work') location.hash = '#/work'; else render();
        break;
      }
      case 'saveview': {
        const name = prompt('Name this view (it keeps the current filters):'); if (!name) return;
        const f = Object.assign({}, ui.work); const vid = uid();
        S.views.push({ id: vid, name: name.slice(0, 30), f }); ui.workView = vid; commit(); break;
      }
      case 'delview': { e.stopPropagation(); if (!confirm('Delete this saved view?')) return; S.views = S.views.filter((x) => x.id !== v); if (ui.workView === v) ui.workView = ''; commit(); break; }
      case 'filterclass': e.preventDefault(); ui.work = Object.assign({}, EMPTY_FILTER, { prog: 'nottracking', cls: id }); ui.workView = ''; if (route() !== 'work') location.hash = '#/work'; else render(); break;
      case 'togglefilters': ui.showFilters = !ui.showFilters; render(); break;
      case 'clearf': ui.work[v] = v === 'prog' ? 'nottracking' : ''; ui.workView = ''; render(); break;
      case 'theme': S.settings.theme = v; applyTheme(); commit(); break;

      // sheet model chips
      case 'set': setPath(m, el.dataset.k, el.dataset.k === 'more' ? true : v); renderSheet(); break;
      case 'evtype': m.type = v; renderSheet(); break;
      case 'toggle': { const arr = m[el.dataset.k]; const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); renderSheet(); break; }
      case 'setclass': {
        ui.fadeSheet = true;
        m.classId = v;
        if (!m.presetTouched || !presetsFor(v).find((p) => p.id === m.presetId)) { const keep = Object.assign({}, m.vals); pickPreset(m, (presetsFor(v)[0] || {}).id); m.vals = keep; }
        if (m.eventId && event(m.eventId) && event(m.eventId).classId && event(m.eventId).classId !== v) m.eventId = '';
        renderSheet(); break;
      }
      case 'setpreset': ui.fadeSheet = true; pickPreset(m, v); m.presetTouched = true; renderSheet(); break;
      case 'saveadd': saveAdd(v === 'another'); break;
      case 'duequick': { const d = v === 'next' ? nextClassDate(m.classId) : v === 'tomorrow' ? nextSchoolDay(today()) : ''; m.due = d || null; if (!d) { m.dueTime = ''; m.showTime = false; } renderSheet(); break; }
      case 'showtime': m.showTime = true; renderSheet(); { const t = $('#sheet-root [data-m="dueTime"]'); if (t && window.innerWidth > 760) t.focus(); } break;
      case 'cleartime': m.dueTime = ''; m.showTime = false; renderSheet(); break;
      case 'move': { const t = S.assignments.find((x) => x.id === m.id); const um = orderUndo(); moveTask(m.id, v); toast('Priority #' + t.order, () => { um(); renderSheet(); }); renderSheet(); break; }
      case 'saveedit': {
        const t = S.assignments.find((x) => x.id === m.id); if (!t) return closeSheet();
        if (!m.description.trim()) { toast("Description can't be empty."); return; }
        const undoEdit = snapshotUndo('edit');
        ['description', 'classId', 'progress', 'types', 'turnedIn', 'notes'].forEach((k) => (t[k] = m[k]));
        if ((m.repeat || '') !== (t.repeat || '')) { t.repeat = m.repeat || ''; t.spawned = false; }
        t.grade = (m.grade || '').trim();
        t.subtasks = (m.subtasks || []).filter((x) => x.title.trim()).map((x) => ({ id: x.id || uid(), title: x.title.trim(), done: !!x.done }));
        if (m.parentId) {
          const par = S.assignments.find((x) => x.id === m.parentId);
          if (par) {
            par.subtasks.push({ id: uid(), title: t.description.trim(), done: t.progress === 'done' || t.turnedIn === 'yes' });
            autoProgress(par);
            S.assignments = S.assignments.filter((x) => x.id !== t.id);
            commit(); closeSheet(); toast('Moved into "' + par.description + '" as a step.', undoEdit); break;
          }
        }
        t.description = t.description.trim(); t.assigned = m.assigned || null; t.due = m.due || null; t.dueTime = t.due ? (m.dueTime || '') : ''; t.eventId = m.eventId || null;
        commit(); closeSheet(); toast('Saved: ' + t.description, undoEdit); break;
      }
      case 'deltask': {
        const t = S.assignments.find((x) => x.id === m.id); const idx = S.assignments.indexOf(t);
        S.assignments.splice(idx, 1); commit(); closeSheet();
        toast('Deleted: ' + t.description, () => { S.assignments.splice(idx, 0, t); commit(); });
        break;
      }

      // events
      case 'addevent': openSheet({ kind: 'event', isNew: true, id: null, title: '', classId: '', type: 'Test', date: '', time: '', notes: '' }); break;
      case 'editevent': { const ev = event(id); if (ev) openSheet(Object.assign({ kind: 'event' }, JSON.parse(JSON.stringify(ev)))); break; }
      case 'saveevent': {
        const title = m.title.trim() || (m.type === 'Half day' || m.type === 'No school' ? m.type : '');
        if (!title) { toast('Give the event a title.'); return; }
        const rec = { id: m.id || uid(), title, classId: m.classId || null, type: m.type, date: m.date || null, time: m.time || '', notes: m.notes || '', grade: (m.grade || '').trim() };
        const undoEv = snapshotUndo(rec.title);
        const i = S.events.findIndex((x) => x.id === rec.id); if (i >= 0) S.events[i] = rec; else S.events.push(rec);
        commit(); closeSheet(); toast('Saved: ' + rec.title, undoEv); break;
      }
      case 'delevent': {
        const undoDel = snapshotUndo('delete');
        S.events = S.events.filter((x) => x.id !== m.id); S.assignments.forEach((x) => { if (x.eventId === m.id) x.eventId = null; });
        commit(); closeSheet(); toast('Event deleted', undoDel); break;
      }
      case 'addprep': {
        const ev = event(m.id); const evId = m.id;
        openSheet(newAdd(ev && ev.classId, { eventId: evId }));
        const sg = S.presets.find((p) => p.id === 'sg');
        if (ev && sg && presetsFor(ui.sheet.classId).includes(sg)) { pickPreset(ui.sheet, 'sg'); ui.sheet.presetTouched = true; ui.sheet.vals = { 0: ev.title }; ui.sheet.eventId = evId; ui.sheet.more = true; renderSheet(); }
        break;
      }

      // periods
      case 'addperiod': openSheet({ kind: 'period', isNew: true, id: null, code: '', day: isAB() ? 'red' : 'every', name: '', short: '', color: CLASS_HUES[S.periods.length % CLASS_HUES.length] }); break;
      case 'editperiod': { const p = period(id); openSheet(Object.assign({ kind: 'period' }, p)); break; }
      case 'saveperiod': {
        if (!m.code.trim() || !m.name.trim()) { toast('Fill in the code and class name.'); return; }
        const rec = { id: m.id || uid(), code: m.code.trim().toUpperCase(), day: isAB() ? m.day : (m.day || 'every'), color: m.color || CLASS_HUES[S.periods.length % CLASS_HUES.length], name: m.name.trim(), short: (m.short || '').trim() || m.name.trim(), teacher: (m.teacher || '').trim() };
        const undoP = snapshotUndo(rec.name);
        const i = S.periods.findIndex((x) => x.id === rec.id); if (i >= 0) S.periods[i] = rec; else S.periods.push(rec);
        commit(); closeSheet(); toast('Saved: ' + rec.name, undoP); break;
      }
      case 'delperiod': {
        const n = S.assignments.filter((x) => x.classId === m.id).length;
        if (!confirm('Delete ' + m.name + '?' + (n ? ' Its ' + n + ' tasks stay but show "No class".' : ''))) return;
        S.periods = S.periods.filter((x) => x.id !== m.id); commit(); closeSheet(); break;
      }

      // presets
      case 'addpreset': openSheet({ kind: 'preset', isNew: true, id: null, name: '', title: '', classIds: [], types: ['homework'], due: 'next', progress: 'todo', fields: [{ label: 'Description', prefix: '' }] }); break;
      case 'editpreset': openSheet(Object.assign({ kind: 'preset' }, JSON.parse(JSON.stringify(preset(id))))); break;
      case 'addfield': m.fields.push({ label: '', prefix: '' }); renderSheet(); break;
      case 'delfield': m.fields.splice(+v, 1); renderSheet(); break;
      case 'savepreset': {
        const fields = m.fields.filter((f) => f.label.trim()).map((f) => ({ label: f.label.trim(), prefix: f.prefix.trim() }));
        if (!m.name.trim() || !fields.length) { toast('Give it a name and at least one box.'); return; }
        const rec = { id: m.id || uid(), name: m.name.trim(), title: (m.title || '').trim(), classIds: m.classIds, types: m.types, due: m.due, progress: m.progress, fields };
        const undoPr = snapshotUndo(rec.name);
        const i = S.presets.findIndex((x) => x.id === rec.id); if (i >= 0) S.presets[i] = rec; else S.presets.push(rec);
        commit(); closeSheet(); toast('Saved: ' + rec.name, undoPr); break;
      }
      case 'delpreset': if (!confirm('Delete preset "' + m.name + '"?')) return; S.presets = S.presets.filter((x) => x.id !== m.id); commit(); closeSheet(); break;

      // account & data
      case 'setpin': {
        const pin = prompt('New PIN (numbers, 4 to 8 digits):'); if (pin == null) return;
        if (!/^\d{4,8}$/.test(pin.trim())) { toast('PIN must be 4 to 8 digits.'); return; }
        pinHash = P.hashPin(user, pin.trim()); P.session.set({ name: user, pinHash, lastName: user }); commit(); toast('PIN saved.'); break;
      }
      case 'removepin': if (!confirm('Remove the PIN?')) return; pinHash = null; P.session.set({ name: user, pinHash, lastName: user }); commit(); break;
      case 'signout': { if (unsub) unsub(); await save(); ui.returnTo = null; ui.viewOnly = false; S = null; user = null; pinHash = null; const s = P.session.get() || {}; P.session.set({ lastName: s.lastName }); location.hash = ''; render(); break; }
      case 'exportcsv': exportCsv(); break;
      case 'exportjson': download('planner-' + user + '-' + today() + '.json', JSON.stringify(S, null, 2), 'application/json'); break;
      case 'importjson': importJson(); break;
      case 'onboard': S.settings.onboarded = false; ui.ob = { step: 0, rows: null }; commit(); break;
      case 'togglesteps': ui.openSteps[id] = !ui.openSteps[id]; render(); break;
      case 'subcheck': { const t = S.assignments.find((x) => x.id === id); const st = t && t.subtasks.find((x) => x.id === v); if (!st) return; st.done = !st.done; autoProgress(t); commit(); break; }
      case 'sheetsub': m.subtasks[+v].done = !m.subtasks[+v].done; renderSheet(); break;
      case 'addsub': m.subtasks = m.subtasks || []; m.subtasks.push({ title: '', done: false }); renderSheet(); { const ins = document.querySelectorAll('#sheet-root [data-m^="subtasks."]'); if (ins.length && window.innerWidth > 760) ins[ins.length - 1].focus(); } break;
      case 'delsub': m.subtasks.splice(+v, 1); renderSheet(); break;
      case 'uitoggle': U()[v] = !U()[v]; applyTheme(); commit(); break;
      case 'uiset': { const [k, val] = v.split('|'); U()[k] = val; applyTheme(); commit(); break; }
      case 'skiphero': { const t = S.assignments.find((x) => x.id === id); if (t) { const prev = { progress: t.progress, order: t.order }; if (t.progress === 'doing') t.progress = 'next'; moveTask(id, 'bottom'); toast('Moved down the list', () => { t.progress = prev.progress; t.order = prev.order - 0.5; S.assignments.sort((a, b) => a.order - b.order).forEach((x, i) => (x.order = i + 1)); commit(); }); } break; }
      case 'editweek': {
        const sc = S.settings.schedule; let altDate = null, altDay = null;
        if (sc.alt) { let d = today(); for (let i = 0; i < 14 && sc.week[pd(d).getDay()] !== 'alt'; i++) d = addDays(d, 1); altDate = d; altDay = baseDayType(d); }
        const ad = isSchoolDay(today()) ? today() : nextSchoolDay(today());
        openSheet({ kind: 'week', pattern: sc.pattern, week: Object.assign({}, sc.week), altDate, altDay, anchorDate: sc.anchor ? ad : null, anchorDay: sc.anchor ? baseDayType(ad) : null, labels: { red: dayName('red'), black: dayName('black') }, hues: { red: dayHue('red'), black: dayHue('black') } });
        break;
      }
      case 'wkset': m.week[el.dataset.k] = v; renderSheet(); break;
      case 'wkalt': m.altDate = el.dataset.k; m.altDay = v; renderSheet(); break;
      case 'wkanchor': m.anchorDate = el.dataset.k; m.anchorDay = v; renderSheet(); break;
      case 'saveweek': {
        const sc = S.settings.schedule;
        sc.pattern = m.pattern; sc.week = Object.assign({}, m.week);
        if (m.pattern === 'weekly' && Object.values(m.week).includes('alt') && m.altDate && m.altDay) sc.alt = { date: m.altDate, day: m.altDay };
        if (m.pattern === 'daily' && m.anchorDate && m.anchorDay) sc.anchor = { date: m.anchorDate, day: m.anchorDay };
        S.settings.dayLabels = { red: (m.labels.red || '').trim() || 'Red', black: (m.labels.black || '').trim() || 'Black' };
        S.settings.dayHues = Object.assign({}, m.hues);
        commit(); closeSheet(); toast('Week saved.'); break;
      }
      case 'accent': S.settings.accent = v; applyTheme(); commit(); break;
      case 'reshuffle': U().colorSeed = (U().colorSeed || 0) + 1; commit(); break;
      case 'reorder': ui.reorder = !ui.reorder; ui.flash = null; render(); break;
      case 'move1': { const u1 = orderUndo(); moveTask(id, v); toast('Moved ' + v, u1); const r = document.querySelector('[data-row="' + id + '"]'); if (r) r.scrollIntoView({ block: 'nearest' }); break; }
      case 'addphoto': pickPhotos(id); break;
      case 'viewphoto': viewPhoto(id, v); break;
      case 'closeviewer': if (e.target === el || el.tagName === 'BUTTON') { const vw = $('#viewer'); if (vw) vw.innerHTML = ''; } break;
      case 'delphoto': {
        if (!confirm('Delete this photo? This can\'t be undone.')) return;
        const t = S.assignments.find((x) => x.id === id); const ph = t && t.photos.find((x) => x.id === v); if (!ph) return;
        t.photos = t.photos.filter((x) => x.id !== v); if (ui.sheet && ui.sheet.id === id) { ui.sheet.photos = JSON.parse(JSON.stringify(t.photos)); renderSheet(); }
        try { await P.store.removePhoto(ph.key); } catch (x) {}
        const vw = $('#viewer'); if (vw) vw.innerHTML = ''; commit(); toast('Photo deleted.'); break;
      }

      // calendar
      case 'calday': ui.calSel = v; if (v.slice(0, 7) !== ui.calMonth.slice(0, 7)) ui.calMonth = v.slice(0, 8) + '01'; render(); if (window.innerWidth <= 760) { const p = $('.cal-day'); if (p) p.scrollIntoView({ behavior: U().reduceMotion ? 'auto' : 'smooth', block: 'nearest' }); } break;
      case 'calmove': { const d = pd(ui.calMonth); d.setMonth(d.getMonth() + (+v)); ui.calMonth = ds(d); render(); break; }
      case 'caltoday': ui.calMonth = today().slice(0, 8) + '01'; ui.calSel = today(); render(); break;
      case 'calgo': e.preventDefault(); ui.calSel = v; ui.calMonth = v.slice(0, 8) + '01'; location.hash = '#/calendar'; break;
      case 'caladd': openSheet(newAdd(null, { due: 'pick', dueDate: v })); break;
      case 'calevent': openSheet({ kind: 'event', isNew: true, id: null, title: '', classId: '', type: 'Test', date: v, time: '', notes: '' }); break;
      // timeline
      case 'tlkind': ui.tlKind = v; if (route() === 'events') { ui.keepKind = true; location.hash = '#/timeline'; } else render(); break;
      case 'tljump0': ui.tlStart = null; render(); break;
      // reminders
      case 'remtoggle': enableReminders(v); break;
      case 'remtest': notify('Planner reminder', 'This is what a reminder looks like.', 'test'); break;
      // details
      case 'uidetails': { const on = U().showAgo === false; U().showAgo = on; U().showTypes = on; applyTheme(); commit(); break; }
      // archive
      case 'archive': openSheet({ kind: 'archive', before: today() }); break;
      case 'doarchive': { const list = archCandidates(m.before || today()); const undoA = snapshotUndo('archive'); list.forEach((x) => (x.archived = true)); commit(); closeSheet(); toast('Archived ' + list.length + ' task' + (list.length === 1 ? '' : 's'), undoA); break; }
      case 'unarchiveall': { const undoU = snapshotUndo('unarchive'); S.assignments.forEach((x) => delete x.archived); commit(); closeSheet(); toast('Everything unarchived', undoU); break; }
      case 'unarchive': { const t = S.assignments.find((x) => x.id === m.id); if (t) { delete t.archived; m.archived = false; commit(); renderSheet(); toast('Unarchived'); } break; }

      // admin
      case 'acctmenu': { const r = el.getBoundingClientRect(); openAcctMenu(el, e.clientX || r.left + 40, e.clientY || r.bottom - 6); break; }
      case 'adminpin': {
        if (!canLogin(actor(), v)) return;
        const pin = prompt('New PIN for ' + v + ' (4 to 8 digits). Leave empty to remove the PIN:'); if (pin == null) return;
        if (pin.trim() && !/^\d{4,8}$/.test(pin.trim())) { toast('PIN must be 4 to 8 digits.'); return; }
        const rec = await P.store.load(v); if (!rec) return;
        rec.pinHash = pin.trim() ? P.hashPin(v, pin.trim()) : null; rec.updatedAt = Date.now();
        try { await P.store.save(v, rec); toast(pin.trim() ? 'New PIN set for ' + v : 'PIN removed for ' + v); } catch (x) { toast('Could not change the PIN.'); }
        ui.adminList = null; render(); break;
      }
      case 'adminreload': ui.adminList = null; render(); break;
      case 'adminopen': if (!canLogin(actor(), v)) { toast('You can\'t open that account.'); return; } await enterAccount(v, false); toast('Opened ' + v + '.'); break;
      case 'adminview': { const x = (ui.adminList || []).find && ui.adminList.find((y) => y.name === v); if (!canView(actor(), v, x && x.hasPin)) { toast('You can\'t view that account.'); return; } await enterAccount(v, !canLogin(actor(), v)); break; }
      case 'backtome': await backToMe(); break;
      case 'adminmanage': { const r = roleOf(v); openSheet({ kind: 'adminmanage', name: v, rank: String(r.rank), inv: !!(ui.roles[v] || {}).inv, over: !!(ui.roles[v] || {}).over }); break; }
      case 'adminsaverole': {
        const me = actor(), patch = {};
        if (canSetRank(me, m.name)) { let k = +m.rank; if (!ranksFor(me, m.name).some((x) => x.k === k)) return; patch.rank = k; }
        if (canFlags(me)) { patch.inv = !!m.inv; patch.over = !!m.over; }
        try { await saveRole(m.name, patch); toast('Saved ' + m.name + ': ' + RANKS[roleOf(m.name).rank].n); } catch (x) { toast('Could not save.'); }
        closeSheet(); render(); break;
      }
      case 'admindel': if (!canDelete(actor(), v)) { toast('That account can\'t be deleted.'); return; } openSheet({ kind: 'admindel', name: v, typed: '', until: Date.now() + 4000 }); break;
      case 'admindelgo': {
        if (!m || !canDelete(actor(), m.name) || (m.typed || '').trim().toLowerCase() !== m.name || Date.now() < m.until) return;
        try { await adminSetDeleted(m.name, Date.now()); toast('Deleted ' + m.name + '. It stays in the archive for 1 day.'); } catch (x) { toast('Could not delete: ' + (x.message || x)); }
        closeSheet(); ui.adminList = null; render(); break;
      }
      case 'adminrestore': if (rankOf(actor()) < 2) return; try { await adminSetDeleted(v, null); toast('Restored ' + v); } catch (x) { toast('Could not restore.'); } ui.adminList = null; render(); break;
      case 'savenote': {
        const t = S.assignments.find((x) => x.id === m.id); const text = (m.draft || '').trim();
        if (!t) return closeSheet(); if (!text) { toast('Type a note first.'); return; }
        t.log = t.log || []; const n = { id: uid(), at: Date.now(), text }; t.log.push(n);
        commit(); closeSheet(); toast('Note saved', () => { t.log = t.log.filter((x) => x.id !== n.id); commit(); }); break;
      }
      case 'delnote': {
        const tid = m.kind === 'note' ? m.id : m.id; const t = S.assignments.find((x) => x.id === tid); if (!t) return;
        const old = t.log.slice(); t.log = t.log.filter((x) => x.id !== v); if (m.kind === 'edit') m.log = JSON.parse(JSON.stringify(t.log));
        commit({ noRender: false }); renderSheet(); toast('Note removed', () => { t.log = old; if (ui.sheet && ui.sheet.kind === 'edit') ui.sheet.log = JSON.parse(JSON.stringify(old)); commit(); renderSheet(); }); break;
      }
      case 'addnoteedit': openSheet({ kind: 'note', id: m.id, draft: '' }); break;
      case 'toggleturned': S.settings.showTurnedIn = !S.settings.showTurnedIn; commit(); break;
      case 'rename': renameUser(); break;
      case 'ob': obAction(v); break;

      // login
      case 'create': {
        const pn = ui.pendingNew; const data = P.blankState();
        data.settings.theme = localStorage.getItem('planner:theme') || 'default';
        data.settings.onboarded = false;
        ui.ob = { step: 0, rows: null };
        startSession(pn.name, P.hashPin(pn.name, pn.pin), data); commit(); break;
      }
      case 'cancelnew': ui.pendingNew = null; render(); break;
    }
  });

  // long-press (touch) or right-click: task context menu
  const ctxTarget = (el) => { const r = el.closest('[data-row], .row[data-a="edit"], .tl-item[data-a="edit"]'); return r ? r.dataset.row || r.dataset.id : null; };
  let lp = null;
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || !S || ui.sheet || ui.reorder) return;
    if (e.target.closest('button, a, input, select, textarea, .dd')) return;
    const hd = e.target.closest('[data-hold]');
    if (hd && !e.target.closest('[data-row], .row[data-a="edit"]')) { lp = { id: null, x: e.clientX, y: e.clientY, t: setTimeout(() => { ui.swallowClick = true; openHoldMenu(hd.dataset.hold, lp.x, lp.y); lp = null; }, 480) }; return; }
    const ac = e.target.closest('[data-acct]');
    if (ac) { lp = { id: null, x: e.clientX, y: e.clientY, t: setTimeout(() => { ui.swallowClick = true; openAcctMenu(ac, lp.x, lp.y); lp = null; }, 480) }; return; }
    const id = ctxTarget(e.target); if (!id) return;
    lp = { id, x: e.clientX, y: e.clientY, t: setTimeout(() => { ui.swallowClick = true; openContext(id, lp.x, lp.y); lp = null; }, 480) };
  });
  const cancelLp = () => { if (lp) { clearTimeout(lp.t); lp = null; } };
  document.addEventListener('pointermove', (e) => { if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) cancelLp(); });
  document.addEventListener('pointerup', cancelLp); document.addEventListener('pointercancel', cancelLp);
  document.addEventListener('contextmenu', (e) => {
    if (!S || ui.sheet) return;
    const ac = e.target.closest('[data-acct]'); if (ac) { e.preventDefault(); openAcctMenu(ac, e.clientX, e.clientY); return; }
    const hd = e.target.closest('[data-hold]'); if (hd) { e.preventDefault(); openHoldMenu(hd.dataset.hold, e.clientX, e.clientY); return; }
    const id = ctxTarget(e.target); if (!id) return;
    e.preventDefault(); openContext(id, e.clientX, e.clientY);
  });
  document.addEventListener('click', (e) => { if (ui.swallowClick) { ui.swallowClick = false; e.stopPropagation(); e.preventDefault(); } }, true);
  const unswallow = () => { if (ui.swallowClick && !ui.swallowTimer) ui.swallowTimer = setTimeout(() => { ui.swallowClick = false; ui.swallowTimer = null; }, 350); };
  document.addEventListener('pointerup', unswallow, true); document.addEventListener('pointercancel', unswallow, true); document.addEventListener('touchend', unswallow, true);
  document.addEventListener('pointerdown', (e) => { ui.tapX = e.clientX; ui.tapY = e.clientY; }, true);

  // reorder mode: drag by the handle; other rows slide out of the way
  let drag = null;
  document.addEventListener('pointerdown', (e) => {
    const h = e.target.closest('[data-drag]'); if (!h || !ui.reorder) return;
    e.preventDefault();
    const row = h.closest('[data-row]'); const list = [...row.parentElement.querySelectorAll('[data-row]')];
    const rects = list.map((r) => r.getBoundingClientRect()); const idx = list.indexOf(row);
    const gap = list.length > 1 ? Math.max(0, rects[1].top - rects[0].bottom) : 0;
    drag = { id: row.dataset.row, row, list, rects, idx, to: idx, startY: e.clientY, startScroll: window.scrollY, shift: rects[idx].height + gap, pid: e.pointerId, lastY: e.clientY, undo: orderUndo() };
    const host = row.parentElement, hr = host.getBoundingClientRect();
    const ghost = document.createElement('div'); ghost.className = 'ro-ghost'; ghost.setAttribute('aria-hidden', 'true');
    ghost.style.top = (rects[idx].top - hr.top) + 'px'; ghost.style.height = rects[idx].height + 'px';
    ghost.innerHTML = '<span>Was #' + (idx + 1) + '</span>';
    host.appendChild(ghost); drag.ghost = ghost;
    row.classList.add('dragging'); row.parentElement.classList.add('is-dragging');
    try { h.setPointerCapture(e.pointerId); } catch (x) {}
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {}
    drag.timer = setInterval(() => { if (!drag) return; const y = drag.lastY, vh = window.innerHeight; const edge = 90; if (y < edge) window.scrollBy(0, -12); else if (y > vh - edge - 70) window.scrollBy(0, 12); moveDrag(); }, 16);
  });
  function moveDrag() {
    if (!drag) return;
    const dy = drag.lastY - drag.startY + (window.scrollY - drag.startScroll);
    drag.row.style.transform = 'translateY(' + dy + 'px) scale(1.02)';
    const r0 = drag.rects[drag.idx]; const center = r0.top + r0.height / 2 + dy;
    let to = drag.idx;
    drag.rects.forEach((r, i) => { const mid = r.top + r.height / 2; if (i < drag.idx && center < mid) to = Math.min(to, i); if (i > drag.idx && center > mid) to = Math.max(to, i); });
    drag.to = to;
    drag.list.forEach((r, i) => {
      if (i === drag.idx) return;
      let sh = 0;
      if (drag.idx < to && i > drag.idx && i <= to) sh = -drag.shift;
      if (drag.idx > to && i < drag.idx && i >= to) sh = drag.shift;
      r.style.transform = sh ? 'translateY(' + sh + 'px)' : '';
    });
  }
  document.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.pid) return; e.preventDefault(); drag.lastY = e.clientY; moveDrag(); }, { passive: false });
  function endDrag() {
    if (!drag) return;
    const d = drag; drag = null; clearInterval(d.timer);
    d.list.forEach((r) => { r.style.transform = ''; });
    d.row.classList.remove('dragging'); d.row.parentElement.classList.remove('is-dragging');
    if (d.ghost) d.ghost.remove();
    if (d.to === d.idx) return;
    const targetId = d.list[d.to].dataset.row;
    const full = S.assignments.slice().sort(byOrder);
    const a = full.splice(full.findIndex((x) => x.id === d.id), 1)[0];
    let ti = full.findIndex((x) => x.id === targetId);
    if (d.to > d.idx) ti += 1;
    full.splice(ti, 0, a); full.forEach((x, k) => (x.order = k + 1));
    ui.flash = a.id; commit();
    toast('Moved "' + a.description + '" from #' + (d.idx + 1) + ' to #' + (d.to + 1), d.undo);
  }
  document.addEventListener('pointerup', endDrag); document.addEventListener('pointercancel', endDrag);


  // ---------- Export / import ----------
  function download(name, text, type) {
    const b = new Blob([text], { type }); const u = URL.createObjectURL(b);
    const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000);
  }
  function exportCsv() {
    const q = (s) => '"' + String(s ?? '').replace(/"/g, '""') + '"';
    const rows = [['Priority', 'Progress', 'Class', 'Task', 'Type', 'Turned in', 'Grade', 'Assigned', 'Due', 'Event', 'Steps', 'Notes']];
    S.assignments.slice().sort(byOrder).forEach((a) => {
      const p = period(a.classId);
      rows.push([a.order, progOf(a.progress).n, p ? '[' + p.code + '] ' + p.name : '', a.description, a.types.map((t) => typeOf(t).n).join(', '), turnOf(a.turnedIn).n, a.grade || '', a.assigned || '', (a.due || '') + (a.dueTime ? ' ' + a.dueTime : ''), a.eventId && event(a.eventId) ? event(a.eventId).title : '', (a.subtasks || []).map((x) => (x.done ? '[x] ' : '[ ] ') + x.title).join('; '), a.notes || '']);
    });
    download('planner-' + user + '-' + today() + '.csv', rows.map((r) => r.map(q).join(',')).join('\r\n'), 'text/csv');
  }
  function importJson() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => {
      try {
        const data = JSON.parse(await inp.files[0].text());
        if (!data || !Array.isArray(data.assignments)) throw new Error('bad');
        if (!confirm('Replace everything in this account with this backup?')) return;
        S = migrate(data); applyTheme(); commit(); toast('Backup restored.');
      } catch (e) { toast("That file isn't a planner backup."); }
    };
    inp.click();
  }

  // ---------- Boot ----------
  window.addEventListener('hashchange', () => { if (route() !== 'work') ui.reorder = false; if (route() === 'timeline' && ui.tlKind === 'events' && !ui.keepKind) ui.tlKind = 'all'; ui.keepKind = false; closeMenu(); render(); window.scrollTo(0, 0); });
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme());
  async function boot() {
    applyTheme();
    $('#app').innerHTML = '<div class="login"><div class="muted">Loading…</div></div>';
    await P.initStore();
    setInterval(() => { if (S && !ui.sheet && !ui.menu && !document.activeElement.matches('input,select,textarea')) render(); }, 5 * 60 * 1000);
    const sess = P.session.get();
    if (sess && sess.name) {
      const rec = await P.store.load(sess.name);
      if (rec && !(rec.data && rec.data.deletedAt) && (rec.pinHash || null) === (sess.pinHash || null)) return startSession(sess.name, rec.pinHash, rec.data);
    }
    render();
  }
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  boot();
})();
