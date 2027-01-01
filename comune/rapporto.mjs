// I numeri di una partita finita, e quelli di tutte insieme. Solo cose contate nei passi salvati: sono da leggere, non cambiano niente nel gioco.
import { C, K, somma, LIVELLI } from './partita.mjs';
import { mosse } from './rivedi.mjs';
import { meta, carta, nomeAzione, stampata, reliquie } from './testi.mjs';
// la probabilita' di colpire con n dadi: basta un dado, e il 10 colpisce sempre
export const probabilita = (tn, n) => 1 - ((Math.max(2, Math.min(10, tn)) - 1) / 10) ** n;
const FUORI = new Set(['rotta', 'caduta', 'eliminata', 'eroe', 'ritorno']), piu = (m, k, n = 1) => m.set(k, (m.get(k) || 0) + n), ordina = m => [...m].sort((a, b) => b[1] - a[1]);

export function rapporto(a, dati) {
  const { x, M } = mosse(a, dati), S = [0, 1].map(() => ({ iniz: 0, turni: 0, carte: 0, ripetute: 0, fate: 0, tiri: 0, dadi: 0, segno: 0, atteso: 0, tolte: 0, fermate: 0, soppresse: 0, esplorate: 0, fogPrese: 0, fogTolte: 0, reclutate: 0, pescate: 0, hunker: 0, prese: 0, reliquie: 0, avanzate: 0, tipi: new Map(), usate: new Map() })), punto = (round, m) => ({ round, i: m.i, punti: [0, 1].map(l => meta(x, m.st, l).m?.[0] ?? null), forza: [0, 1].map(l => forza(x, m.st, l)) }), giri = [];
  for (const m of M) {
    const azione = m.che === 'azione'; if (m.che === 'fine') { const L = m.da.lati[m.chi]; S[m.chi].turni++; S[m.chi].avanzate += somma(L.mano); }
    for (const r of m.righe) for (const e of r.ev) { const [q, l, b] = e; switch (q) {
      case 'iniziativa': S[l].iniz++; break;
      case 'gioca': { const o = e.slice(2), k = o[C.k], s = S[l]; if (k === K.SKIP || k === K.PUTBACK) break; if (k === K.HUNKER) { s.hunker++; break; } piu(s.tipi, nomeAzione(x, stampata(x, l, o[C.u], k))); if (o[C.flags] >> 2 & 1) s.ripetute++; else { s.carte++; piu(s.usate, o[C.card]); } if (o[C.flags] & 1) s.fate++; break; }
      // chi tira: l'altro lato rispetto a chi e' sotto tiro; le mine sono di chi le ha messe
      case 'dadi': { const su = e[3] >= 0 ? e[3] : e[2] === 'mina' ? e[9]?.[0] : e[2] === 'overwatch' ? 1 - e[9]?.[0] : -1; if (su !== 0 && su !== 1) break; const s = S[1 - su]; s.tiri++; s.dadi += e[7].length; s.segno += !!e[6]; s.atteso += probabilita(e[5], e[7].length); break; }
      case 'persa': S[1 - l].tolte++; break; case 'soppressa': if (azione && m.chi !== l) S[1 - l].soppresse++; break; case 'esplora': S[l].esplorate++; break; case 'fog': S[l].fogPrese++; break; case 'tolta': S[l].fogTolte++; break; case 'recluta': S[l].reclutate++; break; case 'pesca': if (azione) S[l].pescate++; break; case 'controllo': if (e[3] !== 2) { S[l].prese++; if (reliquie(x)) S[l].reliquie += x.sc.t[e[2]].pt || 0; } break;
      default: if (FUORI.has(q)) S[1 - l].fermate++; } void b; }
    if (m.fine || m === M.at(-1)) giri.push(punto(m.round, m)); }
  const g = giri.filter((r, i) => !i || r.round !== giri[i - 1].round || i === giri.length - 1); for (let i = g.length - 2; i >= 0; i--) if (g[i].round === g[i + 1].round) g.splice(i, 1); g.unshift(punto(0, M[0]));
  return { x, M, lati: S.map((s, l) => ({ ...s, tipi: ordina(s.tipi), usate: ordina(s.usate).map(([k, n]) => [carta(x, l, k), n, k]) })), giri: g, mete: [0, 1].map(l => meta(x, M.at(-1).st, l).m), round: M.at(-1).st.round, durata: a.finita && a.iniziata ? a.finita - a.iniziata : 0 }; }
// un punto per round, piu' quello di partenza (round 0). Quante carte unita' ha ancora un lato, dovunque siano tranne la riserva
function forza(x, st, l) { const L = st.lati[l]; let n = L.offerta >= 0 && x.f[l].carte[L.offerta].u >= 0 ? 1 : 0; x.f[l].carte.forEach((c, k) => { if (c.u >= 0) n += L.mazzo[k] + L.mano[k] + L.scarti[k] + L.giocate[k]; }); return n; }

// ---- tutte le partite finite insieme. v: i riassunti dell'elenco
export function riepilogo(v, dati) {
  const F = new Map(), Z = new Map(), fin = v.filter(r => r.stato === 'finita' && r.posti.every(p => p && Number.isInteger(p.f))), nuovo = () => ({ n: 0, vinte: 0, p1: 0, p2: 0, round: 0, ms: 0, conMs: 0 }), d = (m, k) => m.get(k) || m.set(k, nuovo()).get(k);
  for (const r of fin) { const ms = r.iniziata && r.finita > r.iniziata ? r.finita - r.iniziata : 0; r.posti.forEach((p, l) => { const q = d(F, p.f); q.n++; q.vinte += r.vince === l; q.round += r.round; }); const z = d(Z, r.n); z.n++; z.p1 += r.vince === 0; z.p2 += r.vince === 1; z.round += r.round; if (ms) z.ms += ms, z.conMs++; }
  const t = nuovo(); for (const z of Z.values()) for (const k of Object.keys(t)) t[k] += z[k]; t.pari = t.n - t.p1 - t.p2; const io = fin.filter(r => r.io === 0 || r.io === 1); t.mie = io.length; t.mieVinte = io.filter(r => r.vince === r.io).length;
  const B = LIVELLI.map((nome, liv) => { const q = io.filter(r => r.posti[1 - r.io].tipo === 'bot' && r.posti[1 - r.io].liv === liv); return { nome, liv, n: q.length, vinte: q.filter(r => r.vince === r.io).length, round: q.reduce((s, r) => s + r.round, 0) }; }).filter(q => q.n);
  return { tutto: t, livelli: B, fazioni: [...F].map(([f, q]) => ({ f, nome: dati.fazioni[f].nome, sigla: dati.fazioni[f].sigla, ...q })).sort((a, b) => b.n - a.n || b.vinte - a.vinte), scenari: [...Z].map(([n, q]) => ({ num: n, ...q })).sort((a, b) => a.num - b.num) }; }
