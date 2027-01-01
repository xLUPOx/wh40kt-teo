// Rivedere una partita salvata: dal file alle mosse, una per una. Non serve il motore, perche' ogni passo porta i suoi fatti e la differenza con lo stato di prima.
import { applica, somma, C, K } from './partita.mjs';
import { bene, contesto, frase, carta, contaCarte, elenco, quante, unita, tessera, nomeMossa, comeFinita } from './testi.mjs';
import { Fatti } from './fatti.mjs';
const INIZI = new Set(['inizio', 'offerte', 'scopri', 'azione', 'fine']), CHE = new Set([...INIZI, 'fate', 'dopo', 'segue', 'annulla', 'perso']);

// ---- il file puo' arrivare da chiunque: si guarda che sia una partita di questo gioco, e che nei passi ci siano solo numeri e le parole del gioco
const pulito = (x, giu = 0) => giu > 14 ? false : x === null || typeof x === 'number' || typeof x === 'boolean' ? true : typeof x === 'string' ? /^[\w .+-]{0,24}$/.test(x) : Array.isArray(x) ? x.length <= 600 && x.every(y => pulito(y, giu + 1)) : typeof x === 'object' && Object.entries(x).every(([k, y]) => /^[\w=-]{1,16}$/.test(k) && pulito(y, giu + 1));
const testo = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f<>]/g, ' ').trim().slice(0, n);
export function controlla(a, dati) {
  const no = t => { throw Object.assign(new Error(t), { testo: t }); };
  if (!a || typeof a !== 'object' || !a.conf || !Array.isArray(a.passi)) no('Questo file non è una partita salvata dal gioco.');
  if (a.formato !== 1) no('Questa partita è stata salvata da una versione più nuova del gioco: aprila con quella.');
  const c = a.conf, sc = dati.scenari.find(s => s.id === c.sc && parseInt(s.nome) === c.n), due = v => Array.isArray(v) && v.length === 2;
  if (!sc || !due(c.fazioni) || !c.fazioni.every(f => dati.fazioni[f]) || !due(c.posti)) no('Questo file è rovinato: lo scenario o le fazioni non tornano.');
  if (!a.passi.length || a.passi.length > 20000 || !a.passi.every((p, i) => p && p.n === i && CHE.has(p.che) && Array.isArray(p.ev) && p.ev.every(e => Array.isArray(e) && typeof e[0] === 'string') && pulito(p.ev) && (p.d === undefined || pulito(p.d)) && [null, undefined, 0, 1].includes(p.chi))) no('Questo file è rovinato: i passi della partita non tornano.');
  const st = a.passi[0].d?.['=']; if (!st || !due(st.lati)) no('Questo file è rovinato: manca la posizione di partenza.');
  const num = x => Number.isFinite(x) ? x : null, M = a.modulo && typeof a.modulo === 'object' ? Object.fromEntries(Object.entries(a.modulo).slice(0, 60).map(([k, m]) => [testo(k, 24), Object.fromEntries(Object.entries(m || {}).slice(0, 20).map(([q, v]) => [testo(q, 20), typeof v === 'number' ? v : testo(v, 5000)]))])) : null;
  return { ...a, conf: { ...c, id: testo(c.id, 16), posti: c.posti.map((p, i) => ({ ...p, tipo: p?.tipo === 'bot' ? 'bot' : 'umano', nome: testo(p?.nome, 24) || 'Player ' + (i + 1) })), regole: testo(c.regole, 2000), obiettivo: testo(c.obiettivo, 1000), versione: testo(c.versione, 12) }, versione: testo(a.versione, 12), creata: num(a.creata), iniziata: num(a.iniziata), finita: num(a.finita), modulo: M }; }

