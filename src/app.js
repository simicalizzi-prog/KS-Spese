import { CATEGORIES, catOf, parseAmount, fmt, toInput, splitShares, balance, ymd, parseDay, addDays, addMonths, byRecent, monthTotals, isPending, upcoming, limitLevel } from './logic.js';
import { T, setLang, getLang, savedLang, locale } from './i18n.js';
import { firebaseStore, demoStore } from './store.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PATHS = {
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', chart: '<path d="M5 20v-8M12 20V4M19 20v-5"/>',
  swap: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  gear: '<circle cx="12" cy="12" r="2.8"/><path d="M10.1 5.3L10.4 2.8L13.6 2.8L13.9 5.3L15.5 5.9L17.4 4.4L19.6 6.6L18.1 8.5L18.7 10.1L21.2 10.4L21.2 13.6L18.7 13.9L18.1 15.5L19.6 17.4L17.4 19.6L15.5 18.1L13.9 18.7L13.6 21.2L10.4 21.2L10.1 18.7L8.5 18.1L6.6 19.6L4.4 17.4L5.9 15.5L5.3 13.9L2.8 13.6L2.8 10.4L5.3 10.1L5.9 8.5L4.4 6.6L6.6 4.4L8.5 5.9z"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  filter: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  left: '<path d="M14 6l-6 6 6 6"/>', right: '<path d="M10 6l6 6-6 6"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  clip: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>', bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  building: '<path d="M6 21V4h12v17M3 21h18M10 8h1M14 8h1M10 12h1M14 12h1M11 21v-4h2v4"/>',
  sofa: '<path d="M6 11V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v6H3zM6 18v2M18 18v2"/>',
  tool: '<path d="M14.5 6.5a4 4 0 0 1 5-1.5l-2.700 2.700 1.500 1.500L21 6.500a4 4 0 0 1-5.500 5L8 19a2 2 0 0 1-3-3l7.500-7.500a4 4 0 0 1 2-2z"/>',
  cart: '<path d="M3 4h2l2.500 11h10L20 7H6"/><circle cx="9" cy="19" r="1.500"/><circle cx="16" cy="19" r="1.500"/>',
  fork: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 1-4 5-4 9h4"/>',
  car: '<path d="M4 16v-4l2-6h12l2 6v4zM4 12h16M6 16v3M18 16v3"/>', heart: '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>',
  ticket: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10"/>', shirt: '<path d="M8 4L3 8l2 4 2-1v9h10v-9l2 1 2-4-5-4a4 4 0 0 1-8 0z"/>',
  plane: '<path d="M3 13l18-9-7 17-3-7z"/>', gift: '<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7S7 7 8 4s4 3 4 3 3-6 4-3-4 3-4 3z"/>',
  loop: '<path d="M5 11V9a3 3 0 0 1 3-3h11l-3-3M19 13v2a3 3 0 0 1-3 3H5l3 3"/>',
  dots: '<path stroke-width="3" d="M6 12h.01M12 12h.01M18 12h.01"/>', wallet: '<path d="M4 7h15v12H4zM4 7l11-3v3M15 13h4"/>',
  star: '<path d="M12 4l2.500 5 5.500.800-4 4 1 5.700-5-2.700-5 2.700 1-5.700-4-4 5.500-.800z"/>', back: '<path d="M9 7l-5 5 5 5M4 12h11a5 5 0 0 1 5 5"/>'
};
const ico = (n, c = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${c}">${PATHS[n]}</svg>`;
const GOOGLE = '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="none"><path fill="#4285F4" d="M22 12.200c0-.700-.100-1.400-.200-2H12v3.900h5.600a4.800 4.800 0 0 1-2.100 3.100v2.600h3.400c2-1.800 3.100-4.500 3.100-7.600z"/><path fill="#34A853" d="M12 22.300c2.800 0 5.200-.900 6.900-2.500l-3.400-2.600c-.900.600-2.100 1-3.500 1-2.700 0-5-1.800-5.800-4.300H2.700v2.700A10.300 10.300 0 0 0 12 22.300z"/><path fill="#FBBC05" d="M6.200 13.900a6.200 6.200 0 0 1 0-3.900V7.300H2.700a10.300 10.300 0 0 0 0 9.300z"/><path fill="#EA4335" d="M12 5.700c1.500 0 2.900.500 4 1.600l3-3A10.300 10.300 0 0 0 2.700 7.300L6.200 10C7 7.500 9.300 5.700 12 5.700z"/></svg>';

const cfg = window.KS_CONFIG || {}, demo = !!window.KS_DEMO || new URLSearchParams(location.search).has('demo');
const ready = !!(cfg.firebase && cfg.firebase.apiKey && cfg.googleClientId);
const store = demo ? demoStore() : ready ? firebaseStore(cfg) : null;

const today = () => ymd(new Date());
const S = { user: undefined, house: undefined, entries: null, pending: false, view: 'home', day: today(), week: 0, month: today().slice(0, 7), filter: 'tutto', q: '', who: null, error: '' };
let me = 0, stopHouse, stopEntries, form = null;

const person = i => S.house.people['p' + i] || { name: '?' };
const nm = i => i === me ? T('Tu') : person(i).name;
const initial = i => esc((person(i).name || '?')[0].toUpperCase());
const avatar = i => { const p = person(i).photo; return `<span class="ava">${/^https:\/\//.test(p || '') ? `<img src="${esc(p)}" alt="" referrerpolicy="no-referrer">` : initial(i)}</span>`; };
const dfmt = (s, o) => parseDay(s).toLocaleDateString(locale(), o);
const everyText = n => n === 1 ? T('Ogni mese') : T('Ogni {0} mesi', n);
const dayName = s => s === today() ? T('Oggi') : s === addDays(today(), -1) ? T('Ieri') : dfmt(s, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase());
const title = e => e.type === 'saldo' ? T('Saldo tra voi') : e.description || T(catOf(e.category).name);
const seenKey = () => 'ksspese_seen_' + S.user.email;
const seen = () => { try { return Number(localStorage.getItem(seenKey())) || 0; } catch { return 0; } };
const news = () => (S.entries || []).filter(e => e.by !== me).sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));

function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3000); }
function fail(e) {
  console.error(e);
  toast(e.code === 'permission-denied' ? T('Operazione non consentita per questo account.') : T('Salvataggio non riuscito. Riprova.'));
}

