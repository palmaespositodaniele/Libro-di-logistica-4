/* Lezione 9: imbarco e sbarco pesi. Contenuti dalle slide 1-22 (formule lette dalle immagini delle slide).
   Le slide non hanno esercizi numerici: le domande della Bandiera vengono dalle definizioni (design.md §3) */
Capitolo.crea({
  n: 9,
  modulo: 'imbarco',
  lab: '**Imbarco e sbarco pesi.** Carichi e scarichi quattro stive, la coperta e un gavone di zavorra. Il laboratorio fa con te i tre passi della lezione: l\'immersione media con il TPC medio, il nuovo G e la nuova GM, l\'assetto con il centro di zona BZ. Le immersioni calcolate si confrontano con quelle della nave.',
  concetto: [
    {
      sx: [
        { t: 'titolo', testo: 'Che cosa cambia' },
        { t: 'p', size: 36, testo: 'Rispetto allo spostamento, l\'imbarco cambia il **dislocamento**: cambiano l\'immersione e la forma della carena. {{slide 2}}' },
        { t: 'p', size: 36, testo: 'Cambiano anche i valori della tavola delle carene dritte, e cambiano **mentre** si carica. {{slide 2}}' },
        { t: 'formula', testo: 'Δ′ = Δ + Σp' },
        { t: 'p', size: 36, testo: 'I pesi sbarcati si contano negativi. {{slide 11, 19}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'L\'immersione' },
        { t: 'formula', testo: 'δT = p / TPC' },
        { t: 'p', size: 36, testo: 'Ma il TPC cambia fra la prima immersione e quella finale. Si usa un valore medio: {{slide 3, 4}}' },
        { t: 'formula', testo: 'TPCₘ = (TPC₁ + TPC₂) / 2' },
        { t: 'p', size: 36, testo: 'TPC₂ si legge all\'immersione «falsa» trovata con TPC₁. {{slide 4, 5}}' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'Baricentro e GM' },
        { t: 'formula', testo: 'Z′G = (Δ · ZG + Σ pᵢ · Zᵢ) / Δ′' },
        { t: 'p', size: 36, testo: 'Lo stesso per X′G e Y′G: è il teorema dei momenti. {{slide 10, 11}}' },
        { t: 'formula', testo: 'GM′ = KM′ − KG′' },
        { t: 'p', size: 36, testo: 'Si spostano G e anche M: KM′ si legge nella tavola con la nuova immersione media. {{slide 9, 10}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Le immersioni finali' },
        { t: 'formula', testo: 'T′A = TA + δTm + δTA' },
        { t: 'formula', testo: 'T′F = TF + δTm − δTF' },
        { t: 'p', size: 36, testo: 'Prima l\'aumento dell\'immersione media δTm, poi la variazione d\'assetto, di segno opposto alle due estremità. {{slide 13, 14, 21}}' },
      ],
    },
  ],
  prevedi: {
    sx: [
      { t: 'titolo', testo: 'Prima di provare' },
      { t: 'p', testo: 'Imbarchi 1500 t. Calcoli δT = p / TPC con il TPC letto all\'immersione di partenza, e la nave si immerge di più.' },
    ],
    domanda: 'Il risultato è…',
    scelte: { a: 'esatto: il TPC è una costante della nave', b: 'approssimato: il TPC cambia con l\'immersione', c: 'sbagliato: il TPC vale solo per lo sbarco' },
    giusta: 'b',
  },
  prova: [
    { t: 'p', size: 38, testo: 'Imbarca e sbarca nelle stive e guarda la tabella delle iterazioni. Poi cerca un carico che non cambi l\'assetto: dove sta BZ?' },
  ],
  scopri: [
    {
      sx: [
        { t: 'titolo', testo: 'Che cosa succede' },
        { t: 'p', size: 36, testo: 'Con il TPC iniziale il risultato è solo approssimato. Si trova un\'immersione «falsa», si legge lì TPC₂, si fa la media e si rifà il calcolo. {{slide 4, 5}}' },
        { t: 'p', size: 36, testo: 'È un **processo iterativo**: anche il TPC medio porta a un\'immersione con un TPC suo. Si ripete finché il risultato cambia di poco. {{slide 6}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Il metodo a ritroso' },
        { t: 'p', size: 36, testo: 'Si entra nella tavola delle carene dritte con il **dislocamento** Δ′ al posto dell\'immersione, e si legge la nuova immersione. {{slide 7}}' },
        { t: 'nota', testo: 'Tutte le tavole valgono per acqua di 1,025 t/m³; con un\'altra densità gli errori, per ora, si trascurano. Slide 8.' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'Il centro di zona BZ' },
        { t: 'p', size: 36, testo: 'Un peso imbarcato in BZ, il centro della zona di carena di sovraimmersione o di emersione, fa immergere la nave senza cambiare l\'assetto. {{slide 15, 17}}' },
        { t: 'formula', testo: 'XBZ = (Δ′ · X′B − Δ · XB) / PTOT' },
        { t: 'p', size: 36, testo: 'XB e X′B si leggono nella tavola alle immersioni medie vecchia e nuova; le ascisse si misurano da AP. {{slide 16}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Il momento d\'assetto' },
        { t: 'formula', testo: 'x = XBZ − X    Mx = Σ p · x' },
        { t: 'p', size: 36, testo: 'A pruavia di BZ un peso apprua, a poppavia appoppa; gli sbarcati sono negativi. {{slide 17–19}}' },
        { t: 'formula', testo: 'CT = Mx / MCTC′  [cm]' },
        { t: 'p', size: 36, testo: 'Poi δTA = XCF′ / L · CT e δTF = (L − XCF′) / L · CT. {{slide 16, 20}}' },
      ],
    },
  ],
  senzaEsercizi: true,
  quiz: [
    { n: 1, testo: 'Rispetto allo spostamento pesi, l\'imbarco cambia anche…', scelte: ['il dislocamento e la forma della carena', 'solo la posizione di G', 'nulla'], giusta: 0, perche: 'Slide 2.' },
    { n: 2, testo: 'Per δT = p / TPC si usa il TPC…', scelte: ['dell\'immersione iniziale', 'medio fra iniziale e «falso»', 'dell\'immersione massima'], giusta: 1, perche: 'Slide 4, 5.' },
    { n: 3, testo: 'Il metodo a ritroso entra nella tavola delle carene dritte con…', scelte: ['l\'immersione', 'il TPC', 'il dislocamento'], giusta: 2, perche: 'Slide 7.' },
    { n: 4, testo: 'Dopo un imbarco GM′ vale…', scelte: ['KM − KG′', 'KM′ − KG′', 'KM′ − KG'], giusta: 1, perche: 'Si spostano sia M sia G. Slide 9.' },
    { n: 5, testo: 'Un peso imbarcato a pruavia del centro di zona BZ…', scelte: ['appoppa la nave', 'apprua la nave', 'non cambia l\'assetto'], giusta: 1, perche: 'Slide 17.' },
    { n: 6, testo: 'Nel calcolo di Mx i pesi sbarcati si considerano…', scelte: ['positivi', 'negativi', 'non si considerano'], giusta: 1, perche: 'Slide 19.' },
    { n: 7, testo: 'L\'immersione finale a poppa è…', scelte: ['T′A = TA + δTm + δTA', 'T′A = TA − δTm', 'T′A = TA + δTF'], giusta: 0, perche: 'Slide 21.' },
  ],
  riconosci: [[1, 2, 3], [4, 5, 6, 7]],
});
