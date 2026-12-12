/* Lezione 11: curve idrostatiche (tavole delle carene dritte). Contenuti ed esercizi dalle slide 1-23
   di «Lezione tavole carene dritte»; i valori della tavola sono quelli della slide 13 (Lpp 143,16 m).
   Le soluzioni degli esercizi non sono nelle slide: sono calcolate con la tavola delle slide. */
Capitolo.crea({
  n: 11,
  modulo: 'idrostatiche',
  lab: '**Curve idrostatiche.** La nave galleggia nella vasca con le marche di immersione a poppa, a prua e al centro; accanto c\'è la tavola delle carene dritte della nave disegnata. Leggi le marche, poi interpola.',
  concetto: [
    {
      sx: [
        { t: 'titolo', testo: 'Le tavole delle carene dritte' },
        { t: 'p', testo: 'Il cantiere fornisce i tabulati delle carene dritte, o curve idrostatiche (*hydrostatic curves*): in funzione dell\'immersione isocarenica danno il dislocamento e altri elementi geometrici e meccanici della carena. {{slide 2}}' },
        { t: 'riquadro', size: 36, testo: 'Nelle tavole non c\'è il baricentro: nessuno sa dove si trova finché il comandante non ha terminato le operazioni di carico. {{slide 11}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'Che cosa si legge' },
        { t: 'tabella', col: [24, 76], size: 36, righe: [['Voce', 'Significato'], ['T', 'immersione (*draft*)'], ['Δ', 'dislocamento (*displacement*)'], ['TPC', 'dislocamento unitario'], ['MCTC', 'momento unitario'], ['XB', 'ascissa del centro di carena'], ['XCF', 'ascissa del centro del galleggiamento'], ['KM', 'metacentro trasversale'], ['KML', 'metacentro longitudinale']] },
        { t: 'nota', testo: 'Slide 3. Le ascisse si contano dalla perpendicolare addietro (AP), le altezze dalla linea di base.' },
      ],
    },
    {
      sx: [
        { t: 'titolo', testo: 'Come si usano' },
        { t: 'p', testo: 'Si leggono le immersioni a poppa (TA) e a prua (TF), poi si calcola l\'immersione media. Con TM si entra nella tavola. {{slide 12, 13}}' },
        { t: 'formula', testo: 'TM = (TA + TF) / 2' },
        { t: 'p', size: 38, testo: 'Esempio: TA = 7,52 m e TF = 7,68 m danno TM = 7,60 m, che è proprio una riga della tavola. {{slide 12}}' },
      ],
      dx: [
        { t: 'titolo', testo: 'L\'interpolazione' },
        { t: 'p', size: 38, testo: 'Se TM cade fra due righe si interpola (*interpolation*): fra una riga e l\'altra ci sono 20 cm, cioè «20 passi». {{slide 15, 16}}' },
        { t: 'formula', testo: 'variazione unitaria = (Valore₂ − Valore₁) / 20' },
        { t: 'formula', testo: 'variazione totale = cm necessari · variazione unitaria' },
        { t: 'p', size: 36, testo: 'cm necessari = TM − T della riga precedente, **in centimetri**. Il risultato si somma al valore della riga precedente. {{slide 17, 18, 20}}' },
      ],
    },
  ],
  prevedi: {
    sx: [
      { t: 'titolo', testo: 'Prima di provare' },
      { t: 'p', testo: 'L\'immersione media è 7,66 m: sta fra le righe 7,60 m e 7,80 m della tavola. Il dislocamento vale 15 693 t alla prima riga e 16 161 t alla seconda. {{slide 13, 22}}' },
    ],
    domanda: 'A 7,66 m il dislocamento è…',
    scelte: { a: 'più vicino a 15 693 t', b: 'più vicino a 16 161 t', c: 'esattamente a metà' },
    giusta: 'a',
  },
  prova: [
    { t: 'p', size: 38, testo: 'Nella nave-laboratorio leggi le marche di immersione, poi interpola i valori della tavola. In modo Prova il risultato lo calcoli tu, con i passaggi.' },
  ],
  scopri: [
    {
      sx: [
        { t: 'titolo', testo: 'Che cosa succede' },
        { t: 'p', testo: 'Il dislocamento è **più vicino a 15 693 t**: da 7,60 m a 7,66 m ci sono solo 6 passi su 20. {{slide 16, 18}}' },
        { t: 'formula', testo: '20 cm : (Δ₂ − Δ₁) = (TM − T) : x' },
        { t: 'p', size: 36, testo: 'È la proporzione della slide 19.' },
      ],
      dx: [
        { t: 'titolo', testo: 'Il conto' },
        { t: 'p', size: 38, testo: 'Δ₂ − Δ₁ = 16 161 − 15 693 = 468 t in 20 cm: un passo vale 23,4 t.' },
        { t: 'p', size: 38, testo: 'x = 6 · 23,4 = 140,4 t, quindi Δ = 15 693 + 140,4 ≈ 15 833 t.' },
        { t: 'riquadro', size: 36, testo: 'Usa la testa: il risultato deve stare sempre fra i due valori della tavola usati come riferimento. {{slide 20}}' },
      ],
    },
  ],
  calcoli: [
    { n: 1, testo: 'TA = 7,58 m, TF = 7,74 m. Con la tavola della slide 13 calcola dislocamento, TPC e MCTC. {{slide 22}}', campi: [['Δ', 15833.4, 1, 't'], ['TPC', 23.326, 0.006, 't/cm'], ['MCTC', 192.64, 0.06, 't·m/cm']], soluzione: 'TM = 7,66 m: 6 cm dopo la riga 7,60. Δ = 15 693 + 468 · 6/20 = 15 833,4 t; TPC = 23,29 + 0,12 · 0,3 = 23,33 t/cm; MCTC = 191,8 + 2,8 · 0,3 = 192,64 t·m/cm' },
    { n: 2, testo: 'Stessa nave (TM = 7,66 m): calcola XB, XCF, KM e KML. {{slide 22}}', campi: [['XB', 72.675, 0.006, 'm'], ['XCF', 70.92, 0.006, 'm'], ['KM', 8.24, 0.005, 'm'], ['KML', 178.21, 0.011, 'm']], soluzione: 'XB = 72,69 − 0,05 · 0,3 = 72,675 m; XCF = 70,98 − 0,20 · 0,3 = 70,92 m; KM = 8,24 m (uguale nelle due righe); KML = 178,9 − 2,3 · 0,3 = 178,21 m' },
    { n: 3, testo: 'La nave dell\'esercizio 1 ha XG = 72 m, ZG = 7 m e carica 800 t a XP = 45 m, ZP = 5 m. Calcola il nuovo baricentro e GM. {{slide 23}}', campi: [['XG′', 70.70, 0.011, 'm'], ['ZG′', 6.904, 0.011, 'm'], ['GM', 1.345, 0.011, 'm']], soluzione: 'Δ′ = 15 833 + 800 = 16 633 t; XG′ = (15 833 · 72 + 800 · 45) / 16 633 = 70,70 m; ZG′ = (15 833 · 7 + 800 · 5) / 16 633 = 6,90 m. Con Δ′ la tavola dà T ≈ 8,00 m e KM = 8,25 m: GM = 8,25 − 6,90 ≈ 1,35 m (con KM = 8,24 m, 1,34 m)' },
  ],
  titoloCalcoli: 'Esercizi: la tavola',
  quiz: [
    { n: 4, testo: 'Perché nelle tavole non c\'è il baricentro?', scelte: ['È sempre a metà nave', 'Dipende dal carico, noto solo a fine operazioni', 'Si legge sulle marche'], giusta: 1, perche: 'Nessuno sa dove sia prima che il carico sia finito. Slide 11.' },
    { n: 5, testo: 'Fra due righe della tavola ci sono 20 cm. Un passo vale…', scelte: ['20 cm', '10 cm', '1 cm'], giusta: 2, perche: '20 passi da 1 cm. Slide 15.' },
    { n: 6, testo: 'Il valore x trovato con la proporzione…', scelte: ['si somma al valore della riga precedente', 'è già il risultato', 'si toglie alla riga seguente'], giusta: 0, perche: 'È solo la differenza dalla riga precedente. Slide 20.' },
    { n: 7, testo: 'Con quale immersione si entra nella tavola?', scelte: ['Quella di prua', 'La media fra poppa e prua', 'La più grande'], giusta: 1, perche: 'TM = (TA + TF) / 2. Slide 12.' },
  ],
  riconosci: [[4, 5, 6, 7]],
});
