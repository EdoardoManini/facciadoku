# Sudoku con facce

Il sudoku classico, con le facce di nove amici al posto dei numeri da 1 a 9.

Si gioca qui: https://edoardomanini.github.io/sudoku-con-facce/

- Schemi casuali, sempre con una sola soluzione, in tre livelli: facile, medio, difficile
- La faccia sbagliata viene segnalata subito
- Appunti con mini-facce e tasto Annulla
- La partita in corso resta salvata sul dispositivo

## Cambiare una foto

Sostituisci il file nella cartella `facce` con una foto quadrata (400 × 400 pixel) che abbia lo stesso nome, da `1.jpg` a `9.jpg`.

## Aggiornare il sito

Il sito è pubblicato con GitHub Pages dal ramo `main`: ogni modifica caricata qui compare online dopo un paio di minuti.

## Provarlo sul computer

Apri `index.html` con un browser: non c'è niente da installare.

Da tastiera: frecce per muoversi, `1`-`9` per le facce, `Canc` per cancellare, `A` per gli appunti, `Ctrl+Z` per annullare.

## File

| File | Contenuto |
| --- | --- |
| `index.html`, `style.css` | pagina e aspetto |
| `app.js` | gioco: mosse, appunti, annulla, salvataggio |
| `sudoku.js` | generatore di schemi |
| `facce.js` | elenco delle 9 facce |
| `font/` | caratteri Bagel Fat One e Figtree (licenza SIL Open Font License) |
