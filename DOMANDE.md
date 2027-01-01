# Domande per Matteo

Qui ci sono i contrasti trovati nelle fonti e le scelte che ho fatto senza chiederti. Il gioco va avanti con quello che c'è scritto sotto; se una cosa non ti va, dimmelo con il numero.

## Contrasti fra le fonti
1. **Fireblade, Guide.** Sulla carta la Guide vale solo per la sua squadra, nel simulatore per tutte. Online vale la carta.
2. **Big Boss con Command 3.** Il simulatore gli dava ancora il potenziamento con Stratagem, la carta no. Online vale la carta.
3. **Carnifex.** Il quick non diceva che non si può spingere o attirare: corretto con il rulebook.
4. **Attack and defend.** Il rulebook parla ancora di quattro scenari (Capture the flag, Attack and defend, Deathmatch, The beacon) e di edifici senza regole. Lo scenario book ne ha 15 in sei tipi. Online valgono i 15. Vuoi che ti prepari il testo giusto per il rulebook?
5. **"Your entry marker" e bordi colorati.** Lo scenario book spiega i bordi blu e rossi delle tessere esplorate. Al tavolo online ci sono i segnalini veri; i bordi restano solo nelle mappe dei documenti.

## Regole che le fonti non dicono, come le ho lette
6. **Flame.** Chi attacca può spostare il bersaglio in una tessera accanto, esplorata o controllata dal proprietario, oppure lasciarlo lì. Un'unità soppressa che viene spostata si rialza: è la regola di Undaunted e del simulatore, il rulebook non ne parla.
7. **Ride Through e Bodyguards.** Gli attacchi di Ride Through colpiscono l'eroe, non la guardia.
8. **Order.** Le azioni possono andare tutte alla stessa pedina, come al punto 216 del SUMMARY. Il bot ne dà una per pedina.
9. **Command, Relay.** Si pescano sempre tutte le X carte, anche se il testo dice "up to".
10. **Rotta per una mina.** Sposta l'unità chi ha messo la mina.
11. **Varianti nel mazzo iniziale.** Si possono scegliere anche per Commissar, Sentinels e Archon. I generali sono fissi.
12. **Mazzo dell'avversario.** Si può guardare, come dice il rulebook, ma mostro mazzo e mano insieme: con il solo mazzo si capirebbe la mano per differenza.
13. **Fine senza vincitore.** Dopo 150 round la partita si chiude. Non dovrebbe mai succedere.
14. **Letture del tuo simulatore.** Dove il rulebook tace il motore fa così, come nel simulatore (nel codice sono segnate `DEFAULT`):
    - **WAAAGH!:** contano solo gli attacchi contro unità, non quelli contro un Portal da solo. Le azioni Suppress non danno punti.
    - **Synapse e Vox:** un'unità in rotta non li dà. Lo stesso vale per il Commissar che tiene in piedi i Guardsmen e per le Bodyguards.
    - **Fuori da Synapse** un'unità Swarm può sempre rialzarsi o fare Hunker down.
    - **Low Morale** dell'Astra Militarum scatta anche quando sulla mappa non c'è nessun Commissar.
    - **Overwatch in una tessera piena:** chi si ferma lì torna all'ultima tessera prima, come con una mina.
    - **Ingressi:** un'unità in rotta non fa entrare reclute. Le unità Swarm entrano dall'ingresso finché non c'è un sergente. L'eroe dell'Astra Militarum entra anche dove c'è un nemico o su una tessera non esplorata, mai su un obiettivo.
    - **Explore** senza Fog of War in mano è solo uno Scout.
    - **Pain, livello 2:** l'Area Suppress di un sergente conta la distanza dalla tua unità più vicina.
    - **Muster** non mette pedine se la prima è fuori dalla mappa, in rotta o fuori da Vox.
    - **Chaos:** rialzarsi e Hunker down non danno Favor.
15. **Altre letture mie.** Il fumo dura fino al turno successivo di chi l'ha messo. Ride Through non dà punti Pain. Overwatch non scatta se il nemico ci finisce spinto o attirato. La carta offerta per l'iniziativa si perde per ultima.