/* ---------- viste ---------- */
function row(e, withDate) {
  const c = catOf(e.category), inc = e.type === 'ricavo', sal = e.type === 'saldo';
  const cls = sal ? 'saldo' : c.area, icon = sal ? 'swap' : c.icon;
  const when = withDate ? dfmt(e.date, { day: 'numeric', month: 'short' }) + ' · ' : '';
  const verb = sal ? `${esc(nm(e.paidBy))} → ${esc(e.paidBy === me ? nm(1 - me) : T('te'))}` : inc ? esc(e.paidBy === me ? T('Ricevuto da te') : T('Ricevuto da ') + nm(e.paidBy)) : esc(e.paidBy === me ? T('Hai pagato tu') : T('Ha pagato ') + nm(e.paidBy));
  const info = e.ghost ? esc((e.date <= today() ? T('Da confermare') : T('Prevista')) + ' · ' + nm(e.paidBy)) : verb;
  const share = e.type === 'spesa' ? `<span>${e.shares[me] ? T('tua quota ') + fmt(e.shares[me]) : T('non ti riguarda')}</span>` : '';
  return `<button class="row${e.ghost ? ' ghost' : ''}" data-a="open" data-id="${esc(e.id)}"><span class="ic ${cls}">${ico(icon)}</span><span class="x"><b>${esc(title(e))}</b><span>${when}${info}${e.repeat ? ico('loop', 'clip') : ''}${e.receipt ? ico('clip', 'clip') : ''}</span></span><span class="a"><b class="num ${inc ? 'pos' : sal ? '' : 'neg'}">${inc ? fmt(e.amount, true) : fmt(e.amount)}</b>${share}</span></button>`;
}
function balanceText() {
  const b = balance(S.entries) * (me === 0 ? 1 : -1), o = person(1 - me).name;
  return { b, text: b === 0 ? T('Siete in pari') : b > 0 ? T('{0} ti deve', o) : T('Devi a {0}', o) };
}
function balanceCard() {
  const { b, text } = balanceText();
  return `<section class="card hot"><div class="m"><span class="pill">${T('Saldo')}</span><span>${S.pending ? T('In attesa di sincronizzazione') : T('Aggiornato')}</span></div><div class="r"><span class="t">${esc(text)}</span><span class="t num">${fmt(Math.abs(b))}</span></div><div class="r"><span class="s">${T('Tu e {0}', esc(person(1 - me).name))}</span></div>${b ? `<button class="bt dk" data-a="settle">${b > 0 ? T('Registra rimborso ricevuto') : T('Salda il debito')}</button>` : ''}</section>`;
}
function head() {
  const n = news()[0], dot = n && (n.updatedAt || n.createdAt) > seen();
  return `<header class="top">${avatar(me)}<div class="hi"><b>${T('Ciao')} ${esc(person(me).name)}</b><span>${demo ? T('Dati di esempio') : T('Conti condivisi con ') + esc(person(1 - me).name)}</span></div><button class="ib" data-a="settings" aria-label="${T('Impostazioni')}">${ico('gear')}</button><button class="ib" data-a="news" aria-label="${T('Novità')}${dot ? T(', ci sono nuovi movimenti') : ''}">${ico('bell')}${dot ? '<i class="dot"></i>' : ''}</button></header>`;
}
const search = () => `<div class="search">${ico('search')}<input id="q" type="search" placeholder="${T('Cerca un movimento')}" aria-label="${T('Cerca un movimento')}" value="${esc(S.q)}" autocomplete="off"><button class="ib" data-a="nav" data-v="list" aria-label="${T('Filtri')}">${ico('filter')}</button></div>`;

const limit = () => (S.house.limit && S.house.limit.amount) || 0;
function limitBar(spent) {
  const max = limit(); if (!max) return `<button class="lim" data-a="limit">${T('Imposta un limite mensile')}</button>`;
  const lv = limitLevel(spent, max), pc = Math.floor(spent / max * 100);
  return `<button class="lim" data-a="limit"><span class="r"><span>${T('Limite mensile')}</span><span class="num">${fmt(max)}</span></span><span class="trk"><i class="l${lv}" style="width:${Math.min(100, pc)}%"></i></span><span class="l${lv}">${lv === 2 ? T('Superato di {0}', fmt(spent - max)) : T('Usato: {0}%, restano {1}', pc, fmt(max - spent))}</span></button>`;
}

function home() {
  const base = addDays(today(), S.week * 7), mon = addDays(base, -((parseDay(base).getDay() + 6) % 7));
  const has = new Set([...S.entries, ...S.ghosts].map(e => e.date));
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const strip = days.map((d, i) => `<button data-a="day" data-d="${d}" aria-pressed="${d === S.day}" aria-label="${esc(dfmt(d, { weekday: 'long', day: 'numeric', month: 'long' }))}" class="${i === 6 ? 'sun' : ''} ${has.has(d) ? 'has' : ''}">${dfmt(d, { weekday: 'short' }).replace(/^./, c => c.toUpperCase())}<b>${parseDay(d).getDate()}</b></button>`).join('');
  const m = S.day.slice(0, 7), t = monthTotals(S.entries, m), of = [...S.ghosts, ...S.entries].filter(e => e.date === S.day).sort(byRecent);
  const spent = of.filter(e => e.type === 'spesa' && !e.ghost).reduce((a, e) => a + e.amount, 0);
  const last = [...S.ghosts.filter(e => e.next && e.date !== S.day), ...S.entries.filter(e => e.date !== S.day).sort(byRecent).slice(0, 5)].sort(byRecent);
  return head() + search() + `<div class="wk"><button data-a="week" data-n="-1" aria-label="${T('Settimana precedente')}">${ico('left')}</button><span>${esc(dfmt(mon, { month: 'long', year: 'numeric' }))}</span><button data-a="week" data-n="1" aria-label="${T('Settimana successiva')}">${ico('right')}</button></div><div class="days">${strip}</div>` + balanceCard() +
    `<section class="card"><div class="m"><span class="pill">${esc(dfmt(m + '-01', { month: 'long' }))}</span><span>${T('Totale di entrambi')}</span></div><div class="r"><span class="t">${T('Uscite')}</span><span class="t num neg">${fmt(t.spese)}</span></div><div class="r"><span class="s">${T('Casa {0} · Quotidiane {1}', fmt(t.casa), fmt(t.giorno))}</span></div><div class="r" style="margin-top:8px"><span class="s">${T('Entrate')}</span><span class="num pos">${fmt(t.ricavi, true)}</span></div>${limitBar(t.spese)}<button class="bt" data-a="add">${T('Aggiungi uscita')}</button></section>` +
    `<div class="sec"><h2>${esc(dayName(S.day))}</h2>${spent ? `<span class="num neg">${fmt(spent)}</span>` : ''}</div>${of.length ? of.map(e => row(e)).join('') : `<p class="empty">${T('Nessun movimento in questo giorno.')}</p>`}` +
    (last.length ? `<div class="sec"><h2>${T('Altri movimenti')}</h2><button data-a="nav" data-v="list">${T('Vedi tutti')}</button></div>${last.map(e => row(e, true)).join('')}` : '');
}
const monthBar = () => `<div class="mon"><button data-a="month" data-n="-1" aria-label="${T('Mese precedente')}">${ico('left')}</button><h1>${esc(dfmt(S.month + '-01', { month: 'long', year: 'numeric' }))}</h1><button data-a="month" data-n="1" aria-label="${T('Mese successivo')}">${ico('right')}</button></div>`;
const FILTERS = [['tutto', 'Tutto'], ['casa', 'Casa'], ['giorno', 'Quotidiane'], ['ricavo', 'Entrate'], ['saldo', 'Saldi']];

