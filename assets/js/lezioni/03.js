/* Lezione 3: condizioni di stabilità allo stato non integro, la falla. Contenuti ed esercizio dalle slide 1-29 */
Capitolo.crea({
  n: 3,
  modulo: 'falla',
  lab: '**Falla.** Scegli il compartimento, la superficie e la quota della falla: l\'acqua entra con la portata della formula e la nave trova il nuovo equilibrio, confrontato con i metodi per imbarco e per sottrazione di carena.',
  concetto: [
    {
      sx: [
        { t: 'titolo', testo: 'La falla' },
        { t: 'p', size: 38, testo: 'Si parla di falla (*breach/hole*) quando, dopo un sinistro, sullo scafo si apre un\'apertura accidentale da cui entra l\'acqua. Di solito segue un incaglio o una collisione, ed è spesso la vera causa della perdita della nave. {{slide 2}}' },
        { t: 'sotto', testo: 'Permeabilità' },
        { t: 'p', size: 36, testo: 'La permeabilità μ (*permeability*) è la parte del volume immerso di un locale che l\'acqua può occupare, tenendo conto del suo contenuto. I valori standard sono nella SOLAS, Chapter II-1, Regulation 7-3. {{slide 3, 4}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'La portata della falla' },
        { t: 'formula', testo: 'P = k · S · √(2 · g · h)   [m³/s]' },
        { t: 'p', size: 38, testo: 'k coefficiente di riduzione per l\'attrito con i bordi del foro, fra 0,60 e 0,80 (di solito 0,66); S superficie della falla in m²; g = 9,81 m/s²; h distanza fra il centro della falla e il galleggiamento, in m. {{slide 5}}' },
        { t: 'p', size: 36, testo: 'Man mano che il locale si riempie, h diminuisce e la portata cala.' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'Gli effetti di una falla' },
        { t: 'p', size: 38, testo: 'Una variazione di assetto, uno sbandamento dal lato dell\'allagamento e una variazione di stabilità: aumenta per il peso, di solito in basso, e diminuisce per gli specchi liquidi liberi. {{slide 6}}' },
        { t: 'p', size: 36, testo: 'Si calcola con due metodi, gli stessi dei sistemi di bordo: per **imbarco di un carico liquido** e per **sottrazione di carena**. {{slide 11}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Metodo per imbarco' },
        { t: 'p', size: 36, testo: 'L\'acqua entrata si tratta come carico nella stiva. Se il locale è tutto sotto il galleggiamento, il peso si ricava dalle sue dimensioni ed è applicato nel suo centro geometrico; poi si valutano immersione (con il TPC) e assetto. {{slide 12–15}}' },
        { t: 'p', size: 36, testo: 'Se il locale sale oltre il galleggiamento, ogni imbarco fa crescere l\'immersione e fa entrare altra acqua. Gli effetti diventano sempre più piccoli: bastano 3 o 4 ripetizioni. {{slide 16–21}}' },
      ],
    },
  ],
  prevedi: {
    sx: [
      { t: 'titolo', testo: 'Prima di provare' },
      { t: 'p', testo: 'Si allaga un locale laterale a dritta. Con il metodo per sottrazione di carena il peso della nave e il baricentro G non cambiano. {{slide 24, 27}}' },
    ],
    domanda: 'Da che parte sbanda la nave?',
    scelte: { a: 'Verso sinistra, il lato integro', b: 'Verso dritta, il lato allagato', c: 'Resta dritta: G non si è mosso' },
    giusta: 'b',
  },
  prova: [
    { t: 'p', size: 38, testo: 'Apri la falla e guarda la portata calare mentre il locale si riempie. Poi allaga la cisterna laterale e prova a tamponare una falla a metà.' },
  ],
  scopri: [
    {
      sx: [
        { t: 'titolo', testo: 'Che cosa succede' },
        { t: 'p', size: 38, testo: 'La nave sbanda **verso il lato allagato**. G resta fermo, ma la parte allagata non è più carena: B si sposta dalla parte opposta e la coppia porta la nave verso la zona in avaria. {{slide 27, 28}}' },
        { t: 'formula', testo: 'BB′ = v · d / ∇' },
        { t: 'p', size: 36, testo: 'v volume del compartimento allagato, d distanza del suo baricentro dall\'asse di simmetria, ∇ volume di carena. {{slide 29}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Sottrazione di carena' },
        { t: 'p', size: 36, testo: 'Il peso resta lo stesso; la parte allagata si toglie, come se fosse rimasta in mare. Il volume perso si recupera immergendo di più la parte stagna, di area AW − a. {{slide 24–26}}' },
        { t: 'formula', testo: 'δT = v / (AW − a)' },
        { t: 'formula', testo: 'BM′ = (IX′ − iX′) / ∇' },
        { t: 'p', size: 36, testo: 'IX′ della figura di galleggiamento iniziale e iX′ della superficie liquida, rispetto al nuovo asse longitudinale. {{slide 29}}' },
      ],
    },
  ],
  calcoli: [
    { n: 1, testo: 'T = 10 m, TPC = 50 t/cm. Si allaga un locale vuoto 30 × 10 × 20 m (L × l × h) non chiuso in alto. Calcola la prima sovraimmersione e quella totale. Acqua dolce, per semplicità. {{slide 22}}', campi: [['Prima δT', 60, 0.5, 'cm'], ['δT totale', 64, 0.6, 'cm']], soluzione: 'Entrano prima 30 · 10 · 10 = 3 000 m³, fino al galleggiamento: 3 000 / 50 = 60 cm. Poi 30 · 10 · 0,60 = 180 m³, cioè 3,6 cm; poi 10,8 m³, cioè 0,2 cm, trascurabili. In tutto circa 64 cm {{slide 23}}' },
  ],
  titoloCalcoli: 'Esercizio: imbarchi successivi',
  quiz: [
    { n: 2, testo: 'Il coefficiente k della portata vale di solito…', scelte: ['0,95', '0,66', '9,81'], giusta: 1, perche: 'Fra 0,60 e 0,80. Slide 5.' },
    { n: 3, testo: 'La permeabilità μ è…', scelte: ['la parte del volume che l\'acqua può occupare', 'la superficie della falla', 'la velocità dell\'acqua'], giusta: 0, perche: 'Tiene conto del contenuto del locale. Slide 3.' },
    { n: 4, testo: 'Nel metodo per sottrazione di carena…', scelte: ['G si sposta verso la falla', 'cambia il dislocamento', 'G resta fermo, si sposta B'], giusta: 2, perche: 'Slide 27.' },
    { n: 5, testo: 'Nella formula della portata, h è…', scelte: ['l\'altezza del locale', 'la distanza fra centro della falla e galleggiamento', 'l\'immersione media'], giusta: 1, perche: 'Slide 5.' },
    { n: 6, testo: 'In falla, gli specchi liquidi liberi…', scelte: ['riducono la stabilità', 'aumentano la stabilità', 'non contano'], giusta: 0, perche: 'Il peso in basso la aumenta, gli specchi liberi la riducono. Slide 6.' },
    { n: 7, testo: 'Locale che sale oltre il galleggiamento: quante ripetizioni bastano?', scelte: ['Una', 'Tre o quattro', 'Non si può calcolare'], giusta: 1, perche: 'L\'effetto di ogni imbarco è sempre minore. Slide 21.' },
  ],
  riconosci: [[2, 3, 4], [5, 6, 7]],
});
