// Le schede WAAAGH!, Pain e Dark Gods: la scheda di Matteo grande, e accanto ogni abilita' con quanto costa, che cosa fa e, se adesso non si puo' usare, perche'.
import { K } from '../comune/partita.mjs'; import { spiega, bene, unita, elenco, FATE } from '../comune/testi.mjs'; import { esc, ICONE } from './dom.mjs'; import { schedaHtml } from './carte.mjs';
// costo, azione, X, il nome stampato quando non e' quello dell'azione, se serve il Weirdboy sulla mappa
const ABIL = {
  DRU: [[6, K.REBIRTH, 2, 'Rebirth 2'], [5, K.BOMB, 4, 'Soul Storm: Blast 4'], [4, K.SUPPORT, 1, 'Support 1'], [3, K.INSPIRE, 2, 'Inspire 2'], [2, K.AREAS, 3, 'Area Suppress 3'], [1, K.PLUS1, 1, '+1 to Attack or Melee Attack'], [1, K.COMMAND, 1, 'Command 1']],
  ORK: [[8, K.BOMB, 4, 'Bomb 4', 1], [6, K.SUPPORT, 2, 'Support 2', 1], [4, K.CHARGE, 2, '2× Charge 2'], [3, K.TELEPORT, 1, 'Teleport', 1], [3, K.GUIDE, 2, 'Guide 2'], [2, K.PLUS1, 1, '+1 to Attack or Melee Attack'], [2, K.COMMAND, 1, 'Command 1'], [1, K.READY, 1, 'Ready 1']] };
const PROPRIE = { ORK: { [K.CHARGE]: 'Due Charge 2, ognuna con una tua unità qualsiasi.', [K.TELEPORT]: 'Una tua unità qualsiasi va su una tessera esplorata o controllata da te che non sia un obiettivo.', [K.COMMAND]: 'Pesca 1 carta: puoi giocarla in questo turno, e se la sua unità è fuori dalla mappa può entrare dove hai un’unità con Control.' } };
export const DETTA = {
  DRU: 'Guadagni 1 Pain per ogni azione d’attacco che va a segno (Suppress non conta), fino a 6, e restano da un round all’altro. Con Torment usi una sola abilità, del tuo livello o più bassa, poi torni a 0.',
  ORK: 'Guadagni 1 punto per ogni attacco che tiri contro una pedina nemica, a segno o no: fino a 8, o a 4 se il Weirdboy non è sulla mappa. Con WAAAGH! usi le abilità, e ognuna costa il suo numero. A fine turno ne perdi 1, ma almeno 1 resta; se ne hai 6 o 7 il Weirdboy sulla mappa perde 1 carta, con 8 ne perde 2.',
  CHA: 'Guadagni 1 Favor per ogni azione del tuo turno, e quando lo finisci torni a 0. Con Dark Pact, una volta per turno, metti Mark su una tua unità che può ascendere: 1 con 3 o 4 Favor, 2 con 5 o più. A fine round l’unità che ha tutti i suoi Mark ascende e le sue carte diventano nere.' };
export const SCHEDA = { DRU: 'Pain', ORK: 'WAAAGH!', CHA: 'Favor' }, VOCE = { DRU: 'The Pain card', ORK: 'The WAAAGH! card', CHA: 'The Dark Gods card' };
const VUOTO = { [K.REBIRTH]: 'Nessuna tua carta unità è uscita dal gioco.', [K.INSPIRE]: 'In questo turno non hai ancora giocato carte da ripetere.', [K.SUPPORT]: 'Nella riserva non c’è niente da prendere.', [K.COMMAND]: 'Non hai più carte da pescare.', [K.BOMB]: 'Non c’è nessun bersaglio.', [K.AREAS]: 'Non c’è nessun bersaglio.', [K.READY]: 'Nessuna tua unità è soppressa.' };
function perche([costo, k, , , weird], s, n, conWeird) { if (weird && !conWeird) return 'Serve il Weirdboy sulla mappa.'; if (costo > n) return `Costa ${costo}: ne hai ${n}.`; return VUOTO[k] || 'Adesso nessuna unità può farlo.'; }
// q: le abilita' che si possono scegliere adesso; niente: la scheda si guarda e basta
export function foglio(t, l, q) {
  const s = t.x.f[l].sigla, L = t.W.lati[l], n = L.tracc, mia = l === t.io, conWeird = s !== 'ORK' || L.u.some((u, i) => u && u[0] >= 0 && t.x.f[l].unita[i].nome === 'Weirdboy'); const voci = (ABIL[s] || []).map(a => { const f = q?.find(f => f.costo === a[0] && f.k === a[1]), no = !f && (q || mia && a[0] > n || a[4] && !conWeird) ? perche(a, s, n, conWeird) : ''; return `<${f ? 'button' : 'div'} class="ab${no && !f ? ' no' : ''}" ${f ? `data-v="${esc(f.v)}"` : ''}><i>${a[0]}</i><b>${esc(a[3])}</b><span>${esc(PROPRIE[s]?.[a[1]] || spiega(a[1], a[2]))}${no ? ` <em>${esc(no)}</em>` : ''}</span></${f ? 'button' : 'div'}>`; });
  const altre = q && t.sc?.sosp; return `<div class="f-t"><b class="titolo">${SCHEDA[s]}</b><span>${mia ? 'Ne hai' : `${esc(t.x.nomi[l])} ne ha`} ${s === 'CHA' && n >= 5 ? '5 o più' : n}.${q ? ` Scegli un’abilità${s === 'DRU' ? ': poi torni a 0' : ''}.` : ''}</span></div><div class="f-c abi-c"><div class="g-carta scheda">${schedaHtml(s)}</div><div class="abi-l">${q ? '' : `<p>${DETTA[s]}</p>`}${voci.join('')}</div></div><div class="f-b"><button class="b piatto reg-l" data-fa="regola" data-dritta data-voce="${esc(VOCE[s])}">${ICONE.libro}<span>Nel rulebook</span></button>${!q ? '<button class="b primo" data-fa="chiudi">Chiudi</button>' : altre ? '<button class="b" data-salta>Basta così</button>' : '<button class="b" data-fa="lascia">Lascia</button>'}</div>`; }

