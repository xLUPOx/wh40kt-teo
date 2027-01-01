# Novità

## 0.9.1, 1 gennaio 2027
- **Le reliquie prese si riconoscono.** Con Control una stella gialla vola nel conteggio di chi la prende. Sulla tessera, al posto della stella grande, c'è il suo simbolo con una stellina sopra, e la tessera ha il bordo del suo colore. Prima la stella restava uguale e cambiava solo il segnalino nell'angolo.

## 0.9.0, 1 gennaio 2027: le migliorie dopo la prova generale
Approvate da te alle 09:07.

**Il rulebook in italiano.** Nel pannello Regole c'è il tuo rulebook tradotto, con il tasto per tornare all'inglese. Le parole delle carte restano in inglese (Bolster, Routed, Synapse). Cambiando lingua resti alla stessa riga, la scelta è ricordata, la ricerca trova le parole di tutte e due, e il "?" di un'azione apre la sua voce nella lingua che usi. Se i due testi non vanno d'accordo vale l'inglese, che è il tuo.

**Il telefono dritto.**
- **Le mappe larghe si guardano da vicino.** Sulle cinque più larghe le tessere passano da 52 punti a 78 o più, e la mappa si sposta da sola dove succede qualcosa: la mossa dell'altro, chi spara a chi, i bersagli che puoi scegliere.
- **Una mappina in basso** dice che pezzo stai guardando, dove sono le pedine e di chi sono le tessere. Toccandola vedi tutta la mappa; il bottone "Da vicino" ti riporta indietro. La scelta è ricordata.
- **Anche sugli schermi corti,** come un iPhone con le barre del browser: lì le tessere erano da 40 a 57 punti su quattordici mappe su quindici, adesso 74.
- **I dadi stanno sopra la tua mano,** che in quel momento non serve, e la mappa resta libera. Prima la coprivano.
- **Rivedendo una partita** su uno schermo corto la mappa ha il doppio dello spazio.

**Il telefono piccolo tenuto di traverso** (largo meno di 760 punti, come un iPhone SE) non mostrava la mappa: adesso sì.

**I numeri degli scenari 5 e 11** sono rifatti con un bot che prende le reliquie: 28.800 partite. Il racconto è nel Project, in `claude/BILANCIAMENTO_SCENARI_5_E_11.md`.

## 0.8.0, 1 gennaio 2027: la prova generale (giro 8)
Ho giocato partite intere su tutte e quindici le mappe, da ogni posto, e ne ho fatte giocare altre a un altro agente che non conosceva il gioco e poteva solo guardare lo schermo e cliccare. Questo è quello che dava fastidio, corretto.

Giocare:
- **Reposition in due tempi,** come sul tavolo: prima il tiro, poi guardi com'è andata e scegli dove spostarti, o se restare lì.
- **Il turno lo finisci solo tu.** Prima si chiudeva da solo quando non restava niente da fare.
- **Quello che hai deciso resta sulla mappa:** se l'azione ha due passi vedi la pedina trasparente dove andrà, e i bersagli già scelti. Mentre i dadi aspettano il tuo click una freccia dice chi colpisce chi.
- **Che cosa ha fatto la tua azione** si legge sempre, anche senza dadi: "ha −1 Difesa in questo turno", "ha messo 1 Fog of War nei suoi scarti".
- **Trascina la pedina** lungo le tessere, in ordine, e lasciala dove deve arrivare: passa proprio da lì. I click restano: clicchi l'arrivo, e solo se le strade sono diverse anche una tessera da cui passare.
- **Group Move** dice i pericoli prima, come gli altri movimenti, e gira intorno alle mine se può. Se ogni strada ne ha uno, la scegli tu. Prima prendeva la più corta senza dire niente.
- **La rivincita:** a fine partita un click e si ricomincia, con gli stessi lati o scambiati. Con un amico non serve un link nuovo: al tavolo nuovo ci arriva da solo, e la rivincita la può chiedere anche lui.
- **Il bot prende le reliquie e gli obiettivi liberi.** Prima ci passava accanto senza raccoglierli. Vale solo nel gioco: il simulatore del bilanciamento non l'ho toccato.

