// La stanza e il motore in un filo a parte, cosi' il bot pensa senza fermare le animazioni. Lo stesso codice gira anche nella pagina, se il browser non da' il filo a parte.
import { Stanza } from '../comune/stanza.mjs';
import { apriMotore } from '../comune/motore.mjs';
export function capo(manda) {
  let M = null, dati = null, s = null, c = null, wasm = null, testa = null, righe = []; const amb = () => ({ M, dati, dopo: f => setTimeout(f, 0), salva: (q, riga) => { if (riga) righe.push(riga); testa = q.testa(); manda({ e: 'salva', id: q.id, testa, riga }); }, guasto: async () => { Object.assign(M, await apriMotore(wasm)); }, rileggi: () => testa && structuredClone({ testa, righe }) });
  const entra = () => { c = { ruolo: s.ospite, sess: 'solo', nome: s.sala.posti[s.ospite].nome, manda: m => manda({ e: 'msg', m }) }; s.entra(c); };
  return async q => { try { switch (q.c) {
    case 'avvia': dati = q.dati; wasm = q.wasm; M = await apriMotore(wasm); manda({ e: 'pronto' }); break; case 'crea': righe = []; s = Stanza.crea(amb(), q.m); entra(); break; case 'riprendi': righe = q.righe; testa = q.testa; s = Stanza.riprendi(amb(), q.testa, q.righe); entra(); break; case 'msg': s?.arriva(c, q.m); break; case 'esci': if (s && c) s.esce(c); break; case 'archivio': manda({ e: 'archivio', a: s?.partita?.archivio() || null }); break; } } catch (x) { manda({ e: 'errore', cosa: q.c, testo: x.testo || x.message }); } }; }
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) { const f = capo(m => postMessage(m)); onmessage = e => f(e.data); }
