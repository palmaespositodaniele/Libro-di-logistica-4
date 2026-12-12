/* Lezione 2: diagrammi e tavole di stabilità. Contenuti ed esercizio dalle slide 1-27 */
Capitolo.crea({
  n: 2,
  modulo: 'diagramma',
  lab: '**Diagramma di stabilità.** Imbarchi contenitori in coperta, applichi una coppia inclinante piano o di colpo, e il diagramma con le aree si disegna mentre la nave si inclina.',
  concetto: [
    {
      sx: [
        { t: 'titolo', testo: 'Stabilità statica trasversale' },
        { t: 'p', size: 38, testo: 'È la capacità della nave di opporsi alle inclinazioni trasversali. Dislocamento Δ, applicato in G, e spinta S, applicata nel centro di carena: a nave dritta hanno braccio nullo, con nave sbandata formano una coppia di braccio GZ, il momento di stabilità. {{slide 2}}' },
        { t: 'formula', testo: 'MS = Δ · GM · sin φ' },
        { t: 'p', size: 36, testo: 'Per piccoli angoli; KM dai tabulati delle carene dritte. {{slide 4}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Il teorema di Varignon' },
        { t: 'p', size: 38, testo: 'Il momento totale è la somma dei singoli momenti: così il capitano calcola l\'altezza del baricentro dopo imbarchi e sbarchi. {{slide 5, 6}}' },
        { t: 'formula', testo: 'ZG′ = (Δ · ZG + Σ p · z) / Δ′' },
        { t: 'formula', testo: 'GM = KM − KG = ZM − ZG' },
        { t: 'p', size: 36, testo: 'GM si aumenta alzando M (solo in cantiere, con i bottazzi) o abbassando G: zavorra, pesi imbarcati in basso, pesi alti sbarcati. {{slide 7, 8}}' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'Il diagramma di stabilità' },
        { t: 'p', size: 38, testo: 'GM dice solo come reagisce la nave a piccole inclinazioni. Per le altre si costruisce il diagramma di stabilità statica (*statical stability curve*): φ in ascissa, GZ o MS = Δ · GZ in ordinata. {{slide 12, 14}}' },
        { t: 'p', size: 36, testo: 'La tangente nell\'origine raggiunge il valore di GM a un radiante, 57,3°. Le cross curves danno i bracci al variare del dislocamento. {{slide 13, 17}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Gli angoli importanti' },
        { t: 'tabella', col: [46, 54], size: 36, righe: [['Angolo', 'Che cosa succede'], ['capovolgimento (*vanishing stability*)', 'il momento raddrizzante è nullo'], ['massimo braccio (*maximum GZ*)', 'GZ è massimo'], ['allagamento (*down-flooding*)', 'si immergono le aperture non stagne'], ['flesso (*contraflexure*)', 'si immerge il ponte di coperta']] },
        { t: 'nota', testo: 'Slide 15 e 16.' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'Stabilità dinamica' },
        { t: 'p', size: 38, testo: 'L\'area sotto il diagramma è l\'energia che la nave ha per opporsi al capovolgimento: la **stabilità dinamica** (*dynamical stability*), il lavoro per portarla da dritta all\'angolo φ. Vale l\'area fino a φ moltiplicata per Δ. {{slide 14, 20, 21}}' },
        { t: 'p', size: 36, testo: 'Fino all\'angolo di capovolgimento è la **riserva di stabilità totale** (*total reserve of stability*). {{slide 23}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'I criteri dell\'IS Code 2008' },
        { t: 'tabella', col: [58, 42], size: 36, righe: [['Criterio', 'Limite'], ['Area fino a 30°', '≥ 0,055 m·rad'], ['Area fino a 40°', '≥ 0,09 m·rad'], ['Area fra 30° e 40°', '≥ 0,03 m·rad'], ['GZ a 30° o oltre', '≥ 0,20 m'], ['GZ massimo', 'oltre 25°'], ['GM iniziale', '≥ 0,15 m']] },
        { t: 'nota', testo: 'Slide 19. Fra 30° e 40°, o fino all\'angolo di allagamento se è minore.' },
      ],
    },
  ],
  prevedi: {
    sx: [
      { t: 'titolo', testo: 'Prima di provare' },
      { t: 'p', testo: 'Alla nave dritta viene applicata **di colpo** una coppia inclinante costante, per esempio da una raffica. {{slide 24, 25}}' },
      { t: 'p', testo: 'Applicata piano, la nave si fermerebbe dove il momento di stabilità uguaglia la coppia.' },
    ],
    domanda: 'Applicata di colpo, la nave…',
    scelte: { a: 'si ferma subito a quell\'angolo', b: 'va oltre quell\'angolo', c: 'resta dritta' },
    giusta: 'b',
  },
  prova: [
    { t: 'p', size: 38, testo: 'Applica la coppia piano e poi di colpo: confronta i due angoli e le aree colorate sul diagramma.' },
  ],
  scopri: [
    {
      sx: [
        { t: 'titolo', testo: 'Che cosa succede' },
        { t: 'p', size: 38, testo: 'La nave **va oltre** l\'angolo di equilibrio statico e arriva all\'**angolo di equilibrio dinamico**, dove l\'area sbandante uguaglia quella raddrizzante. {{slide 25}}' },
        { t: 'p', size: 36, testo: 'Con una causa abbattente nasce un nuovo angolo di equilibrio e la riserva si riduce: è la **riserva di stabilità residua** (*reserve of stability remaining*). {{slide 24}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Non fidarti solo di GM' },
        { t: 'p', size: 38, testo: 'GM ha significato solo vicino alla nave dritta: dice con che prontezza reagisce. Bisogna guardare tutto il diagramma. {{slide 26}}' },
        { t: 'riquadro', size: 36, testo: 'GM piccola e buon diagramma: nave cedevole ma sicura. GM grande e diagramma insufficiente: nave dura ma facile al capovolgimento. {{slide 27}}' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'La nave ingavonata' },
        { t: 'p', size: 38, testo: 'Con GM negativa il diagramma scende sotto l\'asse delle ascisse per un intervallo intorno all\'origine: gli angoli per cui l\'altezza metacentrica è negativa. {{slide 18}}' },
        { t: 'p', size: 36, testo: 'La forma del diagramma cambia con la larghezza della nave e con il bordo libero, che sposta l\'angolo a cui si immerge il ponte. {{slide 17}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Baricentro e metacentro' },
        { t: 'tabella', col: [40, 60], size: 36, righe: [['G rispetto a M', 'Equilibrio'], ['sotto', 'stabile'], ['coincide', 'indifferente'], ['sopra', 'instabile: coppia sbandante']] },
        { t: 'nota', testo: 'Slide 9. Nel laboratorio porta la GM sotto zero e guarda la curva.' },
      ],
    },
  ],
  calcoli: [
    { n: 1, testo: 'T = 10 m, Δ = 48 490 t, ZM = 13,18 m, ZG = 11,50 m. Si imbarcano in coperta 2 000 t a 20 m e 1 000 t a 22 m. Con M fermo, calcola Δ′, ZG′ e la nuova GM. {{slide 10}}', campi: [['Δ′', 51490, 0.5, 't'], ['ZG′', 12.03, 0.006, 'm'], ['GM′', 1.15, 0.006, 'm']], soluzione: 'Δ′ = 48 490 + 3 000 = 51 490 t; ZG′ = (48 490 · 11,50 + 2 000 · 20 + 1 000 · 22) / 51 490 = 12,03 m; GM′ = 13,18 − 12,03 = 1,15 m {{slide 11}}' },
  ],
  titoloCalcoli: 'Esercizio: contenitori in coperta',
  quiz: [
    { n: 2, testo: 'Sull\'asse delle ascisse del diagramma di stabilità si portano…', scelte: ['i bracci GZ', 'le inclinazioni φ', 'i dislocamenti'], giusta: 1, perche: 'In ordinata GZ o MS. Slide 14.' },
    { n: 3, testo: 'L\'area sotto il diagramma rappresenta…', scelte: ['l\'energia per opporsi al capovolgimento', 'il dislocamento', 'l\'altezza metacentrica'], giusta: 0, perche: 'È la stabilità dinamica. Slide 14.' },
    { n: 4, testo: 'Sul diagramma GM si legge…', scelte: ['al massimo della curva', 'all\'angolo di capovolgimento', 'sulla tangente nell\'origine, a 57,3°'], giusta: 2, perche: 'Un radiante esatto. Slide 17.' },
    { n: 5, testo: 'Per l\'IS Code il GM iniziale deve essere almeno…', scelte: ['0,15 m', '0,20 m', '0,055 m'], giusta: 0, perche: '0,20 m è il GZ a 30°. Slide 19.' },
    { n: 6, testo: 'Il punto di flesso del diagramma corrisponde…', scelte: ['al massimo braccio', 'all\'immersione del ponte di coperta', 'all\'allagamento'], giusta: 1, perche: 'Point of contraflexure. Slide 15.' },
    { n: 7, testo: 'GM piccola e buon diagramma: la nave è…', scelte: ['dura ma facile al capovolgimento', 'ingavonata', 'cedevole ma sicura'], giusta: 2, perche: 'Slide 27.' },
  ],
  riconosci: [[2, 3, 4], [5, 6, 7]],
});