function results() {
  const q = S.q.trim().toLowerCase();
  const l = [...S.ghosts.filter(e => !q || e.next), ...S.entries].filter(e => (q || e.date.startsWith(S.month)) &&
    (S.filter === 'tutto' || (S.filter === 'ricavo' || S.filter === 'saldo' ? e.type === S.filter : e.type === 'spesa' && catOf(e.category).area === S.filter)) &&
    (!q || (title(e) + ' ' + (e.type === 'saldo' ? '' : catOf(e.category).name + ' ' + T(catOf(e.category).name))).toLowerCase().includes(q))).sort(byRecent);
  if (!l.length) return `<p class="empty">${q ? T('Nessun risultato.') : T('Nessun movimento in questo mese.')}</p>`;
  let out = '', d = '';
  for (const e of l) {
    if (e.date !== d) { d = e.date; const s = l.filter(x => x.date === d && x.type === 'spesa' && !x.ghost).reduce((a, x) => a + x.amount, 0); out += `<div class="dh"><span>${esc(dayName(d))}${q ? ' ' + d.slice(0, 4) : ''}</span>${s ? `<span class="num neg">${fmt(s)}</span>` : ''}</div>`; }
    out += row(e);
  }
  return out;
}
const listView = () => search().replace(/<button class="ib"[\s\S]*?<\/button>/, '') + (S.q ? '' : monthBar()) + `<div class="chips">${FILTERS.map(([k, n]) => `<button class="chip" data-a="filter" data-f="${k}" aria-pressed="${S.filter === k}">${T(n)}</button>`).join('')}</div><div id="res">${results()}</div>`;

function stats() {
  const t = monthTotals(S.entries, S.month, S.who), months = Array.from({ length: 6 }, (_, i) => addMonths(S.month, i - 5));
  const all = months.map(m => monthTotals(S.entries, m, S.who)), max = Math.max(1, ...all.flatMap(x => [x.spese, x.ricavi]));
  const cats = Object.entries(t.cats).sort((a, b) => b[1] - a[1]), top = cats.length ? cats[0][1] : 1, net = t.ricavi - t.spese;
  const seg = [[null, T('Insieme')], [me, T('Tu')], [1 - me, person(1 - me).name]];
  return monthBar() + `<div class="seg">${seg.map(([v, n]) => `<button data-a="who" data-w="${v}" aria-pressed="${S.who === v}">${esc(n)}</button>`).join('')}</div>
  <div class="tri"><div class="card"><span class="s">${T('Uscite')}</span><b class="num neg">${fmt(t.spese)}</b></div><div class="card"><span class="s">${T('Entrate')}</span><b class="num pos">${fmt(t.ricavi)}</b></div></div>
  <section class="card ${net >= 0 ? 'hot' : ''}"><div class="r"><span class="t">${net >= 0 ? T('Guadagno') : T('Perdita')}</span><span class="t num">${fmt(Math.abs(net))}</span></div><div class="r"><span class="s">${T(S.who === null ? T('Entrate meno uscite del mese') : T('Entrate meno quota di uscite del mese'))}</span></div></section>
  <section class="card"><h2>${T('Ultimi sei mesi')}</h2><div class="cols">${months.map((m, i) => `<button data-a="setmonth" data-m="${m}" aria-pressed="${m === S.month}" aria-label="${esc(dfmt(m + '-01', { month: 'long' }))}: ${T('uscite {0}, entrate {1}', fmt(all[i].spese), fmt(all[i].ricavi))}"><span class="p"><i style="height:${all[i].spese / max * 100}%"></i><i class="in" style="height:${all[i].ricavi / max * 100}%"></i></span>${esc(dfmt(m + '-01', { month: 'short' }))}</button>`).join('')}</div><div class="lg"><span><i></i>${T('Uscite')}</span><span><i class="in"></i>${T('Entrate')}</span></div></section>
  <div class="sec"><h2>${T('Uscite per categoria')}</h2></div>${cats.length ? cats.map(([c, v]) => `<div class="bar"><div class="r"><span>${esc(T(catOf(c).name))}</span><span class="num">${fmt(v)} · ${Math.round(v / t.spese * 100)}%</span></div><div class="trk"><i class="${catOf(c).area}" style="width:${v / top * 100}%"></i></div></div>`).join('') : `<p class="empty">${T('Nessuna uscita in questo mese.')}</p>`}`;
}
function balances() {
  const l = S.entries.filter(e => e.type === 'saldo').sort(byRecent);
  const paid = i => S.entries.filter(e => e.type === 'spesa' && e.paidBy === i).reduce((a, e) => a + e.amount, 0);
  const due = i => S.entries.filter(e => e.type === 'spesa').reduce((a, e) => a + e.shares[i], 0);
  const box = i => `<div class="card"><span class="s">${esc(nm(i))}</span><b class="num">${fmt(paid(i))}</b><span class="s">${T('pagati, quota {0}', fmt(due(i)))}</span></div>`;
  return `<div class="mon"><h1>${T('Saldi')}</h1></div>` + balanceCard() + `<div class="tri">${box(me)}${box(1 - me)}</div><div class="sec"><h2>${T('Rimborsi registrati')}</h2></div>${l.length ? l.map(e => row(e, true)).join('') : `<p class="empty">${T('Nessun rimborso registrato.')}</p>`}`;
}
const NAV = [['home', 'home', 'Home'], ['list', 'list', 'Movimenti'], ['add', 'plus', 'Aggiungi'], ['stats', 'chart', 'Statistiche'], ['bal', 'swap', 'Saldi']];
const nav = () => `<nav aria-label="${T('Principale')}">${NAV.map(([v, i, n]) => `<button ${v === 'add' ? 'data-a="add"' : `data-a="nav" data-v="${v}"`} aria-label="${T(n)}" ${S.view === v ? 'aria-current="page"' : ''}>${ico(i)}</button>`).join('')}</nav>`;

