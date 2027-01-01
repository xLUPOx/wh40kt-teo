// Per chi non ha letto il manuale: un aiuto alla volta, la prima volta che serve, sotto la riga che dice che cosa fare. E il consiglio, quando lo si chiede.
import { memoria } from './dom.mjs';
import { C, K, somma } from '../comune/partita.mjs';
import { IN_PIU } from '../comune/scenari_it.mjs';
import { tessera, unita, carta, nomeMossa, nomeAzione, perc, datiCarta, spiega, elenco, FATE, reliquie, valore, vicine } from '../comune/testi.mjs';
// quante tessere fra due, contando anche quelle da esplorare
function passi(x, da) { const d = { [da]: 0 }, coda = [da]; for (const a of coda) x.sc.t.forEach((t, b) => { if (!(b in d) && !t.x && vicine(x, a, b)) d[b] = d[a] + 1, coda.push(b); }); return d; }
const MUOVE = new Set([K.MOVE, K.LEAD, K.GMOVE, K.GUIDE, K.CUT]), TESTI = {
  reliquie: 'Le reliquie sono le stelle gialle sulle tessere: per prenderne una porta lì un’unità che ha Control sulla carta, poi gioca Control. Quando è presa, sopra c’è il simbolo di chi l’ha presa.',
  obiettivo: 'Gli obiettivi sono le tessere con la bandierina: per prenderne uno porta lì un’unità che ha Control sulla carta, poi gioca Control.',
  fate: 'Il Fate Die mostra un simbolo. Una carta con lo stesso simbolo ha un’azione più forte: puoi usarlo su una carta per turno, finché l’iniziativa non cambia mano.',
  offerta: 'Conta il numero in alto a sinistra: chi offre il più alto gioca per primo in questo round. La carta offerta non agisce, quindi offri quella che ti serve meno.',
  vista: 'La mappa si sposta da sola dove succede qualcosa. Puoi spostarla anche tu col dito, e toccando la mappina in basso la vedi tutta.',
  fog: 'Fog of War non ha azioni: puoi offrirla per l’iniziativa, o toglierla dal gioco con Recon.',
  turno: (tel, bot) => `Ogni carta fa agire la pedina con lo stesso nome. ${tel ? 'Toccala, poi tocca un’azione: una sola per carta.' : 'Passaci sopra, poi clicca un’azione: una sola per carta.'}${bot ? ` Se non sai che cosa fare, c’è ${tel ? 'la lampadina' : 'Consiglio'}.` : ''}`,
  premuta: 'Per leggere che cosa fa un’azione, apri la carta e tieni premuta l’azione.',
  usate: tel => `La carta usata resta sul tavolo, abbassata ${tel ? 'accanto alla' : 'sotto la'} mano. Va negli scarti solo quando finisci il turno: se intanto il mazzo si rimescola, lei resta fuori.`,
  mossa: 'Si entra solo nelle tessere che hai già esplorato, quelle con il binocolo del tuo colore. Per esplorarne altre serve Scout.',
  scout: 'Una tessera esplorata resta aperta a tutte le tue unità. In cambio prendi una carta Fog of War, che occupa un posto in mano.',
  trascina: tel => `${tel ? 'Tocca' : 'Clicca'} la tessera d’arrivo, oppure trascina la pedina lungo la strada che vuoi.`,
  bersaglio: 'Il numero da fare è la Difesa del bersaglio, più la Copertura della sua tessera, più la distanza. Da vicino si colpisce meglio.',
  dadi: 'Basta un dado che arrivi al numero. Il 10 colpisce sempre.',
  senza: t => { const { chi, porta } = t.aiuti.dati, tanti = /[^s]s( [ABC])?( \(\d\))?$/.test(unita(t.x, t.io, chi)); return `${unita(t.x, t.io, chi)} ${tanti ? 'non hanno' : 'non ha'} Control: da ${tanti ? 'soli non possono' : 'sola non può'} prendere ${reliquie(t.x) ? 'la reliquia' : 'l’obiettivo'}. Porta lì un’unità che ha Control sulla carta${porta >= 0 ? `, per esempio ${unita(t.x, t.io, porta)}` : ''}.`; },
  control: t => reliquie(t.x) ? 'Una tua unità è su una reliquia. Gioca un’altra sua carta con Control: la reliquia è tua, e nessuno te la può togliere.' : 'Una tua unità è su un obiettivo. Gioca un’altra sua carta con Control e l’obiettivo è tuo.',
  faro: 'Il faro è tuo. Ogni altra azione Control lì aggiunge alla tessera una stella, che vale 1 punto.',
  soppressa: 'Una pedina a righe è soppressa: la prossima sua carta può solo rialzarla, con il bottone accanto alla carta.',
  rotta: 'La bandiera bianca vuol dire in rotta: l’unità non agisce finché non recluti una sua carta con Bolster o Support.',
  persa: 'Ogni colpo toglie per sempre una carta all’unità. Se non gliene restano, va in rotta. Con Bolster ne prendi altre dalla riserva.',
  simbolo: 'Questa carta ha il simbolo del tuo Fate Die: la riga sopra il nome vale al posto dell’azione con lo stesso simbolo.',
  comando: 'Le stelle segnano i comandanti. Di solito non hanno una pedina: pescano, reclutano e fanno ripetere le azioni delle altre carte.',
  reclute: 'Le carte prese con Bolster vanno negli scarti: le peschi quando il mazzo finisce e si rimescola.',
  ritmo: tel => `Le mosse del bot restano disegnate finché non giochi. Va troppo in fretta? In Aspetto${tel ? ', nel menu in alto,' : ''} c’è «Ritmo del bot».`,
  annulla: 'Hai cambiato idea? Annulla torna indietro, finché non lanci dadi o peschi carte.',
  hunker: 'Hunker down rimette una carta nella riserva: con un mazzo leggero peschi più spesso le carte che ti servono.' };
