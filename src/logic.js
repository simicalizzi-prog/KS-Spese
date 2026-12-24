// Calcoli puri: nessun accesso a rete o DOM. Importi sempre in centesimi interi.

export const CATEGORIES = {
  casa: [
    ['affitto', 'Affitto / Mutuo', 'key'],
    ['bollette', 'Bollette', 'bolt'],
    ['condominio', 'Condominio', 'building'],
    ['arredo', 'Arredo', 'sofa'],
    ['manutenzione', 'Manutenzione', 'tool'],
    ['casa_altro', 'Altro casa', 'home']
  ],
  giorno: [
    ['supermercato', 'Supermercato', 'cart'],
    ['ristorante', 'Bar e ristoranti', 'fork'],
    ['trasporti', 'Trasporti', 'car'],
    ['salute', 'Salute', 'heart'],
    ['svago', 'Svago', 'ticket'],
    ['abbigliamento', 'Abbigliamento', 'shirt'],
    ['viaggi', 'Viaggi', 'plane'],
    ['regali', 'Regali', 'gift'],
    ['altro', 'Altro', 'dots']
  ],
  ricavo: [
    ['stipendio', 'Stipendio', 'wallet'],
    ['bonus', 'Bonus / Extra', 'star'],
    ['rimborso', 'Rimborso ricevuto', 'back'],
    ['ricavo_altro', 'Altra entrata', 'dots']
  ]
};
const INDEX = {};
for (const [area, list] of Object.entries(CATEGORIES)) for (const [id, name, icon] of list) INDEX[id] = { id, name, icon, area };
export const catOf = id => INDEX[id] || { id: 'altro', name: 'Altro', icon: 'dots', area: 'giorno' };

// "1.250,50" "1250.5" "12" -> centesimi; null se non valido
export function parseAmount(text) {
  let s = String(text ?? '').replace(/[€\s\u00a0]/g, '');
  if (!s || !/^[\d.,]+$/.test(s)) return null;
  const comma = s.lastIndexOf(','), dot = s.lastIndexOf('.');
  if (comma >= 0 && dot >= 0) s = comma > dot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (comma >= 0) s = s.replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  if (!/^\d+(\.\d{0,2})?$/.test(s)) return null;
  const cents = Math.round(Number(s) * 100);
  return cents <= 100000000 ? cents : null;
}
export const fmt = (cents, sign) => {
  const v = (Math.abs(cents) / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
  const s = sign ? (cents > 0 ? '+' : cents < 0 ? '−' : '') : cents < 0 ? '−' : '';
  return s + '€\u00a0' + v;
};
export const toInput = cents => (cents / 100).toFixed(2).replace('.', ',');

// Quote [persona0, persona1]. Il centesimo dispari resta a chi ha pagato.
export function splitShares(amount, mode, paidBy, value) {
  if (mode === 'equal') {
    const half = Math.floor(amount / 2), out = [half, half];
    out[paidBy] = amount - half;
    return out;
  }
  if (mode === 'only0') return [amount, 0];
  if (mode === 'only1') return [0, amount];
  if (mode === 'custom') return value == null || value < 0 || value > amount ? null : [value, amount - value];
  return null;
}

// Saldo della persona 0: positivo = deve ricevere dalla persona 1.
export function balance(entries) {
  let b = 0;
  for (const e of entries) if (e.type !== 'ricavo') b += (e.paidBy === 0 ? e.amount : 0) - e.shares[0];
  return b;
}

export const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return ymd(d); };
export const addMonths = (m, n) => { const [y, mo] = m.split('-').map(Number); return ymd(new Date(y, mo - 1 + n, 1)).slice(0, 7); };

// Ripetizioni: la spesa più recente della serie porta con sé { every, day, id }.
export function nextDate(date, every, day) {
  const m = addMonths(date.slice(0, 7), every), [y, mo] = m.split('-').map(Number);
  return m + '-' + String(Math.min(day, new Date(y, mo, 0).getDate())).padStart(2, '0');
}
// Spesa ripetuta inserita per un giorno futuro: resta in attesa finché non viene confermata.
export const isPending = e => !!e.repeat && !e.confirmed && e.date > ymd(new Date(e.createdAt));
// Date ancora da confermare, dalla più vicina (sempre presente) fino al limite indicato.
export function upcoming(e, until) {
  const { every, day, skip } = e.repeat, wait = isPending(e), out = wait ? [e.date] : [];
  let d = nextDate(wait ? e.date : skip || e.date, every, day);
  while ((!out.length || d <= until) && out.length < 130) { out.push(d); d = nextDate(d, every, day); }
  return out;
}
// Movimenti da scrivere per confermare o saltare la prossima data. Vuoto se è già stata gestita dall'altra persona.
export function resolveRepeat(e, date, kind, now, by) {
  if (!e.repeat || upcoming(e, date)[0] !== date) return [];
  const { repeat, ...rest } = e, { skip, ...rep } = repeat;
  if (isPending(e)) return [kind === 'skip' ? { ...e, date: nextDate(e.date, rep.every, rep.day), updatedAt: now } : { ...e, confirmed: true, updatedAt: now }];
  if (kind === 'skip') return [{ ...e, repeat: { ...rep, skip: date } }];
  return [rest, { ...rest, id: rep.id + '-' + date, date, receipt: false, confirmed: true, createdAt: now, updatedAt: now, by, repeat: rep }];
}

// Limite mensile: 0 = sotto l'80%, 1 = dall'80% al limite compreso, 2 = superato.
export const limitLevel = (spent, max) => spent > max ? 2 : spent * 100 >= max * 80 ? 1 : 0;

export const byRecent = (a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0);

// who: null = entrambi, 0/1 = quota della singola persona
export function monthTotals(entries, month, who = null) {
  const r = { spese: 0, ricavi: 0, casa: 0, giorno: 0, cats: {} };
  for (const e of entries) {
    if (!e.date.startsWith(month)) continue;
    if (e.type === 'ricavo') { if (who === null || e.paidBy === who) r.ricavi += e.amount; continue; }
    if (e.type !== 'spesa') continue;
    const v = who === null ? e.amount : e.shares[who];
    if (!v) continue;
    r.spese += v; r[catOf(e.category).area] += v;
    r.cats[e.category] = (r.cats[e.category] || 0) + v;
  }
  return r;
}
