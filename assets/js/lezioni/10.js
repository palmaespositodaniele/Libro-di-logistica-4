/* Lezione 10: carichi deformabili. Contenuti dalle slide 1-21 (formule e figure lette dalle immagini delle slide).
   Le slide non hanno esercizi numerici: le domande della Bandiera vengono dalle definizioni (design.md §3) */
Capitolo.crea({
  n: 10,
  modulo: 'deformabili',
  lab: '**Carichi deformabili.** Tre prove sulla stessa nave: un peso sollevato con la gru di bordo, una cisterna con la superficie libera e una stiva di granaglie. Con il mare mosso la nave rolla: il liquido e il carico si muovono davvero, e il laboratorio fa i conti della lezione.',
  concetto: [
    {
      sx: [
        { t: 'titolo', testo: 'Carichi che si muovono' },
        { t: 'p', size: 36, testo: 'Nei **carichi deformabili** il baricentro del carico si sposta con i movimenti della nave. Un esempio è lo **sloshing** dei liquidi. {{slide 2}}' },
        { t: 'p', size: 36, testo: 'Sono di tre tipi: {{slide 3}}' },
        { t: 'p', size: 36, testo: '**pendolari**, appesi a una gru; **liquidi**, a livello libero; **scorrevoli**, le rinfuse secche come carbone, minerale, pellet e grano.' },
      ],
      dx: [
        { t: 'titolo', testo: 'I carichi pendolari' },
        { t: 'p', size: 36, testo: 'Ci sono quando si carica o si scarica con i mezzi di bordo. Il peso agisce come se fosse nel punto in cui il cavo è fissato: la **testa della gru**. {{slide 4}}' },
        { t: 'p', size: 36, testo: 'Sollevato anche di pochi centimetri, il peso sale di colpo fino alla testa, forse decine di metri più in alto. {{slide 5}}' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'Il calcolo con la gru' },
        { t: 'formula', testo: 'Z = Zarticolazione + b · cos α' },
        { t: 'p', size: 36, testo: 'b è la lunghezza del braccio, α la sua inclinazione. {{slide 8}}' },
        { t: 'formula', testo: 'GG′ = p · z / Δ' },
        { t: 'p', size: 36, testo: 'Un peso già a bordo è uno **spostamento**: z = Z − quota iniziale. Da terra è un **imbarco** alla quota Z. {{slide 6–8}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'I liquidi a livello libero' },
        { t: 'p', size: 36, testo: 'L\'effetto c\'è solo con una **superficie libera**. Una cisterna piena al 100% è statica; in pratica oltre il **98%** si trascura. {{slide 9}}' },
        { t: 'p', size: 36, testo: 'Quando la nave sbanda, il liquido va verso il lato basso: il braccio raddrizzante cala come se G salisse. Il nuovo punto è il **G virtuale**, GV. {{slide 10, 11}}' },
      ],
    },
  ],
  prevedi: {
    sx: [
      { t: 'titolo', testo: 'Prima di provare' },
      { t: 'p', testo: 'Una cisterna larga è mezza piena. La dividi a metà con una paratia longitudinale, senza togliere liquido.' },
    ],
    domanda: 'L\'effetto della superficie libera…',
    scelte: { a: 'resta uguale: il liquido è lo stesso', b: 'si dimezza', c: 'diventa un quarto' },
    giusta: 'c',
  },
  prova: [
    { t: 'p', size: 38, testo: 'Alza un peso con la gru e guarda GM. Poi prova la cisterna con le paratie, e le granaglie con il mare agitato: quale stivaggio tiene?' },
  ],
  scopri: [
    {
      sx: [
        { t: 'titolo', testo: 'La superficie libera' },
        { t: 'p', size: 36, testo: 'Il liquido si comporta come un peso appeso a una quota di sospensione virtuale: {{slide 13, 17}}' },
        { t: 'formula', testo: 'z = iₓ / v     iₓ = L · l³ / 12' },
        { t: 'p', size: 36, testo: 'L è la lunghezza della cisterna, l la sua larghezza: conta il **cubo** della larghezza. Si calcola solo in senso trasversale. {{slide 14}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'FSE e GM fluida' },
        { t: 'formula', testo: 'FSE = ω · iₓ / Δ' },
        { t: 'formula', testo: '(GM)′ = GM − FSE' },
        { t: 'p', size: 36, testo: 'ω = p / v è il peso specifico del liquido. (GM)′ è la **GM fluida**. Gli effetti di più superfici si sommano. {{slide 16–18}}' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'Le paratie longitudinali' },
        { t: 'p', size: 36, testo: 'Con n − 1 paratie si hanno n superfici uguali: {{slide 15, 16}}' },
        { t: 'formula', testo: 'i′ₓ = n · L · (l / n)³ / 12' },
        { t: 'p', size: 36, testo: 'Una paratia divide iₓ per 4, due paratie per 9.' },
      ],
      dx: [
        { t: 'titolo', testo: 'I carichi scorrevoli' },
        { t: 'p', size: 36, testo: 'Le rinfuse secche formano un cono con l\'**angolo di declivio naturale**. Le zone laterali alte restano vuote e il carico può scorrere. {{slide 19, 20}}' },
        { t: 'p', size: 36, testo: 'Si livella il carico (**trimming**) o si usano navi **autostivanti**, con le cisterne alari più ripide del declivio. {{slide 20, 21}}' },
      ],
    },
  ],
  senzaEsercizi: true,
  quiz: [
    { n: 1, testo: 'Un carico deformabile è un carico il cui baricentro…', scelte: ['resta fisso', 'si sposta con i movimenti della nave', 'è sempre in coperta'], giusta: 1, perche: 'Slide 2.' },
    { n: 2, testo: 'Un peso sollevato con la gru di bordo agisce…', scelte: ['dove era appoggiato', 'nella testa della gru', 'nel baricentro della nave'], giusta: 1, perche: 'Slide 4, 5.' },
    { n: 3, testo: 'La quota della testa della gru è…', scelte: ['articolazione + b · cos α', 'articolazione + b · sin α', 'b · tan α'], giusta: 0, perche: 'Slide 8.' },
    { n: 4, testo: 'L\'effetto della superficie libera si trascura con la cisterna piena oltre il…', scelte: ['50%', '90%', '98%'], giusta: 2, perche: 'Slide 9.' },
    { n: 5, testo: 'Il momento d\'inerzia della superficie libera è iₓ = …', scelte: ['L · l³ / 12', 'L³ · l / 12', 'L · l / 12'], giusta: 0, perche: 'Slide 14.' },
    { n: 6, testo: 'Una paratia longitudinale al centro divide iₓ per…', scelte: ['2', '4', '9'], giusta: 1, perche: 'Slide 15.' },
    { n: 7, testo: 'Nelle navi autostivanti le cisterne alari sono inclinate…', scelte: ['meno del declivio naturale', 'più del declivio naturale', 'a 45° sempre'], giusta: 1, perche: 'Slide 20, 21.' },
  ],
  riconosci: [[1, 2, 3], [4, 5, 6, 7]],
});
