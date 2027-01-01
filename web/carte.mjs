// Le carte di Matteo: stesso HTML, stesso CSS, stessi disegni della sua pagina. Qui si mettono dentro una cornice e sopra le zone da cliccare; dentro la carta non si tocca niente.
export let CARTE = null; const PER = {};
export function usaCarte(D) { CARTE = D; for (const F of D.fazioni) PER[F.sigla] = F; }
export const fazione = s => PER[s];
export const stileFazione = s => { const t = PER[s].th; return `--f:${t[0]};--g:${t[1]};--d:${t[3]};--m:${t[4]};--b:${t[5]}`; };
export const tinta = s => PER[s].th[0];
// la carta della pagina che corrisponde alla carta k del motore. nera: il lato Ascended del Chaos
export function lega(s, k, nera = false) { const F = PER[s], L = (nera && F.legameNere?.[k]) || F.legame[k]; return L ? { ...L, c: F.carte[L.p] } : null; }
export const cartaHtml = (s, k, nera) => { const L = lega(s, k, nera); return L ? `<div class="cx" data-carta="${s}:${k}${nera ? ':n' : ''}" style="${stileFazione(s)}"><div class="slot">${L.c.html}</div></div>` : ''; };
export const cartaPagina = (s, p) => `<div class="cx" style="${stileFazione(s)}"><div class="slot">${PER[s].carte[p].html}</div></div>`;
const SCHEDA = { ORK: 'orks', DRU: 'drukhari', CHA: 'chaos' };
export const scheda = s => SCHEDA[s] ? CARTE.schede[SCHEDA[s]] : null;
export const schedaHtml = s => `<div class="cx" style="${stileFazione(s)}"><div class="slot">${scheda(s).html}</div></div>`;
// le zone da cliccare: caselle delle azioni e righe del Fate Die, in frazioni della carta
const pos = ([x, y, w, h]) => `left:${(x * 100).toFixed(2)}%;top:${(y * 100).toFixed(2)}%;width:${(w * 100).toFixed(2)}%;height:${(h * 100).toFixed(2)}%`;
export function zone(s, k, nera) { const L = lega(s, k, nera); if (!L) return []; const v = []; L.az.forEach((p, ai) => { if (L.c.az[p]) v.push({ tipo: 'az', i: ai, stile: pos(L.c.az[p]), r: L.c.az[p] }); }); L.ri.forEach((p, ru) => { if (L.c.ri[p]) v.push({ tipo: 'ru', i: ru, stile: pos(L.c.ri[p]), r: L.c.ri[p], sim: L.c.f[p]?.[0] }); }); return v; }
