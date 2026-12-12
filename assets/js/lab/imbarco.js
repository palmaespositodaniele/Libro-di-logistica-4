/* Modulo «Imbarco e sbarco pesi» (lezione 9): stive, coperta e zavorra da caricare e scaricare.
   Formule dalle slide: δT = p/TPC, TPC medio e processo iterativo (slide 4–6); metodo a ritroso (slide 7);
   GM′ = KM′ − KG′ (slide 9–10); X′G, Z′G con Δ′ = Δ + Σp (slide 11); centro di zona XBZ = (Δ′·X′B − Δ·XB)/PTOT,
   x = XBZ − X, Mx = Σ p·x, CT = Mx/MCTC′ [cm], δTA = XCF′/L·CT, δTF = (L − XCF′)/L·CT,
   T′A = TA + δTm + δTA, T′F = TF + δTm − δTF (slide 13–21).
   Non nelle slide, scelti da me: la nave (light ship + dotazioni 6000 t, KG 7,8 m), le stive e le loro quote,
   il carico di partenza, il disegno del carico (altezza dal fattore di stivaggio). */
(function () {
  'use strict';
  var L = Lab, F = L.F, NAVE = L.NAVE, mod = L.mod, S = L.S;
  var f = L.f, fs = L.fs, mig = L.mig, clamp = L.clamp, $ = L.$;
  var LUN = NAVE.L, MEZZO = LUN / 2;
  var VUOTA = { p: 6000, X: 51, Z: 7.8 };     // nave senza carico, con dotazioni (scelta mia)
  var FONDO = 1.5;                              // cielo del doppio fondo: il carico parte da qui
  var POSTI = [
    { id: 's1', nome: 'Stiva 1', X: 94, max: 1500, p0: 600, tipo: 'stiva', larg: 13, lung: 16, dens: 0.75 },
    { id: 's2', nome: 'Stiva 2', X: 76, max: 1500, p0: 800, tipo: 'stiva', larg: 14, lung: 16, dens: 0.75 },
    { id: 's3', nome: 'Stiva 3', X: 56, max: 1500, p0: 800, tipo: 'stiva', larg: 14, lung: 16, dens: 0.75 },
    { id: 's4', nome: 'Stiva 4', X: 37, max: 1500, p0: 600, tipo: 'stiva', larg: 14, lung: 16, dens: 0.75 },
    { id: 'co', nome: 'Coperta', X: 47, max: 600, p0: 0, tipo: 'coperta', larg: 14, lung: 16, dens: 0.5 },
    { id: 'za', nome: 'Gavone di poppa (zavorra)', X: 5, max: 300, p0: 0, tipo: 'cassa', Z: 6 }
  ];
  var stato = { q: {}, vis: {}, sel: 1, Tc: null, psi: 0, giu: 0 };
  var OLTRE = 20000, DMAX = 0, PROF_VASCA = 1.6 * 12;     // valori esagerati: la nave può andare a fondo
  POSTI.forEach(function (q) { stato.q[q.id] = q.p0; stato.vis[q.id] = q.p0; });
  var calc = null, iniz = null;

  /* ---------- geometria del carico ---------- */
  // oltre la capacità normale (valore scritto a mano) la stiva è piena fino al boccaporto: il carico è più denso
  function altezza(q, p) {
    if (q.tipo === 'cassa') return 0;
    var h = p / (q.larg * q.lung * q.dens), hMax = q.tipo === 'stiva' ? L.quotaPonte(q.X - MEZZO) - FONDO : 8;
    return Math.min(h, hMax);
  }
  function oltre(id) { var q = POSTI.filter(function (a) { return 'c-' + a.id === id; })[0]; return q && q.tipo !== 'cassa' ? OLTRE : 0; }
  function base(q) { return q.tipo === 'coperta' ? L.quotaPonte(q.X - MEZZO) : FONDO; }
  // quota del baricentro dello strato fra p1 e p2 (il carico si aggiunge e si toglie dall'alto)
  function zStrato(q, p1, p2) {
    if (q.tipo === 'cassa') return q.Z;
    return base(q) + (altezza(q, p1) + altezza(q, p2)) / 2;
  }

  /* ---------- condizione di carico ---------- */
  function condizione(quant) {
    var D = VUOTA.p, Mx = VUOTA.p * VUOTA.X, Mz = VUOTA.p * VUOTA.Z;
    POSTI.forEach(function (q) { var p = quant[q.id]; D += p; Mx += p * q.X; Mz += p * zStrato(q, 0, p); });
    return { D: D, XG: Mx / D, KG: Mz / D };
  }
  function iniziale() {
    if (iniz) return iniz;
    var q0 = {}; POSTI.forEach(function (q) { q0[q.id] = q.p0; });
    var c = condizione(q0), a = mod.assetto(c.D, c.XG), Tm = (a.TA + a.TF) / 2, r = mod.tavolaRiga(Tm);
    iniz = { q: q0, D: c.D, XG: c.XG, KG: c.KG, TA: a.TA, TF: a.TF, Tc: a.Tc, Tm: Tm, riga: r };
    return iniz;
  }
  // la tavola vale fino al ponte: con carichi esagerati l'immersione calcolata può andare oltre
  function rigaT(T) { return mod.tavolaRiga(Math.min(T, mod.D - 0.01)); }
  function ricalcola() {
    var I = iniziale(), s = stato, pesi = [], P = 0;
    POSTI.forEach(function (q) {
      var d = s.q[q.id] - I.q[q.id];
      if (Math.abs(d) < 0.5) return;
      pesi.push({ q: q, p: d, X: q.X, Z: zStrato(q, I.q[q.id], s.q[q.id]) });
      P += d;
    });
    var D1 = I.D + P;
    // 1. immersione: TPC iniziale, TPC «falso», TPC medio, poi iterato (slide 4–6)
    var it = [], T = I.Tm, TPC1 = I.riga.TPC, dT = P / TPC1, Tf = I.Tm + dT / 100;
    it.push({ TPC1: TPC1, TPC2: null, TPCm: TPC1, dT: dT, T: Tf });
    for (var k = 0; k < 6 && Math.abs(P) > 0.5; k++) {
      var TPC2 = rigaT(Tf).TPC, TPCm = (TPC1 + TPC2) / 2, dT2 = P / TPCm, T2 = I.Tm + dT2 / 100;
      it.push({ TPC1: TPC1, TPC2: TPC2, TPCm: TPCm, dT: dT2, T: T2 });
      var fermo = Math.abs(T2 - Tf) < 0.0005; Tf = T2;
      if (fermo) break;
    }
    var dTm = (Tf - I.Tm);                   // m
    var Tritroso = mod.immersione(D1);        // metodo a ritroso: si entra con Δ′ (slide 7)
    // 2. baricentro e GM (slide 9–11)
    var c = condizione(s.q), r1 = rigaT(Tf);
    // 3. assetto con il centro di zona (slide 15–21)
    var XBZ = Math.abs(P) > 0.5 ? (D1 * r1.XB - I.D * I.riga.XB) / P : null, Mx = 0;
    pesi.forEach(function (w) { w.x = XBZ === null ? 0 : XBZ - w.X; w.M = w.p * w.x; Mx += w.M; });
    // se il totale imbarcato è nullo (solo spostamenti) i bracci si contano da F
    if (XBZ === null) pesi.forEach(function (w) { w.x = r1.XF - w.X; w.M = w.p * w.x; Mx += w.M; });
    var CT = Mx / r1.MCTC, dTA = r1.XF / LUN * CT, dTF = (LUN - r1.XF) / LUN * CT;   // CT in cm
    if (!DMAX) DMAX = mod.idrostatiche(mod.D).delta;
    var vero = mod.assetto(Math.min(c.D, DMAX * 0.999), c.XG);
    // oltre la riserva di spinta, o con il ponte sott'acqua a una estremità, la nave affonda
    var affonda = c.D >= DMAX || Math.max(vero.TA, vero.TF) > mod.D;
    calc = {
      pesi: pesi, P: P, D1: D1, it: it, Tm1: Tf, dTm: dTm, Tritroso: Tritroso,
      KG1: c.KG, XG1: c.XG, KM1: r1.KM, GM1: r1.KM - c.KG, GM0: I.riga.KM - I.KG, riga1: r1,
      XBZ: XBZ, Mx: Mx, CT: CT, dTA: dTA, dTF: dTF,
      TA1: I.TA + dTm + dTA / 100, TF1: I.TF + dTm - dTF / 100,
      vero: vero, TAv: vero.TA, TFv: vero.TF, affonda: affonda
    };
    L.sporca();
    return calc;
  }

  /* ---------- comandi ---------- */
  function imposta(id, p) {
    var q = POSTI.filter(function (a) { return a.id === id; })[0];
    stato.q[id] = Math.round(clamp(p, 0, q.tipo === 'cassa' ? q.max : OLTRE) / 10) * 10;
    ricalcola(); sincronizza();
  }
  function cambia(d) { var q = POSTI[stato.sel]; imposta(q.id, stato.q[q.id] + d); }
  function riporta() { POSTI.forEach(function (q) { stato.q[q.id] = q.p0; }); ricalcola(); sincronizza(); }
  function situazione(nome) {
    riporta();
    if (nome === 'tutto') POSTI.forEach(function (q) { if (q.tipo === 'stiva') stato.q[q.id] = q.max; });
    if (nome === 'prua') { stato.q.s1 = 1500; stato.q.s2 = 1500; }
    if (nome === 'sbarca') { stato.q.s1 = 0; stato.q.s2 = 0; stato.q.s3 = 0; stato.q.s4 = 0; }
    if (nome === 'coperta') { POSTI.forEach(function (q) { if (q.tipo === 'stiva') stato.q[q.id] = q.max; }); stato.q.co = 600; }
    ricalcola(); sincronizza();
  }
  function sincronizza() { POSTI.forEach(function (q) { var e = $('c-' + q.id); if (e) e.value = stato.q[q.id]; }); }

  function passo(dt) {
    if (!calc) return;
    var s = stato, mosso = false, k = 1 - Math.exp(-dt / 0.9);
    POSTI.forEach(function (q) {
      var d = s.q[q.id] - s.vis[q.id];
      if (Math.abs(d) > 0.5) { s.vis[q.id] += clamp(d, -dt * 900, dt * 900); mosso = true; } else s.vis[q.id] = s.q[q.id];
    });
    var Tt = calc.vero.Tc, pt = Math.atan(calc.vero.t / LUN);
    if (s.Tc === null) { s.Tc = Tt; s.psi = pt; mosso = true; }
    if (Math.abs(Tt - s.Tc) > 1e-5 || Math.abs(pt - s.psi) > 1e-6) { s.Tc += (Tt - s.Tc) * k; s.psi += (pt - s.psi) * k; mosso = true; }
    var giuT = calc.affonda ? Math.max(0, PROF_VASCA - Math.max(calc.TAv, calc.TFv) - 0.5) : 0;
    if (Math.abs(giuT - s.giu) > 0.01) { s.giu += clamp(giuT - s.giu, -dt * 2, dt * 2); mosso = true; }
    if (mosso) L.sporca();
  }

  /* ---------- scena ---------- */
  var blocchi = {}, eti = {}, pBZ, eBZ, pF, eF, scafo = L.scafo;
  function creaSegni() {
    var colori = { stiva: 0xd08a3a, coperta: 0xe0a84a, cassa: 0x3fa6dc };
    POSTI.forEach(function (q) {
      // stive e zavorra si vedono attraverso lo scafo, come in trasparenza; la coperta è carico vero sul ponte
      var m = q.tipo === 'coperta' ? new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: colori[q.tipo], roughness: 0.75 }))
        : L.sopra(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), L.matSopra(colori[q.tipo], { opacity: 0.55 })), 3);
      scafo.add(m); blocchi[q.id] = m;
      eti[q.id] = L.etichetta(q.nome, '#f4b63f', scafo, 0.05);
    });
    pBZ = L.punto(0xf0605d, 0.05, scafo); eBZ = L.etichetta('BZ', '#f0605d', scafo, 0.06);
    pF = L.punto(0xf4b63f, 0.045, scafo); eF = L.etichetta('F′', '#f4b63f', scafo, 0.06);
  }
  function aggiornaScena() {
    if (!calc) ricalcola();
    var s = stato, c = calc;
    L.assetto.position.set(0, -((s.Tc === null ? c.vero.Tc : s.Tc) + s.giu) * S, 0); L.assetto.rotation.set(s.psi, 0, 0);
    scafo.position.set(0, 0, 0); scafo.rotation.set(0, 0, 0);
    var I = iniziale(), sez = !!L.VISTE[L.vistaAttuale()].sezione;
    POSTI.forEach(function (q) {
      var p = s.vis[q.id], b = blocchi[q.id], z = (q.X - MEZZO) * S, h, y0, taglio = true;
      if (q.tipo === 'cassa') { var fr = p / q.max; h = 4 * fr; b.scale.set(10 * S, Math.max(0.01, h) * S, 6 * S); b.position.set(0, (q.Z - 2 + h / 2) * S, z); }
      else {
        // in sezione si vede solo la metà poppiera: il carico si taglia a centro nave
        var a = q.X - q.lung / 2, c2 = sez ? Math.min(q.X + q.lung / 2, MEZZO) : q.X + q.lung / 2;
        taglio = c2 > a + 0.1;
        h = altezza(q, p); y0 = base(q);
        b.scale.set(q.larg * S, Math.max(0.01, h) * S, Math.max(0.1, c2 - a) * S); b.position.set(0, (y0 + h / 2) * S, ((a + c2) / 2 - MEZZO) * S);
      }
      b.visible = p > 1 && taglio;
      var d = s.q[q.id] - I.q[q.id];
      eti[q.id].cambia((q.tipo === 'cassa' ? 'Zavorra' : q.nome) + ' · ' + mig(s.q[q.id]) + ' t' + (Math.abs(d) > 0.5 ? ' (' + (d > 0 ? '+' : '−') + mig(Math.abs(d)) + ')' : ''));
      eti[q.id].position.set(0, (L.quotaPonte(q.X - MEZZO) + (q.tipo === 'coperta' ? 8 : 3.5) * (sez ? 1 : 2)) * S, z);
    });
    var vb = c.XBZ !== null;
    pBZ.visible = eBZ.visible = vb;
    if (vb) { pBZ.position.set(0, 0.3 * S, (c.XBZ - MEZZO) * S); eBZ.position.set(0, -1.6 * S, (c.XBZ - MEZZO) * S); }
    pF.position.set(0, (c.vero.T(c.riga1.XF) + 0.05) * S, (c.riga1.XF - MEZZO) * S); eF.position.set(0, (c.vero.T(c.riga1.XF) + 2) * S, (c.riga1.XF - MEZZO) * S);
  }

  /* ---------- parole ---------- */
  function descrivi() {
    var c = calc, t = c.TFv - c.TAv;
    var tt = Math.abs(t) < 0.02 ? 'CHIGLIA PIANA' : t < 0 ? 'APPOPPATA ' + f(-t * 100, 0) + ' cm' : 'APPRUATA ' + f(t * 100, 0) + ' cm';
    if (c.affonda) return { t: 'LA NAVE AFFONDA', c: '#f0605d', frase: c.D1 >= DMAX ? 'Con ' + mig(c.D1) + ' t la nave pesa più della spinta che può avere immersa fino al ponte (' + mig(DMAX) + ' t): non galleggia più. Togli carico.' : 'Il carico porta il ponte sott\'acqua a ' + (c.TFv > c.TAv ? 'prua' : 'poppa') + ': la nave imbarca acqua dall\'alto e va a fondo. Togli carico o spostalo.' };
    if (c.GM1 < 0) return { t: 'GM′ NEGATIVA · NAVE INGAVONATA', c: '#f0605d', frase: 'Il carico in alto ha portato G sopra M. Scarica la coperta o imbarca zavorra in basso.' };
    if (Math.abs(c.P) < 0.5 && !c.pesi.length) return { t: 'CONDIZIONE DI PARTENZA · ' + tt, c: '#93a7ba', frase: 'Carica o scarica le stive con i cursori: ogni differenza dal carico di partenza è un peso imbarcato (+) o sbarcato (−).' };
    return {
      t: (c.P >= 0 ? 'IMBARCATE ' : 'SBARCATE ') + mig(Math.abs(c.P)) + ' t · ' + tt, c: c.GM1 < 0.15 ? '#f08a3d' : Math.abs(t) < 0.02 ? '#5fe0a0' : '#f4b63f',
      frase: 'Immersione media ' + fs(c.dTm * 100, 1) + ' cm; il momento rispetto al centro di zona BZ è ' + (c.Mx > 0 ? 'appoppante' : c.Mx < 0 ? 'appruante' : 'nullo') + ' e cambia l\'assetto di ' + f(Math.abs(c.CT), 1) + ' cm. GM′ ' + f(c.GM1, 2) + ' m.'
    };
  }

  /* ---------- profilo longitudinale ---------- */
  function tela(id) {
    var t = $(id), dpr = Math.min(window.devicePixelRatio || 1, 2), W = t.clientWidth, H = t.clientHeight;
    if (!W) return null;
    if (t.width !== Math.round(W * dpr)) { t.width = Math.round(W * dpr); t.height = Math.round(H * dpr); }
    var x = t.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    return { x: x, W: W, H: H };
  }
  function scrivi(x, k, s, px, py, col, al, peso) { x.fillStyle = col; x.font = (peso || '') + ' ' + (11 * k) + 'px Atkinson, sans-serif'; x.textAlign = al || 'left'; x.textBaseline = 'middle'; x.fillText(s, px, py); }
  function disegnaProfilo(x, X0, Y0, W, H, k) {
    var c = calc, m = 14 * k, w = W - 2 * m, px = function (X) { return X0 + m + X / LUN * w; };
    var y0 = Y0 + H * 0.52, sc = (H * 0.36) / 1500;
    // scafo di profilo, poppa a sinistra
    x.strokeStyle = '#6d8193'; x.lineWidth = 1.5 * k; x.beginPath();
    x.moveTo(px(0), y0 - 10 * k); x.lineTo(px(LUN), y0 - 10 * k); x.lineTo(px(LUN) - 6 * k, y0 + 10 * k); x.lineTo(px(0) + 4 * k, y0 + 10 * k); x.closePath(); x.stroke();
    scrivi(x, k, 'AP · poppa', px(0), Y0 + H - 8 * k, '#93a7ba', 'left'); scrivi(x, k, 'prua · FP', px(LUN), Y0 + H - 8 * k, '#93a7ba', 'right');
    c.pesi.forEach(function (p) {
      var h = p.p * sc, xx = px(p.X);
      x.fillStyle = p.p > 0 ? '#5fe0a0' : '#f0605d';
      x.fillRect(xx - 7 * k, p.p > 0 ? y0 - 10 * k - h : y0 + 10 * k, 14 * k, Math.abs(h));
      scrivi(x, k, (p.p > 0 ? '+' : '−') + mig(Math.abs(p.p)), xx, p.p > 0 ? y0 - 18 * k - h : y0 + 18 * k + Math.abs(h), '#e6edf3', 'center', '700');
    });
    var linea = function (X, col, nome, alto) {
      if (X === null) return;
      x.strokeStyle = col; x.lineWidth = 2 * k; x.setLineDash([5 * k, 4 * k]); x.beginPath(); x.moveTo(px(X), Y0 + 22 * k); x.lineTo(px(X), Y0 + H - 20 * k); x.stroke(); x.setLineDash([]);
      scrivi(x, k, nome, px(X) + 4 * k, Y0 + (alto ? 14 : 28) * k, col, 'left', '700');
    };
    linea(c.XBZ, '#f0605d', 'BZ ' + (c.XBZ === null ? '' : f(c.XBZ, 1) + ' m'), true);
    linea(c.riga1.XF, '#f4b63f', 'F′ ' + f(c.riga1.XF, 1) + ' m', false);
    scrivi(x, k, 'Mx = ' + mig(Math.abs(c.Mx)) + ' t·m ' + (c.Mx > 0 ? 'appoppante' : c.Mx < 0 ? 'appruante' : ''), X0 + W - m, Y0 + 12 * k, '#e6edf3', 'right', '700');
  }

  function aggiornaDOM() {
    var c = calc, I = iniziale(), d = descrivi();
    var st = $('stato'); st.textContent = d.t; st.style.color = d.c; $('frase').textContent = d.frase;
    $('v-d').textContent = mig(c.D1) + ' t'; $('v-gm').textContent = f(c.GM1, 2) + ' m'; $('v-ta').textContent = f(c.TAv, 2) + ' m'; $('v-tf').textContent = f(c.TFv, 2) + ' m';
    POSTI.forEach(function (q) { $('o-' + q.id).textContent = mig(stato.q[q.id]) + ' t'; });
    var h = 'P<sub>TOT</sub> = Σp = <strong>' + fs(c.P, 0) + ' t</strong> · Δ′ = Δ + Σp = ' + mig(I.D) + ' ' + (c.P < 0 ? '−' : '+') + ' ' + mig(Math.abs(c.P)) + ' = <strong>' + mig(c.D1) + ' t</strong><br>' +
      'Immersione media di partenza T<sub>m</sub> = ' + f(I.Tm, 3) + ' m<table class="criteri"><tr><th>#</th><th>TPC₁</th><th>TPC₂</th><th>TPC medio</th><th>δT (cm)</th><th>T′ (m)</th></tr>';
    c.it.forEach(function (r, i) { h += '<tr><td>' + (i + 1) + '</td><td>' + f(r.TPC1, 2) + '</td><td>' + (r.TPC2 === null ? '—' : f(r.TPC2, 2)) + '</td><td>' + f(r.TPCm, 2) + '</td><td>' + fs(r.dT, 1) + '</td><td>' + f(r.T, 3) + '</td></tr>'; });
    h += '</table>Metodo a ritroso, entrando nella tavola con Δ′: T′ = <strong>' + f(c.Tritroso, 3) + ' m</strong>' + (Math.abs(c.it.length) > 1 ? ' · differenza con l\'iterazione ' + f(Math.abs(c.Tritroso - c.Tm1) * 1000, 0) + ' mm' : '');
    $('calc-t').innerHTML = h;
    var num = mig(I.D) + '·' + f(I.KG, 2) + c.pesi.map(function (p) { return (p.p < 0 ? ' − ' : ' + ') + mig(Math.abs(p.p)) + '·' + f(p.Z, 1); }).join('');
    $('calc-g').innerHTML = 'Z′G = (Δ·ZG + Σp·Z) / Δ′ = (' + num + ') / ' + mig(c.D1) + ' = <strong>' + f(c.KG1, 3) + ' m</strong><br>' +
      'KM′ dalla tavola a T′ ' + f(c.Tm1, 3) + ' m = ' + f(c.KM1, 3) + ' m → <strong>GM′ = KM′ − KG′ = ' + f(c.GM1, 3) + ' m</strong> (prima ' + f(c.GM0, 3) + ' m)' +
      (c.GM1 < 0 ? ' <span class="no">negativa</span>' : '');
    var g = 'Dalla tavola: X<sub>B</sub> = ' + f(I.riga.XB, 2) + ' m a T ' + f(I.Tm, 3) + ' m; X′<sub>B</sub> = ' + f(c.riga1.XB, 2) + ' m a T′ ' + f(c.Tm1, 3) + ' m<br>';
    if (c.XBZ !== null) g += 'X<sub>BZ</sub> = (Δ′·X′B − Δ·XB) / P<sub>TOT</sub> = (' + mig(c.D1) + '·' + f(c.riga1.XB, 2) + ' − ' + mig(I.D) + '·' + f(I.riga.XB, 2) + ') / ' + fs(c.P, 0) + ' = <strong>' + f(c.XBZ, 2) + ' m</strong><br>';
    else g += '<span class="no">P<sub>TOT</sub> = 0: il centro di zona non esiste, i bracci si contano da F′.</span><br>';
    g += '<table class="criteri"><tr><th>peso</th><th>p (t)</th><th>X (m)</th><th>x = X<sub>BZ</sub> − X</th><th>p·x (t·m)</th></tr>' +
      c.pesi.map(function (p) { return '<tr><td>' + p.q.nome.replace(' (zavorra)', '') + '</td><td>' + fs(p.p, 0) + '</td><td>' + f(p.X, 0) + '</td><td>' + fs(p.x, 2) + '</td><td>' + fs(p.M, 0) + '</td></tr>'; }).join('') + '</table>' +
      'Mx = Σp·x = <strong>' + fs(c.Mx, 0) + ' t·m</strong> (' + (c.Mx > 0 ? 'appoppante' : c.Mx < 0 ? 'appruante' : 'nullo') + ') · MCTC′ = ' + f(c.riga1.MCTC, 1) + ' t·m/cm · XCF′ = ' + f(c.riga1.XF, 2) + ' m<br>' +
      'CT = Mx / MCTC′ = <strong>' + fs(c.CT, 1) + ' cm</strong> · δTA = XCF′/L·CT = ' + fs(c.dTA, 1) + ' cm · δTF = (L − XCF′)/L·CT = ' + fs(c.dTF, 1) + ' cm<br>' +
      'T′A = TA + δTm + δTA = ' + f(I.TA, 3) + ' ' + (c.dTm < 0 ? '−' : '+') + ' ' + f(Math.abs(c.dTm), 3) + ' ' + (c.dTA < 0 ? '−' : '+') + ' ' + f(Math.abs(c.dTA) / 100, 3) + ' = <strong>' + f(c.TA1, 2) + ' m</strong><br>' +
      'T′F = TF + δTm − δTF = ' + f(I.TF, 3) + ' ' + (c.dTm < 0 ? '−' : '+') + ' ' + f(Math.abs(c.dTm), 3) + ' ' + (c.dTF < 0 ? '+' : '−') + ' ' + f(Math.abs(c.dTF) / 100, 3) + ' = <strong>' + f(c.TF1, 2) + ' m</strong><br>' +
      'Nave disegnata, con la sua forma vera: T′A ' + f(c.TAv, 2) + ' m, T′F ' + f(c.TFv, 2) + ' m';
    $('calc-a').innerHTML = g;
    var t = tela('profilo'); if (t) disegnaProfilo(t.x, 0, 0, t.W, t.H, 1);
  }

  var BOT = L.righeBottoni([
    [['ps', '◀ Posto', function () { stato.sel = (stato.sel + POSTI.length - 1) % POSTI.length; }], ['ns', 'Posto ▶', function () { stato.sel = (stato.sel + 1) % POSTI.length; }]],
    [['m1', 'Sbarca 100 t', function () { cambia(-100); }], ['p1', 'Imbarca 100 t', function () { cambia(100); }]],
    [['ri', 'Carico di partenza', riporta], ['tu', 'Stive piene', function () { situazione('tutto'); }]],
    [['esci', 'Esci dal visore', function () { L.esci(); }, '#7a2330']]
  ], 640);
  function disegnaComandi(p) {
    var x = p.x, d = descrivi(), c = calc, q = POSTI[stato.sel];
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 46px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Imbarco e sbarco', 40, 72);
    x.strokeStyle = d.c; x.lineWidth = 4; L.rr(x, 40, 96, 920, 62, 14); x.stroke();
    x.fillStyle = d.c; x.font = '700 25px Atkinson, sans-serif'; x.textBaseline = 'middle'; x.fillText(d.t, 60, 128);
    x.fillStyle = '#b8c7d4'; x.font = '24px Atkinson, sans-serif';
    L.righeTesto(x, d.frase, 920).slice(0, 3).forEach(function (r, i) { x.fillText(r, 40, 188 + i * 30); });
    x.fillStyle = '#f4b63f'; x.font = '700 32px Atkinson, sans-serif'; x.fillText('▸ ' + q.nome + ': ' + mig(stato.q[q.id]) + ' t (max ' + mig(q.max) + ')', 40, 300);
    var v = [['Δ′', mig(c.D1) + ' t'], ['GM′', f(c.GM1, 2) + ' m'], ['T′A / T′F', f(c.TAv, 2) + ' / ' + f(c.TFv, 2) + ' m'], ['CT', fs(c.CT, 1) + ' cm']];
    v.forEach(function (r, i) {
      var cx = 40 + (i % 2) * 470, cy = 360 + Math.floor(i / 2) * 64;
      x.font = '25px Atkinson, sans-serif'; x.fillStyle = '#93a7ba'; x.fillText(r[0], cx, cy);
      x.font = '700 30px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; x.fillText(r[1], cx, cy + 30);
    });
    L.disegnaBottoni(p);
    p.tex.needsUpdate = true;
  }
  function disegnaGrafico(p) {
    var x = p.x, W = p.canvas.width, H = p.canvas.height, c = calc;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 40px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Pesi, centro di zona e assetto', 34, 62);
    disegnaProfilo(x, 24, 84, W - 48, H - 230, 2.2);
    x.font = '28px Atkinson, sans-serif'; x.fillStyle = '#b8c7d4'; x.textBaseline = 'middle'; x.textAlign = 'left';
    x.fillText('δTm ' + fs(c.dTm * 100, 1) + ' cm · CT ' + fs(c.CT, 1) + ' cm · T′A ' + f(c.TA1, 2) + ' m · T′F ' + f(c.TF1, 2) + ' m (formule)', 34, H - 110);
    x.fillText('Nave disegnata: T′A ' + f(c.TAv, 2) + ' m · T′F ' + f(c.TFv, 2) + ' m · GM′ ' + f(c.GM1, 2) + ' m', 34, H - 64);
    p.tex.needsUpdate = true;
  }

  var HTML = [
    '<div class="stato" id="stato">—</div>',
    '<p class="frase" id="frase"></p>',
    '<dl class="valori">',
    '<div><dt>Δ′</dt><dd id="v-d"></dd></div><div><dt>GM′</dt><dd id="v-gm"></dd></div><div><dt>T′A (poppa)</dt><dd id="v-ta"></dd></div><div><dt>T′F (prua)</dt><dd id="v-tf"></dd></div>',
    '</dl>',
    '<canvas class="grafico-prova" id="profilo"></canvas>',
    '<p class="nota">Verde: pesi imbarcati, rosso: sbarcati, rispetto al carico di partenza. Ogni peso a pruavia di BZ apprua, a poppavia appoppa (slide 17).</p>',
    '<h2>Carico</h2>',
    '<div class="griglia-btn"><button data-sit="riporta">Carico di partenza</button><button data-sit="tutto">Stive piene</button><button data-sit="prua">Solo a prua</button><button data-sit="sbarca">Sbarca tutto</button><button data-sit="coperta">Pieno con coperta</button></div>',
    POSTI.map(function (q) { return '<div class="cursore"><label for="c-' + q.id + '">' + q.nome + ' · X ' + q.X + ' m <output id="o-' + q.id + '"></output></label><input id="c-' + q.id + '" type="range" min="0" max="' + q.max + '" step="10"></div>'; }).join(''),
    '<h2>1 · Immersione media</h2><div class="riquadro" id="calc-t"></div>',
    '<p class="nota">δT = p/TPC usa un TPC che cambia durante il carico: si prende la media fra iniziale e «falso», e si ripete finché il risultato non cambia più (slide 3–6).</p>',
    '<h2>2 · Baricentro e GM</h2><div class="riquadro" id="calc-g"></div>',
    '<h2>3 · Assetto: metodo del centro di zona</h2><div class="riquadro" id="calc-a"></div>',
    '<details><summary>Come si calcola</summary><ul>',
    '<li>Imbarco e sbarco cambiano Δ, l\'immersione e la forma della carena, quindi anche i valori della tavola delle carene dritte (slide 2).</li>',
    '<li>Immersione: TPC medio e processo iterativo, oppure metodo a ritroso entrando nella tavola con Δ′ (slide 4–7).</li>',
    '<li>G col teorema dei momenti, M dalla tavola con T′: <span class="formula">GM′ = KM′ − KG′</span> (slide 9–11).</li>',
    '<li>Assetto: si imbarca tutto nel centro di zona BZ (solo immersione), poi si sposta ogni peso al suo posto: <span class="formula">x = X<sub>BZ</sub> − X</span>, <span class="formula">CT = Mx / MCTC′</span> (slide 15–20).</li>',
    '<li>Le slide trascurano la densità dell\'acqua diversa da 1,025 e lo sbandamento (si studia alla fine come uno spostamento trasversale) (slide 8, 12).</li>',
    '<li>Non nelle slide, scelti da me: la nave vuota (6000 t, KG 7,8 m), le stive, il carico di partenza e l\'altezza del carico. Le immersioni «della nave disegnata» sono calcolate con la sua forma, per confronto.</li>',
    '</ul></details>'
  ].join('\n');
  var LEGENDA = ['<span style="--c:#d08a3a">carico in stiva</span>', '<span style="--c:#3fa6dc">zavorra</span>', '<span style="--c:#f0605d">BZ</span>', '<span style="--c:#f4b63f">F′</span>'].join('');
  var GUIDA = [
    '<li><strong>Carico:</strong> sposta i cursori delle stive, della coperta e della zavorra; oppure scegli una situazione pronta.</li>',
    '<li><strong>Immersione:</strong> la tabella mostra il TPC medio iterato e il metodo a ritroso.</li>',
    '<li><strong>Baricentro e GM:</strong> Varignon per G, la tavola per KM′.</li>',
    '<li><strong>Assetto:</strong> centro di zona BZ, bracci, momento, CT e nuove immersioni, confrontate con la nave disegnata.</li>',
    '<li><strong>Nel visore:</strong> scegli il posto con le frecce, poi imbarca o sbarca 100 t alla volta.</li>'
  ].join('');

  L.registra({
    id: 'imbarco', lezione: '9', menu: 'Lezione 9 · Imbarco e sbarco pesi',
    titolo: 'Imbarco e sbarco pesi', sottotitolo: 'immersione, GM e centro di zona',
    html: HTML, legenda: LEGENDA, guida: GUIDA, largo: true,
    bottoni: BOT, vrComandi: disegnaComandi, vrGrafico: disegnaGrafico, tocchi: 'trascina un carico in su o in giù per imbarcare o sbarcare', vistaIniziale: 'intera', oltre: oltre,
    avvia: function () {
      creaSegni(); iniziale(); ricalcola(); sincronizza();
      // il carico di ogni stiva (o la zavorra) si trascina in su per imbarcare, in giù per sbarcare; anche dall'etichetta
      POSTI.forEach(function (q, i) {
        var p0 = 0;
        var az = L.trascina({
          priorita: 1,
          perno: function () { return blocchi[q.id].getWorldPosition(new THREE.Vector3()); },
          inizio: function () { p0 = stato.q[q.id]; stato.sel = i; },
          muovi: function (d) { imposta(q.id, p0 + d.y * q.max / 6); }
        });
        L.afferrabile([blocchi[q.id]], az);
        L.info(eti[q.id], function () { return q.nome + ': trascina in su per imbarcare, in giù per sbarcare'; }, az);
      });
      L.info(pBZ, 'BZ · baricentro dei pesi imbarcati e sbarcati');
      L.info(pF, 'F′ · centro del galleggiamento: lì un peso non cambia l\'assetto');
      POSTI.forEach(function (q) { $('c-' + q.id).addEventListener('input', function () { stato.q[q.id] = parseFloat($('c-' + q.id).value); ricalcola(); }); });
      document.querySelectorAll('[data-sit]').forEach(function (e) { e.addEventListener('click', function () { if (e.dataset.sit === 'riporta') riporta(); else situazione(e.dataset.sit); }); });
    },
    viste: { sezione: { z: L.Z_SEZ, yaw: 0.45, pitch: 0.22, r: 3.2, t: new THREE.Vector3(0, L.ACQUA_Y + 0.35, L.Z_SEZ), sezione: true } },
    vista: function () { L.sporca(); },
    scena: aggiornaScena, dom: aggiornaDOM, passo: passo,
    ar: function () { var d = descrivi(), e = $('ar-stato'); if (e) { e.textContent = d.t; e.style.color = d.c; } },
    verifica: {
      imbarca: function (s) { return s.calc.P >= 1500; },
      sbarca: function (s) { return s.calc.P <= -500; },
      isoclina: function (s) { return Math.abs(s.calc.P) >= 500 && Math.abs(s.calc.CT) < 2; },
      gm: function (s) { return s.calc.GM1 < 0.15; }
    },
    stato: function () { return { stato: stato, calc: calc, iniz: iniziale(), imposta: imposta, situazione: situazione, riporta: riporta }; }
  });
})();
