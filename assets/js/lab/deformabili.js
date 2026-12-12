/* Modulo «Carichi deformabili» (lezione 10): pendolari, liquidi a livello libero, scorrevoli.
   Dalle slide: il peso appeso alla gru agisce nel punto di vincolo del cavo, z dalla quota della testa
   (articolazione + b·cos α) e GG′ = p·z/Δ (slide 4–8); FSE = p/Δ·ix/v = w·ix/Δ, ix = L·l³/12, con n superfici
   ix = n·L·(l/n)³/12, GM fluida = GM − FSE, nessun effetto oltre il 98% (slide 9–18); rinfuse secche, angolo
   di declivio naturale, vuoti, livellamento e navi autostivanti (slide 19–21).
   Non nelle slide, scelti da me: la nave (11 000 t, KG 6,0 m), gru, cisterna, stiva e quantità; la densità del
   gasolio; l'angolo di declivio di 25°; la regola con cui il carico scorre quando il pendio supera il declivio
   e lo sbandamento che ne segue (calcolato con tan φ = p·y/(Δ·GM) della lezione 8); il rollio del mare. */
(function () {
  'use strict';
  var L = Lab, NAVE = L.NAVE, mod = L.mod, S = L.S;
  var f = L.f, fs = L.fs, mig = L.mig, clamp = L.clamp, $ = L.$;
  var D2R = Math.PI / 180, R2D = 180 / Math.PI, MEZZO = NAVE.L / 2;
  var BASE = { D: 11000, KG: 6.0 };
  var GRU = { X: 50, Zart: 16, b: 20, Z0: 2.0, banchina: 1.5 };   // banchina: quota sul pelo libero
  var CIST = { X0: 52.5, X1: 67.5, L: 15, l: 16, z0: 1.5, h: 5 };
  var STIVA = { X0: 47.5, X1: 72.5, Lh: 25, rho: 0.78, n: 4 };     // la sezione vale per 4 stive uguali
  var SCARICA = { D: 6000, KG: 7.0 };                               // nave senza carico, per le rinfuse
  var DECLIVIO = 25;
  var LIQUIDI = [{ nome: 'acqua di mare', w: 1.025 }, { nome: 'acqua dolce', w: 1.0 }, { nome: 'gasolio', w: 0.85 }];
  // A: pendenza massima dell'onda (°), Tw: periodo dell'onda (s), v: sbandamento costante del vento al traverso (°)
  var MARI = [{ nome: 'calmo', A: 0, Tw: 0, v: 0 }, { nome: 'mosso', A: 5, Tw: 7, v: 2 }, { nome: 'agitato', A: 8, Tw: 8, v: 4 }];
  var RAGGIO = 7.2, ZETA = 0.08, G = 9.81;                          // raggio d'inerzia ≈ 0,4·B, smorzamento
  var MODI = { pendolare: 'Carichi pendolari', liquidi: 'Liquidi a livello libero', scorrevoli: 'Carichi scorrevoli' };
  var ORDINE = ['pendolare', 'liquidi', 'scorrevoli'];
  var STIVAGGI = { nonliv: 'Non livellato', liv: 'Livellato (trimming)', auto: 'Nave autostivante' };
  var ORD_STIV = ['nonliv', 'liv', 'auto'];

  var stato = {
    modo: 'pendolare', mare: 0, t: 0, th: 0, lista: 0, phi: 0, om: 0,
    pend: { p: 120, alfa: 35, sospeso: false, fuori: false, alza: 0.1, base: 'stiva' },
    liq: { r: 50, n: 1, k: 0 },
    scorr: { tipo: 'nonliv', sup: null }
  };
  var calc = null;

  /* ---------- idrostatica ---------- */
  var idro = {}, Tref = 0;
  function idroD(D) {
    var k = Math.round(D);
    if (!idro[k]) { var T = mod.immersione(D), r = mod.tavolaRiga(T); idro[k] = { T: T, KM: r.KM }; }
    return idro[k];
  }

  /* ---------- poligoni (coordinate nave: x a dritta, y dalla chiglia, in metri) ---------- */
  function areaC(P) {
    var A = 0, cx = 0, cy = 0;
    for (var i = 0; i < P.length; i++) {
      var p = P[i], q = P[(i + 1) % P.length], c = p[0] * q[1] - q[0] * p[1];
      A += c; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c;
    }
    A /= 2;
    return Math.abs(A) < 1e-9 ? { A: 0, x: 0, y: 0 } : { A: Math.abs(A), x: cx / (6 * A), y: cy / (6 * A) };
  }
  // tiene la parte del poligono con y ≤ a + b·x
  function taglia(P, a, b) {
    var out = [], n = P.length;
    if (!n) return out;
    var d = function (p) { return p[1] - (a + b * p[0]); };
    for (var i = 0; i < n; i++) {
      var c = P[i], pr = P[(i + n - 1) % n], dc = d(c), dp = d(pr);
      if (dc <= 0) {
        if (dp > 0) { var t = dp / (dp - dc); out.push([pr[0] + t * (c[0] - pr[0]), pr[1] + t * (c[1] - pr[1])]); }
        out.push(c);
      } else if (dp <= 0) { var t2 = dp / (dp - dc); out.push([pr[0] + t2 * (c[0] - pr[0]), pr[1] + t2 * (c[1] - pr[1])]); }
    }
    return out;
  }
  // riempie P con area A sotto la superficie: una retta (s = [pendenza]) o un cumulo (s = [fianco sinistro, fianco destro])
  function riempi(P, A, sup) {
    var cut = function (a) { var Q = P; sup.s.forEach(function (s) { Q = taglia(Q, a, s); }); return Q; };
    var lo = -80, hi = 90;
    for (var i = 0; i < 46; i++) { var m = (lo + hi) / 2; if (areaC(cut(m)).A < A) lo = m; else hi = m; }
    var Q = cut(hi), c = areaC(Q);
    return { Q: Q, a: hi, A: c.A, x: c.x, y: c.y };
  }

  /* ---------- geometria di cisterna e stiva ---------- */
  function scomparti() {
    var n = stato.liq.n, w = CIST.l / n, r = [];
    for (var k = 0; k < n; k++) {
      var x0 = -CIST.l / 2 + k * w;
      r.push([[x0, CIST.z0], [x0 + w, CIST.z0], [x0 + w, CIST.z0 + CIST.h], [x0, CIST.z0 + CIST.h]]);
    }
    return r;
  }
  function liquidoAllAngolo(th) {
    var fr = stato.liq.r / 100, s = Math.tan(th);
    return scomparti().map(function (P) {
      if (fr <= 0) return { Q: [], A: 0, x: 0, y: 0 };
      if (fr >= 1) { var c = areaC(P); return { Q: P, A: c.A, x: c.x, y: c.y }; }
      return riempi(P, areaC(P).A * fr, { s: [s] });
    });
  }
  var STIVE = {
    normale: [[-5, 1.5], [5, 1.5], [7.5, 4], [7.5, 12], [4.5, 12], [4.5, 13.5], [-4.5, 13.5], [-4.5, 12], [-7.5, 12], [-7.5, 4]],
    auto: [[-5, 1.5], [5, 1.5], [7.5, 4], [7.5, 9], [4.5, 11.5], [4.5, 13.5], [-4.5, 13.5], [-4.5, 11.5], [-7.5, 9], [-7.5, 4]]
  };
  // la stessa quantità in tutti i casi: quella del cumulo naturale che arriva in cima al boccaporto
  var A_CARICO = (function () { var t = Math.tan(DECLIVIO * D2R); return areaC(taglia(taglia(STIVE.normale, 13.5, t), 13.5, -t)).A; })();
  var P_CARICO = A_CARICO * STIVA.Lh * STIVA.rho * STIVA.n;
  function polStiva() { return stato.scorr.tipo === 'auto' ? STIVE.auto : STIVE.normale; }
  function supIniziale(tipo) { var t = Math.tan(DECLIVIO * D2R); return tipo === 'nonliv' ? { s: [t, -t] } : { s: [0] }; }
  // il carico scorre quando il suo pendio, rispetto all'orizzontale, supera il declivio naturale
  // (ogni fianco: la sua pendenza nel mondo, atan(s) − θ, non può superare ± il declivio)
  function scorri(th) {
    var sup = stato.scorr.sup, ar = DECLIVIO * D2R, cambiato = false;
    sup.s = sup.s.map(function (s) {
      var a = Math.atan(s), b = clamp(a, th - ar, th + ar);
      if (Math.abs(b - a) > 1e-6) { cambiato = true; return Math.tan(b); }
      return s;
    });
    return cambiato;
  }

  /* ---------- calcoli per modo ---------- */
  function testa() {
    var P = stato.pend, a = P.alfa * D2R, sbraccio = GRU.b * Math.sin(a);
    return { z: GRU.Zart + GRU.b * Math.cos(a), y: P.fuori ? sbraccio : 0, X: P.fuori ? GRU.X : GRU.X + sbraccio, sbraccio: sbraccio, bc: GRU.b * Math.cos(a) };
  }
  function calcPend() {
    var P = stato.pend, h = testa(), pos = P.sospeso ? 'gancio' : P.fuori ? 'banchina' : 'stiva';
    var aBordo = pos !== 'banchina', D = BASE.D + (aBordo ? P.p : 0);
    var Zp = pos === 'gancio' ? h.z : GRU.Z0, KG = (BASE.D * BASE.KG + (aBordo ? P.p * Zp : 0)) / D;
    var Dst = BASE.D + P.p, KGst = (BASE.D * BASE.KG + P.p * GRU.Z0) / Dst;   // peso appoggiato in stiva
    var id = idroD(D), GM = id.KM - KG, y = pos === 'gancio' ? h.y : 0;
    var tanF = GM > 0.005 ? P.p * y / (D * GM) : 0;
    return { pos: pos, D: D, KG: KG, KM: id.KM, GM: GM, T: id.T, y: y, testa: h, z: h.z - GRU.Z0, GGz: P.p * (h.z - GRU.Z0) / Dst,
      KGst: KGst, GMst: idroD(Dst).KM - KGst, phi: Math.atan(tanF) * R2D, GGy: aBordo ? P.p * y / D : 0 };
  }
  function calcLiq() {
    var q = stato.liq, w = LIQUIDI[q.k].w, fr = q.r / 100, v = CIST.L * CIST.l * CIST.h * fr, p = w * v;
    var D = BASE.D + p, KG = (BASE.D * BASE.KG + p * (CIST.z0 + CIST.h * fr / 2)) / D, id = idroD(D);
    var ix1 = CIST.L * Math.pow(CIST.l, 3) / 12, ix = q.n * CIST.L * Math.pow(CIST.l / q.n, 3) / 12;
    var libera = fr > 0 && q.r < 98, FSE = libera ? w * ix / D : 0;
    return { w: w, v: v, p: p, D: D, KG: KG, KM: id.KM, GM: id.KM - KG, T: id.T, ix1: ix1, ix: ix, FSE: FSE, GMf: id.KM - KG - FSE,
      libera: libera, z: libera ? ix / v : 0, phi: 0 };
  }
  var carico = null;
  function calcScorr() {
    var D = SCARICA.D + P_CARICO;
    carico = riempi(polStiva(), A_CARICO, stato.scorr.sup);
    var KG = (SCARICA.D * SCARICA.KG + P_CARICO * carico.y) / D, id = idroD(D), GM = id.KM - KG;
    var GGy = P_CARICO * carico.x / D, phi = GM > 0.005 ? Math.atan(GGy / GM) * R2D : 0;
    var vuoto = areaC(polStiva()).A - A_CARICO;
    return { D: D, KG: KG, KM: id.KM, GM: GM, T: id.T, GGy: GGy, phi: phi, p: P_CARICO, yc: carico.x, vuoto: vuoto, sup: stato.scorr.sup };
  }
  function ricalcola() {
    calc = stato.modo === 'pendolare' ? calcPend() : stato.modo === 'liquidi' ? calcLiq() : calcScorr();
    L.sporca();
    return calc;
  }

  /* ---------- comandi ---------- */
  function modo(m) { stato.modo = m; stato.lista = stato.th = stato.phi = stato.om = 0; if (m === 'pendolare') stato.mare = 0; if (m === 'scorrevoli') stato.scorr.sup = supIniziale(stato.scorr.tipo); ricalcola(); mostraPannelli(); }
  function stivaggio(t) { stato.scorr.tipo = t; stato.scorr.sup = supIniziale(t); stato.lista = 0; ricalcola(); }
  function caso(c) { var P = stato.pend; salto.g0 = null; salto.t = 1; P.sospeso = false; P.fuori = c === 'banchina'; P.base = c; P.alza = 0.1; ricalcola(); sincronizza(); }
  // salto del baricentro: da dove era il peso alla testa della gru (o viceversa), animato in 1,5 s
  var salto = { t: 1, g0: null, G0: null };
  function preparaSalto() { salto.t = 0; salto.g0 = el.gOra ? el.gOra.clone() : null; salto.G0 = calc ? { y: calc.GGy || 0, z: calc.KG } : null; }
  function solleva() {
    var P = stato.pend;
    preparaSalto();
    if (P.sospeso) { P.sospeso = false; P.base = P.fuori ? 'banchina' : 'stiva'; P.alza = 0.1; } else { P.sospeso = true; P.alza = 0.1; }
    ricalcola(); sincronizza();
  }
  function brandeggia() {
    var P = stato.pend;
    preparaSalto();
    // prima di girare il braccio il peso appeso si alza sopra il ponte (o la mastra del boccaporto)
    if (P.sospeso) { var z0 = P.base === 'banchina' ? calc.T + GRU.banchina : GRU.Z0; P.alza = Math.min(Math.max(P.alza, 14.5 - z0), alzaMax()); }
    P.fuori = !P.fuori; ricalcola(); sincronizza();
  }
  function alzaMax() { var h = testa(), z0 = stato.pend.base === 'banchina' ? calc.T + GRU.banchina : GRU.Z0; return Math.max(0.1, h.z - 2.5 - z0); }
  function sincronizza() {
    var P = stato.pend;
    [['c-p', P.p], ['c-alfa', P.alfa], ['c-r', stato.liq.r]].forEach(function (q) { var e = $(q[0]); if (e) e.value = q[1]; });
    var a = $('c-alza'); if (a) { a.max = alzaMax().toFixed(1); a.value = P.alza; a.disabled = !P.sospeso; }
  }

  /* ---------- toccare la nave ----------
     peso: trascinalo in su per sollevarlo (sale al gancio) e regolarne l'altezza; braccio della gru: un tocco lo gira
     fuori bordo o sulla stiva; scafo: inclinalo a mano e lascialo, rolla con il suo periodo */
  function creaTocchi() {
    var a0 = 0;
    var azPeso;
    L.afferrabile([el.peso], azPeso = L.trascina({
      priorita: 1,
      attivo: function () { return stato.modo === 'pendolare'; },
      perno: function () { return el.peso.getWorldPosition(new THREE.Vector3()); },
      inizio: function () { if (!stato.pend.sospeso) solleva(); a0 = stato.pend.alza; },
      muovi: function (d) { stato.pend.alza = Math.round(clamp(a0 + d.y, 0.1, alzaMax()) * 10) / 10; ricalcola(); sincronizza(); }
    }));
    L.afferrabile([el.braccio], { priorita: 1, attivo: function () { return stato.modo === 'pendolare'; }, inizio: function () { brandeggia(); } });
    var mossa = false;
    L.afferrabile([scafo], L.inclinaAMano({
      perno: function () { return el.pG.getWorldPosition(new THREE.Vector3()); },
      theta: function () { return stato.th * R2D; },
      inizio: function () { stato.presa = true; mossa = false; },
      imposta: function (v) { mossa = true; stato.th = clamp(v, -40, 40) * D2R; stato.phi = stato.th - stato.lista - MARI[stato.mare].v * D2R; stato.om = 0; L.sporca(); },
      lascia: function () { stato.presa = false; if (!mossa) stato.om += 0.08; L.sporca(); }
    }));
    L.info(el.pG, function () { return (stato.modo === 'pendolare' && calc.pos === 'gancio' ? 'G′' : 'G') + ' · KG ' + f(calc.KG, 2) + ' m · GM ' + f(calc.GM, 2) + ' m'; });
    L.info(el.pV, function () { return 'Gv · G virtuale: sale della correzione per le superfici libere'; });
    L.info(el.pM, function () { return 'M · metacentro · KM ' + f(calc.KM, 2) + ' m'; });
    L.info(el.pg, function () { return calc.pos === 'gancio' ? 'g · il peso appeso agisce qui, nella testa della gru' : 'g · trascina il peso in su per sollevarlo'; }, azPeso);
  }

  /* ---------- tempo: rollio e scorrimento ----------
     Rollio attorno all'inclinazione di equilibrio, con il periodo proprio della nave T = 2π·k/√(g·GM) (lezione 6):
     φ'' + 2ζω·φ' + ω²(φ − α) = 0, dove α è la pendenza dell'onda. Con i liquidi vale la GM fluida: il periodo si allunga. */
  function gmRollio() { return Math.max(0.05, stato.modo === 'liquidi' ? calc.GMf : calc.GM); }
  function periodo() { return 2 * Math.PI * RAGGIO / Math.sqrt(G * gmRollio()); }
  function passo(dt) {
    if (!calc) return;
    if (stato.presa) { L.sporca(); return; }       // la nave è tenuta a mano
    var s = stato, m = MARI[s.mare], mosso = false;
    var k = 1 - Math.exp(-dt / 1.4), d = calc.phi * D2R - s.lista;
    if (Math.abs(d) > 1e-5) { s.lista += d * k; mosso = true; }
    var w = 2 * Math.PI / periodo(), n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n;
    for (var i = 0; i < n; i++) {
      s.t += h;
      var al = m.A ? m.A * D2R * Math.sin(2 * Math.PI * s.t / m.Tw) : 0;
      s.om += (-2 * ZETA * w * s.om - w * w * (s.phi - al)) * h;
      s.phi = clamp(s.phi + s.om * h, -45 * D2R, 45 * D2R);
    }
    var th = s.lista + m.v * D2R + s.phi;
    if (Math.abs(th - s.th) > 1e-6 || Math.abs(s.om) > 1e-5) { s.th = th; mosso = true; }
    if (s.modo === 'scorrevoli' && scorri(s.th)) ricalcola();
    if (salto.t < 1) { salto.t = Math.min(1, salto.t + dt / 1.5); mosso = true; }
    if (mosso) L.sporca();
  }

  /* ---------- scena ---------- */
  var nave = L.nave, scafo = L.scafo, gruppi = {}, el = {};
  function creaSegni() {
    ORDINE.forEach(function (m) { gruppi[m] = new THREE.Group(); scafo.add(gruppi[m]); });
    var acc = new THREE.MeshStandardMaterial({ color: 0xf4b63f, roughness: 0.5, metalness: 0.3 });
    var zc = (GRU.X - MEZZO) * S, ponte = L.quotaPonte(GRU.X - MEZZO);
    var col = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * S, 1.1 * S, (GRU.Zart - ponte) * S, 16), acc);
    col.position.set(0, (ponte + GRU.Zart) / 2 * S, zc); gruppi.pendolare.add(col);
    el.braccio = new THREE.Mesh(new THREE.BoxGeometry(0.7 * S, 1, 0.7 * S), acc); gruppi.pendolare.add(el.braccio);
    el.cavo = L.tratteggio(0xffffff, gruppi.pendolare); el.cavo.material.dashSize = 1; el.cavo.material.gapSize = 0;
    el.peso = new THREE.Mesh(new THREE.BoxGeometry(3.5 * S, 2.5 * S, 3.5 * S), new THREE.MeshStandardMaterial({ color: 0xf08a3d, roughness: 0.6 }));
    gruppi.pendolare.add(el.peso);
    el.ePeso = L.etichetta('p', '#f08a3d', gruppi.pendolare, 0.06);
    el.banchina = new THREE.Mesh(new THREE.BoxGeometry(14 * S, 3 * S, 30 * S), new THREE.MeshStandardMaterial({ color: 0x8d969e, roughness: 0.95 }));
    L.mondo.add(el.banchina);
    el.liq = []; el.cist = [];
    el.stiva = null; el.carico = null;
    el.pG = L.punto(0xf0605d, 0.045, scafo); el.eG = L.etichetta('G', '#f0605d', scafo, 0.06);
    el.pV = L.punto(0xf4b63f, 0.045, scafo); el.eV = L.etichetta('Gv', '#f4b63f', scafo, 0.06);
    el.pM = L.punto(0x3fd3e8, 0.045, scafo); el.eM = L.etichetta('M', '#3fd3e8', scafo, 0.06);
    // g: il punto in cui agisce il peso (centro del collo appoggiato, testa della gru quando è appeso); traccia del salto di g e di G
    el.pg = L.punto(0xf08a3d, 0.04, gruppi.pendolare); el.eg = L.etichetta('g', '#f08a3d', gruppi.pendolare, 0.05);
    el.tg = L.tratteggio(0xf08a3d, gruppi.pendolare); el.tG = L.tratteggio(0xf0605d, gruppi.pendolare);
  }
  function liscia(u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }
  function estruso(polys, X0, X1, mat, vecchio, gruppo) {
    if (vecchio) { gruppo.remove(vecchio); vecchio.geometry.dispose(); }
    var forme = polys.filter(function (P) { return P.length > 2; }).map(function (P) { return new THREE.Shape(P.map(function (p) { return new THREE.Vector2(p[0], p[1]); })); });
    if (!forme.length) return null;
    var m = L.sopra(new THREE.Mesh(new THREE.ExtrudeGeometry(forme, { depth: 1, bevelEnabled: false }), mat), 3);
    m.scale.set(S, S, (X1 - X0) * S); m.position.set(0, 0, (X0 - MEZZO) * S);
    gruppo.add(m);
    return m;
  }
  var chiaviForme = {};
  function aggiornaScena() {
    if (!calc) ricalcola();
    var s = stato, c = calc, th = s.th, sez = !!L.VISTE[L.vistaAttuale()].sezione;
    var it = mod.interp(th * R2D);
    L.assetto.position.set(0, 0, 0); L.assetto.rotation.set(0, 0, 0);
    scafo.rotation.set(0, 0, -th);
    scafo.position.set(-c.KG * Math.sin(th) * S, -(it.w + c.T - Tref) * S, 0);
    ORDINE.forEach(function (m) { gruppi[m].visible = s.modo === m; });
    el.banchina.visible = s.modo === 'pendolare';
    // gru e peso appeso: il cavo resta verticale nel mondo
    if (s.modo === 'pendolare') {
      var h = c.testa, art = new THREE.Vector3(0, GRU.Zart * S, (GRU.X - MEZZO) * S), tes = new THREE.Vector3(h.y * S, h.z * S, (h.X - MEZZO) * S);
      var dir = tes.clone().sub(art), lun = dir.length();
      el.braccio.scale.y = lun; el.braccio.position.copy(art).add(tes).multiplyScalar(0.5);
      el.braccio.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      var P = s.pend, pos;
      if (P.sospeso) {
        var z0 = P.base === 'banchina' ? c.T + GRU.banchina : GRU.Z0, cavo = h.z - (z0 + P.alza) - 1.25;
        pos = new THREE.Vector3(h.y + cavo * Math.sin(th), h.z - cavo * Math.cos(th), h.X);
      } else if (c.pos === 'banchina') {
        // appoggiato sulla banchina: il piano della banchina è orizzontale nel mondo (y = T + x·tan θ nella nave)
        pos = new THREE.Vector3(h.y, c.T + GRU.banchina + 1.25 + h.y * Math.tan(th), h.X);
      } else pos = new THREE.Vector3(0, GRU.Z0 + 1.25, h.X);
      el.peso.position.set(pos.x * S, pos.y * S, (pos.z - MEZZO) * S); el.peso.rotation.z = P.sospeso ? th : 0;
      L.segmento(el.cavo, tes, el.peso.position.clone().add(new THREE.Vector3(-Math.sin(th) * 1.25 * S, Math.cos(th) * 1.25 * S, 0)));
      el.ePeso.cambia('p = ' + mig(P.p) + ' t'); el.ePeso.position.set(pos.x * S, (pos.y + 3) * S, (pos.z - MEZZO) * S);
      // dove agisce il peso: appeso, nella testa della gru; appoggiato, nel suo centro
      var gA = c.pos === 'gancio' ? new THREE.Vector3(h.y, h.z, h.X) : pos.clone(), u = liscia(salto.t);
      var gV = salto.g0 && salto.t < 1 ? salto.g0.clone().lerp(gA, u) : gA;
      el.gOra = gA.clone();
      el.pg.position.set(gV.x * S, gV.y * S, (gV.z - MEZZO) * S);
      el.eg.cambia(c.pos === 'gancio' ? 'g · il peso agisce qui' : 'g · peso'); el.eg.position.set((gV.x + 4.5) * S, (gV.y + 1.6) * S, (gV.z - MEZZO) * S);
      var conTraccia = !!salto.g0 && (salto.t < 1 || c.pos === 'gancio');
      el.tg.visible = el.tG.visible = conTraccia;
      if (conTraccia) {
        L.segmento(el.tg, new THREE.Vector3(salto.g0.x * S, salto.g0.y * S, (salto.g0.z - MEZZO) * S), el.pg.position); el.tg.computeLineDistances();
        if (salto.G0) { L.segmento(el.tG, new THREE.Vector3(salto.G0.y * S, salto.G0.z * S, 0.01), new THREE.Vector3((c.GGy || 0) * S, c.KG * S, 0.01)); el.tG.computeLineDistances(); }
      }
      el.banchina.position.set(nave.position.x + (9 + 1.5 + 7) * S, L.ACQUA_Y + (GRU.banchina - 1.5) * S, nave.position.z + (GRU.X - MEZZO) * S);
    }
    // cisterna e liquido: la superficie resta orizzontale nel mondo
    if (s.modo === 'liquidi') {
      var X1 = sez ? Math.min(CIST.X1, MEZZO) : CIST.X1, ch = s.liq.n + '|' + (sez ? 1 : 0);
      if (chiaviForme.cist !== ch) {
        chiaviForme.cist = ch;
        el.cist.forEach(function (m) { gruppi.liquidi.remove(m); m.geometry.dispose(); }); el.cist = [];
        scomparti().forEach(function (P) { var m = estruso([P], CIST.X0, X1, L.matSopra(0xcfe0ef, { opacity: 0.12 }), null, gruppi.liquidi); if (m) el.cist.push(m); });
      }
      var liq = liquidoAllAngolo(th), kl = liq.map(function (q) { return q.Q.map(function (p) { return p[0].toFixed(2) + ',' + p[1].toFixed(2); }).join(';'); }).join('/') + ch;
      if (chiaviForme.liq !== kl) {
        chiaviForme.liq = kl;
        el.liq.forEach(function (m) { gruppi.liquidi.remove(m); m.geometry.dispose(); }); el.liq = [];
        var colLiq = [0x3fa6dc, 0x5fc4f0, 0xc9a640][s.liq.k];
        liq.forEach(function (q) { var m = estruso([q.Q], CIST.X0, X1, L.matSopra(colLiq, { opacity: 0.7 }), null, gruppi.liquidi); if (m) el.liq.push(m); });
      }
    }
    // stiva e carico alla rinfusa
    if (s.modo === 'scorrevoli') {
      var X2 = sez ? Math.min(STIVA.X1, MEZZO) : STIVA.X1, cs = s.scorr.tipo + (sez ? 1 : 0);
      if (chiaviForme.stiva !== cs) { chiaviForme.stiva = cs; el.stiva = estruso([polStiva()], STIVA.X0, X2, L.matSopra(0xcfe0ef, { opacity: 0.13 }), el.stiva, gruppi.scorrevoli); }
      var kc = carico.Q.map(function (p) { return p[0].toFixed(2) + ',' + p[1].toFixed(2); }).join(';') + cs;
      if (chiaviForme.carico !== kc) { chiaviForme.carico = kc; el.carico = estruso([carico.Q], STIVA.X0, X2, L.matSopra(0xa0683c, { opacity: 0.85 }), el.carico, gruppi.scorrevoli); }
    }
    // G, G virtuale (o G′), M
    var Gy = s.modo === 'scorrevoli' ? c.GGy : s.modo === 'pendolare' ? c.GGy : 0, zz = 0.01;
    var Gz = c.KG;
    if (s.modo === 'pendolare' && salto.G0 && salto.t < 1) { var uu = liscia(salto.t); Gy = salto.G0.y + (Gy - salto.G0.y) * uu; Gz = salto.G0.z + (c.KG - salto.G0.z) * uu; }
    el.pG.position.set(Gy * S, Gz * S, zz); el.eG.position.set((Gy - 2.2) * S, Gz * S, zz);
    el.eG.cambia(s.modo === 'pendolare' && c.pos === 'gancio' ? 'G′' : 'G');
    var vis = s.modo === 'liquidi' && c.FSE > 0.001;
    el.pV.visible = el.eV.visible = vis;
    if (vis) { el.pV.position.set(0, (c.KG + c.FSE) * S, zz); el.eV.position.set(2.4 * S, (c.KG + c.FSE) * S, zz); }
    el.pM.position.set(0, c.KM * S, zz); el.eM.position.set(-2.2 * S, (c.KM + 0.6) * S, zz);
  }

  /* ---------- parole ---------- */
  function descrivi() {
    var s = stato, c = calc;
    if (s.modo === 'pendolare') {
      if (c.pos === 'gancio') return { t: 'PESO AL GANCIO · GM ' + f(c.GM, 2) + ' m' + (c.y ? ' · SBANDAMENTO ' + f(Math.abs(c.phi), 1) + '°' : ''), c: c.GM < 0.3 ? '#f0605d' : '#f4b63f',
        frase: 'Il peso è sollevato di ' + f(s.pend.alza, 1) + ' m, ma agisce già nella testa della gru, a ' + f(c.testa.z, 1) + ' m dalla chiglia: G è salito di colpo.' + (c.y ? ' Con il braccio fuori bordo il peso agisce anche a ' + f(c.y, 1) + ' m di lato.' : '') };
      return { t: c.pos === 'stiva' ? 'PESO APPOGGIATO IN STIVA · GM ' + f(c.GM, 2) + ' m' : 'PESO IN BANCHINA · GM ' + f(c.GM, 2) + ' m', c: '#5fe0a0',
        frase: c.pos === 'stiva' ? 'Il peso è appoggiato sul cielo del doppio fondo. Sollevalo, anche di pochi centimetri, e guarda GM.' : 'Il peso è a terra, non è a bordo. Agganciandolo con la gru della nave viene «imbarcato» nella testa della gru.' };
    }
    if (s.modo === 'liquidi') {
      if (!c.libera) return { t: s.liq.r <= 0 ? 'CISTERNA VUOTA · NESSUNA SUPERFICIE LIBERA' : 'CISTERNA PIENA · NESSUNA SUPERFICIE LIBERA', c: '#5fe0a0', frase: s.liq.r >= 98 ? 'Oltre il 98% il liquido si comporta come un carico statico: FSE trascurabile.' : 'Senza liquido non c\'è superficie libera.' };
      return { t: 'FSE ' + f(c.FSE, 3) + ' m · GM FLUIDA ' + f(c.GMf, 2) + ' m', c: c.GMf < 0.15 ? '#f0605d' : '#f4b63f',
        frase: 'Il liquido segue i movimenti della nave: è come un peso appeso ' + f(c.z, 1) + ' m più in alto. ' + (s.liq.n > 1 ? 'Con ' + (s.liq.n - 1) + ' paratie ix è diviso per ' + (s.liq.n * s.liq.n) + '.' : 'Una paratia longitudinale lo dividerebbe per 4.') };
    }
    var l = Math.abs(s.lista * R2D);
    if (l >= 3) return { t: 'IL CARICO È SCORSO · NAVE SBANDATA ' + f(l, 1) + '°', c: '#f0605d', frase: 'Il pendio del carico ha superato l\'angolo di declivio naturale e il carico è scivolato verso il fianco basso: G si è spostato di lato e la nave resta sbandata.' };
    return { t: STIVAGGI[s.scorr.tipo].toUpperCase() + ' · SBANDAMENTO ' + f(l, 1) + '°', c: s.scorr.tipo === 'nonliv' ? '#f4b63f' : '#5fe0a0',
      frase: s.mare ? 'La nave rolla: guarda se il carico resta al suo posto.' : 'Scegli il mare mosso o agitato e guarda che cosa fa il carico nella stiva.' };
  }

  /* ---------- disegno della sezione (pannello e visore) ---------- */
  function tela(id) {
    var t = $(id), dpr = Math.min(window.devicePixelRatio || 1, 2), W = t.clientWidth, H = t.clientHeight;
    if (!W) return null;
    if (t.width !== Math.round(W * dpr)) { t.width = Math.round(W * dpr); t.height = Math.round(H * dpr); }
    var x = t.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    return { x: x, W: W, H: H };
  }
  function scrivi(x, k, s, px, py, col, al, peso) { x.fillStyle = col; x.font = (peso || '') + ' ' + (11 * k) + 'px Atkinson, sans-serif'; x.textAlign = al || 'left'; x.textBaseline = 'middle'; x.fillText(s, px, py); }
  function disegna2D(x, X0, Y0, W, H, k) {
    var s = stato, c = calc, pend = s.modo === 'pendolare';
    var xr = pend ? [-11, 26] : [-11, 11], yr = pend ? [-1, 37] : [-1, 16];
    var sc = Math.min(W / (xr[1] - xr[0]), H / (yr[1] - yr[0])), ox = X0 + (W - sc * (xr[1] - xr[0])) / 2 - xr[0] * sc, oy = Y0 + H - (H - sc * (yr[1] - yr[0])) / 2 + yr[0] * sc;
    var P = function (p) { return [ox + p[0] * sc, oy - p[1] * sc]; };
    var poli = function (Q, riemp, tratto, lw) {
      if (!Q.length) return;
      x.beginPath(); Q.forEach(function (p, i) { var q = P(p); if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath();
      if (riemp) { x.fillStyle = riemp; x.fill(); }
      if (tratto) { x.strokeStyle = tratto; x.lineWidth = (lw || 1.5) * k; x.stroke(); }
    };
    // mare (orizzontale nel mondo, inclinato nel disegno della nave dritta)
    var tn = Math.tan(s.th), wl = function (xx) { return c.T + xx * tn; };
    poli([[xr[0], wl(xr[0])], [xr[1], wl(xr[1])], [xr[1], yr[0]], [xr[0], yr[0]]], 'rgba(63,166,220,0.22)');
    poli([[-9, 12], [-9, 2], [-7, 0], [7, 0], [9, 2], [9, 12]], null, '#93a7ba', 2);
    if (pend) {
      var h = c.testa, bx = s.pend.fuori ? h.y : 0;
      poli([[10.5, c.T + GRU.banchina], [26, c.T + GRU.banchina], [26, yr[0]], [10.5, yr[0]]], 'rgba(141,150,158,0.5)');
      x.strokeStyle = '#f4b63f'; x.lineWidth = 4 * k; x.beginPath(); var a1 = P([0, 12]), a2 = P([0, GRU.Zart]), a3 = P([bx, h.z]);
      x.moveTo(a1[0], a1[1]); x.lineTo(a2[0], a2[1]); x.lineTo(a3[0], a3[1]); x.stroke();
      var z0 = s.pend.base === 'banchina' ? c.T + GRU.banchina : GRU.Z0, yp = s.pend.sospeso ? z0 + s.pend.alza : z0, xp = c.pos === 'banchina' || (s.pend.sospeso && s.pend.fuori) ? h.y : (s.pend.sospeso ? bx : 0);
      if (s.pend.sospeso) { x.strokeStyle = '#ffffff'; x.lineWidth = 1.2 * k; x.beginPath(); var c1 = P([bx, h.z]), c2 = P([xp, yp + 2.5]); x.moveTo(c1[0], c1[1]); x.lineTo(c2[0], c2[1]); x.stroke(); }
      poli([[xp - 1.75, yp], [xp + 1.75, yp], [xp + 1.75, yp + 2.5], [xp - 1.75, yp + 2.5]], '#f08a3d');
      // quote
      var q = function (xx, ya, yb, testo, col, dx) {
        var p1 = P([xx, ya]), p2 = P([xx, yb]); x.strokeStyle = col; x.lineWidth = 1.5 * k; x.setLineDash([4 * k, 3 * k]);
        x.beginPath(); x.moveTo(p1[0], p1[1]); x.lineTo(p2[0], p2[1]); x.stroke(); x.setLineDash([]);
        scrivi(x, k, testo, p1[0] + (dx ? 4 : -4) * k, (p1[1] + p2[1]) / 2, col, dx ? 'left' : 'right', '700');
      };
      q(-10.5, 0, GRU.Zart, 'articolazione ' + f(GRU.Zart, 0) + ' m', '#93a7ba', true);
      q(-3, GRU.Zart, h.z, 'b·cos α ' + f(h.bc, 1) + ' m', '#f4b63f');
      if (s.pend.base === 'stiva' || c.pos === 'stiva') q(-6, GRU.Z0, h.z, 'z ' + f(c.z, 1) + ' m', '#f0605d');
      scrivi(x, k, 'testa ' + f(h.z, 1) + ' m', P([bx, h.z])[0] + 6 * k, P([bx, h.z])[1] - 8 * k, '#e6edf3', 'left', '700');
    }
    if (s.modo === 'liquidi') {
      scomparti().forEach(function (Q) { poli(Q, null, '#cfe0ef', 1.5); });
      liquidoAllAngolo(s.th).forEach(function (q) { poli(q.Q, ['rgba(63,166,220,0.75)', 'rgba(95,196,240,0.75)', 'rgba(201,166,64,0.75)'][s.liq.k]); });
      scrivi(x, k, 'cisterna ' + CIST.L + ' × ' + CIST.l + ' m, riempita al ' + s.liq.r + '%', P([0, CIST.z0 + CIST.h + 1])[0], P([0, CIST.z0 + CIST.h + 1])[1], '#cfe0ef', 'center', '700');
    }
    if (s.modo === 'scorrevoli') {
      poli(polStiva(), 'rgba(207,224,239,0.08)', '#cfe0ef', 1.5);
      poli(carico.Q, 'rgba(160,104,60,0.95)');
      scrivi(x, k, 'declivio naturale ' + DECLIVIO + '°', P([0, 14.5])[0], P([0, 14.5])[1], '#cfe0ef', 'center', '700');
    }
    // G, Gv, M
    var punto = function (xx, yy, col, nome) { var p = P([xx, yy]); x.fillStyle = col; x.beginPath(); x.arc(p[0], p[1], 4.5 * k, 0, 2 * Math.PI); x.fill(); scrivi(x, k, nome, p[0] + 7 * k, p[1], col, 'left', '700'); };
    var Gy = s.modo === 'liquidi' ? 0 : c.GGy;
    punto(0, c.KM, '#3fd3e8', 'M');
    if (s.modo === 'liquidi' && c.FSE > 0.001) punto(0, c.KG + c.FSE, '#f4b63f', 'Gv');
    punto(Gy, c.KG, '#f0605d', pend && c.pos === 'gancio' ? 'G′' : 'G');
  }

  function aggiornaDOM() {
    var s = stato, c = calc, d = descrivi();
    var st = $('stato'); st.textContent = d.t; st.style.color = d.c; $('frase').textContent = d.frase;
    $('v-d').textContent = mig(c.D) + ' t'; $('v-gm').textContent = f(s.modo === 'liquidi' ? c.GMf : c.GM, 2) + ' m';
    $('v-gm-n').textContent = s.modo === 'liquidi' ? 'GM fluida' : 'GM';
    $('v-th').textContent = fs(s.th * R2D, 1) + '°'; $('v-mare').textContent = MARI[s.mare].nome + (s.mare ? ' · onda ' + MARI[s.mare].Tw + ' s' : '');
    $('v-tr').textContent = f(periodo(), 1) + ' s';
    $('riga-mare').hidden = s.modo === 'pendolare';
    document.querySelectorAll('[data-modo]').forEach(function (b) { b.classList.toggle('attivo', b.dataset.modo === s.modo); });
    document.querySelectorAll('[data-mare]').forEach(function (b) { b.classList.toggle('attivo', +b.dataset.mare === s.mare); });
    if (s.modo === 'pendolare') {
      var P = s.pend, h = c.testa;
      $('o-p').textContent = mig(P.p) + ' t'; $('o-alfa').textContent = P.alfa + '°'; $('o-alza').textContent = f(P.alza, 1) + ' m';
      $('b-solleva').textContent = P.sospeso ? 'Appoggia il peso' : 'Solleva il peso';
      $('b-brand').textContent = P.fuori ? 'Braccio sulla stiva' : 'Braccio fuori bordo';
      document.querySelectorAll('[data-caso]').forEach(function (b) { b.classList.toggle('attivo', b.dataset.caso === P.base && !P.sospeso); });
      var t = 'Quota della testa della gru: Z = articolazione + b·cos α = ' + f(GRU.Zart, 1) + ' + ' + f(GRU.b, 0) + '·cos ' + P.alfa + '° = <strong>' + f(h.z, 2) + ' m</strong> · sbraccio b·sin α = ' + f(h.sbraccio, 1) + ' m<br>';
      if (c.pos === 'gancio' && P.base === 'stiva') {
        t += 'Spostamento virtuale dal cielo del doppio fondo alla testa: z = ' + f(h.z, 2) + ' − ' + f(GRU.Z0, 1) + ' = ' + f(c.z, 2) + ' m<br>' +
          'GG′ = p·z/Δ = ' + mig(P.p) + '·' + f(c.z, 2) + ' / ' + mig(c.D) + ' = <strong>' + f(c.GGz, 3) + ' m</strong> → GM′ = ' + f(c.GMst, 3) + ' − ' + f(c.GGz, 3) + ' = <strong>' + f(c.GM, 3) + ' m</strong>';
      } else if (c.pos === 'gancio') {
        t += 'Imbarco alla quota della testa: Z′G = (Δ·ZG + p·Z)/Δ′ = (' + mig(BASE.D) + '·' + f(BASE.KG, 2) + ' + ' + mig(P.p) + '·' + f(h.z, 2) + ') / ' + mig(c.D) + ' = <strong>' + f(c.KG, 3) + ' m</strong><br>' +
          'KM′ = ' + f(c.KM, 3) + ' m → GM′ = KM′ − KG′ = <strong>' + f(c.GM, 3) + ' m</strong>';
      } else t += 'Peso ' + (c.pos === 'stiva' ? 'appoggiato in stiva a ' + f(GRU.Z0, 1) + ' m: KG ' + f(c.KG, 3) + ' m, GM ' + f(c.GM, 3) + ' m.' : 'in banchina, non a bordo: Δ ' + mig(c.D) + ' t, GM ' + f(c.GM, 3) + ' m.');
      if (c.pos === 'gancio' && c.y) t += '<br>Con il braccio fuori bordo: tan φ = p·y/(Δ·GM′) = ' + mig(P.p) + '·' + f(c.y, 1) + ' / (' + mig(c.D) + '·' + f(c.GM, 3) + ') → <strong>φ = ' + f(c.phi, 1) + '°</strong> (lezione 8)';
      $('calc-pend').innerHTML = t;
    }
    if (s.modo === 'liquidi') {
      var q = s.liq;
      $('o-r').textContent = q.r + '%';
      document.querySelectorAll('[data-n]').forEach(function (b) { b.classList.toggle('attivo', +b.dataset.n === q.n); });
      document.querySelectorAll('[data-liq]').forEach(function (b) { b.classList.toggle('attivo', +b.dataset.liq === q.k); });
      $('calc-liq').innerHTML = 'Liquido: ' + LIQUIDI[q.k].nome + ', w = ' + f(c.w, 3) + ' t/m³ · v = ' + mig(c.v) + ' m³ · p = ' + mig(c.p) + ' t · Δ = ' + mig(c.D) + ' t<br>' +
        'i<sub>x</sub> = L·l³/12 = ' + CIST.L + '·' + CIST.l + '³/12 = ' + mig(c.ix1) + ' m⁴' + (q.n > 1 ? ' → con ' + q.n + ' superfici i′<sub>x</sub> = n·L·(l/n)³/12 = <strong>' + mig(c.ix) + ' m⁴</strong> (÷' + q.n * q.n + ')' : '') + '<br>' +
        (c.libera ? 'Quota di sospensione virtuale z = i<sub>x</sub>/v = ' + f(c.z, 2) + ' m<br>FSE = w·i<sub>x</sub>/Δ = ' + f(c.w, 3) + '·' + mig(c.ix) + ' / ' + mig(c.D) + ' = <strong>' + f(c.FSE, 3) + ' m</strong><br>' :
          '<span class="ok">' + (q.r >= 98 ? 'Riempimento ≥ 98%: superficie libera trascurabile' : 'Cisterna vuota') + ', FSE = 0</span><br>') +
        'GM = KM − KG = ' + f(c.KM, 3) + ' − ' + f(c.KG, 3) + ' = ' + f(c.GM, 3) + ' m → <strong>GM fluida = GM − FSE = ' + f(c.GMf, 3) + ' m</strong>';
    }
    if (s.modo === 'scorrevoli') {
      document.querySelectorAll('[data-stiv]').forEach(function (b) { b.classList.toggle('attivo', b.dataset.stiv === s.scorr.tipo); });
      $('calc-scorr').innerHTML = 'Carico: ' + mig(c.p) + ' t di granaglie in ' + STIVA.n + ' stive uguali a questa, caricate allo stesso modo; nave scarica ' + mig(SCARICA.D) + ' t. Vuoto sopra il carico: ' + f(c.vuoto, 1) + ' m² di sezione.<br>' +
        'Baricentro del carico: ' + fs(c.yc, 2) + ' m dal piano diametrale, ' + f(carico.y, 2) + ' m dalla chiglia<br>' +
        'GG′ = p·y/Δ = ' + mig(c.p) + '·' + f(Math.abs(c.yc), 2) + ' / ' + mig(c.D) + ' = ' + f(Math.abs(c.GGy), 3) + ' m · GM = ' + f(c.GM, 3) + ' m → <strong>sbandamento ' + f(Math.abs(c.phi), 1) + '°</strong> (tan φ = GG′/GM, lezione 8)';
    }
    var t2 = tela('sezione2d'); if (t2) disegna2D(t2.x, 0, 0, t2.W, t2.H, 1);
  }
  function mostraPannelli() {
    document.querySelectorAll('[data-pannello]').forEach(function (e) { e.hidden = e.dataset.pannello !== stato.modo; });
  }

  /* ---------- visore ---------- */
  function ctx(i) {
    var s = stato, m = s.modo;
    if (m === 'pendolare') return [{ t: s.pend.sospeso ? 'Appoggia il peso' : 'Solleva il peso', a: solleva }, { t: s.pend.fuori ? 'Braccio sulla stiva' : 'Braccio fuori bordo', a: brandeggia },
      { t: 'Braccio α −5°', a: function () { s.pend.alfa = clamp(s.pend.alfa - 5, 15, 75); ricalcola(); sincronizza(); } }, { t: 'Braccio α +5°', a: function () { s.pend.alfa = clamp(s.pend.alfa + 5, 15, 75); ricalcola(); sincronizza(); } }][i];
    if (m === 'liquidi') return [{ t: 'Riempi −10%', a: function () { s.liq.r = clamp(s.liq.r - 10, 0, 100); ricalcola(); sincronizza(); } }, { t: 'Riempi +10%', a: function () { s.liq.r = clamp(s.liq.r + 10, 0, 100); ricalcola(); sincronizza(); } },
      { t: 'Superfici: ' + s.liq.n, a: function () { s.liq.n = s.liq.n % 3 + 1; ricalcola(); } }, { t: LIQUIDI[s.liq.k].nome, a: function () { s.liq.k = (s.liq.k + 1) % 3; ricalcola(); } }][i];
    return [{ t: '◀ Stivaggio', a: function () { stivaggio(ORD_STIV[(ORD_STIV.indexOf(s.scorr.tipo) + 2) % 3]); } }, { t: 'Stivaggio ▶', a: function () { stivaggio(ORD_STIV[(ORD_STIV.indexOf(s.scorr.tipo) + 1) % 3]); } },
      { t: 'Ricomincia', a: function () { stivaggio(s.scorr.tipo); } }, { t: 'Mare agitato', a: function () { s.mare = 2; L.sporca(); } }][i];
  }
  var BOT = L.righeBottoni([
    [['mo', function () { return 'Modo ▶'; }, function () { modo(ORDINE[(ORDINE.indexOf(stato.modo) + 1) % 3]); }], ['ma', function () { return stato.modo === 'pendolare' ? 'Mare calmo (gru)' : 'Mare: ' + MARI[stato.mare].nome; }, function () { if (stato.modo !== 'pendolare') { stato.mare = (stato.mare + 1) % 3; L.sporca(); } }]],
    [['c0', function () { return ctx(0).t; }, function () { ctx(0).a(); }], ['c1', function () { return ctx(1).t; }, function () { ctx(1).a(); }]],
    [['c2', function () { return ctx(2).t; }, function () { ctx(2).a(); }], ['c3', function () { return ctx(3).t; }, function () { ctx(3).a(); }]],
    [['esci', 'Esci dal visore', function () { L.esci(); }, '#7a2330']]
  ], 640);
  function disegnaComandi(p) {
    var x = p.x, d = descrivi(), c = calc, s = stato;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 44px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText(MODI[s.modo], 40, 72);
    if (s.modo !== 'pendolare') { x.fillStyle = '#93a7ba'; x.font = '24px Atkinson, sans-serif'; x.textAlign = 'right'; x.fillText('mare ' + MARI[s.mare].nome, 960, 72); x.textAlign = 'left'; }
    x.strokeStyle = d.c; x.lineWidth = 4; L.rr(x, 40, 96, 920, 62, 14); x.stroke();
    x.fillStyle = d.c; x.font = '700 24px Atkinson, sans-serif'; x.textBaseline = 'middle'; x.fillText(d.t, 60, 128);
    x.fillStyle = '#b8c7d4'; x.font = '24px Atkinson, sans-serif';
    L.righeTesto(x, d.frase, 920).slice(0, 4).forEach(function (r, i) { x.fillText(r, 40, 188 + i * 30); });
    var v = [['Δ', mig(c.D) + ' t'], [s.modo === 'liquidi' ? 'GM fluida' : 'GM', f(s.modo === 'liquidi' ? c.GMf : c.GM, 2) + ' m'], ['Inclinazione', fs(s.th * R2D, 1) + '°'], ['Periodo di rollio', f(periodo(), 1) + ' s']];
    v.forEach(function (r, i) {
      var cx = 40 + (i % 2) * 470, cy = 330 + Math.floor(i / 2) * 84;
      x.font = '25px Atkinson, sans-serif'; x.fillStyle = '#93a7ba'; x.fillText(r[0], cx, cy);
      x.font = '700 30px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; x.fillText(r[1], cx, cy + 30);
    });
    L.disegnaBottoni(p);
    p.tex.needsUpdate = true;
  }
  function disegnaGrafico(p) {
    var x = p.x, W = p.canvas.width, H = p.canvas.height;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 40px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Sezione maestra', 34, 62);
    disegna2D(x, 24, 84, W - 48, H - 108, 2.2);
    p.tex.needsUpdate = true;
  }

  var HTML = [
    '<div class="stato" id="stato">—</div>',
    '<p class="frase" id="frase"></p>',
    '<div class="griglia-btn"><button data-modo="pendolare">Pendolari</button><button data-modo="liquidi">Liquidi</button><button data-modo="scorrevoli">Scorrevoli</button></div>',
    '<dl class="valori">',
    '<div><dt>Δ</dt><dd id="v-d"></dd></div><div><dt id="v-gm-n">GM</dt><dd id="v-gm"></dd></div><div><dt>Inclinazione</dt><dd id="v-th"></dd></div><div><dt>Periodo di rollio</dt><dd id="v-tr"></dd></div><div><dt>Mare</dt><dd id="v-mare"></dd></div>',
    '</dl>',
    '<canvas class="grafico-prova" id="sezione2d" style="height:280px"></canvas>',
    '<div class="cursore" id="riga-mare"><label>Mare e vento al traverso: la nave rolla con il suo periodo</label><div class="riga-btn">' + MARI.map(function (m, i) { return '<button data-mare="' + i + '">' + m.nome + '</button>'; }).join('') + '</div></div>',
    // pendolari
    '<div data-pannello="pendolare">',
    '<h2>Carichi pendolari</h2>',
    '<div class="riga-btn"><button data-caso="stiva">Peso in stiva</button><button data-caso="banchina">Peso in banchina</button></div>',
    '<div class="cursore"><label for="c-p">Peso p <output id="o-p"></output></label><input id="c-p" type="range" min="20" max="300" step="10"></div>',
    '<div class="cursore"><label for="c-alfa">Inclinazione del braccio α dalla verticale <output id="o-alfa"></output></label><input id="c-alfa" type="range" min="15" max="75" step="1"></div>',
    '<div class="riga-btn"><button id="b-solleva" class="primario">Solleva il peso</button><button id="b-brand">Braccio fuori bordo</button></div>',
    '<div class="cursore"><label for="c-alza">Altezza del peso sotto il gancio <output id="o-alza"></output></label><input id="c-alza" type="range" min="0.1" max="10" step="0.1"></div>',
    '<div class="riquadro" id="calc-pend"></div>',
    '<p class="nota">Il cavo resta sempre verticale: il peso agisce nel punto in cui il cavo è vincolato, la testa della gru, anche se è sollevato di pochi centimetri (slide 4, 5).</p>',
    '</div>',
    // liquidi
    '<div data-pannello="liquidi" hidden>',
    '<h2>Liquidi a livello libero</h2>',
    '<div class="cursore"><label for="c-r">Riempimento della cisterna <output id="o-r"></output></label><input id="c-r" type="range" min="0" max="100" step="1"></div>',
    '<div class="cursore"><label>Paratie longitudinali</label><div class="riga-btn"><button data-n="1">nessuna</button><button data-n="2">1 (2 superfici)</button><button data-n="3">2 (3 superfici)</button></div></div>',
    '<div class="riga-btn">' + LIQUIDI.map(function (q, i) { return '<button data-liq="' + i + '">' + q.nome + '</button>'; }).join('') + '</div>',
    '<div class="riquadro" id="calc-liq"></div>',
    '<p class="nota">Scegli il mare mosso: la superficie del liquido resta orizzontale e il suo baricentro va verso il fianco basso, come se G salisse a Gv (slide 10–12).</p>',
    '</div>',
    // scorrevoli
    '<div data-pannello="scorrevoli" hidden>',
    '<h2>Carichi scorrevoli</h2>',
    '<div class="griglia-btn">' + ORD_STIV.map(function (k) { return '<button data-stiv="' + k + '">' + STIVAGGI[k] + '</button>'; }).join('') + '</div>',
    '<div class="riga-btn"><button id="b-ricomincia">Ricomincia</button></div>',
    '<div class="riquadro" id="calc-scorr"></div>',
    '<p class="nota">Non livellato: il cumulo lascia vuoti nelle zone laterali alte. Livellato: il carico è spinto a riempire i vuoti. Autostivante: le cisterne alari hanno pareti più ripide del declivio naturale (slide 19–21).</p>',
    '</div>',
    '<details><summary>Come si calcola</summary><ul>',
    '<li>Pendolari: <span class="formula">GG′ = p·z/Δ</span>, con z fino alla testa della gru, a quota articolazione + b·cos α (slide 7, 8). Se il peso viene da terra è un imbarco alla quota della testa (lezione 9).</li>',
    '<li>Liquidi: <span class="formula">FSE = w·i<sub>x</sub>/Δ</span>, <span class="formula">i<sub>x</sub> = L·l³/12</span>; con n superfici uguali <span class="formula">i′<sub>x</sub> = n·L·(l/n)³/12</span>; <span class="formula">GM fluida = GM − FSE</span>; oltre il 98% nessun effetto (slide 9, 13–18).</li>',
    '<li>Scorrevoli: il carico scivola quando il suo pendio supera l\'angolo di declivio naturale; lo sbandamento si calcola come uno spostamento trasversale, tan φ = GG′/GM (lezione 8).</li>',
    '<li>Rollio: la nave oscilla con il suo periodo <span class="formula">T = 2π·k/√(g·GM)</span> (lezione 6); con un liquido a superficie libera vale la GM fluida, quindi la nave rolla più lenta.</li>',
    '<li>Non nelle slide, scelti da me: la nave (11 000 t, KG 6,0 m), la gru (articolazione a 16 m, braccio 20 m), la cisterna 15 × 16 × 5 m, quattro stive come questa su una nave scarica di 6000 t, le granaglie (0,78 t/m³, declivio 25°), la densità del gasolio (0,85), il mare (onde di 7 e 8 s, pendenza 5° e 8°), il raggio d\'inerzia k = 7,2 m (circa 0,4·B) e lo smorzamento del rollio, il piccolo sbandamento costante del vento al traverso, e la regola con cui il carico scorre.</li>',
    '</ul></details>'
  ].join('\n');
  var LEGENDA = ['<span style="--c:#f0605d">G</span>', '<span style="--c:#f4b63f">Gv virtuale</span>', '<span style="--c:#3fd3e8">M</span>', '<span style="--c:#f08a3d">peso alla gru</span>'].join('');
  var GUIDA = [
    '<li><strong>Tre modi:</strong> pendolari (la gru), liquidi (una cisterna con superficie libera), scorrevoli (granaglie in stiva).</li>',
    '<li><strong>Mare:</strong> (liquidi e scorrevoli) fa rollare la nave con il suo periodo proprio: liquido e carico si muovono davvero. Il periodo di rollio è fra i valori.</li>',
    '<li><strong>Sezione:</strong> il disegno mostra la sezione maestra con G, Gv e M; il riquadro sotto i calcoli con le formule della lezione.</li>',
    '<li><strong>Nel visore:</strong> «Modo» e «Mare» in alto, i comandi del modo nelle righe sotto; la sezione a destra.</li>'
  ].join('');

  L.registra({
    id: 'deformabili', lezione: '10', menu: 'Lezione 10 · Carichi deformabili',
    titolo: 'Carichi deformabili', sottotitolo: 'pendolari, liquidi, scorrevoli',
    html: HTML, legenda: LEGENDA, guida: GUIDA, largo: true,
    bottoni: BOT, vrComandi: disegnaComandi, vrGrafico: disegnaGrafico, tocchi: 'trascina il peso per sollevarlo, tocca il braccio della gru, inclina lo scafo', vistaIniziale: 'sezione', oltre: { 'c-p': 3000 },
    viste: { sezione: { z: L.Z_SEZ, yaw: 0.35, pitch: 0.16, r: 3.6, t: new THREE.Vector3(0.25, L.ACQUA_Y + 0.6, L.Z_SEZ), sezione: true } },
    avvia: function () {
      mod.imposta(BASE.D + 150); Tref = mod.T;
      creaSegni();
      creaTocchi(); stato.scorr.sup = supIniziale(stato.scorr.tipo);
      ricalcola(); sincronizza(); mostraPannelli();
      document.querySelectorAll('[data-modo]').forEach(function (b) { b.addEventListener('click', function () { modo(b.dataset.modo); }); });
      document.querySelectorAll('[data-mare]').forEach(function (b) { b.addEventListener('click', function () { stato.mare = +b.dataset.mare; L.sporca(); }); });
      document.querySelectorAll('[data-caso]').forEach(function (b) { b.addEventListener('click', function () { caso(b.dataset.caso); }); });
      document.querySelectorAll('[data-n]').forEach(function (b) { b.addEventListener('click', function () { stato.liq.n = +b.dataset.n; ricalcola(); }); });
      document.querySelectorAll('[data-liq]').forEach(function (b) { b.addEventListener('click', function () { stato.liq.k = +b.dataset.liq; ricalcola(); }); });
      document.querySelectorAll('[data-stiv]').forEach(function (b) { b.addEventListener('click', function () { stivaggio(b.dataset.stiv); }); });
      $('c-p').addEventListener('input', function () { stato.pend.p = +$('c-p').value; ricalcola(); });
      $('c-alfa').addEventListener('input', function () { stato.pend.alfa = +$('c-alfa').value; ricalcola(); sincronizza(); });
      $('c-alza').addEventListener('input', function () { stato.pend.alza = +$('c-alza').value; L.sporca(); });
      $('c-r').addEventListener('input', function () { stato.liq.r = +$('c-r').value; ricalcola(); });
      $('b-solleva').addEventListener('click', solleva);
      $('b-brand').addEventListener('click', brandeggia);
      $('b-ricomincia').addEventListener('click', function () { stivaggio(stato.scorr.tipo); });
    },
    vista: function () { chiaviForme = {}; L.sporca(); },
    scena: aggiornaScena, dom: aggiornaDOM, passo: passo,
    ar: function () { var d = descrivi(), e = $('ar-stato'); if (e) { e.textContent = d.t; e.style.color = d.c; } },
    verifica: {
      gancio: function (s) { return s.stato.modo === 'pendolare' && s.calc.pos === 'gancio' && s.stato.pend.alza <= 0.5; },
      paratie: function (s) { return s.stato.modo === 'liquidi' && s.stato.liq.n === 3 && s.calc.libera; },
      piena: function (s) { return s.stato.modo === 'liquidi' && s.stato.liq.r >= 98; },
      scorre: function (s) { return s.stato.modo === 'scorrevoli' && s.stato.scorr.tipo === 'nonliv' && Math.abs(s.stato.lista) >= 3 * D2R; },
      autostivante: function (s, mem) {
        var ok = s.stato.modo === 'scorrevoli' && s.stato.scorr.tipo === 'auto' && s.stato.mare === 2 && Math.abs(s.stato.lista) < 1 * D2R;
        if (!ok) { mem.t0 = 0; return false; }
        mem.t0 = mem.t0 || Date.now();
        return Date.now() - mem.t0 > 10000;
      }
    },
    stato: function () { return { stato: stato, calc: calc, modo: modo, stivaggio: stivaggio, caso: caso, solleva: solleva, brandeggia: brandeggia, carico: carico }; }
  });
})();