const NAME = 'ksspese_name';
const saved = () => { try { return localStorage.getItem(NAME) || ''; } catch { return ''; } };
const remember = n => { try { n ? localStorage.setItem(NAME, n) : localStorage.removeItem(NAME); } catch { /* memoria non disponibile */ } };
// Saluto a tutto schermo: copre il caricamento e resta visibile almeno 1,2 secondi.
function hello(name) {
  if (!S.hello) { S.hello = true; setTimeout(() => { S.greeted = true; render(); }, 1200); }
  if (!$('.hey h1') || $('#who') || $('.hey h1').textContent !== T('Ciao') + ', ' + name) $('#app').innerHTML = `<div class="hey"><h1>${T('Ciao')}, ${esc(name)}</h1></div>`;
}
const langSeg = () => `<div class="seg lang">${[['it', 'Italiano'], ['es', 'Español']].map(([l, n]) => `<button type="button" lang="${l}" data-a="lang" data-l="${l}" aria-pressed="${getLang() === l}">${n}</button>`).join('')}</div>`;
const loading = () => { if (saved()) hello(saved()); else $('#app').innerHTML = `<p class="loading">${T('Caricamento…')}</p>`; };
const rename = name => store.updatePerson(me, { ...person(me), name, photo: person(me).photo || S.user.photo || '', named: true, lang: getLang() }, [...new Set([...(S.house.joined || []), S.user.email])]).catch(fail);

function render() {
  const app = $('#app');
  if (!store) { app.innerHTML = `<div class="wel"><h1>${T('Configurazione da completare')}</h1><p>${T("Mancano i dati Firebase in config.js. Intanto puoi provare l'app con dati di esempio.")}</p><a class="bt" href="?demo" style="text-decoration:none">${T('Apri la demo')}</a></div>`; return; }
  if (S.user === undefined) return loading();
  if (!S.user) {
    app.innerHTML = `<div class="wel"><h1>${T('I vostri conti, in un posto solo.')}</h1><p>${T('Entrate e uscite di casa e di ogni giorno, condivise tra due account Google.')}</p><p class="err" role="alert">${esc(S.error)}</p><button class="bt goo" data-a="login">${GOOGLE}${T('Accedi con Google')}</button>${langSeg()}</div>`; return;
  }
  if (S.error) { app.innerHTML = `<div class="wel"><h1>${T('Accesso non riuscito')}</h1><p>${esc(S.error)}</p><button class="bt" data-a="reload">${T('Riprova')}</button><button class="bt no" data-a="logout">${T('Usa un altro account')}</button></div>`; return; }
  if (S.house === undefined) return loading();
  if (S.house === null) {
    if ($('#link')) return;
    app.innerHTML = `<form class="wel" id="link"><h1>${T("Collega l'altro account")}</h1><p>${T("Hai effettuato l'accesso come {0}. Inserisci l'indirizzo Gmail della persona con cui dividi le uscite.", esc(S.user.email))}</p><label class="f"><span>${T("Gmail dell'altra persona")}</span><input name="email" type="email" inputmode="email" autocapitalize="none" autocomplete="off" placeholder="${T('nome@gmail.com')}" required></label><p class="err" role="alert"></p><button class="bt">${T('Collega gli account')}</button><button type="button" class="bt no" data-a="logout">${T('Esci')}</button></form>`; return;
  }
  if (!person(me).named) {
    if ($('#who')) return;
    app.innerHTML = `<form class="hey" id="who"><h1>${T('Come ti chiami?')}</h1><p>${T("È il nome che vedrà l'altra persona nei conti condivisi e nelle quote delle uscite.")}</p><input name="nome" aria-label="${T('Il tuo nome')}" maxlength="20" autocomplete="given-name" autocapitalize="words" enterkeyhint="done" value="${esc(S.user.name)}" required><button class="bt dk">${T('Continua')}</button>${langSeg()}</form>`; return;
  }
  remember(person(me).name);
  if (!S.entries || !S.greeted) return hello(person(me).name);
  const foc = document.activeElement && document.activeElement.id === 'q', pos = foc && document.activeElement.selectionStart;
  app.innerHTML = ({ home, list: listView, stats, bal: balances })[S.view]() + nav();
  ask(); tell();
  if (foc) { const q = $('#q'); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch { /* tipo non supportato */ } } }
}

/* ---------- finestre ---------- */
const sheet = $('#sheet');
function openSheet(name, html) { sheet.innerHTML = `<div class="sh"><h2>${esc(name)}</h2><button data-a="close" aria-label="${T('Chiudi')}">${ico('x')}</button></div><div class="bd">${html}</div>`; if (!sheet.open) sheet.showModal(); }
const closeSheet = () => sheet.close();
sheet.addEventListener('close', () => { form = null; S.asking = false; sheet.innerHTML = ''; if (S.entries) setTimeout(ask); });
sheet.addEventListener('click', e => { if (e.target === sheet && !form) closeSheet(); });

