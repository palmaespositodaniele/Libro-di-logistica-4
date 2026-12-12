/* Modulo «Diagramma di stabilità» (lezione 2).
   Varignon con l'imbarco di contenitori in coperta, diagramma di stabilità statica con i suoi angoli,
   criteri dell'IS Code (slide 19), stabilità dinamica e riserva di stabilità, coppia inclinante con
   angolo di equilibrio statico e dinamico (slide 20–27). La nave rolla davvero sotto la coppia. */
(function () {
  'use strict';
  var L = Lab, F = L.F, NAVE = L.NAVE, mod = L.mod, S = L.S, COL = L.COL;
  var f = L.f, fs = L.fs, mig = L.mig, clamp = L.clamp, avvolgi = L.avvolgi, $ = L.$;
  var R2D = 180 / Math.PI, D2R = Math.PI / 180;

  // carichi: file di contenitori in coperta (300 t ciascuna) e zavorra in doppio fondo
  var FILA = { p: 300, z0: NAVE.D + 1.3, passo: 2.6 };          // baricentro della prima fila e passo fra le file
  var ZAVORRA = { p: 600, z: 0.8 };
  // apertura non stagna: ventilatore della stiva sul ponte, vicino alla murata di dritta
  var APERTURA = { x: 7.2, y: NAVE.D + 2.4, z: -20 };
  var SMORZ = 0.06;

  var stato = { delta0: 10000, KG0: 6.5, file: 0, zavorra: false, theta: 0, omega: 0, dinamica: false, veloce: false, smorza: true, l0: 0, coppia: false, aree: true };
  var calc = null, curva = null, sporcaCurva = true;

  /* ---------- Varignon: dislocamento e baricentro con i carichi ---------- */
  function carichi() {
    var lista = [];
    for (var k = 0; k < stato.file; k++) lista.push({ nome: 'fila ' + (k + 1) + ' in coperta', p: FILA.p, z: FILA.z0 + k * FILA.passo });
    if (stato.zavorra) lista.push({ nome: 'zavorra in doppio fondo', p: ZAVORRA.p, z: ZAVORRA.z });
    var D = stato.delta0, M = stato.delta0 * stato.KG0;
    lista.forEach(function (c) { D += c.p; M += c.p * c.z; });
    return { lista: lista, delta: D, KG: M / D };
  }

  /* ---------- diagramma e suoi elementi ---------- */
  function gzA(dg) { return mod.gz(dg, KGatt); }
  function lh(dg) { return stato.coppia ? stato.l0 * Math.cos(dg * D2R) : 0; }
  function area(a, b, fn) {     // ∫ fn dθ in m·rad, θ in gradi
    if (b <= a) return 0;
    var n = Math.max(2, Math.ceil((b - a) / 0.5)), h = (b - a) / n, s = 0;
    for (var i = 0; i <= n; i++) s += (i === 0 || i === n ? 0.5 : 1) * fn(a + i * h);
    return s * h * D2R;
  }
  function angoloAllagamento() {
    var t = mod.tab;
    for (var d = 1; d <= 90; d++) {
      var r = F.ruota(APERTURA.x, APERTURA.y, d * D2R);
      if (r[1] < t.W[d]) {
        var a = d - 1, b = d;
        for (var k = 0; k < 25; k++) {
          var m = (a + b) / 2, it = mod.interp(m), rr2 = F.ruota(APERTURA.x, APERTURA.y, m * D2R);
          if (rr2[1] < it.w) b = m; else a = m;
        }
        return (a + b) / 2;
      }
    }
    return null;
  }
  function zero(fn, a, b) {
    var fa = fn(a);
    for (var i = 0; i < 50; i++) { var m = (a + b) / 2, fm = fn(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; }
    return (a + b) / 2;
  }
  function analizza() {
    var cv = curva, fin = cv.scomparsa !== null ? cv.scomparsa : 180, ff = angoloAllagamento();
    var A30 = area(0, 30, gzA), A40 = area(0, 40, gzA), lim = Math.min(40, ff === null ? 40 : ff), A3040 = area(30, lim, gzA);
    var gz30 = -Infinity; for (var d = 30; d <= 90; d++) gz30 = Math.max(gz30, gzA(d));
    var crit = [
      { t: 'Area fino a 30° ≥ 0,055 m·rad', v: f(A30, 3), ok: A30 >= 0.055 },
      { t: 'Area fino a 40° ≥ 0,09 m·rad', v: f(A40, 3), ok: A40 >= 0.09 },
      { t: 'Area fra 30° e ' + (lim < 40 ? 'l\'allagamento (' + f(lim, 1) + '°)' : '40°') + ' ≥ 0,03 m·rad', v: f(A3040, 3), ok: A3040 >= 0.03 },
      { t: 'GZ ≥ 0,20 m a 30° o oltre', v: f(gz30, 2) + ' m', ok: gz30 >= 0.2 },
      { t: 'GZ massimo oltre 25° (meglio oltre 30°)', v: cv.max ? cv.max.deg + '°' : '—', ok: !!cv.max && cv.max.deg > 25 },
      { t: 'GM iniziale ≥ 0,15 m', v: fs(cv.GM, 2) + ' m', ok: cv.GM >= 0.15 }
    ];
    var r = { ff: ff, crit: crit, riserva: cv.GM > -0.005 || cv.ingavonamento !== null ? area(cv.ingavonamento || 0, fin, gzA) : 0, s: null, dyn: null, s2: null, residua: null, capovolge: false };
    if (stato.coppia && stato.l0 > 0) {
      var diff = function (x) { return gzA(x) - lh(x); };
      for (var a = 0.5; a <= fin; a += 0.5) {
        if (r.s === null && diff(a) >= 0 && diff(a - 0.5) < 0) r.s = zero(diff, a - 0.5, a);
        else if (r.s !== null && diff(a) < 0) { r.s2 = zero(diff, a - 0.5, a); break; }
      }
      if (r.s === null) r.capovolge = true;
      else {
        // equilibrio dinamico: aree sbandante e raddrizzante uguali, partendo da nave dritta
        var tot = 0, prec = diff(0), lim2 = r.s2 !== null ? r.s2 : fin;
        for (var x = 0.25; x <= lim2; x += 0.25) {
          var c = diff(x), nuovo = tot + 0.5 * (prec + c) * 0.25 * D2R;
          if (x > r.s && nuovo >= 0 && tot < 0) { r.dyn = x - 0.25 + 0.25 * (-tot) / (nuovo - tot); break; }
          tot = nuovo; prec = c;
        }
        if (r.dyn === null) r.capovolge = true;
        else r.residua = area(r.dyn, lim2, diff);
      }
    }
    return r;
  }

  /* ---------- ricalcolo ---------- */
  var KGatt = 7, cache = { chiave: '', an: null };
  function ricalcola() {
    var c = carichi();
    KGatt = c.KG;
    mod.imposta(c.delta);
    var chiave = [c.delta, c.KG, stato.coppia, stato.l0].join('|');
    if (!curva || curva.KG !== c.KG || curva.delta !== c.delta) { curva = mod.curva(c.KG); curva.KG = c.KG; curva.delta = c.delta; }
    var it = mod.interp(stato.theta), th = stato.theta * D2R, h = mod.h, GZ = it.KN - c.KG * Math.sin(th);
    calc = { car: c, delta: c.delta, KG: c.KG, T: mod.T, KM: h.KM, GM: h.KM - c.KG, theta: stato.theta, th: th, w: it.w, KN: it.KN, By: it.By, GZ: GZ, sez: mod.sezione(stato.theta, it.w) };
    if (cache.chiave !== chiave) cache = { chiave: chiave, an: analizza() };
    calc.an = cache.an;
    var a = Math.min(Math.abs(stato.theta), 180);
    calc.din = c.delta * area(0, a, gzA);          // stabilità dinamica fino all'angolo attuale
    L.sporca();
  }

  /* ---------- 3D: sezione, punti, contenitori, ventilatore, coppia sbandante ---------- */
  var P = {}, E = {}, carenaMesh, nave = L.nave, scafo = L.scafo, fileMesh = [], zavMesh, arcoMh;
  var V = function (x, y, z) { return new THREE.Vector3(x, y, z === undefined ? 0.04 : z); };
  function creaSegni() {
    carenaMesh = L.sopra(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0x5fc4f5, transparent: true, opacity: 0.85, depthWrite: false })), 6);
    carenaMesh.position.z = 0.03; nave.add(carenaMesh);
    P.G = L.punto(COL.g, 0.018); P.B1 = L.punto(COL.b1, 0.016); P.M = L.punto(COL.m, 0.014); P.Z = L.punto(COL.z, 0.011);
    E.G = L.etichetta('G', '#f4b63f'); E.B1 = L.etichetta('B₁', '#38a8e0'); E.M = L.etichetta('M', '#3fd3e8'); E.Z = L.etichetta('Z', '#b98cf5');
    P.peso = L.freccia(COL.peso); P.peso.rotation.z = Math.PI; P.spinta = L.freccia(COL.spinta);
    P.gz = L.sopra(new THREE.Mesh(new THREE.BoxGeometry(1, 0.007, 0.007), L.matSopra(COL.z)), 13); nave.add(P.gz);
    // contenitori: 6 file possibili sulla boccaporta di poppa (visibile dalla sezione)
    var colori = [0xc0392b, 0x2e86c1, 0x27ae60, 0xd68910, 0x7d3c98, 0x566573];
    for (var k = 0; k < 6; k++) {
      var g = new THREE.Group(), y = NAVE.D + 1.9 + k * FILA.passo;
      for (var i = -2; i <= 2; i++) for (var j = 0; j < 2; j++) {
        var b = new THREE.Mesh(new THREE.BoxGeometry(2.44 * S, 2.5 * S, 6.0 * S), new THREE.MeshStandardMaterial({ color: colori[(k + i + 9) % 6], roughness: 0.7 }));
        b.position.set(i * 2.5 * S, (y - 1.9 + 1.25 + 0.05) * S, (-16 + (j - 0.5) * 6.2) * S);
        g.add(b);
      }
      g.visible = false; scafo.add(g); fileMesh.push(g);
    }
    // zavorra: acqua nel doppio fondo, sulla sezione
    zavMesh = new THREE.Mesh(new THREE.BoxGeometry(14 * S, 1.4 * S, 40 * S), new THREE.MeshStandardMaterial({ color: 0x2a9fd6, transparent: true, opacity: 0.75 }));
    zavMesh.position.set(0, 0.9 * S, -22 * S); zavMesh.visible = false; scafo.add(zavMesh);
    // ventilatore (apertura non stagna)
    var vent = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0xe8e8e2, roughness: 0.6 });
    var tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * S, 0.45 * S, 2.4 * S, 14), mat); tubo.position.y = 1.2 * S; vent.add(tubo);
    var testa = new THREE.Mesh(new THREE.TorusGeometry(0.6 * S, 0.22 * S, 8, 16, Math.PI), mat); testa.position.set(0, 2.4 * S, 0.0); testa.rotation.y = Math.PI / 2; vent.add(testa);
    vent.position.set(APERTURA.x * S, NAVE.D * S, APERTURA.z * S); scafo.add(vent);
    P.vent = L.punto(0xf0605d, 0.012); E.vent = L.etichetta('apertura', '#f0605d', nave, 0.026);
    // coppia sbandante: arco arancio sopra la nave
    arcoMh = new THREE.Group();
    var m2 = L.matSopra(0xf08a3d);
    arcoMh.add(L.sopra(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.006, 6, 48, Math.PI * 0.7), m2), 11));
    var cono = L.sopra(new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 14), m2), 11);
    cono.position.set(0.2 * Math.cos(0), 0.2 * Math.sin(0), 0); cono.rotation.z = Math.PI; arcoMh.add(cono);
    // arco da 30° a 156°, freccia all'estremo destro: rotazione oraria vista da poppa = sbandamento a dritta
    arcoMh.rotation.z = Math.PI / 6;
    nave.add(arcoMh);
    E.Mh = L.etichetta('coppia sbandante', '#f08a3d', nave, 0.028);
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
    var G = daNave(0, c.KG), M = daNave(0, c.KM), B1 = m(c.KN, c.By), Z = V(B1.x, G.y), lato = c.theta >= 0 ? 1 : -1;
    P.G.position.copy(G); P.M.position.copy(M); P.B1.position.copy(B1); P.Z.position.copy(Z);
    E.G.position.set(G.x - lato * 0.1, G.y + 0.03, 0.06); E.M.position.set(M.x - lato * 0.05, M.y + 0.01, 0.06);
    E.B1.position.set(B1.x + lato * 0.05, B1.y + 0.01, 0.06); E.Z.position.set(Z.x + lato * 0.03, Z.y - 0.03, 0.06);
    var Lf = 0.1;
    P.peso.position.copy(G); L.lunghezzaFreccia(P.peso, Lf);
    P.spinta.position.set(B1.x, B1.y - Lf, B1.z); L.lunghezzaFreccia(P.spinta, Lf);
    var lungo = Math.abs(Z.x - G.x); P.gz.visible = P.Z.visible = E.Z.visible = lungo > 0.004;
    P.gz.position.set((G.x + Z.x) / 2, G.y, G.z); P.gz.scale.x = Math.max(lungo, 0.001);
    fileMesh.forEach(function (g, k) { g.visible = k < stato.file; });
    zavMesh.visible = stato.zavorra;
    var A = daNave(APERTURA.x, APERTURA.y); A.z = 0.05;
    P.vent.position.copy(A); E.vent.position.set(A.x + 0.07, A.y + 0.03, 0.06);
    var inAcqua = A.y < 0; P.vent.material.color.setHex(inAcqua ? 0xf0605d : 0xf4b63f);
    var vis = stato.coppia && stato.l0 > 0;
    arcoMh.visible = E.Mh.visible = vis;
    // il simbolo della coppia gira intorno a G, verso dritta (lato in cui sbanda la nave)
    if (vis) { var sc = 0.45 + stato.l0 * 1.2; arcoMh.position.set(G.x, G.y, 0.05); arcoMh.scale.setScalar(sc); E.Mh.position.set(G.x - 0.2 * sc - 0.12, G.y + 0.16 * sc, 0.06); }
  }

  /* ---------- parole ---------- */
  function descrivi() {
    var an = calc.an, cv = curva, a = Math.abs(stato.theta), r;
    var ok = an.crit.every(function (q) { return q.ok; });
    if (a > 150) r = { t: 'SCUFFIATA', c: '#f0605d' };
    else if (cv.scomparsa !== null && a > cv.scomparsa) r = { t: 'SCUFFIA: oltre l\'angolo di capovolgimento', c: '#f0605d' };
    else if (an.ff !== null && a > an.ff) r = { t: 'APERTURA IN ACQUA: allagamento progressivo', c: '#f08a5d' };
    else if (stato.coppia && stato.l0 > 0 && an.s === null) r = { t: 'LA COPPIA LA CAPOVOLGE', c: '#f0605d' };
    else if (stato.coppia && stato.l0 > 0 && an.dyn === null) r = { t: 'DATA DI COLPO, LA COPPIA LA CAPOVOLGE', c: '#f08a5d' };
    else r = ok ? { t: 'CRITERI IS CODE RISPETTATI', c: '#34c77b' } : { t: 'CRITERI IS CODE NON RISPETTATI', c: '#f4b63f' };
    var fr;
    if (stato.coppia && stato.l0 > 0 && an.s !== null && an.dyn !== null) fr = 'Con la coppia la nave si ferma a ' + f(an.s, 1) + '° (equilibrio statico), ma se la coppia arriva di colpo rolla fino a ' + f(an.dyn, 1) + '° (equilibrio dinamico).';
    else if (stato.coppia && stato.l0 > 0 && an.s !== null) fr = 'Piano piano la nave si fermerebbe a ' + f(an.s, 1) + '°, ma l\'area raddrizzante non basta a fermarla se la coppia arriva di colpo.';
    else if (stato.coppia && stato.l0 > 0) fr = 'Il braccio raddrizzante non arriva mai al braccio sbandante: la coppia porta la nave oltre il capovolgimento.';
    else fr = 'GM ' + fs(cv.GM, 2) + ' m: ' + (cv.GM >= 1.5 ? 'nave dura' : cv.GM >= 0.15 ? 'nave equilibrata' : cv.GM > 0 ? 'nave cedevole' : 'nave instabile da dritta') + '. Riserva di stabilità totale ' + f(an.riserva, 3) + ' m·rad.';
    r.frase = fr;
    return r;
  }

  function angoliNotevoli() {
    var cv = curva, an = calc.an, l = [];
    if (cv.max) l.push({ s: 'max', n: 'GZ massimo', v: cv.max.deg, c: '#d9c2fb' });
    if (cv.angoloPonte !== null) l.push({ s: 'P', n: 'ponte in acqua (flesso)', v: cv.angoloPonte, c: '#7cc4f0' });
    if (an.ff !== null) l.push({ s: 'A', n: 'allagamento', v: an.ff, c: '#f08a5d' });
    if (cv.scomparsa !== null) l.push({ s: 'C', n: 'capovolgimento', v: cv.scomparsa, c: '#f0605d' });
    if (stato.coppia && stato.l0 > 0 && an.s !== null) l.push({ s: 's', n: 'equilibrio statico', v: an.s, c: '#f4b63f' });
    if (stato.coppia && stato.l0 > 0 && an.dyn !== null) l.push({ s: 'd', n: 'equilibrio dinamico', v: an.dyn, c: '#34c77b' });
    return l;
  }
  function testoAngoli() {
    return angoliNotevoli().map(function (q) { return '<span style="color:' + q.c + '"><b>' + q.s + '</b> ' + q.n + ' ' + f(q.v, q.s === 's' || q.s === 'd' ? 1 : 0) + '°</span>'; }).join(' · ');
  }

  /* ---------- il diagramma (pannello e visore) ---------- */
  function disegnaDiagramma(x, X0, Y0, W, H, k) {
    var cv = curva, an = calc.an, pt = cv.punti, fin = cv.scomparsa !== null ? cv.scomparsa : 180;
    x.save(); x.translate(X0, Y0);
    x.fillStyle = '#0a1520'; L.rr(x, 0, 0, W, H, 10 * k); x.fill();
    var amax = Math.min(180, Math.max(60, Math.ceil((fin + 10) / 10) * 10));
    var ml = 46 * k, mr = 14 * k, mt = 24 * k, mb = 36 * k, w = W - ml - mr, h = H - mt - mb;
    var ymax = 0.2, ymin = -0.2;
    pt.forEach(function (q) { if (q.deg <= amax) { ymax = Math.max(ymax, q.gz); ymin = Math.min(ymin, q.gz); } });
    if (cv.GM > 0) ymax = Math.max(ymax, Math.min(cv.GM, ymax * 1.8));
    if (stato.coppia) ymax = Math.max(ymax, stato.l0);
    var pad = (ymax - ymin) * 0.08; ymax += pad; ymin -= pad;
    function X(d) { return ml + d / amax * w; }
    function Y(v) { return mt + (ymax - v) / (ymax - ymin) * h; }
    function linea(a, b, c, d) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
    function riempi(a, b, fa, fb, col) {
      x.fillStyle = col; x.beginPath();
      for (var d = a; d <= b + 1e-9; d += 0.5) x.lineTo(X(d), Y(fa(d)));
      for (d = b; d >= a - 1e-9; d -= 0.5) x.lineTo(X(d), Y(fb(d)));
      x.closePath(); x.fill();
    }
    var nulla = function () { return 0; }, lhf = function (d) { return lh(d); };
    // aree
    if (stato.coppia && stato.l0 > 0 && an.dyn !== null) {
      riempi(0, an.s, lhf, gzA, 'rgba(240,96,93,0.30)');            // area sbandante
      riempi(an.s, an.dyn, gzA, lhf, 'rgba(52,199,123,0.30)');      // area raddrizzante uguale
      if (an.s2 !== null) riempi(an.dyn, an.s2, gzA, lhf, 'rgba(56,168,224,0.18)');   // riserva residua
    } else if (stato.coppia && stato.l0 > 0 && an.s !== null) {
      riempi(0, an.s, lhf, gzA, 'rgba(240,96,93,0.30)');
      if (an.s2 !== null) riempi(an.s, an.s2, gzA, lhf, 'rgba(52,199,123,0.30)');   // tutta l'area raddrizzante: non basta
    } else if (stato.aree) {
      riempi(0, 30, gzA, nulla, 'rgba(52,199,123,0.22)');
      riempi(30, Math.min(40, an.ff || 40), gzA, nulla, 'rgba(244,182,63,0.22)');
      if (an.ff === null || an.ff > 40) riempi(40, fin, gzA, nulla, 'rgba(56,168,224,0.10)');
    }
    x.font = (11.5 * k) + 'px Atkinson, sans-serif'; x.lineWidth = k; x.strokeStyle = 'rgba(255,255,255,0.07)'; x.fillStyle = '#93a7ba';
    x.textAlign = 'center'; x.textBaseline = 'top';
    var pa = amax > 90 ? 30 : 10;
    for (var d = 0; d <= amax; d += pa) { linea(X(d), mt, X(d), mt + h); x.fillText(d + '°', X(d), mt + h + 5 * k); }
    x.fillText('sbandamento φ', ml + w / 2, mt + h + 20 * k);
    var st = ymax - ymin > 2 ? 0.5 : ymax - ymin > 0.8 ? 0.2 : 0.1;
    x.textAlign = 'right'; x.textBaseline = 'middle';
    for (var v = Math.ceil(ymin / st) * st; v <= ymax; v += st) { linea(ml, Y(v), ml + w, Y(v)); x.fillText(f(v, st < 0.2 ? 1 : 1), ml - 6 * k, Y(v)); }
    x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText('GZ (m)', 6 * k, 5 * k);
    x.strokeStyle = 'rgba(255,255,255,0.4)'; linea(ml, Y(0), ml + w, Y(0));
    // tangente nell'origine: arriva a GM a 57,3°
    if (cv.GM > 0.01) {
      x.strokeStyle = '#f4b63f'; x.lineWidth = 1.5 * k; x.setLineDash([6 * k, 4 * k]);
      linea(X(0), Y(0), X(R2D), Y(cv.GM)); x.setLineDash([2 * k, 3 * k]); linea(X(R2D), Y(0), X(R2D), Y(cv.GM)); x.setLineDash([]);
      x.fillStyle = '#f4b63f'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('GM a 57,3°', X(R2D) + 4 * k, Y(cv.GM));
    }
    // curva GZ
    x.strokeStyle = '#b98cf5'; x.lineWidth = 3 * k; x.lineJoin = 'round'; x.beginPath();
    pt.forEach(function (q, i) { if (q.deg > amax) return; if (i === 0) x.moveTo(X(q.deg), Y(q.gz)); else x.lineTo(X(q.deg), Y(q.gz)); });
    x.stroke();
    // braccio sbandante
    if (stato.coppia && stato.l0 > 0) {
      x.strokeStyle = '#f08a3d'; x.lineWidth = 2.5 * k; x.beginPath();
      for (d = 0; d <= amax; d += 1) { if (d === 0) x.moveTo(X(d), Y(lh(d))); else x.lineTo(X(d), Y(lh(d))); }
      x.stroke();
    }
    // angoli notevoli
    // angoli notevoli: linee tratteggiate con una sigla in alto (i valori sono scritti sotto il diagramma)
    var ang = angoliNotevoli().filter(function (q) { return q.v <= amax; }).sort(function (a, b) { return a.v - b.v; });
    var ultimo = [-1e9, -1e9];
    x.font = '700 ' + (11 * k) + 'px Atkinson, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'top';
    ang.forEach(function (q) {
      x.setLineDash([4 * k, 4 * k]); x.strokeStyle = q.c; x.lineWidth = 1.5 * k; linea(X(q.v), mt + 16 * k, X(q.v), mt + h); x.setLineDash([]);
      var px = X(q.v), r = px - ultimo[0] > 26 * k ? 0 : px - ultimo[1] > 26 * k ? 1 : 0;
      ultimo[r] = px;
      x.fillStyle = q.c; x.fillText(q.s, px, mt - 14 * k + r * 14 * k);
    });
    // nave adesso
    var a = Math.abs(stato.theta), g = calc.GZ * (stato.theta < 0 ? -1 : 1);
    if (a <= amax) { x.fillStyle = '#ffffff'; x.strokeStyle = '#f0605d'; x.lineWidth = 2.5 * k; x.beginPath(); x.arc(X(a), Y(g), 6 * k, 0, 7); x.fill(); x.stroke(); }
    x.restore();
  }

  /* ---------- pannello HTML ---------- */
  function aggiornaDOM() {
    var c = calc, an = c.an, d = descrivi(), st = $('stato');
    st.textContent = d.t; st.style.color = d.c;
    $('frase').textContent = d.frase;
    $('v-delta').textContent = mig(c.delta) + ' t'; $('v-t').textContent = f(c.T, 2) + ' m';
    $('v-kg').textContent = f(c.KG, 2) + ' m'; $('v-km').textContent = f(c.KM, 2) + ' m';
    var gm = $('v-gm'); gm.textContent = fs(c.GM, 2) + ' m'; gm.style.color = c.GM >= 0.15 ? '#34c77b' : c.GM > 0 ? '#f4b63f' : '#f0605d';
    $('v-theta').textContent = f(stato.theta, 1) + '°'; $('v-gz').textContent = f(c.GZ, 2) + ' m';
    $('v-din').textContent = mig(c.din) + ' t·m·rad'; $('v-ris').textContent = f(an.riserva, 3) + ' m·rad';
    $('o-delta').textContent = mig(stato.delta0) + ' t'; $('o-kg').textContent = f(stato.KG0, 2) + ' m'; $('o-l0').textContent = f(stato.l0, 2) + ' m';
    [['c-delta', stato.delta0], ['c-kg', stato.KG0], ['c-l0', stato.l0]].forEach(function (q) { if (document.activeElement !== $(q[0])) $(q[0]).value = q[1]; });
    // Varignon
    var car = c.car, righe = ['Δ·KG = ' + mig(stato.delta0) + ' × ' + f(stato.KG0, 2)];
    car.lista.forEach(function (q) { righe.push(mig(q.p) + ' × ' + f(q.z, 1)); });
    $('varignon').innerHTML = car.lista.length ?
      'KG′ = (' + righe.join(' + ').replace('Δ·KG = ', '') + ') / ' + mig(car.delta) + ' = <strong>' + f(car.KG, 2) + ' m</strong><br><span class="nota">Δ′ = ' + mig(car.delta) + ' t · GM′ = KM − KG′ = ' + f(c.KM, 2) + ' − ' + f(car.KG, 2) + ' = ' + fs(c.GM, 2) + ' m (KM cambia con la nuova immersione)</span>' :
      'Nessun carico imbarcato: KG = ' + f(stato.KG0, 2) + ' m. Imbarca una fila di contenitori e guarda come cambiano KG e GM.';
    $('b-zav').classList.toggle('attivo', stato.zavorra);
    $('b-coppia').classList.toggle('attivo', stato.coppia);
    $('b-din').textContent = stato.dinamica ? 'Ferma' : 'Lascia rollare'; $('b-din').classList.toggle('attivo', stato.dinamica);
    $('b-smorza').textContent = stato.smorza ? 'Con smorzamento' : 'Senza smorzamento';
    $('b-vel').textContent = stato.veloce ? 'Tempo ×4' : 'Tempo reale';
    document.querySelectorAll('[data-vista]').forEach(function (b) { b.classList.toggle('attivo', b.dataset.vista === L.vistaAttuale()); });
    // criteri
    $('criteri').innerHTML = an.crit.map(function (q) { return '<tr><td>' + (q.ok ? '<span class="ok">✓</span>' : '<span class="no">✗</span>') + '</td><td>' + q.t + '</td><td>' + q.v + '</td></tr>'; }).join('');
    var cp = $('coppia-info');
    if (!stato.coppia || stato.l0 <= 0) cp.innerHTML = 'Nessuna coppia inclinante. Scegli il braccio sbandante e premi «Applica la coppia».';
    else if (an.s === null) cp.innerHTML = '<strong style="color:#f0605d">GZ non raggiunge mai il braccio sbandante: la nave si capovolge.</strong>';
    else if (an.dyn === null) cp.innerHTML = 'Data piano piano, la nave si ferma a <strong>' + f(an.s, 1) + '°</strong>.<br><strong style="color:#f0605d">Data di colpo la capovolge:</strong> l\'area raddrizzante disponibile è più piccola di quella sbandante.';
    else cp.innerHTML = 'Angolo di equilibrio statico <strong>' + f(an.s, 1) + '°</strong> · dinamico <strong>' + f(an.dyn, 1) + '°</strong><br>Riserva di stabilità residua <strong>' + f(an.residua, 3) + ' m·rad</strong> (' + mig(an.residua * c.delta) + ' t·m·rad), su una riserva totale di ' + f(an.riserva, 3) + ' m·rad.';
    $('angoli').innerHTML = testoAngoli();
    var tela = $('diagramma'), dpr = Math.min(window.devicePixelRatio || 1, 2), W = tela.clientWidth, H = tela.clientHeight;
    if (W > 0) {
      if (tela.width !== Math.round(W * dpr)) { tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr); }
      var x = tela.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
      disegnaDiagramma(x, 0, 0, W, H, 1);
    }
  }

  /* ---------- comandi ---------- */
  function fermaRollio() { stato.dinamica = false; stato.omega = 0; }
  function setTheta(v, aMano) { if (aMano) fermaRollio(); stato.theta = avvolgi(v); ricalcola(); }
  function setDelta0(v) { stato.delta0 = Math.round(clamp(v, 6000, 18000) / 50) * 50; ricalcola(); }
  function setKG0(v) { stato.KG0 = Math.round(clamp(v, 4, 14) * 100) / 100; ricalcola(); }
  function setL0(v) { stato.l0 = Math.round(clamp(v, 0, 3) * 100) / 100; ricalcola(); }
  function file(d) { stato.file = clamp(stato.file + d, 0, 6); ricalcola(); }
  function zavorra() { stato.zavorra = !stato.zavorra; ricalcola(); }
  function coppiaDiColpo() { if (stato.l0 <= 0) stato.l0 = 0.25; stato.coppia = true; stato.theta = 0; stato.omega = 0; stato.dinamica = true; ricalcola(); }
  function coppiaPiano() { if (stato.l0 <= 0) stato.l0 = 0.25; stato.coppia = true; ricalcola(); var an = calc.an; fermaRollio(); if (an.s !== null) setTheta(an.s); }
  function togliCoppia() { stato.coppia = false; ricalcola(); }
  var PRESET = {
    // slide 26–27: non farsi ingannare da GM. Trovate sulla nave della vasca:
    // carica con 4 file in coperta GM +0,43 m ma area 30–40° insufficiente; leggera GM +0,27 m e tutti i criteri rispettati
    dura: { delta0: 14000, KG0: 6.2, file: 4, zavorra: false },
    cedevole: { delta0: 8000, KG0: 7.5, file: 0, zavorra: false },
    equilibrata: { delta0: 10000, KG0: 6.5, file: 0, zavorra: false }
  };
  function preset(n) { var p = PRESET[n]; stato.delta0 = p.delta0; stato.KG0 = p.KG0; stato.file = p.file; stato.zavorra = p.zavorra; stato.coppia = false; setTheta(0, true); }

  function passo(dt) {
    if (!stato.dinamica) return;
    var t = dt * (stato.veloce ? 4 : 1), n = Math.max(1, Math.ceil(t / 0.01)), h = t / n, k2 = mod.k * mod.k, dg = stato.theta, c = stato.smorza ? SMORZ : 0;
    for (var i = 0; i < n; i++) {
      var a = -F.G * (gzA(dg) - lh(dg)) / k2 - c * stato.omega;
      stato.omega += a * h; dg = avvolgi(dg + stato.omega * h * R2D);
    }
    stato.theta = dg;
    ricalcola();
  }

  /* ---------- visore ---------- */
  var BOT = L.righeBottoni([
    [['f+', 'Imbarca fila', function () { file(1); }], ['f-', 'Sbarca fila', function () { file(-1); }], ['zv', 'Zavorra', zavorra, function () { return stato.zavorra ? '#1f7a4c' : null; }]],
    [['l-', 'Braccio −0,05', function () { setL0(stato.l0 - 0.05); }], ['l+', 'Braccio +0,05', function () { setL0(stato.l0 + 0.05); }]],
    [['cc', 'Coppia di colpo', coppiaDiColpo, '#7a4a1d'], ['cp', 'Coppia piano', coppiaPiano], ['ct', 'Togli coppia', togliCoppia]],
    [['din', function () { return stato.dinamica ? 'Ferma' : 'Lascia rollare'; }, function () { stato.dinamica = !stato.dinamica; stato.omega = 0; L.sporca(); }], ['zero', 'Raddrizza', function () { setTheta(0, true); }], ['sm', function () { return stato.smorza ? 'Smorzata' : 'Non smorzata'; }, function () { stato.smorza = !stato.smorza; L.sporca(); }]],
    [['pd', 'Carica', function () { preset('dura'); }], ['pe', 'Di partenza', function () { preset('equilibrata'); }], ['pc', 'Leggera', function () { preset('cedevole'); }]],
    [['vista', function () { return L.vistaAttuale() === 'sezione' ? 'Nave intera' : 'Sezione'; }, function () { L.vista(L.vistaAttuale() === 'sezione' ? 'intera' : 'sezione'); }], ['esci', 'Esci dal visore', function () { L.esci(); }, '#7a2330']]
  ], 640);
  function disegnaComandi(p) {
    var x = p.x, c = calc, d = descrivi();
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 46px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Diagramma di stabilità', 40, 72);
    x.strokeStyle = d.c; x.lineWidth = 4; L.rr(x, 40, 96, 920, 62, 14); x.stroke();
    x.fillStyle = d.c; x.font = '700 32px Atkinson, sans-serif'; x.textBaseline = 'middle'; x.fillText(d.t, 60, 128);
    x.fillStyle = '#b8c7d4'; x.font = '27px Atkinson, sans-serif';
    L.righeTesto(x, d.frase, 920).slice(0, 3).forEach(function (r, i) { x.fillText(r, 40, 192 + i * 32); });
    var v = [['Δ', mig(c.delta) + ' t'], ['KG', f(c.KG, 2) + ' m'], ['GM', fs(c.GM, 2) + ' m'], ['φ', f(stato.theta, 1) + '°'], ['Contenitori', stato.file + ' file'], ['Braccio sb.', f(stato.l0, 2) + ' m']];
    v.forEach(function (q, i) {
      var cx = 40 + (i % 2) * 470, cy = 318 + Math.floor(i / 2) * 44;
      x.font = '27px Atkinson, sans-serif'; x.fillStyle = '#93a7ba'; x.fillText(q[0], cx, cy);
      x.font = '700 30px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; x.fillText(q[1], cx + 190, cy);
    });
    x.font = '25px Atkinson, sans-serif';
    c.an.crit.forEach(function (q, i) { x.fillStyle = q.ok ? '#5fe0a0' : '#f59a97'; x.fillText((q.ok ? '✓ ' : '✗ ') + q.t + '  ' + q.v, 40, 470 + i * 28); });
    L.disegnaBottoni(p);
    p.tex.needsUpdate = true;
  }
  function disegnaGrafico(p) {
    var x = p.x, W = p.canvas.width, H = p.canvas.height;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 40px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Diagramma di stabilità statica', 34, 62);
    x.font = '25px Atkinson, sans-serif'; x.fillStyle = '#93a7ba';
    x.fillText(stato.coppia ? 'arancio: braccio sbandante · rosso = area sbandante, verde = raddrizzante' : 'verde: area 0–30° · giallo: 30–40° · blu: riserva di stabilità', 34, 100);
    var ang = angoliNotevoli(), cx = 34;
    x.font = '24px Atkinson, sans-serif';
    ang.forEach(function (q) { var t = q.s + ' ' + q.n.split(' (')[0] + ' ' + f(q.v, 0) + '°   '; x.fillStyle = q.c; x.fillText(t, cx, 134); cx += x.measureText(t).width; });
    disegnaDiagramma(x, 24, 152, W - 48, H - 176, 2.55);
    p.tex.needsUpdate = true;
  }

  var HTML = [
    '<div class="stato" id="stato">—</div>',
    '<p class="frase" id="frase"></p>',
    '<dl class="valori">',
    '<div><dt>Δ dislocamento</dt><dd id="v-delta"></dd></div><div><dt>T immersione</dt><dd id="v-t"></dd></div><div><dt>KM</dt><dd id="v-km" style="color:var(--m)"></dd></div>',
    '<div><dt>KG</dt><dd id="v-kg" style="color:var(--g)"></dd></div><div><dt>GM</dt><dd id="v-gm"></dd></div><div><dt>φ sbandamento</dt><dd id="v-theta"></dd></div>',
    '<div><dt>GZ</dt><dd id="v-gz" style="color:var(--gz)"></dd></div><div><dt>Stab. dinamica a φ</dt><dd id="v-din"></dd></div><div><dt>Riserva totale</dt><dd id="v-ris"></dd></div>',
    '</dl>',
    '<h2>Diagramma di stabilità statica</h2>',
    '<canvas id="diagramma"></canvas>',
    '<p class="nota" id="angoli"></p>',
    '<p class="nota"><span class="chiave" style="color:var(--gz)"></span>GZ · <span class="chiave tratt" style="color:var(--g)"></span>tangente nell\'origine: a 57,3° (1 radiante) segna GM · aree: <span style="color:#5fe0a0">0–30°</span>, <span style="color:#f4b63f">30–40°</span>, <span style="color:#7cc4f0">resto della riserva</span></p>',
    '<div class="riga-btn"><button id="b-aree">Aree sì/no</button><button data-vista="sezione">Sezione maestra</button><button data-vista="intera">Nave intera</button></div>',
    '<h2>Criteri dell\'IS Code 2008 (parte A)</h2>',
    '<table class="criteri"><tbody id="criteri"></tbody></table>',
    '<p class="nota">L\'angolo di allagamento è quello a cui va sott\'acqua il ventilatore della stiva sul ponte (apertura non stagna, punto rosso).</p>',
    '<h2>Carico: teorema di Varignon</h2>',
    '<div class="cursore"><label for="c-delta">Nave senza contenitori Δ <output id="o-delta"></output></label><input id="c-delta" type="range" min="6000" max="14000" step="50" value="10000"></div>',
    '<div class="cursore"><label for="c-kg">e il suo KG <output id="o-kg"></output></label><input id="c-kg" type="range" min="4" max="9" step="0.01" value="6.5"></div>',
    '<div class="riga-btn"><button id="b-f+">Imbarca una fila di contenitori in coperta (300 t)</button></div>',
    '<div class="riga-btn"><button id="b-f-">Sbarca una fila</button><button id="b-zav">Zavorra nel doppio fondo (600 t)</button></div>',
    '<div class="riquadro" id="varignon"></div>',
    '<h2>Coppia inclinante</h2>',
    '<div class="cursore"><label for="c-l0">Braccio sbandante a nave dritta <output id="o-l0"></output></label><input id="c-l0" type="range" min="0" max="0.6" step="0.01" value="0.25"><small>momento sbandante = Δ × braccio; il braccio diminuisce come cos φ (come per il vento o un peso spostato di traverso)</small></div>',
    '<div class="riga-btn"><button class="primario" id="b-colpo">Applica la coppia di colpo</button><button id="b-piano">Applica piano piano</button></div>',
    '<div class="riga-btn"><button id="b-coppia">Coppia attiva</button><button id="b-togli">Togli la coppia</button></div>',
    '<div class="riquadro" id="coppia-info"></div>',
    '<h2>Rollio</h2>',
    '<div class="riga-btn"><button id="b-din">Lascia rollare</button><button id="b-smorza">Con smorzamento</button><button id="b-vel">Tempo reale</button></div>',
    '<p class="nota">Senza smorzamento, con la coppia data di colpo, la nave arriva proprio all\'angolo di equilibrio dinamico e torna indietro.</p>',
    '<div class="cursore"><label for="c-theta">Sbandamento a mano φ</label><input id="c-theta" type="range" min="0" max="90" step="0.5" value="0"></div>',
    '<h2>Non farsi ingannare da GM (slide 26–27)</h2>',
    '<div class="griglia-btn"><button data-preset="dura">Carica, contenitori in coperta</button><button data-preset="equilibrata">Di partenza</button><button data-preset="cedevole">Leggera, GM piccolo</button></div>',
    '<p class="nota">Confronta GM e criteri: la nave carica ha GM più grande ma il diagramma non basta; quella leggera ha GM piccolo e un diagramma sufficiente.</p>',
    '<details><summary>Come si calcola</summary><ul>',
    '<li>Varignon: <span class="formula">KG′ = (Δ·KG + Σ p·z) / (Δ + Σ p)</span>. Ogni fila di contenitori pesa 300 t; la prima ha il baricentro 1,3 m sopra il ponte, le altre 2,6 m più su ciascuna.</li>',
    '<li>GZ a ogni angolo è calcolato sulla forma dello scafo (come nella lezione 1): <span class="formula">GZ = KN − KG·sin φ</span>.</li>',
    '<li>Aree sotto la curva in m·rad (gradi trasformati in radianti); stabilità dinamica = area × Δ.</li>',
    '<li>Braccio sbandante <span class="formula">l(φ) = l₀·cos φ</span>. Equilibrio statico dove GZ = l; equilibrio dinamico dove l\'area sbandante uguaglia quella raddrizzante.</li>',
    '<li>Rollio: <span class="formula">φ\'\' = −g·(GZ − l)/k² − c·φ\'</span>, k = 7,2 m.</li>',
    '</ul><p>Semplificazioni: niente specchi liquidi, nave stagna fino al ponte, il ventilatore è l\'unica apertura non stagna.</p></details>'
  ].join('\n');

  var LEGENDA = [
    '<span style="--c:var(--g)">G baricentro</span>', '<span style="--c:var(--acqua)">B₁ carena sbandata</span>',
    '<span style="--c:var(--m)">M metacentro</span>', '<span style="--c:var(--gz)">Z piede di GZ</span>',
    '<span style="--c:#f0605d">apertura non stagna</span>', '<span style="--c:#f08a3d">coppia sbandante</span>'
  ].join('');
  var GUIDA = [
    '<li><strong>Carica la nave:</strong> imbarca file di contenitori in coperta e guarda con Varignon come sale KG e scende GM. La zavorra nel doppio fondo abbassa G.</li>',
    '<li><strong>Leggi il diagramma:</strong> angolo di massimo braccio, ponte in acqua (flesso), allagamento, capovolgimento; la tangente nell\'origine segna GM a 57,3°.</li>',
    '<li><strong>Criteri IS Code:</strong> la tabella dice quali sono rispettati. Confronta la nave «carica, contenitori in coperta» con quella «leggera, GM piccolo».</li>',
    '<li><strong>Coppia inclinante:</strong> data piano piano la nave si ferma all\'angolo statico; data di colpo rolla fino all\'angolo dinamico, dove le due aree sono uguali.</li>',
    '<li><strong>Nel visore:</strong> pulsanti sul pannello di sinistra; levetta sinistra ←→ per lo sbandamento, levetta destra avanti/indietro per il braccio sbandante.</li>'
  ].join('');
  var AR = '<div class="ar-stato" id="ar-stato">—</div><div class="ar-tasti"><button id="ar-fila">+ Fila</button><button id="ar-colpo">Coppia</button><button id="ar-esci">Esci</button></div>';

  L.registra({
    id: 'diagramma', lezione: '2', menu: 'Lezione 2 · Diagramma di stabilità',
    titolo: 'Diagramma di stabilità', sottotitolo: 'Varignon, IS Code, stabilità dinamica e coppia inclinante',
    html: HTML, legenda: LEGENDA, guida: GUIDA, arHtml: AR, largo: true,
    bottoni: BOT, vrComandi: disegnaComandi, vrGrafico: disegnaGrafico, tocchi: 'afferra lo scafo per inclinarlo, trascina G, tocca i punti', vistaIniziale: 'sezione', oltre: { 'c-delta': 18000, 'c-kg': 14, 'c-l0': 3 },
    avvia: function () {
      creaSegni();
      // a mano: afferra lo scafo e inclinalo; lasciato, oscilla da solo seguendo la curva GZ
      L.afferrabile([L.scafo], L.inclinaAMano({
        perno: function () { return P.G.getWorldPosition(new THREE.Vector3()); },
        theta: function () { return stato.theta; },
        imposta: function (v) { setTheta(clamp(v, -179, 179), true); },
        lascia: function () { stato.dinamica = true; stato.omega = 0; L.sporca(); }
      }));
      var kg0 = 0;
      L.info(P.G, function () { return 'G · baricentro · KG ' + f(calc.KG, 2) + ' m (trascinalo)'; }, L.trascina({
        perno: function () { return P.G.getWorldPosition(new THREE.Vector3()); },
        inizio: function () { kg0 = stato.KG0; },
        muovi: function (d) { setKG0(kg0 + d.y); }
      }));
      L.info(P.B1, 'B₁ · centro di carena inclinata');
      L.info(P.M, function () { return 'M · metacentro · KM ' + f(calc.KM, 2) + ' m · GM ' + fs(calc.GM, 2) + ' m'; });
      L.info(P.Z, function () { return 'Z · braccio GZ ' + fs(calc.GZ, 2) + ' m a ' + f(stato.theta, 0) + '°'; });
      L.info(P.vent, 'apertura non stagna: quando va sott\'acqua la nave si allaga');
      $('c-delta').addEventListener('input', function () { setDelta0(parseFloat($('c-delta').value)); });
      $('c-kg').addEventListener('input', function () { setKG0(parseFloat($('c-kg').value)); });
      $('c-l0').addEventListener('input', function () { setL0(parseFloat($('c-l0').value)); });
      $('c-theta').addEventListener('input', function () { setTheta(parseFloat($('c-theta').value), true); });
      $('b-f+').addEventListener('click', function () { file(1); });
      $('b-f-').addEventListener('click', function () { file(-1); });
      $('b-zav').addEventListener('click', zavorra);
      $('b-colpo').addEventListener('click', coppiaDiColpo);
      $('b-piano').addEventListener('click', coppiaPiano);
      $('b-coppia').addEventListener('click', function () { stato.coppia = !stato.coppia; ricalcola(); });
      $('b-togli').addEventListener('click', togliCoppia);
      $('b-din').addEventListener('click', function () { stato.dinamica = !stato.dinamica; stato.omega = 0; L.sporca(); });
      $('b-smorza').addEventListener('click', function () { stato.smorza = !stato.smorza; L.sporca(); });
      $('b-vel').addEventListener('click', function () { stato.veloce = !stato.veloce; L.sporca(); });
      $('b-aree').addEventListener('click', function () { stato.aree = !stato.aree; L.sporca(); });
      document.querySelectorAll('[data-vista]').forEach(function (b) { b.addEventListener('click', function () { L.vista(b.dataset.vista); }); });
      document.querySelectorAll('[data-preset]').forEach(function (b) { b.addEventListener('click', function () { preset(b.dataset.preset); }); });
      $('ar-fila').addEventListener('click', function () { file(1); });
      $('ar-colpo').addEventListener('click', coppiaDiColpo);
      stato.l0 = 0.25; stato.coppia = false;
      ricalcola();
    },
    scena: aggiornaScena, dom: aggiornaDOM, passo: passo,
    ar: function () { var d = descrivi(); $('ar-stato').textContent = d.t + ' · GM ' + fs(calc.GM, 2) + ' m'; $('ar-stato').style.color = d.c; },
    levette: function (mano, ax, ay, dt) {
      if (mano === 'left' && ax) setTheta(stato.theta + ax * 30 * dt, true);
      if (mano === 'right' && ay) setL0(stato.l0 - ay * 0.3 * dt);
    },
    tasto: function (k) {
      if (k === 'ArrowLeft') setTheta(stato.theta - 1, true); else if (k === 'ArrowRight') setTheta(stato.theta + 1, true); else return false;
      return true;
    },
    verifica: {
      contenitori: function (s) { return s.stato.file >= 1; },
      coppia: function (s) { return s.stato.coppia; },
      colpo: function (s) { return s.stato.coppia && s.stato.dinamica; },
      ingav: function (s) { return s.calc.GM < -0.05; }
    },
    stato: function () { return { stato: stato, calc: calc, curva: curva }; }
  });
})();