## Dove il simulatore non seguiva i tuoi testi
16. Provando ogni voce dei due libri ho trovato sei punti. Il 31 dicembre alle 22:07 mi hai detto di correggerli: **fatto**. Il simulatore ora gioca come i libri, con le carte come sono stampate (punti 1 e 2), e le stesse partite escono uguali online. `rule.libro=0` lo riporta com'era. I numeri rifatti sono nel Project, in `claude/BILANCIAMENTO_REGOLE_CORRETTE.md`.
    - I Broadsides e le altre armi pesanti cominciano sulla tessera HW, dove lo scenario la segna.
    - Group Move toglie il Markerlight a ogni pedina che si è mossa.
    - Il Drop Pod non atterra mai su un obiettivo.
    - Control chiude sempre un Portal nemico, anche se la tessera è già tua o ci sono nemici.
    - Niente Despoil su un segnalino che non si può riprendere: le reliquie e lo scenario 3.
    - Quando si conta chi è di più in una tessera, l'unità che entra vale anche lei.

## Scelte mie sul gioco online
17. **Annulla.** Si torna indietro di una mossa per volta fino all'ultimo lancio, all'ultima pescata o a una scelta dell'avversario.
18. **Fate Die.** Lo clicca ognuno per sé, anche a inizio partita. Finché non lo clicchi, nessuno conosce il risultato.
19. **Dadi degli attacchi su una tessera.** Un click li lancia tutti, uno dopo l'altro.
20. **Obiettivi e regole speciali degli scenari.** Nella casa e sul tavolo li ho scritti in italiano, con le parole di gioco in inglese. Nel pannello dei documenti restano i tuoi testi. Se una frase non ti piace, sono tutte in `comune/scenari_it.mjs`.
21. **Partite interrotte.** Restano salvate e si riprendono, ma non si scaricano: il file contiene le mani. Vuoi un modo per chiuderle d'accordo e scaricarle?
22. **Il modulo di fine sessione** lo trova anche chi guarda. Ognuno rivede solo le sue risposte; tutte insieme stanno nel file della partita e in fondo al racconto.
23. **Chi può creare partite.** Solo chi usa il PC che ospita, o la sua rete di casa quando l'ha aperta. Chi ha il link per internet gioca in quelle che ci sono.
24. **Una mossa cliccata mentre il collegamento è giù** parte quando torna, se torna entro un minuto. Dopo un minuto si sceglie di nuovo.
25. **Il programma si apre agli altri solo quando lo chiedi tu**, ogni volta che lo avvii. Se preferisci che la rete di casa sia sempre aperta, lo cambio.
26. **Regole della notte del 1 gennaio.** Le ho applicate così, dimmi se qualcosa non torna:
    - **Scenario 15:** via il colpo, ma la stella a fine round resta: con 5 vince il Player 2. Ho tolto i cannoni anche dalla frase della storia.
    - **Bolster con la lettera di squadra** prende anche il sergente di quella squadra. **Support** prende ancora solo Troop.
    - **Un'unità in piedi** che non ha più carte da nessuna parte, riserva compresa, esce ancora dal gioco, come dice "Eliminated". Solo chi è già in rotta si sposta e basta. **Deciso il 1 gennaio:** la frase è nel rulebook, alla voce "Eliminated".
    - **Explore** pesca una carta solo se togli una Fog of War dalla mano. **Deciso il 1 gennaio:** resta così, senza Fog of War niente carta.
    - **La carta offerta** va negli scarti a fine round, le altre usate a fine turno: è quello che dice il rulebook.
