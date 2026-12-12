/* Lezione 4: International Code on Intact Stability e Stockholm agreement. Contenuti dalle slide 1-24.
   Le slide non hanno esercizi: le domande della Bandiera vengono dalle definizioni (design.md §3) */
Capitolo.crea({
  n: 4,
  modulo: 'meteo',
  lab: '**Criterio meteorologico.** La nave affronta vento costante, rollio e raffica; sul grafico compaiono gli angoli, le aree a e b e l\'esito delle due verifiche. Puoi caricare contenitori in coperta.',
  concetto: [
    {
      sx: [
        { t: 'titolo', testo: 'Le regole sulla stabilità' },
        { t: 'p', size: 38, testo: 'La SOLAS parla della stabilità a nave integra solo nel Capitolo II-1 e rimanda all\'International Code on Intact Stability, l\'**IS Code**. {{slide 3}}' },
        { t: 'p', size: 36, testo: 'Si applica a quasi tutte le navi oltre i 24 m. Parte A: criteri obbligatori. Parte B: raccomandazioni. Annesso 1: la prova di stabilità. Annesso 2: pescherecci in condizioni di ghiaccio. {{slide 4}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Il criterio meteorologico' },
        { t: 'p', size: 38, testo: 'Oltre al criterio generale sul diagramma, la nave deve affrontare **tutto questo insieme**: {{slide 5, 6}}' },
        { t: 'tabella', col: [40, 60], size: 36, righe: [['Azione', 'Valore'], ['Vento costante', 'di solito 50 kt'], ['Rollio', 'dalle onde generate dal vento'], ['Raffica', '1,5 volte la pressione del vento costante']] },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'Il braccio del vento' },
        { t: 'formula', testo: 'lw1 = P · A · Z / (1000 · g · Δ)   (m)' },
        { t: 'p', size: 36, testo: 'P = 504 Pa pressione del vento; A area laterale emersa (opera morta e carico in coperta); Z distanza verticale fra il centro di A e il centro dell\'area laterale immersa, circa metà dell\'immersione media; Δ in t. {{slide 7}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Le due verifiche' },
        { t: 'p', size: 36, testo: '**1.** L\'angolo di equilibrio con il vento costante, dove diagramma e braccio sbandante si toccano, non deve superare 16° o l\'80% dell\'angolo di immersione del ponte, il minore dei due. {{slide 8}}' },
        { t: 'p', size: 36, testo: '**2.** Con lw2 = 1,5 · lw1, l\'area rossa deve essere minore o uguale alla verde. {{slide 9}}' },
        { t: 'p', size: 36, testo: 'L\'angolo di rollio da cui si conta dipende da X1, X2, k, r e s, presi dall\'IS Code. {{slide 11}}' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'Stockholm agreement' },
        { t: 'p', size: 36, testo: 'Fra la fine degli anni \'80 e il 1994 gravi sinistri di traghetti: Herald of Free Enterprise (1987), Scandinavian Star (1990), Estonia (1994). In questi tre morirono 1 208 persone. {{slide 14}}' },
        { t: 'p', size: 36, testo: 'Punti deboli dei ro-ro passeggeri: grandi aperture per i veicoli e difficile suddivisione stagna del garage. Nel 1996 cinque stati firmarono a Stoccolma un accordo più severo della SOLAS 90. {{slide 15, 16}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Acqua sul ponte ro-ro' },
        { t: 'p', size: 36, testo: 'SOLAS 90 considera onde di altezza significativa 1,5 m, lo Stockholm agreement fino a 4 m. In Italia vale la direttiva 2003/25/EC. {{slide 18}}' },
        { t: 'tabella', col: [55, 45], size: 36, righe: [['Bordo libero residuo', 'Acqua in stiva'], ['0,3 m o meno', '0,5 m'], ['fra 0,3 e 2 m', 'per interpolazione'], ['oltre 2 m', '0 m']] },
        { t: 'nota', testo: 'Slide 22.' },
      ],
    },
  ],
  prevedi: {
    sx: [
      { t: 'titolo', testo: 'Prima di provare' },
      { t: 'p', testo: 'Si imbarcano file di contenitori in coperta: cresce l\'area laterale A esposta al vento e il baricentro G sale. {{slide 7}}' },
    ],
    domanda: 'Il criterio meteorologico…',
    scelte: { a: 'diventa più facile da rispettare', b: 'diventa più difficile da rispettare', c: 'non cambia: dipende solo dal vento' },
    giusta: 'b',
  },
  prova: [
    { t: 'p', size: 38, testo: 'Fai partire vento, onde e raffica e guarda le due verifiche. Poi aggiungi contenitori finché la nave non rispetta più il criterio.' },
  ],
  scopri: [
    {
      sx: [
        { t: 'titolo', testo: 'Che cosa succede' },
        { t: 'p', size: 38, testo: 'Il criterio diventa **più difficile da rispettare**. Con A più grande e Z più lungo cresce lw1, quindi l\'angolo con vento costante; con G più alto il diagramma si abbassa e l\'area verde si riduce. {{slide 7–9}}' },
        { t: 'nota', testo: 'Che un G più alto riduca il diagramma lo hai visto nella lezione 2.' },
      ],
      dx: [
        { t: 'titolo', testo: 'I parametri della norma' },
        { t: 'p', size: 36, testo: '**Altezza significativa**: altezza media di un terzo delle onde più alte osservate in un certo periodo. Ogni Stato pubblica i valori per le sue acque, da non superare con probabilità oltre il 10% annuo. {{slide 19, 20}}' },
        { t: 'p', size: 36, testo: '**Bordo libero residuo**: distanza minima fra il primo ponte sopra il galleggiamento di progetto e il galleggiamento finale nella zona danneggiata. {{slide 19}}' },
        { t: 'riquadro', size: 36, testo: 'A bordo c\'è il certificato dell\'Autorità di bandiera con l\'altezza significativa che la nave sopporta. {{slide 21}}' },
      ],
    },
  ],
  senzaEsercizi: true,
  quiz: [
    { n: 1, testo: 'Il vento costante del criterio meteorologico vale di solito…', scelte: ['30 kt', '50 kt', '100 kt'], giusta: 1, perche: 'Slide 6.' },
    { n: 2, testo: 'La raffica genera una pressione pari a…', scelte: ['1,5 volte quella del vento costante', 'il doppio', 'la metà'], giusta: 0, perche: 'Slide 6.' },
    { n: 3, testo: 'L\'angolo con vento costante non deve superare…', scelte: ['30°', '25°', '16° o l\'80% dell\'angolo di immersione del ponte'], giusta: 2, perche: 'Il minore dei due. Slide 8.' },
    { n: 4, testo: 'Nella seconda verifica l\'area rossa deve essere…', scelte: ['maggiore della verde', 'minore o uguale alla verde', 'nulla'], giusta: 1, perche: 'Slide 9.' },
    { n: 5, testo: 'L\'IS Code si applica a quasi tutte le navi oltre…', scelte: ['24 m', '12 m', '100 m'], giusta: 0, perche: 'Slide 4.' },
    { n: 6, testo: 'Lo Stockholm agreement considera onde di altezza significativa fino a…', scelte: ['1,5 m', '10 m', '4 m'], giusta: 2, perche: 'SOLAS 90: 1,5 m. Slide 18.' },
    { n: 7, testo: 'Bordo libero residuo oltre 2 m: acqua da considerare sul ponte ro-ro…', scelte: ['0 m', '0,5 m', '2 m'], giusta: 0, perche: 'Slide 22.' },
    { n: 8, testo: 'L\'altezza significativa dell\'onda è…', scelte: ['l\'onda più alta osservata', 'la media del terzo delle onde più alte', 'la media di tutte le onde'], giusta: 1, perche: 'Slide 19.' },
  ],
  riconosci: [[1, 2, 3, 4], [5, 6, 7, 8]],
});
