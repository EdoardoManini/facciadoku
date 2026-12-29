// Motore del sudoku: crea schemi casuali con una sola soluzione.
// Una griglia è un array di 81 numeri: 0 = vuota, 1..9 = faccia.
const Sudoku = (() => {
  // Per ogni casella, le 20 caselle della stessa riga, colonna o riquadro.
  const VICINE = Array.from({ length: 81 }, (_, i) => {
    const r = Math.floor(i / 9), c = i % 9;
    const lista = [];
    for (let j = 0; j < 81; j++) {
      const r2 = Math.floor(j / 9), c2 = j % 9;
      const stessoRiquadro =
        Math.floor(r / 3) === Math.floor(r2 / 3) && Math.floor(c / 3) === Math.floor(c2 / 3);
      if (j !== i && (r === r2 || c === c2 || stessoRiquadro)) lista.push(j);
    }
    return lista;
  });

  // Le 27 zone: 9 righe, 9 colonne, 9 riquadri.
  const ZONE = [];
  for (let k = 0; k < 9; k++) {
    const riga = [], colonna = [], riquadro = [];
    for (let m = 0; m < 9; m++) {
      riga.push(k * 9 + m);
      colonna.push(m * 9 + k);
      riquadro.push((Math.floor(k / 3) * 3 + Math.floor(m / 3)) * 9 + (k % 3) * 3 + (m % 3));
    }
    ZONE.push(riga, colonna, riquadro);
  }

  // "piene": quante caselle restano piene. "logica": true se lo schema si
  // risolve sempre trovando una casella o una faccia obbligata alla volta.
  const LIVELLI = {
    facile: { piene: 40, logica: true },
    medio: { piene: 32, logica: true },
    difficile: { piene: 27, logica: false },
  };

  function mescola(lista) {
    const a = lista.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function candidati(g, i) {
    const usati = new Set(VICINE[i].map((j) => g[j]));
    return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !usati.has(n));
  }

  // Conta le soluzioni fermandosi a "limite"; la prima finisce in "trovata".
  function conta(g, limite, trovata, casuale) {
    let migliore = -1, opzioni = null;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const c = candidati(g, i);
      if (c.length === 0) return 0;
      if (!opzioni || c.length < opzioni.length) {
        migliore = i;
        opzioni = c;
        if (c.length === 1) break;
      }
    }
    if (!opzioni) {
      if (trovata && !trovata.length) trovata.push(...g);
      return 1;
    }
    let totale = 0;
    for (const n of casuale ? mescola(opzioni) : opzioni) {
      g[migliore] = n;
      totale += conta(g, limite - totale, trovata, casuale);
      g[migliore] = 0;
      if (totale >= limite) break;
    }
    return totale;
  }

  // Prova a risolvere solo con mosse obbligate, come farebbe una persona.
  function soloMosseObbligate(schema) {
    const g = schema.slice();
    let mosso = true;
    while (mosso) {
      mosso = false;
      for (let i = 0; i < 81; i++) {
        if (g[i]) continue;
        const c = candidati(g, i);
        if (c.length === 1) { g[i] = c[0]; mosso = true; }
      }
      for (const zona of ZONE) {
        for (let n = 1; n <= 9; n++) {
          if (zona.some((i) => g[i] === n)) continue;
          const posti = zona.filter((i) => !g[i] && candidati(g, i).includes(n));
          if (posti.length === 1) { g[posti[0]] = n; mosso = true; }
        }
      }
    }
    return g.every(Boolean);
  }

  function svuota(soluzione, { piene, logica }) {
    const g = soluzione.slice();
    let restano = 81;
    for (const i of mescola([...Array(81).keys()])) {
      if (restano === piene) break;
      const n = g[i];
      g[i] = 0;
      const valido = logica ? soloMosseObbligate(g) : conta(g.slice(), 2) === 1;
      if (valido) restano--;
      else g[i] = n;
    }
    return { schema: g, restano };
  }

  function nuovo(livello) {
    const regole = LIVELLI[livello];
    let migliore = null;
    for (let tentativo = 0; tentativo < 12; tentativo++) {
      const soluzione = [];
      conta(Array(81).fill(0), 1, soluzione, true);
      const { schema, restano } = svuota(soluzione, regole);
      if (!migliore || restano < migliore.restano) migliore = { schema, soluzione, restano };
      const abbastanzaDifficile = regole.logica || !soloMosseObbligate(schema);
      if (restano === regole.piene && abbastanzaDifficile) return { schema, soluzione };
    }
    return { schema: migliore.schema, soluzione: migliore.soluzione };
  }

  return { nuovo, conta, soloMosseObbligate, VICINE, LIVELLI };
})();

if (typeof module !== "undefined") module.exports = Sudoku;