function startForm(e, preset = {}) {
  form = e ? { ...e, amountText: toInput(e.amount), receiptOld: e.receipt, custom: e.split === 'custom' ? toInput(e.shares[me]) : '', every: e.repeat ? e.repeat.every : 1, repeats: !!e.repeat }
    : { type: 'spesa', area: 'giorno', category: '', description: '', amountText: '', date: S.view === 'home' && S.day <= today() ? S.day : today(), paidBy: me, split: 'equal', custom: '', every: 1, repeats: false, ...preset };
  if (e && e.type === 'spesa') form.area = catOf(e.category).area;
  drawForm();
  if (!e && !preset.amountText) $('#amt').focus();
}
const ROW = 36; // altezza di una riga della rotella, come in style.css
function drawForm() {
  const f = form, edit = !!f.id, cats = f.type === 'ricavo' ? CATEGORIES.ricavo : CATEGORIES[f.area];
  const seg = (a, items, cur) => `<div class="seg">${items.map(([v, n]) => `<button type="button" data-a="${a}" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${esc(n)}</button>`).join('')}</div>`;
  const people = [[me, T('Tu')], [1 - me, person(1 - me).name]];
  const label = { spesa: T('Chi ha pagato'), ricavo: T('Chi ha ricevuto'), saldo: T('Chi restituisce i soldi') }[f.type];
  const old = $('.bd', sheet), top = old ? old.scrollTop : 0;
  openSheet(T((edit ? 'Modifica ' : f.type === 'saldo' ? 'Nuovo ' : 'Nuova ') + { spesa: 'uscita', ricavo: 'entrata', saldo: 'rimborso' }[f.type]), `<form id="entry" novalidate>
  ${edit || f.type === 'saldo' ? '' : seg('ftype', [['spesa', T('Uscita')], ['ricavo', T('Entrata')]], f.type)}
  <div class="amt"><label for="amt">€</label><input id="amt" name="amount" inputmode="decimal" autocomplete="off" placeholder="0,00" aria-label="${T('Importo in euro')}" value="${esc(f.amountText)}"></div>
  <label class="f"><span>${T('Descrizione')}</span><input name="description" maxlength="200" autocomplete="off" placeholder="${f.type === 'ricavo' ? T('Es. stipendio di dicembre') : f.type === 'saldo' ? T('Facoltativa') : T('Es. spesa al mercato')}" value="${esc(f.description)}"></label>
  ${f.type === 'spesa' ? seg('farea', [['giorno', T('Quotidiana')], ['casa', T('Casa')]], f.area) : ''}
  ${f.type === 'saldo' ? '' : `<div class="cats">${cats.map(([id, n, i]) => `<button type="button" data-a="fcat" data-v="${id}" aria-pressed="${f.category === id}">${ico(i)}${esc(T(n))}</button>`).join('')}</div>`}
  <label class="f"><span>${T('Data')}</span><input type="date" name="date" value="${esc(f.date)}" required></label>
  <span class="lb">${label}</span>${seg('fpaid', people, f.paidBy)}
  ${f.type === 'spesa' ? `<span class="lb">${T('Come si divide')}</span>${seg('fsplit', [['equal', T('Metà')], ['only' + me, T('Solo tu')], ['only' + (1 - me), T('Solo ') + person(1 - me).name], ['custom', T('Quote')]], f.split)}${f.split === 'custom' ? `<label class="f"><span>${T('La tua quota in euro (il resto è di {0})', esc(person(1 - me).name))}</span><input name="custom" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(f.custom)}"></label>` : ''}
  <button type="button" class="sw" role="switch" aria-checked="${f.repeats}" data-a="frepeat"><span>${T('Si ripete')}</span><i></i></button>
  ${f.repeats ? `<div class="wheel"><div id="every" role="listbox" tabindex="0" aria-label="${T('Ogni quanti mesi si ripete')}">${Array.from({ length: 12 }, (_, i) => `<div role="option" aria-selected="${f.every === i + 1}" data-a="fevery" data-v="${i + 1}">${everyText(i + 1)}</div>`).join('')}</div></div>` : ''}
  <div class="up">${f.photo ? `<img src="${f.photo}" alt="${T('Scontrino')}">` : ''}<label>${ico('camera')}${f.photo || (f.receiptOld && f.photo !== null) ? T('Sostituisci foto scontrino') : T('Aggiungi foto scontrino')}<input type="file" accept="image/*" id="photo"></label>${f.photo || (f.receiptOld && f.photo !== null) ? `<button type="button" class="ib" data-a="nophoto" aria-label="${T('Rimuovi foto')}">${ico('x')}</button>` : ''}</div>` : ''}
  <p class="err" role="alert"></p><button class="bt">${edit ? T('Salva modifiche') : T('Salva')}</button></form>`);
  $('.bd', sheet).scrollTop = top;
  const w = $('#every');
  if (w) {
    w.scrollTop = (f.every - 1) * ROW;
    w.addEventListener('scroll', () => {
      const n = Math.max(1, Math.min(12, Math.round(w.scrollTop / ROW) + 1));
      if (n === f.every) return;
      f.every = n; [...w.children].forEach((o, i) => o.setAttribute('aria-selected', i + 1 === n));
    }, { passive: true });
    w.addEventListener('keydown', ev => { const s = { ArrowDown: 1, ArrowUp: -1 }[ev.key]; if (s) { ev.preventDefault(); w.scrollTo({ top: (f.every - 1 + s) * ROW }); } });
  }
}
function readForm() { const el = $('#entry'); if (!el || !form) return; form.amountText = el.amount.value; form.description = el.description.value; form.date = el.date.value; if (el.custom) form.custom = el.custom.value; }

async function submitEntry() {
  readForm();
  const f = form, err = m => { const p = $('#entry .err'); p.textContent = m; p.scrollIntoView({ block: 'center' }); };
  const amount = parseAmount(f.amountText);
  if (!amount) return err(T('Inserisci un importo valido, ad esempio 12,50.'));
  if (f.type !== 'saldo' && !f.category) return err(T('Scegli una categoria.'));
  if (!/^\d{4}-\d\d-\d\d$/.test(f.date)) return err(T('Inserisci la data.'));
  if (f.busy) return err(T('Attendi: la foto è ancora in elaborazione.'));
  let shares = [0, 0];
  if (f.type === 'saldo') shares = f.paidBy === 0 ? [0, amount] : [amount, 0];
  if (f.type === 'spesa') {
    let v; if (f.split === 'custom') { v = parseAmount(f.custom); if (v !== null && me === 1) v = amount - v; }
    shares = splitShares(amount, f.split, f.paidBy, v);
    if (!shares) return err(T("La tua quota deve essere compresa tra 0 e l'importo totale."));
  }
  const now = Date.now(), photo = f.type === 'spesa' ? f.photo : undefined;
  const e = { type: f.type, description: f.description.trim(), category: f.type === 'saldo' ? 'saldo' : f.category, amount, date: f.date, paidBy: f.paidBy, split: f.type === 'spesa' ? f.split : 'equal', shares, by: me, createdAt: f.createdAt || now, updatedAt: now, receipt: photo === undefined ? !!f.receiptOld : !!photo };
  if (f.id) e.id = f.id;
  const cur = f.id && S.all.find(x => x.id === f.id), old = f.repeat;
  // Se intanto la serie è passata alla spesa successiva, non va riattivata su questa.
  if (f.type === 'spesa' && f.repeats && !(old && cur && !cur.repeat)) e.repeat = { every: f.every, day: old && cur.date === f.date ? old.day : +f.date.slice(8), id: old ? old.id : crypto.randomUUID().replace(/-/g, ''), ...(old && old.skip && cur.date === f.date ? { skip: old.skip } : {}) };
  if (f.confirmed) e.confirmed = true;
  store.save(e, photo).catch(fail); // senza rete resta in coda e parte alla riconnessione
  closeSheet();
  if (f.id || !navigator.onLine) toast(navigator.onLine ? T('Salvato') : T('Salvato sul telefono, si sincronizza appena torna la rete'));
}

