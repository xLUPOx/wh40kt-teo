# Stato del gioco online

Chi riprende il lavoro in un'altra chat comincia da qui. Il compito è in `claude/PROMPT_OPUS_5_6_GIOCO_ONLINE.md` (Project "undauted 40k").

- **Un'altra chat** (Sonnet) fa lo stesso lavoro altrove: il suo stato è `claude/gioco_online/STATO.md` nel Project, il suo repository `xLUPOx/teo-games`. Non toccare né l'uno né l'altro. Il promemoria di questo lavoro nel Project è `claude/gioco_online_opus/STATO.md`.
- **Autore del gioco:** Matteo. **Sorgenti:** questo repository (`xLUPOx/wh40kt-teo`), scelto da lui il 31 dicembre 2026.
- **Il Project è montato in sola lettura in `/mnt/project`** con i nomi appiattiti (`undaunted40k_project_sim40k_bilanciamento_engine.hpp`): non serve copiare niente a mano.

## Versioni delle pagine usate
| Pagina | Versione | sha256 (inizio) |
|---|---|---|
| Carte | 1798719709-9b61 | bca36155 |
| Rulebook | 1798788626-f161 | c4828bdd |
| Scenario book | 1798767370-8697 | 82a85ac2 |
| Quick reference | 1798659739-87d7 | c90b8f63 |

## Com'è fatto
- `motore/`: il motore del simulatore con i punti di scelta di una persona (`Tavolo`, `TAV`, `UMANO` in `engine.hpp`), `api.cpp` (comandi e JSON), `compila.sh`. Una partita è un blocco di byte (`Stato`); un comando che ha bisogno di una scelta o dei dadi si ferma e chiede, poi si rifà dall'inizio con le risposte.
- `comune/`: JavaScript uguale nel programma e nel browser. `motore.mjs` apre il WebAssembly, `partita.mjs` tiene una partita (posti, viste, annulla, bot, salvataggio).
- `server/`: programma Node. Ascolta solo su questo PC finché chi ospita non apre la rete di casa (`/api/casa`) o il link per internet (`tunnel.mjs`). `archivio.mjs` salva a ogni passo, prima di mandarlo agli altri. `web/`: la pagina. `web/rete.mjs` è il filo: ogni messaggio ha un numero e aspetta la risposta `eco`. `strumenti/`: estrazione delle carte, degli scenari e dei documenti dalle pagine di Matteo. `prove/`: prove automatiche.

