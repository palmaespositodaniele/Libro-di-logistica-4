/* Note per il docente: uso in classe, scelte del libro, crediti e licenze */
(function () {
  Motore.sezione('docente', {
    spreads: () => [
      {
        sx: [
          { t: 'titolo', testo: 'Note per il docente' },
          { t: 'p', size: 38, testo: 'Il libro accompagna le slide del quarto anno, non le sostituisce: lo studente prevede, prova e verifica. Ogni pagina cita la slide da cui vengono dati ed esercizi.' },
          { t: 'sotto', testo: 'Sulla LIM' },
          { t: 'p', size: 38, testo: 'Quando manca un passaggio, Avanti diventa **Salta**: si può presentare la lezione senza svolgerla. Senza tutti i passaggi la bandiera non arriva.' },
        ],
        dx: [
          { t: 'sotto', testo: 'In realtà virtuale' },
          { t: 'p', size: 38, testo: 'Serve un visore con un browser WebXR. Meglio sessioni brevi, di 5–10 minuti, a turno, mentre la classe segue sulla LIM.' },
          { t: 'p', size: 38, testo: 'Si punta e si preme il grilletto; ci si sposta con il teletrasporto. Il rollio si vede solo sul modellino, mai a grandezza vera.' },
          { t: 'sotto', testo: 'I progressi' },
          { t: 'p', size: 38, testo: 'Restano nel browser di ogni dispositivo: non arrivano al docente. Si azzerano dalla pagina delle bandiere.' },
        ],
      },
      {
        sx: [
          { t: 'titolo', testo: 'Il laboratorio di stabilità' },
          { t: 'p', size: 36, testo: 'La Prova della lezione 1 è l\'esperienza «Stabilità trasversale», portata dentro il libro con la stessa fisica: per ogni sbandamento, fino a 180°, il programma cerca il galleggiamento che lascia immerso lo stesso volume e calcola il centro di carena B₁.' },
          { t: 'p', size: 36, testo: 'La nave da carico è disegnata apposta (120 × 18 × 12 m, 41 sezioni, regola di Simpson): i suoi numeri non sono dati delle slide e non entrano negli esercizi.' },
        ],
        dx: [
          { t: 'titolo', testo: 'Semplificazioni' },
          { t: 'p', size: 36, testo: 'Nella Prova della lezione 1 le sovrastrutture non danno spinta, l\'assetto non cambia, niente acqua imbarcata. Rollio: θ″ = −g·GZ/k² − c·θ′ con k ≈ 0,4·B.' },
          { t: 'p', size: 36, testo: 'Le condizioni tipiche (dura, cedevole, ingavonata…) sono definite dalla GM, con Δ = 12 000 t.' },
          { t: 'nota', testo: 'Laboratorio da una bozza di Cristiano Barra.' },
        ],
      },
      {
        sx: [
          { t: 'titolo', testo: 'La nave-laboratorio' },
          { t: 'p', size: 36, testo: 'Ogni lezione ha un modulo del laboratorio digitale sulla stessa nave: si apre dalla casella del capitolo o dal tasto dell\'indice, e dal menu si passa da un modulo all\'altro.' },
          { t: 'p', size: 36, testo: 'Le missioni del modulo si spuntano da sole e il capitolo le ritrova. Nel visore ci sono i pannelli dei comandi e del grafico.' },
        ],
        dx: [
          { t: 'titolo', testo: 'Dati del laboratorio' },
          { t: 'p', size: 36, testo: 'I numeri della nave, dei carichi, delle cisterne e del mare sono scelti per far vedere bene i fenomeni: non vengono dalle slide.' },
          { t: 'p', size: 36, testo: 'Le formule invece sono quelle delle lezioni. Ogni modulo lo dice nella voce «Come si calcola».' },
        ],
      },
      {
        sx: [
          { t: 'titolo', testo: 'Scelte del libro' },
          { t: 'p', size: 38, testo: 'Le scene 3D sono schematiche, non disegni tecnici di navi reali. Dove la scala è alterata, la pagina lo dice. I significati delle bandiere vengono dal Codice internazionale dei segnali, non dalle slide.' },
          { t: 'p', size: 38, testo: 'Le curve idrostatiche (slide senza numero) sono la lezione 11, subito dopo la lezione 1.' },
        ],
        dx: [
          { t: 'titolo', testo: 'Crediti e licenze' },
          { t: 'tabella', col: [46, 54], size: 36, righe: [
            ['Componente', 'Licenza'],
            ['Three.js r158', 'MIT, © 2010-2023 Three.js Authors'],
            ['Bitter', 'OFL 1.1, © 2011 The Bitter Project Authors'],
            ['Atkinson Hyperlegible', 'OFL 1.1, © 2020 Braille Institute of America, Inc.'],
            ['Architects Daughter', 'OFL 1.1, © 2010 Kimberly Geswein'],
          ] },
          { t: 'nota', testo: 'Testi completi nel file assets/LICENZE.txt' },
        ],
      },
    ],
  });
})();