// ---- dalle righe del salvataggio alle mosse: ogni mossa e' una cosa sola che si vede succedere (un'azione con i suoi dadi, le offerte, la fine di un turno). Le mosse annullate non ci sono
export function mosse(a, dati) {
  const x = contesto(dati, a.conf), F = new Fatti(x), via = new Set(), M = []; for (const p of a.passi) if (p.che === 'annulla') for (let n = p.a; n <= p.n; n++) via.add(n);
  let st, prima = null; for (const p of a.passi) { st = applica(st, p.d); if (via.has(p.n)) continue; const r = { n: p.n, t: p.t, chi: p.chi ?? null, che: p.che, ev: p.ev, st }, u = M.at(-1); if (!u || INIZI.has(p.che) || u.che === 'inizio' && u.righe.length === 1 && p.che === 'fate') M.push({ che: INIZI.has(p.che) ? p.che : 'fate', chi: r.chi, righe: [r], da: prima || st }); else u.righe.push(r); prima = st; }
  M.forEach((m, i) => { m.i = i; m.st = m.righe.at(-1).st; m.round = Math.max(1, (m.che === 'fine' ? m.da : m.st).round || 0); for (const r of m.righe) for (const e of r.ev) F.prendi(e, r.n); const q = racconta(m, x, F); Object.assign(m, q, { titolo: bene(q.titolo), esito: bene(q.esito) }); }); return { x, M }; }

// che cosa si dice di una mossa: il titolo, com'e' finita, e di chi e' (-1: di tutti e due)
function racconta(m, x, F) {
  const ev = m.righe.flatMap(r => r.ev), c = q => ev.find(e => e[0] === q); x.st = m.da; if (m.che === 'inizio') return { lato: -1, titolo: 'La partita comincia', esito: '' };
  if (m.che === 'fate') return { lato: -1, titolo: 'I Fate Die e la prima mano', esito: '' };
  if (m.che === 'offerte' || m.che === 'scopri') { const o = c('offerte'); return { lato: -1, titolo: 'Offerte per l’iniziativa', esito: [o ? [0, 1].map(l => `${x.nomi[l]} ${o[1 + l] < 0 ? 'niente' : `${carta(x, l, o[1 + l])} (${o[3 + l]})`}`).join(', ') + '.' : '', F.inizioDetto(-1)].filter(Boolean).join(' ') }; }
  if (m.che === 'azione') { const d = dettaMossa(x, F, ev, m.chi); return { lato: m.chi, titolo: d?.titolo || 'Una mossa', esito: d?.esito || '' }; }
  const r = c('fineround'), nuovo = c('round'), fine = c('fine'); return { lato: m.chi, fine: !!r, titolo: `${x.nomi[m.chi] ?? ''} finisce il turno`.trim(), esito: fine ? esitoFinale(x, m.st) : r && nuovo ? `Finisce il round ${r[1]} e comincia il ${nuovo[1]}.` : '' }; }
// una mossa appena fatta, per il tavolo e per chi la rivede. x.st: la posizione prima della mossa; F: i fatti, che l'hanno gia' vista
export const dettaMossa = (x, F, ev, chi) => { const g = ev.find(e => e[0] === 'gioca'); if (!g) return null; const q = F.mossa, titolo = bene(frase(x, g) || ''), fine = maiuscola(F.breve(q)), t = /^In (\w+)\.$/.exec(fine)?.[1]; return { titolo, esito: bene(q?.tiri.length ? F.tiroDetto(q.tiri.at(-1)) : effetti(x, ev, chi, t && titolo.includes(' verso ' + t) ? '' : fine)) }; };      // "verso D3" basta: non si ripete "In D3"
// la mia azione appena fatta, detta a me, quando l'effetto sulla mappa non si vede o si vede poco: "Conceal: il bot ha preso 1 Fog of War." Vuoto: non c'e' niente da aggiungere
export function dettaMia(x, F, ev, l) { const g = ev.find(e => e[0] === 'gioca' && e[1] === l); if (!g || F.mossa?.tiri.length) return ''; const o = g.slice(2), c = (q, f = () => true) => ev.filter(e => e[0] === q && f(e)), p = [], via = c('tolta', e => e[1] === l).length, pesca = c('pesca', e => e[1] === l && e[2] >= 0).map(e => e[2]), rec = c('recluta', e => e[1] === l), fog = c('fog', e => e[1] === l).length, suoi = c('fog', e => e[1] !== l).length, su = c('rialza', e => e[1] === l).map(e => unita(x, l, e[2])), prese = c('controllo', e => e[1] === l && e[3] !== 2).map(e => tessera(x, e[2]));
  if (o[C.k] === K.PRECON && o[C.tu] >= 0) p.push(`${unita(x, 1 - l, o[C.tu])} ha −1 Difesa in questo turno`); if (o[C.k] === K.PLUS1) p.push('il prossimo Attack o Melee Attack di questo turno tira 1 dado in più'); if (o[C.k] === K.SMOKE) p.push('+2 Difesa a chi è in quella tessera'); if (o[C.k] === K.OATH && o[C.tu] >= 0) p.push(`i tuoi attacchi contro ${unita(x, 1 - l, o[C.tu])} hanno +${o[C.extra] === 2 ? 2 : 1}`);
  if (prese.length) p.push(`${elenco(prese)} è tua`); if (via && o[C.k] !== K.PRECON) p.push('hai tolto 1 Fog of War dal gioco'); if (fog) p.push(`hai preso ${fog} Fog of War`); if (pesca.length) p.push(`hai pescato ${contaCarte(x, l, pesca)}`); if (rec.length) p.push(`hai reclutato ${contaCarte(x, l, rec.map(e => e[2]))}${rec.some(e => e[3]) ? ', in mano' : ', negli scarti'}`); if (suoi) p.push(`${x.nomi[1 - l]} ha preso ${suoi} Fog of War`); if (su.length) p.push(`${elenco(su)} ${su.length > 1 ? 'si rialzano' : 'si rialza'}`); return p.length ? bene(`${nomeMossa(x, l, o)}: ${elenco(p)}.`) : ''; }
