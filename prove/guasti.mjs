// Una rete cattiva, da mettere fra la pagina e il programma: ritarda, si blocca, cade, non lascia passare i WebSocket.
import net from 'node:net';
const attendi = ms => new Promise(r => setTimeout(r, ms));
export class ReteCattiva {
  constructor(verso, rnd = Math.random) { Object.assign(this, { verso, rnd, coppie: new Set(), ritardo: [0, 0], muta: false, chiusa: false, senzaWs: false, conta: { cadute: 0, mute: 0, rifiutate: 0 } }); }
  async apri(porta) { this.srv = net.createServer(c => this.nuova(c)); await new Promise((ok, no) => { this.srv.once('error', no); this.srv.listen(porta, '127.0.0.1', ok); }); this.porta = this.srv.address().port; return this; }
  nuova(c) { c.on('error', () => { }); if (this.chiusa) { this.conta.rifiutate++; c.destroy(); return; } const s = net.connect(this.verso, '127.0.0.1'), q = { c, s }; this.coppie.add(q); const via = () => { this.coppie.delete(q); c.destroy(); s.destroy(); }; s.on('error', via); s.on('close', via); c.on('close', via); let primo = true; const tubo = (da, a) => { let fila = Promise.resolve(), ultimo = 0; da.on('data', d => { if (da === c && primo) { primo = false; if (this.senzaWs && /^GET \/ws/.test(d.toString('latin1', 0, 40))) { this.conta.rifiutate++; via(); return; } } const [x, y] = this.ritardo, t = Math.max(ultimo, performance.now() + x + this.rnd() * (y - x)); ultimo = t; fila = fila.then(async () => { const m = t - performance.now(); if (m > 1) await attendi(m); while (this.muta && !a.destroyed) await attendi(15); if (!a.destroyed) a.write(d); }); }); }; tubo(c, s); tubo(s, c); }
  // tutte le connessioni cadono di colpo; per "ms" non se ne aprono altre
  async cade(ms = 0) { this.conta.cadute++; this.chiusa = ms > 0; for (const { c, s } of [...this.coppie]) { c.destroy(); s.destroy(); } if (ms) { await attendi(ms); this.chiusa = false; } }
  // le connessioni restano aperte ma non passa niente, come quando si perde il wifi
  async zitta(ms) { this.conta.mute++; this.muta = true; await attendi(ms); this.muta = false; }
  async chiudi() { this.chiusa = true; for (const { c, s } of [...this.coppie]) { c.destroy(); s.destroy(); } await new Promise(r => this.srv.close(r)); }
}
