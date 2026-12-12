/* Modulo «Spostamento pesi» (lezione 8): un peso a bordo che si sposta in verticale, di lato e lungo la nave.
   Formule dalle slide: GG′ = p·d/Δ (slide 7); GM′ = GM ± p·z/Δ (slide 12–13); tan φ = p·y/(Δ·GM′) (slide 22–23),
   prima la nuova GM e poi lo sbandamento (slide 24); braccio sbandante y·cos φ e diagramma corretto (slide 20, 25);
   CT = p·x/(100·MCTC), δTA = XCF/L·CT, δTF = (L − XCF)/L·CT (slide 31–35).
   Non nelle slide, scelti da me: la nave (Δ 10 000 t, KG 6,50 m, appoppata di partenza), i pesi e le posizioni delle
   situazioni; l'equilibrio «vero» calcolato con la curva GZ e con l'assetto della nave disegnata, per confronto. */
(function () {
  'use strict';
  var L = Lab, F = L.F, NAVE = L.NAVE, mod = L.mod, S = L.S;
  var f = L.f, fs = L.fs, mig = L.mig, clamp = L.clamp, $ = L.$;
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  var LUN = NAVE.L, MEZZO = LUN / 2;
  var DELTA = 10000, KG0 = 6.5, APPOPPA = 0.6;      // nave di partenza: G 0,6 m a poppa di B (leggermente appoppata)
  var LIM = { X: [12, 108], Y: [-8, 8], Z: [1, 20], p: [50, 800] };

  var SIT = [
    { id: 'giu', nome: 'Dalla coperta alla stiva', p: 300, da: [55, 0, 14], a: [55, 0, 2] },
    { id: 'su', nome: 'Dalla stiva in coperta', p: 300, da: [55, 0, 2], a: [55, 0, 14] },
    { id: 'lato', nome: 'Da sinistra a dritta', p: 100, da: [55, -7, 10], a: [55, 7, 10] },
    { id: 'prua', nome: 'Verso prua', p: 300, da: [40, 0, 10], a: [80, 0, 10] },
    { id: 'diag', nome: 'In alto e di lato', p: 300, da: [55, 0, 2], a: [55, 7, 16] },
    { id: 'fondo', nome: 'Bassofondo: chiglia piana', p: 300, da: [55, 0, 8], a: [55, 0, 8] }
  ];
  var stato = { sit: 0, p: 300, X0: 60, Y0: 0, Z0: 14, X: 60, Y: 0, Z: 2, th: 0, psi: 0, dT: 0 };
  var calc = null, base = null;

  /* ---------- calcoli ---------- */
  function nave0() {
    if (base) return base;
    mod.imposta(DELTA);
    var r = mod.tavolaRiga(mod.T);
    var XG0 = r.XB - APPOPPA, a0 = mod.assetto(DELTA, XG0);
    base = { T: mod.T, KM: mod.h.KM, MCTC: r.MCTC, XF: r.XF, XB: r.XB, XG0: XG0, TA0: a0.TA, TF0: a0.TF, Tc0: a0.Tc };
    return base;
  }
  // angolo di equilibrio: GZ(φ) = a·cos φ (slide 25), cercato dalla parte dove spinge il peso
  function equilibrio(KG, a, prima) {
    var d = a > 1e-6 ? 1 : a < -1e-6 ? -1 : (prima < 0 ? -1 : 1);
    var q = function (g) { return d * (mod.gz(g, KG) - a * Math.cos(g * D2R)); };
    if (Math.abs(a) < 1e-6 && KG < base.KM - 0.005) return { phi: 0, scuffia: false };
    var g0 = Math.abs(a) < 1e-6 ? 0.25 * d : 0, q0 = q(g0);
    if (q0 >= 0) return { phi: g0, scuffia: false };
    for (var g = g0 + 0.25 * d; Math.abs(g) <= 80; g += 0.25 * d) {
      var qq = q(g);
      if (qq >= 0) { var g1 = g - 0.25 * d; return { phi: g1 + 0.25 * d * (-q0) / (qq - q0), scuffia: false }; }
      q0 = qq;
    }
    return { phi: 80 * d, scuffia: true };
  }
  function ricalcola() {
    var b = nave0(), s = stato, p = s.p;
    mod.imposta(DELTA);
    var x = s.X - s.X0, y = s.Y - s.Y0, z = s.Z - s.Z0;
    var gx = p * x / DELTA, gy = p * y / DELTA, gz = p * z / DELTA;
    var KG1 = KG0 + gz, GM0 = b.KM - KG0, GM1 = b.KM - KG1;
    var tanF = GM1 > 0.005 ? gy / GM1 : null;
    var eq = equilibrio(KG1, gy, s.th);
    var XG1 = b.XG0 + gx, as = mod.assetto(DELTA, XG1);
    var CT = p * x / (100 * b.MCTC), dTA = b.XF / LUN * CT, dTF = (LUN - b.XF) / LUN * CT;
    calc = {
      x: x, y: y, z: z, gx: gx, gy: gy, gz: gz, KG1: KG1, GM0: GM0, GM1: GM1, KM: b.KM,
      phiF: tanF === null ? null : Math.atan(tanF) * R2D, phi: eq.phi, scuffia: eq.scuffia,
      GMsbagliata: GM0 > 0.005 ? Math.atan(gy / GM0) * R2D : null,
      XG1: XG1, TA: as.TA, TF: as.TF, Tc: as.Tc, psi: Math.atan((as.TF - as.TA) / LUN),
      CT: CT, dTA: dTA, dTF: dTF, TAf: b.TA0 - dTA, TFf: b.TF0 + dTF, mom: p * x
    };
    L.sporca();
    return calc;
  }

  /* ---------- comandi ---------- */
  function situazione(i) {
    var q = SIT[i]; stato.sit = i; stato.p = q.p;
    stato.X0 = q.da[0]; stato.Y0 = q.da[1]; stato.Z0 = q.da[2];
    stato.X = q.a[0]; stato.Y = q.a[1]; stato.Z = q.a[2];
    ricalcola(); sincronizza();
  }
  function sposta(k, d) {
    stato[k] = Math.round(clamp(stato[k] + d, LIM[k][0], LIM[k][1]) * 10) / 10;
    ricalcola(); sincronizza();
  }
  function riporta() { stato.X = stato.X0; stato.Y = stato.Y0; stato.Z = stato.Z0; ricalcola(); sincronizza(); }
  function sincronizza() {
    ['X', 'Y', 'Z', 'p'].forEach(function (k) { var e = $('c-' + k); if (e) e.value = stato[k]; });
  }

  function passo(dt) {
    if (!calc) return;
    var s = stato, k = 1 - Math.exp(-dt / 1.1), th = calc.phi * D2R, mosso = false;
    [['th', th], ['psi', calc.psi], ['dT', calc.Tc - base.Tc0]].forEach(function (q) {
      var d = q[1] - s[q[0]];
      if (Math.abs(d) > 1e-5) { s[q[0]] += d * k; mosso = true; } else s[q[0]] = q[1];
    });
    if (mosso) L.sporca();
  }

  /* ---------- scena ---------- */
  var peso, fantasma, pG0, pG1, pM, eG0, eG1, eM, lGG, ePeso, nave = L.nave, scafo = L.scafo;
  function creaSegni() {
    peso = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xf08a3d, roughness: 0.6, metalness: 0.2 }));
    scafo.add(peso);
    fantasma = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xe6edf3, wireframe: true, transparent: true, opacity: 0.55 }));
    scafo.add(fantasma);
    ePeso = L.etichetta('p', '#f08a3d', scafo, 0.07);
    pG0 = L.punto(0x93a7ba, 0.045, scafo); pG1 = L.punto(0xf0605d, 0.055, scafo); pM = L.punto(0x3fd3e8, 0.05, scafo);
    eG0 = L.etichetta('G', '#93a7ba', scafo, 0.06); eG1 = L.etichetta('G′', '#f0605d', scafo, 0.07); eM = L.etichetta('M', '#3fd3e8', scafo, 0.06);
    lGG = L.tratteggio(0xf0605d, scafo);
  }
  function lato() { return Math.cbrt(stato.p / 2.5); }       // cubo di cemento e ferro: solo disegno
  function aggiornaScena() {
    if (!calc) ricalcola();
    var s = stato, c = calc, th = s.th, it = mod.interp(th * R2D), sez = L.VISTE[L.vistaAttuale()].sezione;
    L.assetto.position.set(0, -s.dT * S, 0); L.assetto.rotation.set(s.psi, 0, 0);
    scafo.rotation.set(0, 0, -th); scafo.position.set(-c.KG1 * Math.sin(th) * S, -it.w * S, 0);
    var l = lato();
    peso.scale.setScalar(l * S); fantasma.scale.setScalar(l * S);
    peso.position.set(s.Y * S, (s.Z + l / 2) * S, (s.X - MEZZO) * S);
    fantasma.position.set(s.Y0 * S, (s.Z0 + l / 2) * S, (s.X0 - MEZZO) * S);
    ePeso.cambia('p = ' + mig(s.p) + ' t'); ePeso.position.set(s.Y * S, (s.Z + l + 1.6) * S, (s.X - MEZZO) * S);
    peso.visible = ePeso.visible = !sez || s.X <= MEZZO + l;
    fantasma.visible = (c.x || c.y || c.z) && (!sez || s.X0 <= MEZZO + l);
    // G prima e dopo, M: sezione maestra o baricentro longitudinale
    var zG0 = sez ? 0 : (base.XG0 - MEZZO) * S, zG1 = sez ? 0 : (c.XG1 - MEZZO) * S;
    pG0.position.set(0, KG0 * S, zG0); pG1.position.set(c.gy * S, c.KG1 * S, zG1); pM.position.set(0, c.KM * S, zG1);
    eG0.position.set(-1.6 * S, (KG0 - 0.9) * S, zG0); eG1.position.set((c.gy + 1.8) * S, (c.KG1 + 0.9) * S, zG1); eM.position.set(-1.6 * S, (c.KM + 0.8) * S, zG1);
    var cambia = Math.abs(c.gx) + Math.abs(c.gy) + Math.abs(c.gz) > 0.005;
    pG0.visible = eG0.visible = lGG.visible = cambia;
    L.segmento(lGG, pG0.position, pG1.position);
  }

  /* ---------- parole ---------- */
  function descrivi() {
    var c = calc, s = stato;
    if (c.scuffia) return { t: 'LA NAVE SCUFFIA', c: '#f0605d', frase: 'Con il peso così in alto e così di lato la curva GZ non trova un angolo di equilibrio. Riporta giù il peso.' };
    if (c.GM1 < -0.005) return { t: 'NAVE INGAVONATA · GM′ ' + f(c.GM1, 2) + ' m', c: '#f0605d', frase: 'G′ è salito sopra M: la nave dritta è instabile e si appoggia su un fianco a ' + f(Math.abs(c.phi), 1) + '°. Si corregge solo abbassando G, mai spostando pesi sul lato opposto (lezione 1).' };
    var parti = [];
    if (Math.abs(c.z) > 0.05) parti.push('in verticale di ' + fs(c.z, 1) + ' m: GM ' + (c.z > 0 ? 'diminuisce' : 'aumenta') + ' di ' + f(Math.abs(c.gz), 3) + ' m, senza che la nave si muova');
    if (Math.abs(c.y) > 0.05) parti.push('di lato di ' + fs(c.y, 1) + ' m: sbandamento ' + f(Math.abs(c.phi), 1) + '° a ' + (c.phi > 0 ? 'dritta' : 'sinistra'));
    if (Math.abs(c.x) > 0.05) parti.push('lungo la nave di ' + fs(c.x, 1) + ' m: variazione di assetto ' + f(Math.abs(c.CT) * 100, 1) + ' cm ' + (c.x > 0 ? 'appruante' : 'appoppante'));
    var trim = calc.TF - calc.TA;
    var tt = Math.abs(trim) < 0.02 ? 'CHIGLIA PIANA (EVEN KEEL)' : trim < 0 ? 'NAVE APPOPPATA ' + f(-trim * 100, 0) + ' cm' : 'NAVE APPRUATA ' + f(trim * 100, 0) + ' cm';
    return {
      t: (parti.length ? 'PESO SPOSTATO · ' : 'PESO AL SUO POSTO · ') + tt, c: Math.abs(trim) < 0.02 ? '#5fe0a0' : '#f4b63f',
      frase: parti.length ? 'Il peso si è spostato ' + parti.join('; ') + '.' : 'Usa i comandi per spostare il peso in verticale, di lato o lungo la nave. Il cubo tratteggiato resta dov\'era il peso.'
    };
  }

  /* ---------- grafico: diagramma di stabilità prima e dopo (slide 20, 25) ---------- */
  function tela(id) {
    var t = $(id), dpr = Math.min(window.devicePixelRatio || 1, 2), W = t.clientWidth, H = t.clientHeight;
    if (!W) return null;
    if (t.width !== Math.round(W * dpr)) { t.width = Math.round(W * dpr); t.height = Math.round(H * dpr); }
    var x = t.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    return { x: x, W: W, H: H };
  }
  function scrivi(x, k, s, px, py, col, al, peso) { x.fillStyle = col; x.font = (peso || '') + ' ' + (11 * k) + 'px Atkinson, sans-serif'; x.textAlign = al || 'left'; x.textBaseline = 'middle'; x.fillText(s, px, py); }
  var curveCache = { chiave: null };
  function curve() {
    var c = calc, ch = f(c.KG1, 3) + '|' + f(c.gy, 4);
    if (curveCache.chiave === ch) return curveCache;
    var a = [], b = [], h = [], lato = c.gy < 0 || (Math.abs(c.gy) < 1e-6 && c.phi < 0) ? -1 : 1, ymax = 0.2, ymin = -0.1;
    for (var g = 0; g <= 60; g += 1) {
      var g0 = mod.gz(g * lato, KG0) * lato, g1 = mod.gz(g * lato, c.KG1) * lato, hh = Math.abs(c.gy) * Math.cos(g * D2R);
      a.push(g0); b.push(g1); h.push(hh);
      ymax = Math.max(ymax, g0, g1, hh); ymin = Math.min(ymin, g0, g1);
    }
    curveCache = { chiave: ch, a: a, b: b, h: h, ymax: ymax * 1.08, ymin: ymin * 1.15 };
    return curveCache;
  }
  function disegnaGZ(x, X0, Y0, W, H, k) {
    var c = calc, cv = curve(), ml = 40 * k, mr = 10 * k, mt = 22 * k, mb = 26 * k, w = W - ml - mr, h = H - mt - mb;
    var px = function (g) { return X0 + ml + g / 60 * w; }, py = function (v) { return Y0 + mt + (cv.ymax - v) / (cv.ymax - cv.ymin) * h; };
    x.strokeStyle = 'rgba(148,176,204,0.18)'; x.lineWidth = 1;
    for (var g = 0; g <= 60; g += 10) { x.beginPath(); x.moveTo(px(g), Y0 + mt); x.lineTo(px(g), Y0 + mt + h); x.stroke(); scrivi(x, k, g + '°', px(g), Y0 + H - 10 * k, '#93a7ba', 'center'); }
    x.strokeStyle = '#93a7ba'; x.beginPath(); x.moveTo(px(0), py(0)); x.lineTo(px(60), py(0)); x.stroke();
    var linea = function (arr, col, lw, tratt) {
      x.strokeStyle = col; x.lineWidth = lw * k; x.setLineDash(tratt ? [6 * k, 5 * k] : []); x.beginPath();
      arr.forEach(function (v, i) { if (i) x.lineTo(px(i), py(v)); else x.moveTo(px(i), py(v)); }); x.stroke(); x.setLineDash([]);
    };
    linea(cv.a, '#93a7ba', 1.6, true);
    linea(cv.b, '#f4b63f', 2.6);
    if (Math.abs(c.gy) > 1e-4) linea(cv.h, '#f0605d', 2);
    var ph = Math.abs(c.phi);
    if (!c.scuffia && ph > 0.05) {
      var v = mod.gz(ph * (c.phi < 0 ? -1 : 1), c.KG1) * (c.phi < 0 ? -1 : 1);
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(px(ph), py(v), 4.5 * k, 0, 2 * Math.PI); x.fill();
      scrivi(x, k, 'φ = ' + f(ph, 1) + '°', px(ph) + 7 * k, py(v) - 10 * k, '#ffffff', 'left', '700');
    }
    scrivi(x, k, 'GZ (m)', X0 + 4 * k, Y0 + 10 * k, '#93a7ba');
    scrivi(x, k, 'prima', X0 + W - 150 * k, Y0 + 10 * k, '#93a7ba', 'left', '700');
    scrivi(x, k, 'dopo', X0 + W - 100 * k, Y0 + 10 * k, '#f4b63f', 'left', '700');
    scrivi(x, k, 'p·y/Δ·cos φ', X0 + W - 58 * k, Y0 + 10 * k, '#f0605d', 'left', '700');
  }

  /* ---------- pannello ---------- */
  function aggiornaDOM() {
    var c = calc, s = stato, d = descrivi(), b = base;
    var st = $('stato'); st.textContent = d.t; st.style.color = d.c; $('frase').textContent = d.frase;
    $('v-gm').textContent = f(c.GM1, 2) + ' m'; $('v-phi').textContent = f(Math.abs(c.phi), 1) + '°';
    $('v-ta').textContent = f(c.TA, 2) + ' m'; $('v-tf').textContent = f(c.TF, 2) + ' m';
    ['X', 'Y', 'Z', 'p'].forEach(function (k) { $('o-' + k).textContent = k === 'p' ? mig(s.p) + ' t' : f(s[k], 1) + ' m'; });
    document.querySelectorAll('[data-sit]').forEach(function (e) { e.classList.toggle('attivo', +e.dataset.sit === s.sit); });
    $('calc-v').innerHTML = 'z = ' + fs(c.z, 1) + ' m → GG′ = p·z/Δ = ' + mig(s.p) + '·' + f(Math.abs(c.z), 1) + ' / ' + mig(DELTA) + ' = <strong>' + f(Math.abs(c.gz), 3) + ' m</strong> ' + (c.z > 0 ? 'verso l\'alto' : c.z < 0 ? 'verso il basso' : '') + '<br>' +
      'GM = KM − KG = ' + f(c.KM, 2) + ' − ' + f(KG0, 2) + ' = ' + f(c.GM0, 2) + ' m → <strong>GM′ = GM ' + (c.z > 0 ? '−' : '+') + ' GG′ = ' + f(c.GM1, 2) + ' m</strong>' +
      (c.GM1 < 0 ? ' <span class="no">negativa: nave ingavonata</span>' : '');
    $('calc-t').innerHTML = 'y = ' + fs(c.y, 1) + ' m → p·y/Δ = ' + f(Math.abs(c.gy), 3) + ' m<br>' +
      (c.phiF === null ? '<span class="no">Con GM′ ≤ 0 la formula non vale: guarda il diagramma.</span>' :
        'tan φ = p·y / (Δ·GM′) = ' + f(Math.abs(c.gy), 3) + ' / ' + f(c.GM1, 2) + ' → <strong>φ = ' + f(Math.abs(c.phiF), 1) + '°</strong>') +
      ' · dal diagramma: ' + (c.scuffia ? '<span class="no">nessun equilibrio</span>' : f(Math.abs(c.phi), 1) + '°') +
      (c.phiF !== null && !c.scuffia && Math.abs(Math.abs(c.phiF) - Math.abs(c.phi)) > 1.5 ? '<br><span class="no">Le due strade non coincidono: la formula usa GM, che vale solo per piccoli sbandamenti; a questi angoli si legge il diagramma.</span>' : '') +
      (Math.abs(c.z) > 0.05 && Math.abs(c.y) > 0.05 && c.GMsbagliata !== null ? '<br><span class="no">Con la GM vecchia (' + f(c.GM0, 2) + ' m) avresti trovato ' + f(Math.abs(c.GMsbagliata), 1) + '°: prima si calcola GM′ (slide 24).</span>' : '');
    $('calc-l').innerHTML = 'x = ' + fs(c.x, 1) + ' m → momento p·x = ' + mig(Math.abs(c.mom)) + ' t·m; MCTC = ' + f(b.MCTC, 1) + ' t·m/cm<br>' +
      'CT = p·x / (100·MCTC) = <strong>' + f(Math.abs(c.CT) * 100, 1) + ' cm</strong> ' + (c.x > 0 ? 'appruante' : c.x < 0 ? 'appoppante' : '') + '; XCF = ' + f(b.XF, 2) + ' m, L = ' + f(LUN, 0) + ' m<br>' +
      'δTA = XCF/L·CT = ' + f(Math.abs(c.dTA) * 100, 1) + ' cm · δTF = (L − XCF)/L·CT = ' + f(Math.abs(c.dTF) * 100, 1) + ' cm<br>' +
      'Prima TA ' + f(b.TA0, 2) + ' m, TF ' + f(b.TF0, 2) + ' m → con le formule <strong>TA′ ' + f(c.TAf, 2) + ' m, TF′ ' + f(c.TFf, 2) + ' m</strong> · nave disegnata: ' + f(c.TA, 2) + ' / ' + f(c.TF, 2) + ' m';
    var t = tela('gz-sposta'); if (t) disegnaGZ(t.x, 0, 0, t.W, t.H, 1);
  }

  var BOT = L.righeBottoni([
    [['xm', '◀ Poppa 5 m', function () { sposta('X', -5); }], ['xp', 'Prua 5 m ▶', function () { sposta('X', 5); }]],
    [['ym', '◀ Sinistra 1 m', function () { sposta('Y', -1); }], ['yp', 'Dritta 1 m ▶', function () { sposta('Y', 1); }]],
    [['zm', '▼ Giù 1 m', function () { sposta('Z', -1); }], ['zp', '▲ Su 1 m', function () { sposta('Z', 1); }]],
    [['pm', 'Peso −50 t', function () { sposta('p', -50); }], ['pp', 'Peso +50 t', function () { sposta('p', 50); }]],
    [['ri', 'Riporta il peso', riporta], ['si', 'Situazione seguente', function () { situazione((stato.sit + 1) % SIT.length); }]],
    [['esci', 'Esci dal visore', function () { L.esci(); }, '#7a2330']]
  ], 560);
  function disegnaComandi(p) {
    var x = p.x, d = descrivi(), c = calc;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 46px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Spostamento pesi', 40, 72);
    x.fillStyle = '#93a7ba'; x.font = '26px Atkinson, sans-serif'; x.fillText(SIT[stato.sit].nome, 470, 70);
    x.strokeStyle = d.c; x.lineWidth = 4; L.rr(x, 40, 96, 920, 62, 14); x.stroke();
    x.fillStyle = d.c; x.font = '700 25px Atkinson, sans-serif'; x.textBaseline = 'middle'; x.fillText(d.t, 60, 128);
    x.fillStyle = '#b8c7d4'; x.font = '24px Atkinson, sans-serif';
    L.righeTesto(x, d.frase, 920).slice(0, 4).forEach(function (r, i) { x.fillText(r, 40, 188 + i * 30); });
    var v = [['Peso p', mig(stato.p) + ' t'], ['Spostamento', fs(c.x, 0) + ' / ' + fs(c.y, 0) + ' / ' + fs(c.z, 0) + ' m'], ['GM → GM′', f(c.GM0, 2) + ' → ' + f(c.GM1, 2) + ' m'],
      ['Sbandamento φ', f(Math.abs(c.phi), 1) + '°'], ['TA′ / TF′', f(c.TA, 2) + ' / ' + f(c.TF, 2) + ' m'], ['CT', f(Math.abs(c.CT) * 100, 1) + ' cm']];
    v.forEach(function (q, i) {
      var cx = 40 + (i % 2) * 470, cy = 330 + Math.floor(i / 2) * 64;
      x.font = '25px Atkinson, sans-serif'; x.fillStyle = '#93a7ba'; x.fillText(q[0], cx, cy);
      x.font = '700 30px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; x.fillText(q[1], cx, cy + 30);
    });
    L.disegnaBottoni(p);
    p.tex.needsUpdate = true;
  }
  function disegnaGrafico(p) {
    var x = p.x, W = p.canvas.width, H = p.canvas.height;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 40px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Diagramma di stabilità: prima e dopo', 34, 62);
    disegnaGZ(x, 24, 84, W - 48, H - 110, 2.4);
    p.tex.needsUpdate = true;
  }

  function cursore(k, nome, passo) {
    return '<div class="cursore"><label for="c-' + k + '">' + nome + ' <output id="o-' + k + '"></output></label><input id="c-' + k + '" type="range" min="' + LIM[k][0] + '" max="' + LIM[k][1] + '" step="' + passo + '"></div>';
  }
  var HTML = [
    '<div class="stato" id="stato">—</div>',
    '<p class="frase" id="frase"></p>',
    '<dl class="valori">',
    '<div><dt>GM′</dt><dd id="v-gm"></dd></div><div><dt>Sbandamento φ</dt><dd id="v-phi"></dd></div><div><dt>TA′ (poppa)</dt><dd id="v-ta"></dd></div><div><dt>TF′ (prua)</dt><dd id="v-tf"></dd></div>',
    '</dl>',
    '<h2>Situazioni</h2>',
    '<div class="griglia-btn">' + SIT.map(function (q, i) { return '<button data-sit="' + i + '">' + q.nome + '</button>'; }).join('') + '</div>',
    '<h2>Sposta il peso</h2>',
    cursore('X', 'Lungo la nave, X dalla perpendicolare addietro', 1),
    cursore('Y', 'Di lato, Y dal piano diametrale (+ a dritta)', 0.5),
    cursore('Z', 'In altezza, Z dalla linea di base', 0.5),
    cursore('p', 'Peso p', 50),
    '<div class="riga-btn"><button id="b-riporta">Riporta il peso dov\'era</button></div>',
    '<p class="nota">Il cubo tratteggiato è il posto di partenza: gli spostamenti x, y, z si contano da lì. Δ = ' + mig(DELTA) + ' t resta uguale: si sposta, non si imbarca.</p>',
    '<h2>Verticale</h2><div class="riquadro" id="calc-v"></div>',
    '<h2>Trasversale</h2><div class="riquadro" id="calc-t"></div>',
    '<canvas class="grafico-prova" id="gz-sposta"></canvas>',
    '<p class="nota">Grigio tratteggiato: GZ prima. Ocra: GZ con G′ più alto o più basso (si toglie o si aggiunge p·z/Δ·sin φ, slide 20). Rosso: braccio sbandante p·y/Δ·cos φ (slide 25). L\'incrocio è lo sbandamento.</p>',
    '<h2>Longitudinale</h2><div class="riquadro" id="calc-l"></div>',
    '<details><summary>Come si calcola</summary><ul>',
    '<li>Teorema dei momenti: spostare un peso è toglierlo e ricaricarlo altrove, quindi <span class="formula">GG′ = p·d/Δ</span> in ogni direzione (slide 4–7).</li>',
    '<li>Verticale: la nave non si muove, ma <span class="formula">GM′ = GM ± p·z/Δ</span>: + se il peso scende, − se sale (slide 10–13).</li>',
    '<li>Trasversale: <span class="formula">tan φ = p·y/(Δ·GM′)</span>, con la GM già corretta se il peso è anche salito o sceso (slide 22–24).</li>',
    '<li>Longitudinale: <span class="formula">CT = p·x/(100·MCTC)</span>, divisa fra poppa e prua con XCF (slide 31–35).</li>',
    '<li>Non nelle slide, scelti da me: la nave (Δ 10 000 t, KG 6,50 m, appoppata di partenza), pesi e posizioni delle situazioni. L\'angolo dal diagramma e le immersioni «della nave disegnata» sono calcolati con la sua forma, per confronto con le formule.</li>',
    '</ul></details>'
  ].join('\n');
  var LEGENDA = ['<span style="--c:#f08a3d">peso p</span>', '<span style="--c:#93a7ba">G prima</span>', '<span style="--c:#f0605d">G′ dopo</span>', '<span style="--c:#3fd3e8">M</span>'].join('');
  var GUIDA = [
    '<li><strong>Situazioni:</strong> sei casi pronti, dalla coperta alla stiva fino al bassofondo da superare in chiglia piana.</li>',
    '<li><strong>Sposta il peso:</strong> con i cursori in X, Y, Z e la sua massa. Il cubo tratteggiato resta al punto di partenza.</li>',
    '<li><strong>Calcoli:</strong> per ogni direzione la formula delle slide con i numeri, e il confronto con la nave disegnata.</li>',
    '<li><strong>Diagramma:</strong> la curva GZ prima e dopo e il braccio sbandante: l\'incrocio dà lo sbandamento.</li>',
    '<li><strong>Nel visore:</strong> frecce sul pannello di sinistra, diagramma su quello di destra.</li>'
  ].join('');

  L.registra({
    id: 'spostamento', lezione: '8', menu: 'Lezione 8 · Spostamento pesi',
    titolo: 'Spostamento pesi', sottotitolo: 'verticale, trasversale e longitudinale',
    html: HTML, legenda: LEGENDA, guida: GUIDA,
    bottoni: BOT, vrComandi: disegnaComandi, vrGrafico: disegnaGrafico, tocchi: 'trascina il peso arancione', vistaIniziale: 'intera', oltre: { 'c-p': 6000 },
    viste: { sezione: { z: L.Z_SEZ, yaw: 0.3, pitch: 0.2, r: 3.0, t: new THREE.Vector3(0, L.ACQUA_Y + 0.4, L.Z_SEZ), sezione: true } },
    avvia: function () {
      creaSegni(); nave0();
      // il peso si trascina con il mouse, il dito o il controller: in alto, di lato, lungo la nave (dipende da come guardi)
      var da = null;
      L.afferrabile([peso], L.trascina({
        priorita: 1,
        perno: function () { return peso.getWorldPosition(new THREE.Vector3()); },
        inizio: function () { da = { X: stato.X, Y: stato.Y, Z: stato.Z }; },
        muovi: function (d) {
          ['X', 'Y', 'Z'].forEach(function (k) { var v = da[k] + (k === 'X' ? d.z : k === 'Y' ? d.x : d.y); stato[k] = Math.round(clamp(v, LIM[k][0], LIM[k][1]) * 10) / 10; });
          ricalcola(); sincronizza();
        }
      }));
      L.info(pG0, 'G · baricentro prima dello spostamento');
      L.info(pG1, function () { return 'G′ · baricentro dopo: GG′ = p·d/Δ'; });
      L.info(pM, function () { return 'M · metacentro · KM ' + f(calc.KM, 2) + ' m'; });
      situazione(0); riporta();          // all'apertura il peso è ancora al suo posto: lo sposta lo studente
      ['X', 'Y', 'Z', 'p'].forEach(function (k) {
        $('c-' + k).addEventListener('input', function () { stato[k] = parseFloat($('c-' + k).value); ricalcola(); });
      });
      document.querySelectorAll('[data-sit]').forEach(function (e) { e.addEventListener('click', function () { situazione(+e.dataset.sit); }); });
      $('b-riporta').addEventListener('click', riporta);
    },
    vista: function () { L.sporca(); },
    scena: aggiornaScena, dom: aggiornaDOM, passo: passo,
    ar: function () { var d = descrivi(), e = $('ar-stato'); if (e) { e.textContent = d.t; e.style.color = d.c; } },
    verifica: {
      verticale: function (s) { var c = s.calc; return Math.abs(c.x) < 0.01 && Math.abs(c.y) < 0.01 && Math.abs(c.z) >= 3; },
      sbanda: function (s) { return s.calc.GM1 > 0.005 && !s.calc.scuffia && Math.abs(s.calc.phi) >= 3 && Math.abs(s.calc.y) > 0.01; },
      chiglia: function (s) { return Math.abs(s.calc.x) > 0.01 && Math.abs(s.calc.TF - s.calc.TA) < 0.02; },
      ingav: function (s) { return s.calc.GM1 < -0.02; }
    },
    stato: function () { return { stato: stato, calc: calc, base: base, situazione: situazione, sposta: sposta }; }
  });
})();
