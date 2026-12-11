// Storage: local (this device) or Firebase Firestore (synced), same interface.
(function () {
  const P = (window.P = window.P || {});
  const LS = 'planner:';

  P.normalizeName = (n) => (n || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 24);

  // Small non-cryptographic hash (cyrb53, two seeds). A PIN only keeps people out of each other's lists by accident.
  function cyrb53(str, seed) {
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  P.hashPin = (name, pin) => (pin ? cyrb53('planner|' + name + '|' + pin, 7) + cyrb53('planner|' + pin + '|' + name, 99) : null);

  function readLocal(name) { try { return JSON.parse(localStorage.getItem(LS + 'user:' + name)); } catch (e) { return null; } }
  function writeLocal(name, rec) { try { localStorage.setItem(LS + 'user:' + name, JSON.stringify(rec)); } catch (e) {} }

  function summarize(name, pinHash, dataStr, updatedAt) {
    let d = {}; try { d = typeof dataStr === 'string' ? JSON.parse(dataStr) : dataStr || {}; } catch (e) {}
    return { name, hasPin: !!pinHash, updatedAt: updatedAt || 0, deletedAt: d.deletedAt || null, tasks: (d.assignments || []).length };
  }
  const local = {
    mode: 'local',
    async init() {},
    async load(name) { return readLocal(name); },
    async save(name, rec) { writeLocal(name, rec); },
    async remove(name) { try { localStorage.removeItem(LS + 'user:' + name); } catch (e) {} },
    async list() { return Object.keys(localStorage).filter((k) => k.startsWith(LS + 'user:')).map((k) => { const r = readLocal(k.slice(LS.length + 5)) || {}; return summarize(k.slice(LS.length + 5), r.pinHash, r.data, r.updatedAt); }); },
    async savePhoto(key, rec) { localStorage.setItem(LS + 'photo:' + key, JSON.stringify(rec)); },
    async loadPhoto(key) { try { return JSON.parse(localStorage.getItem(LS + 'photo:' + key)); } catch (e) { return null; } },
    async removePhoto(key) { localStorage.removeItem(LS + 'photo:' + key); },
    subscribe() { return () => {}; }
  };

  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }

  const fb = {
    mode: 'firebase', db: null,
    async init(cfg) {
      const v = '10.14.1';
      await loadScript(`https://www.gstatic.com/firebasejs/${v}/firebase-app-compat.js`);
      await loadScript(`https://www.gstatic.com/firebasejs/${v}/firebase-firestore-compat.js`);
      firebase.initializeApp(cfg);
      this.db = firebase.firestore();
      try { await this.db.enablePersistence({ synchronizeTabs: true }); } catch (e) {}
    },
    doc(name) { return this.db.collection('planners').doc(name); },
    async load(name) {
      try {
        const snap = await this.doc(name).get();
        if (!snap.exists) return null;
        const d = snap.data();
        const rec = { pinHash: d.pinHash || null, data: JSON.parse(d.data), updatedAt: d.updatedAt || 0 };
        writeLocal(name, rec);
        return rec;
      } catch (e) {
        console.warn('Firestore load failed, using this device\'s copy', e);
        return readLocal(name);
      }
    },
    async save(name, rec) {
      writeLocal(name, rec);
      await this.doc(name).set({ pinHash: rec.pinHash || null, data: JSON.stringify(rec.data), updatedAt: rec.updatedAt || Date.now() });
    },
    async remove(name) { try { localStorage.removeItem(LS + 'user:' + name); } catch (e) {} await this.doc(name).delete(); },
    async list() { const snap = await this.db.collection('planners').get(); return snap.docs.map((d) => { const x = d.data(); return summarize(d.id, x.pinHash, x.data, x.updatedAt); }); },
    async savePhoto(key, rec) {
      try { await this.db.collection('photos').doc(key).set(rec); }
      catch (e) { try { localStorage.setItem('planner:photo:' + key, JSON.stringify(rec)); } catch (e2) { throw e; } }
    },
    async loadPhoto(key) {
      try { const snap = await this.db.collection('photos').doc(key).get(); if (snap.exists) return snap.data(); } catch (e) {}
      try { return JSON.parse(localStorage.getItem('planner:photo:' + key)); } catch (e) { return null; }
    },
    async removePhoto(key) { localStorage.removeItem('planner:photo:' + key); try { await this.db.collection('photos').doc(key).delete(); } catch (e) {} },
    subscribe(name, cb) {
      return this.doc(name).onSnapshot((snap) => {
        if (!snap.exists || snap.metadata.hasPendingWrites) return;
        const d = snap.data();
        try { cb({ pinHash: d.pinHash || null, data: JSON.parse(d.data), updatedAt: d.updatedAt || 0 }); } catch (e) {}
      }, (err) => console.warn('Sync error', err));
    }
  };

  P.store = local;
  P.initStore = async function () {
    const cfg = window.FIREBASE_CONFIG;
    if (cfg && cfg.apiKey && cfg.projectId) {
      try { await fb.init(cfg); P.store = fb; } catch (e) { console.warn('Firebase unavailable, using local mode', e); P.store = local; }
    }
    return P.store;
  };

  P.session = {
    get() { try { return JSON.parse(localStorage.getItem(LS + 'session')); } catch (e) { return null; } },
    set(v) { localStorage.setItem(LS + 'session', JSON.stringify(v)); },
    clear() { localStorage.removeItem(LS + 'session'); }
  };
})();
