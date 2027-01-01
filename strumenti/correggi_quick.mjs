// Il quick e' del 30 dicembre: qui prende le regole del rulebook e dello scenario book del 31. Ogni correzione resta segnata nel testo e in un elenco.
export function correggi(q, segna, corr) {
  const err = t => { throw new Error('quick, non trovo: ' + t); };
  // dentro una fazione: aggiunge una voce in fondo, o cambia il testo di una voce
  const fazione = nome => { const a = q.indexOf(`<h3>${nome}</h3>`); if (a < 0) err(nome); const z = q.indexOf('</dl>', a); return [a, z]; };
  const voce = (f, t, testo, che) => { const [, z] = fazione(f); q = q.slice(0, z) + `<div class="corr"><dt>${t}</dt><dd>${testo}</dd></div>` + q.slice(z); corr.push(`${f}: ${che}`); };
  const aggiungi = (f, t, testo, che) => { const [a, z] = fazione(f), i = q.indexOf(`<dt>${t}</dt><dd>`, a); if (i < 0 || i > z) err(f + ' ' + t); const j = q.indexOf('</dd>', i); q = q.slice(0, j) + ' ' + segna(testo) + q.slice(j); corr.push(`${f}: ${che}`); };
  const dopoVoce = (h, testo, che) => { const i = q.indexOf(h); if (i < 0) err(h); const j = q.indexOf('</p>', i); q = q.slice(0, j) + ' ' + segna(testo) + q.slice(j); corr.push(che); };
  dopoVoce('>Jump ', 'It may fly over an impassable tile: that counts as one tile, and the unit cannot land there.', 'Jump: può passare sopra le tessere non attraversabili.');
  dopoVoce('<h3>Tiles</h3>', 'An impassable tile is marked by the scenario: no unit enters it, stops on it, or is pushed, pulled or routed onto it. It counts 1 of distance.', 'Tessere non attraversabili: mancavano.');
  dopoVoce('<h3>Eliminated</h3>', 'A unit that is already routed is only moved again.', 'Eliminated: un’unità già in rotta colpita di nuovo si sposta e basta.');
  dopoVoce('<h3>Two decks</h3>', 'Bolster takes cards of either deck, in any mix; Support only Troop cards. Lost Synapse and Low Morale have initiative 0 and must be bid when in hand.', 'Two decks: come si reclutano le carte Leader, e le carte Lost Synapse e Low Morale.');
  { const i = q.indexOf('<h3>Bodyguards</h3>'); if (i < 0) err('Bodyguards'); q = q.slice(0, i) + `<div class="corr"><h3>Flying</h3><p>When an action moves the unit, it may pass over impassable tiles, but not stop there. Each one counts as one tile of the move and does not need to be scouted. A push, a pull or a rout never moves it onto one.</p><p>Assault Marines, Commander, Crisis Battlesuits, Daemon Prince, Reavers, Scourges, Stormboyz, Wraiths, Zoanthrope.</p></div>` + q.slice(i); corr.push('Flying: mancava, con l’elenco delle unità.'); }
  aggiungi('Orks', 'Recruits enter', 'With Command 1 on the WAAAGH! card, also in a tile with any of your Control units.', 'le reclute pescate con Command 1 della scheda WAAAGH! possono entrare da un’unità Control.');
  voce('Orks', 'Flying', 'Stormboyz.', 'Stormboyz hanno Flying.');
  aggiungi('Necrons', 'Wraiths, Flayed Ones', 'The Wraiths have Flying.', 'i Wraiths hanno Flying.');
  voce('Necrons', 'Defense with Warp', '7 for the Lychguard and 6 for the Wraiths, until your next turn.', 'la Difesa con Warp di Lychguard (7) e Wraiths (6).');
  aggiungi('Drukhari', 'Assault Portals', 'The Haemonculus uses a tile with one of your Control units. For the move of a Reposition, and only for that, tiles with a Portal are adjacent.', 'gli Assault Portal valgono come adiacenti per il movimento di Reposition; da dove li apre l’Haemonculus.');
  voce('Drukhari', 'Despoil', 'Reavers. On an objective the enemy controls, flip their marker to its scouted side; elsewhere remove their marker. An enemy unit there stops you, unless routed or Fallen. When a marker is removed, the enemy returns 1 Fog of War card from their deck to their supply.', 'Despoil dei Reavers: mancava.');
  voce('Drukhari', 'Flying', 'Reavers and Scourges.', 'Reavers e Scourges hanno Flying.');
  aggiungi('Aeldari', 'Portal', 'The Wayseer uses a tile with one of your Control units, and with Portal X does it up to X times.', 'il Portal X della Wayseer.');
  aggiungi('Tyranids', 'Leaders', 'Synaptic Surge, with Warp: each sergeant, and each Troop counter of its squad in its tile, may move 1; a suppressed one stands up instead. Every Troop unit counts as in Synapse this round.', 'Synaptic Surge: mancava.');
  voce('Tyranids', 'Lost Synapse', 'Shuffle it into the Troop deck as soon as you have no Warriors, Zoanthrope, Lictor or Hive Tyrant counter on the board that is not routed. If one is back when you draw it, remove it and draw another card.', 'Lost Synapse: mancava.');
  voce('Tyranids', 'Units', 'The Carnifex is never suppressed, pushed or pulled. The Hive Guard needs Synapse. The Zoanthrope has Flying.', 'Carnifex, Hive Guard e Zoanthrope.');
  voce('Astra Militarum', 'Low Morale', 'Shuffle it into the Leader deck as soon as you have no Commissar counter on the board that is not routed. If one is back when you draw it, remove it and draw another card.', 'Low Morale: mancava.');
  voce('Space Marines', 'Flying', 'Assault Marines.', 'Assault Marines hanno Flying.');
  voce('T’au Empire', 'Flying', 'Commander and Crisis Battlesuits.', 'Commander e Crisis Battlesuits hanno Flying.');
  aggiungi('Chaos', 'Never suppressed', 'The Daemon Prince has Flying.', 'il Daemon Prince ha Flying.');
  return q; }