// ---- che cosa vuol dire ogni segno delle targhette, delle pile e dei bottoni: si legge fermandoci sopra il puntatore, o tenendoci il dito
export function segno(t, c, l) {
  const x = t.x, W = t.W, L = W.lati[l], s = x.f[l].sigla, mio = l === t.io, lui = esc(x.nomi[l]), due = (a, b) => `<b class="titolo">${a}</b><p>${bene(b)}</p>`;
  switch (c) {
    case 'rout': { const N = W.lati[1 - l], F = x.f[1 - l], v = F.unita.map((u, i) => u.control && N.u?.[i] && !N.u[i][2] ? i : -1).filter(i => i >= 0); return due('Full Rout', `${mio ? 'Vinci' : `${lui} vince`} anche se nessuna unità Control ${1 - l === t.io ? 'tua' : mio ? 'nemica' : `di ${esc(x.nomi[1 - l])}`} può più agire sulla mappa: tutte in rotta, Fallen o fuori. ${v.length ? `Adesso ${v.length === 1 ? 'resta' : 'restano'} ${esc(elenco(v.map(i => unita(x, 1 - l, i))))}.` : ''}`); }
    case 'ob': return due(mio ? 'Il tuo obiettivo' : `L’obiettivo di ${lui}`, t.scopo(l));
    case 'fate': return due(`Fate Die${L.dado < 0 ? '' : ': ' + FATE[L.dado]}`, `${L.dado < 0 ? 'Si lancia prima di cominciare.' : 'Potenzia una carta per turno, fra quelle che portano lo stesso simbolo.'} Si rilancia quando l’iniziativa passa di mano.${L.usato ? ` <em>In questo turno ${mio ? 'l’hai' : 'è stato'} già usato.</em>` : ''}${L.blocco ? ' <em>In questo round non potenzia niente: Shadow in the Warp.</em>' : ''}`);
    case 'piu1': return due('+1', `${L.piu1 > 1 ? `${L.piu1} attacchi che ${mio ? 'fai' : 'fa'}` : `Il prossimo Attack o Melee Attack che ${mio ? 'fai' : 'fa'}`} in questo turno ${L.piu1 > 1 ? 'tirano' : 'tira'} 1 dado in più.`);
    case 'passato': return due('Portal', 'In questo turno un’unità è già passata da un Portal: nessun’altra può farlo.');
    case 'surge': return due('Synaptic Surge', 'In questo round tutte le unità Troop contano come in Synapse.');
    case 'iniz': return due('Iniziativa', `${mio ? 'Ce l’hai tu: giochi' : `Ce l’ha ${lui}: gioca`} per primo in questo round. Ogni round va a chi offre la carta col numero più alto, e in parità resta dov’è.`);
    case 'mazzo': return due('Mazzo', `Ogni round ${mio ? 'peschi' : 'pesca'} 4 carte da qui. Quando finisce, si rimescolano gli scarti.`);
    case 'scarti': return due('Scarti', 'Qui finiscono le carte giocate, quelle offerte e quelle rimaste in mano. Tornano nel mazzo quando si rimescola.');
    case 'riserva': return due('Riserva', 'Le carte da reclutare, con Bolster e le azioni simili. Con Hunker down una carta torna qui, e il mazzo resta leggero.');
    case 'fuori': return due('Fuori', `Le carte perse${s === 'DRU' ? ': solo Rebirth può riprenderle' : ': non tornano più in gioco'}.`);
    case 'scheda': return due(SCHEDA[s], DETTA[s]);
    case 'hunker': return due('Hunker down', esc(spiega(K.HUNKER, 0)));
    case 'rialza': return due('Ready', 'L’unità è soppressa: questa carta serve solo a rialzarla.'); }
  return ''; }
