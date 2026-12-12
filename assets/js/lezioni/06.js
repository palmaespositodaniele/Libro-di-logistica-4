/* Lezione 6: tenuta al mare e moto ondoso. Contenuti dalle slide 1-35.
   Le slide non hanno esercizi: l'unico calcolo usa le formule e l'esempio della slide 21-22 (periodo 20 s),
   le domande vengono dalle definizioni (design.md §3) */
Capitolo.crea({
  n: 6,
  modulo: 'tenuta',
  lab: '**Tenuta al mare.** Guarda i sei moti della nave, poi mettila al traverso delle onde: scegli lo stato del mare, il periodo delle onde, la distribuzione dei pesi, e prova alette, pinne e casse antirollio. Il grafico mostra quanto rolla.',
  concetto: [
    {
      sx: [
        { t: 'titolo', testo: 'La tenuta al mare' },
        { t: 'p', size: 38, testo: 'La tenuta al mare (*seakeeping*) è il buon comportamento della nave rispetto ai moti di traslazione e di rotazione, soprattutto rollio, beccheggio e imbardata. {{slide 2}}' },
        { t: 'p', size: 36, testo: 'I moti possono far cedere i rizzaggi o scorrere i carichi non rizzati, come le rinfuse secche. Per ogni asse c\'è una traslazione e una rotazione. {{slide 3}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'I sei moti' },
        { t: 'tabella', col: [22, 39, 39], size: 36, righe: [['Asse', 'Traslazione', 'Rotazione'], ['x', 'abbrivio (*surging*)', 'rollio (*rolling*)'], ['y', 'deriva (*swaying*)', 'beccheggio (*pitching*)'], ['z', 'sussulto (*heaving*)', 'imbardata (*yawing*)']] },
        { t: 'p', size: 36, testo: 'La deriva dovuta al vento si chiama scarroccio (*leeway*); l\'imbardata voluta è un\'accostata (*turning*). {{slide 4–6}}' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'Il periodo di rollio' },
        { t: 'formula', testo: 'T = 2π · √(I / (Δ · GM))' },
        { t: 'p', size: 36, testo: 'I è il momento d\'inerzia rispetto all\'asse longitudinale: con le masse al centro nave il periodo è breve, con le masse verso i fianchi è lungo. {{slide 8}}' },
        { t: 'p', size: 36, testo: 'Una nave molto stabile ha moti bruschi e una pessima tenuta al mare: serve equilibrio fra stabilità e tenuta. {{slide 7, 9}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Le onde' },
        { t: 'formula', testo: 'λ ≈ 1,56 · T²      c = λ / T' },
        { t: 'p', size: 36, testo: 'Lunghezza λ fra due creste, altezza H fra cavo e cresta, ampiezza a = H/2, pendio H/λ, periodo T fra due creste. In acque profonde, λ in m e T in s. In nodi, c è circa 3 volte T. {{slide 21, 22}}' },
        { t: 'p', size: 36, testo: 'Altezza significativa: media del terzo delle onde più alte. La scala Douglas dà la forza del mare. {{slide 33}}' },
      ],
    },
  ],
  prevedi: {
    sx: [
      { t: 'titolo', testo: 'Prima di provare' },
      { t: 'p', testo: 'La nave è al traverso delle onde. Il periodo delle onde si avvicina pian piano al periodo naturale di rollio della nave. {{slide 10}}' },
    ],
    domanda: 'Il rollio…',
    scelte: { a: 'diminuisce', b: 'non cambia', c: 'cresce moltissimo' },
    giusta: 'c',
  },
  prova: [
    { t: 'p', size: 38, testo: 'Guarda i sei moti, poi passa al rollio: cambia il periodo delle onde e cerca la risonanza. Infine prova pinne e casse antirollio.' },
  ],
  scopri: [
    {
      sx: [
        { t: 'titolo', testo: 'Che cosa succede' },
        { t: 'p', size: 38, testo: 'Il rollio **cresce moltissimo**: è il rollio sincrono, una risonanza. La nave raggiunge inclinazioni elevatissime e può anche capovolgersi. {{slide 10}}' },
        { t: 'riquadro', size: 36, testo: 'Il rollio va tenuto lento, con periodo maggiore di quello delle onde: così lo sbandamento resta minore del pendio dell\'onda. Una nave cedevole è più confortevole. {{slide 9}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Contro il rollio' },
        { t: 'p', size: 36, testo: '**Alette antirollio**: pinne fisse a V sul ginocchio, smorzano. {{slide 11}}' },
        { t: 'p', size: 36, testo: '**Pinne stabilizzatrici attive** (*active fin stabilizers*): profili alari retrattili, orientati in senso opposto sui due lati; funzionano solo se si orientano con il periodo di rollio, grazie a sensori e software. {{slide 12, 13}}' },
        { t: 'p', size: 36, testo: '**Casse antirollio** (*anti-rolling tanks*): acqua che passa da un fianco all\'altro in ritardo sul rollio. Flume tank: si regola il livello. U-tube: si regola il flusso d\'aria. {{slide 14–16}}' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'Beccheggio e sussulto' },
        { t: 'p', size: 38, testo: 'Il rollio è in pratica l\'unico moto che si cerca di controllare. Per beccheggio e sussulto c\'è il rischio di slamming, che si limita riducendo la velocità. {{slide 17}}' },
        { t: 'p', size: 36, testo: 'Questi moti possono portare improvvise masse d\'acqua sul ponte: *green water effect* o *deck wash*. {{slide 17}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Mare vivo e mare morto' },
        { t: 'p', size: 36, testo: 'Le onde nascono nella **fetch area**, dove il vento soffia da ore: lì c\'è mare vivo, caotico. Oltre si propagano solo le onde più energetiche, lunghe e di periodo elevato: il mare morto (*swell*). {{slide 23, 25, 26}}' },
        { t: 'p', size: 36, testo: 'Per il mare lungo l\'altezza è bassa sotto 2 m, moderata fra 2 e 4 m, alta oltre; la lunghezza corta sotto 100 m, media fino a 200 m, lunga oltre. {{slide 35}}' },
      ],
    },
  ],
  calcoli: [
    { n: 1, testo: 'Onde in acque profonde con periodo T = 20 s. Calcola la lunghezza d\'onda e la celerità in nodi con la regola statistica. {{slide 21, 22}}', campi: [['λ', 624, 1, 'm'], ['c', 60, 0.5, 'kt']], soluzione: 'λ ≈ 1,56 · 20² = 624 m; c ≈ 3 · 20 = 60 kt (con c = λ / T sono 31,2 m/s)' },
  ],
  titoloCalcoli: 'Esercizio: le onde',
  quiz: [
    { n: 2, testo: 'Il moto di sussulto (heaving) avviene lungo l\'asse…', scelte: ['longitudinale x', 'trasversale y', 'verticale z'], giusta: 2, perche: 'Slide 6.' },
    { n: 3, testo: 'Masse spostate verso i fianchi: il periodo di rollio…', scelte: ['aumenta', 'diminuisce', 'non cambia'], giusta: 0, perche: 'Cresce il momento d\'inerzia I. Slide 8.' },
    { n: 4, testo: 'Le pinne stabilizzatrici funzionano bene solo se…', scelte: ['sono fisse', 'si orientano con il periodo di rollio', 'la nave è ferma'], giusta: 1, perche: 'Sensori e software le sincronizzano. Slide 13.' },
    { n: 5, testo: 'In una U-tube tank il periodo dell\'acqua si adatta…', scelte: ['cambiando il livello', 'regolando il flusso d\'aria', 'con le pompe'], giusta: 1, perche: 'Il livello si cambia nelle flume tank. Slide 15, 16.' },
    { n: 6, testo: 'Le onde lunghe che escono dalla fetch area sono…', scelte: ['mare vivo', 'mare morto (swell)', 'green water'], giusta: 1, perche: 'Slide 26.' },
    { n: 7, testo: 'Il pendio dell\'onda è…', scelte: ['H/λ', 'λ/T', 'H/2'], giusta: 0, perche: 'Slide 22.' },
  ],
  riconosci: [[2, 3, 4], [5, 6, 7]],
});
