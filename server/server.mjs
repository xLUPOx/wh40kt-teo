// Il programma: serve la pagina, tiene le partite e le salva. Si avvia con "avvia" (Windows, Mac, Linux) o con: node server/server.mjs
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { apriMotore } from '../comune/motore.mjs';
import { Stanza } from '../comune/stanza.mjs';
import { VERSIONE, applica } from '../comune/partita.mjs';
import { racconto, NOME, NOTA } from '../comune/testi.mjs';
import { Archivio } from './archivio.mjs';
import { Tunnel } from './tunnel.mjs';
const QUI = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), WEB = path.join(QUI, 'web');
const TIPI = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };

export async function avvia({ porta = +process.env.PORTA || 4040, partite = process.env.PARTITE || path.join(QUI, 'partite'), apri = false, zitto = false } = {}) {
  const M = await apriMotore(fs.readFileSync(path.join(QUI, 'motore/motore.wasm'))), leggiJson = f => JSON.parse(fs.readFileSync(path.join(WEB, f), 'utf8')), dati = leggiJson('dati/catalogo.json'), scenari = leggiJson('dati/scenari.json'), arch = new Archivio(partite), stanze = new Map(), tunnel = new Tunnel();
  const amb = { M, dati, dopo: f => setImmediate(f), salva: (s, riga) => arch.salva(s.id, riga, () => s.testa()) };
  const stanza = id => { let s = stanze.get(id); if (!s) { const x = arch.leggi(id); if (!x) return null; s = Stanza.riprendi(amb, x.testa, x.righe); stanze.set(id, s); s.muovi(); } return s; };
  setInterval(() => { for (const [id, s] of stanze) if (!s.clienti.size && Date.now() - s.toccata > 3600e3 && !arch.code.get(id)?.va) stanze.delete(id); }, 600e3).unref();
  // sul PC di chi ospita: solo da li' si vedono tutte le partite e si apre il tunnel. Le richieste che passano dal tunnel arrivano da questo stesso PC, ma portano le intestazioni di Cloudflare
  const locale = q => { const h = (q.headers.host || '').replace(/:\d+$/, ''), a = q.socket.remoteAddress || ''; return ['localhost', '127.0.0.1', '[::1]'].includes(h) && /^(::1|127\.|::ffff:127\.)/.test(a) && !q.headers['cf-ray'] && !q.headers['cf-connecting-ip'] && !q.headers['x-forwarded-for']; };
  const compressi = new Map();
  function file(q, r, f) { const st = fs.statSync(f, { throwIfNoEntry: false }); if (!st?.isFile()) { r.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); r.end('Non trovato'); return; } const est = path.extname(f), tag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`, h = { 'content-type': TIPI[est] || 'application/octet-stream', etag: tag, 'cache-control': /\.(woff2|webp|ogg|mp3)$/.test(f) ? 'public, max-age=86400' : 'no-cache', 'x-content-type-options': 'nosniff' }; if (q.headers['if-none-match'] === tag) { r.writeHead(304, h); r.end(); return; }
    if (/\.(html|mjs|js|css|json|svg|wasm)$/.test(f) && /\bgzip\b/.test(q.headers['accept-encoding'] || '')) { let z = compressi.get(f); if (!z || z.tag !== tag) { z = { tag, b: zlib.gzipSync(fs.readFileSync(f), { level: 7 }) }; compressi.set(f, z); } r.writeHead(200, { ...h, 'content-encoding': 'gzip', 'content-length': z.b.length }); r.end(q.method === 'HEAD' ? undefined : z.b); return; }
    r.writeHead(200, { ...h, 'content-length': st.size }); if (q.method === 'HEAD') r.end(); else fs.createReadStream(f).pipe(r); }
  const corpo = q => new Promise((ok, no) => { let s = ''; q.setEncoding('utf8'); q.on('data', d => { s += d; if (s.length > 2e5) { no(new Error('troppo lungo')); q.destroy(); } }); q.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch (e) { no(e); } }); q.on('error', no); });
  const json = (r, x, c = 200) => { r.writeHead(c, { 'content-type': TIPI['.json'], 'cache-control': 'no-store' }); r.end(JSON.stringify(x)); };
  const lp = new Map();      // chi non riesce a tenere aperto un WebSocket: la stessa conversazione a richieste normali
  setInterval(() => { for (const [k, c] of lp) if (Date.now() - c.vista > 45e3) { lp.delete(k); c.st.esce(c); } }, 10e3).unref();
  const indirizzi = () => { const v = []; for (const l of Object.values(os.networkInterfaces())) for (const a of l || []) if (a.family === 'IPv4' && !a.internal) v.push(`http://${a.address}:${srv.address().port}`); return v; };

  const srv = http.createServer(async (q, r) => { try {
    const u = new URL(q.url, 'http://x'), p = decodeURIComponent(u.pathname), loc = locale(q);
    if (p.startsWith('/api/')) {
      if (p === '/api/crea' && q.method === 'POST') { const s = Stanza.crea(amb, await corpo(q)); stanze.set(s.id, s); s.muovi(); return json(r, { id: s.id, mia: s.chiavi[s.ospite], amico: s.chiavi[1 - s.ospite], s: s.chiaveS }); }
      if (p === '/api/dove') return json(r, { locale: loc, versione: VERSIONE, lan: loc ? indirizzi() : [], tunnel: loc ? tunnel.stato() : null });
      if (p === '/api/partite') { if (!loc) return json(r, []); const viste = new Set(), v = []; for (const s of stanze.values()) { viste.add(s.id); v.push(s.riassunto()); } for (const t of arch.elenco()) if (!viste.has(t.id)) { const P = t.partita; v.push({ id: t.id, n: t.sala.n, creata: t.creata, toccata: t.toccata, posti: t.sala.posti.map(x => x && { tipo: x.tipo, nome: x.nome, f: x.f }), stato: !P ? 'sala' : P.fase === 'finita' ? 'finita' : 'in corso', round: P?.st?.round ?? 0, vince: P?.st?.vince ?? -1, motivo: P?.st?.motivo ?? 0, chiavi: t.chiavi, chiaveS: t.chiaveS, ospite: t.ospite }); } return json(r, v.sort((a, b) => b.toccata - a.toccata)); }
      if (p === '/api/tunnel' && q.method === 'POST') { if (!loc) return json(r, { errore: 'Solo dal PC che ospita la partita.' }, 403); return json(r, await tunnel.apri(srv.address().port)); }
      if (p === '/api/scarica') { const s = stanza(u.searchParams.get('p') || ''), ru = s?.ruolo(u.searchParams.get('c') || ''); if (!s || ru === null) return json(r, { errore: 'Partita non trovata.' }, 404); const a = s.partita?.archivio(); if (!a) return json(r, { errore: 'La partita si scarica quando è finita: prima contiene le mani dei giocatori.' }, 403); const tx = u.searchParams.get('tipo') === 'testo', nome = `partita-${s.id}.${tx ? 'txt' : 'json'}`; r.writeHead(200, { 'content-type': (tx ? 'text/plain' : 'application/json') + '; charset=utf-8', 'content-disposition': `attachment; filename="${nome}"`, 'cache-control': 'no-store' }); r.end(tx ? racconto(a, dati, scenari, applica) : JSON.stringify(a)); return; }
      if (p === '/api/lp/entra' && q.method === 'POST') { const m = await corpo(q), s = stanza(String(m.p || '')), ru = s?.ruolo(m.c); if (!s || ru === null || ru === undefined) return json(r, { errore: 'Partita non trovata.' }, 404); const c = { ruolo: ru, nome: String(m.nome || '').slice(0, 24), st: s, coda: [], vista: Date.now(), manda(x) { c.coda.push(x); c.sveglia?.(); } }, k = crypto.randomUUID(); lp.set(k, c); s.entra(c); return json(r, { k }); }
      if (p === '/api/lp/manda' && q.method === 'POST') { const m = await corpo(q), c = lp.get(m.k); if (!c) return json(r, { errore: 'sconosciuto' }, 410); c.vista = Date.now(); c.st.messaggio(c, m.m); return json(r, { ok: 1 }); }
      if (p === '/api/lp/ascolta') { const c = lp.get(u.searchParams.get('k')); if (!c) return json(r, { errore: 'sconosciuto' }, 410); c.vista = Date.now(); if (!c.coda.length) await new Promise(ok => { const t = setTimeout(ok, 20e3); c.sveglia = () => { clearTimeout(t); setTimeout(ok, 5); }; q.on('close', () => { clearTimeout(t); ok(); }); }); c.sveglia = null; c.vista = Date.now(); if (r.destroyed || q.destroyed && !r.writable) return; const v = c.coda; c.coda = []; return json(r, v); }
      return json(r, { errore: 'Non trovato' }, 404); }
    if (q.method !== 'GET' && q.method !== 'HEAD') { r.writeHead(405); r.end(); return; }
    if (p === '/' || /^\/(g|stile)(\/|$)/.test(p)) return file(q, r, path.join(WEB, p.startsWith('/stile') ? 'stile.html' : 'index.html'));
    const base = p.startsWith('/comune/') || p === '/motore/motore.wasm' ? QUI : WEB, f = path.normalize(path.join(base, p)); if (!f.startsWith(base + path.sep) || p.includes('\0')) { r.writeHead(403); r.end(); return; } return file(q, r, f);
  } catch (e) { console.error(q.url, e.message); if (!r.headersSent) json(r, { errore: 'Richiesta non valida.' }, 400); else r.end(); } });

  const wss = new WebSocketServer({ noServer: true, maxPayload: 2e5 });
  srv.on('upgrade', (q, so, testa) => { const u = new URL(q.url, 'http://x'); if (u.pathname !== '/ws') { so.destroy(); return; } let s = null, ru = null; try { s = stanza(u.searchParams.get('p') || ''); ru = s ? s.ruolo(u.searchParams.get('c') || '') : null; } catch (e) { console.error('partita ' + u.searchParams.get('p') + ':', e.message); }
    wss.handleUpgrade(q, so, testa, w => { if (!s || ru === null) { w.send(JSON.stringify({ t: 'fuori', testo: 'Questa partita non esiste, o il link non è completo.' })); w.close(4004); return; } const c = { ruolo: ru, nome: (u.searchParams.get('nome') || '').slice(0, 24), manda(x) { if (w.readyState === 1) w.send(JSON.stringify(x)); } }; w.vivo = true; w.on('pong', () => { w.vivo = true; }); w.on('message', d => { w.vivo = true; let m; try { m = JSON.parse(d); } catch { return; } s.messaggio(c, m); }); w.on('close', () => s.esce(c)); w.on('error', () => { }); s.entra(c); }); });
  setInterval(() => { for (const w of wss.clients) { if (!w.vivo) { w.terminate(); continue; } w.vivo = false; w.ping(); } }, 15e3).unref();

  for (let z = 0; ; z++) { try { await new Promise((ok, no) => { srv.once('error', no); srv.listen(porta + z, () => { srv.off('error', no); ok(); }); }); break; } catch (e) { if (e.code !== 'EADDRINUSE' || z > 20) throw e; } }
  const url = `http://localhost:${srv.address().port}`; if (!zitto) { console.log(`\n  ${NOME} — ${NOTA}\n\n  Il gioco è aperto qui:      ${url}`); for (const a of indirizzi()) console.log(`  Dalla stessa rete di casa: ${a}`); console.log('\n  Per giocare con un amico lontano, crea la partita e premi "Crea il link per internet".\n  Lascia aperta questa finestra finché giocate. Per chiudere: Ctrl+C.\n'); }
  if (apri) { const c = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]]; try { spawn(c[0], c[1], { stdio: 'ignore', detached: true }).on('error', () => { }).unref(); } catch { /* il link e' scritto sopra */ } }
  const chiudi = async () => { tunnel.chiudi(); for (const w of wss.clients) w.terminate(); srv.closeAllConnections?.(); await new Promise(r => srv.close(r)); await arch.finito(); };
  return { url, porta: srv.address().port, stanze, arch, amb, chiudi };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const s = await avvia({ apri: !process.argv.includes('--non-aprire') }); for (const g of ['SIGINT', 'SIGTERM']) process.on(g, async () => { await s.chiudi(); process.exit(0); }); }
