/* Lezione 7: pesata nave, draft survey e prova di stabilità. Contenuti dalle slide 1-38.
   Le slide non hanno esercizi numerici: le domande della Bandiera vengono dalle definizioni (design.md §3) */
Capitolo.crea({
  n: 7,
  modulo: 'prova',
  lab: '**Prova di stabilità.** Prepari la nave in banchina, leggi i pescaggi per il draft survey, poi sposti i pesi otto volte e leggi i pendoli. Dalla retta momento–tan α ricavi GM e il KG della nave vacante. Ogni preparazione dimenticata lascia il suo segno sui risultati.',
  concetto: [
    {
      sx: [
        { t: 'titolo', testo: 'La pesata nave' },
        { t: 'p', size: 36, testo: 'La stabilità dipende da dislocamento, posizione di G e posizione di M; M si determina in cantiere. {{slide 2}}' },
        { t: 'p', size: 36, testo: 'La pesata trova il **light ship**, la nave scarica: senza carico, provviste, equipaggio. Dopo anni la nave pesa di più, per pesi accumulati e acque impompabili: la differenza è la **costante nave**. {{slide 3}}' },
        { t: 'p', size: 36, testo: 'Sulle navi passeggeri si rifà ogni 5 anni al massimo; con uno scarto oltre il 2% si ripete la prova di stabilità. {{slide 6}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Il draft survey' },
        { t: 'p', size: 36, testo: 'Si riduce sbandamento e assetto, si misura la densità γ a prua, al centro e a poppa, si attende il mare calmo. Si leggono i pescaggi a dritta e a sinistra e se ne fa la media. {{slide 7–9}}' },
        { t: 'formula', testo: 'TM = (AV + 6 · AM + AD) / 8' },
        { t: 'p', size: 36, testo: 'Tiene conto di inarcamento e insellamento. {{slide 5}}' },
        { t: 'formula', testo: 'Δ = Δ₁,₀₂₅ · γ / 1,025' },
        { t: 'p', size: 36, testo: 'Le tavole valgono per 1,025 t/m³. {{slide 10}}' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'La prova di stabilità' },
        { t: 'p', size: 38, testo: 'La prova di stabilità (*inclining test*) trova l\'esatta quota del baricentro della nave vacante: il metacentro si calcola. {{slide 11}}' },
        { t: 'p', size: 36, testo: 'Con la nave in acque calme e senza vento si spostano pesi noti lungo rotaie in coperta e si misura l\'inclinazione con i pendoli. {{slide 12}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Come si trova GM' },
        { t: 'formula', testo: 'p · y · cos α = Δ · GM · sin α' },
        { t: 'p', size: 36, testo: 'Il momento sbandante dello spostamento uguaglia il momento di stabilità. {{slide 13, 14}}' },
        { t: 'formula', testo: 'GM = p · y / (Δ · tan α)' },
        { t: 'p', size: 36, testo: 'tan α = deflessione del pendolo / sua lunghezza. Poi KG = KM − GM. {{slide 15, 22}}' },
      ],
    },
  ],
  prevedi: {
    sx: [
      { t: 'titolo', testo: 'Prima di provare' },
      { t: 'p', testo: 'Durante la prova la nave è ancora tesa agli ormeggi: i cavi non sono in bando. Si spostano i pesi e si legge il pendolo. {{slide 24}}' },
    ],
    domanda: 'La GM che ricavi è…',
    scelte: { a: 'giusta: gli ormeggi non contano', b: 'troppo grande: i cavi frenano lo sbandamento', c: 'troppo piccola' },
    giusta: 'b',
  },
  prova: [
    { t: 'p', size: 38, testo: 'Prepara la nave, poi esegui gli otto spostamenti aspettando ogni volta che il pendolo si fermi. Prova anche a dimenticare una preparazione e guarda la retta.' },
  ],
  scopri: [
    {
      sx: [
        { t: 'titolo', testo: 'Che cosa succede' },
        { t: 'p', size: 38, testo: 'Con i cavi tesi la nave si inclina meno del dovuto: tan α è troppo piccolo e la GM calcolata **troppo grande**. Per questo la prova si fa con gli ormeggi in bando, nave libera di muoversi. {{slide 24}}' },
        { t: 'nota', testo: 'L\'effetto degli ormeggi sui numeri lo mostra il laboratorio: le slide chiedono solo i cavi in bando.' },
      ],
      dx: [
        { t: 'titolo', testo: 'Una retta per controllo' },
        { t: 'p', size: 36, testo: 'Il test standard ha otto movimenti, con arresti ogni 1/3 del momento massimo per lato. {{slide 21}}' },
        { t: 'p', size: 36, testo: 'Si traccia il momento sbandante p · y contro tan α: il momento è proporzionale alla deflessione, quindi i punti devono stare su una **retta**. {{slide 22}}' },
        { t: 'p', size: 36, testo: 'Pendolo abbastanza lungo da deviare almeno 15 cm; meglio 3 pendoli. {{slide 20}}' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'La preparazione' },
        { t: 'tabella', col: [48, 52], size: 36, righe: [['Si fa', 'Perché'], ['bloccare i carichi sospesi e rotolanti', 'G non deve spostarsi'], ['niente superfici liquide libere', 'riducono la stabilità'], ['sbarcare le persone non necessarie', 'nave leggera e ferma'], ['cavi in bando, niente collegamenti a terra', 'nave libera di inclinarsi'], ['acque calme, senza vento', 'letture stabili']] },
        { t: 'nota', testo: 'Slide 16, 17, 25, 27.' },
      ],
      dx: [
        { t: 'titolo', testo: 'Dalla prova alla nave vacante' },
        { t: 'p', size: 36, testo: 'Nei moduli della prova, davanti al funzionario del registro, si correggono i risultati per i carichi liquidi, per le persone a bordo e per lo sbarco dei pesi della prova: si ottengono Δ, T e ZG della nave vacante. {{slide 29, 30}}' },
        { t: 'riquadro', size: 36, testo: 'Tutto finisce nello **Stability booklet**, le informazioni al comandante sulla stabilità richieste dalla SOLAS (Chapter II-1, Part B-1, Regulation 5-1). {{slide 33}}' },
      ],
    },
  ],
  senzaEsercizi: true,
  quiz: [
    { n: 1, testo: 'La costante nave è…', scelte: ['il light ship del cantiere', 'la differenza fra il nuovo peso della nave scarica e il light ship', 'il peso del carico'], giusta: 1, perche: 'Slide 3.' },
    { n: 2, testo: 'Le tavole danno Δ per acqua di densità 1,025. Con γ misurata…', scelte: ['Δ = Δ₁,₀₂₅ · γ / 1,025', 'Δ = Δ₁,₀₂₅ · 1,025 / γ', 'non serve correggere'], giusta: 0, perche: 'Slide 10.' },
    { n: 3, testo: 'Nella prova di stabilità GM si ricava da…', scelte: ['GM = KM − KB', 'GM = p · y / (Δ · tan α)', 'GM = Δ · tan α'], giusta: 1, perche: 'Slide 15.' },
    { n: 4, testo: 'Quanti movimenti dei pesi prevede il test standard?', scelte: ['Due', 'Quattro', 'Otto'], giusta: 2, perche: 'Arresti ogni 1/3 del momento massimo. Slide 21.' },
    { n: 5, testo: 'I punti del grafico momento–tan α su una retta dicono che…', scelte: ['la prova è stata eseguita bene', 'la nave è ingavonata', 'i pesi sono troppo leggeri'], giusta: 0, perche: 'Slide 22.' },
    { n: 6, testo: 'Perché si bloccano i carichi sospesi?', scelte: ['Per la sicurezza della gru', 'Perché G non si sposti', 'Per alleggerire la nave'], giusta: 1, perche: 'Spostamenti verticali di G. Slide 27.' },
  ],
  riconosci: [[1, 2, 3], [4, 5, 6]],
});