// una mossa senza dadi: dove va, che cosa pesca, che cosa recluta. Delle carte che l'altro pesca di nascosto si dice quante sono
function effetti(x, ev, l, dove) { const c = (q, f = () => true) => ev.filter(e => e[0] === q && f(e)), conta = v => contaCarte(x, l, v), p = [dove], via = c('tolta', e => e[1] === l).length, pesca = c('pesca', e => e[1] === l && e[2] >= 0).map(e => e[2]), coperte = c('pesca', e => e[1] === l && e[2] < 0).length, rec = c('recluta', e => e[1] === l), fog = c('fog', e => e[1] === l).length, suoi = c('fog', e => e[1] !== l).length, su = c('rialza', e => e[1] === l).map(e => unita(x, l, e[2]));
  if (via) p.push('Toglie 1 Fog of War dal gioco.'); if (pesca.length) p.push(`Pesca ${conta(pesca)}.`); if (coperte) p.push(`Pesca ${quante(coperte, 'carta', 'carte')}.`); if (rec.length) p.push(`Recluta ${conta(rec.map(e => e[2]))}${rec.some(e => e[3]) ? ', in mano' : ''}.`); if (fog) p.push(`Prende ${quante(fog, 'Fog of War', 'Fog of War')}.`); if (suoi) p.push(`${x.nomi[1 - l]} prende ${quante(suoi, 'Fog of War', 'Fog of War')}.`); if (su.length) p.push(`${elenco(su)} ${su.length > 1 ? 'si rialzano' : 'si rialza'}.`); return p.filter(Boolean).join(' '); }
const maiuscola = s => s ? s[0].toUpperCase() + s.slice(1) + '.' : '';
export const esitoFinale = (x, st) => comeFinita(x.nomi, st.vince, st.motivo) + '.';

// quello che vede chi guarda dopo la mossa i: le due mani scoperte, perche' la partita e' finita
export function vista(M, i, finita) { const m = M[i], poi = M[i + 1]; return { n: m.righe.at(-1).n + 1, fase: poi ? (poi.che === 'offerte' || poi.che === 'scopri' ? 'offerta' : 'turno') : finita ? 'finita' : 'turno', st: m.st, dom: null, ops: null, annulla: false, fate: [false, false], offerte: { fatta: [false, false], mia: null, tutte: [null, null] } }; }
// i messaggi che il tavolo riceverebbe se la mossa succedesse adesso
export function messaggi(M, i, finita) { const v = vista(M, i, finita), R = M[i].righe; return R.map((r, z) => ({ t: 'agg', n: r.n, che: r.che, chi: r.chi, ev: r.ev, v: z === R.length - 1 ? v : { ...v, fase: 'turno', n: r.n + 1, st: r.st } })); }
export const storia = (M, i) => M.slice(0, i + 1).flatMap(m => m.righe.map(r => ({ n: r.n, che: r.che, chi: r.chi, ev: r.ev })));
// le carte che un giocatore ha usato per agire, e le altre cose che si contano, stanno nel rapporto
export { somma, C, K };
