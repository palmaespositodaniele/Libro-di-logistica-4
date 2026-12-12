/* Modulo «Stabilità statica» (lezione 1): il laboratorio di stabilità trasversale com'era,
   da una bozza di Cristiano Barra. G, B, M, prometacentro, GZ, curva di stabilità, rollio. */
(function () {
  'use strict';
  var L = Lab, F = L.F, NAVE = L.NAVE, mod = L.mod, S = L.S, COL = L.COL;
  var f = L.f, fs = L.fs, mig = L.mig, clamp = L.clamp, avvolgi = L.avvolgi, $ = L.$;

  var SMORZ = 0.06;               // smorzamento del rollio (1/s)
  var ONDA = 0.14;                // velocità angolare data da un'onda (rad/s)
  var DELTA_REF = 12000;

  mod.imposta(DELTA_REF);
  var KM_REF = mod.h.KM;
  var stato = { delta: DELTA_REF, KG: Math.round((KM_REF - 1.2) * 100) / 100, theta: 0, omega: 0, dinamica: false, veloce: false };
  var calc = null, curva = null, curvaSporca = true;
  var P = {}, E = {}, carenaMesh, nave = L.nave, scafo = L.scafo;

  function creaSegni() {
    carenaMesh = L.sopra(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0x5fc4f5, transparent: true, opacity: 0.85, depthWrite: false })), 6);
    carenaMesh.position.z = 0.03;
    nave.add(carenaMesh);
    var asse = L.sopra(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -2 * S, 0.035), new THREE.Vector3(0, (NAVE.D + 8) * S, 0.035)]),
      new THREE.LineDashedMaterial({ color: 0x9fb4c8, dashSize: 0.015, gapSize: 0.01, depthTest: false, transparent: true })), 9);
    asse.computeLineDistances();
    scafo.add(asse);
    P.asse = asse;

    P.K = L.punto(COL.k, 0.011); P.B0 = L.punto(COL.b0, 0.01); P.B1 = L.punto(COL.b1, 0.016);
    P.G = L.punto(COL.g, 0.018); P.M = L.punto(COL.m, 0.014); P.Mt = L.punto(COL.mt, 0.015); P.Z = L.punto(COL.z, 0.011);
    E.K = L.etichetta('K', '#9fb0c0'); E.B0 = L.etichetta('B', '#4f86e8'); E.B1 = L.etichetta('B₁', '#38a8e0');
    E.G = L.etichetta('G', '#f4b63f'); E.M = L.etichetta('M', '#3fd3e8'); E.Mt = L.etichetta('Mθ', '#f472b6'); E.Z = L.etichetta('Z', '#b98cf5');
    E.GZ = L.etichetta('GZ', '#b98cf5'); E.peso = L.etichetta('Δ', '#f0605d'); E.spinta = L.etichetta('S', '#34c77b'); E.Ms = L.etichetta('Ms', '#34c77b');
    P.peso = L.freccia(COL.peso); P.peso.rotation.z = Math.PI;
    P.spinta = L.freccia(COL.spinta);
    P.rettaPeso = L.tratteggio(COL.peso);
    P.rettaSpinta = L.tratteggio(COL.spinta);
    // braccio GZ come quota: barra con due tacche
    P.gz = new THREE.Group();
    var mg = L.matSopra(COL.z);
    P.gz.add(L.sopra(new THREE.Mesh(new THREE.BoxGeometry(1, 0.007, 0.007), mg), 13));
    P.gzA = L.sopra(new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.03, 0.005), mg), 13);
    P.gzB = L.sopra(new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.03, 0.005), mg), 13);
    nave.add(P.gz); nave.add(P.gzA); nave.add(P.gzB);
    // coppia: arco con la freccia nel verso del momento, intorno a G
    P.coppia = new THREE.Group();
    P.matCoppia = L.matSopra(0x34c77b);
    var arco = 1.5 * Math.PI, r = 0.075;
    P.coppia.add(L.sopra(new THREE.Mesh(new THREE.TorusGeometry(r, 0.0045, 6, 48, arco), P.matCoppia), 11));
    var testa = L.sopra(new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.034, 14), P.matCoppia), 11);
    testa.position.set(r * Math.cos(arco), r * Math.sin(arco), 0);
    testa.rotation.z = arco;
    P.coppia.add(testa);
    nave.add(P.coppia);
  }

  /* ---------- aggiornamento della scena ---------- */
  var V = function (x, y, z) { return new THREE.Vector3(x, y, z === undefined ? 0.04 : z); };
  function aggiornaScena() {
    var c = calc, th = c.th;
    // G resta sulla stessa verticale (nessuna forza orizzontale): l'origine del disegno è sotto G
    var ox = -c.KG * Math.sin(th), oy = -c.w;
    function m(x, y) { return V((x + ox) * S, (y + oy) * S); }
    function daNave(x, y) { var r = F.ruota(x, y, th); return m(r[0], r[1]); }

    scafo.position.set(ox * S, oy * S, 0);
    scafo.rotation.z = -th;

    var forma = new THREE.Shape(c.sez.sub.map(function (p) { return new THREE.Vector2((p[0] + ox) * S, (p[1] + oy) * S); }));
    carenaMesh.geometry.dispose();
    carenaMesh.geometry = new THREE.ShapeGeometry(forma);
    carenaMesh.visible = L.vistaAttuale() === 'sezione';

    var K = daNave(0, 0), B0 = daNave(0, c.KB), G = daNave(0, c.KG), M = daNave(0, c.KM), B1 = m(c.KN, c.By);
    var Z = V(B1.x, G.y);
    P.K.position.copy(K); P.B0.position.copy(B0); P.G.position.copy(G); P.M.position.copy(M);
    P.B1.position.copy(B1); P.Z.position.copy(Z);
    var lato = c.theta >= 0 ? 1 : -1, dz = 0.02;
    E.K.position.set(K.x - 0.04, K.y - 0.025, K.z + dz);
    E.B0.position.set(B0.x - lato * 0.045, B0.y, B0.z + dz);
    E.G.position.set(G.x - lato * 0.105, G.y + 0.03, G.z + dz);
    E.M.position.set(M.x - lato * 0.05, M.y + 0.01, M.z + dz);
    E.B1.position.set(B1.x + lato * 0.05, B1.y + 0.01, B1.z + dz);

    // prometacentro: dove la verticale per B1 taglia l'asse di simmetria
    var mtOk = c.KMt !== null && Math.abs(c.theta) >= 2 && c.KMt > -8 && c.KMt < NAVE.D + 22, Mt = null;
    P.Mt.visible = E.Mt.visible = mtOk;
    if (mtOk) {
      Mt = daNave(0, c.KMt);
      P.Mt.position.copy(Mt);
      E.Mt.position.set(Mt.x + lato * 0.055, Mt.y + 0.012, Mt.z + dz);
    }

    // peso applicato in G (verso il basso), spinta applicata in B1 (freccia che arriva dal basso)
    var Lf = 0.09 + 0.05 * (c.delta - 6000) / 9000;
    P.peso.position.set(G.x, G.y, G.z);
    L.lunghezzaFreccia(P.peso, Lf);
    P.spinta.position.set(B1.x, B1.y - Lf, B1.z);
    L.lunghezzaFreccia(P.spinta, Lf);
    E.peso.position.set(G.x - lato * 0.035, G.y - Lf * 0.8, G.z + dz);
    E.spinta.position.set(B1.x - lato * 0.035, B1.y - Lf * 0.75, B1.z + dz);

    // rette d'azione
    var basso = Math.min(B1.y - Lf, G.y - Lf) - 0.03, alto = Math.max(G.y, M.y, B1.y, Mt ? Mt.y : -9) + 0.05;
    L.segmento(P.rettaPeso, V(G.x, alto, 0.036), V(G.x, basso, 0.036));
    L.segmento(P.rettaSpinta, V(B1.x, B1.y - Lf, 0.036), V(B1.x, alto, 0.036));

    // braccio GZ
    var lungo = Math.abs(Z.x - G.x), vis = lungo > 0.004;
    P.gz.visible = P.gzA.visible = P.gzB.visible = P.Z.visible = E.Z.visible = E.GZ.visible = vis;
    if (vis) {
      P.gz.position.set((G.x + Z.x) / 2, G.y, G.z); P.gz.scale.x = lungo;
      P.gzA.position.set(G.x, G.y, G.z); P.gzB.position.set(Z.x, Z.y, Z.z);
      E.Z.position.set(Z.x + (Z.x > G.x ? 0.03 : -0.03), Z.y - 0.028, Z.z + dz);
      E.GZ.position.set((G.x + Z.x) / 2, G.y - 0.03, G.z + dz);
    }

    // coppia: verde se raddrizzante, rossa se sbandante
    var visC = Math.abs(c.GZ) > 0.01;
    P.coppia.visible = E.Ms.visible = visC;
    if (visC) {
      var raddrizza = c.GZ * (c.theta >= 0 ? 1 : -1) > 0;
      P.matCoppia.color.setHex(raddrizza ? 0x34c77b : 0xf0605d);
      P.coppia.position.set(G.x, G.y, G.z + 0.005);
      P.coppia.scale.x = c.GZ > 0 ? 1 : -1;      // GZ > 0: momento antiorario visto da prua
      P.coppia.rotation.z = c.GZ > 0 ? -Math.PI / 4 : Math.PI / 4;
      E.Ms.material.color.setHex(raddrizza ? 0xffffff : 0xffd0d0);
      E.Ms.position.set(G.x - (c.GZ > 0 ? 1 : -1) * 0.1, G.y - 0.07, G.z + dz);
    }
  }

  /* ---------- stato della nave in parole ---------- */
  function descrivi() {
    var GM = calc.GM, cv = curva, a = Math.abs(stato.theta), verso = stato.theta >= 0 ? 1 : -1, gzv = calc.GZ * verso, r;
    if (a > 150) r = { t: 'SCUFFIATA: la nave è capovolta', c: '#f0605d' };
    else if (cv.scomparsa !== null && a > cv.scomparsa) r = { t: 'SCUFFIA! Oltre l\'angolo di stabilità nulla', c: '#f0605d' };
    else if (GM >= 2) r = { t: 'NAVE DURA (GM grande)', c: '#3fd3e8' };
    else if (GM >= 0.5) r = { t: 'STABILE', c: '#34c77b' };
    else if (GM >= 0.05) r = { t: 'NAVE CEDEVOLE (GM piccolo)', c: '#7cc4f0' };
    else if (GM > -0.05) r = { t: 'INDIFFERENTE (GM ≈ 0)', c: '#f4b63f' };
    else if (cv.ingavonamento !== null) r = { t: 'INGAVONATA a ±' + f(cv.ingavonamento, 1) + '°', c: '#f08a5d' };
    else r = { t: 'INSTABILE: SCUFFIA', c: '#f0605d' };

    var fr;
    if (a < 0.3) {
      if (GM >= 0.05) fr = 'Nave dritta: G e B sulla stessa verticale, nessun momento. Se la sbandi, Ms la riporta dritta.';
      else if (GM > -0.05) fr = 'Nave dritta, ma per piccoli angoli non c\'è momento che la raddrizzi.';
      else fr = 'Equilibrio instabile: basta un piccolo sbandamento e Ms la inclina ancora di più.';
    } else if (gzv > 0.005) fr = 'Ms = ' + mig(Math.abs(calc.Ms)) + ' t·m è raddrizzante: riporta la nave verso la posizione dritta.';
    else if (gzv < -0.005) fr = 'Ms = ' + mig(Math.abs(calc.Ms)) + ' t·m è sbandante: inclina la nave ancora di più.';
    else fr = 'GZ ≈ 0: a questo angolo la nave è in equilibrio.';
    if (a < 150) {
      if (calc.sez.ponteInAcqua) fr += ' Il ponte è in acqua.';
      if (calc.sez.sentinaFuori) fr += ' La sentina è fuori dall\'acqua.';
    }
    r.frase = fr;
    return r;
  }

  /* ---------- curva GZ (pannello HTML e visore) ---------- */
  function passoAsse(r) {
    var v = r / 5, p = Math.pow(10, Math.floor(Math.log10(v))), q = v / p;
    return (q < 1.5 ? 1 : q < 3 ? 2 : q < 7 ? 5 : 10) * p;
  }
  function disegnaCurva(x, X0, Y0, W, H, k) {
    var cv = curva, pt = cv.punti;
    x.save(); x.translate(X0, Y0);
    x.fillStyle = '#0a1520'; L.rr(x, 0, 0, W, H, 10 * k); x.fill();
    var ml = 46 * k, mr = 14 * k, mt = 24 * k, mb = 36 * k, w = W - ml - mr, h = H - mt - mb;
    var ymax = 0.2, ymin = -0.2;
    pt.forEach(function (q) { ymax = Math.max(ymax, q.gz); ymin = Math.min(ymin, q.gz); });
    if (cv.GM > 0) ymax = Math.max(ymax, cv.GM);
    var pad = (ymax - ymin) * 0.08; ymax += pad; ymin -= pad;
    function X(d) { return ml + d / 180 * w; }
    function Y(v) { return mt + (ymax - v) / (ymax - ymin) * h; }
    function linea(a, b, c, d) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }

    // zona oltre la stabilità nulla: lì la nave scuffia
    var daQui = cv.scomparsa !== null ? cv.scomparsa : (cv.siCapovolge ? 0 : null);
    if (daQui !== null) {
      x.fillStyle = 'rgba(240,96,93,0.09)'; x.fillRect(X(daQui), mt, X(180) - X(daQui), h);
      x.fillStyle = '#f0908d'; x.font = (11 * k) + 'px Atkinson, sans-serif'; x.textAlign = 'right'; x.textBaseline = 'top';
      x.fillText('scuffia', X(180) - 4 * k, mt + 3 * k);
    }
    x.font = (11.5 * k) + 'px Atkinson, sans-serif';
    x.lineWidth = 1 * k; x.strokeStyle = 'rgba(255,255,255,0.07)'; x.fillStyle = '#93a7ba';
    x.textAlign = 'center'; x.textBaseline = 'top';
    for (var d = 0; d <= 180; d += 30) { linea(X(d), mt, X(d), mt + h); x.fillText(d + '°', X(d), mt + h + 5 * k); }
    x.fillText('sbandamento θ', ml + w / 2, mt + h + 20 * k);
    var st = passoAsse(ymax - ymin);
    x.textAlign = 'right'; x.textBaseline = 'middle';
    for (var v = Math.ceil(ymin / st) * st; v <= ymax; v += st) { linea(ml, Y(v), ml + w, Y(v)); x.fillText(f(v, st < 0.1 ? 2 : 1), ml - 6 * k, Y(v)); }
    x.textAlign = 'left'; x.textBaseline = 'top';
    x.fillText('GZ (m)', 6 * k, 5 * k);
    x.strokeStyle = 'rgba(255,255,255,0.4)'; linea(ml, Y(0), ml + w, Y(0));

    if (cv.angoloPonte !== null) {
      x.setLineDash([4 * k, 4 * k]); x.strokeStyle = '#38a8e0'; linea(X(cv.angoloPonte), mt, X(cv.angoloPonte), mt + h); x.setLineDash([]);
      x.fillStyle = '#7cc4f0'; x.textAlign = 'left'; x.textBaseline = 'bottom';
      x.fillText('ponte in acqua ' + f(cv.angoloPonte, 1) + '°', X(cv.angoloPonte) + 4 * k, mt + h - 3 * k);
    }
    if (Math.abs(cv.GM) > 0.01) {
      var R = 180 / Math.PI;
      x.strokeStyle = '#f4b63f'; x.lineWidth = 1.5 * k;
      x.setLineDash([6 * k, 4 * k]); linea(X(0), Y(0), X(R), Y(cv.GM));
      x.setLineDash([2 * k, 3 * k]); linea(X(R), Y(0), X(R), Y(cv.GM)); x.setLineDash([]);
      x.fillStyle = '#f4b63f'; x.textAlign = 'left'; x.textBaseline = 'middle';
      x.fillText('GM ' + fs(cv.GM, 2), X(R) + 5 * k, Y(cv.GM) + (cv.GM < 0 ? 9 * k : 0));
    }
    x.strokeStyle = '#8aa0b4'; x.lineWidth = 1.5 * k; x.setLineDash([5 * k, 4 * k]);
    x.beginPath();
    var primo = true;
    pt.forEach(function (q) {
      if (q.murate === null || q.deg > cv.validita || q.murate > ymax || q.murate < ymin) return;
      if (primo) { x.moveTo(X(q.deg), Y(q.murate)); primo = false; } else x.lineTo(X(q.deg), Y(q.murate));
    });
    x.stroke(); x.setLineDash([]);
    x.strokeStyle = '#b98cf5'; x.lineWidth = 3 * k; x.lineJoin = 'round';
    x.beginPath();
    pt.forEach(function (q, i) { if (i === 0) x.moveTo(X(q.deg), Y(q.gz)); else x.lineTo(X(q.deg), Y(q.gz)); });
    x.stroke();
    function nota(d, v, testo, col, su) {
      x.fillStyle = col; x.beginPath(); x.arc(X(d), Y(v), 4 * k, 0, 7); x.fill();
      var dx = d > 120 ? -1 : 1;
      x.textAlign = dx < 0 ? 'right' : 'left'; x.textBaseline = su ? 'bottom' : 'top';
      x.fillText(testo, X(d) + dx * 6 * k, Y(v) + (su ? -5 : 5) * k);
    }
    if (cv.max) nota(cv.max.deg, cv.max.gz, 'GZ max ' + f(cv.max.gz, 2) + ' m a ' + cv.max.deg + '°', '#d9c2fb', true);
    if (cv.ingavonamento !== null) nota(cv.ingavonamento, 0, 'ingavonamento ' + f(cv.ingavonamento, 1) + '°', '#f08a5d', false);
    if (cv.scomparsa !== null) nota(cv.scomparsa, 0, 'stabilità nulla ' + f(cv.scomparsa, 1) + '°', '#f0605d', true);
    var a = Math.abs(stato.theta), g = calc.GZ * (stato.theta < 0 ? -1 : 1);
    x.fillStyle = '#ffffff'; x.strokeStyle = '#f0605d'; x.lineWidth = 2.5 * k;
    x.beginPath(); x.arc(X(a), Y(g), 6 * k, 0, 7); x.fill(); x.stroke();
    x.restore();
  }

  /* ---------- pannello HTML ---------- */
  function testoKMt() { return calc.KMt !== null ? f(calc.KMt, 2) + ' m' : '—'; }
  function aggiornaDOM() {
    var c = calc, d = descrivi(), st = $('stato');
    st.textContent = d.t; st.style.color = d.c;
    $('frase').textContent = d.frase;
    $('v-delta').textContent = mig(c.delta) + ' t';
    $('v-t').textContent = f(c.T, 2) + ' m';
    $('v-kb').textContent = f(c.KB, 2) + ' m';
    $('v-bm').textContent = f(c.BM, 2) + ' m';
    $('v-km').textContent = f(c.KM, 2) + ' m';
    $('v-kg').textContent = f(c.KG, 2) + ' m';
    var gm = $('v-gm'); gm.textContent = fs(c.GM, 2) + ' m'; gm.style.color = c.GM >= 0.05 ? '#34c77b' : c.GM > -0.05 ? '#f4b63f' : '#f0605d';
    $('v-theta').textContent = f(stato.theta, 1) + '°';
    $('v-gz').textContent = f(c.GZ, 2) + ' m';
    $('v-ms').textContent = mig(c.Ms) + ' t·m';
    $('v-kmt').textContent = testoKMt();
    $('v-per').textContent = c.periodo ? f(c.periodo, 1) + ' s' : '—';
    $('o-theta').textContent = f(stato.theta, 1) + '°';
    $('o-kg').textContent = f(stato.KG, 2) + ' m';
    $('o-delta').textContent = mig(stato.delta) + ' t (T ' + f(c.T, 2) + ' m)';
    var cTheta = $('c-theta'), cKG = $('c-kg'), cDelta = $('c-delta');
    if (document.activeElement !== cTheta) cTheta.value = stato.theta;
    if (document.activeElement !== cKG) cKG.value = stato.KG;
    if (document.activeElement !== cDelta) cDelta.value = stato.delta;
    $('b-dinamica').textContent = stato.dinamica ? 'Ferma il rollio' : 'Lascia rollare';
    $('b-dinamica').classList.toggle('attivo', stato.dinamica);
    $('b-velocita').textContent = stato.veloce ? 'Tempo ×4' : 'Tempo reale';
    document.querySelectorAll('[data-vista]').forEach(function (b) { b.classList.toggle('attivo', b.dataset.vista === L.vistaAttuale()); });

    var tela = $('curva'), dpr = Math.min(window.devicePixelRatio || 1, 2), W = tela.clientWidth, H = tela.clientHeight;
    if (W > 0) {
      if (tela.width !== Math.round(W * dpr)) { tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr); }
      var x = tela.getContext('2d');
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, W, H);
      disegnaCurva(x, 0, 0, W, H, 1);
    }
  }
  // comandi sopra la fotocamera (telefono in realtà aumentata)
  function aggiornaAR() {
    var d = descrivi();
    $('ar-stato').textContent = d.t + ' · GZ ' + f(calc.GZ, 2) + ' m';
    $('ar-stato').style.color = d.c;
    $('ar-o-theta').textContent = f(stato.theta, 1) + '°';
    $('ar-o-kg').textContent = f(stato.KG, 2) + ' m';
    if (document.activeElement !== $('ar-theta')) $('ar-theta').value = stato.theta;
    if (document.activeElement !== $('ar-kg')) $('ar-kg').value = stato.KG;
    $('ar-rollio').textContent = stato.dinamica ? 'Ferma' : 'Lascia rollare';
  }

  /* ---------- comandi ---------- */
  function ricalcola() {
    mod.imposta(stato.delta);
    if (curvaSporca) { curva = mod.curva(stato.KG); curvaSporca = false; }
    var it = mod.interp(stato.theta), th = F.rad(stato.theta), h = mod.h, GZ = it.KN - stato.KG * Math.sin(th);
    calc = {
      delta: stato.delta, T: mod.T, KB: h.KB, BM: h.BM, KM: h.KM, KG: stato.KG, GM: h.KM - stato.KG,
      theta: stato.theta, th: th, w: it.w, KN: it.KN, By: it.By, GZ: GZ, Ms: stato.delta * GZ,
      KMt: mod.KMtheta(stato.theta), periodo: mod.periodo(h.KM - stato.KG), sez: mod.sezione(stato.theta, it.w)
    };
    L.sporca();
  }
  function fermaRollio() { stato.dinamica = false; stato.omega = 0; }
  function setTheta(v, aMano) { if (aMano) fermaRollio(); stato.theta = avvolgi(v); ricalcola(); }
  function setKG(v) { stato.KG = Math.round(clamp(v, 3, 14) * 1000) / 1000; curvaSporca = true; ricalcola(); }
  function setDelta(v) { stato.delta = Math.round(clamp(v, 6000, 20000)); curvaSporca = true; ricalcola(); }
  function onda() { stato.dinamica = true; stato.omega += ONDA; L.sporca(); }
  function rollio() { stato.dinamica = !stato.dinamica; stato.omega = 0; L.sporca(); }
  function velocita() { stato.veloce = !stato.veloce; L.sporca(); }

  // condizioni tipiche: altezza metacentrica voluta con Δ = 12 000 t
  var PRESET = {
    dura: { GM: 3.0, theta: 15 }, equilibrata: { GM: 1.2, theta: 0 }, cedevole: { GM: 0.35, theta: 15 },
    indifferente: { GM: 0, theta: 10 }, ingavonata: { GM: -0.3, theta: 0.5 }, scuffia: { GM: -1.5, theta: 0.5 }
  };
  function preset(nome) {
    var p = PRESET[nome];
    stato.delta = DELTA_REF; stato.KG = Math.round((KM_REF - p.GM) * 1000) / 1000; stato.theta = p.theta;
    stato.omega = 0; stato.dinamica = true; curvaSporca = true;
    ricalcola();
  }

  /* ---------- rollio: θ'' = −g·GZ(θ)/k² − c·θ' (anche oltre 90°: la nave può scuffiare) ---------- */
  function passo(dt) {
    if (!stato.dinamica) return;
    var t = dt * (stato.veloce ? 4 : 1), n = Math.max(1, Math.ceil(t / 0.01)), h = t / n;
    var k2 = mod.k * mod.k, dg = stato.theta;
    for (var i = 0; i < n; i++) {
      var a = -F.G * mod.gz(dg, stato.KG) / k2 - SMORZ * stato.omega;
      stato.omega += a * h;
      dg = avvolgi(dg + F.deg(stato.omega * h));
    }
    stato.theta = dg;
    ricalcola();
  }

  /* ---------- pannelli nel visore ---------- */
  var BOT = L.righeBottoni([
    [['t-', 'θ  −5°', function () { setTheta(Math.round(stato.theta) - 5, true); }], ['t+', 'θ  +5°', function () { setTheta(Math.round(stato.theta) + 5, true); }]],
    [['kg-', 'KG −0,2 m', function () { setKG(stato.KG - 0.2); }], ['kg+', 'KG +0,2 m', function () { setKG(stato.KG + 0.2); }]],
    [['d-', 'Δ −1000 t', function () { setDelta(stato.delta - 1000); }], ['d+', 'Δ +1000 t', function () { setDelta(stato.delta + 1000); }]],
    [['din', function () { return stato.dinamica ? 'Ferma il rollio' : 'Lascia rollare'; }, rollio, function () { return stato.dinamica ? '#1f7a4c' : null; }],
      ['onda', 'Onda al traverso', onda, '#1d4f8a']],
    [['p1', 'Dura', function () { preset('dura'); }], ['p2', 'Equilibrata', function () { preset('equilibrata'); }], ['p3', 'Cedevole', function () { preset('cedevole'); }]],
    [['p4', 'Indifferente', function () { preset('indifferente'); }], ['p5', 'Ingavonata', function () { preset('ingavonata'); }], ['p6', 'Scuffia', function () { preset('scuffia'); }, '#5a2a1d']],
    [['vel', function () { return stato.veloce ? 'Tempo ×4' : 'Tempo reale'; }, velocita], ['zero', 'Raddrizza', function () { setTheta(0, true); }],
      ['vista', function () { return L.vistaAttuale() === 'sezione' ? 'Nave intera' : 'Sezione'; }, function () { L.vista(L.vistaAttuale() === 'sezione' ? 'intera' : 'sezione'); }]],
    [['esci', 'Esci dal visore', function () { L.esci(); }, '#7a2330']]
  ], 490);

  function disegnaComandi(p) {
    var x = p.x, c = calc, d = descrivi();
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 46px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Stabilità trasversale', 40, 72);
    x.strokeStyle = d.c; x.lineWidth = 4; L.rr(x, 40, 96, 920, 62, 14); x.stroke();
    x.fillStyle = d.c; x.font = '700 34px Atkinson, sans-serif'; x.textBaseline = 'middle';
    x.fillText(d.t, 60, 128);
    x.fillStyle = '#b8c7d4'; x.font = '27px Atkinson, sans-serif';
    L.righeTesto(x, d.frase, 920).slice(0, 2).forEach(function (r, i) { x.fillText(r, 40, 192 + i * 32); });
    var v = [
      ['Δ', mig(c.delta) + ' t'], ['T', f(c.T, 2) + ' m'],
      ['KM', f(c.KM, 2) + ' m'], ['KG', f(c.KG, 2) + ' m'],
      ['GM', fs(c.GM, 2) + ' m'], ['θ', f(stato.theta, 1) + '°'],
      ['GZ', f(c.GZ, 2) + ' m'], ['Ms', mig(c.Ms) + ' t·m'],
      ['KMθ', testoKMt()], ['Periodo', c.periodo ? f(c.periodo, 1) + ' s' : '—']
    ];
    var colori = { KM: '#3fd3e8', KG: '#f4b63f', GZ: '#d9c2fb', 'KMθ': '#f9a8d4', GM: c.GM >= 0.05 ? '#34c77b' : c.GM > -0.05 ? '#f4b63f' : '#f0605d' };
    v.forEach(function (q, i) {
      var cx = 40 + (i % 2) * 470, cy = 268 + Math.floor(i / 2) * 42;
      x.font = '27px Atkinson, sans-serif'; x.fillStyle = '#93a7ba'; x.fillText(q[0], cx, cy);
      x.font = '700 30px Atkinson, sans-serif'; x.fillStyle = colori[q[0]] || '#e6edf3'; x.fillText(q[1], cx + 140, cy);
    });
    L.disegnaBottoni(p);
    p.tex.needsUpdate = true;
  }
  function disegnaGrafico(p) {
    var x = p.x, W = p.canvas.width, H = p.canvas.height;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 40px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Curva di stabilità statica GZ(θ)', 34, 62);
    x.font = '25px Atkinson, sans-serif'; x.fillStyle = '#93a7ba';
    x.fillText('viola: GZ · grigio: murate verticali · giallo: tangente GM', 34, 100);
    disegnaCurva(x, 24, 120, W - 48, H - 144, 2.55);
    p.tex.needsUpdate = true;
  }

  var HTML = [
    '<div class="stato" id="stato">—</div>',
    '<p class="frase" id="frase"></p>',
    '<dl class="valori">',
    '<div><dt>Δ dislocamento</dt><dd id="v-delta"></dd></div>',
    '<div><dt>T immersione</dt><dd id="v-t"></dd></div>',
    '<div><dt>KB</dt><dd id="v-kb"></dd></div>',
    '<div><dt>BM</dt><dd id="v-bm"></dd></div>',
    '<div><dt>KM</dt><dd id="v-km" style="color:var(--m)"></dd></div>',
    '<div><dt>KG</dt><dd id="v-kg" style="color:var(--g)"></dd></div>',
    '<div><dt>GM</dt><dd id="v-gm"></dd></div>',
    '<div><dt>θ sbandamento</dt><dd id="v-theta"></dd></div>',
    '<div><dt>GZ braccio</dt><dd id="v-gz" style="color:var(--gz)"></dd></div>',
    '<div><dt>Ms = Δ·GZ</dt><dd id="v-ms"></dd></div>',
    '<div><dt>KMθ prometac.</dt><dd id="v-kmt" style="color:var(--mt)"></dd></div>',
    '<div><dt>Periodo rollio</dt><dd id="v-per"></dd></div>',
    '</dl>',
    '<h2>Comandi</h2>',
    '<div class="cursore"><label for="c-theta">Sbandamento θ <output id="o-theta"></output></label>',
    '<input id="c-theta" type="range" min="-180" max="180" step="0.5" value="0">',
    '<small>a sinistra ← · → a dritta · fino a ±180° (scuffiata)</small></div>',
    '<div class="cursore"><label for="c-kg">Altezza del baricentro KG <output id="o-kg"></output></label>',
    '<input id="c-kg" type="range" min="3" max="10" step="0.05" value="6.13">',
    '<small>sposti il carico in basso o in alto</small></div>',
    '<div class="cursore"><label for="c-delta">Dislocamento Δ <output id="o-delta"></output></label>',
    '<input id="c-delta" type="range" min="6000" max="15000" step="250" value="12000">',
    '<small>caricando, la nave si immerge e cambiano KB, BM e KM</small></div>',
    '<h2>Condizioni tipiche (Δ = 12 000 t)</h2>',
    '<div class="griglia-btn">',
    '<button data-preset="dura">Dura</button><button data-preset="equilibrata">Equilibrata</button><button data-preset="cedevole">Cedevole</button>',
    '<button data-preset="indifferente">Indifferente</button><button data-preset="ingavonata">Ingavonata</button><button data-preset="scuffia">Scuffia</button>',
    '</div>',
    '<h2>Rollio</h2>',
    '<div class="griglia-btn"><button id="b-dinamica">Lascia rollare</button><button id="b-onda">Onda al traverso</button><button id="b-velocita">Tempo reale</button></div>',
    '<p class="nota">L\'onda dà a tutte le navi la stessa spinta: la cedevole rolla di più e più lentamente. Più onde di fila possono farla scuffiare.</p>',
    '<h2>Vista</h2>',
    '<div class="griglia-btn due"><button data-vista="sezione">Sezione maestra</button><button data-vista="intera">Nave intera</button></div>',
    '<h2>Curva di stabilità statica GZ(θ)</h2>',
    '<canvas id="curva"></canvas>',
    '<p class="nota"><span class="chiave" style="color:var(--gz)"></span>GZ calcolato · ',
    '<span class="chiave tratt" style="color:#8aa0b4"></span>formula a murate verticali · ',
    '<span class="chiave tratt" style="color:var(--g)"></span>tangente nell\'origine (sale fino a GM a 57,3° = 1 rad)</p>',
    '<details><summary>Come si calcola</summary>',
    '<p>La nave è lunga 120 m, larga B = 18 m, alta D = 12 m, con sentina arrotondata, prua e poppa affinate e cavallino. Il programma la divide in 41 sezioni trasversali.</p>',
    '<ul>',
    '<li>Per ogni dislocamento trova l\'immersione T che dà il volume <span class="formula">V = Δ/ρ</span>, con ρ = 1,025 t/m³.</li>',
    '<li>Carene dritte: <span class="formula">KB</span> = baricentro del volume immerso, <span class="formula">BM = I/V</span> (I = momento d\'inerzia trasversale del galleggiamento), <span class="formula">KM = KB + BM</span>.</li>',
    '<li>Altezza metacentrica: <span class="formula">GM = KM − KG</span>; per piccoli angoli <span class="formula">GZ ≈ GM·sinθ</span>.</li>',
    '<li>A ogni angolo, fino a 180°, cerca il galleggiamento che lascia immerso lo stesso volume; B₁ è il baricentro della parte immersa. <span class="formula">GZ = KN − KG·sinθ</span>.</li>',
    '<li><strong>Prometacentro Mθ</strong>: il punto in cui la retta d\'azione della spinta (verticale per B₁) taglia l\'asse di simmetria. Vale <span class="formula">GZ = GMθ·sinθ</span>: per piccoli angoli Mθ coincide con M, poi se ne allontana.</li>',
    '<li>Momento di stabilità: <span class="formula">Ms = Δ·GZ</span> (t·m). Raddrizzante se riporta la nave dritta, sbandante (capovolgente) se la inclina di più.</li>',
    '<li>Con GM &lt; 0 la nave si ingavona dove GZ torna zero; oltre l\'angolo di stabilità nulla scuffia.</li>',
    '<li>Rollio: <span class="formula">θ\'\' = −g·GZ(θ)/k² − c·θ\'</span>, raggio d\'inerzia k ≈ 0,4·B = 7,2 m; periodo <span class="formula">T = 2π·k/√(g·GM)</span> ≈ 0,8·B/√GM.</li>',
    '</ul>',
    '<p>Semplificazioni: le sovrastrutture e le boccaporte non danno spinta (scafo stagno fino al ponte), l\'assetto longitudinale non cambia, niente acqua imbarcata. La formula a murate verticali è disegnata fino a 60°: serve per il confronto, la nave vera non ha murate verticali.</p>',
    '</details>'
  ].join('\n');

  var LEGENDA = [
    '<span style="--c:#9fb0c0">K chiglia</span>',
    '<span style="--c:var(--g)">G baricentro</span>',
    '<span style="--c:#4f86e8">B carena dritta</span>',
    '<span style="--c:var(--m)">M metacentro</span>',
    '<span style="--c:var(--acqua)">B₁ carena sbandata</span>',
    '<span style="--c:var(--mt)">Mθ prometacentro</span>',
    '<span style="--c:var(--gz)">Z piede di GZ</span>',
    '<span style="--c:var(--peso)">Δ peso · <i style="--c:var(--spinta)"></i>S spinta</span>'
  ].join('');

  var GUIDA = [
    '<li><strong>Sullo schermo:</strong> sposta i cursori o scegli una condizione tipica. Nave, punti notevoli, vettori e curva GZ si aggiornano insieme. Trascina per girare intorno alla vasca; con la rotella (o due dita) ti avvicini. Frecce ← → per sbandare, ↑ ↓ per alzare o abbassare G.</li>',
    '<li><strong>Sul telefono:</strong> il pannello si chiude e si apre con «Comandi». Su Android, se compare «Vedi nella stanza», la vasca appare in piccolo sul pavimento davanti a te, con i comandi sopra l\'immagine.</li>',
    '<li><strong>Sul PICO:</strong> apri la pagina dal browser del visore con un indirizzo https e premi <em>Entra in VR</em> (o <em>Realtà mista</em> per vedere la vasca nella tua aula).</li>',
    '<li><strong>Nel visore:</strong> punta il raggio sui pulsanti dei pannelli e premi il grilletto.<ul>',
    '<li>Levetta sinistra a destra/sinistra: sbandamento.</li>',
    '<li>Levetta sinistra avanti/indietro: dislocamento.</li>',
    '<li>Levetta destra avanti/indietro: altezza del baricentro KG.</li></ul></li>',
    '<li><strong>Rollio:</strong> con <em>Lascia rollare</em> la nave segue l\'equazione del rollio, in tempo reale o 4 volte più veloce. Se supera l\'angolo di stabilità nulla, scuffia.</li>'
  ].join('');

  var AR = [
    '<div class="ar-stato" id="ar-stato">—</div>',
    '<label>θ <output id="ar-o-theta"></output><input id="ar-theta" type="range" min="-180" max="180" step="0.5" value="0"></label>',
    '<label>KG <output id="ar-o-kg"></output><input id="ar-kg" type="range" min="3" max="10" step="0.05" value="6.13"></label>',
    '<div class="ar-tasti"><button id="ar-rollio">Lascia rollare</button><button id="ar-onda">Onda</button><button id="ar-esci">Esci</button></div>'
  ].join('');

  L.registra({
    id: 'stabilita', lezione: '1', menu: 'Lezione 1 · Stabilità statica',
    titolo: 'Stabilità trasversale', sottotitolo: 'Nave da carico in vasca navale: G, B, M, prometacentro, GZ',
    html: HTML, legenda: LEGENDA, guida: GUIDA, arHtml: AR,
    suggerimento: 'Trascina per girare intorno · rotella o due dita per avvicinarti · frecce ← → per sbandare', tocchi: 'afferra lo scafo per inclinarlo, trascina G, tocca i punti',
    bottoni: BOT, vrComandi: disegnaComandi, vrGrafico: disegnaGrafico, oltre: { 'c-delta': 20000, 'c-kg': 14 },
    vistaIniziale: 'sezione',
    avvia: function () {
      creaSegni();
      // a mano: afferra lo scafo e inclinalo intorno a G; quando lo lasci oscilla da solo (o si capovolge)
      L.afferrabile([L.scafo], L.inclinaAMano({
        perno: function () { return P.G.getWorldPosition(new THREE.Vector3()); },
        theta: function () { return stato.theta; },
        imposta: function (v) { setTheta(clamp(v, -179, 179), true); },
        lascia: function () { stato.dinamica = true; stato.omega = 0; L.sporca(); }
      }));
      // G si trascina in su o in giù: cambia KG
      var kg0 = 0;
      L.info(P.G, function () { return 'G · baricentro · KG ' + f(calc.KG, 2) + ' m (trascinalo)'; }, L.trascina({
        perno: function () { return P.G.getWorldPosition(new THREE.Vector3()); },
        inizio: function () { kg0 = stato.KG; },
        muovi: function (d) { setKG(kg0 + d.y); }
      }));
      L.info(P.K, 'K · chiglia: da qui si misurano le quote');
      L.info(P.B0, function () { return 'B · centro di carena dritta · KB ' + f(calc.KB, 2) + ' m'; });
      L.info(P.B1, 'B₁ · centro di carena inclinata: va verso il lato immerso');
      L.info(P.M, function () { return 'M · metacentro · KM ' + f(calc.KM, 2) + ' m · GM ' + fs(calc.GM, 2) + ' m'; });
      L.info(P.Mt, 'Mθ · prometacentro: la spinta incrocia qui l\'asse');
      L.info(P.Z, function () { return 'Z · GZ ' + fs(calc.GZ, 2) + ' m · Ms ' + mig(calc.Ms) + ' t·m'; });
      $('c-theta').addEventListener('input', function () { setTheta(parseFloat($('c-theta').value), true); });
      $('c-kg').addEventListener('input', function () { setKG(parseFloat($('c-kg').value)); });
      $('c-delta').addEventListener('input', function () { setDelta(parseFloat($('c-delta').value)); });
      document.querySelectorAll('[data-preset]').forEach(function (b) { b.addEventListener('click', function () { preset(b.dataset.preset); }); });
      document.querySelectorAll('[data-vista]').forEach(function (b) { b.addEventListener('click', function () { L.vista(b.dataset.vista); }); });
      $('b-dinamica').addEventListener('click', rollio);
      $('b-onda').addEventListener('click', onda);
      $('b-velocita').addEventListener('click', velocita);
      $('ar-theta').addEventListener('input', function () { setTheta(parseFloat($('ar-theta').value), true); });
      $('ar-kg').addEventListener('input', function () { setKG(parseFloat($('ar-kg').value)); });
      $('ar-rollio').addEventListener('click', rollio);
      $('ar-onda').addEventListener('click', onda);
      // condizione di partenza dall'indirizzo (dal libro): ?m=stabilita&c=cedevole
      var c = L.parametri.get('c');
      if (c && PRESET[c]) preset(c); else ricalcola();
    },
    scena: aggiornaScena, dom: aggiornaDOM, ar: aggiornaAR, passo: passo,
    levette: function (mano, ax, ay, dt) {
      if (mano === 'left') {
        if (ax) setTheta(stato.theta + ax * 30 * dt, true);
        if (ay) setDelta(stato.delta - ay * 3000 * dt);
      } else if (mano === 'right') {
        if (ay) setKG(stato.KG - ay * 0.8 * dt);
      }
    },
    tasto: function (k) {
      if (k === 'ArrowLeft') setTheta(stato.theta - 1, true);
      else if (k === 'ArrowRight') setTheta(stato.theta + 1, true);
      else if (k === 'ArrowUp') setKG(stato.KG + 0.05);
      else if (k === 'ArrowDown') setKG(stato.KG - 0.05);
      else return false;
      return true;
    },
    verifica: {
      instabile: function (s) { return s.calc.GM < -0.05 && s.stato.dinamica && Math.abs(s.stato.theta) > 5; },
      indiff: function (s) { return Math.abs(s.calc.GM) <= 0.05; },
      grande: function (s) { var a = Math.abs(s.stato.theta); return s.calc.GM > 0.05 && a >= 30 && a < 90; }
    },
    stato: function () { return { stato: stato, calc: calc }; }
  });
})();
