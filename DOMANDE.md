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
14. **Scelte del motore segnate DEFAULT.** Sono 18 righe in `motore/engine.hpp`, le stesse del tuo simulatore: le più visibili sono Explore senza Fog of War in mano (fa solo Scout) e Muster fuori da Vox (non mette pedine).

## Scelte mie sul gioco online
15. **Annulla.** Si torna indietro di una mossa per volta fino all'ultimo lancio, all'ultima pescata o a una scelta dell'avversario.
16. **Fate Die.** Lo clicca ognuno per sé, anche a inizio partita. Finché non lo clicchi, nessuno conosce il risultato.
17. **Dadi degli attacchi su una tessera.** Un click li lancia tutti, uno dopo l'altro.
18. **Obiettivi e regole speciali degli scenari.** Nella casa e sul tavolo li ho scritti in italiano, con le parole di gioco in inglese. Nel pannello dei documenti restano i tuoi testi. Se una frase non ti piace, sono tutte in `comune/scenari_it.mjs`.
19. **Partite interrotte.** Restano salvate e si riprendono, ma non si scaricano: il file contiene le mani. Vuoi un modo per chiuderle d'accordo e scaricarle?
