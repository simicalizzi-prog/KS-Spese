// Accesso ai dati. Due implementazioni con la stessa interfaccia: Firebase e demo locale (?demo).
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, GoogleAuthProvider, signInWithCredential, onAuthStateChanged, signOut } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, query, where, onSnapshot, writeBatch, setDoc, updateDoc, getDoc, runTransaction } from 'firebase/firestore';
import { ymd, addDays, resolveRepeat } from './logic.js';

const REDIRECT = location.origin + location.pathname.replace(/index\.html$/, '');
const uid = () => crypto.randomUUID().replace(/-/g, '');

export function firebaseStore(cfg) {
  const app = initializeApp(cfg.firebase);
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  let house = null, creating = false, last;
  const entries = () => collection(db, 'case', house, 'movimenti');

  return {
    demo: false,
    // Reindirizzamento a pagina intera: su iPhone, dalla schermata Home, i popup non sono affidabili.
    login() {
      const state = uid();
      localStorage.setItem('ksspese_state', state);
      location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
        client_id: cfg.googleClientId, redirect_uri: REDIRECT, response_type: 'token',
        scope: 'openid email profile', state, prompt: 'select_account'
      });
    },
    async finishLogin() {
      if (!/access_token=|error=/.test(location.hash)) return;
      const q = new URLSearchParams(location.hash.slice(1));
      history.replaceState(null, '', REDIRECT);
      const state = localStorage.getItem('ksspese_state');
      localStorage.removeItem('ksspese_state');
      if (!state || q.get('state') !== state) throw new Error('state');
      if (q.get('error')) { if (q.get('error') === 'access_denied') return; throw new Error(q.get('error')); }
      await signInWithCredential(auth, GoogleAuthProvider.credential(null, q.get('access_token')));
    },
    onUser(cb) {
      return onAuthStateChanged(auth, u => cb(u && { email: u.email.toLowerCase(), name: (u.displayName || u.email).split(' ')[0], photo: u.photoURL }));
    },
    logout: () => signOut(auth),
    watchHouse(email, cb, err) {
      return onSnapshot(query(collection(db, 'case'), where('emails', 'array-contains', email)), { includeMetadataChanges: true }, s => {
        // Cache vuota al primo avvio: si aspetta la risposta del server.
        if (s.empty && s.metadata.fromCache) { if (!navigator.onLine) err({ code: 'unavailable' }); return; }
        const d = s.docs[0];
        house = d ? d.id : null;
        last = () => cb(d ? { id: d.id, ...d.data() } : null);
        if (!creating) last();
      }, err);
    },
    // I movimenti sono leggibili solo quando la coppia esiste sul server: prima di mostrarla si attende la conferma.
    async createHouse(me, other) {
      creating = true;
      try { await setDoc(doc(db, 'case', [me.email, other].sort().join('_')), { emails: [me.email, other], people: { p0: { name: me.name, photo: me.photo || '' }, p1: { name: other.split('@')[0], photo: '' } }, joined: [me.email] }); } finally { creating = false; }
      if (last) last();
    },
    updatePerson: (slot, person, joined) => updateDoc(doc(db, 'case', house), { ['people.p' + slot]: person, joined }),
    setLimit: limit => updateDoc(doc(db, 'case', house), { limit }),
    watchEntries(cb, err) {
      return onSnapshot(entries(), { includeMetadataChanges: true }, s => cb(s.docs.map(d => ({ id: d.id, ...d.data() })), s.metadata.hasPendingWrites), err);
    },
    // receipt: undefined = invariato, null = rimosso, stringa = nuova foto
    save(entry, receipt) {
      const { id = uid(), ...data } = entry, b = writeBatch(db);
      const rec = doc(db, 'case', house, 'scontrini', id);
      b.set(doc(entries(), id), data);
      if (receipt === null) b.delete(rec); else if (receipt) b.set(rec, { data: receipt });
      return b.commit();
    },
    // In transazione: se i due telefoni si aprono insieme, la conferma vale una volta sola.
    resolve: (id, date, kind, by) => runTransaction(db, async tx => {
      const d = await tx.get(doc(entries(), id));
      if (!d.exists()) return;
      for (const { id: k, ...data } of resolveRepeat({ id, ...d.data() }, date, kind, Date.now(), by)) tx.set(doc(entries(), k), data);
    }),
    remove(entry) {
      const b = writeBatch(db);
      b.delete(doc(entries(), entry.id));
      b.delete(doc(db, 'case', house, 'scontrini', entry.id));
      return b.commit();
    },
    async receipt(id) { const d = await getDoc(doc(db, 'case', house, 'scontrini', id)); return d.exists() ? d.data().data : null; }
  };
}

