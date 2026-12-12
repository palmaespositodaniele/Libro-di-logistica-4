/* Modulo «Sforzi sulla nave» (lezione 5).
   La robustezza longitudinale calcolata sulla nave della vasca: curva dei pesi e curva delle spinte
   lungo la nave, carichi (peso − spinta), forze di taglio e momenti flettenti (slide 10–18).
   In acqua calma o su un'onda lunga quanto la nave, con la cresta o il cavo a centro nave (slide 19–20).
   Lo scafo si piega davvero (deformazione molto esagerata): inarcamento e insellamento, trazione e
   compressione del ponte (slide 15, 23). La torsione al mascone è solo illustrata (slide 7–9). */
(function () {
  'use strict';
  var L = Lab, F = L.F, NAVE = L.NAVE, mod = L.mod, S = L.S;
  var f = L.f, fs = L.fs, mig = L.mig, clamp = L.clamp, $ = L.$;
  var RHO = F.RHO, LUN = NAVE.L, MEZZO = LUN / 2, DX = 0.5, NX = Math.round(LUN / DX);

  /* ---------- i pesi (X dalla perpendicolare addietro, come nelle tavole) ---------- */
  var STIVE = [
    { nome: 'Stiva 4', x0: 17, x1: 35 }, { nome: 'Stiva 3', x0: 35, x1: 53 },
    { nome: 'Stiva 2', x0: 67, x1: 85 }, { nome: 'Stiva 1', x0: 85, x1: 103 }
  ];
  var FISSI = [   // nave vuota (lightship): 3600 t
    { nome: 'acciaio dello scafo', p: 2400, x0: 0, x1: LUN, forma: 'scafo' },
    { nome: 'apparato motore', p: 600, x0: 3, x1: 17 },
    { nome: 'sovrastrutture', p: 300, x0: 4, x1: 14 },
    { nome: 'timone, elica, tonneggio di poppa', p: 150, x0: 0, x1: 5 },
    { nome: 'ancore, catene, salpa-ancore', p: 150, x0: 108, x1: 118 }
  ];
  var ZAV = { doppioFondo: 350, piccoProra: 150, piccoPoppa: 100 };
  var stato = { carico: [2000, 2000, 2000, 2000], combustibile: 300, zavorra: false, picchi: false, onda: 'calma', H: 6, cresta: MEZZO, esag: 1, torsione: false, t: 0, vel: 8 };

  function formaScafo(X) {     // acciaio più fitto al centro, meno alle estremità
    var u = X / LUN;
    return u < 0.3 ? 0.7 + u / 0.3 * 0.45 : u > 0.7 ? 0.7 + (1 - u) / 0.3 * 0.45 : 1.15;
  }
  var NORMA = (function () { var s = 0; for (var i = 0; i <= NX; i++) s += (i === 0 || i === NX ? 0.5 : 1) * formaScafo(i * DX) * DX; return s; })();
  function voci() {
    var l = FISSI.slice();
    STIVE.forEach(function (s, i) { if (stato.carico[i] > 0) l.push({ nome: s.nome + ', carico', p: stato.carico[i], x0: s.x0, x1: s.x1 }); });
    if (stato.combustibile > 0) l.push({ nome: 'cisterne centrali (combustibile)', p: stato.combustibile, x0: 53, x1: 67 });
    if (stato.zavorra) STIVE.forEach(function (s) { l.push({ nome: 'zavorra, doppio fondo ' + s.nome.toLowerCase(), p: ZAV.doppioFondo, x0: s.x0, x1: s.x1 }); });
    if (stato.picchi) { l.push({ nome: 'zavorra, picco di prora', p: ZAV.piccoProra, x0: 110, x1: 120 }); l.push({ nome: 'zavorra, picco di poppa', p: ZAV.piccoPoppa, x0: 0, x1: 4 }); }
    return l;
  }
  function curvaPesi(l) {          // t/m su griglia di 0,5 m
    var w = new Float64Array(NX + 1);
    l.forEach(function (v) {
      for (var i = 0; i <= NX; i++) {
        var X = i * DX;
        if (v.forma === 'scafo') w[i] += v.p * formaScafo(X) / NORMA;
        else if (X > v.x0 + 1e-9 && X < v.x1 - 1e-9) w[i] += v.p / (v.x1 - v.x0);
        else if (Math.abs(X - v.x0) < 1e-9 || Math.abs(X - v.x1) < 1e-9) w[i] += 0.5 * v.p / (v.x1 - v.x0) * ((X < 1e-9 || X > LUN - 1e-9) ? 2 : 1);   // agli estremi del peso metà valore (alle estremità della nave la regola dei trapezi dimezza già)
      }
    });
    return w;
  }

  /* ---------- onda e spinta ---------- */
  function eta(X) {
    if (stato.onda === 'calma') return 0;
    return stato.H / 2 * Math.cos(2 * Math.PI * (X - stato.cresta) / LUN);
  }
  function carena(Tc, t, conAree) {
    var V = 0, Mx = 0, aree = conAree ? [] : null;
    for (var i = 0; i < mod.st.length; i++) {
      var X = mod.Xst(i), h = Tc + (X - MEZZO) / LUN * t + eta(X), A = F.sotto(mod.st[i].poly, h).A, pe = mod.st[i].peso;
      V += pe * A; Mx += pe * A * X;
      if (aree) aree.push(A);
    }
    return { V: V, XB: V > 0 ? Mx / V : MEZZO, aree: aree };
  }
  var ultimo = null;
  function equilibrio(W, XG) {
    var V = W / RHO, Tc = ultimo ? ultimo.Tc : mod.immersione(W), t = ultimo ? ultimo.t : 0;
    for (var it = 0; it < 30; it++) {
      var c = carena(Tc, t), e1 = c.V - V, e2 = c.XB - XG;
      if (Math.abs(e1) < 1e-6 * V && Math.abs(e2) < 1e-5) break;
      var a = carena(Tc + 1e-3, t), b = carena(Tc, t + 1e-3);
      var j11 = (a.V - c.V) / 1e-3, j12 = (b.V - c.V) / 1e-3, j21 = (a.XB - c.XB) / 1e-3, j22 = (b.XB - c.XB) / 1e-3, det = j11 * j22 - j12 * j21;
      if (Math.abs(det) < 1e-12) break;
      Tc -= clamp((e1 * j22 - e2 * j12) / det, -1, 1); t -= clamp((j11 * e2 - j21 * e1) / det, -2, 2);
    }
    ultimo = { Tc: Tc, t: t };
    return { Tc: Tc, t: t, TA: Tc - t / 2, TF: Tc + t / 2, aree: carena(Tc, t, true).aree };
  }

  /* ---------- carichi, taglio, momento ---------- */
  var calc = null;
  function ricalcola() {
    var l = voci(), w = curvaPesi(l), W = 0, MG = 0;
    for (var i = 0; i <= NX; i++) { var k = (i === 0 || i === NX ? 0.5 : 1) * DX; W += w[i] * k; MG += w[i] * k * i * DX; }
    var XG = MG / W, eq = equilibrio(W, XG);
    // spinta per metro: ρ·A alle stazioni, interpolata sulla griglia
    var b = new Float64Array(NX + 1), ns = mod.st.length, passoSt = LUN / (ns - 1);
    for (i = 0; i <= NX; i++) {
      var u = i * DX / passoSt, j = Math.min(ns - 2, Math.floor(u)), s = u - j;
      b[i] = RHO * (eq.aree[j] + (eq.aree[j + 1] - eq.aree[j]) * s);
    }
    // la spinta integrata con la griglia va riportata esattamente al peso (Δ = W)
    var B = 0; for (i = 0; i <= NX; i++) B += (i === 0 || i === NX ? 0.5 : 1) * DX * b[i];
    for (i = 0; i <= NX; i++) b[i] *= W / B;
    var q = new Float64Array(NX + 1), V = new Float64Array(NX + 1), M = new Float64Array(NX + 1);
    for (i = 0; i <= NX; i++) q[i] = w[i] - b[i];
    for (i = 1; i <= NX; i++) V[i] = V[i - 1] + 0.5 * (q[i - 1] + q[i]) * DX;
    // chiusura: alle estremità taglio e momento devono essere nulli (piccolo errore numerico, ripartito lungo la nave)
    var Vf = V[NX]; for (i = 0; i <= NX; i++) V[i] -= Vf * i / NX;
    for (i = 1; i <= NX; i++) M[i] = M[i - 1] + 0.5 * (V[i - 1] + V[i]) * DX;
    var Mf = M[NX]; for (i = 0; i <= NX; i++) M[i] -= Mf * i / NX;
    var Vmax = 0, iV = 0, Mmax = 0, iM = 0, Mpos = 0, Mneg = 0;
    for (i = 0; i <= NX; i++) {
      if (Math.abs(V[i]) > Math.abs(Vmax)) { Vmax = V[i]; iV = i; }
      if (Math.abs(M[i]) > Math.abs(Mmax)) { Mmax = M[i]; iM = i; }
      Mpos = Math.max(Mpos, M[i]); Mneg = Math.min(Mneg, M[i]);
    }
    // deformata: y'' = −M (M > 0 inarcamento: centro in su), poi estremità a zero
    var yp = new Float64Array(NX + 1), y = new Float64Array(NX + 1);
    for (i = 1; i <= NX; i++) yp[i] = yp[i - 1] - 0.5 * (M[i - 1] + M[i]) * DX;
    for (i = 1; i <= NX; i++) y[i] = y[i - 1] + 0.5 * (yp[i - 1] + yp[i]) * DX;
    var yf = y[NX], ymax = 0;
    for (i = 0; i <= NX; i++) { y[i] -= yf * i / NX; ymax = Math.max(ymax, Math.abs(y[i])); }
    calc = { voci: l, w: w, b: b, q: q, V: V, M: M, y: y, ymax: ymax, W: W, XG: XG, eq: eq, Vmax: Vmax, XV: iV * DX, Mmax: Mmax, XM: iM * DX, Mpos: Mpos, Mneg: Mneg };
    L.sporca();
  }

  /* ---------- 3D: scafo che si piega, onda, ponte in trazione/compressione ---------- */
  var nave = L.nave, scafo = L.scafo, deformabili = [], onda, nastro, etStive = [];
  function preparaDeformazione() {
    [L.poppa, L.prua].forEach(function (g) {
      g.children.forEach(function (o) {
        if (!o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
        var p = o.geometry.attributes.position;
        if (p.count > 40) deformabili.push({ o: o, tipo: 'vertici', orig: Float32Array.from(p.array) });
        else deformabili.push({ o: o, tipo: 'rigido', y0: o.position.y, x0: o.position.x, z: o.position.z, r0: o.rotation.z });
      });
    });
  }
  function spostamento(zs) {      // zs in unità di scena (scafo); restituisce lo spostamento verticale in unità di scena
    if (!calc || calc.ymax < 1e-9) return 0;
    var X = clamp(zs / S + MEZZO, 0, LUN), u = X / DX, i = Math.min(NX - 1, Math.floor(u)), s = u - i;
    var y = calc.y[i] + (calc.y[i + 1] - calc.y[i]) * s;
    // ampiezza: 1 m ogni 100 000 t·m di momento massimo, per il fattore di esagerazione
    var amp = stato.esag * Math.max(Math.abs(calc.Mpos), Math.abs(calc.Mneg)) / 1e5;
    return y / calc.ymax * amp * S;
  }
  function torsione(zs) { return stato.torsione ? 0.07 * Math.sin(stato.t * 1.6) * clamp(zs / (MEZZO * S), -1, 1) : 0; }
  function deforma() {
    var yc = 6 * S;
    deformabili.forEach(function (d) {
      var o = d.o;
      if (d.tipo === 'vertici') {
        var p = o.geometry.attributes.position, a = p.array, or = d.orig, dz = o.position.z;
        for (var k = 0; k < a.length; k += 3) {
          var x = or[k], y = or[k + 1], z = or[k + 2] + dz, dy = spostamento(z), ang = torsione(z);
          if (ang) { var c = Math.cos(ang), s = Math.sin(ang), yy = y - yc; x = or[k] * c - yy * s; y = yc + or[k] * s + yy * c; }
          a[k] = x; a[k + 1] = y + dy;
        }
        p.needsUpdate = true; o.geometry.computeBoundingSphere();
      } else {
        var ang2 = torsione(d.z), dy2 = spostamento(d.z);
        o.position.y = d.y0 + dy2; o.position.x = d.x0;
        if (ang2) { var c2 = Math.cos(ang2), s2 = Math.sin(ang2), yy2 = d.y0 - yc; o.position.x = d.x0 * c2 - yy2 * s2; o.position.y = yc + d.x0 * s2 + yy2 * c2 + dy2; }
        o.rotation.z = d.r0 + ang2;
      }
    });
  }
  function creaSegni() {
    preparaDeformazione();
    // onda: una striscia d'acqua lungo la nave
    var g = new THREE.PlaneGeometry(2.6, (LUN + 40) * S, 1, 200); g.rotateX(-Math.PI / 2);
    onda = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2e8fca, transparent: true, opacity: 0.7, roughness: 0.25, side: THREE.DoubleSide, depthWrite: false }));
    onda.renderOrder = 2; nave.add(onda);
    // nastro sul ponte: rosso trazione, blu compressione
    var n = 160, pos = [], col = [], idx = [];
    for (var i = 0; i <= n; i++) {
      var z = (-MEZZO + 2 + (LUN - 4) * i / n), D = L.quotaPonte(z) + 0.15;
      pos.push(-2.2 * S, D * S, z * S, 2.2 * S, D * S, z * S); col.push(1, 1, 1, 1, 1, 1);
      if (i < n) { var a = 2 * i; idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); }
    }
    var gn = new THREE.BufferGeometry();
    gn.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gn.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); gn.setIndex(idx);
    nastro = new THREE.Mesh(gn, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
    L.poppa.add(nastro);
    deformabili.push({ o: nastro, tipo: 'vertici', orig: Float32Array.from(gn.attributes.position.array) });
    STIVE.forEach(function (s) { var e = L.etichetta(s.nome, '#f4b63f', scafo, 0.05); e.userData.z = ((s.x0 + s.x1) / 2 - MEZZO); etStive.push(e); });
  }
  function aggiornaScena() {
    var c = calc, eq = c.eq;
    L.assetto.position.set(0, -eq.Tc * S, 0); L.assetto.rotation.set(Math.atan(eq.t / LUN), 0, 0);
    scafo.position.set(0, 0, 0); scafo.rotation.set(0, 0, 0);
    deforma();
    // onda
    var p = onda.geometry.attributes.position;
    for (var k = 0; k < p.count; k++) p.setY(k, eta(p.getZ(k) / S + MEZZO) * S);
    p.needsUpdate = true; onda.geometry.computeVertexNormals();
    onda.visible = stato.onda !== 'calma';
    L.pelo.material.opacity = stato.onda !== 'calma' ? 0.12 : 0.55;
    // colori del nastro: M > 0 (inarcamento) ponte in trazione = rosso; M < 0 ponte compresso = blu
    var cl = nastro.geometry.attributes.color, np = cl.count / 2, Mref = Math.max(1, Math.abs(c.Mpos), Math.abs(c.Mneg));
    for (var i = 0; i < np; i++) {
      var X = 2 + (LUN - 4) * i / (np - 1), m = c.M[Math.round(X / DX)] / Mref, r, gg, bb;
      if (m >= 0) { r = 1; gg = 1 - 0.75 * m; bb = 1 - 0.8 * m; } else { r = 1 + 0.8 * m; gg = 1 + 0.45 * m; bb = 1; }
      cl.setXYZ(2 * i, r, gg, bb); cl.setXYZ(2 * i + 1, r, gg, bb);
    }
    cl.needsUpdate = true;
    etStive.forEach(function (e, i) { e.cambia(STIVE[i].nome + ': ' + mig(stato.carico[i]) + ' t'); e.position.set(0, (L.quotaPonte(e.userData.z) + 6) * S + spostamento(e.userData.z * S), e.userData.z * S); });
  }

  /* ---------- parole ---------- */
  function descrivi() {
    var c = calc, hog = c.Mpos >= -c.Mneg, M = hog ? c.Mpos : c.Mneg;
    var nome = hog ? 'INARCAMENTO (HOGGING)' : 'INSELLAMENTO (SAGGING)';
    var r = { t: nome + ' · ' + mig(Math.abs(M)) + ' t·m', c: hog ? '#f08a5d' : '#7cc4f0' };
    var dove = 'a ' + f(c.XM, 1) + ' m dalla perpendicolare addietro';
    r.frase = (hog ? 'Estremità che tendono in basso, centro che sale: il ponte è in trazione, il fondo in compressione. ' : 'Centro che tende in basso, estremità che salgono: il ponte è compresso, il fondo in trazione. ') +
      'Momento massimo ' + dove + ', dove il taglio è nullo; taglio massimo ' + mig(Math.abs(c.Vmax)) + ' t a ' + f(c.XV, 1) + ' m, dove il carico cambia segno.';
    if (Math.abs(c.Mpos) > 0.25 * Math.abs(M) && Math.abs(c.Mneg) > 0.25 * Math.abs(M)) r.frase += ' Lungo la nave il momento cambia segno: zone inarcate e zone insellate si alternano.';
    return r;
  }

  /* ---------- grafici ---------- */
  function disegnaCurve(x, X0, Y0, W, H, k) {
    var c = calc;
    x.save(); x.translate(X0, Y0);
    x.fillStyle = '#0a1520'; L.rr(x, 0, 0, W, H, 10 * k); x.fill();
    var ml = 58 * k, mr = 12 * k, top = 10 * k, gap = 16 * k, hh = (H - top - 30 * k - 2 * gap) / 3, w = W - ml - mr;
    function X(v) { return ml + v / LUN * w; }
    function pannello(n, titolo, serie, colori, unita) {
      var y0 = top + n * (hh + gap), mx = 1e-9, mn = 0;
      serie.forEach(function (s) { for (var i = 0; i <= NX; i++) { mx = Math.max(mx, s[i]); mn = Math.min(mn, s[i]); } });
      if (n === 0) mn = 0;
      var span = mx - mn || 1; mx += span * 0.08; mn -= n === 0 ? 0 : span * 0.08;
      function Y(v) { return y0 + (mx - v) / (mx - mn) * hh; }
      // paratie delle stive
      x.strokeStyle = 'rgba(244,182,63,0.18)'; x.lineWidth = k;
      STIVE.forEach(function (s) { [s.x0, s.x1].forEach(function (v) { x.beginPath(); x.moveTo(X(v), y0); x.lineTo(X(v), y0 + hh); x.stroke(); }); });
      x.strokeStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.moveTo(ml, Y(0)); x.lineTo(ml + w, Y(0)); x.stroke();
      serie.forEach(function (s, j) {
        x.strokeStyle = colori[j]; x.lineWidth = 2.2 * k; x.beginPath();
        for (var i = 0; i <= NX; i++) { if (i === 0) x.moveTo(X(i * DX), Y(s[i])); else x.lineTo(X(i * DX), Y(s[i])); }
        x.stroke();
      });
      x.fillStyle = '#cfe0ef'; x.font = '700 ' + (11.5 * k) + 'px Atkinson, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'top';
      x.fillText(titolo, ml + 4 * k, y0 + 2 * k);
      x.fillStyle = '#93a7ba'; x.font = (10.5 * k) + 'px Atkinson, sans-serif'; x.textAlign = 'right'; x.textBaseline = 'middle';
      x.fillText(mig(mx), ml - 4 * k, Y(mx) + 6 * k); x.fillText('0', ml - 4 * k, Y(0)); if (mn < 0) x.fillText(mig(mn), ml - 4 * k, Y(mn) - 6 * k);
      x.save(); x.translate(10 * k, y0 + hh / 2); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.fillText(unita, 0, 0); x.restore();
      return Y;
    }
    pannello(0, 'pesi (arancio) e spinte (blu)', [c.w, c.b], ['#f08a3d', '#38a8e0'], 't/m');
    var Yv = pannello(1, 'forza di taglio', [c.V], ['#5fe0a0'], 't');
    var Ym = pannello(2, 'momento flettente (+ inarcamento, − insellamento)', [c.M], ['#b98cf5'], 't·m');
    x.fillStyle = '#fff';
    x.beginPath(); x.arc(X(c.XV), Yv(c.Vmax), 4 * k, 0, 7); x.fill();
    x.beginPath(); x.arc(X(c.XM), Ym(c.Mmax), 4 * k, 0, 7); x.fill();
    x.fillStyle = '#93a7ba'; x.font = (10.5 * k) + 'px Atkinson, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'top';
    [0, 20, 40, 60, 80, 100, 120].forEach(function (v) { x.fillText(v, X(v), H - 26 * k); });
    x.fillText('X dalla perpendicolare addietro (m) · poppa a sinistra', ml + w / 2, H - 14 * k);
    x.restore();
  }

  /* ---------- pannello ---------- */
  function aggiornaDOM() {
    var c = calc, d = descrivi(), st = $('stato');
    st.textContent = d.t; st.style.color = d.c; $('frase').textContent = d.frase;
    $('v-w').textContent = mig(c.W) + ' t'; $('v-ta').textContent = f(c.eq.TA, 2) + ' m'; $('v-tf').textContent = f(c.eq.TF, 2) + ' m';
    $('v-v').textContent = mig(Math.abs(c.Vmax)) + ' t'; $('v-mp').textContent = mig(c.Mpos) + ' t·m'; $('v-mn').textContent = mig(-c.Mneg) + ' t·m';
    STIVE.forEach(function (s, i) {
      $('o-s' + i).textContent = mig(stato.carico[i]) + ' t';
      if (document.activeElement !== $('c-s' + i)) $('c-s' + i).value = stato.carico[i];
    });
    $('o-comb').textContent = mig(stato.combustibile) + ' t'; if (document.activeElement !== $('c-comb')) $('c-comb').value = stato.combustibile;
    $('o-h').textContent = f(stato.H, 1) + ' m'; $('o-es').textContent = '×' + f(stato.esag, 1);
    $('b-zav').classList.toggle('attivo', stato.zavorra); $('b-picchi').classList.toggle('attivo', stato.picchi);
    $('b-tors').classList.toggle('attivo', stato.torsione);
    document.querySelectorAll('[data-onda]').forEach(function (b) { b.classList.toggle('attivo', b.dataset.onda === stato.onda); });
    $('pesi').innerHTML = c.voci.map(function (v) { return v.nome + ': ' + mig(v.p) + ' t'; }).join(' · ') + '<br>Totale Δ = <strong>' + mig(c.W) + ' t</strong>, XG = ' + f(c.XG, 2) + ' m';
    var t = preparaTela('curve-sforzi'); if (t) disegnaCurve(t.x, 0, 0, t.W, t.H, 1);
  }
  function preparaTela(id) {
    var tela = $(id), dpr = Math.min(window.devicePixelRatio || 1, 2), W = tela.clientWidth, H = tela.clientHeight;
    if (!W) return null;
    if (tela.width !== Math.round(W * dpr)) { tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr); }
    var x = tela.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    return { x: x, W: W, H: H };
  }

  /* ---------- comandi ---------- */
  var PRESET = {
    vuota: { carico: [0, 0, 0, 0], combustibile: 0, zavorra: false, picchi: false },
    zavorra: { carico: [0, 0, 0, 0], combustibile: 300, zavorra: true, picchi: true },
    omogeneo: { carico: [2000, 2000, 2000, 2000], combustibile: 300, zavorra: false, picchi: false },
    alterne: { carico: [2500, 0, 2500, 0], combustibile: 300, zavorra: false, picchi: false },
    centro: { carico: [0, 2500, 2500, 0], combustibile: 300, zavorra: false, picchi: false }
  };
  function preset(n) { var p = PRESET[n]; stato.carico = p.carico.slice(); stato.combustibile = p.combustibile; stato.zavorra = p.zavorra; stato.picchi = p.picchi; ultimo = null; ricalcola(); }
  function setOnda(n) {
    stato.onda = n;
    if (n === 'cresta') stato.cresta = MEZZO;
    if (n === 'cavo') stato.cresta = MEZZO + LUN / 2;
    ultimo = null; ricalcola();
  }
  function passo(dt) {
    if (stato.torsione) { stato.t += dt; L.sporca(); }
    if (stato.onda === 'passa') { stato.cresta = (stato.cresta + stato.vel * dt) % (2 * LUN); ricalcola(); }
  }
  var BOT = L.righeBottoni([
    [['pv', 'Nave vuota', function () { preset('vuota'); }], ['pz', 'In zavorra', function () { preset('zavorra'); }], ['po', 'Carico omogeneo', function () { preset('omogeneo'); }]],
    [['pa', 'Stive alterne', function () { preset('alterne'); }], ['pc', 'Carico al centro', function () { preset('centro'); }]],
    [['oc', 'Acqua calma', function () { setOnda('calma'); }], ['or', 'Cresta al centro', function () { setOnda('cresta'); }], ['ov', 'Cavo al centro', function () { setOnda('cavo'); }]],
    [['op', 'Onda che passa', function () { setOnda('passa'); }], ['to', function () { return stato.torsione ? 'Ferma la torsione' : 'Mare al mascone'; }, function () { stato.torsione = !stato.torsione; stato.t = 0; L.sporca(); }]],
    [['e-', 'Deformazione −', function () { stato.esag = Math.max(0, Math.round((stato.esag / 1.5) * 10) / 10); L.sporca(); }], ['e+', function () { return 'Deformazione + (×' + f(stato.esag, 1) + ')'; }, function () { stato.esag = Math.min(40, Math.round(Math.max(1, stato.esag * 1.5) * 10) / 10); L.sporca(); }], ['esci', 'Esci dal visore', function () { L.esci(); }, '#7a2330']]
  ], 640);
  function disegnaComandi(p) {
    var x = p.x, c = calc, d = descrivi();
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 46px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Sforzi sulla nave', 40, 72);
    x.strokeStyle = d.c; x.lineWidth = 4; L.rr(x, 40, 96, 920, 62, 14); x.stroke();
    x.fillStyle = d.c; x.font = '700 28px Atkinson, sans-serif'; x.textBaseline = 'middle'; x.fillText(d.t, 60, 128);
    x.fillStyle = '#b8c7d4'; x.font = '25px Atkinson, sans-serif';
    L.righeTesto(x, d.frase, 920).slice(0, 4).forEach(function (r, i) { x.fillText(r, 40, 188 + i * 30); });
    var v = [['Δ', mig(c.W) + ' t'], ['TA / TF', f(c.eq.TA, 2) + ' / ' + f(c.eq.TF, 2)], ['Taglio max', mig(Math.abs(c.Vmax)) + ' t'], ['Onda', stato.onda === 'calma' ? 'calma' : f(stato.H, 1) + ' m'],
      ['M inarc.', mig(c.Mpos) + ' t·m'], ['M insell.', mig(-c.Mneg) + ' t·m']];
    v.forEach(function (q, i) {
      var cx = 40 + (i % 2) * 470, cy = 340 + Math.floor(i / 2) * 44;
      x.font = '27px Atkinson, sans-serif'; x.fillStyle = '#93a7ba'; x.fillText(q[0], cx, cy);
      x.font = '700 29px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; x.fillText(q[1], cx + 170, cy);
    });
    L.disegnaBottoni(p);
    p.tex.needsUpdate = true;
  }
  function disegnaGrafico(p) {
    var x = p.x, W = p.canvas.width, H = p.canvas.height;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 40px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Carichi, taglio e momento flettente', 34, 62);
    disegnaCurve(x, 24, 84, W - 48, H - 108, 2.3);
    p.tex.needsUpdate = true;
  }

  var HTML = [
    '<div class="stato" id="stato">—</div>',
    '<p class="frase" id="frase"></p>',
    '<dl class="valori">',
    '<div><dt>Δ</dt><dd id="v-w"></dd></div><div><dt>TA poppa</dt><dd id="v-ta"></dd></div><div><dt>TF prua</dt><dd id="v-tf"></dd></div>',
    '<div><dt>Taglio max</dt><dd id="v-v" style="color:#5fe0a0"></dd></div><div><dt>M inarcamento</dt><dd id="v-mp" style="color:#f08a5d"></dd></div><div><dt>M insellamento</dt><dd id="v-mn" style="color:#7cc4f0"></dd></div>',
    '</dl>',
    '<canvas id="curve-sforzi"></canvas>',
    '<p class="nota">Il taglio è l\'integrale dei carichi (peso − spinta) da poppa; il momento è l\'integrale del taglio. Il taglio è massimo dove il carico cambia segno, il momento dove il taglio si annulla (slide 18).</p>',
    '<h2>Condizioni di carico</h2>',
    '<div class="griglia-btn"><button data-preset="vuota">Nave vuota</button><button data-preset="zavorra">In zavorra</button><button data-preset="omogeneo">Carico omogeneo</button></div>',
    '<div class="griglia-btn due" style="margin-top:6px"><button data-preset="alterne">Stive alterne</button><button data-preset="centro">Carico al centro</button></div>',
    STIVE.map(function (s, i) { return '<div class="cursore"><label for="c-s' + i + '">' + s.nome + ' <output id="o-s' + i + '"></output></label><input id="c-s' + i + '" type="range" min="0" max="2500" step="50" value="2000"></div>'; }).slice().reverse().join(''),
    '<div class="cursore"><label for="c-comb">Cisterne centrali (combustibile) <output id="o-comb"></output></label><input id="c-comb" type="range" min="0" max="400" step="10" value="300"></div>',
    '<div class="riga-btn"><button id="b-zav">Zavorra nei doppi fondi (4 × 350 t)</button><button id="b-picchi">Zavorra nei picchi</button></div>',
    '<div class="riquadro" id="pesi"></div>',
    '<h2>In mare (seagoing condition)</h2>',
    '<div class="riga-btn"><button data-onda="calma">Acqua calma</button><button data-onda="cresta">Cresta al centro</button><button data-onda="cavo">Cavo al centro</button><button data-onda="passa">Onda che passa</button></div>',
    '<div class="cursore"><label for="c-h">Altezza dell\'onda (lunga quanto la nave) <output id="o-h"></output></label><input id="c-h" type="range" min="1" max="10" step="0.5" value="6"></div>',
    '<h2>La nave che si piega</h2>',
    '<div class="cursore"><label for="c-es">Esagerazione della deformazione <output id="o-es"></output></label><input id="c-es" type="range" min="0" max="6" step="0.1" value="1"><small>la deformazione vera è di pochi centimetri: qui è ingrandita moltissimo (nella casella fino a ×40). Sul ponte: rosso = trazione, blu = compressione</small></div>',
    '<div class="riga-btn"><button id="b-tors">Mare al mascone: torsione</button></div>',
    '<p class="nota">La torsione è solo un\'animazione esagerata, per vedere come si storce lo scafo: non è calcolata (slide 7–9).</p>',
    '<p class="nota">La torsione è solo illustrata: le sezioni ruotano in versi opposti. Conta sulle navi con grandi boccaporte (portarinfuse, portacontenitori); la calcolano i load master (slide 7–9).</p>',
    '<details><summary>Come si calcola</summary><ul>',
    '<li>Pesi: nave vuota 3600 t (acciaio distribuito, più fitto al centro; apparato motore, sovrastrutture e attrezzature di poppa; ancore e catene a prua), più carico, combustibile e zavorra, ciascuno sulla sua lunghezza.</li>',
    '<li>Spinte: ρ × area immersa di ogni sezione, con immersione e assetto di equilibrio (peso = spinta, B sulla verticale di G). Con l\'onda, ogni sezione è immersa fino alla superficie dell\'onda.</li>',
    '<li>Carico <span class="formula">q = peso − spinta</span>, taglio <span class="formula">V = ∫ q dx</span>, momento <span class="formula">M = ∫ V dx</span>.</li>',
    '</ul><p>Semplificazioni: onda a coseno lunga quanto la nave; deformata calcolata con rigidezza costante e mostrata ingrandita. I pesi della nave vuota sono stimati per una nave da carico di 120 m.</p></details>'
  ].join('\n');
  var LEGENDA = ['<span style="--c:#f0605d">ponte in trazione</span>', '<span style="--c:#5a7dff">ponte in compressione</span>', '<span style="--c:#2e8fca">onda</span>'].join('');
  var GUIDA = [
    '<li><strong>Scegli una condizione di carico:</strong> la nave vuota tende a inarcarsi (pesi alle estremità, spinta al centro); con le stive alterne il taglio e il momento cambiano segno più volte.</li>',
    '<li><strong>Leggi le curve:</strong> pesi e spinte, poi il taglio (integrale dei carichi) e il momento flettente (integrale del taglio).</li>',
    '<li><strong>In mare:</strong> la cresta a centro nave fa inarcare, il cavo fa insellare, quasi qualunque sia il carico. «Onda che passa» fa scorrere l\'onda lungo la nave.</li>',
    '<li><strong>Nel visore:</strong> pulsanti sul pannello di sinistra, curve su quello di destra.</li>'
  ].join('');

  L.registra({
    id: 'sforzi', lezione: '5', menu: 'Lezione 5 · Sforzi sulla nave',
    titolo: 'Sforzi sulla nave', sottotitolo: 'taglio, flessione, inarcamento e insellamento, onde',
    html: HTML, legenda: LEGENDA, guida: GUIDA, largo: true,
    bottoni: BOT, vrComandi: disegnaComandi, vrGrafico: disegnaGrafico, tocchi: 'tocca lo scafo per metterci sotto la cresta, trascina le etichette delle stive', vistaIniziale: 'fianco', oltre: { 'c-es': 40, 'c-s0': 8000, 'c-s1': 8000, 'c-s2': 8000, 'c-s3': 8000, 'c-s4': 8000, 'c-comb': 2000, 'c-h': 20 },
    viste: { fianco: { z: L.Z_INT, yaw: Math.PI / 2 - 0.25, pitch: 0.16, r: 11, t: new THREE.Vector3(0, L.ACQUA_Y + 0.4, L.Z_INT) } },
    avvia: function () {
      creaSegni();
      // un tocco sullo scafo mette la cresta dell'onda sotto quel punto; le etichette delle stive si trascinano (carico)
      L.afferrabile([L.scafo], {
        inizio: function (h) {
          var p = L.scafo.worldToLocal(h.point.clone()), X = clamp(p.z / S + MEZZO, 0, LUN);
          if (stato.onda !== 'cresta') setOnda('cresta');
          stato.cresta = X; ricalcola();
        }
      });
      etStive.forEach(function (e, i) {
        var p0 = 0;
        L.info(e, function () { return STIVE[i].nome + ': trascina in su o in giù per cambiare il carico'; }, L.trascina({
          perno: function () { return e.getWorldPosition(new THREE.Vector3()); },
          inizio: function () { p0 = stato.carico[i]; },
          muovi: function (d) { stato.carico[i] = Math.round(clamp(p0 + d.y * 300, 0, 8000) / 50) * 50; ricalcola(); }
        }));
      });
      STIVE.forEach(function (s, i) { $('c-s' + i).addEventListener('input', function () { stato.carico[i] = parseFloat($('c-s' + i).value); ricalcola(); }); });
      $('c-comb').addEventListener('input', function () { stato.combustibile = parseFloat($('c-comb').value); ricalcola(); });
      $('c-h').addEventListener('input', function () { stato.H = parseFloat($('c-h').value); ultimo = null; ricalcola(); });
      $('c-es').addEventListener('input', function () { stato.esag = parseFloat($('c-es').value); L.sporca(); });
      $('b-zav').addEventListener('click', function () { stato.zavorra = !stato.zavorra; ricalcola(); });
      $('b-picchi').addEventListener('click', function () { stato.picchi = !stato.picchi; ricalcola(); });
      $('b-tors').addEventListener('click', function () { stato.torsione = !stato.torsione; stato.t = 0; L.sporca(); });
      document.querySelectorAll('[data-preset]').forEach(function (b) { b.addEventListener('click', function () { preset(b.dataset.preset); }); });
      document.querySelectorAll('[data-onda]').forEach(function (b) { b.addEventListener('click', function () { setOnda(b.dataset.onda); }); });
      var p = L.parametri.get('c'); if (p && PRESET[p]) preset(p); else ricalcola();
    },
    scena: aggiornaScena, dom: aggiornaDOM, passo: passo,
    ar: function () { var d = descrivi(); var e = $('ar-stato'); if (e) { e.textContent = d.t; e.style.color = d.c; } },
    verifica: {
      cresta: function (s) { return s.stato.onda === 'cresta'; },
      cavo: function (s) { return s.stato.onda === 'cavo'; },
      passa: function (s) { return s.stato.onda === 'passa'; },
      torsione: function (s) { return s.stato.torsione; }
    },
    stato: function () { return { stato: stato, calc: calc }; }
  });
})();
