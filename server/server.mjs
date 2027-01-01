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
import { Stanza, riassunto } from '../comune/stanza.mjs';
import { VERSIONE, applica } from '../comune/partita.mjs';
import { racconto, NOME, NOTA } from '../comune/testi.mjs';
import { Archivio } from './archivio.mjs';
import { Tunnel } from './tunnel.mjs';
globalThis.crypto ??= crypto.webcrypto;      // con Node 18 non c'e' ancora, e senza non si creano partite
const QUI = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), WEB = path.join(QUI, 'web');
const TIPI = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };

// lo stesso programma aperto due volte sulla stessa cartella rovinerebbe i salvataggi: il secondo apre la pagina del primo. Il primo lascia scritto nella cartella a che porta risponde
const SEGNO = dir => path.join(dir, 'aperto.json');
const giaAperto = async dir => { try { const { porta } = JSON.parse(fs.readFileSync(SEGNO(dir), 'utf8')), d = await fetch(`http://localhost:${porta}/api/dove`, { signal: AbortSignal.timeout(2500) }).then(r => r.json()); return d.partite === dir ? `http://localhost:${porta}` : null; } catch { return null; } };
// dentro uno zip non ancora estratto, o in una cartella protetta, non si salva niente: meglio dirlo subito
const siScrive = dir => { try { fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, '.prova'); fs.writeFileSync(f, 'x'); fs.unlinkSync(f); } catch (e) { throw Object.assign(new Error('non si scrive in ' + dir + ': ' + e.message), { testo: `Non riesco a salvare in questa cartella:\n  ${dir}\n  Se hai aperto il gioco da dentro lo zip, estrai prima tutta la cartella (per esempio sul Desktop) e riapri da lì.` }); } };
const apriPagina = url => { const c = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]]; try { spawn(c[0], c[1], { stdio: 'ignore', detached: true }).on('error', () => { }).unref(); } catch { /* il link e' scritto sopra */ } };
export async function avvia({ porta = +process.env.PORTA || 4040, partite = process.env.PARTITE || path.join(QUI, 'partite'), apri = false, zitto = false, unico = false, rete = process.env.RETE === '1' } = {}) {
  partite = path.resolve(partite); siScrive(partite); const u = unico && await giaAperto(partite); if (u) { console.log(`\n  Il gioco è già aperto qui: ${u}\n  Questa seconda finestra si può chiudere.\n`); if (apri) apriPagina(u); return null; }
  const wasm = fs.readFileSync(path.join(QUI, 'motore/motore.wasm')), M = await apriMotore(wasm), leggiJson = f => JSON.parse(fs.readFileSync(path.join(WEB, f), 'utf8')), dati = leggiJson('dati/catalogo.json'), scenari = leggiJson('dati/scenari.json'), stanze = new Map();
  const arch = new Archivio(partite, (id, e) => stanze.get(id)?.avvisa(e ? 'Non riesco a salvare la partita sul disco: controlla lo spazio libero. Potete continuare, ma se il programma si chiude l’ultima parte va persa.' : 'La partita si salva di nuovo.', !!e));
  const tunnel = new Tunnel(s => { for (const x of stanze.values()) x.tunnel(s); });
  const amb = { M, dati, dopo: f => setImmediate(f), salva: (s, riga) => arch.salva(s.id, riga, () => s.testa()),
    // un errore dentro il motore puo' lasciarlo storto: se ne apre uno nuovo al suo posto. Le partite stanno fuori, quindi non perdono niente
    guasto: async e => { console.error('Il motore riparte:', e.message); Object.assign(M, await apriMotore(wasm)); }, rileggi: id => arch.inAttesa(id) ? null : arch.leggi(id), fuori: () => ({ internet: tunnel.stato().url, casa: aperta }) };
  const stanza = id => { let s = stanze.get(id); if (!s) { const x = arch.leggi(id); if (!x) return null; s = Stanza.riprendi(amb, x.testa, x.righe); stanze.set(id, s); s.muovi(); } return s; };
  setInterval(() => { for (const [id, s] of stanze) if (!s.clienti.size && Date.now() - s.toccata > 3600e3 && !arch.code.get(id)?.timer) { stanze.delete(id); arch.code.delete(id); } }, 600e3).unref();
  // sul PC di chi ospita: solo da li' si vedono tutte le partite e si apre il tunnel. Le richieste che passano dal tunnel arrivano da questo stesso PC, ma portano le intestazioni di Cloudflare
  const locale = q => { const h = (q.headers.host || '').replace(/:\d+$/, ''), a = q.socket.remoteAddress || ''; return ['localhost', '127.0.0.1', '[::1]'].includes(h) && /^(::1|127\.|::ffff:127\.)/.test(a) && !q.headers['cf-ray'] && !q.headers['cf-connecting-ip'] && !q.headers['x-forwarded-for']; };
  const daInternet = q => !!(q.headers['cf-ray'] || q.headers['cf-connecting-ip'] || q.headers['x-forwarded-for']);
  // la pagina puo' usare solo le cose del gioco: codice infilato in un nome o in un appunto non parte, e nessun altro sito la puo' mettere in una cornice. Il piccolo script scritto dentro la pagina si riconosce dalla sua impronta
  const impronte = new Map(), polizia = (f, tag) => { let v = impronte.get(f); if (!v || v.tag !== tag) { const h = [...fs.readFileSync(f, 'utf8').matchAll(/<script(?: type="module")?>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`); v = { tag, c: `default-src 'self'; script-src 'self' 'wasm-unsafe-eval' ${h.join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'` }; impronte.set(f, v); } return v.c; };
  const compressi = new Map(); let suoni = null, aperta = rete; const create = [];
  function file(q, r, f) { const st = fs.statSync(f, { throwIfNoEntry: false }); if (!st?.isFile()) { r.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); r.end('Non trovato'); return; } const est = path.extname(f), tag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`, h = { 'content-type': TIPI[est] || 'application/octet-stream', etag: tag, 'cache-control': /\.(woff2|webp|ogg|mp3)$/.test(f) ? 'public, max-age=86400' : 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', ...(est === '.html' ? { 'content-security-policy': polizia(f, tag) } : {}) }; if (q.headers['if-none-match'] === tag) { r.writeHead(304, h); r.end(); return; }
    if (/\.(html|mjs|js|css|json|svg|wasm)$/.test(f) && /\bgzip\b/.test(q.headers['accept-encoding'] || '')) { let z = compressi.get(f); if (!z || z.tag !== tag) { z = { tag, b: zlib.gzipSync(fs.readFileSync(f), { level: 7 }) }; compressi.set(f, z); } r.writeHead(200, { ...h, 'content-encoding': 'gzip', 'content-length': z.b.length }); r.end(q.method === 'HEAD' ? undefined : z.b); return; }
    r.writeHead(200, { ...h, 'content-length': st.size }); if (q.method === 'HEAD') r.end(); else fs.createReadStream(f).pipe(r); }
  const corpo = q => new Promise((ok, no) => { let s = ''; q.setEncoding('utf8'); q.on('data', d => { s += d; if (s.length > 2e5) { no(new Error('troppo lungo')); q.destroy(); } }); q.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch (e) { no(e); } }); q.on('error', no); });
  const json = (r, x, c = 200) => { r.writeHead(c, { 'content-type': TIPI['.json'], 'cache-control': 'no-store' }); r.end(JSON.stringify(x)); };
  const sess = x => /^[a-z0-9]{4,16}$/.test(x) ? x : null;
  const lp = new Map();      // chi non riesce a tenere aperto un WebSocket: la stessa conversazione a richieste normali
  // finche' una richiesta aspetta, la pagina c'e'. Dieci secondi senza richieste: se n'e' andata
  setInterval(() => { for (const [k, c] of lp) if (!c.aperte && Date.now() - c.vista > 10e3) { lp.delete(k); c.st.esce(c); } }, 2500).unref();
  const indirizzi = () => { const v = []; for (const l of Object.values(os.networkInterfaces())) for (const a of l || []) if (a.family === 'IPv4' && !a.internal) v.push(`http://${a.address}:${P}`); return v; };

  const gestisci = async (q, r) => { try {
    const u = new URL(q.url, 'http://x'), p = decodeURIComponent(u.pathname), loc = locale(q);
    if (p.startsWith('/api/')) {
      if (q.method === 'POST' && q.headers['sec-fetch-site'] === 'cross-site') return json(r, { errore: 'Richiesta da un’altra pagina.' }, 403);      // un altro sito aperto nel browser non comanda il gioco
      // le partite si creano sul PC che ospita, o dalla sua rete di casa se l'ha aperta: chi ha solo il link per internet gioca in quelle che ci sono
      if (p === '/api/crea' && q.method === 'POST') { if (daInternet(q)) return json(r, { errore: 'Le partite si creano sul PC di chi ospita. Fatti mandare il link.' }, 403); if (!loc) { const ora = Date.now(); while (create.length && ora - create[0] > 3600e3) create.shift(); if (create.length >= 30) return json(r, { errore: 'Troppe partite nuove in un’ora.' }, 429); create.push(ora); } const s = Stanza.crea(amb, await corpo(q)); stanze.set(s.id, s); s.muovi(); return json(r, { id: s.id, mia: s.chiavi[s.ospite], amico: s.chiavi[1 - s.ospite], s: s.chiaveS }); }
      if (p === '/api/dove') return json(r, { locale: loc, crea: !daInternet(q), versione: VERSIONE, casa: loc ? aperta : undefined, lan: loc && aperta ? indirizzi() : [], tunnel: loc ? tunnel.stato() : null, partite: loc ? partite : undefined });
      // il gioco si apre alla rete di casa solo quando lo chiede chi ospita
      if (p === '/api/casa' && q.method === 'POST') { if (!loc) return json(r, { errore: 'Solo dal PC che ospita la partita.' }, 403); await allarga(); return json(r, { lan: indirizzi() }); }
      if (p === '/api/partite') { if (!loc) return json(r, []); const viste = new Set(), v = []; for (const s of stanze.values()) { viste.add(s.id); v.push({ ...s.riassunto(), c: s.chiavi[s.ospite], io: s.ospite }); } for (const t of arch.elenco()) if (!viste.has(t.id)) v.push({ ...riassunto(t), c: t.chiavi[t.ospite], io: t.ospite }); return json(r, v.sort((a, b) => b.toccata - a.toccata)); }
      // una partita tolta dall'elenco non si cancella: finisce nella cartella "tolte", accanto alle altre
      if (p === '/api/togli' && q.method === 'POST') { if (!loc) return json(r, { errore: 'Solo dal PC che ospita la partita.' }, 403); const m = await corpo(q), id = String(m.id || ''), t = stanze.get(id) || arch.testa(id); if (!t || !t.chiavi.includes(m.c)) return json(r, { errore: 'Partita non trovata.' }, 404); if (stanze.get(id)?.clienti.size) return json(r, { errore: 'C’è ancora qualcuno al tavolo.' }, 409); stanze.delete(id); arch.togli(id); return json(r, { ok: 1 }); }
      // chi ha giocato dal link vede solo le partite di cui ha la chiave, e di quelle solo la sua
      if (p === '/api/mie' && q.method === 'POST') { const m = await corpo(q), v = []; for (const x of (Array.isArray(m?.v) ? m.v : []).slice(0, 40)) { const id = String(x?.id || ''), c = String(x?.c || ''), s = stanze.get(id) || arch.testa(id); if (!s) continue; const ru = s.chiavi.indexOf(c); if (c.length < 8 || ru < 0 && c !== s.chiaveS) continue; v.push({ ...riassunto(s), modulo: null, c, io: ru < 0 ? 's' : ru }); } return json(r, v.sort((a, b) => b.toccata - a.toccata)); }
      if (p === '/api/tunnel' && q.method === 'POST') { if (!loc) return json(r, { errore: 'Solo dal PC che ospita la partita.' }, 403); const m = await corpo(q); return json(r, await tunnel.apri(P, (Array.isArray(m?.email) ? m.email : []).slice(0, 10).map(String))); }
      if (p === '/api/scarica') { const s = stanza(u.searchParams.get('p') || ''), ru = s?.ruolo(u.searchParams.get('c') || ''); if (!s || ru === null) return json(r, { errore: 'Partita non trovata.' }, 404); const a = s.partita?.archivio(); if (!a) return json(r, { errore: 'La partita si scarica quando è finita: prima contiene le mani dei giocatori.' }, 403); const tx = u.searchParams.get('tipo') === 'testo', nome = `partita-${s.id}.${tx ? 'txt' : 'json'}`; r.writeHead(200, { 'content-type': (tx ? 'text/plain' : 'application/json') + '; charset=utf-8', 'content-disposition': `attachment; filename="${nome}"`, 'cache-control': 'no-store' }); r.end(tx ? racconto(a, dati, scenari, applica) : JSON.stringify(a)); return; }
      if (p === '/api/lp/entra' && q.method === 'POST') { const m = await corpo(q), s = stanza(String(m.p || '')), ru = s?.ruolo(m.c); if (!s || ru === null || ru === undefined) return json(r, { errore: 'Partita non trovata.' }, 404); const k = crypto.randomUUID(), c = { ruolo: ru, sess: sess(m.s), locale: loc, nome: String(m.nome || '').slice(0, 24), st: s, coda: [], aperte: 0, vista: Date.now(), manda(x) { c.coda.push(x); c.sveglia?.(); }, via() { lp.delete(k); c.sveglia?.(); } }; lp.set(k, c); s.entra(c); return json(r, { k }); }
      if (p === '/api/lp/manda' && q.method === 'POST') { const m = await corpo(q), c = lp.get(m.k); if (!c) return json(r, { errore: 'sconosciuto' }, 410); c.vista = Date.now(); c.st.arriva(c, m.m); return json(r, { ok: 1 }); }
      if (p === '/api/lp/esci' && q.method === 'POST') { const m = await corpo(q), c = lp.get(m.k); if (c) { lp.delete(m.k); c.st.esce(c); c.sveglia?.(); } return json(r, { ok: 1 }); }
      if (p === '/api/lp/ascolta') { const c = lp.get(u.searchParams.get('k')); if (!c) return json(r, { errore: 'sconosciuto' }, 410); c.vista = Date.now(); c.aperte++; if (!c.coda.length) await new Promise(ok => { const t = setTimeout(ok, 20e3); c.sveglia = () => { clearTimeout(t); setTimeout(ok, 5); }; q.on('close', () => { clearTimeout(t); ok(); }); }); c.aperte--; c.sveglia = null; c.vista = Date.now(); if (r.destroyed || q.destroyed && !r.writable) return; const v = c.coda; c.coda = []; return json(r, v); }
      return json(r, { errore: 'Non trovato' }, 404); }
    if (p === '/suoni/tutti.json') { suoni ||= JSON.stringify(Object.fromEntries(fs.readdirSync(path.join(WEB, 'suoni')).filter(f => f.endsWith('.mp3')).map(f => [f.slice(0, -4), fs.readFileSync(path.join(WEB, 'suoni', f)).toString('base64')]))); r.writeHead(200, { 'content-type': TIPI['.json'], 'cache-control': 'public, max-age=3600' }); r.end(suoni); return; }
    if (q.method !== 'GET' && q.method !== 'HEAD') { r.writeHead(405); r.end(); return; }
    if (p === '/' || /^\/(g|stile)(\/|$)/.test(p)) return file(q, r, path.join(WEB, p.startsWith('/stile') ? 'stile.html' : 'index.html'));
    const base = p.startsWith('/comune/') || p === '/motore/motore.wasm' ? QUI : WEB, f = path.normalize(path.join(base, p)); if (!f.startsWith(base + path.sep) || p.includes('\0')) { r.writeHead(403); r.end(); return; } return file(q, r, f);
  } catch (e) { console.error(q.url, e.message); if (!r.headersSent) json(r, { errore: e.testo || 'Richiesta non valida.' }, 400); else r.end(); } };

  const wss = new WebSocketServer({ noServer: true, maxPayload: 2e5, perMessageDeflate: { threshold: 8192 } });      // la storia di una partita lunga pesa 110 KB, compressa 16
  const sale = (q, so, testa) => { const u = new URL(q.url, 'http://x'); if (u.pathname !== '/ws') { so.destroy(); return; } if (u.searchParams.get('saggio')) { wss.handleUpgrade(q, so, testa, w => { w.on('error', () => { }); w.send('{"t":"pong"}'); setTimeout(() => w.close(), 3000).unref(); }); return; } let s = null, ru = null, perche = null; try { s = stanza(u.searchParams.get('p') || ''); ru = s ? s.ruolo(u.searchParams.get('c') || '') : null; } catch (e) { console.error('partita ' + u.searchParams.get('p') + ':', e.message); perche = e.testo; }
    wss.handleUpgrade(q, so, testa, w => { if (s && s.clienti.size >= 60) { w.close(4008); return; } if (!s || ru === null) { w.send(JSON.stringify({ t: 'fuori', testo: perche || 'Questa partita non esiste, o il link non è completo.' })); w.close(4004); return; } const c = { ruolo: ru, sess: sess(u.searchParams.get('s')), locale: locale(q), via: () => w.terminate(), nome: (u.searchParams.get('nome') || '').slice(0, 24), manda(x) { if (w.readyState === 1) w.send(JSON.stringify(x)); } }; w.vivo = true; w.on('pong', () => { w.vivo = true; }); w.on('message', d => { w.vivo = true; let m; try { m = JSON.parse(d); } catch { return; } s.arriva(c, m); }); w.on('close', () => s.esce(c)); w.on('error', () => { }); s.entra(c); }); };
  setInterval(() => { for (const w of wss.clients) { if (!w.vivo) { w.terminate(); continue; } w.vivo = false; w.ping(); } }, 15e3).unref();

  // all'inizio risponde solo a questo PC, cosi' il firewall non chiede niente. Aprendosi alla rete di casa passa a un ascolto per tutti: chi era gia' collegato resta collegato
  const ascolti = [], apre = (p, host) => new Promise((ok, no) => { const s = http.createServer(gestisci); s.on('upgrade', sale); s.once('error', no); s.listen(p, host, () => { s.off('error', no); s.on('error', e => console.error('ascolto:', e.message)); ascolti.push(s); ok(s.address().port); }); });
  const allarga = async () => { if (aperta) return; for (const s of ascolti) s.close(); aperta = true; for (let z = 0; ; z++) try { await apre(P); return; } catch (e) { if (z > 40) { aperta = false; await apre(P, '127.0.0.1'); throw Object.assign(e, { testo: 'Non riesco ad aprire il gioco alla rete di casa: ' + e.message }); } await new Promise(r => setTimeout(r, 50)); } };
  let P = porta; for (let z = 0; ; z++) { try { P = await apre(porta + z, rete ? undefined : '127.0.0.1'); break; } catch (e) { if (e.code !== 'EADDRINUSE' || z > 20) throw e; } } if (!rete) await apre(P, '::1').catch(() => { /* senza IPv6 basta l'altro */ });
  const url = `http://localhost:${P}`; if (!zitto) { console.log(`\n  ${NOME} — ${NOTA}\n\n  Il gioco è aperto qui:      ${url}`); if (aperta) for (const a of indirizzi()) console.log(`  Dalla stessa rete di casa: ${a}`); console.log('\n  Per adesso lo vede solo questo PC. Per giocare con un amico crea la partita: lì c’è il bottone per il link.\n  Lascia aperta questa finestra finché giocate. Per chiudere: Ctrl+C.\n'); }
  if (unico) fs.writeFileSync(SEGNO(partite), JSON.stringify({ porta: P, pid: process.pid })); if (apri) apriPagina(url);
  const chiudi = async () => { tunnel.chiudi(); for (const w of wss.clients) w.terminate(); await Promise.all(ascolti.map(s => new Promise(r => { s.closeAllConnections?.(); s.close(r); setTimeout(r, 1500).unref(); }))); await arch.finito(); if (unico) fs.rmSync(SEGNO(partite), { force: true }); };
  return { url, porta: P, allarga, stanze, arch, amb, chiudi };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // una cosa andata storta in una partita non deve chiudere le altre
  for (const g of ['uncaughtException', 'unhandledRejection']) process.on(g, e => { if (e?.code === 'EADDRINUSE') throw e; console.error('Errore inatteso, il programma va avanti:', e?.stack || e); });
  const s = await avvia({ apri: !process.argv.includes('--non-aprire'), unico: true }).catch(e => { console.error(`\n  ${e.testo || 'Il gioco non parte: ' + e.message}\n`); process.exit(1); }); if (!s) process.exit(0); for (const g of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(g, async () => { await s.chiudi(); process.exit(0); }); }