Capire:
- **Pain, WAAAGH! e Dark Gods** aprono una scheda grande: ogni abilità è spiegata, con il costo e perché adesso non si può usare.
- **Ogni segno sul tavolo si spiega:** passaci sopra, o tieni premuto sul telefono. Vale per i gettoni, le pile, i simboli sulle tessere, il Fate Die, i bonus del turno.
- **Nella scelta del mazzo** ogni azione della carta è spiegata accanto, e fra due varianti leggi che cosa cambia.
- **Sulla pagina iniziale** ogni fazione ha una riga che dice come gioca.
- **Le legende di scenario book e rulebook** sono complete, con i simboli disegnati, e la ricerca trova anche quelle voci.
- **Le frasi** che si capivano male sono riscritte: Group Move, lo scudo delle Bodyguards, le carte pescate tutte insieme.
- **Se in una tessera non ci arrivi** leggi il motivo vero: quanto è lontana, che non l'hai esplorata, che è piena, o che da lì non c'è nessuno da colpire.
- **"Nell'ultimo turno"** dice quali azioni venivano da Inspire o da Order.

Vedere:
- **La mappa sta ferma:** il posto per gli aiuti c'è dal principio, e non si stringe né si allarga più.
- **Le percentuali** stanno sotto le pedine e non le coprono.
- **Le carte usate** si leggono tutte anche quando sono tante.
- **Sul telefono:** gli aiuti arrivano dall'alto come un avviso e non coprono più la mappa, la spiegazione sta sopra il dito, i bersagli vicini si toccano tutti, la mappa intera sta in basso e i dadi sopra.
- **Esc** chiude pile, schede e carte grandi.
- **Il modulo di fine partita** ha due uscite chiare, "Salva ed esci" ed "Esci senza rispondere". Nel rapporto le reliquie si contano da sole.

Deciso da te il 1 gennaio:
- **Rulebook, voce "Eliminated":** un'unità già in rotta colpita di nuovo si sposta e basta. È anche nel quick corretto.
- **Explore** resta com'è: senza Fog of War in mano non si pesca.
- **Il bot** conosce i tuoi scarti, la tua riserva e la somma di mano e mazzo, mai come sono divisi. Era già così: l'ho riprovato su 10.406 scelte.

## 0.7.0, 1 gennaio 2027: il bot (giro 6)
- **Quattro livelli che si sentono.** Ognuno vince da sette a otto volte su dieci contro quello sotto:
  - Facile: gioca le carte come gli capitano e spesso non sceglie l'azione migliore;
  - Normale: usa bene ogni carta, ma non mette insieme un piano;
  - Difficile: programma tutto il turno. È il bot delle prove di bilanciamento, quello che fino alla 0.6.0 si chiamava Normale;
  - Molto difficile: prova le sue mosse contro tante mani che potresti avere. Batte Difficile circa sei volte su dieci.
- **Ritmo del bot,** in Aspetto: Svelto, Normale, Calmo, oppure A passi: ogni sua mossa aspetta un tuo click. Mentre decide vedi tre puntini accanto al suo nome, e leggi per intero che cosa ha appena fatto.
- **Non guarda la tua mano.** Ho rifatto 11.000 sue scelte cambiando tutto quello che non dovrebbe vedere (la tua mano, il tuo mazzo, la carta che offri, i dadi che verranno): sceglie sempre la stessa cosa.
- **La partita guidata** è contro il bot Facile vero, che non gioca più a caso, e parte da mani con cui vince anche chi comincia.
- **Il consiglio** resta quello del bot Difficile, a qualunque livello giochi.
- **La mappa sta ferma:** prima si stringeva e si allargava ogni volta che un aiuto compariva o spariva. Adesso il posto per gli aiuti resta, e la mappa torna grande quando gli aiuti sono finiti.
- **Le mosse del bot disegnate sulla mappa** restano nelle tessere giuste anche se cambia la finestra, e passano sotto le pedine.
- **Aiuti più corti,** e uno nuovo per il faro. Sul telefono, prima di cominciare, adesso si legge che cosa devi fare per vincere.
- **"Quale carta ripeti?"** è largo quanto le carte che ci sono, così la mappa si vede ancora.
- Una partita cominciata prima continua col bot di prima.
- Il livello si legge nell'elenco delle partite, nel rapporto e nei Numeri, con quante ne hai vinte contro ognuno.

