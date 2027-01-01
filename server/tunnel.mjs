// Il link per internet: Cloudflare Quick Tunnel, gratis e senza account, con il pacchetto npm "cloudflared". Si apre solo quando lo chiede chi ospita.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const QUI = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export class Tunnel {
  // dopo(stato): il link e' cambiato, o e' caduto e non torna
  constructor(dopo = () => { }) { this.url = null; this.p = null; this.errore = null; this.fase = ''; this.dopo = dopo; this.voluto = false; this.cadute = 0; this.email = []; }
  // caduto senza che nessuno lo chiudesse: cinque tentativi, sempre piu' distanti
  cade(porta) { this.p = null; this.url = null; if (!this.voluto) return; if (this.cadute >= 5) { this.voluto = false; this.errore = 'Il link per internet è caduto e non riesco a riaprirlo.'; this.dopo(this.stato()); return; } const ms = this.attesa ?? 1500 * 2 ** this.cadute; this.cadute++; this.riapre = setTimeout(async () => { if (!this.voluto) return; const s = await this.apri(porta, this.email); if (s.url) this.dopo(s); else this.cade(porta); }, ms); this.riapre.unref?.(); }
  stato() { return { email: this.email, url: this.url, aperto: !!this.p, errore: this.errore, fase: this.fase }; }
  // la prima volta prende il pacchetto "cloudflared" da npm e il programma di Cloudflare; poi restano nella cartella del gioco
  async programma() {
    if (process.env.CLOUDFLARED) return process.env.CLOUDFLARED;
    if (!fs.existsSync(path.join(QUI, 'node_modules/cloudflared/package.json'))) { this.fase = 'Prendo il pacchetto cloudflared da npm.'; await new Promise((ok, no) => { const w = process.platform === 'win32', p = spawn(w ? 'npm.cmd' : 'npm', ['install', 'cloudflared', '--no-save', '--omit=dev', '--no-audit', '--no-fund', '--ignore-scripts'], { cwd: QUI, shell: w, stdio: ['ignore', 'pipe', 'pipe'] }); p.on('error', () => no(new Error('Non trovo npm: reinstalla Node.js da nodejs.org.'))); p.on('exit', c => c ? no(new Error('Non riesco a prendere cloudflared da npm. Controlla che il PC sia collegato a internet e riprova.')) : ok()); }); }
    const m = await import('cloudflared'), bin = m.bin; if (!fs.existsSync(bin)) { this.fase = 'Scarico il programma di Cloudflare: la prima volta ci vuole un po’.'; try { await m.install(bin); } catch (e) { throw new Error('Non riesco a scaricare il programma di Cloudflare: ' + e.message); } } return bin; }
  // email: se ce ne sono, Cloudflare fa entrare solo loro, con un codice mandato per posta (da cloudflared 2026.9.2)
  async apri(porta, email = this.email) {
    if (this.inCorso) return this.inCorso; email = email.map(x => x.trim().toLowerCase()).filter(Boolean); if (!email.every(x => /^[^\s@,'"*-][^\s@,'"]*@[a-z0-9.-]+\.[a-z]{2,}$/.test(x))) return { ...this.stato(), errore: 'Questa non sembra un’email.' }; if (this.url && this.p) { if (email.join() === this.email.join()) return this.stato(); this.chiudi(); } this.email = email; this.errore = null;
    this.inCorso = (async () => { try { const bin = await this.programma(); this.fase = 'Apro il link.'; this.url = await new Promise((ok, no) => { const p = spawn(bin, ['tunnel', '--no-autoupdate', '--url', 'http://localhost:' + porta, ...this.email.flatMap(x => ['--allowed-mail', x])], { stdio: ['ignore', 'pipe', 'pipe'] }); this.p = p; let s = ''; const t = setTimeout(() => { no(new Error('Cloudflare non ha risposto in 40 secondi. Riprova fra poco.')); p.kill(); }, 40e3); const leggi = d => { s = (s + d).slice(-20000); const m = s.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/); if (m && /Registered tunnel connection|Connection [0-9a-f-]+ registered/i.test(s)) { clearTimeout(t); this.voluto = true; setTimeout(() => { if (this.p === p) this.cadute = 0; }, 60e3).unref?.(); ok(m[0]); } }; p.stdout.on('data', leggi); p.stderr.on('data', leggi); p.on('error', e => { clearTimeout(t); no(e); }); p.on('exit', () => { clearTimeout(t); if (this.p !== p) return; const era = this.url; this.p = null; if (era) this.cade(porta); no(new Error('Il tunnel si è chiuso. ' + (s.match(/ERR .*/) || [''])[0].slice(0, 200))); }); }); } catch (e) { this.errore = e.message; this.p = null; } this.inCorso = null; this.fase = ''; return this.stato(); })();
    return this.inCorso; }
  chiudi() { this.voluto = false; clearTimeout(this.riapre); const p = this.p; this.p = null; this.url = null; p?.kill(); }
}
