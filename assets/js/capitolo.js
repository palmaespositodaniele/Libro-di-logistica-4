/* Capitoli delle lezioni con la nave-laboratorio (11, 2–7). Stesso schema della lezione 1
   (Concetto → Prevedi → Prova → Scopri → Bandiera, design.md §3), ma la Prova è la casella del
   laboratorio digitale: le missioni sono quelle del laboratorio (missioni-lab.js), si spuntano là
   mentre lo studente lavora e tornano qui dalla memoria del libro (lezioni[n].lab).
   cfg: { n, modulo, lab (testo della casella), concetto: [{sx, dx}], prevedi: {sx, domanda, scelte: {a,b,c}, giusta},
          prova: [blocchi], scopri: [{sx, dx}], quiz, calcoli, titoloCalcoli, gruppi: [[g, titolo]], riconosci: [[q,q,q,q]], senzaEsercizi } */
window.Capitolo = (function () {
  const AVVISO = 'Se salti, niente bandiera.';
  // Tornando dal laboratorio con «Indietro» il browser può riprendere la pagina com'era: si ricarica,
  // così le missioni appena compiute compaiono e il libro non riscrive la memoria vecchia
  window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });

  function crea(cfg) {
    const { n, modulo } = cfg;
    const def = MISSIONI_LAB[modulo];
    const quiz = cfg.quiz || []; const calcoli = cfg.calcoli || [];
    const lez = Lezione.crea({ n, missioni: def.lista, quiz, calcoli });
    // Le missioni compiute nel laboratorio (stessa memoria del libro) contano anche qui
    const sincronizza = () => (Libro.stato(n).lab || []).forEach((id) => { if (def.lista.some((m) => m.id === id)) lez.completa(id); });
    const apri = () => { location.href = `laboratorio.html?m=${modulo}&da=${n}`; };
    const azioneLab = (id) => { if (id === 'lab:apri') apri(); };

    lez.registra(() => {
      sincronizza();
      const pv = cfg.prevedi;
      const p = Libro.stato(n).prevedi;
      const fatte = def.lista.filter((m) => lez.fatte.has(m.id)).length; const tot = def.lista.length;
      const casella = [
        { t: 'titolo', testo: 'Laboratorio digitale' },
        { t: 'riquadro', size: 36, testo: cfg.lab },
        { t: 'bottoni', h: 112, size: 40, lista: [{ id: 'lab:apri', testo: 'Apri il laboratorio digitale', on: true }] },
        { t: 'p', size: 36, testo: fatte === tot ? '**Missioni tutte compiute.** Puoi passare allo Scopri.' : `Missioni compiute: **${fatte} su ${tot}**. Si spuntano da sole mentre lavori; con «← Libro» torni qui.` },
        { t: 'nota', testo: 'Nel visore il laboratorio è un\'altra pagina: la VR si chiude e nel laboratorio si rientra con «Entra in VR».' },
      ];
      const esercizi = [];
      (cfg.gruppi || (calcoli.length ? [[undefined, cfg.titoloCalcoli || 'Esercizi']] : [])).forEach(([g, titolo]) => esercizi.push({
        passo: 4, gruppo: g, richiede: lez.fatto.aletta, avviso: AVVISO,
        sx: [{ t: 'titolo', testo: titolo }, ...lez.calcoloSx(g)], dx: [...lez.calcoloDx(g)],
      }));
      (cfg.riconosci || []).forEach((qq, i) => esercizi.push({
        passo: 4, richiede: lez.fatto.aletta, avviso: AVVISO,
        sx: [{ t: 'titolo', testo: 'Riconosci' }, ...(i === 0 && cfg.senzaEsercizi ? [{ t: 'nota', testo: 'Le slide di questa lezione non hanno esercizi: le domande vengono dalle definizioni.' }] : []), ...lez.domanda(qq[0]), ...(qq[1] ? lez.domanda(qq[1]) : [])],
        dx: [...(qq[2] ? lez.domanda(qq[2]) : []), ...(qq[3] ? lez.domanda(qq[3]) : [])],
      }));
      return [
        ...cfg.concetto.map((d) => ({ passo: 0, ...d })),
        {
          passo: 1, sx: pv.sx,
          dx: [{ t: 'sotto', testo: pv.domanda }, { t: 'spazio', h: 20 }, ...Object.keys(pv.scelte).map((k) => ({ t: 'scelta', id: `p:${k}`, testo: pv.scelte[k], on: p === k }))],
        },
        {
          passo: 2, richiede: lez.fatto.prevedi, avviso: AVVISO, azione: azioneLab,
          sx: [...(p ? [{ t: 'nota', testo: `La tua previsione: ${pv.scelte[p]}.` }] : []), { t: 'titolo', testo: 'In laboratorio' }, ...cfg.prova, ...lez.missioni()],
          dx: casella,
        },
        ...cfg.scopri.map((d, i) => ({
          passo: 3, avviso: AVVISO, azione: azioneLab,
          richiede: i === 0 ? lez.fatto.missioni : lez.fatto.aletta,
          ...(i === 0 ? { aletta: lez.fatto.aletta } : {}),
          sx: i === 0 && p ? [d.sx[0], { t: 'nota', testo: p === pv.giusta ? 'Avevi previsto giusto.' : `Avevi previsto: ${pv.scelte[p]}.` }, ...d.sx.slice(1)] : d.sx,
          dx: d.dx,
        })),
        ...esercizi,
        lez.premio(() => lez.fatto.quiz([...quiz, ...calcoli].map((q) => q.n))),
      ];
    });
    return lez;
  }
  return { crea };
})();
