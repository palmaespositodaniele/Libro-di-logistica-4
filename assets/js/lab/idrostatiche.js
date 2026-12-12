/* Modulo «Curve idrostatiche» (lezione tavole carene dritte, nel libro lezione 11).
   Si leggono i pescaggi sulle scale dello scafo, si calcola l'immersione media Tm = (TA + TF)/2,
   si entra nella tavola delle carene dritte della nave e si interpola a passi di 1 cm (slide 12–21). */
(function () {
  'use strict';
  var L = Lab, F = L.F, NAVE = L.NAVE, mod = L.mod, S = L.S;
  var f = L.f, fs = L.fs, mig = L.mig, clamp = L.clamp, $ = L.$;
  var LUN = NAVE.L, MEZZO = LUN / 2;

  // scale dei pescaggi: X dalla perpendicolare addietro (m)
  var SCALE = { poppa: { X: 1.2, nome: 'a poppa', sigla: 'TA' }, centro: { X: MEZZO, nome: 'al centro', sigla: 'TM' }, prua: { X: LUN - 1.6, nome: 'a prua', sigla: 'TF' } };
  var COLONNE = [
    { k: 'delta', nome: 'Δ', lungo: 'Dislocamento', unita: 't', dec: 0 },
    { k: 'TPC', nome: 'TPC', lungo: 'Dislocamento unitario', unita: 't/cm', dec: 2 },
    { k: 'MCTC', nome: 'MCTC', lungo: 'Momento unitario', unita: 't·m/cm', dec: 1 },
    { k: 'XB', nome: 'XB', lungo: 'Centro di carena da AP', unita: 'm', dec: 2 },
    { k: 'XF', nome: 'XCF', lungo: 'Centro del galleggiamento da AP', unita: 'm', dec: 2 },
    { k: 'KM', nome: 'KM', lungo: 'Metacentro trasversale', unita: 'm', dec: 2 },
    { k: 'KML', nome: 'KML', lungo: 'Metacentro longitudinale', unita: 'm', dec: 1 }
  ];
  var T0 = 3.0, T1 = 10.0, PASSO = 0.2;

  var tavola = null;          // righe con i valori arrotondati come stampati
  var stato = { delta: 12000, XG: 55.7, lette: false, mostrate: false, TA: null, TF: null, col: 'delta', prova: false, provaOk: null };
  var eq = null;              // equilibrio longitudinale della nave
  var tocco = null;           // ultima vista ravvicinata

  function arrot(v, d) { var p = Math.pow(10, d); return Math.round(v * p) / p; }
  function numero(s) { if (s === null || s === undefined) return NaN; return parseFloat(String(s).replace(',', '.').trim()); }
  function fT(t) { return Math.abs(t * 100 - Math.round(t * 100)) > 1e-6 ? f(t, 3) : f(t, 2); }
  function fv(c, v) { return c.k === 'delta' ? mig(v) : f(v, c.dec); }
  function colonna(k) { for (var i = 0; i < COLONNE.length; i++) if (COLONNE[i].k === k) return COLONNE[i]; return COLONNE[0]; }
  function lettura(nome) { return arrot(eq.T(SCALE[nome].X), 2); }

  /* ---------- la tavola delle carene dritte della nave ---------- */
  function preparaTavola() {
    tavola = mod.tavola(T0, T1, PASSO).map(function (r) {
      var o = { T: arrot(r.T, 2) };
      COLONNE.forEach(function (c) { o[c.k] = arrot(r[c.k], c.dec); });
      return o;
    });
  }
  // immersione media dalle letture (o niente se non ancora lette)
  function Tm() {
    if (stato.lette || stato.mostrate) return arrot((stato.TA + stato.TF) / 2, 3);
    return null;
  }
  function interpola(T, k) {
    var i = clamp(Math.floor((T - T0) / PASSO + 1e-9), 0, tavola.length - 2), a = tavola[i], b = tavola[i + 1], c = colonna(k);
    var diff = b[k] - a[k], cm = arrot((T - a.T) * 100, 1), unit = diff / 20, tot = cm * unit;
    return { i: i, a: a, b: b, c: c, diff: diff, unit: unit, cm: cm, tot: tot, ris: a[k] + tot };
  }

  /* ---------- 3D: scale dei pescaggi, perpendicolari, figura di galleggiamento ---------- */
  var gal, F3, B3, eF, eB, vertB, rette = [];
  function xiDi(X) { return X / MEZZO - 1; }
  function texScala() {
    var W = 512, H = 4096, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'), pxm = 400, y0 = 1.0;     // 400 px per metro, dal metro 1,0
    x.clearRect(0, 0, W, H);
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.lineJoin = 'round';
    for (var d = 10; d <= 112; d += 2) {
      var t = d / 10, yb = H - (t - y0) * pxm;              // il piede della cifra sta sul valore
      var testo = d % 10 === 0 ? (d / 10) + 'M' : String(d % 10);
      x.font = '700 56px Atkinson, Arial, sans-serif';
      x.lineWidth = 9; x.strokeStyle = 'rgba(10,16,24,0.85)'; x.strokeText(testo, W / 2, yb);
      x.fillStyle = '#ffffff'; x.fillText(testo, W / 2, yb);
    }
    var tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    return { tex: tx, alto: H / pxm, y0: y0, largo: W / pxm };
  }
  function scalaSulloScafo(t, X, lato) {
    var col = 4, righe = 64, pos = [], uv = [], idx = [];
    for (var j = 0; j <= righe; j++) {
      var y = t.y0 + t.alto * j / righe;
      for (var i = 0; i <= col; i++) {
        // da fuori la scritta si legge dritta: su ogni lato la u corre nel verso opposto
        var u = i / col, Xi = X - (u - 0.5) * t.largo * lato, p = NAVE.param(clamp(xiDi(Xi), -1, 1));
        var hw = (y >= p.D ? p.hTop : F.mezza(p, y)) + 0.03;
        pos.push(lato * hw * S, y * S, (Xi - MEZZO) * S);
        uv.push(u, j / righe);
      }
    }
    for (j = 0; j < righe; j++) for (var k = 0; k < col; k++) {
      var a = j * (col + 1) + k, b = a + col + 1;
      if (lato > 0) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.renderOrder = 1;
    L.scafo.add(m);
    return m;
  }
  function perpendicolare(X, nome) {
    var p = NAVE.param(clamp(xiDi(X), -1, 1)), z = (X - MEZZO) * S;
    var l = L.sopra(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -1 * S, z), new THREE.Vector3(0, (p.D + 6) * S, z)]),
      new THREE.LineDashedMaterial({ color: 0xcfe0ef, dashSize: 0.02, gapSize: 0.014, depthTest: false, transparent: true })), 9);
    l.computeLineDistances();
    L.scafo.add(l);
    var e = L.etichetta(nome, '#cfe0ef', L.scafo, 0.05);
    e.position.set(0, (p.D + 7.5) * S, z);
    return l;
  }
  function creaSegni() {
    var t = texScala();
    ['poppa', 'centro', 'prua'].forEach(function (k) { scalaSulloScafo(t, SCALE[k].X, 1); scalaSulloScafo(t, SCALE[k].X, -1); });
    perpendicolare(0, 'AP'); perpendicolare(LUN, 'FP');
    gal = L.sopra(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xf4b63f, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide })), 4);
    L.nave.add(gal);
    F3 = L.punto(0xf4b63f, 0.05); B3 = L.punto(0x4f86e8, 0.05);
    eF = L.etichetta('F', '#f4b63f', L.nave, 0.12); eB = L.etichetta('B', '#4f86e8', L.nave, 0.12);
    vertB = L.tratteggio(0x34c77b);
  }
  function aggiornaScena() {
    // nave: immersione al centro e assetto (rotazione intorno al pelo libero a centro nave)
    var psi = Math.atan(eq.t / LUN);
    L.assetto.position.set(0, -eq.Tc * S, 0);
    L.assetto.rotation.x = psi;
    L.scafo.position.set(0, 0, 0); L.scafo.rotation.set(0, 0, 0);
    // figura di galleggiamento con le immersioni vere stazione per stazione
    var pos = [], idx = [], n = 0, Sx = 0, Aw = 0;
    for (var i = 0; i < mod.st.length; i++) {
      var X = mod.Xst(i), p = mod.st[i].p, T = eq.T(X), hw = T >= p.D ? p.hTop : F.mezza(p, T), z = (X - MEZZO) * Math.cos(psi) * S;
      pos.push(-hw * S, 0.002, z, hw * S, 0.002, z);
      if (n > 0) { var a = 2 * (n - 1); idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      n++;
      Sx += mod.st[i].peso * 2 * hw * X; Aw += mod.st[i].peso * 2 * hw;
    }
    gal.geometry.dispose();
    gal.geometry = new THREE.BufferGeometry();
    gal.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gal.geometry.setIndex(idx);
    var XF = Sx / Aw, zF = (XF - MEZZO) * S, zB = (eq.XB - MEZZO) * S, yB = (-eq.T(eq.XB) + eq.KB) * S;
    F3.position.set(0, 0.004, zF); eF.position.set(0, 0.16, zF);
    B3.position.set(0, yB, zB); eB.position.set(0.0, yB - 0.13, zB);
    L.segmento(vertB, new THREE.Vector3(0, yB, zB), new THREE.Vector3(0, 0.9, zB));
    var vicino = tocco !== null;
    eF.visible = eB.visible = !vicino;
  }

  /* ---------- viste: nave intera, di fianco, scale ravvicinate ---------- */
  function vistaScala(k) {
    var X = SCALE[k].X, p = NAVE.param(xiDi(X)), T = eq ? eq.T(X) : 7, hw = T >= p.D ? p.hTop : F.mezza(p, T);
    var z = L.Z_INT + (X - MEZZO) * S;
    return { z: L.Z_INT, yaw: Math.PI / 2 - (k === 'poppa' ? -0.25 : k === 'prua' ? 0.35 : 0), pitch: 0.06, r: 0.42, t: new THREE.Vector3(hw * S, L.ACQUA_Y + 0.01, z) };
  }
  function guarda(k) {
    tocco = SCALE[k] ? k : null;
    if (SCALE[k]) L.VISTE['scala'] = vistaScala(k);
    L.vista(SCALE[k] ? 'scala' : k);
  }

  /* ---------- condizioni di carico ---------- */
  function ricalcola(nuove) {
    eq = mod.assetto(stato.delta, stato.XG);
    if (nuove) { stato.lette = false; stato.mostrate = false; stato.TA = stato.TF = null; stato.provaOk = null; $('l-ta').value = ''; $('l-tf').value = ''; $('esito-letture').textContent = ''; $('esito-letture').className = 'esito'; }
    if (tocco) L.VISTE['scala'] = vistaScala(tocco);
    L.sporca();
  }
  function setDelta(v) { stato.delta = Math.round(clamp(v, 6000, 15000) / 10) * 10; ricalcola(true); }
  function setXG(v) { stato.XG = arrot(clamp(v, 52, 60), 2); ricalcola(true); }
  function nuovaCondizione() {
    stato.delta = Math.round((7000 + Math.random() * 7500) / 10) * 10;
    var XB0 = mod.tavolaRiga(mod.immersione(stato.delta)).XB;
    stato.XG = arrot(XB0 + (Math.random() * 2 - 1) * 1.0, 2);
    ricalcola(true);
  }
  function controllaLetture() {
    var ta = numero($('l-ta').value), tf = numero($('l-tf').value), vA = lettura('poppa'), vF = lettura('prua'), e = $('esito-letture');
    if (isNaN(ta) || isNaN(tf)) { e.textContent = 'Scrivi le due letture in metri, per esempio 7,52.'; e.className = 'esito no'; return; }
    var okA = Math.abs(ta - vA) <= 0.011, okF = Math.abs(tf - vF) <= 0.011;
    if (okA && okF) {
      stato.lette = true; stato.TA = ta; stato.TF = tf;
      e.textContent = 'Letture giuste. Ora calcola Tm e cerca nella tavola.'; e.className = 'esito ok';
    } else {
      e.textContent = (okA ? 'TA va bene. ' : 'TA non torna: guarda di nuovo la scala a poppa. ') + (okF ? 'TF va bene.' : 'TF non torna: guarda di nuovo la scala a prua.') +
        ' Ogni cifra è alta 10 cm e il suo piede segna il valore.';
      e.className = 'esito no';
    }
    L.sporca();
  }
  function mostraLetture() {
    stato.mostrate = true; stato.TA = lettura('poppa'); stato.TF = lettura('prua');
    $('l-ta').value = f(stato.TA, 2); $('l-tf').value = f(stato.TF, 2);
    $('esito-letture').textContent = 'Ecco le letture. Prova a ritrovarle sulle scale.'; $('esito-letture').className = 'esito';
    L.sporca();
  }

  /* ---------- pannello HTML ---------- */
  function tabellaHTML() {
    var h = '<table><thead><tr><th>T<small>m</small></th>';
    COLONNE.forEach(function (c) { h += '<th>' + c.nome + '<small>' + c.unita + '</small></th>'; });
    h += '</tr></thead><tbody>';
    tavola.forEach(function (r, i) {
      h += '<tr data-i="' + i + '"><td>' + f(r.T, 2) + '</td>';
      COLONNE.forEach(function (c) { h += '<td data-k="' + c.k + '">' + fv(c, r[c.k]) + '</td>'; });
      h += '</tr>';
    });
    return h + '</tbody></table>';
  }
  var ultimaRiga = -1, ultimaCol = '';
  function evidenzia(i) {
    var tb = $('tavola');
    if (i !== ultimaRiga || stato.col !== ultimaCol) {
      tb.querySelectorAll('tr.estremo').forEach(function (r) { r.classList.remove('estremo'); });
      tb.querySelectorAll('td.colonna').forEach(function (r) { r.classList.remove('colonna'); });
      if (i >= 0) {
        [i, i + 1].forEach(function (k) {
          var r = tb.querySelector('tr[data-i="' + k + '"]');
          if (r) { r.classList.add('estremo'); var td = r.querySelector('td[data-k="' + stato.col + '"]'); if (td) td.classList.add('colonna'); }
        });
        var r0 = tb.querySelector('tr[data-i="' + i + '"]');
        if (r0) tb.scrollTop = r0.offsetTop - tb.clientHeight / 2 + 20;
      }
      ultimaRiga = i; ultimaCol = stato.col;
    }
  }
  function descrivi() {
    var tm = Tm(), tt = eq.t;
    var assettoTxt = Math.abs(tt) < 0.005 ? 'senza assetto' : tt > 0 ? 'appruata' : 'appoppata';
    if (tm === null) return { t: 'Leggi i pescaggi a poppa e a prua', c: '#93a7ba', frase: 'Avvicinati alle scale con i pulsanti qui sotto. Le cifre sono alte 10 cm: il piede di ogni cifra segna il valore. La nave è ' + assettoTxt + '.' };
    var ip = interpola(tm, stato.col);
    return {
      t: 'Tm = ' + fT(tm) + ' m · ' + ip.c.nome + ' = ' + fv(ip.c, arrot(ip.ris, ip.c.dec)) + ' ' + ip.c.unita, c: '#34c77b',
      frase: 'Tm cade fra le righe ' + f(ip.a.T, 2) + ' e ' + f(ip.b.T, 2) + ' m della tavola: servono ' + f(ip.cm, ip.cm % 1 ? 1 : 0) + ' passi da 1 cm.'
    };
  }
  function aggiornaDOM() {
    var d = descrivi(), st = $('stato'), tm = Tm();
    st.textContent = d.t; st.style.color = d.c;
    $('frase').textContent = d.frase;
    $('o-delta').textContent = mig(stato.delta) + ' t';
    $('o-xg').textContent = f(stato.XG, 2) + ' m da AP';
    if (document.activeElement !== $('c-delta')) $('c-delta').value = stato.delta;
    if (document.activeElement !== $('c-xg')) $('c-xg').value = stato.XG;
    document.querySelectorAll('[data-guarda]').forEach(function (b) {
      b.classList.toggle('attivo', b.dataset.guarda === (tocco || L.vistaAttuale()));
    });
    // immersione media
    var rq = $('calcolo-tm');
    if (tm === null) rq.innerHTML = 'Tm = (TA + TF) / 2 = <em>leggi prima TA e TF</em>';
    else {
      var t = stato.TF - stato.TA;
      rq.innerHTML = 'Tm = (TA + TF) / 2 = (' + f(stato.TA, 2) + ' + ' + f(stato.TF, 2) + ') / 2 = <strong>' + fT(tm) + ' m</strong>' +
        '<br><span class="nota">Assetto TF − TA = ' + fs(t, 2) + ' m: nave ' + (Math.abs(t) < 0.005 ? 'senza assetto' : t > 0 ? 'appruata' : 'appoppata') + '.</span>';
    }
    // interpolazione
    var pz = $('passi'), c = colonna(stato.col);
    if (tm === null) { pz.innerHTML = '<li>Serve Tm: leggi prima i pescaggi.</li>'; evidenzia(-1); $('risposta').hidden = true; }
    else if (tm < T0 || tm >= T1) { pz.innerHTML = '<li>Tm è fuori dalla tavola (da ' + f(T0, 2) + ' a ' + f(T1, 2) + ' m).</li>'; evidenzia(-1); $('risposta').hidden = true; }
    else {
      var ip = interpola(tm, stato.col), nasc = stato.prova && stato.provaOk !== true, u = ' ' + c.unita;
      evidenzia(ip.i);
      var righe = [
        'Righe che «contengono» Tm: T = ' + f(ip.a.T, 2) + ' m → ' + c.nome + '₁ = <strong>' + fv(c, ip.a[c.k]) + u + '</strong>; T = ' + f(ip.b.T, 2) + ' m → ' + c.nome + '₂ = <strong>' + fv(c, ip.b[c.k]) + u + '</strong>.'
      ];
      if (nasc) righe.push('Continua tu: variazione in 20 passi, variazione per passo, centimetri necessari, variazione totale. Scrivi il risultato qui sotto.');
      else {
        righe.push('Variazione in 20 passi: ' + c.nome + '₂ − ' + c.nome + '₁ = <strong>' + f(ip.diff, c.dec) + u + '</strong>.');
        righe.push('Variazione per un passo (1 cm): ' + f(ip.diff, c.dec) + ' / 20 = <strong>' + f(ip.unit, c.dec + 2) + u + '</strong>.');
        righe.push('Centimetri necessari: Tm − T<sub>riga precedente</sub> = ' + fT(tm) + ' − ' + f(ip.a.T, 2) + ' = <strong>' + f(ip.cm, ip.cm % 1 ? 1 : 0) + ' cm</strong>.');
        righe.push('Variazione totale: ' + f(ip.cm, ip.cm % 1 ? 1 : 0) + ' × ' + f(ip.unit, c.dec + 2) + ' = <strong>' + f(ip.tot, c.dec + 1) + u + '</strong>.');
        var dentro = (ip.ris - ip.a[c.k]) * (ip.ris - ip.b[c.k]) <= 1e-9;
        righe.push(c.nome + ' = ' + fv(c, ip.a[c.k]) + ' + (' + f(ip.tot, c.dec + 1) + ') = <strong>' + fv(c, arrot(ip.ris, c.dec)) + u + '</strong>' +
          (dentro ? ' ✓ compreso fra i due valori della tavola.' : ' ✗ non è fra i due valori: ricontrolla.'));
        righe.push('<span class="nota">Proporzione: 20 cm : (' + c.nome + '₂ − ' + c.nome + '₁) = (Tm − T) : x. Il calcolo diretto sulla forma dello scafo dà ' +
          fv(c, arrot(mod.tavolaRiga(tm)[c.k], c.dec)) + u + ': l\'interpolazione lineare ci va molto vicino.</span>');
      }
      pz.innerHTML = righe.map(function (r) { return '<li>' + r + '</li>'; }).join('');
      $('risposta').hidden = !stato.prova;
      $('u-risposta').textContent = c.unita;
    }
    disegnaCurve();
  }

  /* ---------- curva della grandezza scelta in funzione dell'immersione ---------- */
  var curvaFine = null;
  function disegnaCurveSu(x, X0, Y0, W, H, k) {
    var c = colonna(stato.col), tm = Tm();
    if (!curvaFine) { curvaFine = []; for (var T = T0; T <= T1 + 1e-9; T += 0.05) curvaFine.push(mod.tavolaRiga(T)); }
    x.save(); x.translate(X0, Y0);
    x.fillStyle = '#0a1520'; L.rr(x, 0, 0, W, H, 10 * k); x.fill();
    var ml = 54 * k, mr = 14 * k, mt = 22 * k, mb = 34 * k, w = W - ml - mr, h = H - mt - mb;
    var vmin = Infinity, vmax = -Infinity;
    curvaFine.forEach(function (r) { vmin = Math.min(vmin, r[c.k]); vmax = Math.max(vmax, r[c.k]); });
    var pad = (vmax - vmin) * 0.08 || 1; vmin -= pad; vmax += pad;
    function X(v) { return ml + (v - vmin) / (vmax - vmin) * w; }
    function Y(T) { return mt + (T1 - T) / (T1 - T0) * h; }
    x.font = (11.5 * k) + 'px Atkinson, sans-serif'; x.fillStyle = '#93a7ba'; x.strokeStyle = 'rgba(255,255,255,0.07)'; x.lineWidth = k;
    x.textAlign = 'right'; x.textBaseline = 'middle';
    for (var t = T0; t <= T1 + 1e-9; t += 1) { x.beginPath(); x.moveTo(ml, Y(t)); x.lineTo(ml + w, Y(t)); x.stroke(); x.fillText(f(t, 0) + ' m', ml - 6 * k, Y(t)); }
    x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText('T', 8 * k, 4 * k);
    x.textAlign = 'center'; x.fillText(c.nome + ' (' + c.unita + ')', ml + w / 2, mt + h + 16 * k);
    x.textAlign = 'left'; x.fillText(fv(c, vmin + pad), ml, mt + h + 3 * k);
    x.textAlign = 'right'; x.fillText(fv(c, vmax - pad), ml + w, mt + h + 3 * k);
    // curva vera e righe della tavola
    x.strokeStyle = '#b98cf5'; x.lineWidth = 2.5 * k; x.beginPath();
    curvaFine.forEach(function (r, i) { if (i === 0) x.moveTo(X(r[c.k]), Y(r.T)); else x.lineTo(X(r[c.k]), Y(r.T)); });
    x.stroke();
    x.fillStyle = '#d9c2fb';
    tavola.forEach(function (r) { x.beginPath(); x.arc(X(r[c.k]), Y(r.T), 2.4 * k, 0, 7); x.fill(); });
    if (tm !== null && tm >= T0 && tm < T1) {
      var ip = interpola(tm, stato.col);
      x.strokeStyle = '#f4b63f'; x.lineWidth = 2 * k;
      x.beginPath(); x.moveTo(X(ip.a[c.k]), Y(ip.a.T)); x.lineTo(X(ip.b[c.k]), Y(ip.b.T)); x.stroke();
      x.setLineDash([5 * k, 4 * k]); x.strokeStyle = '#38a8e0'; x.lineWidth = 1.5 * k;
      x.beginPath(); x.moveTo(ml, Y(tm)); x.lineTo(ml + w, Y(tm)); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#7cc4f0'; x.textAlign = 'right'; x.textBaseline = 'bottom'; x.fillText('Tm ' + fT(tm) + ' m', ml + w - 4 * k, Y(tm) - 3 * k);
      if (!(stato.prova && stato.provaOk !== true)) {
        x.fillStyle = '#ffffff'; x.strokeStyle = '#f0605d'; x.lineWidth = 2.5 * k;
        x.beginPath(); x.arc(X(ip.ris), Y(tm), 5 * k, 0, 7); x.fill(); x.stroke();
      }
    }
    x.restore();
  }
  function disegnaCurve() {
    var tela = $('curve-idro'), dpr = Math.min(window.devicePixelRatio || 1, 2), W = tela.clientWidth, H = tela.clientHeight;
    if (!W) return;
    if (tela.width !== Math.round(W * dpr)) { tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr); }
    var x = tela.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    disegnaCurveSu(x, 0, 0, W, H, 1);
  }
  function controllaRisposta() {
    var tm = Tm(); if (tm === null) return;
    var ip = interpola(tm, stato.col), v = numero($('in-risposta').value), tol = Math.max(1.5 * Math.pow(10, -ip.c.dec), Math.abs(ip.unit) * 0.6), e = $('esito-risposta');
    if (isNaN(v)) { e.textContent = 'Scrivi un numero.'; e.className = 'esito no'; return; }
    if (Math.abs(v - ip.ris) <= tol) { stato.provaOk = true; e.textContent = 'Giusto! Ecco i passaggi.'; e.className = 'esito ok'; }
    else { stato.provaOk = false; e.textContent = 'Non torna. Ricontrolla i centimetri necessari e la variazione per passo.'; e.className = 'esito no'; }
    L.sporca();
  }

  /* ---------- visore ---------- */
  function cambiaColonna(d) {
    var i = 0; COLONNE.forEach(function (c, k) { if (c.k === stato.col) i = k; });
    stato.col = COLONNE[(i + d + COLONNE.length) % COLONNE.length].k;
    stato.provaOk = null;
    if ($('grandezza')) $('grandezza').value = stato.col;
    L.sporca();
  }
  var BOT = L.righeBottoni([
    [['gp', 'Scala a poppa', function () { guarda('poppa'); }], ['gc', 'Al centro', function () { guarda('centro'); }], ['gf', 'Scala a prua', function () { guarda('prua'); }]],
    [['gi', 'Nave intera', function () { guarda('intera'); }], ['gl', 'Di fianco', function () { guarda('fianco'); }], ['ml', 'Mostra letture', mostraLetture, '#1d4f8a']],
    [['d-', 'Δ −500 t', function () { setDelta(stato.delta - 500); }], ['d+', 'Δ +500 t', function () { setDelta(stato.delta + 500); }]],
    [['x-', 'Carico verso poppa', function () { setXG(stato.XG - 0.5); }], ['x+', 'Carico verso prua', function () { setXG(stato.XG + 0.5); }]],
    [['c-', '◀ Grandezza', function () { cambiaColonna(-1); }], ['c+', 'Grandezza ▶', function () { cambiaColonna(1); }], ['nc', 'Nuova condizione', nuovaCondizione, '#5a3a1d']],
    [['esci', 'Esci dal visore', function () { L.esci(); }, '#7a2330']]
  ], 590);
  function disegnaComandi(p) {
    var x = p.x, d = descrivi();
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 46px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Curve idrostatiche', 40, 72);
    x.strokeStyle = d.c; x.lineWidth = 4; L.rr(x, 40, 96, 920, 62, 14); x.stroke();
    x.fillStyle = d.c; x.font = '700 32px Atkinson, sans-serif'; x.textBaseline = 'middle';
    x.fillText(d.t, 60, 128);
    x.fillStyle = '#b8c7d4'; x.font = '27px Atkinson, sans-serif';
    L.righeTesto(x, d.frase, 920).slice(0, 3).forEach(function (r, i) { x.fillText(r, 40, 192 + i * 32); });
    var v = [['Δ', mig(stato.delta) + ' t'], ['XG', f(stato.XG, 2) + ' m'],
      ['TA', stato.TA !== null ? f(stato.TA, 2) + ' m' : '?'], ['TF', stato.TF !== null ? f(stato.TF, 2) + ' m' : '?'],
      ['Tm', Tm() !== null ? fT(Tm()) + ' m' : '?'], ['Grandezza', colonna(stato.col).nome]];
    v.forEach(function (q, i) {
      var cx = 40 + (i % 2) * 470, cy = 318 + Math.floor(i / 2) * 44;
      x.font = '27px Atkinson, sans-serif'; x.fillStyle = '#93a7ba'; x.fillText(q[0], cx, cy);
      x.font = '700 30px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; x.fillText(q[1], cx + 170, cy);
    });
    x.font = '24px Atkinson, sans-serif'; x.fillStyle = '#93a7ba';
    x.fillText('Nel visore «Mostra letture» dà TA e TF: prova prima a leggerle sulle scale.', 40, 560);
    L.disegnaBottoni(p);
    p.tex.needsUpdate = true;
  }
  function disegnaGrafico(p) {
    var x = p.x, W = p.canvas.width, H = p.canvas.height, tm = Tm(), c = colonna(stato.col);
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 40px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Tavola delle carene dritte · ' + c.nome, 34, 62);
    x.font = '27px Atkinson, sans-serif';
    if (tm === null || tm < T0 || tm >= T1) {
      x.fillStyle = '#93a7ba'; x.fillText('Leggi i pescaggi per trovare Tm.', 34, 110);
      disegnaCurveSu(x, 24, 140, W - 48, H - 164, 2.2);
    } else {
      var ip = interpola(tm, stato.col), u = ' ' + c.unita, y = 108;
      [['T = ' + f(ip.a.T, 2) + ' m  →  ' + fv(c, ip.a[c.k]) + u, '#cfe0ef'],
        ['T = ' + f(ip.b.T, 2) + ' m  →  ' + fv(c, ip.b[c.k]) + u, '#cfe0ef'],
        ['20 passi: ' + f(ip.diff, c.dec) + u + '   ·   1 passo: ' + f(ip.unit, c.dec + 2) + u, '#b8c7d4'],
        ['Tm = ' + fT(tm) + ' m  →  ' + f(ip.cm, ip.cm % 1 ? 1 : 0) + ' cm  →  ' + f(ip.tot, c.dec + 1) + u, '#b8c7d4'],
        [c.nome + ' = ' + fv(c, arrot(ip.ris, c.dec)) + u, '#34c77b']].forEach(function (r) { x.fillStyle = r[1]; x.fillText(r[0], 34, y); y += 38; });
      disegnaCurveSu(x, 600, 90, W - 630, H - 114, 1.6);
    }
    p.tex.needsUpdate = true;
  }

  var HTML = [
    '<div class="stato" id="stato">—</div>',
    '<p class="frase" id="frase"></p>',
    '<h2>1 · Leggi i pescaggi</h2>',
    '<div class="griglia-btn">',
    '<button data-guarda="poppa">Scala a poppa</button><button data-guarda="centro">Al centro</button><button data-guarda="prua">Scala a prua</button>',
    '<button data-guarda="intera">Nave intera</button><button data-guarda="fianco">Di fianco</button><button id="b-mostra">Mostrami le letture</button>',
    '</div>',
    '<div class="letture"><label for="l-ta">TA</label><input id="l-ta" inputmode="decimal" placeholder="poppa, m"><label for="l-tf">TF</label><input id="l-tf" inputmode="decimal" placeholder="prua, m"></div>',
    '<div class="riga-btn"><button class="primario" id="b-controlla">Controlla le letture</button></div>',
    '<p class="esito" id="esito-letture"></p>',
    '<div class="riquadro" id="calcolo-tm"></div>',
    '<h2>2 · Cerca nella tavola delle carene dritte</h2>',
    '<p class="nota">Calcolata per la nave della vasca (L = 120 m), acqua di mare ρ = 1,025 t/m³. Passo della tavola: 20 cm.</p>',
    '<div class="tavola" id="tavola"></div>',
    '<h2>3 · Interpola</h2>',
    '<select id="grandezza" class="campo"></select>',
    '<div class="griglia-btn due" style="margin-top:8px"><button data-modo="mostra">Mostra i passaggi</button><button data-modo="prova">Prova tu</button></div>',
    '<ol class="passi" id="passi"></ol>',
    '<div class="risposta" id="risposta" hidden><input id="in-risposta" inputmode="decimal" placeholder="risultato"><button id="b-risposta">Controlla</button></div>',
    '<p class="nota" style="margin-top:2px"><span id="u-risposta"></span></p>',
    '<p class="esito" id="esito-risposta"></p>',
    '<h2>Curva della grandezza scelta</h2>',
    '<canvas id="curve-idro"></canvas>',
    '<p class="nota"><span class="chiave" style="color:var(--gz)"></span>curva della nave, con i punti delle righe della tavola · ',
    '<span class="chiave" style="color:var(--g)"></span>la retta dell\'interpolazione fra le due righe · <span class="chiave tratt" style="color:var(--acqua)"></span>Tm</p>',
    '<h2>Cambia la condizione di carico</h2>',
    '<div class="cursore"><label for="c-delta">Dislocamento Δ <output id="o-delta"></output></label>',
    '<input id="c-delta" type="range" min="6000" max="15000" step="10" value="12000"><small>caricando, la nave si immerge</small></div>',
    '<div class="cursore"><label for="c-xg">Baricentro longitudinale XG <output id="o-xg"></output></label>',
    '<input id="c-xg" type="range" min="52" max="60" step="0.05" value="55.7"><small>sposti il carico verso poppa o verso prua: cambia l\'assetto</small></div>',
    '<div class="riga-btn"><button id="b-nuova">Nuova condizione a caso</button></div>',
    '<details><summary>Come si calcola</summary>',
    '<p>La tavola non è copiata da un libro: il programma la calcola sulla forma dello scafo della vasca, divisa in 41 sezioni, a galleggiamento dritto (parallelo alla chiglia).</p>',
    '<ul>',
    '<li><span class="formula">Δ = ρ·V</span>, con V volume immerso e ρ = 1,025 t/m³.</li>',
    '<li><span class="formula">TPC = ρ·Aw/100</span>: tonnellate per immergere la nave di 1 cm (Aw = area del galleggiamento).</li>',
    '<li><span class="formula">MCTC = Δ·BML/(100·L)</span>: momento che cambia l\'assetto di 1 cm, con BML raggio metacentrico longitudinale e L = 120 m.</li>',
    '<li>XB e XCF: ascisse del centro di carena e del centro della figura di galleggiamento, misurate dalla perpendicolare addietro AP.</li>',
    '<li><span class="formula">KM = KB + BM</span> e <span class="formula">KML = KB + BML</span>.</li>',
    '<li>Le scale dei pescaggi sono vicino alle perpendicolari, una per lato: cifre alte 10 cm ogni 20 cm, con la «M» ai metri interi.</li>',
    '<li>Con Δ e XG il programma trova l\'immersione e l\'assetto per cui B sta sulla verticale di G.</li>',
    '</ul>',
    '<p>Perché nella tavola manca il baricentro? Perché nessuno sa dove sta prima che il comandante abbia finito di caricare la nave.</p>',
    '</details>'
  ].join('\n');

  var LEGENDA = [
    '<span style="--c:var(--g)">F centro del galleggiamento</span>',
    '<span style="--c:#4f86e8">B centro di carena</span>',
    '<span style="--c:#f4b63f80">figura di galleggiamento</span>',
    '<span style="--c:#cfe0ef">AP · FP perpendicolari</span>'
  ].join('');

  var GUIDA = [
    '<li><strong>Leggi i pescaggi:</strong> premi «Scala a poppa» e «Scala a prua». Le cifre sono alte 10 cm e stanno ogni 20 cm; ai metri interi c\'è la M (per esempio 7M). Il piede di ogni cifra segna il valore: stima i centimetri fra una cifra e l\'altra.</li>',
    '<li><strong>Calcola Tm:</strong> scrivi TA e TF e premi «Controlla». Tm = (TA + TF)/2.</li>',
    '<li><strong>Tavola e interpolazione:</strong> la tavola evidenzia le due righe che contengono Tm. Scegli la grandezza e segui i passi, oppure premi «Prova tu» e scrivi il risultato.</li>',
    '<li><strong>Cambia la nave:</strong> con Δ la nave si immerge, con XG cambia l\'assetto. «Nuova condizione a caso» ti dà una nave da leggere da capo.</li>',
    '<li><strong>Nel visore:</strong> pulsanti sul pannello di sinistra; levetta sinistra avanti/indietro per Δ e a destra/sinistra per spostare il carico.</li>'
  ].join('');

  var AR = [
    '<div class="ar-stato" id="ar-stato">—</div>',
    '<label>Δ <output id="ar-o-delta"></output><input id="ar-delta" type="range" min="6000" max="15000" step="10" value="12000"></label>',
    '<div class="ar-tasti"><button id="ar-nuova">Nuova</button><button id="ar-mostra">Letture</button><button id="ar-esci">Esci</button></div>'
  ].join('');

  L.registra({
    id: 'idrostatiche', lezione: '11', menu: 'Lezione 11 · Curve idrostatiche',
    titolo: 'Curve idrostatiche', sottotitolo: 'Leggi i pescaggi, trova Tm e interpola nella tavola delle carene dritte',
    html: HTML, legenda: LEGENDA, guida: GUIDA, arHtml: AR, largo: true,
    suggerimento: 'Trascina per girare intorno · rotella o due dita per avvicinarti alle scale',
    bottoni: BOT, vrComandi: disegnaComandi, vrGrafico: disegnaGrafico,
    viste: {
      fianco: { z: L.Z_INT, yaw: Math.PI / 2, pitch: 0.05, r: 9.6, t: new THREE.Vector3(0, L.ACQUA_Y + 0.25, L.Z_INT) },
      scala: { z: L.Z_INT, yaw: Math.PI / 2, pitch: 0.06, r: 0.42, t: new THREE.Vector3(0.75, L.ACQUA_Y, L.Z_INT) }
    },
    tocchi: 'tocca lo scafo per vedere da vicino la scala dei pescaggi più vicina', vistaIniziale: 'intera',
    avvia: function () {
      document.body.classList.add('largo');
      L.orbita.rMin = 0.12;
      L.pelo.material.opacity = 0.55; L.acqua.material.opacity = 0.42;
      preparaTavola();
      $('tavola').innerHTML = tabellaHTML();
      var sel = $('grandezza');
      COLONNE.forEach(function (c) { var o = document.createElement('option'); o.value = c.k; o.textContent = c.nome + ' · ' + c.lungo + ' (' + c.unita + ')'; sel.appendChild(o); });
      sel.value = stato.col;
      sel.addEventListener('change', function () { stato.col = sel.value; stato.provaOk = null; $('esito-risposta').textContent = ''; $('in-risposta').value = ''; L.sporca(); });
      document.querySelectorAll('[data-modo]').forEach(function (b) {
        b.addEventListener('click', function () {
          stato.prova = b.dataset.modo === 'prova'; stato.provaOk = null; $('esito-risposta').textContent = ''; $('in-risposta').value = '';
          document.querySelectorAll('[data-modo]').forEach(function (q) { q.classList.toggle('attivo', q === b); });
          L.sporca();
        });
      });
      document.querySelector('[data-modo="mostra"]').classList.add('attivo');
      document.querySelectorAll('[data-guarda]').forEach(function (b) { b.addEventListener('click', function () { guarda(b.dataset.guarda); }); });
      $('b-mostra').addEventListener('click', mostraLetture);
      $('b-controlla').addEventListener('click', controllaLetture);
      ['l-ta', 'l-tf'].forEach(function (id) { $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') controllaLetture(); }); });
      $('b-risposta').addEventListener('click', controllaRisposta);
      $('in-risposta').addEventListener('keydown', function (e) { if (e.key === 'Enter') controllaRisposta(); });
      $('c-delta').addEventListener('input', function () { setDelta(parseFloat($('c-delta').value)); });
      $('c-xg').addEventListener('input', function () { setXG(parseFloat($('c-xg').value)); });
      $('b-nuova').addEventListener('click', nuovaCondizione);
      $('ar-delta').addEventListener('input', function () { setDelta(parseFloat($('ar-delta').value)); });
      $('ar-nuova').addEventListener('click', nuovaCondizione);
      $('ar-mostra').addEventListener('click', mostraLetture);
      creaSegni();
      // un tocco sullo scafo porta davanti alla scala dei pescaggi più vicina (poppa, centro o prua)
      L.afferrabile([L.scafo], {
        inizio: function (h) {
          var X = L.scafo.worldToLocal(h.point.clone()).z / S + MEZZO, k = 'centro';
          Object.keys(SCALE).forEach(function (n) { if (Math.abs(SCALE[n].X - X) < Math.abs(SCALE[k].X - X)) k = n; });
          guarda(k);
        }
      });
      L.info(F3, 'F · centro del galleggiamento: la nave appoppa o apprua intorno a questo punto');
      L.info(B3, 'B · centro di carena: con la nave in equilibrio è sulla verticale di G');
      // condizione di partenza: Δ e XG dall'indirizzo, altrimenti a caso
      var d = numero(L.parametri.get('delta')), xg = numero(L.parametri.get('xg'));
      if (!isNaN(d)) { stato.delta = d; stato.XG = isNaN(xg) ? stato.XG : xg; ricalcola(true); } else nuovaCondizione();
    },
    vista: function (v) { if (v !== 'scala') tocco = null; },
    scena: aggiornaScena, dom: aggiornaDOM, passo: null,
    ar: function () {
      var d = descrivi();
      $('ar-stato').textContent = d.t; $('ar-stato').style.color = d.c;
      $('ar-o-delta').textContent = mig(stato.delta) + ' t';
      if (document.activeElement !== $('ar-delta')) $('ar-delta').value = stato.delta;
    },
    levette: function (mano, ax, ay, dt) {
      if (mano === 'left') {
        if (ay) setDelta(stato.delta - ay * 2000 * dt);
        if (ax) setXG(stato.XG + ax * 2 * dt);
      }
    },
    verifica: {
      letture: function (s) { return s.stato.lette; },
      interpola: function (s) { return s.stato.prova && s.stato.provaOk === true; },
      altra: function (s) { return s.stato.prova && s.stato.provaOk === true && s.stato.col !== 'delta'; }
    },
    stato: function () { return { stato: stato, eq: eq, tavola: tavola, letture: { TA: lettura('poppa'), TF: lettura('prua'), TM: lettura('centro') } }; }
  });
})();
