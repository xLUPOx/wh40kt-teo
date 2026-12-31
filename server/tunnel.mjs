// Il link per internet: Cloudflare Quick Tunnel, gratis e senza account, con il pacchetto npm "cloudflared". Si apre solo quando lo chiede chi ospita.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
export class Tunnel {
  constructor() { this.url = null; this.p = null; this.errore = null; }
  stato() { return { url: this.url, aperto: !!this.p, errore: this.errore }; }
  async programma() { if (process.env.CLOUDFLARED) return process.env.CLOUDFLARED; let m; try { m = await import('cloudflared'); } catch { throw new Error('Manca il pacchetto "cloudflared". Chiudi il programma e avvialo di nuovo: lo installa da solo se il PC è collegato a internet.'); } const bin = m.bin; if (!fs.existsSync(bin)) await m.install(bin); return bin; }
  async apri(porta) {
    if (this.url && this.p) return this.stato(); if (this.inCorso) return this.inCorso; this.errore = null;
    this.inCorso = (async () => { try { const bin = await this.programma(); this.url = await new Promise((ok, no) => { const p = spawn(bin, ['tunnel', '--no-autoupdate', '--url', 'http://localhost:' + porta], { stdio: ['ignore', 'pipe', 'pipe'] }); this.p = p; let s = ''; const t = setTimeout(() => { no(new Error('Cloudflare non ha risposto in 40 secondi. Riprova fra poco.')); p.kill(); }, 40e3); const leggi = d => { s = (s + d).slice(-20000); const m = s.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/); if (m && /Registered tunnel connection|Connection [0-9a-f-]+ registered/i.test(s)) { clearTimeout(t); ok(m[0]); } }; p.stdout.on('data', leggi); p.stderr.on('data', leggi); p.on('error', e => { clearTimeout(t); no(e); }); p.on('exit', () => { clearTimeout(t); this.p = null; this.url = null; no(new Error('Il tunnel si è chiuso. ' + (s.match(/ERR .*/) || [''])[0].slice(0, 200))); }); }); } catch (e) { this.errore = e.message; this.p = null; } this.inCorso = null; return this.stato(); })();
    return this.inCorso; }
  chiudi() { this.p?.kill(); this.p = null; this.url = null; }
}