## Come si prova e come si consegna
- `node prove/tutte.mjs [parola]`: tutte le prove, a gruppi sotto il minuto. `node prove/finestre.mjs bot|tre [tutta] [scenario fazione1 fazione2 seme] [telefono|traverso|basso]`: una partita vera nel browser, cliccando.
- `node prove/regole.mjs [parola]`: una prova per ogni voce del rulebook e dello scenario book; se una voce resta senza prova, fallisce. Le regole si scrivono in `prove/regole/*.mjs` con il banco (`prove/banco.mjs`): pedine, carte e dadi messi a mano, per nome.
- `node strumenti/scena.mjs file.png scenario A B 'b.ped(0,"Captain","C3")…'`: fotografa una posizione preparata a mano. `node strumenti/fotogiro.mjs CARTELLA [basso|tel|telo] [scuro] [forme]`: fotografa tutte le schermate, da guardare a fine giro.
- `python3 strumenti/impacchetta.py` fa lo zip in `uscita/`; `node strumenti/pagina_sola.mjs` fa la pagina con la sola partita contro il bot, da pubblicare come artifact.
- `node prove/fatti.mjs` legge tutte le frasi del gioco in partite intere; `node prove/consiglio.mjs` segue i consigli e controlla che la partita guidata si vinca. `strumenti/prendi_suoni.sh` rifà i suoni.
- `python3 strumenti/dipingi.py [scenario ...] [copertina] [--intera CARTELLA]` ridipinge le mappe (servono numpy, opencv e numba; circa due minuti a mappa). `strumenti/pittura.py` ha gli attrezzi: terreni, edifici, oggetti, luce, pennello. `/stile` mostra tutti i pezzi insieme.
- Le partite salvate: `comune/rivedi.mjs` (dal file alle mosse, con i controlli sul file), `web/rivedi.mjs` (il tavolo coi comandi), `comune/rapporto.mjs` e `web/rapporto.mjs` (numeri), `web/partite.mjs` (elenco). Nella pagina da sola le tiene `web/scaffale.mjs`: browser più spazio dell'account (`db` e `user`, percorso `data/users/<id>/partite/elenco` e `/intere`). Prove: `rivedi.mjs`, `elenco.mjs`, `scaffale.mjs`.
- I livelli del bot sono in `motore/api.cpp` (`inesperto`, `mano_libera`, `avanti`) e i nomi in `comune/partita.mjs` (`LIVELLI`; `livelloOra` traduce quelli delle partite di prima della 0.7.0). `node prove/bot.mjs nascosto|scala|uguale|tempo` controlla che non guardi la mano altrui, che ogni livello batta quello sotto, che la stessa partita si ripeta e che non faccia aspettare. `node strumenti/livelli.mjs` misura un livello contro l'altro su tutte le mappe; `node strumenti/bilancio.mjs MAPPA PESO` misura lati e fazioni su una mappa, con lo stesso bot dalle due parti.
- Il ritmo è in `web/tavolo.mjs` (`ritmo`, `pensa`), con `dettaMossa` di `comune/rivedi.mjs` per la frase. Prova: `node prove/ritmo.mjs pause|passi`.
- `node strumenti/mano.mjs PORTA bot|amico scenario fazione fazione livello pc|basso|tel|telo [scuro] [forme]`: apre una partita vera e la comanda da fuori con `curl` (foto, clic, passa, tasto). Serve a giocare guardando le fotografie, senza leggere il codice.
- `web/abilita.mjs` spiega le schede Pain, WAAAGH! e Dark Gods (`foglio`) e ogni segno del tavolo (`segno`: attributi `data-sp`). `web/trascina.mjs` è la pedina trascinata: la pagina manda `via`, `Partita.strada` la cerca fra tutte quelle che il motore ammette (`opzioniTutte`).
- Prove del giro 8: `segni.mjs` (i segni spiegati), `perche.mjs` (il motivo per cui non ci arrivi è quello vero), `strade.mjs` e `trascina.mjs` (le strade disegnate a mano, nel motore e nel browser), `telefono.mjs [aiuti]` (ogni bersaglio si tocca, gli aiuti non coprono la mappa), `rivincita.mjs`.
- **Il rulebook in italiano** è `web/documenti/manuale_it.html`: lo scrive `node strumenti/traduci_manuale.mjs` (lo chiama anche `estrai_documenti.mjs`) dal manuale inglese e da `strumenti/manuale_it.json`. Un blocco cambiato nell'inglese resta in inglese e viene elencato. Prova: `node prove/manuale.mjs` (stessi numeri, stesse azioni, parole di regola, cambio di lingua, arrivo da ogni azione).
- **La mappa da vicino** (telefono dritto) è in `web/mappa.mjs`: `daVicino`, `riposo`, `guarda(tessere, coperto, zoom)`, `faiMini`; chi la muove sono `inquadra`, `segnaTiro`, `versoDiMe` in `web/tavolo.mjs` e `dove` in `web/film.mjs`. La misura del telefono dritto è `DRITTO` in `web/dom.mjs`, uguale a quella di `web/telefono.css`. Prova: `node prove/vista.mjs [gioco]`.
- `web/dado3d.mjs` disegna i dadi, `web/effetti.mjs` gli effetti sulla mappa. `node prove/dadi.mjs` controlla che la faccia in alto sia il numero uscito.
- `prove/guasti.mjs` è una rete cattiva da mettere in mezzo: ritarda, si blocca, cade. `node prove/rete.mjs ws|lungo|lenta [secondi] [seme]` la usa con il filo vero della pagina e il programma ucciso a metà partita; `node prove/finestre.mjs tre tutta guasti` gioca partite intere nel browser. `node prove/schede.mjs` controlla che cosa vede una persona, `node prove/archivio.mjs` i salvataggi rovinati, `node prove/sicurezza.mjs` che cosa può fare chi ha solo il link.
- Le pagine di Matteo si riprendono con lo strumento degli artifact (`read_file`), poi: `node strumenti/estrai_carte.mjs carte.html`, `python3 strumenti/estrai_scenari.py`, `node strumenti/estrai_documenti.mjs CARTELLA`, `node strumenti/correggi_quick.mjs`.