## 0.6.0, 1 gennaio 2027: le partite salvate
- **Partite salvate,** in cima alla casa: l'elenco di tutte le partite, con chi giocava, com'è finita, quando e quanto è durata. Quelle a metà si riprendono da lì.
- **Rivedere una partita finita:** è lo stesso tavolo, con le due mani scoperte. Avanti e indietro una mossa alla volta, oppure scorre da sola a velocità 1, 2 o 4. Le mosse annullate non ci sono.
- **La striscia sotto la mappa** è tutta la partita: sopra le mosse del Player 1, sotto quelle del Player 2, a tutta altezza le offerte. Si clicca un punto e il tavolo va lì.
- **La cronaca** si legge per mosse, con com'è finita ognuna. Anche da lì si salta.
- **Alla fine della partita** c'è il bottone Rivedi la partita. Vale anche per l'amico e per chi guardava.
- **Apri un file:** rivede una partita scaricata prima, anche quelle delle versioni vecchie.
- **Il rapporto di una partita:** iniziativa, carte giocate, tiri a segno e quanti ce n'erano da aspettarsi, carte tolte, tessere, reclute. Poi l'andamento round per round, le carte più giocate e gli appunti di chi c'era.
- **Numeri,** la terza pagina della casa: tutte le partite finite insieme, per fazione e per scenario, e gli appunti dei moduli raccolti per domanda. Si possono guardare solo quelle fra persone o solo quelle contro il bot.
- **Nella pagina contro il bot** le partite si salvano nel browser e nello spazio privato del tuo account Claude: le ritrovi anche dal telefono. Prima restava solo l'ultima.
- Una partita tolta dall'elenco, nel programma, finisce nella cartella `partite/tolte` e non si cancella.

## 0.5.1, 1 gennaio 2027: le correzioni dalla tua partita
Regole cambiate o corrette da te, nel gioco e nelle tue pagine:
- **The high ground (15):** a fine round non c'è più il colpo. Se il Player 1 controlla meno di 2 colline il Player 2 prende una stella, e con 5 vince. C1, D2 ed E3 partono esplorate da tutti e due.
- **Bolster prende carte di tutti e due i mazzi,** Troop e Leader, come vuoi: con Bolster 4 anche quattro sergenti. Con la lettera di squadra anche il sergente di quella squadra. Support prende solo Troop, come prima.
- **Scout va e torna:** con Scout 2 puoi esplorare la tessera accanto e tornare da dove eri partito.
- **Un'unità in rotta colpita di nuovo si sposta e basta,** anche se non ha più carte da nessuna parte.

Il gioco:
- **Scelta iniziale rifatta:** si vede la mappa vera con le pedine dove compaiono. Se un'unità può comparire in due tessere, la clicchi sulla mappa. Passando su una carta la vedi grande. Lo stesso vale nelle finestre della riserva e delle pile.
- **Le carte usate restano sul tavolo** fino a fine turno: si abbassano sotto la mano, spente, con scritto che cosa hanno fatto, e solo quando finisci il turno volano negli scarti. Quella offerta ci va a fine round. Se il mazzo finisce vedi gli scarti tornare nel mazzo e leggi che le carte in gioco restano fuori. La regola era già così nel motore: cambia quello che si vede.
- **Scout con più strade:** passando sulla tessera le vedi tutte, con quante Fog of War costa ognuna. Poi clicchi da dove passare.
- **Breach, Charge e Push Charge:** sulla mappa c'è scritto quali tessere non hai esplorato. Se clicchi un bersaglio che non si può colpire, leggi perché.
- **Le reliquie sono le stelle gialle** dello scenario book, non più bandierine, anche nelle frasi. Ricontrollate tutte le quindici mappe.
- **Overwatch si vede:** segnalino grande e tessera tratteggiata nel colore di chi la tiene sotto tiro.
- **Low Morale e Lost Synapse** si offrono da sole.
- **Command e Relay** non si possono più giocare a vuoto: se il mazzo e gli scarti sono vuoti lo dicono. Se peschi meno carte del previsto, leggi perché.
- **Recon ed Explore** dicono che cosa fanno: la Fog of War che togli vola fuori dal gioco, e se non ne hai in mano leggi che Explore è solo uno Scout.
- **I numeri degli obiettivi** sulle bandierine sono più grandi.
- **Il bot** non spreca più colpi su un'unità in rotta che non ha più carte da perdere.
- **Gli aiuti** non coprono più la fila alta della mappa.

