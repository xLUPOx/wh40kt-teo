// Le partite sul disco: una cartella per partita, la testa (dove si e' arrivati) e un file dove ogni passo si aggiunge in fondo.
// Prima si salva e poi si manda agli altri: una mossa che qualcuno ha visto si ritrova anche se il programma muore un istante dopo. Una testa pesa meno di 40 KB e si scrive in mezzo millisecondo.
import fs from 'node:fs';
import path from 'node:path';
import { applica, differenze } from '../comune/partita.mjs';
const TESTE = ['testa.json', 'testa.json.nuova', 'testa.prima.json'];
export class Archivio {
  // avvisa(id, errore|null): il disco non scrive, o scrive di nuovo
  constructor(dir, avvisa = () => { }) { this.dir = dir; this.avvisa = avvisa; fs.mkdirSync(dir, { recursive: true }); this.code = new Map(); }
  buono(id) { return /^[a-z0-9]{4,12}$/.test(id); }
  salva(id, riga, testa) { const q = this.code.get(id) || { v: [], testa: null, guai: 0, timer: null, lung: -1 }; this.code.set(id, q); if (riga) q.v.push(JSON.stringify(riga) + '\n'); q.testa = testa; if (!q.timer) this.scrivi(id, q); }
  // in ordine: prima il passo, poi la testa, scritta a parte e poi rinominata. La testa di prima resta accanto. Se il disco non vuole (pieno, antivirus, chiavetta tolta) si riprova da soli
  scrivi(id, q) {
    const d = path.join(this.dir, id), p = path.join(d, 'passi.jsonl'), f = path.join(d, TESTE[0]); try { fs.mkdirSync(d, { recursive: true });
      if (q.v.length) { const c = fs.existsSync(p) ? fs.statSync(p).size : 0; if (q.lung >= 0 && c > q.lung) fs.truncateSync(p, q.lung); const b = Buffer.from(q.v.join('')), base = q.lung >= 0 ? Math.min(c, q.lung) : c; q.lung = base; fs.appendFileSync(p, b); q.lung = base + b.length; q.v = []; }
      if (q.testa) { fs.writeFileSync(path.join(d, TESTE[1]), JSON.stringify(q.testa())); if (fs.existsSync(f)) fs.renameSync(f, path.join(d, TESTE[2])); fs.renameSync(path.join(d, TESTE[1]), f); q.testa = null; }
      if (q.guai >= 3) this.avvisa(id, null); q.guai = 0; } catch (e) { if (++q.guai === 3) { console.error('Non riesco a salvare la partita ' + id + ':', e.message); this.avvisa(id, e); } q.timer = setTimeout(() => { q.timer = null; this.scrivi(id, q); }, Math.min(5000, 60 * 2 ** q.guai)); q.timer.unref?.(); } }
  // alla chiusura: quello che era rimasto indietro si tenta un'ultima volta
  async finito() { for (const [id, q] of this.code) if (q.timer) { clearTimeout(q.timer); q.timer = null; this.scrivi(id, q); clearTimeout(q.timer); } }
  // c'e' qualcosa che il disco non ha ancora preso
  inAttesa(id) { const q = this.code.get(id); return !!q?.timer; }
  // la testa buona piu' recente fra le tre, con i suoi passi. La testa da sola basta a continuare: se manca qualche passo resta un buco nella storia, e il primo passo vuoto salta a com'e' la partita adesso. Senza nessuna testa buona la partita e' persa, ma le altre no
  leggi(id) {
    if (!this.buono(id)) return null; const d = path.join(this.dir, id), teste = TESTE.map(n => path.join(d, n)).filter(f => fs.existsSync(f)); if (!teste.length) return null;
    const p = path.join(d, 'passi.jsonl'), righe = []; if (fs.existsSync(p)) for (const r of fs.readFileSync(p, 'utf8').split('\n')) { if (!r) continue; try { righe.push(JSON.parse(r)); } catch { break; } }
    let guasto = null; for (const f of teste) try { const testa = JSON.parse(fs.readFileSync(f, 'utf8')), n = testa.partita ? testa.partita.nreg : 0; if (testa.v > 1) throw Object.assign(new Error('formato ' + testa.v), { testo: 'Questa partita è stata salvata da una versione più nuova del gioco: riaprila con quella.' }); if (testa.id !== id || !testa.sala || !testa.chiavi) throw new Error('testa vuota'); if (guasto) console.error(`La partita ${id} riparte dalla copia di prima: ${guasto.message}`); const buone = righe.slice(0, n); if (buone.length < n) { console.error(`Alla partita ${id} mancano ${n - buone.length} passi: si continua lo stesso`); let st; for (const r of buone) st = applica(st, r.d); const fine = testa.partita.stVista, q = { t: buone.at(-1)?.t || 0, chi: null, che: 'perso', ev: [] }; buone.push({ n: buone.length, ...q, d: st ? differenze(st, fine) : { '=': fine } }); while (buone.length < n) buone.push({ n: buone.length, ...q, d: differenze(fine, fine) }); } const t = buone.map(r => JSON.stringify(r) + '\n').join(''); if ((fs.existsSync(p) ? fs.statSync(p).size : 0) !== Buffer.byteLength(t)) fs.writeFileSync(p, t); const q = this.code.get(id); if (q && !q.v.length) q.lung = -1; return { testa, righe: buone }; } catch (e) { guasto ||= e; }
    throw Object.assign(new Error(`il salvataggio di ${id} è rovinato: ${guasto.message}`), { testo: guasto.testo || 'Il salvataggio di questa partita è rovinato e non si può riprendere. Le altre partite non c’entrano.' }); }
  togli(id) { if (!this.buono(id)) return; const q = this.code.get(id); if (q?.timer) clearTimeout(q.timer); this.code.delete(id); const d = path.join(this.dir, 'tolte'); fs.mkdirSync(d, { recursive: true }); fs.renameSync(path.join(this.dir, id), path.join(d, `${id}-${Date.now()}`)); }
  // solo la testa di una partita, senza i passi. Se e' rovinata si prova la copia dopo; se lo sono tutte la partita resta sul disco ma non si elenca
  testa(id) { if (this.buono(id)) for (const n of TESTE) try { const t = JSON.parse(fs.readFileSync(path.join(this.dir, id, n), 'utf8')); if (t.id === id && t.sala && t.chiavi) return t; } catch { /* la prossima copia */ } return null; }
  elenco() { return fs.readdirSync(this.dir).map(id => this.testa(id)).filter(Boolean); }
}