export function demoStore() {
  const t = ymd(new Date()), m = t.slice(0, 8);
  const E = (type, description, category, amount, date, paidBy, shares, extra = {}) => ({ id: uid(), type, description, category, amount, date, paidBy, shares: shares || (type === 'ricavo' ? [0, 0] : [amount / 2, amount / 2]), split: 'equal', by: paidBy, createdAt: Date.now() - Math.random() * 1e6, receipt: false, ...extra });
  let list = [
    E('spesa', 'Spesa settimanale', 'supermercato', 6480, t, 0),
    E('spesa', 'Farmacia', 'salute', 1890, t, 1, [0, 1890], { split: 'only1' }),
    E('spesa', 'Cena di pesce', 'ristorante', 7200, addDays(t, -1), 1),
    E('spesa', 'Bolletta luce', 'bollette', 9340, addDays(t, -3), 0),
    E('spesa', 'Benzina', 'trasporti', 5000, addDays(t, -4), 1),
    E('spesa', 'Affitto', 'affitto', 95000, m + '01', 0),
    E('ricavo', 'Stipendio', 'stipendio', 185000, m + '01', 0),
    E('ricavo', 'Stipendio', 'stipendio', 162000, m + '01', 1),
    E('saldo', '', 'saldo', 30000, addDays(t, -2), 1, [30000, 0]),
    E('spesa', 'Lampada', 'arredo', 4590, addDays(t, -36), 1),
    E('spesa', 'Affitto', 'affitto', 95000, addDays(m + '01', -20), 0),
    E('saldo', '', 'saldo', 47500, addDays(m + '01', -15), 1, [47500, 0]),
    E('ricavo', 'Stipendio', 'stipendio', 185000, addDays(m + '01', -20), 0)
  ];
  let house = { id: 'demo', emails: ['uno@example.com', 'due@example.com'], people: { p0: { name: 'Alex', photo: '', named: true }, p1: { name: 'Sam', photo: '', named: true } }, joined: ['uno@example.com', 'due@example.com'] };
  if (/nuovo/.test(location.search)) house = null;
  const photos = {}; let hc, ec;
  const emit = () => ec && ec([...list], false);
  return {
    demo: true, login() {}, async finishLogin() {}, async logout() {},
    onUser: cb => cb({ email: 'uno@example.com', name: 'Alex', photo: '' }),
    watchHouse(e, cb) { hc = cb; cb(house); return () => {}; },
    async createHouse(me, other) { house = { id: 'demo', emails: [me.email, other], people: { p0: { name: me.name, photo: '' }, p1: { name: other.split('@')[0], photo: '' } }, joined: [me.email] }; list = []; hc(house); },
    async updatePerson(slot, person, joined) { house = { ...house, joined, people: { ...house.people, ['p' + slot]: person } }; hc(house); },
    async setLimit(limit) { house = { ...house, limit }; hc(house); },
    watchEntries(cb) { ec = cb; emit(); return () => {}; },
    async save(entry, receipt) { const e = { id: uid(), ...entry }; list = [...list.filter(x => x.id !== e.id), e]; if (receipt) photos[e.id] = receipt; else if (receipt === null) delete photos[e.id]; emit(); },
    async resolve(id, date, kind, by) { const n = resolveRepeat(list.find(x => x.id === id), date, kind, Date.now(), by); if (n.length) { list = [...list.filter(x => !n.some(y => y.id === x.id)), ...n]; emit(); } },
    async remove(e) { list = list.filter(x => x.id !== e.id); emit(); },
    async receipt(id) { return photos[id] || null; }
  };
}