27. **Command che non partiva.** L'unico caso che ho trovato è quello con il mazzo Troop e i suoi scarti vuoti: la carta si consumava senza dire niente. Ora non si può giocare a vuoto. Se ti ricapita in un altro caso mi serve la partita scaricata.
28. **Partite salvate.** Si rivedono solo quelle finite, con le due mani scoperte; per quelle a metà resta la domanda 21. Una partita tolta dall'elenco finisce nella cartella `partite/tolte`; nella pagina contro il bot invece si cancella.
29. **Dove restano le partite della pagina contro il bot:** nel browser e nello spazio privato della pagina sul tuo account Claude. Se un giorno condividi la pagina, ognuno vede solo le sue.
30. **Numeri.** La pagina mette insieme tutte le partite finite sul tuo PC. Sono da leggere: il bilanciamento resta quello del simulatore.
31. **I livelli del bot.** Il bot del simulatore adesso si chiama Difficile, e Normale è più debole: contro Difficile vince circa tre volte su dieci. Se hai giocato contro "Normale" fino alla 0.6.0, avevi davanti quello del simulatore. Se i livelli ti sembrano troppo facili o troppo duri li sposto: sono due numeri.
32. **Reposition.** Il rulebook dice: prima un'azione di combattimento, poi un movimento. Quindi adesso scegli il bersaglio, lanci i dadi, e solo dopo decidi dove andare, sapendo com'è finita. Fino alla 0.7.0 sceglievi tutto prima del lancio. I bot decidono ancora prima, come nel simulatore.
33. **Il turno lo finisci sempre tu.** Prima, quando non c'era più niente da giocare né da annullare, dopo un secondo passava da solo: succedeva a volte sì e a volte no, e non si capiva perché.
34. **Il bot e le reliquie.** Il bot del simulatore lasciava lì le reliquie libere tre volte su quattro, anche stando sopra. Nel gioco online dalla 0.8.0 le prende. Dopo il tuo sì ho rifatto i numeri degli scenari 5 e 11 con quel bot, 7.200 partite per scenario e per bot: il posto non conta (Player 1 al 50% e al 51%); lo scenario 11 è più equilibrato di prima, da 41% a 58%; sul 5 i **T'au restano al 27,5%** e gli Orks al 38%, quindi lì non era colpa del bot. Carte e mazzi non li ho toccati. Tutto in `claude/BILANCIAMENTO_SCENARI_5_E_11.md` nel Project.
35. **La rivincita** fra due persone la apre solo chi ospita, perché le partite si creano solo lì. L'amico la può chiedere.
36. **Le frasi che dicono come gioca ogni fazione,** sotto i nove bottoni, le ho scritte io partendo dalle regole. Sono in `web/casa.mjs`, alla voce `COME`.
37. **Scegliere la strada.** Il primo click è sempre la tessera d'arrivo. Se le strade cambiano qualcosa (tessere nuove da esplorare, mine, Overwatch, Portal) si clicca anche una tessera da cui passare; se valgono uguale il gioco ne prende una senza chiedere. Trascinando la pedina invece la strada la decidi tu tessera per tessera, e passa proprio da lì.
38. **Group Move e i pericoli.** Prima di muovere si legge dove ci sono mine o Overwatch, come per le altre azioni, e se c'è una strada sicura prende quella. Il rulebook non dice che la strada la sceglie il gioco: se vuoi passare apposta su una mina, trascini la pedina.
39. **Il rulebook in italiano** l'ho tradotto io, blocco per blocco (`strumenti/manuale_it.json`, una riga per blocco: inglese, italiano). Resta in inglese tutto quello che è scritto sulle carte. Per il resto ho usato queste parole: pedina (counter), tessera (tile), riserva (supply), scarti (discard pile), mazzo (deck), soppressa (suppressed), in rotta (routed), esplorata (scouted), tessera di schieramento (deployment tile), obiettivo (objective), squadra (squad), Copertura (Cover), Difesa (Defense), comandanti (leaders), branchi (broods), ranghi (ranks), scudo (guard). Se una non ti piace dimmela e la cambio dappertutto. Il tuo rulebook in inglese non l'ho toccato, e se i due dicono cose diverse vale quello. Quando lo cambi, i blocchi nuovi restano in inglese finché non li traduco, e una prova li elenca.
40. **La mappa da vicino sul telefono.** Parte da sola dove da intera le tessere starebbero sotto i 60 punti; altrimenti c'è il bottone. Vale l'ultima scelta che hai fatto, su tutte le mappe. Durante il turno dell'altro la mappa va dove gioca lui: se preferisci che stia ferma, tocca la mappina e la vedi intera.
