// Interfaccia del gioco. Le facce sono numerate 1..9 come in facce.js.
(() => {
  const $ = (id) => document.getElementById(id);
  const NOMI_LIVELLI = { facile: "Facile", medio: "Medio", difficile: "Difficile" };
  const CHIAVE = "sudoku-con-facce";

  let partita = null;   // { livello, schema, soluzione, valori, appunti }
  let scelta = -1;      // casella scelta, 0..80
  let conAppunti = false;
  let storia = [];      // stati precedenti, per "Annulla"

  /* ---------- Salvataggio: la partita resta su questo dispositivo ---------- */

  function salva() {
    try { localStorage.setItem(CHIAVE, JSON.stringify(partita)); } catch { /* gioca senza salvare */ }
  }

  function riprendi() {
    try {
      const p = JSON.parse(localStorage.getItem(CHIAVE));
      const griglie = [p.schema, p.soluzione, p.valori, p.appunti];
      return NOMI_LIVELLI[p.livello] && griglie.every((g) => Array.isArray(g) && g.length === 81) ? p : null;
    } catch { return null; }
  }

  /* ---------- Costruzione della pagina ---------- */

  function immagine(n, testo = "") {
    const img = new Image();
    img.src = FACCE[n - 1].file;
    img.alt = testo;
    img.draggable = false;
    return img;
  }

  const caselle = [];
  for (let q = 0; q < 9; q++) {
    const riquadro = document.createElement("div");
    riquadro.className = "riquadro";
    for (let m = 0; m < 9; m++) {
      const i = (Math.floor(q / 3) * 3 + Math.floor(m / 3)) * 9 + (q % 3) * 3 + (m % 3);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "casella";
      b.addEventListener("click", () => scegli(i));
      caselle[i] = b;
      riquadro.append(b);
    }
    $("griglia").append(riquadro);
  }

  const tastiFaccia = FACCE.map((f, k) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "faccia";
    b.setAttribute("aria-label", f.nome);
    b.append(immagine(k + 1));
    b.addEventListener("click", () => metti(k + 1));
    $("facce").append(b);
    const saltella = immagine(k + 1);
    saltella.style.setProperty("--n", k);
    $("festa").append(saltella);
    return b;
  });

  const cancella = document.createElement("button");
  cancella.type = "button";
  cancella.className = "cancella";
  cancella.textContent = "Cancella";
  cancella.addEventListener("click", togli);
  $("facce").append(cancella);

  /* ---------- Regole ---------- */

  const fissa = (i) => partita.schema[i] !== 0;
  const sbagliata = (i) => partita.valori[i] !== 0 && partita.valori[i] !== partita.soluzione[i];
  const finita = () => partita.valori.every((n, i) => n === partita.soluzione[i]);

  function ricorda() {
    storia.push({ valori: partita.valori.slice(), appunti: partita.appunti.slice() });
  }

  function inizia(livello) {
    const { schema, soluzione } = Sudoku.nuovo(livello);
    partita = { livello, schema, soluzione, valori: schema.slice(), appunti: Array(81).fill(0) };
    azzera();
  }

  function azzera() {
    storia = [];
    scelta = -1;
    conAppunti = false;
    aggiorna();
    avvisa();
  }

  function scegli(i) {
    scelta = i;
    aggiorna();
    avvisa();
  }

  function casellaModificabile() {
    if (scelta < 0) { avvisa("Tocca prima una casella vuota."); return false; }
    if (fissa(scelta)) { avvisa("Questa faccia è fissa: scegli un'altra casella."); return false; }
    return true;
  }

  function metti(n) {
    if (finita() || !casellaModificabile()) return;
    const i = scelta;

    if (conAppunti) {
      if (partita.valori[i]) return avvisa("Per gli appunti serve una casella vuota.");
      ricorda();
      partita.appunti[i] ^= 1 << n;
      aggiorna();
      return avvisa();
    }

    if (partita.valori[i] === n) return;
    ricorda();
    partita.valori[i] = n;
    partita.appunti[i] = 0;
    const errore = sbagliata(i);
    // Faccia giusta: sparisce dagli appunti di riga, colonna e riquadro.
    if (!errore) for (const j of Sudoku.VICINE[i]) partita.appunti[j] &= ~(1 << n);
    aggiorna();
    if (errore) {
      caselle[i].classList.remove("scossa");
      void caselle[i].offsetWidth; // fa ripartire l'animazione
      caselle[i].classList.add("scossa");
      avvisa("Qui va un'altra faccia.");
    } else {
      avvisa();
    }
    if (finita()) apriFinestra(true);
  }

  function togli() {
    if (finita() || !casellaModificabile()) return;
    if (!partita.valori[scelta] && !partita.appunti[scelta]) return;
    ricorda();
    partita.valori[scelta] = 0;
    partita.appunti[scelta] = 0;
    aggiorna();
    avvisa();
  }

  function annulla() {
    if (!storia.length || finita()) return;
    Object.assign(partita, storia.pop());
    aggiorna();
    avvisa();
  }

  function cambiaAppunti() {
    conAppunti = !conAppunti;
    aggiorna();
    avvisa();
  }

  /* ---------- Disegno ---------- */

  function quanteMancano() {
    const k = partita.valori.filter((n, i) => n !== partita.soluzione[i]).length;
    return k === 1 ? "Manca 1 faccia." : `Mancano ${k} facce.`;
  }

  function avvisa(testo) {
    $("messaggio").textContent = testo
      || (finita() ? "Schema completato."
        : conAppunti ? "Appunti: segna le facce possibili."
        : scelta < 0 ? `${NOMI_LIVELLI[partita.livello]}. Tocca una casella, poi una faccia.`
        : `${NOMI_LIVELLI[partita.livello]}. ${quanteMancano()}`);
  }

  function disegnaCasella(i) {
    const b = caselle[i], n = partita.valori[i], note = partita.appunti[i];
    const contenuto = `${n}/${note}`;
    if (b.dataset.contenuto !== contenuto) {
      b.dataset.contenuto = contenuto;
      b.replaceChildren();
      if (n) {
        b.append(immagine(n));
      } else if (note) {
        const box = document.createElement("span");
        box.className = "appunti";
        for (let k = 1; k <= 9; k++) box.append(note & (1 << k) ? immagine(k) : document.createElement("span"));
        b.append(box);
      }
    }

    const nScelta = scelta < 0 ? 0 : partita.valori[scelta];
    b.classList.toggle("mia", n !== 0 && !fissa(i));
    b.classList.toggle("sbagliata", sbagliata(i));
    b.classList.toggle("scelta", i === scelta);
    b.classList.toggle("uguale", i !== scelta && n !== 0 && n === nScelta);
    b.classList.toggle("zona", scelta >= 0 && Sudoku.VICINE[scelta].includes(i));

    const segnate = FACCE.filter((_, k) => note & (1 << (k + 1))).map((f) => f.nome);
    const descrizione = n
      ? FACCE[n - 1].nome + (fissa(i) ? ", fissa" : sbagliata(i) ? ", sbagliata" : "")
      : segnate.length ? `vuota, appunti: ${segnate.join(", ")}` : "vuota";
    b.setAttribute("aria-label", `Riga ${Math.floor(i / 9) + 1}, colonna ${(i % 9) + 1}: ${descrizione}`);
    b.tabIndex = i === Math.max(scelta, 0) ? 0 : -1;
  }

  function aggiorna() {
    for (let i = 0; i < 81; i++) disegnaCasella(i);
    tastiFaccia.forEach((b, k) => {
      const giuste = partita.valori.filter((n, i) => n === k + 1 && !sbagliata(i)).length;
      b.disabled = giuste === 9;
    });
    $("annulla").disabled = !storia.length || finita();
    $("appunti").setAttribute("aria-pressed", conAppunti);
    document.body.classList.toggle("con-appunti", conAppunti);
    salva();
  }

  /* ---------- Finestra "Nuova partita" e vittoria ---------- */

  function apriFinestra(vittoria) {
    $("festa").hidden = !vittoria;
    $("finestra-titolo").textContent = vittoria ? "Ce l'hai fatta!" : "Nuova partita";
    $("finestra-testo").textContent = vittoria
      ? "Ogni faccia è al suo posto. Un'altra partita?"
      : "La partita in corso va persa. Scegli il livello.";
    $("chiudi").textContent = vittoria ? "Guarda la griglia" : "Torna alla partita";
    $("finestra").showModal();
  }

  $("apri-nuova").addEventListener("click", () => apriFinestra(finita()));
  $("chiudi").addEventListener("click", () => $("finestra").close());
  $("ricomincia").addEventListener("click", () => {
    partita.valori = partita.schema.slice();
    partita.appunti = Array(81).fill(0);
    azzera();
    $("finestra").close();
  });
  for (const b of document.querySelectorAll("[data-livello]")) {
    b.addEventListener("click", () => {
      inizia(b.dataset.livello);
      $("finestra").close();
    });
  }
  $("annulla").addEventListener("click", annulla);
  $("appunti").addEventListener("click", cambiaAppunti);

  /* ---------- Tastiera: frecce, 1-9, Canc, A = appunti, Ctrl+Z ---------- */

  document.addEventListener("keydown", (e) => {
    if ($("finestra").open) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); return annulla(); }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const passo = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (passo) {
      e.preventDefault();
      const da = Math.max(scelta, 0);
      const r = (Math.floor(da / 9) + passo[0] + 9) % 9, c = ((da % 9) + passo[1] + 9) % 9;
      scegli(scelta < 0 ? 0 : r * 9 + c);
      caselle[scelta].focus();
    } else if (/^[1-9]$/.test(e.key)) metti(Number(e.key));
    else if (["Backspace", "Delete", "0"].includes(e.key)) togli();
    else if (e.key.toLowerCase() === "a") cambiaAppunti();
  });

  /* ---------- Avvio ---------- */

  partita = riprendi();
  if (partita) azzera();
  else inizia("facile");
})();