## Giri
| Giro | Stato |
|---|---|
| 0. Basi | fatto |
| 1. Prototipo | fatto, consegnato il 31 dicembre 2026 |
| 2. Tutto il gioco, una prova per ogni regola | fatto, consegnato il 31 dicembre 2026 |
| 3. Fluidità e chiarezza | fatto, consegnato il 31 dicembre 2026 |
| 4. Bellezza | fatto, consegnato il 1 gennaio 2027. Le immagini con l'IA sono state proposte (Higgsfield, 8 immagini, 6 crediti su 6,4) e aspettano la risposta di Matteo; tutto è dipinto dal programma |
| 5. Online che non si rompe | fatto, consegnato il 1 gennaio 2027 |
| 5 bis. Correzioni dalla partita di Matteo (0.5.1) | fatto, consegnato il 1 gennaio 2027 alle 03:33 |
| 6. Bot (0.7.0) | fatto, consegnato il 1 gennaio 2027 |
| 7. Memoria (0.6.0) | fatto, consegnato il 1 gennaio 2027 alle 04:20, chiesto da Matteo prima del giro 6: partite salvate, rivederle, rapporto, numeri e appunti |
| 8. Prova generale (0.8.0) | fatto, consegnato il 1 gennaio 2027 |
| Migliorie dopo il giro 8 (0.9.0): rulebook in italiano, telefono, numeri degli scenari 5 e 11 | fatte il 1 gennaio 2027, approvate da Matteo alle 09:07 ("Ok alle migliorie, a parte con la 1 ovviamente"; la 1 è la partita vera con un amico) |

## Decisioni di Matteo
- Tutti i giri, uno dopo l'altro, senza chiedere fra un giro e l'altro (31 dicembre 2026).
- Il simulatore si corregge nei sei punti dove non seguiva i libri (31 dicembre 2026, 22:07: "Aggiusta il motore, mi fido di te"). Fatto: `rule.libro=1` di base, `rule.libro=0` come prima. Le prove `prove/motore_uguale.mjs` confrontano con il simulatore corretto.
- I sorgenti stanno in questo repository (31 dicembre 2026).
- Nella notte del 1 gennaio 2027, giocando la 0.5.0:
  - Scenario 15: a fine round niente colpo; C1, D2 ed E3 esplorate da tutti e due; "anche nel regolamento scenario mettilo". Fatto nel gioco e nello scenario book (artifact).
  - Bolster prende da tutti e due i mazzi, "con bolster 4 potrei prendere 4 sergenti". Fatto nel motore e nel rulebook (artifact). Prima, il 29 dicembre, aveva deciso il contrario.
  - Scout 2 può tornare sulla tessera di partenza. Fatto nel motore e nel rulebook.
  - Un'unità in rotta colpita di nuovo si sposta, non si elimina. Fatto nel motore e, dalle 08:30, anche nel rulebook (artifact), alla voce "Eliminated".
  - Explore senza Fog of War in mano non fa pescare (08:29).
  - Il bot può sapere gli scarti, la riserva e la somma di mano e mazzo dell'altro, mai come sono divisi (08:27). Era già così: `nascosta` in `motore/api.cpp`, prova `prove/bot.mjs nascosto`.
  - Low Morale e Lost Synapse si offrono da sole.
  - Le carte usate restano sul tavolo fino a fine turno (il motore era già così: è cambiato come si vede).
  - Il simulatore nel Project (`undaunted40k_project/sim40k_bilanciamento/`) segue le stesse regole dalle 04:20 del 1 gennaio. Il bot che prende le reliquie lì è un'opzione in un file a parte, `bot_reliquie.patch`.
- Alle 09:07 del 1 gennaio 2027: sì alle migliorie 2, 3 e 4 proposte con la 0.8.0 (numeri degli scenari 5 e 11, rulebook in italiano, mappe larghe sul telefono). La 1, una partita vera con un amico, la fa lui.
- Alle 10:27 ha chiesto se può ospitare dal suo PC senza un server: sì, è già così.