## 0.5.0, 1 gennaio 2027: online che non si rompe (giro 5)
- **Il collegamento cade e torna da solo.** La scelta a metà resta com'era. Una mossa cliccata mentre la rete è giù parte quando torna, una volta sola. Quello che l'altro ha fatto intanto lo vedi succedere.
- **Il programma chiuso o morto a metà partita** riparte dall'ultima mossa vista da chiunque: prima si salva, poi si manda. Anche con i file tagliati, vuoti o spariti la partita si riprende dalla copia di prima.
- **Se il link per internet cambia**, chi ospita lo legge sul tavolo e lo rimanda con un click. I link stanno anche nel menu, a partita cominciata.
- **Il gioco si apre agli altri solo quando lo chiedi tu**: a internet, alla rete di casa, o a un'altra finestra dello stesso PC. All'inizio lo vede solo il tuo PC e il firewall non chiede niente. Da internet non si creano partite e non si comanda il programma.
- **Facoltativo: fai entrare solo un'email.** Cloudflare chiede un codice a chi apre il link.
- **Messaggi più chiari:** "Mando la mossa" con la rete lenta; che cosa fare se il collegamento non torna; "Bruno non è collegato" mentre tocca a lui; il tuo posto aperto in due schede; il disco che non salva.
- **Il modulo di fine sessione** aspetta di essere arrivato prima di lasciare il tavolo.
- **Il programma aperto due volte** sulla stessa cartella porta alla partita già aperta. Dentro lo zip non estratto dice che cosa fare.
- **Con Node.js 18** non si creavano partite: corretto. Provato con la 18, la 20, la 22 e la 24.
- **Corretto:** un aiuto che si rompeva quando un'unità che controlla era fuori dalla mappa; la frase sotto la carta che usciva dalla colonna; la carta che si apriva da sola nelle finestre strette; la durata della partita, che contava anche l'attesa dell'amico.
- **Sul telefono** chi è invitato vede subito la scelta della fazione, e la mappa sotto.
- I suoni arrivano tutti insieme, così con la rete lenta non fanno aspettare le mosse.

## 0.4.0, 1 gennaio 2027: bellezza (giro 4)
- **Le quindici mappe sono ridipinte da capo.** Ogni scenario è un quadro solo, tagliato in tessere: strade, canali e fratture passano da una tessera all'altra. Il luogo è quello del tuo scenario book: la via dei pellegrini fra i due reliquiari, la stazione nella neve, il solco del lander nella cenere, la colonna nella gola di zolfo, la frattura nella piazza delle nove campane.
- **Più Copertura, più rovine:** 0 campo aperto, 1 muretti, sacchi e carcasse, 2 case sfondate, 3 fortezze. Colline e tessere chiuse si riconoscono da lontano.
- **Dadi veri:** solidi neri a dieci facce che rotolano, rimbalzano e si fermano sul numero uscito. Anche il Fate Die.
- **Effetti sulla mappa:** colpi, granate, fiamme, fendenti, fumo, polvere. Cambiano con l'azione, e ogni fazione spara a modo suo.
- **La casa ha una copertina** dipinta, con le pedine delle due fazioni scelte.
- **Il tavolo:** il mazzo è un mazzo, con il suo spessore e il colore della fazione; quando nessuna carta è scelta resta segnato il suo posto.
- **Suoni nuovi** per raffiche, granate, fiamme e spade.
- **Corretto:** la seconda Charge del WAAAGH! non si poteva giocare, perché la pagina aspettava un click su una casella che non c'era.

