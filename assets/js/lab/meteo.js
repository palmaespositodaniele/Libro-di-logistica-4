/* Modulo «Criterio meteorologico e Stockholm agreement» (lezione 4).
   La nave della vasca davanti al vento di 50 kt: braccio sbandante lw1 = P·A·Z/(1000·g·Δ) (slide 7),
   angolo di equilibrio φ0 (slide 8), rollio φ1 sopravento per le onde (slide 11–12) e raffica lw2 = 1,5·lw1
   con il confronto delle aree (slide 9–10). La nave rolla davvero: vento, onde, raffica.
   In fondo l'acqua sul ponte ro-ro dello Stockholm agreement (slide 13–23). */
(function () {
  'use strict';
  var L = Lab, F = L.F, NAVE = L.NAVE, mod = L.mod, S = L.S, COL = L.COL;
  var f = L.f, fs = L.fs, mig = L.mig, clamp = L.clamp, $ = L.$;
  var R2D = 180 / Math.PI, D2R = Math.PI / 180, MEZZO = NAVE.L / 2;
  var PVENTO = 504;                                  // Pa, vento costante di 50 kt (slide 7)
  var TIER = { p: 300, alto: 2.6 };                  // un piano di contenitori su tutte e quattro le boccaporte
  var BOCC = [-34, -16, 16, 34];
  var APERTURA = { x: 7.2, y: NAVE.D + 2.4 };        // ventilatore della stiva (apertura non stagna)

  /* ---------- tabelle dell'IS Code 2008, parte A, 2.3.4 (slide 12) ---------- */
  var TX1 = [[2.4, 1.0], [2.5, 0.98], [2.6, 0.96], [2.7, 0.95], [2.8, 0.93], [2.9, 0.91], [3.0, 0.90], [3.1, 0.88], [3.2, 0.86], [3.4, 0.82], [3.5, 0.80]];
  var TX2 = [[0.45, 0.75], [0.50, 0.82], [0.55, 0.89], [0.60, 0.95], [0.65, 0.97], [0.70, 1.00]];
  var TK = [[0, 1.0], [1.0, 0.98], [1.5, 0.95], [2.0, 0.88], [2.5, 0.79], [3.0, 0.74], [3.5, 0.72], [4.0, 0.70]];
  var TS = [[6, 0.100], [7, 0.098], [8, 0.093], [12, 0.065], [14, 0.053], [16, 0.044], [18, 0.038], [20, 0.035]];
  function tab(t, x) {          // interpolazione lineare, valori estremi oltre i bordi
    if (x <= t[0][0]) return t[0][1];
    for (var i = 1; i < t.length; i++) if (x <= t[i][0]) return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0]);
    return t[t.length - 1][1];
  }

  /* ---------- superfici laterali esposte al vento ---------- */
  function qp(z) { return L.quotaPonte(z); }
  function sovrastrutture() {
    var y0 = qp(-51), l = [];
    function b(nome, lung, alto, y) { l.push({ nome: nome, A: lung * alto, z: y + alto / 2 }); }
    b('casseretto, 1° piano', 10, 2.8, y0); b('casseretto, 2° piano', 9, 2.8, y0 + 2.8); b('casseretto, 3° piano', 8, 2.8, y0 + 5.6);
    b('plancia', 6, 2.6, y0 + 8.4); b('alette di plancia', 2.5, 2.6, y0 + 8.4); b('fumaiolo', 5, 7, y0 + 8.4);
    BOCC.forEach(function (z, i) { b('mastra boccaporto ' + (i + 1), 13.4, 1.9, qp(z)); });
    [-25, 25].forEach(function (z) { b('gru, colonna', 2.4, 7, qp(z)); b('gru, cabina', 3, 2.2, qp(z) + 7); b('gru, braccio', 21, 0.7, qp(z) + 9.2); });
    b('albero di prua', 0.7, 10, qp(50)); b('castello', 6, 1.4, qp(56));
    return l;
  }
  var SOVR = null;
  function areaLaterale(T, tier) {
    var parti = [], A = 0, M = 0;
    // fiancata sopra il galleggiamento, con il cavallino
    var n = 120, dz = NAVE.L / n, As = 0, Ms = 0;
    for (var i = 0; i <= n; i++) {
      var z = -MEZZO + i * dz, D = NAVE.param(z / MEZZO).D, h = Math.max(0, D - T), w = (i === 0 || i === n ? 0.5 : 1) * dz;
      As += w * h; Ms += w * h * (T + h / 2);
    }
    parti.push({ nome: 'fiancata (opera morta)', A: As, z: Ms / As });
    var Asv = 0, Msv = 0;
    SOVR.forEach(function (q) { Asv += q.A; Msv += q.A * q.z; });
    parti.push({ nome: 'sovrastrutture, mastre e gru', A: Asv, z: Msv / Asv });
    for (var k = 0; k < tier; k++) {
      var Ac = 4 * 12.4 * TIER.alto, zc = 0;
      BOCC.forEach(function (z) { zc += qp(z) + 1.9 + (k + 0.5) * TIER.alto; }); zc /= 4;
      parti.push({ nome: (k + 1) + '° piano di contenitori', A: Ac, z: zc });
    }
    parti.forEach(function (q) { A += q.A; M += q.A * q.z; });
    return { parti: parti, A: A, zA: M / A };
  }

  /* ---------- stato e calcolo ---------- */
  var stato = { delta0: 10000, KG0: 5.8, tier: 0, Ak: 0, theta: 0, omega: 0, fase: 'calma', t: 0, veloce: 1, aree: true };
  var calc = null, KGatt = 5.8, lwAtt = 0;
  function gzA(d) { return mod.gz(d, KGatt); }
  function area(a, b, fn) {
    if (b <= a) return 0;
    var n = Math.max(2, Math.ceil((b - a) / 0.25)), h = (b - a) / n, s = 0;
    for (var i = 0; i <= n; i++) s += (i === 0 || i === n ? 0.5 : 1) * fn(a + i * h);
    return s * h * D2R;
  }
  function zero(fn, a, b) {
    var fa = fn(a);
    for (var i = 0; i < 50; i++) { var m = (a + b) / 2, fm = fn(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; }
    return (a + b) / 2;
  }
  function angoloAllagamento() {
    for (var d = 1; d <= 90; d++) {
      var r = F.ruota(APERTURA.x, APERTURA.y, d * D2R);
      if (r[1] < mod.tab.W[d]) {
        var a = d - 1, b = d;
        for (var k = 0; k < 25; k++) { var m = (a + b) / 2, rr2 = F.ruota(APERTURA.x, APERTURA.y, m * D2R); if (rr2[1] < mod.interp(m).w) b = m; else a = m; }
        return (a + b) / 2;
      }
    }
    return null;
  }

  function ricalcola(soloAngolo) {
    if (!soloAngolo || !calc) {
      var D = stato.delta0 + stato.tier * TIER.p, M = stato.delta0 * stato.KG0;
      for (var k = 0; k < stato.tier; k++) { var zc = 0; BOCC.forEach(function (z) { zc += qp(z) + 1.9 + (k + 0.5) * TIER.alto; }); M += TIER.p * zc / 4; }
      var KG = M / D;
      KGatt = KG;
      mod.imposta(D);
      var h = mod.h, T = mod.T, cv = mod.curva(KG), GM = h.KM - KG;
      var al = areaLaterale(T, stato.tier), Z = al.zA - T / 2;
      var lw1 = PVENTO * al.A * Z / (1000 * F.G * D), lw2 = 1.5 * lw1;
      // φ1: 109·k·X1·X2·√(r·s)
      var B = NAVE.B, Lw = mod.tavolaRiga(T), CB = Lw.V / (NAVE.L * B * T);
      var X1 = tab(TX1, B / T), X2 = tab(TX2, CB), kk = tab(TK, stato.Ak * 100 / (NAVE.L * B));
      var OG = KG - T, r = 0.73 + 0.6 * OG / T;
      var C = 0.373 + 0.023 * (B / T) - 0.043 * (NAVE.L / 100), Troll = GM > 0.01 ? 2 * C * B / Math.sqrt(GM) : Infinity;
      var s = tab(TS, Troll), phi1 = 109 * kk * X1 * X2 * Math.sqrt(Math.max(0, r) * s);
      // angoli
      var phi0 = null, phiI = null, phiC = null, fin = cv.scomparsa !== null ? cv.scomparsa : 180;
      var d1 = function (x) { return gzA(x) - lw1; }, d2 = function (x) { return gzA(x) - lw2; };
      for (var a = 0.25; a <= fin; a += 0.25) if (d1(a) >= 0 && d1(a - 0.25) < 0) { phi0 = zero(d1, a - 0.25, a); break; }
      for (a = 0.25; a <= fin; a += 0.25) {
        if (phiI === null && d2(a) >= 0 && d2(a - 0.25) < 0) phiI = zero(d2, a - 0.25, a);
        else if (phiI !== null && d2(a) < 0) { phiC = zero(d2, a - 0.25, a); break; }
      }
      var phiF = angoloAllagamento(), phi2 = Math.min(50, phiF === null ? 50 : phiF, phiC === null ? 50 : phiC);
      var ponte = mod.tab.ponte, lim0 = Math.min(16, ponte === null ? 16 : 0.8 * ponte);
      var start = phi0 !== null ? phi0 - phi1 : null;
      var aRossa = phi0 !== null && phiI !== null ? area(start, phiI, function (x) { return lw2 - gzA(x); }) : null;
      var bVerde = phiI !== null && phi2 > phiI ? area(phiI, phi2, function (x) { return gzA(x) - lw2; }) : 0;
      calc = {
        delta: D, KG: KG, T: T, KM: h.KM, GM: GM, cv: cv, al: al, Z: Z, lw1: lw1, lw2: lw2,
        B: B, CB: CB, X1: X1, X2: X2, kk: kk, OG: OG, r: r, C: C, Troll: Troll, s: s, phi1: phi1,
        phi0: phi0, phiI: phiI, phiC: phiC, phiF: phiF, phi2: phi2, ponte: ponte, lim0: lim0, start: start, aRossa: aRossa, bVerde: bVerde,
        ok0: phi0 !== null && phi0 <= lim0, okAree: aRossa !== null && bVerde >= aRossa
      };
    }
    var it = mod.interp(stato.theta);
    calc.theta = stato.theta; calc.th = stato.theta * D2R; calc.w = it.w; calc.KN = it.KN; calc.By = it.By;
    calc.GZ = it.KN - calc.KG * Math.sin(calc.th); calc.sez = mod.sezione(stato.theta, it.w);
    L.sporca();
  }

  /* ---------- toccare la nave: un tocco sullo scafo fa partire la fase seguente della prova; G si trascina ---------- */
  function creaTocchi() {
    var ORD = ['calma', 'vento', 'onde', 'raffica'];
    L.afferrabile([L.scafo], { inizio: function () { fase(ORD[(ORD.indexOf(stato.fase) + 1) % ORD.length]); } });
    var kg0 = 0;
    L.info(P.G, function () { return 'G · KG ' + f(calc.KG, 2) + ' m · GM ' + fs(calc.GM, 2) + ' m (trascinalo)'; }, L.trascina({
      perno: function () { return P.G.getWorldPosition(new THREE.Vector3()); },
      inizio: function () { kg0 = stato.KG0; },
      muovi: function (d) { setKG(kg0 + d.y); }
    }));
    L.info(P.cA, function () { return 'centro dell\'area esposta al vento · Z ' + f(calc.Z, 2) + ' m dal centro della carena'; });
    L.info(P.cU, 'T/2 · metà immersione: qui agisce la resistenza dell\'acqua');
    L.info(P.vent, function () { return 'apertura non stagna · allagamento a ' + (calc.phiF === null ? '—' : f(calc.phiF, 1) + '°'); });
  }

  /* ---------- la prova: vento, onde, raffica ---------- */
  var SMORZ = 0.12;
  function fase(n) {
    stato.fase = n; stato.t = 0;
    if (n === 'calma') { stato.theta = 0; stato.omega = 0; lwAtt = 0; }
    if (n === 'vento') { lwAtt = calc.lw1; }
    if (n === 'onde') { lwAtt = calc.lw1; if (calc.phi0 !== null) { stato.theta = calc.phi0; stato.omega = 0; } }
    if (n === 'raffica') { lwAtt = calc.lw2; if (calc.start !== null) { stato.theta = calc.start; stato.omega = 0; } stato.maxRaffica = stato.theta; }
    ricalcola(true);
  }
  function passo(dt) {
    if (stato.fase === 'calma') return;
    var t = dt * stato.veloce, n = Math.max(1, Math.ceil(t / 0.01)), h = t / n, k2 = mod.k * mod.k;
    stato.t += t;
    if (stato.fase === 'onde') {
      // le onde fanno rollare la nave di ±φ1 intorno a φ0, con il suo periodo
      var Tn = mod.periodo(calc.GM) || 12, am = Math.min(1, stato.t / Tn) * calc.phi1;
      stato.theta = (calc.phi0 || 0) - am * Math.sin(2 * Math.PI * stato.t / Tn);
    } else {
      var c = stato.fase === 'raffica' && stato.t < 1.5 * (mod.periodo(calc.GM) || 12) ? 0 : SMORZ;   // la prima oscillazione dopo la raffica è senza smorzamento
      for (var i = 0; i < n; i++) {
        var acc = -F.G * (gzA(stato.theta) - lwAtt) / k2 - c * stato.omega;
        stato.omega += acc * h; stato.theta = L.avvolgi(stato.theta + stato.omega * h * R2D);
      }
      if (stato.fase === 'raffica') stato.maxRaffica = Math.max(stato.maxRaffica, stato.theta);
    }
    ricalcola(true);
  }

  /* ---------- 3D ---------- */
  var P = {}, E = {}, carenaMesh, nave = L.nave, scafo = L.scafo, tierMesh = [], frecceVento = [], gruppoVento;
  var V = function (x, y, z) { return new THREE.Vector3(x, y, z === undefined ? 0.04 : z); };
  function creaSegni() {
    carenaMesh = L.sopra(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0x5fc4f5, transparent: true, opacity: 0.85, depthWrite: false })), 6);
    carenaMesh.position.z = 0.03; nave.add(carenaMesh);
    P.G = L.punto(COL.g, 0.018); E.G = L.etichetta('G', '#f4b63f');
    P.cA = L.punto(0xf08a3d, 0.014, scafo); E.cA = L.etichetta('centro di A', '#f08a3d', scafo, 0.026);
    P.cU = L.punto(0x7cc4f0, 0.014, scafo); E.cU = L.etichetta('T/2', '#7cc4f0', scafo, 0.026);
    P.Z = L.tratteggio(0xf08a3d, scafo); E.Z = L.etichetta('Z', '#f08a3d', scafo, 0.03);
    P.vent = L.punto(0xf0605d, 0.012); E.vent = L.etichetta('apertura', '#f0605d', nave, 0.024);
    var colori = [0xc0392b, 0x2e86c1, 0x27ae60, 0xd68910, 0x7d3c98, 0x566573];
    for (var k = 0; k < 3; k++) {
      var g = new THREE.Group();
      BOCC.forEach(function (zc, h) {
        var y = qp(zc) + 1.9 + k * TIER.alto;
        for (var i = -2; i <= 2; i++) for (var j = 0; j < 2; j++) {
          var b = new THREE.Mesh(new THREE.BoxGeometry(2.44 * S, 2.55 * S, 6.0 * S), new THREE.MeshStandardMaterial({ color: colori[(k + i + h + j + 9) % 6], roughness: 0.7 }));
          b.position.set(i * 2.5 * S, (y + 1.3) * S, (zc + (j - 0.5) * 6.2) * S); g.add(b);
        }
      });
      g.visible = false; scafo.add(g); tierMesh.push(g);
    }
    // vento: frecce da sinistra (lato sopravento) verso dritta
    gruppoVento = new THREE.Group(); nave.add(gruppoVento);
    var mat = new THREE.MeshBasicMaterial({ color: 0xdfeaf5, transparent: true, opacity: 0.8, depthWrite: false });
    for (var q = 0; q < 14; q++) {
      var fr = new THREE.Group();
      var asta = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.3, 6), mat); asta.rotation.z = Math.PI / 2; fr.add(asta);
      var punta = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.04, 10), mat); punta.rotation.z = -Math.PI / 2; punta.position.x = 0.17; fr.add(punta);
      fr.userData = { y: 0.08 + (q % 7) * 0.18, z: -0.1 + Math.floor(q / 7) * 0.2 - (q % 3) * 0.05, fase: q * 0.37 };
      gruppoVento.add(fr); frecceVento.push(fr);
    }
    E.vento = L.etichetta('vento 50 kt', '#dfeaf5', nave, 0.03);
  }
  function aggiornaScena() {
    var c = calc, th = c.th, ox = -c.KG * Math.sin(th), oy = -c.w;
    function m(x, y) { return V((x + ox) * S, (y + oy) * S); }
    function daNave(x, y) { var r = F.ruota(x, y, th); return m(r[0], r[1]); }
    L.assetto.position.set(0, 0, 0); L.assetto.rotation.set(0, 0, 0);
    scafo.position.set(ox * S, oy * S, 0); scafo.rotation.z = -th;
    var forma = new THREE.Shape(c.sez.sub.map(function (p) { return new THREE.Vector2((p[0] + ox) * S, (p[1] + oy) * S); }));
    carenaMesh.geometry.dispose(); carenaMesh.geometry = new THREE.ShapeGeometry(forma);
    carenaMesh.visible = L.vistaAttuale() === 'sezione';
    var G = daNave(0, c.KG); P.G.position.copy(G); E.G.position.set(G.x - 0.1, G.y + 0.03, 0.06);
    tierMesh.forEach(function (g, k) { g.visible = k < stato.tier; });
    // centro della superficie esposta e centro dell'area immersa, sul fianco sopravento (sinistra)
    var xs = -(NAVE.B / 2 + 0.4) * S, zs = 0.05;
    P.cA.position.set(xs, c.al.zA * S, zs); P.cU.position.set(xs, c.T / 2 * S, zs);
    L.segmento(P.Z, P.cA.position, P.cU.position);
    E.cA.position.set(xs - 0.2, c.al.zA * S, zs); E.cU.position.set(xs - 0.12, c.T / 2 * S, zs);
    E.Z.cambia('Z = ' + f(c.Z, 2) + ' m'); E.Z.position.set(xs - 0.2, (c.al.zA + c.T / 2) / 2 * S, zs);
    var A = daNave(APERTURA.x, APERTURA.y); P.vent.position.set(A.x, A.y, 0.05); E.vent.position.set(A.x + 0.08, A.y + 0.04, 0.06);
    P.vent.material.color.setHex(A.y < 0 ? 0xf0605d : 0xf4b63f);
    var vis = stato.fase !== 'calma';
    gruppoVento.visible = E.vento.visible = vis;
    E.vento.cambia(stato.fase === 'raffica' ? 'raffica: 1,5 × pressione' : 'vento 50 kt');
    E.vento.position.set(-1.1, 1.0, 0.1);
  }
  function animaVento(dt) {
    if (!gruppoVento || !gruppoVento.visible) return;
    var vel = stato.fase === 'raffica' ? 1.6 : 1.0;
    frecceVento.forEach(function (fr) {
      fr.userData.fase = (fr.userData.fase + dt * 0.45 * vel) % 1;
      var u = fr.userData.fase;
      fr.position.set(-1.6 + u * 1.3, fr.userData.y, fr.userData.z);
      fr.scale.set(vel, vel, vel);
      fr.children.forEach(function (o) { o.material.opacity = 0.8 * Math.sin(Math.PI * u); });
    });
  }

  /* ---------- parole ---------- */
  function descrivi() {
    var c = calc, ok = c.ok0 && c.okAree;
    if (Math.abs(stato.theta) > 120) return { t: 'SCUFFIATA', c: '#f0605d', frase: 'La raffica, arrivata mentre la nave era rollata sopravento, l\'ha portata oltre il capovolgimento.' };
    if (stato.fase === 'raffica' && c.phiF !== null && stato.theta > c.phiF) return { t: 'APERTURA IN ACQUA', c: '#f08a5d', frase: 'Il ventilatore della stiva è andato sott\'acqua: allagamento progressivo.' };
    var r = ok ? { t: 'CRITERIO METEOROLOGICO RISPETTATO', c: '#34c77b' } : { t: 'CRITERIO METEOROLOGICO NON RISPETTATO', c: '#f4b63f' };
    if (stato.fase === 'calma') r.frase = 'Nave in calma. Premi «1 · Vento costante»: la nave si inclina fino a φ0 = ' + (c.phi0 === null ? '—' : f(c.phi0, 1) + '°') + '.';
    else if (stato.fase === 'vento') r.frase = 'Vento di 50 kt al traverso: braccio sbandante lw1 = ' + f(c.lw1, 3) + ' m. La nave rolla e si assesta a φ0 = ' + f(c.phi0 || 0, 1) + '° (limite ' + f(c.lim0, 1) + '°).';
    else if (stato.fase === 'onde') r.frase = 'Le onde del vento fanno rollare la nave di ±' + f(c.phi1, 1) + '° intorno a φ0. Il momento peggiore è quando è rollata sopravento, a ' + f(c.start || 0, 1) + '°: lì arriva la raffica.';
    else r.frase = 'Raffica: lw2 = 1,5·lw1 = ' + f(c.lw2, 3) + ' m, partendo da ' + f(c.start || 0, 1) + '°. La nave rolla sottovento fino a ' + f(stato.maxRaffica, 1) + '°: ci si ferma dove l\'area verde ha restituito l\'energia dell\'area rossa.';
    return r;
  }

  /* ---------- diagramma ---------- */
  function disegnaDiagramma(x, X0, Y0, W, H, k) {
    var c = calc, pt = c.cv.punti;
    x.save(); x.translate(X0, Y0);
    x.fillStyle = '#0a1520'; L.rr(x, 0, 0, W, H, 10 * k); x.fill();
    var amin = Math.floor(Math.min(-5, (c.start || 0) - 5) / 10) * 10, amax = 70;
    var ml = 46 * k, mr = 12 * k, mt = 22 * k, mb = 34 * k, w = W - ml - mr, h = H - mt - mb;
    var ymax = Math.max(0.3, c.lw2 * 1.5), ymin = 0;
    for (var d = amin; d <= amax; d++) { var g = gzA(d); ymax = Math.max(ymax, g); ymin = Math.min(ymin, g); }
    var pad = (ymax - ymin) * 0.08; ymax += pad; ymin -= pad;
    function X(v) { return ml + (v - amin) / (amax - amin) * w; }
    function Y(v) { return mt + (ymax - v) / (ymax - ymin) * h; }
    function linea(a, b, cc, dd) { x.beginPath(); x.moveTo(a, b); x.lineTo(cc, dd); x.stroke(); }
    function riempi(a, b, fa, fb, col) {
      if (b <= a) return;
      x.fillStyle = col; x.beginPath();
      for (var t = a; t <= b + 1e-9; t += 0.25) x.lineTo(X(t), Y(fa(t)));
      for (t = b; t >= a - 1e-9; t -= 0.25) x.lineTo(X(t), Y(fb(t)));
      x.closePath(); x.fill();
    }
    var l2 = function () { return c.lw2; };
    if (stato.aree && c.start !== null && c.phiI !== null) {
      riempi(c.start, c.phiI, l2, gzA, 'rgba(240,96,93,0.38)');
      riempi(c.phiI, c.phi2, gzA, l2, 'rgba(52,199,123,0.35)');
    }
    x.font = (11.5 * k) + 'px Atkinson, sans-serif'; x.lineWidth = k; x.strokeStyle = 'rgba(255,255,255,0.07)'; x.fillStyle = '#93a7ba';
    x.textAlign = 'center'; x.textBaseline = 'top';
    for (d = Math.ceil(amin / 10) * 10; d <= amax; d += 10) { linea(X(d), mt, X(d), mt + h); x.fillText(d + '°', X(d), mt + h + 5 * k); }
    x.fillText('sbandamento φ (negativo = sopravento)', ml + w / 2, mt + h + 19 * k);
    var st = ymax - ymin > 1.5 ? 0.5 : ymax - ymin > 0.6 ? 0.2 : 0.1;
    x.textAlign = 'right'; x.textBaseline = 'middle';
    for (var v = Math.ceil(ymin / st) * st; v <= ymax; v += st) { linea(ml, Y(v), ml + w, Y(v)); x.fillText(f(v, 1), ml - 5 * k, Y(v)); }
    x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText('GZ (m)', 5 * k, 4 * k);
    x.strokeStyle = 'rgba(255,255,255,0.4)'; linea(ml, Y(0), ml + w, Y(0)); linea(X(0), mt, X(0), mt + h);
    x.strokeStyle = '#b98cf5'; x.lineWidth = 3 * k; x.beginPath();
    for (d = amin; d <= amax; d += 0.5) { if (d === amin) x.moveTo(X(d), Y(gzA(d))); else x.lineTo(X(d), Y(gzA(d))); }
    x.stroke();
    x.lineWidth = 2 * k;
    x.strokeStyle = '#f4b63f'; linea(X(amin), Y(c.lw1), X(amax), Y(c.lw1));
    x.strokeStyle = '#f08a3d'; x.setLineDash([7 * k, 4 * k]); linea(X(amin), Y(c.lw2), X(amax), Y(c.lw2)); x.setLineDash([]);
    x.font = '700 ' + (11 * k) + 'px Atkinson, sans-serif';
    x.fillStyle = '#f4b63f'; x.textAlign = 'right'; x.textBaseline = 'top'; x.fillText('lw1', X(amax) - 4 * k, Y(c.lw1) + 2 * k);
    x.fillStyle = '#f08a3d'; x.textBaseline = 'bottom'; x.fillText('lw2 = 1,5·lw1', X(amax) - 4 * k, Y(c.lw2) - 2 * k);
    function vert(a, col, s, riga) {
      if (a === null || a < amin || a > amax) return;
      x.setLineDash([4 * k, 4 * k]); x.strokeStyle = col; x.lineWidth = 1.5 * k; linea(X(a), mt + 14 * k, X(a), mt + h); x.setLineDash([]);
      x.fillStyle = col; x.font = '700 ' + (11 * k) + 'px Atkinson, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'top'; x.fillText(s, X(a), mt - 12 * k + riga * 13 * k);
    }
    vert(c.start, '#f59a97', 'φ0−φ1', 0); vert(c.phi0, '#f4b63f', 'φ0', 1); vert(c.phiI, '#d9c2fb', '', 0); vert(c.phi2, '#5fe0a0', 'φ2', 0);
    var a = stato.theta;
    if (a >= amin && a <= amax) { x.fillStyle = '#fff'; x.strokeStyle = '#f0605d'; x.lineWidth = 2.5 * k; x.beginPath(); x.arc(X(a), Y(gzA(a)), 6 * k, 0, 7); x.fill(); x.stroke(); }
    x.restore();
  }

  /* ---------- Stockholm: acqua sul ponte ro-ro (slide 22) ---------- */
  var stoc = { fr: 1.0 };
  function hw(fr) { return fr <= 0.3 ? 0.5 : fr >= 2 ? 0 : 0.5 * (2 - fr) / 1.7; }
  function disegnaStockholm() {
    var t = preparaTela('stockholm'); if (!t) return;
    var x = t.x, W = t.W, H = t.H, fr = stoc.fr, h = hw(fr);
    x.fillStyle = '#0a1520'; L.rr(x, 0, 0, W, H, 10); x.fill();
    var sc = H * 0.16, larg = W * 0.2, cx = 14 + larg, mare = H * 0.68, fondo = H - 10, rag = 16;
    var ponte = mare - fr * sc;
    x.fillStyle = 'rgba(56,168,224,0.35)'; x.fillRect(0, mare, W * 0.6, H - mare);
    x.strokeStyle = '#7cc4f0'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, mare); x.lineTo(W * 0.6, mare); x.stroke();
    // scafo e ponte ro-ro
    x.fillStyle = 'rgba(28,53,87,0.92)'; x.strokeStyle = '#dfe7ee'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(cx - larg, ponte - 0.9 * sc); x.lineTo(cx - larg, fondo - rag); x.quadraticCurveTo(cx - larg, fondo, cx - larg + rag, fondo);
    x.lineTo(cx + larg - rag, fondo); x.quadraticCurveTo(cx + larg, fondo, cx + larg, fondo - rag); x.lineTo(cx + larg, ponte - 0.9 * sc); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#5f7568'; x.fillRect(cx - larg, ponte - 2, 2 * larg, 4);
    // acqua sul ponte, come nella figura della slide: cuneo più alto da un lato
    if (h > 0) {
      x.fillStyle = 'rgba(95,196,245,0.85)';
      x.beginPath(); x.moveTo(cx - larg, ponte); x.lineTo(cx + larg, ponte); x.lineTo(cx + larg, ponte - h * sc * 1.6); x.lineTo(cx - larg, ponte - h * sc * 0.4); x.closePath(); x.fill();
    }
    x.fillStyle = '#e6edf3'; x.font = '700 13px Atkinson, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle';
    function quota(xx, y1, y2, s, col) {
      x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 1.5; x.beginPath(); x.moveTo(xx, y1); x.lineTo(xx, y2); x.stroke();
      x.beginPath(); x.moveTo(xx - 5, y1); x.lineTo(xx + 5, y1); x.moveTo(xx - 5, y2); x.lineTo(xx + 5, y2); x.stroke();
      x.fillText(s, xx + 8, (y1 + y2) / 2);
    }
    if (fr > 0.05) quota(cx + larg + 12, mare, ponte, 'fr ' + f(fr, 2), '#f4b63f');
    if (h > 0) quota(cx + larg + 12, ponte, ponte - h * sc, 'hw ' + f(h, 2), '#5fc4f5');
    x.fillStyle = '#cad7e3'; x.font = '11px Atkinson, sans-serif'; x.fillText('ponte ro-ro', cx - larg + 6, ponte + 10);
    x.fillStyle = '#93a7ba'; x.fillText('galleggiamento dopo il danno', 6, mare + 12);
    // grafico hw(fr)
    var gx = W * 0.66, gy = 22, gw = W - gx - 12, gh = H * 0.6;
    x.strokeStyle = 'rgba(255,255,255,0.3)'; x.lineWidth = 1; x.strokeRect(gx, gy, gw, gh);
    function GX(v) { return gx + v / 2.5 * gw; } function GY(v) { return gy + gh - v / 0.6 * gh; }
    x.strokeStyle = '#5fc4f5'; x.lineWidth = 2.5; x.beginPath();
    for (var v = 0; v <= 2.5; v += 0.05) { if (v === 0) x.moveTo(GX(v), GY(hw(v))); else x.lineTo(GX(v), GY(hw(v))); }
    x.stroke();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(GX(fr), GY(h), 4.5, 0, 7); x.fill();
    x.fillStyle = '#93a7ba'; x.font = '11px Atkinson, sans-serif'; x.textAlign = 'center';
    x.fillText('fr (m)', gx + gw / 2, gy + gh + 12); ['0', '0,3', '2', '2,5'].forEach(function (s, i) { var vv = [0, 0.3, 2, 2.5][i]; x.fillText(s, GX(vv), gy + gh + 24); });
    x.textAlign = 'left'; x.fillText('hw (m)', gx, gy - 6 > 4 ? gy - 6 : 10);
  }

  /* ---------- pannello ---------- */
  function preparaTela(id) {
    var tela = $(id), dpr = Math.min(window.devicePixelRatio || 1, 2), W = tela.clientWidth, H = tela.clientHeight;
    if (!W) return null;
    if (tela.width !== Math.round(W * dpr)) { tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr); }
    var x = tela.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    return { x: x, W: W, H: H };
  }
  function aggiornaDOM() {
    var c = calc, d = descrivi(), st = $('stato');
    st.textContent = d.t; st.style.color = d.c; $('frase').textContent = d.frase;
    $('v-delta').textContent = mig(c.delta) + ' t'; $('v-t').textContent = f(c.T, 2) + ' m'; $('v-gm').textContent = fs(c.GM, 2) + ' m';
    $('v-a').textContent = mig(c.al.A) + ' m²'; $('v-z').textContent = f(c.Z, 2) + ' m'; $('v-lw1').textContent = f(c.lw1, 3) + ' m';
    $('v-phi0').textContent = c.phi0 === null ? '—' : f(c.phi0, 1) + '°'; $('v-phi1').textContent = f(c.phi1, 1) + '°'; $('v-theta').textContent = f(stato.theta, 1) + '°';
    $('o-delta').textContent = mig(stato.delta0) + ' t'; $('o-kg').textContent = f(stato.KG0, 2) + ' m'; $('o-ak').textContent = mig(stato.Ak) + ' m²';
    [['c-delta', stato.delta0], ['c-kg', stato.KG0], ['c-ak', stato.Ak]].forEach(function (q) { if (document.activeElement !== $(q[0])) $(q[0]).value = q[1]; });
    document.querySelectorAll('[data-tier]').forEach(function (b) { b.classList.toggle('attivo', +b.dataset.tier === stato.tier); });
    document.querySelectorAll('[data-fase]').forEach(function (b) { b.classList.toggle('attivo', b.dataset.fase === stato.fase); });
    document.querySelectorAll('[data-vista]').forEach(function (b) { b.classList.toggle('attivo', b.dataset.vista === L.vistaAttuale()); });
    $('b-vel').textContent = stato.veloce === 1 ? 'Tempo reale' : 'Tempo ×' + stato.veloce;
    var cr = [
      { t: 'φ0 ≤ 16° e ≤ 80% dell\'angolo di ponte in acqua (' + (c.ponte === null ? '—' : f(0.8 * c.ponte, 1) + '°') + ')', v: c.phi0 === null ? 'nessun equilibrio' : f(c.phi0, 1) + '° ≤ ' + f(c.lim0, 1) + '°', ok: c.ok0 },
      { t: 'area verde b ≥ area rossa a', v: c.aRossa === null ? '—' : f(c.bVerde, 4) + ' ≥ ' + f(c.aRossa, 4) + ' m·rad', ok: c.okAree }
    ];
    $('criteri').innerHTML = cr.map(function (q) { return '<tr><td>' + (q.ok ? '<span class="ok">✓</span>' : '<span class="no">✗</span>') + '</td><td>' + q.t + '</td><td>' + q.v + '</td></tr>'; }).join('');
    $('angoli').innerHTML = 'φ0 ' + (c.phi0 === null ? '—' : f(c.phi0, 1) + '°') + ' · φ0 − φ1 = ' + (c.start === null ? '—' : f(c.start, 1) + '°') +
      ' · φ2 = ' + f(c.phi2, 1) + '° (il minore fra allagamento ' + (c.phiF === null ? '—' : f(c.phiF, 1) + '°') + ', 50° e secondo incrocio con lw2 ' + (c.phiC === null ? '—' : f(c.phiC, 1) + '°') + ')';
    $('lw').innerHTML = c.al.parti.map(function (q) { return q.nome + ': ' + mig(q.A) + ' m² a ' + f(q.z, 2) + ' m'; }).join('<br>') +
      '<br>A = <strong>' + mig(c.al.A) + ' m²</strong>, centro a ' + f(c.al.zA, 2) + ' m dalla chiglia · Z = ' + f(c.al.zA, 2) + ' − ' + f(c.T, 2) + '/2 = <strong>' + f(c.Z, 2) + ' m</strong><br>' +
      'lw1 = P·A·Z/(1000·g·Δ) = 504 × ' + mig(c.al.A) + ' × ' + f(c.Z, 2) + ' / (1000 × 9,81 × ' + mig(c.delta) + ') = <strong>' + f(c.lw1, 3) + ' m</strong> · lw2 = <strong>' + f(c.lw2, 3) + ' m</strong>';
    $('phi1').innerHTML =
      'B/d = ' + f(c.B / c.T, 2) + ' → X1 = ' + f(c.X1, 3) + ' · C<sub>B</sub> = ' + f(c.CB, 3) + ' → X2 = ' + f(c.X2, 3) + ' · A<sub>k</sub>·100/(L·B) = ' + f(stato.Ak * 100 / (NAVE.L * NAVE.B), 2) + ' → k = ' + f(c.kk, 3) + '<br>' +
      'OG = KG − d = ' + fs(c.OG, 2) + ' m → r = 0,73 + 0,6·OG/d = ' + f(c.r, 3) + '<br>' +
      'periodo di rollio T = 2·C·B/√GM = ' + (isFinite(c.Troll) ? f(c.Troll, 1) + ' s' : '—') + ' (C = ' + f(c.C, 3) + ') → s = ' + f(c.s, 3) + '<br>' +
      'φ1 = 109 · k · X1 · X2 · √(r·s) = <strong>' + f(c.phi1, 1) + '°</strong>';
    var t = preparaTela('diagramma-meteo'); if (t) disegnaDiagramma(t.x, 0, 0, t.W, t.H, 1);
    $('o-fr').textContent = f(stoc.fr, 2) + ' m'; $('v-hw').innerHTML = 'hw = <strong>' + f(hw(stoc.fr), 2) + ' m</strong>' + (stoc.fr > 0.3 && stoc.fr < 2 ? ' (interpolato: 0,5 × (2 − ' + f(stoc.fr, 2) + ') / 1,7)' : '');
    disegnaStockholm();
  }

  /* ---------- comandi ---------- */
  function cambia() { var f0 = stato.fase; ricalcola(); if (f0 !== 'calma') fase(f0 === 'raffica' || f0 === 'onde' ? f0 : 'vento'); }
  function setDelta(v) { stato.delta0 = Math.round(clamp(v, 6000, 18000) / 50) * 50; cambia(); }
  function setKG(v) { stato.KG0 = Math.round(clamp(v, 4, 14) * 100) / 100; cambia(); }
  function setTier(n) { stato.tier = clamp(n, 0, 3); cambia(); }
  function setAk(v) { stato.Ak = Math.round(clamp(v, 0, 400)); cambia(); }

  var BOT = L.righeBottoni([
    [['f1', '1 · Vento', function () { fase('vento'); }], ['f2', '2 · Onde', function () { fase('onde'); }], ['f3', '3 · Raffica', function () { fase('raffica'); }, '#7a4a1d']],
    [['f0', 'Calma', function () { fase('calma'); }], ['ve', function () { return stato.veloce === 1 ? 'Tempo reale' : 'Tempo ×' + stato.veloce; }, function () { stato.veloce = stato.veloce === 1 ? 4 : 1; L.sporca(); }]],
    [['t-', 'Contenitori −', function () { setTier(stato.tier - 1); }], ['t+', 'Contenitori +', function () { setTier(stato.tier + 1); }]],
    [['k-', 'KG −0,2', function () { setKG(stato.KG0 - 0.2); }], ['k+', 'KG +0,2', function () { setKG(stato.KG0 + 0.2); }]],
    [['vista', function () { return L.vistaAttuale() === 'sezione' ? 'Nave intera' : 'Sezione'; }, function () { L.vista(L.vistaAttuale() === 'sezione' ? 'intera' : 'sezione'); }], ['esci', 'Esci dal visore', function () { L.esci(); }, '#7a2330']]
  ], 640);
  function disegnaComandi(p) {
    var x = p.x, c = calc, d = descrivi();
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 46px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Criterio meteorologico', 40, 72);
    x.strokeStyle = d.c; x.lineWidth = 4; L.rr(x, 40, 96, 920, 62, 14); x.stroke();
    x.fillStyle = d.c; x.font = '700 28px Atkinson, sans-serif'; x.textBaseline = 'middle'; x.fillText(d.t, 60, 128);
    x.fillStyle = '#b8c7d4'; x.font = '26px Atkinson, sans-serif';
    L.righeTesto(x, d.frase, 920).slice(0, 3).forEach(function (r, i) { x.fillText(r, 40, 190 + i * 31); });
    var v = [['Δ', mig(c.delta) + ' t'], ['GM', fs(c.GM, 2) + ' m'], ['A', mig(c.al.A) + ' m²'], ['Z', f(c.Z, 2) + ' m'], ['lw1', f(c.lw1, 3) + ' m'], ['φ0', c.phi0 === null ? '—' : f(c.phi0, 1) + '°'],
      ['φ1', f(c.phi1, 1) + '°'], ['φ adesso', f(stato.theta, 1) + '°']];
    v.forEach(function (q, i) {
      var cx = 40 + (i % 2) * 470, cy = 312 + Math.floor(i / 2) * 44;
      x.font = '27px Atkinson, sans-serif'; x.fillStyle = '#93a7ba'; x.fillText(q[0], cx, cy);
      x.font = '700 30px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; x.fillText(q[1], cx + 170, cy);
    });
    x.font = '25px Atkinson, sans-serif';
    x.fillStyle = c.ok0 ? '#5fe0a0' : '#f59a97'; x.fillText((c.ok0 ? '✓ ' : '✗ ') + 'φ0 ≤ ' + f(c.lim0, 1) + '°', 40, 500);
    x.fillStyle = c.okAree ? '#5fe0a0' : '#f59a97'; x.fillText((c.okAree ? '✓ ' : '✗ ') + 'area b ≥ area a', 40, 532);
    L.disegnaBottoni(p);
    p.tex.needsUpdate = true;
  }
  function disegnaGrafico(p) {
    var x = p.x, W = p.canvas.width, H = p.canvas.height;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 40px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('GZ, vento e raffica', 34, 62);
    x.font = '25px Atkinson, sans-serif'; x.fillStyle = '#93a7ba';
    x.fillText('giallo lw1 · arancio lw2 · rosso area a · verde area b', 34, 100);
    disegnaDiagramma(x, 24, 120, W - 48, H - 144, 2.55);
    p.tex.needsUpdate = true;
  }

  var HTML = [
    '<div class="stato" id="stato">—</div>',
    '<p class="frase" id="frase"></p>',
    '<dl class="valori">',
    '<div><dt>Δ dislocamento</dt><dd id="v-delta"></dd></div><div><dt>T immersione</dt><dd id="v-t"></dd></div><div><dt>GM</dt><dd id="v-gm"></dd></div>',
    '<div><dt>A area laterale</dt><dd id="v-a"></dd></div><div><dt>Z</dt><dd id="v-z"></dd></div><div><dt>lw1</dt><dd id="v-lw1" style="color:var(--g)"></dd></div>',
    '<div><dt>φ0 vento</dt><dd id="v-phi0"></dd></div><div><dt>φ1 rollio</dt><dd id="v-phi1"></dd></div><div><dt>φ adesso</dt><dd id="v-theta"></dd></div>',
    '</dl>',
    '<h2>La prova, tutto insieme</h2>',
    '<div class="riga-btn"><button data-fase="vento">1 · Vento costante</button><button data-fase="onde">2 · Onde</button><button data-fase="raffica">3 · Raffica</button></div>',
    '<div class="riga-btn"><button data-fase="calma">Calma</button><button id="b-vel">Tempo reale</button><button data-vista="sezione">Sezione</button><button data-vista="intera">Nave intera</button></div>',
    '<canvas id="diagramma-meteo"></canvas>',
    '<p class="nota" id="angoli"></p>',
    '<table class="criteri"><tbody id="criteri"></tbody></table>',
    '<h2>La nave</h2>',
    '<div class="cursore"><label for="c-delta">Δ senza contenitori in coperta <output id="o-delta"></output></label><input id="c-delta" type="range" min="6000" max="13000" step="50" value="10000"></div>',
    '<div class="cursore"><label for="c-kg">e il suo KG <output id="o-kg"></output></label><input id="c-kg" type="range" min="4" max="8.5" step="0.01" value="5.8"></div>',
    '<p class="nota">Contenitori in coperta (300 t per piano, 40 contenitori su tutte le boccaporte): più peso in alto e più superficie al vento.</p>',
    '<div class="griglia-btn"><button data-tier="0">Nessuno</button><button data-tier="1">1 piano</button><button data-tier="2">2 piani</button><button data-tier="3">3 piani</button></div>',
    '<div class="cursore"><label for="c-ak">Alette di rollio A<sub>k</sub> <output id="o-ak"></output></label><input id="c-ak" type="range" min="0" max="90" step="1" value="0"><small>più alette, meno rollio: k più piccolo</small></div>',
    '<h2>Braccio sbandante del vento</h2>',
    '<div class="riquadro" id="lw"></div>',
    '<h2>Angolo di rollio φ1</h2>',
    '<div class="riquadro" id="phi1"></div>',
    '<p class="nota">Le tabelle di X1, X2, k e s sono quelle della slide 12. Le formule di r e del periodo T non sono nelle slide: sono quelle dell\'IS Code 2008, parte A, 2.3.4.</p>',
    '<h2>Stockholm agreement: acqua sul ponte ro-ro</h2>',
    '<p class="nota">Dopo un danno, il traghetto deve reggere l\'acqua accumulata sul ponte garage. Quanta dipende dal bordo libero residuo fr (slide 19 e 22).</p>',
    '<canvas id="stockholm"></canvas>',
    '<div class="cursore"><label for="c-fr">Bordo libero residuo fr <output id="o-fr"></output></label><input id="c-fr" type="range" min="0" max="2.5" step="0.01" value="1"></div>',
    '<div class="riquadro" id="v-hw"></div>',
    '<ul class="passi linea-tempo">',
    '<li><strong>1987</strong> Herald of Free Enterprise, in partenza da Zeebrugge · <strong>1990</strong> Scandinavian Star · <strong>1994</strong> Estonia: 1.208 morti in tutto.</li>',
    '<li><strong>SOLAS 90</strong>: stabilità in falla delle navi passeggeri nuove, onda significativa di 1,5 m.</li>',
    '<li><strong>28 febbraio 1996</strong>: Danimarca, Finlandia, Norvegia, Svezia e Regno Unito firmano a Stoccolma; onda significativa fino a 4 m, anche per le navi esistenti.</li>',
    '<li><strong>Direttiva 2003/25/CE</strong> del 14 aprile 2003, in vigore dal 17 novembre 2004: vale per tutti i ro-ro pax in Europa.</li>',
    '</ul>',
    '<details><summary>Come si calcola</summary><ul>',
    '<li>A è la somma delle superfici laterali della nave sopra l\'acqua: fiancata, sovrastrutture, mastre, gru, contenitori (senza togliere le sovrapposizioni). Z va dal centro di A alla metà dell\'immersione.</li>',
    '<li>φ0: dove GZ incontra lw1. La nave parte da φ0 − φ1 (rollata sopravento) e riceve lw2.</li>',
    '<li>Area a (rossa) fra lw2 e GZ da φ0 − φ1 al primo incrocio; area b (verde) fra GZ e lw2 dal primo incrocio a φ2.</li>',
    '<li>Rollio: <span class="formula">φ\'\' = −g·(GZ − lw)/k²</span>; dopo la raffica la prima oscillazione è senza smorzamento, così si vede l\'angolo dove le aree si equivalgono.</li>',
    '<li>Stockholm: <span class="formula">hw = 0,5 m</span> se fr ≤ 0,3 m, <span class="formula">0</span> se fr ≥ 2 m, interpolato in mezzo.</li>',
    '</ul><p>Il vento è sempre 50 kt (504 Pa) e arriva dal lato di sinistra. L\'apertura non stagna è il ventilatore della stiva, come nella lezione 2.</p></details>'
  ].join('\n');
  var LEGENDA = ['<span style="--c:var(--g)">G baricentro</span>', '<span style="--c:#f08a3d">centro di A</span>', '<span style="--c:#7cc4f0">metà immersione</span>', '<span style="--c:#f0605d">apertura non stagna</span>'].join('');
  var GUIDA = [
    '<li><strong>La prova:</strong> premi 1, 2 e 3. Il vento inclina la nave a φ0, le onde la fanno rollare di ±φ1, la raffica arriva quando è rollata sopravento.</li>',
    '<li><strong>Il diagramma:</strong> l\'area rossa è l\'energia che la raffica dà alla nave, quella verde l\'energia che la nave può restituire. Serve verde ≥ rosso.</li>',
    '<li><strong>Cambia la nave:</strong> metti contenitori in coperta: aumentano la superficie al vento e alzano G. Prova anche le alette di rollio.</li>',
    '<li><strong>Stockholm:</strong> in fondo al pannello, quanta acqua deve reggere un traghetto sul ponte garage, secondo il bordo libero residuo.</li>',
    '<li><strong>Nel visore:</strong> pulsanti sul pannello di sinistra; levetta sinistra ←→ per KG, levetta destra avanti/indietro per Δ.</li>'
  ].join('');
  var AR = '<div class="ar-stato" id="ar-stato">—</div><div class="ar-tasti"><button id="ar-avanti">Fase ▶</button><button id="ar-cont">Contenitori</button><button id="ar-esci">Esci</button></div>';
  var ORDINE = ['calma', 'vento', 'onde', 'raffica'];

  L.registra({
    id: 'meteo', lezione: '4', menu: 'Lezione 4 · Criterio meteorologico',
    titolo: 'Criterio meteorologico', sottotitolo: 'vento, onde e raffica (IS Code) · Stockholm agreement',
    html: HTML, legenda: LEGENDA, guida: GUIDA, arHtml: AR, largo: true,
    bottoni: BOT, vrComandi: disegnaComandi, vrGrafico: disegnaGrafico, tocchi: 'tocca lo scafo per la fase seguente della prova, trascina G', vistaIniziale: 'sezione', oltre: { 'c-delta': 18000, 'c-kg': 14, 'c-ak': 400, 'c-fr': 6 },
    avvia: function () {
      SOVR = sovrastrutture();
      creaSegni();
      creaTocchi();
      $('c-delta').addEventListener('input', function () { setDelta(parseFloat($('c-delta').value)); });
      $('c-kg').addEventListener('input', function () { setKG(parseFloat($('c-kg').value)); });
      $('c-ak').addEventListener('input', function () { setAk(parseFloat($('c-ak').value)); });
      $('c-fr').addEventListener('input', function () { stoc.fr = parseFloat($('c-fr').value); L.sporca(); });
      document.querySelectorAll('[data-tier]').forEach(function (b) { b.addEventListener('click', function () { setTier(+b.dataset.tier); }); });
      document.querySelectorAll('[data-fase]').forEach(function (b) { b.addEventListener('click', function () { fase(b.dataset.fase); }); });
      document.querySelectorAll('[data-vista]').forEach(function (b) { b.addEventListener('click', function () { L.vista(b.dataset.vista); }); });
      $('b-vel').addEventListener('click', function () { stato.veloce = stato.veloce === 1 ? 4 : 1; L.sporca(); });
      $('ar-avanti').addEventListener('click', function () { fase(ORDINE[(ORDINE.indexOf(stato.fase) + 1) % 4]); });
      $('ar-cont').addEventListener('click', function () { setTier((stato.tier + 1) % 4); });
      ricalcola();
    },
    scena: aggiornaScena, dom: aggiornaDOM,
    passo: function (dt) { animaVento(dt); passo(dt); if (stato.fase !== 'calma') L.sporca(); },
    ar: function () { var d = descrivi(); $('ar-stato').textContent = d.t; $('ar-stato').style.color = d.c; },
    levette: function (mano, ax, ay, dt) {
      if (mano === 'left' && ax) setKG(stato.KG0 + ax * 0.5 * dt);
      if (mano === 'right' && ay) setDelta(stato.delta0 - ay * 2000 * dt);
    },
    verifica: {
      raffica: function (s) { return s.stato.fase === 'raffica'; },
      promossa: function (s) { return s.stato.tier >= 1 && s.calc.ok0 && s.calc.okAree; },
      bocciata: function (s) { return !(s.calc.ok0 && s.calc.okAree); }
    },
    stato: function () { return { stato: stato, calc: calc }; }
  });
})();