## Dove si gioca
- Partita contro il bot, da provare subito: artifact `deb5d0f5-803b-42fc-986e-bc58df6e5985` (https://claude.ai/artifact/UW54aUbLWouFZSKTDAxSg4), privato di Matteo. Si aggiorna con `publish_files`, stesso slug. Versione 0.9.0: `1798797762-8778` (la 0.8.0 era `1798790189-dad9`).
- In due: lo zip fatto da `strumenti/impacchetta.py`.

## Non provato
- Il link per internet (`cloudflared`), anche con l'email: da questo ambiente non si può aprire, si prova sul PC di Matteo. Le prove usano un finto `cloudflared` che scrive le stesse righe.
- L'avvio con doppio clic su Windows e su Mac. Su Linux è provato.
- Telefoni veri, Firefox e Safari: le prove usano Chrome, anche per la misura del telefono.
- I suoni all'orecchio: qui si misura solo che escano.

## Le dieci cose più brutte o scomode trovate per la 0.9.0
1. Sul telefono piccolo tenuto di traverso (largo meno di 760 punti) la mappa non si vedeva proprio: valeva la disposizione del telefono dritto.
2. Con le barre del browser, su un iPhone dritto le tessere erano da 40 a 57 punti su quattordici mappe su quindici. Lo schermo alto delle fotografie lo nascondeva.
3. Sul telefono i dadi coprivano mezza mappa, a volte proprio chi era attaccato.
4. Il riquadro dei dadi si abbassava appena lanciati, perché spariva il bottone, e "Colpito!" finiva tagliato in fondo allo schermo.
5. Se la mappa era ingrandita a mano, la mossa dell'altro poteva succedere fuori dallo schermo.
6. Un doppio tocco sulla mappa cambiava lo zoom per sbaglio, mentre si giocava in fretta.
7. Rivedendo una partita su uno schermo corto restavano 115 punti per la mappa.
8. Il rulebook era solo in inglese, e chi cercava "rotta" o "soppressa" non trovava niente.
9. Nei risultati della ricerca i titoli avevano attaccata la nota ("Jump X new", "Order X Lord Commander, Commissars, Guardsmen").
10. I numeri degli scenari 5 e 11 venivano da due giocatori che non davano valore alle reliquie.

Le misurano `vista.mjs`, `telefono.mjs`, `scaffale.mjs misure` e `manuale.mjs`.

## Le dieci cose più brutte o scomode del giro 8
1. Il turno a volte si chiudeva da solo e a volte no, e non si capiva perché: ora lo finisce solo chi gioca.
2. Reposition chiedeva dove andare prima di tirare i dadi: il rulebook dice il contrario.
3. Il bot passava accanto alle reliquie libere senza prenderle, tre volte su quattro.
4. Che cosa fanno Pain, WAAAGH! e Dark Gods non era scritto da nessuna parte, e così i gettoni piccoli sul tavolo.
5. Deciso il primo passo di un'azione, sulla mappa non ne restava traccia.
6. Group Move passava sulle mine e sotto Overwatch senza dirlo, anche quando poteva girarci intorno.
7. Sul telefono gli aiuti coprivano la prima fila della mappa, con sopra le pedine: con le barre del browser, metà fila o più su quattordici mappe su quindici.
8. "Troppo lontana, o la strada passa da tessere non esplorate": non diceva quale delle due, e con Scout era sbagliato.
9. Nella scelta del mazzo si sceglieva fra due varianti senza sapere che cosa fanno.
10. Finita una partita si tornava all'inizio e si rifaceva tutto da capo.

Le misurano `ritmo.mjs`, `regole.mjs`, `bot.mjs`, `segni.mjs`, `strade.mjs`, `telefono.mjs aiuti`, `perche.mjs` e `rivincita.mjs`.

Resta com'è: scenario book, carte e quick sono in inglese, come le pagine; sulle pedine molto piccole il nome non ci sta, c'è quando ci passi sopra.

## Le dieci cose più brutte o scomode del giro 6
1. I livelli di prima erano due nomi per quasi la stessa cosa: il "Facile" perdeva poco più del "Normale", e il "Normale" era già il bot delle prove di bilanciamento. Ora sono quattro e si sentono.
2. Nella partita guidata il bot giocava a caso una mossa su due: chi imparava vedeva mosse senza senso.
3. Delle mosse del bot si leggeva solo la fine ("In D3"), non la carta né l'azione: ora la frase è intera, e con "A passi" si va avanti quando si vuole.
4. Mentre il bot decideva non si capiva se pensava o se il gioco era fermo: tre puntini accanto al nome.
5. La mappa si stringeva e si allargava a ogni aiuto: 146 volte in 135 passi. Ora 3.
6. Le mosse del bot disegnate sulla mappa finivano fuori dalle tessere quando la mappa cambiava grandezza, e coprivano i nomi delle pedine.
7. Il primo aiuto era di quattro righe e ripeteva lo scopo appena letto; sul telefono quello del turno era di cinque.
8. Sul telefono, prima di cominciare, lo scopo non c'era scritto da nessuna parte.
9. "Quale carta ripeti?" copriva mezza mappa per far scegliere una carta sola.
10. Scritte tagliate: "A passi" in Aspetto, "Comman…" sotto le carte usate. E quando il Fate Die si rilancia, l'aiuto nascondeva il perché.

Le misurano adesso `prove/ritmo.mjs` (la 3, la 4 e la 6), `prove/finestre.mjs` (la 5) e `prove/bot.mjs` (la 1).

## Le dieci cose più brutte o scomode del giro 7
1. Rivedendo una partita col telefono di traverso la striscia del tempo era larga zero e la mappa finiva sotto il titolo e sotto i comandi.
2. Nella finestra bassa la carta offerta finiva sotto la mano.
3. Con tante carte nell'ultimo turno le righe sotto le carte uscivano tagliate: ora le carte si stringono, e quando non bastano diventano un elenco ("Deathmarks Attack 2, −1 carta").
4. "Il bot l'avversario non ha più carte unità": la frase era storta nell'elenco, nel rivedere e nella finestra di fine partita.
5. "Comincia Il bot", "1 colline", "4 a 1 reliquie".
6. Sul telefono la X per togliere una partita stava da sola su una riga.
7. I numeri dei round sotto la striscia si toccavano nelle partite lunghe.
8. Premendo avanti tante volte di fila si andava avanti di una mossa sola.
9. Un'animazione rotta fermava il tavolo per sempre: ora il tavolo salta alla posizione giusta.
10. Sul telefono una frase di tre righe copriva la prima riga della mappa.

Le prime, la 3, la 7 e la 10 le misura adesso `prove/scaffale.mjs`: cinque misure di finestra, tre mappe (la più alta, la più larga e lo scenario 15), ventiquattro momenti ciascuna.

## Le dieci cose più brutte o scomode del giro 5
1. Una mossa mandata mentre il collegamento cadeva si perdeva in silenzio: adesso aspetta la conferma e riparte.
2. A ogni ritorno la scelta a metà si cancellava: adesso resta, e quello che è successo intanto si vede succedere.
3. L'avviso "Collegamento caduto" sul PC non si vedeva, per un nome di stile usato due volte. L'ho scoperto guardando le fotografie, non dalle prove; ora la prova misura che sia grande abbastanza.
4. Il programma si salvava una testa sola: un file tagliato a metà perdeva la partita. Ora ci sono tre copie, e bastano anche senza la storia.
5. A partita cominciata il link per l'amico dava "localhost", che a lui non serviva.
6. Chi ospitava non sapeva che dopo un riavvio il link mandato era morto.
7. Il gioco rispondeva a tutta la rete di casa appena aperto, e Windows avrebbe chiesto del firewall: ora solo a questo PC.
8. Con Node 18, che il LEGGIMI diceva buono, non si creavano partite.
9. Un aiuto si rompeva circa una partita su cento e la riga delle istruzioni restava ferma.
10. Con il ripiego a richieste normali, i 25 file dei suoni facevano aspettare le mosse per diversi secondi: ora è un file solo.

Resta com'è: quando si chiude il programma il link per internet cambia sempre (senza un account Cloudflare non si può tenere lo stesso indirizzo).

## Le dieci cose più brutte o scomode del giro 4
1. Le tessere viste da vicino erano a quadretti, e ognuna un mondo a sé: ridipinte come un quadro solo per scenario.
2. I dadi erano disegni che cambiavano numero da fermi: ora sono solidi che rotolano.
3. Un attacco era una linea e una scritta: ora si vede che cosa parte e dove arriva.
4. La casa era un titolo su un fondo vuoto: ora ha una copertina.
5. Le colonne ai lati restavano vuote senza una carta scelta: c'è il suo posto, con l'emblema.
6. Mazzo, scarti, riserva e fuori erano quattro caselle uguali: ora sono pile di carte.
7. Le finestre delle carte finivano sotto la riga degli aiuti: cominciano sotto.
8. Le prime mappe nuove avevano lo zolfo giallo limone, la frattura fucsia e il promethium arcobaleno: smorzati.
9. Con il tavolo scuro i dadi neri si perdevano: più chiari.
10. Fiamme, lanci e fendenti quasi non si sentivano: alzati.

Resta com'è: sul telefono la mappa intera è piccola e i particolari si perdono; si vedono quando si avvicina per scegliere un bersaglio, o con due dita.

## Le dieci cose più brutte o scomode del giro 3
Due persone finte, che potevano solo guardare lo schermo e cliccare, hanno giocato la partita guidata senza manuale. La prima, su PC, si è bloccata al round 6. Dopo le correzioni la seconda, su telefono, ha finito e vinto 21 a 2 al round 8, in 139 click.
1. "Hai ancora carte da giocare, passi lo stesso?" spariva dopo quattro secondi, e "Fine turno" sembrava rotto: ora resta, con due bottoni. Era il blocco della prima prova.
2. Come si vince si capiva tardi: è il primo aiuto, e dice anche quali unità prendono gli obiettivi.
3. Il risultato di un tiro passava e non si ritrovava più: resta scritto sotto l'istruzione.
4. Il bot attaccava senza dire chi e perché: ora si legge, e le sue mosse restano disegnate finché non tocco qualcosa.
5. I punti di fine round salivano in silenzio: ogni obiettivo mostra quanto rende e a chi.
6. La carta alzata copriva le vicine, e passare da una all'altra era una lotta: rifatta la mano.
7. Le spiegazioni restavano sulla mappa dopo un click: spariscono.
8. Sul telefono l'aiuto copriva i bersagli: va in fondo allo schermo mentre si sceglie.
9. Sul telefono la carta da ripetere con Inspire era minuscola e la finestra delle reclute si chiudeva da sola: rifatte.
10. La cronaca era al contrario e alla fine mancava il punteggio: in ordine, aperta in fondo, e il punteggio c'è.

Resta aperto: il bot Facile batte ancora chi comincia (nella partita guidata sbaglia apposta il 40% delle mosse). Si rifà nel giro 6.

## Le dieci cose più brutte o scomode del giro 2
1. Con Order il telefono copriva la mano con la carta del Commissar: ora si sceglie dalla mano.
2. Con tre bottoni la riga dell'istruzione diventava una colonna di sillabe: ora va a capo, e la mappa resta ferma.
3. Sul telefono le percentuali coprivano le pedine: ora sono targhette piccole.
4. Dieci pedine in una tessera non si leggevano: ora c'è la faccia compatta e l'ingrandimento sotto il puntatore.
5. Lo scudo della Copertura spariva sotto le pedine: nelle tessere piene va nell'angolo.
6. Sui portatili bassi carta e scheda erano minuscole: ora la mano sta accanto alla carta.
7. Con il telefono di traverso la carta grande era un francobollo: ora esce dal lato, alta quanto lo schermo.
8. "Pericolo" compariva sulle strade dei propri Portal: ora dice "Portal".
9. La spiegazione dell'azione copriva la mappa e le altre caselle: ora sta sotto la carta.
10. Nel modo scuro i riquadri erano sbiaditi, e dal telefono non si arrivava ai link: corretti.

Resta com'è: con quattro o più carte la mano su PC è a ventaglio, perché passando su una carta la si vede intera nel riquadro grande.

## Controlli del giro 0
- `rules.cpp` 7128 controlli, 0 errori. Serie di riferimento: SM 49, ORK 78, NEC 74, DRU 50, TAU 40, CHA 50, AEL 28, TYR 38, AM 45, Player 1 50,3%.
- Motore con le scelte: 1080 partite tra bot (15 mappe, 72 scontri, seme 5000) identiche a quello del simulatore.
- Carte: 256 carte e 3 schede prese dalla pagina; tutte le 245 carte del motore hanno la loro. Mappe: 2402 controlli, 0 differenze.