## 0.3.0, 31 dicembre 2026: fluidità e chiarezza (giro 3)
Due persone finte che non conoscevano le regole hanno provato il gioco solo guardando lo schermo, una dal PC e una dal telefono. Quasi tutto quello che segue viene da lì.
- **Partita guidata:** un bottone in cima alla casa. Si gioca subito contro un bot che sbaglia spesso, con mani d'inizio scelte, e un aiuto spiega ogni cosa la prima volta che serve, a cominciare da come si vince.
- **Consiglio:** contro il bot, la lampadina dice che cosa giocherebbe lui al tuo posto, perché, e lo fa per te se vuoi. Non guarda le carte del nemico.
- **Che cosa è appena successo:** sotto la riga di che cosa fare resta scritto l'ultimo tiro, che cosa ha combinato l'altro nel suo turno, chi comincia e perché. Quando perdi una carta leggi chi ti ha colpito e con quali dadi.
- **Il turno dell'altro si rilegge:** sotto ogni carta che ha giocato c'è l'azione e com'è andata; passandoci sopra la mossa si ridisegna sulla mappa.
- **Fine del round:** ogni obiettivo mostra quanto ha reso e a chi, poi salgono i punti.
- **Meno clic e meno attese:** le pescate sono tre volte più veloci, si può scegliere la carta dopo mentre la pedina si muove, il turno senza altre mosse finisce da solo, la strada si sceglie toccando la tessera da cui passare.
- **La mano:** carte più grandi, e si passa da una all'altra senza che quella alzata copra le vicine. Sul telefono quattro carte ci stanno intere.
- **"Hai ancora 4 carte da giocare. Passi lo stesso?"** resta finché non rispondi.
- **Il "?"** accanto alla riga spiega l'azione scelta in italiano, e da lì si va alla voce del rulebook.
- **Sul telefono:** l'aiuto si sposta in fondo mentre scegli il bersaglio, la mappa si avvicina ai bersagli, quando sono fitti ci sono anche i bottoni con il nome, e tenendo premuta un'azione leggi che cosa fa.
- **Inspire e simili:** la carta da ripetere si sceglie in una finestra, a grandezza leggibile.
- **Suoni:** carte, dadi e pedine sono registrazioni di Kenney (CC0), il resto è fatto dal programma. Si spengono o si abbassano da Aspetto.
- **Alla fine** la finestra dice anche il punteggio.
- **Una partita senza preparazione non si riprendeva** dopo aver chiuso il programma: corretto.
- **Il motore è quello del simulatore corretto:** le stesse partite, mossa per mossa.

## 0.2.0, 31 dicembre 2026: tutto il gioco (giro 2)
- **Nove fazioni e quindici scenari provati uno per uno:** 209 regole del rulebook e dello scenario book hanno la loro prova automatica.
- **Sei regole corrette** dove il simulatore non seguiva i libri (l'elenco è in `DOMANDE.md`, punto 16).
- **Order:** scegli la carta dei Guardsmen dalla mano, una per ogni azione, anche dal telefono.
- **Tessere affollate:** con dieci pedine ognuna mostra disegno, Difesa e squadra; sotto il puntatore si ingrandisce e torna il nome. Lo scudo della Copertura si sposta nell'angolo.
- **Promemoria sulle pedine:** Fighting Juice, Difesa cambiata, dado in più. Il fumo si legge meglio.
- **La mappa non si sposta più** quando cambia l'istruzione, e la spiegazione di un'azione sta sotto la carta.
- **Portatili con lo schermo basso e telefoni di traverso** hanno la loro disposizione, con la carta grande leggibile.
- **Il modulo di fine sessione** c'è anche per chi guarda, e le risposte finiscono in fondo al racconto.
- **"Lascia"** funziona anche a metà di un'azione in sospeso.

## 0.1.0, 31 dicembre 2026: prototipo (giri 0 e 1)
- **Partita completa** in due dal browser, contro il bot, o da spettatore. Nove fazioni e quindici scenari; Space Marines e Necrons sugli scenari 1, 2 e 4 sono quelli giocati di più.
- **Tavolo** con le tue carte identiche al pixel, tessere dipinte, pedine e segnalini nello stile di Undaunted, dadi che si lanciano al click.
- **Percorso intero:** creare, scegliere la mappa, mandare il link, scegliere la fazione e le varianti, giocare, uscire, modulo, scaricare partita e racconto.
- **Regole, scenari, carte e quick** in un pannello con la ricerca. Il quick è corretto in 21 punti.
- **Tre aspetti:** chiaro, scuro, colori facili da distinguere. PC e telefono.
- **Obiettivi in italiano** nella casa e sul tavolo; lo scenario book resta com'è nei documenti.
- **Salvataggio** a ogni passo: si riprende dopo una caduta di rete o dopo aver chiuso il programma.
