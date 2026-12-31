// Le partite sul disco: una cartella per partita, la testa (dove si e' arrivati) e un file dove ogni passo si aggiunge in fondo.
import fs from 'node:fs';
import path from 'node:path';
export class Archivio {
  constructor(dir) { this.dir = dir; fs.mkdirSync(dir, { recursive: true }); this.code = new Map(); }
  buono(id) { return /^[a-z0-9]{4,12}$/.test(id); }
  // in ordine, una scrittura per volta e per partita: prima il passo, poi la testa (scritta a parte e poi rinominata, cosi' non resta mai a meta')
  salva(id, riga, testa) { const q = this.code.get(id) || { v: [], va: false }; this.code.set(id, q); if (riga) q.v.push(JSON.stringify(riga) + '\n'); q.testa = testa; if (!q.va) this.scrivi(id, q); }
  async scrivi(id, q) { q.va = true; try { while (q.v.length || q.testa) { const righe = q.v.join(''), t = q.testa; q.v = []; q.testa = null; const d = path.join(this.dir, id); await fs.promises.mkdir(d, { recursive: true }); if (righe) await fs.promises.appendFile(path.join(d, 'passi.jsonl'), righe); if (t) { const f = path.join(d, 'testa.json'); await fs.promises.writeFile(f + '.nuova', JSON.stringify(t())); await fs.promises.rename(f + '.nuova', f); } } } catch (e) { console.error('Non riesco a salvare la partita ' + id + ':', e.message); } q.va = false; q.fine?.(); }
  finito() { return Promise.all([...this.code.values()].filter(q => q.va).map(q => new Promise(r => { q.fine = r; }))); }
  leggi(id) { if (!this.buono(id)) return null; const d = path.join(this.dir, id), f = path.join(d, 'testa.json'); if (!fs.existsSync(f)) return null; const testa = JSON.parse(fs.readFileSync(f, 'utf8')); let righe = []; const p = path.join(d, 'passi.jsonl'); if (fs.existsSync(p)) for (const r of fs.readFileSync(p, 'utf8').split('\n')) { if (!r) continue; try { righe.push(JSON.parse(r)); } catch { break; } }
    const n = testa.partita ? testa.partita.nreg : 0; if (righe.length > n) { righe = righe.slice(0, n); fs.writeFileSync(p, righe.map(r => JSON.stringify(r) + '\n').join('')); } return { testa, righe }; }
  elenco() { const o = []; for (const id of fs.readdirSync(this.dir)) { const f = path.join(this.dir, id, 'testa.json'); if (this.buono(id) && fs.existsSync(f)) { try { o.push(JSON.parse(fs.readFileSync(f, 'utf8'))); } catch { /* testa rovinata: la partita resta sul disco ma non si elenca */ } } } return o; }
}
