/* Lezione 1: equilibrio e stabilità statica (Modulo 1). Contenuti, formule ed esercizi dalle slide 2-47.
   La Prova è il laboratorio «Stabilità trasversale» (Esperienze VR, da una bozza di Cristiano Barra)
   portato nel libro: stessa fisica (fisica.js), disegno e comandi del libro, anche nel visore.
   La nave da carico è disegnata apposta (L 120 m, B 18 m, D 12 m): i suoi numeri sono calcolati dalla
   forma disegnata, non sono dati delle slide e non entrano negli esercizi. Il prometacentro si chiama H,
   come nelle slide (nel laboratorio da solo era Mθ) */
(function () {
  const N = 1;
  const { COL, etichetta, pedana, maniglia, cuoci } = Tavola;
  const { C } = Pagina;
  const F = Fisica;
  const V3 = THREE.Vector3;

  const num = (v, d = 1) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d).replace('.', ',').replace('-', '−');
  const segno = (v, d = 2) => (v > 0.5 * 10 ** -d ? '+' : '') + num(v, d);
  const mila = (v) => (v < -0.5 ? '−' : '') + String(Math.round(Math.abs(v))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  /* La nave e la sua fisica ------------------------------------------------------------------------ */
  const NAVE = F.nave({ L: 120, B: 18, D: 12, R: 2, cavallino: 2 });
  const mod = new F.Modello(NAVE);
  const DREF = 12000; const SMORZ = 0.06; const ONDA = 0.14; const MEZZO = NAVE.L / 2;
  // Le tabelle di un dislocamento costano: si tengono tutte quelle già calcolate
  const tabelle = new Map();
  function imposta(d) {
    if (mod.delta === d) return;
    const t = tabelle.get(d);
    if (t) { Object.assign(mod, t); return; }
    mod.imposta(d);
    tabelle.set(d, { delta: mod.delta, V: mod.V, T: mod.T, h: mod.h, tab: mod.tab });
  }
  let KM_REF = null;
  function kmRef() {
    if (KM_REF === null) { const d0 = mod.delta; imposta(DREF); KM_REF = mod.h.KM; if (d0 !== null) imposta(d0); }
    return KM_REF;
  }

  const s = { delta: DREF, KG: null, theta: 0, omega: 0, rolla: false, veloce: true, vista: 'sezione', partenza: 0, visti: {}, ridis: 0, curva: null, c: null, grado: 0 };
  const avvolgi = (d) => { let x = d; while (x > 180) x -= 360; while (x <= -180) x += 360; return x; };

  function ricalcola() {
    if (s.KG === null) s.KG = Math.round((kmRef() - 1.2) * 100) / 100;
    imposta(s.delta);
    if (!s.curva) s.curva = mod.curva(s.KG);
    const it = mod.interp(s.theta); const th = F.rad(s.theta); const h = mod.h;
    const GZ = it.KN - s.KG * Math.sin(th);
    s.c = {
      T: mod.T, KB: h.KB, BM: h.BM, KM: h.KM, GM: h.KM - s.KG, th, w: it.w, KN: it.KN, By: it.By, GZ,
      Ms: s.delta * GZ, KMt: mod.KMtheta(s.theta), periodo: mod.periodo(h.KM - s.KG), sez: mod.sezione(s.theta, it.w),
    };
    posa();
    return s.c;
  }
  const calc = () => s.c || ricalcola();

  // Lo stato della nave in parole (come nel laboratorio)
  function descrivi() {
    const c = calc(); const cv = s.curva; const GM = c.GM; const a = Math.abs(s.theta);
    const gzv = c.GZ * (s.theta >= 0 ? 1 : -1);
    let t; let colore;
    if (a > 150) { t = 'Scuffiata: la nave è capovolta'; colore = C.rosso; } else if (cv.scomparsa !== null && a > cv.scomparsa) { t = 'Scuffia: oltre l\'angolo di stabilità nulla'; colore = C.rosso; } else if (GM >= 2) { t = 'Nave dura (GM grande)'; colore = C.ink; } else if (GM >= 0.5) { t = 'Nave stabile'; colore = C.verde; } else if (GM >= 0.05) { t = 'Nave cedevole (GM piccola)'; colore = C.ink; } else if (GM > -0.05) { t = 'Equilibrio indifferente (GM ≈ 0)'; colore = C.ocraT; } else if (cv.ingavonamento !== null) { t = `Nave ingavonata a ±${num(cv.ingavonamento)}°`; colore = C.ocraT; } else { t = 'Instabile: scuffia'; colore = C.rosso; }
    let fr;
    if (a > 150) fr = 'Ha superato l\'angolo di stabilità nulla e galleggia a chiglia in su. Scegli un\'altra condizione per raddrizzarla.';
    else if (a < 0.3) {
      if (GM >= 0.05) fr = 'Nave dritta: G e B sulla stessa verticale, nessun momento. Se la sbandi, MS la riporta dritta.';
      else if (GM > -0.05) fr = 'Nave dritta, ma per piccoli angoli non nasce alcun momento che la raddrizzi.';
      else fr = 'Equilibrio instabile: basta un piccolo sbandamento e MS la inclina ancora di più.';
    } else if (gzv > 0.005) fr = `MS = ${mila(Math.abs(c.Ms))} t·m è raddrizzante: riporta la nave verso la posizione dritta.`;
    else if (gzv < -0.005) fr = `MS = ${mila(Math.abs(c.Ms))} t·m è sbandante: inclina la nave ancora di più.`;
    else fr = 'GZ ≈ 0: a questo angolo la nave è in equilibrio.';
    if (a < 150 && c.sez.ponteInAcqua) fr += ' Il ponte è in acqua.';
    if (a < 150 && c.sez.sentinaFuori) fr += ' Il ginocchio è fuori dall\'acqua.';
    return { t, colore, frase: fr };
  }

  /* Missioni, domande ed esercizi ------------------------------------------------------------------ */
  const MISSIONI = [
    { id: 'torna', testo: 'Sbanda la nave di almeno 5° e lasciala andare.' },
    { id: 'instabile', testo: 'Alza G sopra M e lasciala andare.' },
    { id: 'indiff', testo: 'Porta G su M: equilibrio indifferente.' },
    { id: 'ingav', testo: 'Con GM negativa, trova l\'angolo di ingavonamento.' },
    { id: 'periodo', testo: 'Fai rollare una nave dura e una cedevole.' },
    { id: 'prometa', testo: 'Sbanda oltre 30° e guarda H staccarsi da M.' },
  ];
  const QUIZ = [
    { n: 11, testo: 'Una palla in cima a una collinetta, spinta, rotola via. L\'equilibrio era…', scelte: ['stabile', 'instabile', 'indifferente'], giusta: 1, perche: 'Raggiunge una posizione nuova: equilibrio instabile (unstable equilibrium). Slide 5.' },
    { n: 12, testo: 'Un piano di carico errato inclina la nave. È un\'inclinazione…', scelte: ['temporanea, heel', 'permanente, list', 'di evoluzione'], giusta: 1, perche: 'Causa interna e duratura: list. Slide 7.' },
    { n: 13, testo: 'Un corpo totalmente immerso è stabile se…', scelte: ['G sta sotto B', 'G sta sopra B', 'G coincide con B'], giusta: 0, perche: 'Nel sottomarino B non si sposta. Slide 8.' },
    { n: 14, testo: 'Il metacentro M è l\'incontro tra la nuova retta d\'azione della spinta e…', scelte: ['la verticale iniziale per B', 'il galleggiamento', 'la chiglia'], giusta: 0, perche: 'Slide 14.' },
    { n: 15, testo: 'A parità di lunghezza raddoppi la larghezza del galleggiamento. Ix diventa circa…', scelte: ['2 volte', '4 volte', '8 volte'], giusta: 2, perche: 'Le semilarghezze compaiono al cubo. Slide 17.' },
    { n: 16, testo: 'Una nave con GM grande è…', scelte: ['cedevole', 'dura', 'ingavonata'], giusta: 1, perche: 'Reagisce in modo pronto e brusco: moti violenti. Slide 29.' },
    { n: 17, testo: 'La nave è ingavonata. Come si corregge?', scelte: ['Pesi sul lato opposto', 'Abbassando G', 'Alzando G'], giusta: 1, perche: 'Spostare pesi sul lato opposto è un errore imperdonabile. Slide 35.' },
    { n: 18, testo: 'Fino a quando vale la formula Wall-Sided?', scelte: ['Sempre', 'Ponte asciutto, ginocchio immerso', 'Solo sotto 1°'], giusta: 1, perche: 'Finché si immergono ed emergono i fianchi dritti. Slide 27.' },
  ];
  // Esercizi e risultati delle slide 45-47, esempi delle slide 43 e 44
  const CALCOLI = [
    { n: 1, g: 1, testo: 'Δ = 12 000 t, KM = 8,40 m, KG = 7,20 m. Calcola l\'altezza metacentrica e il momento di stabilità a 8°. {{slide 45}}', campi: [['GM', 1.2, 0.005, 'm'], ['MS', 2004, 3, 't·m']], soluzione: 'GM = KM − KG = 8,40 − 7,20 = 1,20 m; MS = Δ · GM · sin φ = 12 000 · 1,20 · sin 8° ≈ 2 004 t·m' },
    { n: 2, g: 1, testo: 'Ix = 48 000 m⁴, ∇ = 9 600 m³, KB = 3,20 m, KG = 8,50 m. Calcola BM e KM, poi di quanto G sta sopra M. {{slide 45}}', campi: [['BM', 5, 0.005, 'm'], ['KM', 8.2, 0.005, 'm'], ['G sopra M di', 0.3, 0.005, 'm']], soluzione: 'BM = 48 000 / 9 600 = 5,00 m; KM = KB + BM = 8,20 m; GM = 8,20 − 8,50 = −0,30 m: G sta 0,30 m sopra M, nave ingavonata' },
    { n: 3, g: 1, testo: 'Δ = 15 000 t, KN(30°) = 4,10 m, KG = 6,80 m. Calcola GZ e MS a 30° con Benjamin-Spence. {{slide 45}}', campi: [['GZ', 0.7, 0.005, 'm'], ['MS', 10500, 5, 't·m']], soluzione: 'GZ = 4,10 − 6,80 · sin 30° = 4,10 − 3,40 = 0,70 m; MS = 15 000 · 0,70 = 10 500 t·m' },
    { n: 4, g: 2, testo: 'Δ = 20 000 t, GML = 180 m, L = 150 m. Calcola il momento unitario d\'assetto. {{slide 46}}', campi: [['MCTC', 240, 0.5, 't·m/cm']], soluzione: 'MCTC = 20 000 · 180 / (100 · 150) = 240 t·m/cm' },
    { n: 5, g: 2, testo: 'La nave dell\'esercizio 4 è in chiglia piana (even keel), con XB − XG = +0,30 m. Calcola il momento d\'assetto e l\'assetto. {{slide 46}}', campi: [['Mx', 6000, 1, 't·m'], ['TRIM', 25, 0.1, 'cm']], soluzione: 'Mx = 20 000 · 0,30 = 6 000 t·m; CT = 6 000 / 240 = 25 cm appoppante' },
    { n: 6, g: 2, testo: 'MCTC = 600 t·m/cm: che momento d\'assetto serve per una variazione di assetto di 15 cm? {{slide 44}}', campi: [['Mx', 9000, 1, 't·m']], soluzione: 'Mx = MCTC · CT = 600 · 15 = 9 000 t·m' },
    { n: 7, g: 2, testo: '200 t spostate verso poppa di 55 m, MCTC ≈ 171 t·m/cm. Calcola il momento d\'assetto e la variazione di assetto. {{slide 43}}', campi: [['Mx', 11000, 1, 't·m'], ['CT', 64, 1, 'cm']], soluzione: 'Mx = 200 · 55 = 11 000 t·m; CT = 11 000 / 171 ≈ 64 cm, appoppante' },
  ];
  const lez = Lezione.crea({ n: N, missioni: MISSIONI, quiz: QUIZ, calcoli: CALCOLI });

  /* Il modello 3D: x lungo la nave (0 a poppa, 120 a prua), y in su dalla chiglia K, z a dritta -------- */
  const T = Scafo.TINTE;
  const X = (xi) => (xi + 1) * MEZZO;
  const ponteA = (xl) => NAVE.param(xl / MEZZO).D; // quota del ponte, xl dalla sezione maestra
  const tinta = (y) => (y < 6.9 ? T.carena : y < 7.5 ? T.bagnasciuga : T.murata);
  function contorno(xi) {
    const p = NAVE.param(xi); const ys = F.quote(p, 14, 6); const loop = [];
    for (let k = ys.length - 1; k >= 0; k--) loop.push([-F.mezza(p, ys[k]), ys[k]]);
    for (let k = 0; k < ys.length; k++) loop.push([F.mezza(p, ys[k]), ys[k]]);
    return { p, loop };
  }
  function mezzoScafo(xi0, xi1, n) {
    const g = new THREE.Group(); const pos = []; const ind = []; const dk = []; const dki = []; let M = 0;
    for (let i = 0; i < n; i++) {
      const xi = xi0 + ((xi1 - xi0) * i) / (n - 1); const c = contorno(xi); const x = X(xi);
      M = c.loop.length;
      c.loop.forEach((q) => pos.push(x, q[1], q[0]));
      dk.push(x, c.p.D + 0.03, -c.p.hTop, x, c.p.D + 0.03, c.p.hTop);
    }
    for (let i = 0; i < n - 1; i++) {
      for (let k = 0; k < M - 1; k++) { const a = i * M + k; const b = (i + 1) * M + k; ind.push(a, b, a + 1, b, b + 1, a + 1); }
      const p0 = i * 2; dki.push(p0, p0 + 2, p0 + 1, p0 + 2, p0 + 3, p0 + 1);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(ind);
    g.add(new THREE.Mesh(cuoci(geo, (x, y) => tinta(y), true), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.Float32BufferAttribute(dk, 3)); gp.setIndex(dki);
    g.add(new THREE.Mesh(cuoci(gp, T.ponte), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    return g;
  }
  // Una sezione chiusa (contorno nel piano z, y) messa di traverso alla quota x
  function tappo(punti, x) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(punti.map((q) => new THREE.Vector2(q[0], q[1]))));
    g.rotateY(-Math.PI / 2); g.translate(x, 0, 0);
    return g;
  }
  // Sovrastrutture: un solo oggetto, luce cotta nei colori (come Scafo.sovrastrutture)
  function casse(lista) {
    const pos = []; const col = []; const ind = []; const c = new THREE.Color();
    const faccia = (a, b, d, e, hex, luce) => {
      const o = pos.length / 3; c.set(hex);
      [a, b, d, e].forEach((v) => { pos.push(...v); col.push(c.r * luce, c.g * luce, c.b * luce); });
      ind.push(o, o + 1, o + 2, o, o + 2, o + 3);
    };
    lista.forEach(([x0, x1, y0, y1, z0, z1, hex]) => {
      faccia([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hex, 1);
      faccia([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex, 0.88);
      faccia([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex, 0.74);
      faccia([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex, 0.94);
      faccia([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex, 0.66);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(ind);
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  }
  // Pezzo del laboratorio: larghezza w, altezza h, lunghezza d, centro trasversale zt, base y, centro xl
  const B = (w, h, d, zt, y, xl, hex) => [MEZZO + xl - d / 2, MEZZO + xl + d / 2, y, y + h, zt - w / 2, zt + w / 2, hex];
  function boccaporta(xl) { const y = ponteA(xl); return [B(13.4, 1.2, 13.4, 0, y, xl, T.ponte), B(13, 0.7, 13, 0, y + 1.2, xl, '#A44A2C')]; }
  function gru(xl) { const y = ponteA(xl); return [B(2.2, 7, 2.2, 0, y, xl, '#C7B07A'), B(2.6, 2.2, 3, 0, y + 7, xl, '#C7B07A')]; }
  function sovraPoppa() {
    const y0 = ponteA(-51);
    return casse([
      B(14, 2.8, 10, 0, y0, -51, T.tuga), B(13, 2.8, 9, 0, y0 + 2.8, -51.5, T.tuga), B(12, 2.8, 8, 0, y0 + 5.6, -52, T.tuga),
      B(13, 2.6, 6, 0, y0 + 8.4, -49.5, T.tuga), B(19, 2.6, 2.5, 0, y0 + 8.4, -47.75, T.tuga),
      B(12.5, 0.9, 0.2, 0, y0 + 1.1, -46, T.finestra), B(11.5, 0.9, 0.2, 0, y0 + 3.9, -47, T.finestra),
      B(10.5, 0.9, 0.2, 0, y0 + 6.7, -48, T.finestra), B(18.2, 1.1, 0.2, 0, y0 + 9.4, -46.45, T.finestra),
      B(4, 5.8, 5, 0, y0 + 8.4, -54.5, T.fumaiolo), B(4.05, 1.2, 5.05, 0, y0 + 14.2, -54.5, T.fascia),
      B(2.2, 2.2, 7, 7.6, y0 + 3.4, -51, '#F26B1D'), B(2.2, 2.2, 7, -7.6, y0 + 3.4, -51, '#F26B1D'),
      ...boccaporta(-34), ...boccaporta(-16), ...gru(-25),
    ]);
  }
  function sovraPrua() {
    return casse([...boccaporta(16), ...boccaporta(34), ...gru(25), B(0.7, 10, 0.7, 0, ponteA(50), 50, T.tuga), B(6, 1.4, 6, 0, ponteA(56), 54.5, T.ponte)]);
  }

  // Segni sopra a tutto: punti, frecce, rette d'azione e braccio GZ si vedono anche attraverso lo scafo
  const sopra = (colore, extra) => new THREE.MeshBasicMaterial({ color: colore, depthTest: false, transparent: true, ...extra });
  const SU = new V3(0, 1, 0);
  function stendi(m, a, b) {
    const d = new V3().subVectors(b, a); const l = d.length();
    m.visible = l > 1e-3;
    if (!m.visible) return;
    m.position.copy(a); m.quaternion.setFromUnitVectors(SU, d.divideScalar(l)); m.scale.set(1, l, 1);
  }
  // La sezione maestra si guarda da poppa verso prua: la dritta resta a destra, come sul cursore.
  // Nella vista «sezione» c'è solo la metà prodiera; i segni stanno appena a poppa del taglio
  const XS = MEZZO - 0.6;
  const copie = [];

  function nave(k, prese) {
    const kk = k > 1 ? 2.4 : 1; // nel modellino i segni sono più grossi, o sparirebbero
    const radice = new THREE.Group();
    const perno = new THREE.Group(); radice.add(perno); // ruota con lo sbandamento: origine nella chiglia K
    const poppa = mezzoScafo(-1, 0, 44); const prua = mezzoScafo(0, 1, 44);
    poppa.add(sovraPoppa()); prua.add(sovraPrua());
    const sezione = contorno(0).loop;
    const taglio = new THREE.Mesh(tappo(sezione, MEZZO - 0.02), new THREE.MeshBasicMaterial({ color: 0x5B6B7C, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    prua.add(taglio);
    poppa.add(new THREE.Mesh(cuoci(tappo(contorno(-1).loop, 0.01), (x, y) => tinta(y)), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    perno.add(poppa, prua);
    // Asse di simmetria della sezione: gira con la nave
    const asse = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * kk, 0.07 * kk, 1, 6).translate(0, 0.5, 0), sopra(0x5B6B7C, { opacity: 0.85 }));
    asse.renderOrder = 18; stendi(asse, new V3(XS, -3, 0), new V3(XS, NAVE.D + 14, 0)); perno.add(asse);
    // Sfera d'oro sopra la nave: si inclina girandola attorno all'asse longitudinale
    const presa = maniglia(k > 1 ? 4 : 1.7, 'sbanda');
    presa.position.set(MEZZO, NAVE.D + 7, 0);
    presa.userData.vincolo = { giro: [1, 0, 0], centro: [MEZZO, 0, 0] };
    perno.add(presa); prese.push(presa);

    // Parte immersa della sezione maestra, ridisegnata a ogni angolo
    const carena = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: COL.acqua, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
    carena.renderOrder = 6; radice.add(carena);

    const segni = new THREE.Group(); radice.add(segni);
    const punto = (col, r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r * kk, 14, 10), sopra(col)); m.renderOrder = 24; segni.add(m); return m; };
    const barra = (col, r, op) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * kk, r * kk, 1, 6).translate(0, 0.5, 0), sopra(col, op ? { opacity: op } : {})); m.renderOrder = 20; segni.add(m); return m; };
    const testo = (t, col) => { const e = etichetta(t, k > 1 ? 3.4 : 2.2, col); e.material.depthTest = false; e.renderOrder = 30; segni.add(e); return e; };
    const freccia = (col) => {
      const asta = barra(col, 0.16);
      const punta = new THREE.Mesh(new THREE.ConeGeometry(0.65 * kk, 1.7 * kk, 12), sopra(col)); punta.renderOrder = 21; segni.add(punta);
      return { asta, punta };
    };
    const P = {
      K: punto(0x0B2545, 0.38), B0: punto(0x2E7DB5, 0.38), B1: punto(0x1C5E8C, 0.5), G: punto(0xB3362B, 0.55),
      M: punto(0xC9A227, 0.5), H: punto(0x5B6B7C, 0.45), Z: punto(0x0B2545, 0.32),
      rP: barra(0xB3362B, 0.07, 0.55), rS: barra(0x2F7A55, 0.07, 0.55), gz: barra(0xC9A227, 0.2),
      peso: freccia(0xB3362B), spinta: freccia(0x2F7A55),
    };
    const E = {
      K: testo('K', '#0B2545'), B0: testo('B', '#2E7DB5'), B1: testo('B₁', '#1C5E8C'), G: testo('G', '#B3362B'),
      M: testo('M', '#8C7020'), H: testo('H', '#5B6B7C'), Z: testo('Z', '#0B2545'), GZ: testo('GZ', '#8C7020'),
      peso: testo('Δ', '#B3362B'), spinta: testo('S', '#2F7A55'),
    };
    copie.push({ k, kk, perno, poppa, taglio, carena, P, E });
    return radice;
  }

  function punta(fr, a, b) {
    const d = new V3().subVectors(b, a); const l = d.length(); const dir = d.clone().divideScalar(l);
    const hc = fr.punta.geometry.parameters.height;
    stendi(fr.asta, a, new V3().copy(b).addScaledVector(dir, -hc * 0.9));
    fr.punta.position.copy(b).addScaledVector(dir, -hc / 2); fr.punta.quaternion.setFromUnitVectors(SU, dir);
  }

  function posa() {
    const c = s.c; if (!c) return;
    const th = c.th; const ox = -s.KG * Math.sin(th); const oy = -c.w;
    const daNave = (zt, y) => { const r = F.ruota(zt, y, th); return new V3(XS, r[1] + oy, r[0] + ox); };
    const K = daNave(0, 0); const B0 = daNave(0, c.KB); const G = daNave(0, s.KG); const M = daNave(0, c.KM);
    const B1 = new V3(XS, c.By + oy, c.KN + ox); const Z = new V3(XS, G.y, B1.z);
    const conH = c.KMt !== null && Math.abs(s.theta) >= 2 && c.KMt > -8 && c.KMt < NAVE.D + 22;
    const H = conH ? daNave(0, c.KMt) : null;
    const lato = s.theta >= 0 ? 1 : -1; const L = 4 + (3 * (s.delta - 6000)) / 9000;
    const sub = c.sez.sub.length > 2 ? c.sez.sub.map((p) => [p[0] + ox, p[1] + oy]) : null;
    const alto = Math.max(G.y, M.y, B1.y, H ? H.y : -99) + 3; const basso = Math.min(B1.y - L, G.y - L) - 2;
    copie.forEach((cp) => {
      const { P, E, kk } = cp; const o = kk > 1 ? 1.5 : 1;
      cp.perno.rotation.x = th; cp.perno.position.set(0, oy, ox);
      cp.carena.geometry.dispose();
      cp.carena.geometry = sub ? tappo(sub, MEZZO - 0.3) : new THREE.BufferGeometry();
      cp.carena.visible = !!sub && s.vista === 'sezione';
      P.K.position.copy(K); P.B0.position.copy(B0); P.G.position.copy(G); P.M.position.copy(M); P.B1.position.copy(B1); P.Z.position.copy(Z);
      E.K.position.set(XS, K.y - 1.6 * o, K.z - 1.4 * o);
      E.B0.position.set(XS, B0.y, B0.z - lato * 1.9 * o);
      E.G.position.set(XS, G.y + 1.1 * o, G.z - lato * 2.4 * o);
      E.M.position.set(XS, M.y + 0.6 * o, M.z - lato * 2 * o);
      E.B1.position.set(XS, B1.y + 0.4 * o, B1.z + lato * 2.2 * o);
      P.H.visible = E.H.visible = !!H;
      if (H) { P.H.position.copy(H); E.H.position.set(XS, H.y + 0.6 * o, H.z + lato * 2 * o); }
      punta(P.peso, G, new V3(XS, G.y - L, G.z));
      punta(P.spinta, new V3(XS, B1.y - L, B1.z), B1);
      E.peso.position.set(XS, G.y - L * 0.75, G.z - lato * 1.6 * o);
      E.spinta.position.set(XS, B1.y - L * 0.7, B1.z + lato * 1.6 * o);
      stendi(P.rP, new V3(XS, basso, G.z), new V3(XS, alto, G.z));
      stendi(P.rS, new V3(XS, B1.y - L, B1.z), new V3(XS, alto, B1.z));
      const lungo = Math.abs(Z.z - G.z) > 0.05;
      P.gz.visible = P.Z.visible = E.Z.visible = E.GZ.visible = lungo;
      if (lungo) {
        stendi(P.gz, G, Z);
        E.Z.position.set(XS, Z.y - 1.4 * o, Z.z + (Z.z > G.z ? 1 : -1) * 1.2 * o);
        E.GZ.position.set(XS, G.y - 1.6 * o, (G.z + Z.z) / 2);
      }
    });
  }

  const VISTE = {
    sezione: () => ({ target: new V3(MEZZO, 1, 0), theta: -Math.PI / 2 + 0.12, phi: 1.5, r: 38 }),
    intera: () => ({ target: new V3(MEZZO, 3, 0), theta: 0.75, phi: 1.2, r: 180 }),
  };
  function mostraVista(v, gira) {
    s.vista = v;
    copie.forEach((cp) => { cp.poppa.visible = v === 'intera'; cp.taglio.visible = v === 'sezione'; });
    posa();
    if (gira) Motore.vista(VISTE[v]());
  }

  let mondo = null;
  function creaMondo() {
    if (mondo) return mondo;
    const prese = { schermo: [], mini: [] };
    const radice = new THREE.Group(); radice.add(nave(1, prese.schermo), Scafo.mare());
    const SC = 0.01; const mini = new THREE.Group();
    mini.add(nave(5, prese.mini));
    const vasca = new THREE.Mesh(new THREE.CircleGeometry(72, 64), new THREE.MeshBasicMaterial({ color: COL.acqua, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }));
    vasca.rotation.x = -Math.PI / 2; vasca.position.set(MEZZO, 0, 0);
    const bordo = new THREE.Mesh(new THREE.RingGeometry(71, 72, 64), new THREE.MeshBasicMaterial({ color: COL.acqua, side: THREE.DoubleSide }));
    bordo.rotation.x = -Math.PI / 2; bordo.position.set(MEZZO, 0.02, 0);
    mini.add(vasca, bordo);
    mini.scale.setScalar(SC); mini.position.set(-MEZZO * SC, 0, 0);
    const stazioni = [
      { pedana: pedana(15, 0, 'a poppa'), pos: new V3(15, 0.25, 0), yaw: -Math.PI / 2 },
      { pedana: pedana(MEZZO, 42, 'a dritta'), pos: new V3(MEZZO, 0.25, 42), yaw: 0 },
    ];
    stazioni.forEach((st) => { st.pedana.visible = false; });
    mondo = {
      radice, modellino: mini, stazioni, vistaIniziale: () => VISTE[s.vista](),
      tocchi: (v) => (v === 'mini' ? prese.mini : v === 'vera' ? [] : prese.schermo),
      trascina(id, dx, dy, info) {
        if (id !== 'sbanda') return;
        s.rolla = false; s.omega = 0;
        s.theta = avvolgi(s.theta + (info && info.ang !== undefined ? F.deg(info.ang) : dx * 0.1));
        ricalcola(); controlla();
        if (Math.round(s.theta) !== s.grado) { s.grado = Math.round(s.theta); Motore.ridisegna(); }
      },
      frame(dt) {
        if (!s.rolla) return false;
        // A grandezza vera la nave sta ferma: il rollio si guarda solo sul modellino (design.md)
        if (Motore.presente() && Motore.scalaVera()) return false;
        const t = Math.min(dt, 0.1) * (s.veloce ? 4 : 1); const n = Math.max(1, Math.ceil(t / 0.01)); const h = t / n;
        const k2 = mod.k * mod.k; let dg = s.theta;
        for (let i = 0; i < n; i++) {
          const a = (-F.G * mod.gz(dg, s.KG)) / k2 - SMORZ * s.omega;
          s.omega += a * h; dg = avvolgi(dg + F.deg(s.omega * h));
        }
        s.theta = dg; ricalcola();
        const nuove = controlla();
        // Ferma da sola quando è in equilibrio stabile (GZ cresce con θ), non in cima a un equilibrio instabile
        const stabile = mod.gz(s.theta + 0.5, s.KG) - mod.gz(s.theta - 0.5, s.KG) > 0;
        if (stabile && Math.abs(s.omega) < 0.0015 && Math.abs(s.c.GZ) < 0.003) { s.rolla = false; s.omega = 0; }
        s.ridis += dt;
        if (nuove || !s.rolla || s.ridis > 0.25) { s.ridis = 0; Motore.ridisegna(); }
        return true;
      },
    };
    ricalcola(); mostraVista(s.vista, false);
    return mondo;
  }

  // Le missioni si controllano a ogni passo: restituisce true se ne è stata appena completata una
  function controlla() {
    const c = s.c; const cv = s.curva; const a = Math.abs(s.theta); const prima = lez.fatte.size;
    if (s.rolla && c.GM > 0.05 && s.partenza >= 5 && a < 1) lez.completa('torna');
    if (s.rolla && c.GM < -0.05 && s.partenza < 3 && a > 5) lez.completa('instabile');
    if (Math.abs(c.GM) <= 0.05) lez.completa('indiff');
    if (s.rolla && c.GM < -0.05 && cv.ingavonamento !== null && Math.abs(a - cv.ingavonamento) < 1) lez.completa('ingav');
    if (s.rolla && c.GM >= 2) s.visti.dura = true;
    if (s.rolla && c.GM > 0.05 && c.GM <= 0.5) s.visti.cedevole = true;
    if (s.visti.dura && s.visti.cedevole) lez.completa('periodo');
    if (a >= 30 && a < 90 && c.GM > 0.05 && c.KMt !== null && Math.abs(c.KMt - c.KM) > 0.3) lez.completa('prometa');
    return lez.fatte.size !== prima;
  }

  // Condizioni tipiche del laboratorio: GM voluta con Δ = 12 000 t, sbandamento di partenza
  const PRESET = { dura: [3, 15], equilibrata: [1.2, 0], cedevole: [0.35, 15], indifferente: [0, 10], ingavonata: [-0.3, 0.5], scuffia: [-1.5, 0.5] };
  function comandi(id) {
    const th = Lezione.letto(id, 'th', -180, 180, 0.5);
    if (th !== null) { if (th !== 'fine') { s.rolla = false; s.omega = 0; s.theta = th; ricalcola(); controlla(); } return; }
    const kg = Lezione.letto(id, 'kg', 3, 10, 0.05);
    if (kg !== null) { if (kg !== 'fine') { s.KG = Math.round(kg * 100) / 100; s.curva = null; ricalcola(); controlla(); } return; }
    const dl = Lezione.letto(id, 'dl', 6000, 15000, 250);
    if (dl !== null) { if (dl !== 'fine' && dl !== s.delta) { s.delta = dl; s.curva = null; ricalcola(); controlla(); } return; }
    if (id === 'lascia:sbanda') { if (Math.abs(s.theta) >= 2) { s.rolla = true; s.omega = 0; s.partenza = Math.abs(s.theta); } return; }
    if (id === 'r:rolla') { s.rolla = !s.rolla; s.omega = 0; if (s.rolla) s.partenza = Math.abs(s.theta); return; }
    if (id === 'r:onda') { if (!s.rolla) s.partenza = Math.abs(s.theta); s.rolla = true; s.omega += ONDA; return; }
    if (id === 'r:veloce') { s.veloce = !s.veloce; return; }
    if (id.startsWith('v:')) { mostraVista(id.slice(2), true); return; }
    if (id === 'lab:apri') { location.href = `laboratorio.html?m=stabilita&da=1${s.preset ? `&c=${s.preset}` : ''}`; return; }
    if (id.startsWith('c:')) {
      const [gm, t0] = PRESET[id.slice(2)];
      s.delta = DREF; s.KG = Math.round((kmRef() - gm) * 1000) / 1000; s.theta = t0; s.omega = 0;
      s.rolla = true; s.partenza = t0; s.curva = null; s.preset = id.slice(2);
      ricalcola(); controlla();
    }
  }

  /* Disegni sulla pagina ---------------------------------------------------------------------------- */
  // Le tre palle della slide 5: conca, collinetta, piano
  function palle(c, x, y, w, h) {
    const cw = w / 3; const base = y + h - 70; const r = 30;
    c.lineWidth = 6; c.strokeStyle = C.ink;
    [['stabile', 1], ['instabile', -1], ['indifferente', 0]].forEach(([nome, verso], i) => {
      const x0 = x + i * cw + 20; const x1 = x + (i + 1) * cw - 20; const xm = (x0 + x1) / 2;
      // conca: estremi alti e fondo a base; collinetta: estremi a base e cima 110 px sopra
      c.beginPath();
      if (verso === 0) { c.moveTo(x0, base); c.lineTo(x1, base); } else { c.moveTo(x0, verso === 1 ? base - 110 : base); c.quadraticCurveTo(xm, verso === 1 ? base + 110 : base - 220, x1, verso === 1 ? base - 110 : base); }
      c.stroke();
      const yb = verso === 1 ? base - r - 3 : verso === -1 ? base - 110 - r - 3 : base - r - 3;
      c.fillStyle = C.ocra; c.beginPath(); c.arc(xm, yb, r, 0, Math.PI * 2); c.fill(); c.stroke();
      c.font = Pagina.font('c', 48); c.fillStyle = C.ink2; c.textAlign = 'center'; c.fillText(nome, xm, y + h - 8); c.textAlign = 'left';
    });
  }
  // Parte di un poligono sotto la quota yw (y della tela verso il basso) e suo baricentro
  function sottoAcqua(poli, yw) {
    const out = [];
    poli.forEach((a, i) => {
      const b = poli[(i + 1) % poli.length]; const ina = a[1] >= yw; const inb = b[1] >= yw;
      if (ina) out.push(a);
      if (ina !== inb) { const t = (yw - a[1]) / (b[1] - a[1]); out.push([a[0] + t * (b[0] - a[0]), yw]); }
    });
    let A = 0; let cx = 0; let cy = 0;
    out.forEach((p, i) => { const q = out[(i + 1) % out.length]; const cr = p[0] * q[1] - q[0] * p[1]; A += cr; cx += (p[0] + q[0]) * cr; cy += (p[1] + q[1]) * cr; });
    return { poli: out, x: cx / (3 * A), y: cy / (3 * A) };
  }
  function puntino(c, px, py, col, nome, dx) {
    c.fillStyle = col; c.beginPath(); c.arc(px, py, 13, 0, Math.PI * 2); c.fill();
    c.font = Pagina.font('b', 40); c.fillText(nome, px + dx, py + 14);
  }
  function verticale(c, px, y0, y1, col) {
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 6; c.beginPath(); c.moveTo(px, y0); c.lineTo(px, y1); c.stroke();
    const v = y1 > y0 ? 1 : -1; c.beginPath(); c.moveTo(px, y1); c.lineTo(px - 14, y1 - v * 26); c.lineTo(px + 14, y1 - v * 26); c.closePath(); c.fill();
  }
  // Slide 8: sottomarino con G sotto B; nave inclinata con B spostato verso il lato immerso
  function sottomarino(c, x, y, w, h) {
    const mare = '#BFD8EA';
    // Sottomarino
    const cx = x + w * 0.24; const cy = y + h * 0.52; const R = 120;
    c.fillStyle = mare; c.fillRect(x, y + 40, w * 0.46, h - 110);
    c.fillStyle = C.carta; c.strokeStyle = C.ink; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill(); c.stroke();
    puntino(c, cx, cy, C.acqua, 'B', 22); puntino(c, cx, cy + 60, C.rosso, 'G', 22);
    // Nave inclinata di 18°: sezione rettangolare, galleggiamento orizzontale
    const nx = x + w * 0.74; const ny = y + h * 0.46; const a = (25 * Math.PI) / 180; const bw = 150; const bh = 105;
    const rot = (px, py) => [nx + px * Math.cos(a) - py * Math.sin(a), ny + px * Math.sin(a) + py * Math.cos(a)];
    const rett = [rot(-bw, -bh), rot(bw, -bh), rot(bw, bh), rot(-bw, bh)];
    c.fillStyle = mare; c.fillRect(x + w * 0.52, ny + 30, w * 0.48, h - 140 - (ny - y - 40));
    const im = sottoAcqua(rett, ny + 30);
    c.fillStyle = C.carta; c.strokeStyle = C.ink; c.lineWidth = 6;
    c.beginPath(); rett.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill();
    c.fillStyle = 'rgba(46,125,181,0.35)'; c.beginPath(); im.poli.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill();
    c.beginPath(); rett.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.stroke();
    const G = rot(0, -5);
    verticale(c, G[0], G[1], G[1] + 150, C.rosso); verticale(c, im.x, im.y + 130, im.y, C.verde);
    puntino(c, G[0], G[1], C.rosso, 'G', -52); puntino(c, im.x, im.y, C.acqua, 'B′', 20);
    c.font = Pagina.font('c', 44); c.fillStyle = C.ink2; c.textAlign = 'center';
    c.fillText('sottomarino', cx, y + h - 14); c.fillText('nave', nx, y + h - 14); c.textAlign = 'left';
  }
  // La curva GZ del laboratorio, con i colori della pagina
  function passoAsse(r) { const v = r / 4; const p = 10 ** Math.floor(Math.log10(v)); const q = v / p; return (q < 1.5 ? 1 : q < 3 ? 2 : q < 7 ? 5 : 10) * p; }
  function curvaGZ(c, x, y, w, h) {
    calc(); const cv = s.curva; const pt = cv.punti;
    let ymax = 0.2; let ymin = -0.2;
    pt.forEach((q) => { ymax = Math.max(ymax, q.gz); ymin = Math.min(ymin, q.gz); });
    if (cv.GM > 0) ymax = Math.max(ymax, cv.GM);
    const pad = (ymax - ymin) * 0.1; ymax += pad; ymin -= pad;
    const ml = 120; const mr = 20; const mt = 56; const mb = 64; const lw = w - ml - mr; const lh = h - mt - mb;
    const X2 = (d) => x + ml + (d / 180) * lw; const Y2 = (v) => y + mt + ((ymax - v) / (ymax - ymin)) * lh;
    const linea = (a, b, d, e) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); };
    c.fillStyle = C.carta; c.fillRect(x, y, w, h);
    const daQui = cv.scomparsa !== null ? cv.scomparsa : cv.siCapovolge ? 0 : null;
    if (daQui !== null) { c.fillStyle = 'rgba(179,54,43,0.10)'; c.fillRect(X2(daQui), y + mt, X2(180) - X2(daQui), lh); }
    c.font = Pagina.font('n', 36); c.fillStyle = C.ink2; c.strokeStyle = C.griglia; c.lineWidth = 2;
    c.textAlign = 'center';
    for (let d = 0; d <= 180; d += 30) { linea(X2(d), y + mt, X2(d), y + mt + lh); c.fillText(`${d}°`, X2(d), y + h - 16); }
    const st = passoAsse(ymax - ymin); c.textAlign = 'right';
    for (let v = Math.ceil(ymin / st) * st; v <= ymax; v += st) { linea(x + ml, Y2(v), x + ml + lw, Y2(v)); c.fillText(num(v, st < 0.1 ? 2 : 1), x + ml - 12, Y2(v) + 12); }
    c.textAlign = 'left'; c.font = Pagina.font('b', 36); c.fillStyle = C.ink; c.fillText('GZ (m)', x, y + 36);
    c.textAlign = 'right'; c.fillText('θ', x + ml + lw, y + 36); c.textAlign = 'left';
    c.strokeStyle = C.ink; c.lineWidth = 3; linea(x + ml, Y2(0), x + ml + lw, Y2(0));
    if (cv.angoloPonte !== null) { c.setLineDash([10, 8]); c.strokeStyle = C.acqua; c.lineWidth = 3; linea(X2(cv.angoloPonte), y + mt, X2(cv.angoloPonte), y + mt + lh); c.setLineDash([]); }
    if (Math.abs(cv.GM) > 0.01) {
      const R = 180 / Math.PI; c.strokeStyle = C.acqua; c.lineWidth = 3; c.setLineDash([12, 8]);
      linea(X2(0), Y2(0), X2(R), Y2(cv.GM)); c.setLineDash([4, 6]); linea(X2(R), Y2(0), X2(R), Y2(cv.GM)); c.setLineDash([]);
    }
    // Wall-Sided fino all'angolo di validità
    c.strokeStyle = C.ink2; c.lineWidth = 3; c.setLineDash([12, 9]); c.beginPath(); let primo = true;
    pt.forEach((q) => { if (q.murate === null || q.deg > cv.validita || q.murate > ymax || q.murate < ymin) return; if (primo) { c.moveTo(X2(q.deg), Y2(q.murate)); primo = false; } else c.lineTo(X2(q.deg), Y2(q.murate)); });
    c.stroke(); c.setLineDash([]);
    c.strokeStyle = C.ocra; c.lineWidth = 8; c.lineJoin = 'round'; c.beginPath();
    pt.forEach((q, i) => (i ? c.lineTo(X2(q.deg), Y2(q.gz)) : c.moveTo(X2(q.deg), Y2(q.gz)))); c.stroke();
    const a = Math.abs(s.theta); const g = s.c.GZ * (s.theta < 0 ? -1 : 1);
    c.fillStyle = C.carta; c.strokeStyle = C.rosso; c.lineWidth = 6; c.beginPath(); c.arc(X2(a), Y2(g), 14, 0, Math.PI * 2); c.fill(); c.stroke();
  }
  // Riassunto dei punti notevoli della curva, scritto sotto il disegno
  function notaCurva() {
    const cv = s.curva; const p = [];
    if (cv.max) p.push(`GZ max ${num(cv.max.gz, 2)} m a ${cv.max.deg}°`);
    if (cv.ingavonamento !== null) p.push(`ingavonamento ${num(cv.ingavonamento)}°`);
    if (cv.scomparsa !== null) p.push(`stabilità nulla ${num(cv.scomparsa)}°`);
    if (cv.siCapovolge) p.push('nessun angolo di equilibrio: scuffia');
    if (cv.angoloPonte !== null) p.push(`ponte in acqua a ${num(cv.angoloPonte)}°`);
    return p.join(' · ');
  }

  /* Le doppie pagine -------------------------------------------------------------------------------- */
  const RISPOSTE = { a: 'si capovolge', b: 'torna dritta', c: 'resta inclinata' };
  const ricorda = (p) => (p ? [{ t: 'nota', testo: `La tua previsione: ${RISPOSTE[p]}.` }] : []);
  function comandiRollio() {
    return { t: 'bottoni', h: 80, size: 34, lista: [{ id: 'r:rolla', testo: s.rolla ? 'Ferma' : 'Lascia andare', on: s.rolla }, { id: 'r:onda', testo: 'Onda al traverso' }, { id: 'r:veloce', testo: s.veloce ? 'Tempo ×4' : 'Tempo reale' }] };
  }
  const statoNave = () => { const d = descrivi(); return { t: 'riquadro', size: 34, colore: d.colore, testo: `**${d.t}.** ${d.frase}` }; };

  lez.registra(() => {
    const p = Libro.stato(N).prevedi;
    const c = calc();
    return [
      {
        passo: 0,
        sx: [
          { t: 'titolo', testo: 'Che cos\'è l\'equilibrio' },
          { t: 'p', testo: 'In fisica c\'è **equilibrio** (*balance*) quando sono nulle sia la somma di tutte le forze sia la somma di tutti i momenti. {{slide 4}}' },
          { t: 'formula', testo: 'ΣF = 0     ΣM = 0' },
          { t: 'p', size: 38, testo: 'Così però si descrive il corpo in quell\'istante, non come reagirà se qualcosa lo disturba. Per scoprirlo si applica una perturbazione esterna e si osserva che cosa accade quando cessa. {{slide 4}}' },
        ],
        dx: [
          { t: 'titolo', testo: 'Tre tipi di equilibrio' },
          { t: 'disegno', h: 400, fn: palle },
          { t: 'p', size: 36, testo: 'Spingi una palla. In fondo a una conca torna indietro: equilibrio **stabile** (*stable equilibrium*). In cima a una collinetta rotola via: **instabile** (*unstable equilibrium*). Su un piano resta dove l\'hai portata: **indifferente** (*neutral equilibrium*). {{slide 5}}' },
        ],
      },
      {
        passo: 0,
        sx: [
          { t: 'titolo', testo: 'La nave ferma in acqua calma' },
          { t: 'p', size: 40, testo: 'Agiscono due sole forze: il peso P, applicato nel baricentro **G**, e la spinta idrostatica S, applicata nel centro di carena **B**. Per l\'equilibrio sono uguali e sulla stessa verticale. {{slide 6}}' },
          { t: 'sotto', testo: 'Inclinazioni' },
          { t: 'p', size: 36, testo: '**Temporanee** (*heel*): vento, onde, manovre, come lo sbandamento nelle accostate. Cessata la causa, una nave stabile torna dritta. {{slide 7}}' },
          { t: 'p', size: 36, testo: '**Permanenti** (*list*): piano di carico errato, carico che si sposta in navigazione, allagamento. {{slide 7}}' },
        ],
        dx: [
          { t: 'titolo', testo: 'Sottomarino o nave' },
          { t: 'disegno', h: 440, fn: sottomarino },
          { t: 'p', size: 36, testo: 'Nel corpo totalmente immerso B coincide con il centro geometrico e non si sposta: è stabile solo se G sta sotto B. Nella nave, inclinandosi, la carena cambia forma e B va verso il lato immerso: nasce una coppia raddrizzante anche con G sopra B. {{slide 8}}' },
        ],
      },
      {
        passo: 1,
        sx: [
          { t: 'titolo', testo: 'Prima di provare' },
          { t: 'p', testo: 'Su quasi tutte le navi il baricentro G sta **sopra** il centro di carena B. Ragionando come per il sottomarino dovrebbero capovolgersi tutte. {{slide 9}}' },
          { t: 'p', testo: 'Sbandi di 15° una nave da carico caricata normalmente, poi la lasci andare.' },
        ],
        dx: [
          { t: 'sotto', testo: 'Che cosa fa?' },
          { t: 'spazio', h: 20 },
          { t: 'scelta', id: 'p:a', testo: 'Si capovolge: G è sopra B', on: p === 'a' },
          { t: 'scelta', id: 'p:b', testo: 'Torna dritta', on: p === 'b' },
          { t: 'scelta', id: 'p:c', testo: 'Resta inclinata di 15°', on: p === 'c' },
        ],
      },
      {
        passo: 2, mondo: creaMondo, azione: comandi, richiede: lez.fatto.prevedi, avviso: 'Se salti, niente bandiera.',
        sx: [
          ...ricorda(p),
          { t: 'sotto', testo: 'Sbanda e lascia andare' },
          Lezione.cursore('th', 'Sbandamento θ (+ a dritta)', `${num(s.theta)}°`, s.theta, -180, 180, '−180°', '+180°'),
          Lezione.cursore('kg', 'Altezza del baricentro KG', `${num(s.KG, 2)} m`, s.KG, 3, 10, '3 m', '10 m'),
          comandiRollio(),
          statoNave(),
          ...lez.missioni().slice(0, 3),
        ],
        dx: [
          ...Lezione.finestra(700, 'Punta la sfera d\'oro sopra la nave, tieni premuto il grilletto e ruota la mano: la nave si sbanda. Lasciala e guarda che cosa fa.'),
          { t: 'bottoni', h: 80, size: 34, lista: [{ id: 'v:sezione', testo: 'Sezione maestra', on: s.vista === 'sezione' }, { id: 'v:intera', testo: 'Nave intera', on: s.vista === 'intera' }] },
          { t: 'p', size: 36, testo: `KM ${num(c.KM, 2)} m · KG ${num(s.KG, 2)} m · **GM ${segno(c.GM)} m**` },
          { t: 'p', size: 36, testo: `GZ ${num(c.GZ, 2)} m · MS = Δ · GZ = ${mila(c.Ms)} t·m` },
          { t: 'nota', testo: 'Nave da carico disegnata, 120 × 18 × 12 m: numeri calcolati dalla sua forma, non dati delle slide.' },
        ],
      },
      {
        passo: 2, mondo: creaMondo, azione: comandi, richiede: () => ['torna', 'instabile', 'indiff'].every((x) => lez.fatte.has(x)), avviso: 'Se salti, niente bandiera.',
        sx: [
          { t: 'sotto', testo: 'Condizioni tipiche' },
          { t: 'bottoni', h: 80, size: 34, lista: [{ id: 'c:dura', testo: 'Dura' }, { id: 'c:equilibrata', testo: 'Equilibrata' }, { id: 'c:cedevole', testo: 'Cedevole' }] },
          { t: 'bottoni', h: 80, size: 34, lista: [{ id: 'c:indifferente', testo: 'Indifferente' }, { id: 'c:ingavonata', testo: 'Ingavonata' }, { id: 'c:scuffia', testo: 'Scuffia' }] },
          Lezione.cursore('dl', 'Dislocamento Δ', `${mila(s.delta)} t · T ${num(c.T, 2)} m`, s.delta, 6000, 15000, '6 000 t', '15 000 t'),
          comandiRollio(),
          statoNave(),
          ...lez.missioni().slice(3),
        ],
        dx: [
          ...Lezione.finestra(560, 'Scegli una condizione sulla pagina sinistra e guarda il modellino rollare.'),
          { t: 'disegno', h: 420, fn: curvaGZ },
          { t: 'p', size: 36, testo: `${notaCurva()}${c.periodo ? ` · periodo di rollio ${num(c.periodo)} s` : ''}` },
          { t: 'nota', testo: 'In ocra GZ calcolato; tratteggiata la Wall-Sided; in blu la tangente nell\'origine, che arriva a GM a 57,3°.' },
          { t: 'bottoni', h: 80, size: 34, lista: [{ id: 'lab:apri', testo: 'Apri la nave-laboratorio a tutto schermo' }] },
        ],
      },
      {
        passo: 3, aletta: lez.fatto.aletta, richiede: lez.fatto.missioni, avviso: 'Se salti, niente bandiera.',
        sx: [
          { t: 'titolo', testo: 'Che cosa succede' },
          ...(p ? [{ t: 'nota', testo: p === 'b' ? 'Avevi previsto giusto.' : `Avevi previsto: ${RISPOSTE[p]}.` }] : []),
          { t: 'p', size: 40, testo: 'La nave **torna dritta**. B è il centro geometrico del volume immerso: inclinandosi, la parte immersa cambia forma (in sezione, da rettangolo a trapezio) e B si sposta verso il lato che si immerge. {{slide 11}}' },
          { t: 'p', size: 36, testo: 'Le carene con lo stesso volume ma inclinazioni diverse sono **isocarene**: i loro centri stanno su una curva, e la spinta è sempre perpendicolare al galleggiamento. {{slide 12, 13}}' },
        ],
        dx: [
          { t: 'titolo', testo: 'Il metacentro M' },
          { t: 'p', size: 38, testo: 'Con B spostato in B′ la spinta agisce lungo una nuova retta. Dove incontra la verticale iniziale per B c\'è il **metacentro** M (*metacenter*). {{slide 14}}' },
          { t: 'tabella', col: [34, 33, 33], size: 36, righe: [['G e M', 'Coppia', 'Equilibrio'], ['G sotto M', 'raddrizzante', 'stabile'], ['G sopra M', 'sbandante', 'instabile'], ['G su M', 'nessuna', 'indifferente']] },
          { t: 'riquadro', size: 36, testo: 'Per la nave non si confronta più G con B, ma G con M. {{slide 14, 15}}' },
        ],
      },
      {
        passo: 3, richiede: lez.fatto.aletta, avviso: 'Se salti, niente bandiera.',
        sx: [
          { t: 'titolo', testo: 'Il raggio metacentrico' },
          { t: 'formula', testo: 'BM = Ix / ∇' },
          { t: 'p', size: 36, testo: 'Ix momento d\'inerzia trasversale della figura di galleggiamento, ∇ volume di carena. M è il centro di curvatura della curva dei centri di carena: BM ne è il raggio (*metacentric radius*). {{slide 16}}' },
          { t: 'p', size: 36, testo: 'In Ix le semilarghezze sono al cubo: a parità di lunghezza, raddoppiando la larghezza Ix diventa circa otto volte più grande. Per questo le navi larghe, e ancor più i catamarani, hanno BM elevato. {{slide 17}}' },
        ],
        dx: [
          { t: 'titolo', testo: 'Allarghiamo la nave' },
          { t: 'formula', testo: 'BM = b² / (12 · T)' },
          { t: 'p', size: 36, testo: 'Sezione rettangolare di larghezza b, con T e baricentro costanti: BM cresce con il quadrato della larghezza e M sale. Se la nave è troppo stretta, M scende sotto G e la nave diventa instabile. {{slide 18}}' },
          { t: 'p', size: 36, testo: 'Aumentando lo sbandamento cresce la larghezza al galleggiamento, finché il ponte non si immerge o il ginocchio non emerge, e cresce BM: il luogo dei metacentri è l\'**evoluta metacentrica**. {{slide 19}}' },
        ],
      },
      {
        passo: 3, richiede: lez.fatto.aletta, avviso: 'Se salti, niente bandiera.',
        sx: [
          { t: 'titolo', testo: 'I prometacentri' },
          { t: 'p', size: 38, testo: 'Per grandi inclinazioni la spinta incontra la verticale del baricentro in punti sempre diversi: i **prometacentri** H (*prometacenter*). Con l\'angolo che tende a zero convergono nel **metacentro iniziale** M (*initial metacenter*). {{slide 20}}' },
          { t: 'riquadro', size: 36, testo: 'Un corpo totalmente immerso è stabile se G è sotto B. Una nave è stabile se G è sotto M per piccole inclinazioni, sotto H per inclinazioni grandi. {{slide 21}}' },
        ],
        dx: [
          { t: 'titolo', testo: 'Il momento di stabilità' },
          { t: 'formula', testo: 'MS = Δ · GZ' },
          { t: 'p', size: 36, testo: 'GZ è il **braccio di stabilità** (*righting lever*): la distanza tra le rette d\'azione di peso e spinta. Dal triangolo GHZ, GZ = GH · sin φ, ma H in pratica non è noto. {{slide 23}}' },
          { t: 'formula', testo: 'GZ = KN − KG · sin φ' },
          { t: 'p', size: 36, testo: '**Benjamin-Spence**: la chiglia K è sempre nota; il braccio di carena KN (anche KL) si ricava dai dati della nave. Vale per angoli di qualsiasi entità. {{slide 24}}' },
        ],
      },
      {
        passo: 3, richiede: lez.fatto.aletta, avviso: 'Se salti, niente bandiera.',
        sx: [
          { t: 'titolo', testo: 'Il metodo metacentrico' },
          { t: 'p', size: 36, testo: 'Fino a circa 10° ÷ 12° la curva dei centri di carena è quasi un arco di centro M: H coincide con M. {{slide 25}}' },
          { t: 'formula', testo: 'MS = Δ · GM · sin φ' },
          { t: 'p', size: 36, testo: 'Δ · GM è l\'**indice di stabilità**. Per angoli maggiori si torna a Benjamin-Spence. {{slide 25}}' },
          { t: 'formula', testo: 'GM = KM − KG' },
          { t: 'p', size: 36, testo: 'KM dalle tavole delle carene dritte del cantiere, KG dalla distribuzione dei pesi a bordo. GM è positiva con M sopra G: equilibrio stabile. {{slide 26}}' },
        ],
        dx: [
          { t: 'titolo', testo: 'La formula Wall-Sided' },
          { t: 'formula', testo: 'GZ = (GM + ½ · BM · tan²φ) · sin φ' },
          { t: 'p', size: 36, testo: 'Vale solo finché a immergersi ed emergere sono i fianchi dritti: prima che si immerga il ponte o emerga il ginocchio. {{slide 27}}' },
          { t: 'riquadro', size: 36, testo: 'Piccoli angoli → metodo metacentrico. Grandi angoli → Benjamin-Spence. {{slide 27}}' },
          { t: 'p', size: 36, testo: 'Nel laboratorio la Wall-Sided è la curva tratteggiata: guarda dove si stacca da quella calcolata.' },
        ],
      },
      {
        passo: 3, richiede: lez.fatto.aletta, avviso: 'Se salti, niente bandiera.',
        sx: [
          { t: 'titolo', testo: 'Forma e peso' },
          { t: 'formula', testo: 'MS = Δ · (r − a) · sin φ' },
          { t: 'p', size: 36, testo: '**Stabilità di forma**, Δ · BM · sin φ: dipende dalla figura di galleggiamento (BM = r) ed è decisa dal cantiere. {{slide 28}}' },
          { t: 'p', size: 36, testo: '**Stabilità di peso**, Δ · BG · sin φ: dipende dalla distribuzione dei pesi a bordo (BG = a) ed è nelle mani di chi pianifica il carico. GM = r − a. {{slide 28}}' },
        ],
        dx: [
          { t: 'titolo', testo: 'Dura o cedevole' },
          { t: 'p', size: 36, testo: '**Nave dura** (*stiff ship*): GM grande, reazioni pronte e brusche, scarsa tenuta al mare; tipica delle navi militari. **Nave cedevole** (*tender ship*): GM piccola, moti lenti e dolci, più comfort; tipica delle navi passeggeri. {{slide 29}}' },
          { t: 'tabella', col: [58, 42], size: 36, righe: [['GM', 'Valore'], ['Valori tipici', '≈ 1 ÷ 1,5 m'], ['Minimo, navi passeggeri', '≈ 0,60 m']] },
          { t: 'p', size: 36, testo: 'Troppo dura: accelerazioni violente, il carico può spostarsi. Troppo cedevole: margini di sicurezza ridotti. {{slide 31}}' },
        ],
      },
      {
        passo: 3, richiede: lez.fatto.aletta, avviso: 'Se salti, niente bandiera.',
        sx: [
          { t: 'titolo', testo: 'La nave ingavonata' },
          { t: 'p', size: 38, testo: '**Ingavonamento** (*loll*): GM negativa, G sopra M. Dritta, la nave è instabile e si inclina; intanto H sale, finché raggiunge G. Lì trova un equilibrio stabile all\'**angolo di ingavonamento** (*angle of loll*), da un lato o dall\'altro. {{slide 32}}' },
          { t: 'riquadro', size: 36, colore: C.rosso, testo: 'Una nave sbandata ha G fuori dal piano diametrale, ma GM positiva. Se è ingavonata, spostare pesi sul lato opposto è un errore imperdonabile: si corregge solo **abbassando G**. {{slide 35}}' },
        ],
        dx: [
          { t: 'titolo', testo: 'Domanda teorica' },
          { t: 'p', size: 38, testo: 'La nave è sbandata di 6° a dritta, ma il piano di carico risulta simmetrico. Il primo ufficiale propone di trasferire combustibile dalla cassa di dritta a quella di sinistra. Sei d\'accordo? Che cosa verificheresti prima di farlo? {{slide 36}}' },
          { t: 'nota', testo: 'Da discutere in classe. Nel laboratorio: scegli Ingavonata e guarda da che parte si ferma la nave.' },
        ],
      },
      {
        passo: 3, richiede: lez.fatto.aletta, avviso: 'Se salti, niente bandiera.',
        sx: [
          { t: 'titolo', testo: 'Stabilità longitudinale' },
          { t: 'p', size: 36, testo: 'Valgono le stesse regole, ma il momento d\'inerzia rispetto all\'asse trasversale è enorme: BML è dell\'ordine della lunghezza nave e BG diventa trascurabile. θ è l\'angolo longitudinale. {{slide 38}}' },
          { t: 'formula', testo: 'MSL ≈ Δ · BML · sin θ' },
          { t: 'sotto', testo: 'Assetto' },
          { t: 'formula', testo: 'TRIM = TA − TF' },
          { t: 'formula', testo: 'CT = TRIM′ − TRIM = δTA + δTF' },
          { t: 'p', size: 36, testo: 'Assetto (*trim*) e variazione di assetto (*change of trim*). {{slide 39}}' },
        ],
        dx: [
          { t: 'titolo', testo: 'Il momento d\'assetto' },
          { t: 'formula', testo: 'Mx = Δ · (XB − XG)' },
          { t: 'p', size: 36, testo: 'XB e XG dalla perpendicolare addietro (*trimming moment*). Dal triangolo GG′ML: tan θ = (XB − XG) / GML. {{slide 40}}' },
          { t: 'formula', testo: 'MCTC = Δ · GML / (100 · L)' },
          { t: 'p', size: 36, testo: 'Momento che fa variare l\'assetto di 1 cm (*moment to change trim 1 cm*), in t·m/cm. Con BG trascurabile: MCTC ≈ Δ · BML / (100 · L). {{slide 41}}' },
        ],
      },
      {
        passo: 3, richiede: lez.fatto.aletta, avviso: 'Se salti, niente bandiera.',
        sx: [
          { t: 'titolo', testo: 'La variazione di assetto' },
          { t: 'formula', testo: 'CT = Mx / MCTC   [cm]' },
          { t: 'p', size: 36, testo: 'Per avere i metri si divide ancora per 100. Momento appoppante (+) → CT positiva; appruante (−) → CT negativa. {{slide 42}}' },
          { t: 'riquadro', size: 36, testo: '200 t spostate verso poppa di 55 m: 11 000 t·m. Con MCTC ≈ 171 t·m/cm la nave si appoppa di circa 64 cm, ruotando attorno al centro di galleggiamento CF. {{slide 43}}' },
        ],
        dx: [
          { t: 'titolo', testo: 'Esempio guidato' },
          { t: 'p', size: 38, testo: 'MCTC = 600 t·m/cm, si vuole CT = 15 cm. 600 t·m fanno variare l\'assetto di 1 cm: per 15 cm serve un momento quindici volte più grande. {{slide 44}}' },
          { t: 'formula', testo: 'Mx = 600 · 15 = 9 000 t·m' },
          { t: 'p', size: 36, testo: '90 t spostate di 100 m, oppure 900 t spostate di 10 m: il momento è lo stesso. {{slide 44}}' },
        ],
      },
      {
        passo: 4, gruppo: 1, richiede: lez.fatto.aletta, avviso: 'Se salti, niente bandiera.',
        sx: [{ t: 'titolo', testo: 'Esercizi: stabilità trasversale' }, ...lez.calcoloSx(1)],
        dx: [...lez.calcoloDx(1)],
      },
      {
        passo: 4, gruppo: 2, richiede: lez.fatto.aletta, avviso: 'Se salti, niente bandiera.',
        sx: [{ t: 'titolo', testo: 'Esercizi: assetto' }, ...lez.calcoloSx(2)],
        dx: [...lez.calcoloDx(2)],
      },
      {
        passo: 4, richiede: lez.fatto.aletta, avviso: 'Se salti, niente bandiera.',
        sx: [{ t: 'titolo', testo: 'Riconosci' }, ...lez.domanda(11), ...lez.domanda(12)],
        dx: [...lez.domanda(13), ...lez.domanda(14)],
      },
      {
        passo: 4, richiede: lez.fatto.aletta, avviso: 'Se salti, niente bandiera.',
        sx: [{ t: 'titolo', testo: 'Riconosci' }, ...lez.domanda(15), ...lez.domanda(16)],
        dx: [...lez.domanda(17), ...lez.domanda(18)],
      },
      lez.premio(() => lez.fatto.quiz([...QUIZ, ...CALCOLI].map((q) => q.n))),
    ];
  });
})();
