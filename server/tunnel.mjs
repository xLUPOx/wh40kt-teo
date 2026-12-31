// Il link per internet: Cloudflare Quick Tunnel, gratis e senza account, con il pacchetto npm "cloudflared". Si apre solo quando lo chiede chi ospita.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const QUI = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export class Tunnel {
  constructor() { this.url = null; this.p = null; this.errore = null; this.fase = ''; }
  stato() { return { url: this.url, aperto: !!this.p, errore: this.errore, fase: this.fase }; }
  // la prima volta prende il pacchetto "cloudflared" da npm e il programma di Cloudflare; poi restano nella cartella del gioco
  async programma() {
    if (process.env.CLOUDFLARED) return process.env.CLOUDFLARED;
    if (!fs.existsSync(path.join(QUI, 'node_modules/cloudflared/package.json'))) { this.fase = 'Prendo il pacchetto cloudflared da npm.'; await new Promise((ok, no) => { const w = process.platform === 'win32', p = spawn(w ? 'npm.cmd' : 'npm', ['install', 'cloudflared', '--no-save', '--no-audit', '--no-fund', '--ignore-scripts'], { cwd: QUI, shell: w, stdio: ['ignore', 'pipe', 'pipe'] }); p.on('error', () => no(new Error('Non trovo npm: reinstalla Node.js da nodejs.org.'))); p.on('exit', c => c ? no(new Error('Non riesco a prendere cloudflared da npm. Controlla che il PC sia collegato a internet e riprova.')) : ok()); }); }
    const m = await import('cloudflared'), bin = m.bin; if (!fs.existsSync(bin)) { this.fase = 'Scarico il programma di Cloudflare: la prima volta ci vuole un po’.'; try { await m.install(bin); } catch (e) { throw new Error('Non riesco a scaricare il programma di Cloudflare: ' + e.message); } } return bin; }
  async apri(porta) {
    if (this.url && this.p) return this.stato(); if (this.inCorso) return this.inCorso; this.errore = null;
    this.inCorso = (async () => { try { const bin = await this.programma(); this.fase = 'Apro il link.'; this.url = await new Promise((ok, no) => { const p = spawn(bin, ['tunnel', '--no-autoupdate', '--url', 'http://localhost:' + porta], { stdio: ['ignore', 'pipe', 'pipe'] }); this.p = p; let s = ''; const t = setTimeout(() => { no(new Error('Cloudflare non ha risposto in 40 secondi. Riprova fra poco.')); p.kill(); }, 40e3); const leggi = d => { s = (s + d).slice(-20000); const m = s.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/); if (m && /Registered tunnel connection|Connection [0-9a-f-]+ registered/i.test(s)) { clearTimeout(t); ok(m[0]); } }; p.stdout.on('data', leggi); p.stderr.on('data', leggi); p.on('error', e => { clearTimeout(t); no(e); }); p.on('exit', () => { clearTimeout(t); this.p = null; this.url = null; no(new Error('Il tunnel si è chiuso. ' + (s.match(/ERR .*/) || [''])[0].slice(0, 200))); }); }); } catch (e) { this.errore = e.message; this.p = null; } this.inCorso = null; this.fase = ''; return this.stato(); })();
    return this.inCorso; }
  chiudi() { this.p?.kill(); this.p = null; this.url = null; }
}