const TEMPO = 2600;      // un aiuto letto per meno di cosi' ricompare la volta dopo

export class Aiuti {
  constructor(tav) { this.t = tav; this.visti = memoria.leggi('aiuti', {}); this.no = !!memoria.leggi('senzaAiuti'); this.ora = null; }
  segna(k) { this.visti[k] = 1; memoria.scrivi('aiuti', this.visti); }
  capito() { if (this.ora) this.segna(this.ora.k); this.ora = null; }
  // ne restano abbastanza da tenergli il posto? Dopo qualche partita gli aiuti di base si sono letti quasi tutti
  restano() { return Object.keys(TESTI).filter(k => !this.visti[k] && k !== 'vista').length > 5; }      // 'vista' c'e' solo sul telefono, dove il posto non si tiene
  fatto() { if (this.ora && Date.now() - this.ora.da > TEMPO) this.capito(); }      // ha giocato dopo averlo letto: sotto col prossimo
  // il bot ha appena giocato un turno con almeno due mosse
  colBot() { const t = this.t, al = 1 - t.io; return t.info.conf.posti[al]?.tipo === 'bot' && t.turni?.[al]?.length > 1 && memoria.leggi('ritmo', 1) === 1; }
  // quello che c'entra adesso, dal piu' urgente. Rende le chiavi
  adatti() {
    const t = this.t, v = t.v, io = t.io, W = t.W; if (io === 's' || !W || t.occupato) return []; const L = W.lati[io], F = t.x.f[io], o = [];
    const meta = reliquie(t.x) ? 'reliquie' : t.x.sc.t.some(q => q.pt) ? 'obiettivo' : 'rout', scen = meta === 'obiettivo' && IN_PIU[t.scen.n]?.[io] ? ['scenario' + t.scen.n] : []; if (v.fase === 'fate') return v.fate[io] ? [meta, 'fate'] : []; const nebbia = F.carte.findIndex(c => c.cat === 8);
    if (v.fase === 'offerta') { if (v.offerte.fatta[io]) return []; return [meta, 'offerta', ...(t.mappa?.daVicino ? ['vista'] : []), ...scen, ...(L.mano?.[nebbia] ? ['fog'] : []), ...(this.colBot() ? ['ritmo'] : [])]; }
    if (v.dom) return v.dom.tipo === 'dadi' && v.dom.chi === io && v.dom.j >= 0 ? ['dadi'] : []; if (v.fase !== 'turno' || v.st.att !== io || !t.sc) return [];
    if (t.sc.inCorso) { const n = t.mostraQ?.aspetti[0], k = t.sc.att[0]?.o[C.k]; if (t.sc.rec) return k === K.BOLSTER ? ['reclute'] : []; if (n === 'mossa') { const lunga = t.sc.att.some(e => e.o[C.np] > 1 && e.o[C.place] < 0) ? ['trascina'] : []; return k === K.SCOUT || k === K.EXPLORE ? ['scout', ...lunga] : MUOVE.has(k) ? ['mossa', ...lunga] : []; } if (n === 'bersaglio' && k >= K.ATTACK && k <= K.TILES) return ['bersaglio']; return []; }
    o.push(meta); if (v.ops?.length) o.push('turno'); if (t.mappa?.daVicino) o.push('vista'); o.push(...scen); if (somma(L.giocate)) o.push('usate', ...(t.stretto ? ['premuta'] : [])); if (!somma(L.giocate) && this.colBot()) o.push('ritmo'); const mie = L.u.map((q, u) => ({ q, u, c: F.unita[u] })).filter(z => z.q && z.q[0] >= 0 && !z.q[2]), haCarta = u => L.mano.some((n, k) => n && (F.carte[k].u === u || F.carte[k].u === F.unita[u].grp));
    if (mie.some(z => z.c.control && !z.q[1] && t.x.sc.t[z.q[0]].pt && L.mk[z.q[0]] === 1 && L.mano.some((n, k) => n && F.carte[k].u >= 0 && (F.carte[k].u === z.u) && t.sc.celle(k).size && [...t.sc.celle(k).keys()].some(c => c.startsWith('az') && datiCarta(t.x, io, k, W).a[+c.slice(2)]?.[0] === K.CONTROL)))) o.push('control');
    const faro = io === 0 ? t.x.sc.t.findIndex(q => t.scen.tessere.some(z => z.nome === q.n && z.altri?.some(a => a.aria === 'beacon'))) : -1; if (faro >= 0 && L.mk[faro] === 2 && mie.some(z => z.q[0] === faro && !z.q[1] && z.c.control && haCarta(z.u))) o.push('faro');
    const ferma = t.x.sc.t.map((q, i) => i).filter(i => t.x.sc.t[i].pt && L.mk[i] !== 2).map(i => mie.filter(z => z.q[0] === i)).find(z => z.length && !z.some(q => q.c.control)); if (ferma && (io === 0 || t.x.sc.kind === 0 || t.x.sc.kind === 5)) { this.dati = { chi: ferma[0].u, porta: mie.find(z => z.c.control)?.u ?? -1 }; o.push('senza'); } if (mie.some(z => z.q[1] && haCarta(z.u))) o.push('soppressa'); if (L.u.some(q => q && q[2])) o.push('rotta'); if (L.fuori.some((n, k) => n && F.carte[k].u >= 0)) o.push('persa');
    const g = t.grande[io]?.k; if (g !== undefined && g >= 0) { if ([...t.sc.celle(g).keys()].some(c => c.startsWith('ru'))) o.push('simbolo'); if (F.carte[g].u < 0 && F.carte[g].cat < 8) o.push('comando'); } if (v.annulla) o.push('annulla'); if (W.round > 2) o.push('hunker'); return o; }
  // lo scopo intero si e' appena letto nella preparazione, e sta sempre nel riquadro del giocatore: qui basta dire come si fa. Quello che questo scenario ha di suo viene subito dopo, da solo
  testo(k) { const t = this.t, extra = IN_PIU[t.scen.n]?.[t.io] || ''; if (k.startsWith('scenario')) return extra; if (k === 'rout') return `${t.scopo(t.io)} ${extra}`; const f = TESTI[k]; return k === 'senza' || k === 'control' ? f(t) : typeof f === 'function' ? f(t.stretto, t.info.conf.posti.some(p => p.tipo === 'bot')) : f; }
  // l'aiuto da mostrare, gia' in HTML, oppure niente
  mostra() { const c = this.no ? [] : this.adatti(); if (this.ora && !c.includes(this.ora.k)) { if (Date.now() - this.ora.da > TEMPO) this.segna(this.ora.k); this.ora = null; } if (!this.ora) { const k = c.find(k => !this.visti[k]); if (!k) return ''; this.ora = { k, da: Date.now() }; } return this.testo(this.ora.k); }
}

