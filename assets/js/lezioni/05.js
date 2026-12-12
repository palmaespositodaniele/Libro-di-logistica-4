/* Lezione 5: sforzi agenti sulla nave. Contenuti dalle slide 1-25.
   Le slide non hanno esercizi: le domande della Bandiera vengono dalle definizioni (design.md §3) */
Capitolo.crea({
  n: 5,
  modulo: 'sforzi',
  lab: '**Sforzi sulla nave.** Distribuisci carico, combustibile e zavorra, poi metti la nave su un\'onda lunga quanto lei: sotto lo scafo compaiono le curve dei carichi, del taglio e del momento flettente, e la nave si flette (deformazione ingrandita).',
  concetto: [
    {
      sx: [
        { t: 'titolo', testo: 'La nave si deforma' },
        { t: 'p', size: 38, testo: 'La nave non è un corpo rigido come immaginiamo: per diversi fenomeni tende a flettersi e a torcersi. {{slide 2}}' },
        { t: 'p', size: 36, testo: '**Forze statiche**: pesi delle strutture e del carico lungo la nave, spinte idrostatiche diverse sezione per sezione, pressione idrostatica, pesi concentrati come motori, gru e verricelli. {{slide 4}}' },
        { t: 'p', size: 36, testo: '**Forze dinamiche**: rollio, beccheggio, sussulto; vento e onde. {{slide 5}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Tre sforzi' },
        { t: 'p', size: 38, testo: 'Gli effetti di queste forze sono gli **sforzi** (*stresses*) e possono causare cedimenti strutturali anche gravi. {{slide 6}}' },
        { t: 'tabella', col: [40, 60], size: 36, righe: [['Sforzo', 'Che cosa fa'], ['torsione (*twisting*)', 'sezioni che ruotano in modo diverso'], ['flessione (*bending*)', 'la nave si incurva'], ['taglio (*shear*)', 'sezioni vicine scorrono']] },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'La torsione' },
        { t: 'p', size: 36, testo: 'Sezioni diverse ruotano intorno all\'asse longitudinale in versi diversi, o nello stesso verso a velocità diverse: succede quando la nave prende il mare al mascone. {{slide 7}}' },
        { t: 'p', size: 36, testo: 'Conta solo con il ponte discontinuo, interrotto da grandi aperture: bulk carrier e, ancor più, portacontenitori. L\'effetto del carico è minimo; pesa di più il moto ondoso, e la perizia dell\'equipaggio sta nel prendere il mare nella giusta direzione. {{slide 7, 9}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Taglio e flessione' },
        { t: 'p', size: 36, testo: 'I **carichi** (*loads*) sono la differenza fra peso e spinta in ogni sezione: in totale si equilibrano, ma lungo la nave no. {{slide 11}}' },
        { t: 'p', size: 36, testo: 'Il **taglio**, in t, nasce quando sezioni vicine tendono a muoversi in versi opposti. Il **momento flettente**, in t·m, è l\'effetto d\'insieme delle forze di taglio. {{slide 10}}' },
        { t: 'riquadro', size: 36, testo: 'Il momento flettente è massimo dove il taglio vale zero. {{slide 12, 18}}' },
      ],
    },
  ],
  prevedi: {
    sx: [
      { t: 'titolo', testo: 'Prima di provare' },
      { t: 'p', testo: 'Una nave vuota: a poppa motore e sovrastrutture, a prua catene, ancore e molinello. Al centro le stive sono vuote, ma il volume immerso è massimo. {{slide 14}}' },
    ],
    domanda: 'In acqua calma la nave vuota…',
    scelte: { a: 'si inarca: estremità giù, centro su', b: 'si insella: centro giù, estremità su', c: 'resta dritta' },
    giusta: 'a',
  },
  prova: [
    { t: 'p', size: 38, testo: 'Parti dalla nave vuota, poi prova le stive alterne. Infine metti la nave sull\'onda: cresta al centro, cavo al centro, onda che passa.' },
  ],
  scopri: [
    {
      sx: [
        { t: 'titolo', testo: 'Che cosa succede' },
        { t: 'p', size: 38, testo: 'La nave vuota si **inarca** (*hogging*): alle estremità prevale il peso, e lì la carena è stellata e spinge poco; al centro prevale la spinta. Il contrario è l\'**insellamento** (*sagging*), più raro in porto. {{slide 14, 15}}' },
        { t: 'p', size: 36, testo: 'Per questo una nave senza carico si tiene in zavorra (*ballast*). {{slide 12, 13}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Stive alterne' },
        { t: 'p', size: 38, testo: 'Le stive piene tendono ad affondare, quelle vuote a salire: picchi alterni di taglio e di momento. {{slide 17}}' },
        { t: 'p', size: 36, testo: 'Il taglio è massimo dove i carichi cambiano segno, al confine fra sezioni che scendono e sezioni che salgono; il momento è massimo al centro di ogni sezione, dove il taglio è nullo. {{slide 18}}' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'In mare' },
        { t: 'p', size: 38, testo: 'Con onde lunghe quanto la nave contano più le onde che i pesi: dove c\'è una cresta la spinta è massima, dove c\'è un cavo è minima. {{slide 19}}' },
        { t: 'tabella', col: [50, 50], size: 36, righe: [['Al centro nave', 'La nave'], ['cresta', 'si inarca'], ['cavo', 'si insella']] },
        { t: 'nota', testo: 'Slide 20.' },
      ],
      dx: [
        { t: 'titolo', testo: 'Trazione e compressione' },
        { t: 'p', size: 36, testo: 'Flettendosi, la nave stira e schiaccia le strutture longitudinali. Inarcata: ponte in trazione (*tensile stress*), fondo in compressione (*compressive stress*); insellata, il contrario. {{slide 23}}' },
        { t: 'p', size: 36, testo: 'Altri sforzi: **racking** dal rollio, **panting** a prua, **pounding** per lo slamming, e sforzi locali di pesi concentrati. {{slide 24, 25}}' },
      ],
    },
  ],
  senzaEsercizi: true,
  quiz: [
    { n: 1, testo: 'La torsione conta soprattutto sulle navi…', scelte: ['con ponte continuo', 'con grandi aperture di coperta', 'da crociera'], giusta: 1, perche: 'Bulk carrier e portacontenitori. Slide 7.' },
    { n: 2, testo: 'Il momento flettente è massimo dove…', scelte: ['il taglio vale zero', 'il taglio è massimo', 'i carichi sono massimi'], giusta: 0, perche: 'Slide 12 e 18.' },
    { n: 3, testo: 'Cresta dell\'onda al centro nave: la nave…', scelte: ['si insella', 'resta dritta', 'si inarca'], giusta: 2, perche: 'Slide 20.' },
    { n: 4, testo: 'Nave inarcata: il ponte è…', scelte: ['in trazione', 'in compressione', 'senza sforzi'], giusta: 0, perche: 'Il fondo è compresso. Slide 23.' },
    { n: 5, testo: 'Il taglio si misura in…', scelte: ['t·m', 't', 'm'], giusta: 1, perche: 'Il momento flettente in t·m. Slide 10.' },
    { n: 6, testo: 'Lo slamming della prua sull\'acqua produce lo sforzo di…', scelte: ['racking', 'panting', 'pounding'], giusta: 2, perche: 'Slide 24.' },
  ],
  riconosci: [[1, 2, 3], [4, 5, 6]],
});
