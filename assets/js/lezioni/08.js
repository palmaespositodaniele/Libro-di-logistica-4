/* Lezione 8: spostamento pesi verticale, trasversale e longitudinale. Contenuti dalle slide 1-36.
   Le slide non hanno esercizi numerici: le domande della Bandiera vengono dalle definizioni (design.md §3) */
Capitolo.crea({
  n: 8,
  modulo: 'spostamento',
  lab: '**Spostamento pesi.** Un peso a bordo, che sposti in alto o in basso, di lato e lungo la nave. Per ogni direzione vedi G che va in G′, i calcoli con le formule della lezione e la nave che risponde: GM che cambia, sbandamento, nuove immersioni a poppa e a prua.',
  concetto: [
    {
      sx: [
        { t: 'titolo', testo: 'Spostare è togliere e caricare' },
        { t: 'p', size: 36, testo: 'Spostare un peso significa toglierlo dalla sua posizione e caricarlo in una nuova. Il dislocamento **non cambia**: si è tolta e caricata la stessa quantità. {{slide 4}}' },
        { t: 'p', size: 36, testo: 'Per il teorema dei momenti (Varignon) G si sposta parallelamente al peso: {{slide 3, 7}}' },
        { t: 'formula', testo: 'GG′ = p · d / Δ' },
        { t: 'p', size: 36, testo: 'E nelle tre direzioni: p · x / Δ, p · y / Δ, p · z / Δ. {{slide 7}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'I nomi delle coordinate' },
        { t: 'p', size: 36, testo: 'Lettere minuscole x, y, z per lo spostamento; maiuscole per le coordinate di G. {{slide 8}}' },
        { t: 'tabella', col: [34, 66], size: 36, righe: [['Coordinata', 'Si misura da'], ['XG, LCG', 'perpendicolare addietro AP'], ['YG, TCG', 'piano diametrale'], ['ZG, KG, VCG', 'linea di base']] },
        { t: 'nota', testo: 'Slide 8.' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'Verticale' },
        { t: 'p', size: 36, testo: 'G si muove sulla verticale di B: nessun momento. Assetto, sbandamento e immersione non cambiano. {{slide 10}}' },
        { t: 'p', size: 36, testo: 'Cambia, invisibile, **GM**: {{slide 11, 12}}' },
        { t: 'formula', testo: 'GM′ = GM ± p · z / Δ' },
        { t: 'p', size: 36, testo: '+ se il peso scende, − se sale. Se G supera M la nave dritta è instabile. {{slide 11, 13}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Trasversale e longitudinale' },
        { t: 'formula', testo: 'tan φ = p · y / (Δ · GM)' },
        { t: 'p', size: 36, testo: 'Di lato G lascia la verticale di B: la nave sbanda. {{slide 22, 23}}' },
        { t: 'formula', testo: 'CT = p · x / (100 · MCTC)' },
        { t: 'p', size: 36, testo: 'Lungo la nave nasce un momento d\'assetto: interessa la variazione di assetto CT, in metri, e le nuove immersioni. {{slide 27, 35}}' },
      ],
    },
  ],
  prevedi: {
    sx: [
      { t: 'titolo', testo: 'Prima di provare' },
      { t: 'p', testo: 'A centro nave, sul piano diametrale, si porta un peso dalla coperta giù in stiva. Non si sposta né verso prua né di lato.' },
    ],
    domanda: 'La nave…',
    scelte: { a: 'si immerge di più', b: 'resta dritta, ma la sua GM aumenta', c: 'sbanda verso il lato più carico' },
    giusta: 'b',
  },
  prova: [
    { t: 'p', size: 38, testo: 'Sposta il peso in verticale, poi di lato, poi lungo la nave. Prova anche a portarlo in alto e di lato insieme, e a rendere GM negativa.' },
  ],
  scopri: [
    {
      sx: [
        { t: 'titolo', testo: 'Che cosa succede' },
        { t: 'p', size: 36, testo: 'La nave non si muove: è uno spostamento, non un imbarco, e G resta sulla verticale di B. Ma G è sceso, quindi **GM aumenta** di p · z / Δ. {{slide 10–13}}' },
        { t: 'p', size: 36, testo: 'Il segno si sceglie ragionando: peso giù, G giù, GM più grande. In alternativa si fissa una convenzione, z positiva verso l\'alto, e la si rispetta sempre: i due approcci danno lo stesso risultato. {{slide 13–16}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Sul diagramma' },
        { t: 'p', size: 36, testo: 'Lo spostamento verticale agisce solo se la nave si inclina per altre cause: il braccio è z · sin φ, un momento **sinusoidale** che si somma al diagramma di stabilità. {{slide 17, 20}}' },
        { t: 'p', size: 36, testo: 'Lo spostamento trasversale ha braccio y · cos φ: un momento **cosinusoidale**, che sul diagramma appare come l\'effetto del vento. {{slide 25}}' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'Prima la nuova GM' },
        { t: 'p', size: 38, testo: 'Se il peso si sposta di lato e in altezza insieme, si calcola **prima** la nuova GM e poi lo sbandamento. {{slide 24}}' },
        { t: 'p', size: 36, testo: 'Con la GM vecchia il risultato è inattendibile: la nave inclinata risente anche dello spostamento lungo z. {{slide 24}}' },
        { t: 'formula', testo: 'p · y · cos φ = Δ · GM · sin φ' },
        { t: 'p', size: 36, testo: 'Da qui anche p e y, se l\'incognita è il peso o la distanza. {{slide 23}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Poppa e prua' },
        { t: 'formula', testo: 'δTA = XCF / L · CT' },
        { t: 'formula', testo: 'δTF = (L − XCF) / L · CT' },
        { t: 'p', size: 36, testo: 'Da tan θ = CT / L = δTA / XCF = δTF / (L − XCF). Con un peso verso prua TF aumenta e TA diminuisce. {{slide 34, 35}}' },
        { t: 'riquadro', size: 36, testo: 'Al contrario, p · x = 100 · MCTC · CT dice quanta zavorra spostare per andare in chiglia piana e superare un bassofondo. {{slide 31}}' },
      ],
    },
  ],
  senzaEsercizi: true,
  quiz: [
    { n: 1, testo: 'Spostando un peso a bordo il dislocamento…', scelte: ['aumenta', 'resta uguale', 'diminuisce'], giusta: 1, perche: 'Si toglie e si carica la stessa quantità. Slide 4.' },
    { n: 2, testo: 'Lo spostamento di G vale…', scelte: ['GG′ = p · d / Δ', 'GG′ = Δ · d / p', 'GG′ = p · Δ / d'], giusta: 0, perche: 'Teorema dei momenti. Slide 7.' },
    { n: 3, testo: 'KG, ZG e VCG si misurano da…', scelte: ['la perpendicolare addietro', 'il piano diametrale', 'la linea di base'], giusta: 2, perche: 'Slide 8.' },
    { n: 4, testo: 'Un peso spostato verso l\'alto fa sì che GM…', scelte: ['aumenti', 'diminuisca', 'resti uguale'], giusta: 1, perche: 'G sale: GM′ = GM − p · z / Δ. Slide 13.' },
    { n: 5, testo: 'Un peso si sposta di lato e in alto. Prima si calcola…', scelte: ['lo sbandamento con la GM di partenza', 'la nuova GM, poi lo sbandamento', 'la variazione di assetto'], giusta: 1, perche: 'Slide 24.' },
    { n: 6, testo: 'Sul diagramma di stabilità il momento di uno spostamento trasversale è…', scelte: ['sinusoidale, come uno spostamento verticale', 'cosinusoidale, come il vento', 'costante'], giusta: 1, perche: 'Braccio y · cos φ. Slide 25.' },
    { n: 7, testo: 'Un peso spostato verso prua…', scelte: ['aumenta TF e diminuisce TA', 'aumenta TA e diminuisce TF', 'aumenta entrambe le immersioni'], giusta: 0, perche: 'Slide 35.' },
  ],
  riconosci: [[1, 2, 3], [4, 5, 6, 7]],
});