// ---- il consiglio: che cosa giocherebbe il bot al mio posto, detto in due righe
export function detto(tav, m) {
  const x = tav.x, l = tav.io, st = tav.v.st; if (m.offerta >= 0) { const c = x.f[l].carte[m.offerta]; return [`Consiglio: offri ${carta(x, l, m.offerta)}, iniziativa ${c.init}.`, c.cat === 8 ? 'Tanto non si può giocare.' : c.init >= 7 ? 'Il numero è alto: è probabile che giochi per primo.' : 'Fra le tue è quella che adesso serve meno.']; }
  if (m.fine) return ['Consiglio: finisci il turno.', 'Le carte rimaste adesso servono poco.']; const o = tav.v.ops[m.op][0], h = tav.v.ops[m.op][1], k = o[C.k], c = carta(x, l, o[C.card]), t = o[C.tt], a = o[C.tu], np = o[C.np], fine = np ? o[C.p0 + np - 1] : -1, nemico = a >= 20 ? 'il Portal' : a >= 0 ? unita(x, 1 - l, a) : '';
  if (k === K.HUNKER) return [`Consiglio: ${c}, Hunker down.`, 'Adesso serve poco: nella riserva non ti riempie la mano.']; if (k === K.READYSELF) return [`Consiglio: ${c}, rialza l’unità.`, 'Finché è soppressa non può fare altro.']; if (k === K.SKIP) return ['Consiglio: rinuncia al resto dell’azione.', ''];
  const fate = o[C.flags] & 1 ? ` con ${FATE[st.lati[l].dado]}` : '', colpo = h?.length ? Math.max(...h.map(q => +perc(q[2], q[3], q[5]).replace(/\D/g, ''))) : 0, colpisce = colpo ? `Hai il ${colpo}% di colpire.` : '', mk = st.lati[l].mk, pt = i => x.sc.t[i]?.pt || 0;
  let dove = ''; if (fine >= 0) dove = ` fino a ${tessera(x, fine)}`; if (nemico && ![K.GUIDE, K.TELEPORT, K.READY, K.JUICE, K.PACT, K.INSPIRE, K.FORCE].includes(k)) dove += ` su ${nemico}`; else if (t >= 0 && [K.GRENADE, K.BOMB, K.AREAS, K.OVERWATCH, K.PORTAL].includes(k)) dove += ` su ${tessera(x, t)}`;
  let p = ''; if (k === K.CONTROL) { const q = st.lati[l].u[o[C.u]]?.[0] ?? o[C.place]; p = pt(q) ? `Prendi ${valore(x, q)}.` : `Prendi ${tessera(x, q)}.`; } else if (fine >= 0 && pt(fine) && mk[fine] !== 2) p = `${reliquie(x) ? `In ${tessera(x, fine)} c’è ${pt(fine) > 1 ? 'più di una' : 'una'} reliquia` : `${tessera(x, fine)} è un obiettivo`}${x.f[l].unita[o[C.u]]?.control ? `: la prossima carta può ${reliquie(x) ? 'metterla al sicuro' : 'prenderlo'} con Control` : ''}. ${colpisce}`; else if (colpisce) p = colpisce; else if (fine >= 0) { const L = st.lati[l], u = k === K.GUIDE ? a : o[C.u], da = o[C.place] >= 0 ? o[C.place] : u >= 0 && L.u[u] ? L.u[u][0] : -1, A = da >= 0 ? passi(x, da) : null, B = passi(x, fine), ob = x.sc.t.map((t, i) => i).filter(i => pt(i) && mk[i] !== 2 && A && B[i] < A[i]).sort((i, j) => B[i] - B[j])[0]; if (ob !== undefined) p = reliquie(x) ? `Ti avvicini a ${valore(x, ob)}, in ${tessera(x, ob)}.` : `Ti avvicini a ${tessera(x, ob)}, ${valore(x, ob)}.`; }
  // chi recluterebbe, per nome
  if (m.rec?.length) { const n = new Map(); for (const r of m.rec) { const s = carta(x, l, r); n.set(s, (n.get(s) || 0) + 1); } p = `Prendi ${elenco([...n].map(([s, z]) => z > 1 ? `${z} ${s}` : s))}.`; }
  return [`Consiglio: ${c}, ${nomeMossa(x, l, o)}${fate}${dove}.`, p.trim() || { [K.BOLSTER]: 'Più carte buone nel mazzo per i prossimi round.', [K.COMMAND]: 'Più carte da giocare subito.', [K.INSPIRE]: 'Un’altra azione da carte già giocate.', [K.CONCEAL]: 'Gli riempi il mazzo di carte inutili.', [K.RECON]: 'Togli una carta inutile e ne peschi una buona.' }[k] || spiega(k, o[C.x])]; }
