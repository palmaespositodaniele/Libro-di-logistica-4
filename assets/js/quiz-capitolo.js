/* Quiz finale di capitolo: esercizi ripresi dalle lezioni, una sola risposta per domanda */
(function () {
  const { CAPITOLI, LEZIONI, stato, aggiorna } = Libro;

  // [lezione, esercizio]. Ogni quiz prende solo dalle lezioni già pronte: gli altri si aggiungono
  // quando arrivano le loro lezioni
  const TUTTI = {
    1: [[1, 1], [1, 13], [1, 16], [11, 1], [2, 1], [2, 4], [3, 1], [4, 3]],
    2: [[5, 2], [5, 3], [6, 1], [6, 3], [6, 4], [7, 2], [7, 3], [7, 4]],
    3: [[8, 1], [8, 2], [8, 4], [8, 5], [8, 6], [8, 7], [9, 2], [9, 3], [9, 4], [9, 5], [9, 7], [10, 2], [10, 3], [10, 4], [10, 5], [10, 6], [10, 7]],
  };
  const SCELTI = {};
  Object.keys(TUTTI).forEach((k) => {
    const lista = TUTTI[k].filter(([l]) => Libro.PRONTE.includes(l));
    if (lista.length) SCELTI[k] = lista;
  });
  const L16 = {};
  const chiave = (n) => `cap${n}`;
  const nomeSez = (n) => `quiz-${n}`;

  function mescola(lista) {
    const a = [...lista];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function nuovaProva(n) {
    return SCELTI[n].map(([l, q]) => {
      const es = l === 16 ? L16[q] : Lezione.esercizi[l].find((x) => x.n === q);
      return {
        l, es, esito: null, giusta: false, scelta: null, campo: 0,
        scelte: es.scelte ? mescola(es.scelte.map((testo, i) => ({ testo, ok: i === es.giusta }))) : null,
        valori: es.campi ? es.campi.map(() => '') : null,
      };
    });
  }
  const prove = {};
  const prova = (n) => prove[n] || (prove[n] = nuovaProva(n));

  function chiudi(n, v, giusta, testo) {
    v.giusta = giusta; v.esito = { tipo: giusta ? 'giusto' : 'errato', testo };
    const p = prova(n); const s = stato(chiave(n));
    aggiorna(chiave(n), {
      meglio: Math.max(s.meglio || 0, p.filter((x) => x.giusta).length),
      finito: s.finito || p.every((x) => x.esito),
    });
  }
  function rispondi(n, v, k) {
    if (v.esito) return;
    v.scelta = k;
    const giusta = v.scelte[k].ok; const sol = v.scelte.find((x) => x.ok).testo;
    chiudi(n, v, giusta, giusta ? `Esatto. ${v.es.perche}` : `Soluzione: ${sol}. ${v.es.perche}`);
  }
  function tasto(n, v, k) {
    if (v.esito) return;
    const c = v.campo;
    if (k === 'canc') { v.valori[c] = v.valori[c].slice(0, -1); return; }
    if (k !== 'ok') { if (v.valori[c].length < 9 && !(k === ',' && v.valori[c].includes(','))) v.valori[c] += k; return; }
    if (v.valori.some((x) => x === '')) return;
    const giusta = v.es.campi.every(([, val, tol], i) => Math.abs(Number(v.valori[i].replace(',', '.')) - val) <= (tol || 0.0001));
    chiudi(n, v, giusta, giusta ? `Esatto. ${v.es.soluzione}` : `Soluzione: ${v.es.soluzione}`);
  }

  function doppiaDomanda(n, cap, v, i, tot) {
    return {
      richiede: i === 0 ? undefined : () => !!prova(n)[i - 1].esito, avviso: 'Se salti, non conta.',
      sx: [
        { t: 'sotto', testo: `Quiz: ${cap.titolo}` },
        { t: 'nota', testo: `Domanda ${i + 1} di ${tot}, dalla lezione ${v.l}` },
        { t: 'p', testo: v.es.testo },
        ...(v.esito ? [{ t: 'esito', ...v.esito }] : []),
      ],
      dx: v.scelte
        ? [{ t: 'spazio', h: 120 }, ...v.scelte.map((x, k) => ({ t: 'scelta', id: `r:${k}`, testo: x.testo, on: v.scelta === k }))]
        : [
          ...v.es.campi.map(([nome, , , unita], k) => ({ t: 'bottoni', h: 96, size: 36, lista: [{ id: `campo:${k}`, testo: `${nome}: ${v.valori[k] || '…'} ${unita || ''}`.trim(), on: k === v.campo }] })),
          { t: 'spazio', h: 10 },
          { t: 'tastierino', virgola: true },
        ],
      azione(id) {
        if (id.startsWith('r:')) rispondi(n, v, Number(id.slice(2)));
        else if (id.startsWith('campo:')) v.campo = Number(id.slice(6));
        else if (id.startsWith('k:')) tasto(n, v, id.slice(2));
      },
    };
  }

  function doppiaEsito(n, p) {
    const giuste = p.filter((x) => x.giusta).length;
    const ripasso = [...new Set(p.filter((x) => !x.giusta).map((x) => x.l))];
    return {
      richiede: () => !!p[p.length - 1].esito, avviso: 'Se salti, non conta.',
      sx: [
        { t: 'titolo', testo: `${giuste} su ${p.length}` },
        ...(ripasso.length
          ? [{ t: 'p', size: 38, testo: 'Da ripassare:' }, ...ripasso.map((l) => ({ t: 'voce', n: l, id: `sez:${l}:0`, pronta: true, testo: LEZIONI[l] }))]
          : [{ t: 'p', testo: 'Tutte giuste.' }]),
      ],
      dx: [
        { t: 'spazio', h: 120 },
        { t: 'bottoni', lista: [{ id: 'ancora', testo: 'Riprova', on: true }] },
        { t: 'bottoni', lista: [{ id: 'sez:quiz:0', testo: 'Tutti i quiz' }] },
      ],
      azione(id) {
        if (id !== 'ancora') return;
        prove[n] = nuovaProva(n);
        // Il motore ridisegna dopo l'azione: si sfoglia subito dopo
        setTimeout(() => Motore.vai(nomeSez(n), 1), 0);
      },
    };
  }

  const PRONTI = CAPITOLI.filter((cap) => SCELTI[cap.n]);
  PRONTI.forEach((cap) => {
    const n = cap.n;
    Motore.sezione(nomeSez(n), {
      spreads() {
        const p = prova(n);
        return [
          {
            sx: [
              { t: 'titolo', testo: `Quiz: ${cap.titolo}` },
              { t: 'p', testo: `${p.length} esercizi presi dalle lezioni ${cap.lezioni.join(', ')}.` },
              { t: 'p', testo: 'Una sola risposta per domanda: subito dopo vedi la soluzione.' },
            ],
            dx: [
              { t: 'nota', testo: 'Il tuo risultato migliore' },
              { t: 'titolo', testo: stato(chiave(n)).finito ? `${stato(chiave(n)).meglio} su ${p.length}` : 'Ancora nessuno' },
            ],
          },
          ...p.map((v, i) => doppiaDomanda(n, cap, v, i, p.length)),
          doppiaEsito(n, p),
        ];
      },
    });
  });

  Motore.sezione('quiz', {
    spreads: () => [{
      sx: [
        { t: 'titolo', testo: 'Quiz di capitolo' },
        ...PRONTI.map((cap) => {
          const s = stato(chiave(cap.n));
          return { t: 'voce', n: cap.n, id: `sez:${nomeSez(cap.n)}:0`, pronta: true, fatta: !!s.finito, testo: s.finito ? `${cap.titolo}: ${s.meglio}/${SCELTI[cap.n].length}` : cap.titolo };
        }),
      ],
      dx: [
        { t: 'sotto', testo: 'Come funziona' },
        { t: 'p', testo: 'Ogni quiz ripassa un capitolo intero con gli esercizi delle sue lezioni.' },
        { t: 'p', testo: 'Non serve aver guadagnato le bandiere. Puoi riprovare quante volte vuoi: resta il risultato migliore.' },
        { t: 'nota', testo: 'Ogni quiz compare quando è pronta almeno una lezione del suo capitolo.' },
      ],
    }],
  });
})();