async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    for (const [side, q] of [[1500, .72], [1300, .6], [1000, .55], [800, .45]]) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      const d = c.toDataURL('image/jpeg', q); if (d.length < 700000) return d;
    }
    throw new Error('size');
  } finally { URL.revokeObjectURL(url); }
}

function detail(id) {
  const e = S.ghosts.find(x => x.id === id) || S.entries.find(x => x.id === id); if (!e) return;
  const first = e.ghost && upcoming(S.all.find(x => x.id === e.holder), today())[0];
  const c = catOf(e.category), kv = (k, v) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`;
  openSheet(title(e), `<p class="big num ${{ ricavo: 'pos', spesa: 'neg' }[e.type] || ''}">${fmt(e.amount, e.type === 'ricavo')}</p>` +
    (e.description && e.type === 'saldo' ? kv(T('Descrizione'), esc(e.description)) : '') +
    (e.type === 'saldo' ? '' : kv(T('Categoria'), esc(T(c.name)) + (e.type === 'spesa' ? ' · ' + (c.area === 'casa' ? T('Casa') : T('Quotidiana')) : ''))) +
    kv(T('Data'), esc(dfmt(e.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))) +
    kv({ spesa: T('Pagato da'), ricavo: T('Ricevuto da'), saldo: T('Restituito da') }[e.type], esc(nm(e.paidBy))) +
    (e.type === 'spesa' ? kv(T('Tua quota'), fmt(e.shares[me])) + kv(T('Quota di ') + esc(person(1 - me).name), fmt(e.shares[1 - me])) : '') +
    (e.ghost ? kv(T('Stato'), e.date <= today() ? T('Da confermare') : T('Prevista')) : '') +
    (e.repeat ? kv(T('Si ripete'), everyText(e.repeat.every) + (e.ghost ? '' : '<br><small class="mut">' + T('prossima: ') + esc(dfmt(upcoming(e, today())[0], { day: 'numeric', month: 'long', year: 'numeric' })) + '</small>')) : '') +
    kv(T('Inserito da'), esc(nm(e.by))) + (e.receipt ? `<div id="rec"><p class="empty">${T('Carico lo scontrino…')}</p></div>` : '') +
    (!e.ghost ? '' : e.next ? choice(e) : `<p class="empty">${T('Prima va confermata quella del {0}.', esc(dfmt(first, { day: 'numeric', month: 'long' })))}</p>`) +
    (e.ghost && e.id !== e.holder ? `<button class="bt no" data-a="open" data-id="${esc(e.holder)}">${T('Modifica o ferma la ripetizione')}</button>` : `<div class="two"><button class="bt gh" data-a="del" data-id="${esc(id)}">${T('Elimina')}</button><button class="bt${e.ghost ? ' gh' : ''}" data-a="edit" data-id="${esc(id)}">${T('Modifica')}</button></div>`));
  if (e.receipt) store.receipt(id).then(d => { const r = $('#rec'); if (r) r.innerHTML = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d || '') ? `<img class="rec" alt="${T('Foto dello scontrino')}" src="${d}">` : `<p class="empty">${T('Foto non disponibile.')}</p>`; }).catch(() => { const r = $('#rec'); if (r) r.innerHTML = `<p class="empty">${T('Foto non disponibile senza rete.')}</p>`; });
}
function showNews() {
  const l = news().slice(0, 20), s = seen();
  openSheet(T('Novità'), l.length ? `<p class="mut">${T('Inserimenti e modifiche di {0}. I nuovi hanno il segno •', esc(person(1 - me).name))}</p>` + l.map(e => row({ ...e, ...((e.updatedAt || e.createdAt) > s ? { description: '• ' + title(e) } : {}) }, true)).join('') : `<p class="empty">${T('Ancora nessun movimento inserito da {0}.', esc(person(1 - me).name))}</p>`);
  try { localStorage.setItem(seenKey(), Date.now()); } catch { /* memoria non disponibile */ }
  render();
}
function settings() {
  const o = 1 - me, joined = (S.house.joined || []).includes(S.house.emails[o]);
  openSheet(T('Impostazioni'), `<form id="name"><label class="f"><span>${T('Il tuo nome')}</span><input name="name" maxlength="20" value="${esc(person(me).name)}" required></label><button class="bt">${T('Salva nome')}</button></form><button class="bt gh" data-a="limit" style="margin-top:12px">${T('Limite mensile di uscite')}</button><span class="lb" style="margin-top:18px">${T('Lingua')}</span>${langSeg()}<div style="margin-top:16px"><div class="kv"><span>${T('Il tuo account')}</span><b>${esc(S.user.email)}</b></div><div class="kv"><span>${T('Account collegato')}</span><b>${esc(S.house.emails[o])}<br><small class="mut">${joined ? T('Attivo') : T("Non ha ancora effettuato l'accesso")}</small></b></div></div><button class="bt no" data-a="logout" style="margin-top:10px">${T('Esci da questo dispositivo')}</button>`);
}

/* ---------- eventi ---------- */
const go = v => { S.view = v; render(); scrollTo(0, 0); };
const actions = {
  login: () => store.login(), reload: () => location.reload(),
  logout: async () => { closeSheet(); remember(''); S.hello = S.greeted = false; S.known = null; await store.logout(); S.error = ''; },
  nav: d => { if (d.v !== 'list') S.q = ''; go(d.v); },
  day: d => { S.day = d.d; render(); }, week: d => { S.week += +d.n; const days = +d.n * 7; S.day = addDays(S.day, days); render(); },
  month: d => { S.month = addMonths(S.month, +d.n); render(); }, setmonth: d => { S.month = d.m; render(); },
  filter: d => { S.filter = d.f; render(); }, who: d => { S.who = d.w === 'null' ? null : +d.w; render(); },
  lang: d => {
    setLang(d.l, true);
    if (S.house && person(me).named) store.updatePerson(me, { ...person(me), lang: d.l }, S.house.joined).catch(fail);
    $('#app').innerHTML = ''; render();
    if (sheet.open) settings();
  },
  yes: d => resolve(d, 'confirm'), skip: d => resolve(d, 'skip'),
  limit: limitSheet, nolimit: () => { store.setLimit(null).catch(fail); closeSheet(); toast(T('Limite tolto')); },
  ban: d => { hideBan(); if (form) return; d.id ? detail(d.id) : showNews(); },
  add: () => startForm(null), close: closeSheet, news: showNews, settings,
  settle: () => { const { b } = balanceText(); startForm(null, { type: 'saldo', paidBy: b > 0 ? 1 - me : me, amountText: toInput(Math.abs(b)), date: today() }); },
  open: d => detail(d.id), edit: d => startForm(S.all.find(e => e.id === d.id)),
  del: (d, el) => {
    if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = S.all.find(x => x.id === d.id).repeat ? T('Elimina e ferma ripetizione') : T('Conferma eliminazione'); return; }
    const e = S.all.find(x => x.id === d.id); store.remove(e).catch(fail); closeSheet(); toast(T('Eliminato'));
  },
  ftype: d => { readForm(); form.type = d.v; form.category = ''; drawForm(); }, farea: d => { readForm(); form.area = d.v; form.category = ''; drawForm(); },
  fcat: d => { readForm(); form.category = d.v; drawForm(); }, fpaid: d => { readForm(); form.paidBy = +d.v; drawForm(); },
  frepeat: () => { readForm(); form.repeats = !form.repeats; drawForm(); const w = $('.wheel'); if (w) w.scrollIntoView({ block: 'center' }); },
  fevery: d => $('#every').scrollTo({ top: (d.v - 1) * ROW, behavior: 'smooth' }),
  fsplit: d => { readForm(); form.split = d.v; drawForm(); }, nophoto: () => { readForm(); form.photo = null; drawForm(); }
};
document.addEventListener('click', ev => { const el = ev.target.closest('[data-a]'); if (el) actions[el.dataset.a](el.dataset, el); });
document.addEventListener('input', ev => {
  if (ev.target.id !== 'q') return;
  const had = !!S.q; S.q = ev.target.value;
  if (S.view !== 'list') { S.view = 'list'; S.filter = 'tutto'; render(); } else if (had !== !!S.q) render(); else $('#res').innerHTML = results();
});
document.addEventListener('change', async ev => {
  if (ev.target.id !== 'photo' || !ev.target.files[0]) return;
  readForm(); const f = form; f.busy = true;
  try { const d = await shrink(ev.target.files[0]); if (form === f) { readForm(); f.photo = d; } } catch { toast(T("Foto non leggibile. Prova con un'altra immagine.")); }
  f.busy = false; if (form === f) drawForm();
});
document.addEventListener('submit', async ev => {
  ev.preventDefault();
  if (ev.target.id === 'entry') return submitEntry();
  if (ev.target.id === 'name') { const n = ev.target.name.value.trim(); if (!n) return; rename(n); closeSheet(); return; }
  if (ev.target.id === 'limit') {
    const amount = parseAmount(ev.target.max.value);
    if (!amount) { $('.err', ev.target).textContent = T('Inserisci un importo valido, ad esempio 12,50.'); return; }
    store.setLimit({ amount, by: me }).catch(fail); closeSheet(); toast(T('Limite salvato')); return;
  }
  if (ev.target.id === 'who') { const n = ev.target.nome.value.trim(); if (n) rename(n); return; }
  if (ev.target.id === 'link') {
    const other = ev.target.email.value.trim().toLowerCase(), err = $('.err', ev.target);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(other)) { err.textContent = T('Inserisci un indirizzo valido.'); return; }
    if (other === S.user.email) { err.textContent = T("È il tuo stesso account: serve quello dell'altra persona."); return; }
    const go = $('.bt', ev.target); go.disabled = true; go.textContent = T('Collegamento in corso…');
    try { await store.createHouse(S.user, other); } catch (e) { console.error(e); err.textContent = e.code === 'permission-denied' ? T('Uno dei due account non è tra quelli autorizzati.') : T('Collegamento non riuscito. Controlla la rete e riprova.'); go.disabled = false; go.textContent = T('Collega gli account'); }
  }
});

/* ---------- ripetizioni ---------- */
// S.entries: movimenti reali. S.ghosts: spese ripetute previste, mostrate in trasparenza ed escluse da saldo e totali.
function split() {
  S.entries = S.all.filter(e => !isPending(e)); S.ghosts = [];
  for (const e of S.all) if (e.repeat) upcoming(e, addDays(today(), 366)).forEach((date, i) => S.ghosts.push({ ...e, id: isPending(e) && !i ? e.id : e.id + '~' + date, holder: e.id, date, receipt: false, ghost: true, next: !i }));
}
const due = () => S.ghosts.filter(e => e.next && e.date <= today()).sort((a, b) => a.date.localeCompare(b.date));
const choice = e => `<div class="two"><button class="bt gh" data-a="skip" data-h="${esc(e.holder)}" data-d="${e.date}">${T('Salta')}</button><button class="bt" data-a="yes" data-h="${esc(e.holder)}" data-d="${e.date}">${T('Conferma')}</button></div>`;
function resolve(d, kind) {
  if (!navigator.onLine) return toast(T('Serve la rete per confermare.'));
  store.resolve(d.h, d.d, kind, me).then(() => toast(kind === 'skip' ? T('Saltata') : T('Confermata'))).catch(fail);
  if (!S.asking) closeSheet();
}
function drawDue() {
  openSheet(T('Uscite da confermare'), `<p class="mut">${T('Sono arrivate alla data prevista. Entrano nei conti solo se le confermi.')}</p>` + due().map(e => `<div class="ask"><div class="r"><b>${esc(title(e))}</b><b class="num neg">${fmt(e.amount)}</b></div><span class="mut">${esc(dfmt(e.date, { day: 'numeric', month: 'long' }))} · ${esc(nm(e.paidBy))}</span>${choice(e)}</div>`).join('') + `<button class="bt no" data-a="close">${T('Più tardi')}</button>`);
}
function limitSheet() {
  const L = S.house.limit || {};
  openSheet(T('Limite mensile di uscite'), `<p class="mut">${T("Vale per la somma delle uscite di entrambi, ogni mese. Riceverete un avviso all'80% e uno al superamento.")}</p>${L.amount ? `<p class="mut" style="margin-top:8px">${T('Impostato da {0}.', esc(L.by === me ? T('te') : person(L.by).name))}</p>` : ''}<form id="limit" novalidate><div class="amt"><label for="lim">€</label><input id="lim" name="max" inputmode="decimal" autocomplete="off" placeholder="0,00" aria-label="${T('Importo in euro')}" value="${L.amount ? toInput(L.amount) : ''}"></div><p class="err" role="alert"></p><button class="bt">${T('Salva limite')}</button></form>${L.amount ? `<button class="bt no" data-a="nolimit">${T('Togli il limite')}</button>` : ''}`);
}
// Avviso all'80% e al superamento: una volta per mese e per soglia, su ciascun telefono.
function warn() {
  const max = limit(); if (!max) return;
  const month = today().slice(0, 7), spent = monthTotals(S.entries, month).spese, lv = limitLevel(spent, max), key = 'ksspese_limit_' + S.user.email, tag = month + ':' + max + ':';
  let old = 0;
  try { const s = localStorage.getItem(key) || ''; if (s.startsWith(tag)) old = +s.slice(tag.length); if (old !== lv) localStorage.setItem(key, tag + lv); } catch { if (S.warned === tag + lv) return; S.warned = tag + lv; }
  if (lv <= old) return;
  openSheet(lv === 2 ? T('Limite superato') : T('Avete raggiunto l\'80% del limite'), `<p class="big num neg">${fmt(spent)}</p><p class="mut" style="text-align:center;margin-bottom:6px">${T('usciti questo mese su un limite di {0}', fmt(max))}</p>${limitBar(spent).replace('<button class="lim" data-a="limit">', '<div class="lim">').replace(/<\/button>$/, '</div>')}<button class="bt" data-a="close" style="margin-top:18px">${T('Ho capito')}</button>`);
}
// Avviso in alto a entrambi per ogni movimento nuovo: subito se l'app è aperta, altrimenti alla riapertura.
function tell() {
  if (!S.all.length) return;
  const key = 'ksspese_known_' + S.user.email; let old = S.known;
  try { old = old || JSON.parse(localStorage.getItem(key)); } catch { /* memoria non disponibile */ }
  const fresh = old ? S.all.filter(e => !old.includes(e.id)) : [];
  if (old && !fresh.length && old.length === S.all.length) { S.known = old; return; }
  S.known = S.all.map(e => e.id);
  try { localStorage.setItem(key, JSON.stringify(S.known)); } catch { /* memoria non disponibile */ }
  if (!fresh.length) return;
  const e = fresh[0], one = fresh.length === 1, what = { spesa: "un'uscita", ricavo: "un'entrata", saldo: 'un rimborso' }[e.type], c = catOf(e.category);
  const b = $('#ban');
  b.dataset.id = one ? e.id : '';
  b.innerHTML = `<span class="ic ${e.type === 'saldo' ? 'saldo' : c.area}">${ico(!one ? 'bell' : e.type === 'saldo' ? 'swap' : c.icon)}</span><span class="x"><b>${one ? (e.by === me ? T('Hai inserito ' + what) : T('{0} ha inserito ' + what, esc(person(e.by).name))) : T('{0} nuovi movimenti', fresh.length)}</b><span>${one ? esc(title(e)) : fresh.slice(0, 3).map(x => esc(title(x))).join(', ')}</span></span>${one ? `<b class="num ${{ ricavo: 'pos', spesa: 'neg' }[e.type] || ''}">${fmt(e.amount, e.type === 'ricavo')}</b>` : ''}`;
  if (b.showPopover) { try { b.hidePopover(); } catch { /* già chiuso */ } b.showPopover(); }
  b.classList.add('on'); clearTimeout(tell.t); tell.t = setTimeout(hideBan, 6000);
}
function hideBan() { const b = $('#ban'); b.classList.remove('on'); if (b.hidePopover) try { b.hidePopover(); } catch { /* già chiuso */ } }
// Alla prima apertura del giorno chiede conferma delle spese arrivate a scadenza.
function ask() {
  if (sheet.open || !S.greeted || !S.entries) return;
  if (S.asked === today() || S.view !== 'home' || S.pending || !due().length) return warn();
  S.asked = today(); S.asking = true; drawDue();
}

/* ---------- avvio ---------- */
function onHouse(h) {
  const first = !S.house || !h || S.house.id !== h.id;
  S.house = h; if (first) S.error = '';
  if (h) {
    me = h.emails.indexOf(S.user.email);
    if (!savedLang() && person(me).lang) setLang(person(me).lang, true);
    if (!(h.joined || []).includes(S.user.email)) store.updatePerson(me, { name: S.user.name, photo: S.user.photo || '' }, [...(h.joined || []), S.user.email]).catch(console.error);
    if (first) { stopEntries && stopEntries(); stopEntries = store.watchEntries((l, p) => { S.all = l; S.pending = p; split(); render(); if (S.asking) due().length ? drawDue() : closeSheet(); }, onErr); }
  }
  render();
}
function onErr(e) {
  console.error(e);
  S.error = e.code === 'permission-denied' ? T("L'account {0} non è tra i due autorizzati.", S.user ? S.user.email : '') : T('Connessione assente. Controlla la rete e riprova.');
  render();
}
async function start() {
  render();
  if (!store) return;
  try { await store.finishLogin(); } catch (e) { console.error(e); S.error = T('Accesso con Google non riuscito. Riprova.'); }
  store.onUser(u => {
    stopHouse && stopHouse(); stopEntries && stopEntries(); stopHouse = stopEntries = null;
    S.user = u || null; S.house = undefined; S.entries = null;
    if (u) { S.error = ''; stopHouse = store.watchHouse(u.email, onHouse, onErr); }
    render();
  });
}
start();
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.today !== today()) { if (S.today) { S.day = today(); S.week = 0; } S.today = today(); if (S.entries) split(); if (S.entries && !form) render(); } });
S.today = today();
if ('serviceWorker' in navigator && !demo) navigator.serviceWorker.register('sw.js').catch(() => {});
