/* Modulo «Falla» (lezione 3).
   Una falla sul fianco di dritta di un compartimento: l'acqua entra con la portata P = k·S·√(2gh) (slide 5),
   riempie il locale secondo la permeabilità (slide 3–4) e la nave si immerge, cambia assetto e, se il locale
   non è simmetrico, sbanda (slide 6). Il pannello fa i conti con i due metodi delle slide: imbarco di un
   carico liquido con le reiterazioni (slide 12–21) e sottrazione di carena (slide 24–29). */
(function () {
  'use strict';
  var L = Lab, F = L.F, NAVE = L.NAVE, mod = L.mod, S = L.S;
  var f = L.f, fs = L.fs, mig = L.mig, clamp = L.clamp, $ = L.$;
  var RHO = F.RHO, G = F.G, LUN = NAVE.L, MEZZO = LUN / 2, R2D = 180 / Math.PI, D2R = Math.PI / 180;
  var DF = 1.5;   // altezza del doppio fondo (m)
  var PROF_VASCA = 1.6 * 12;   // profondità della vasca in metri di nave (1,6 m di plastico in scala 1:12)

  /* ---------- i compartimenti (z da centro nave, positivo verso prua) ---------- */
  var COMP = [
    { id: 's1', nome: 'Stiva 1 (prodiera)', z0: 25, z1: 43, x0: -99, mu: 0.95 },
    { id: 's2', nome: 'Stiva 2', z0: 7, z1: 25, x0: -99, mu: 0.95 },
    { id: 's3', nome: 'Stiva 3', z0: -25, z1: -7, x0: -99, mu: 0.95 },
    { id: 's4', nome: 'Stiva 4 (poppiera)', z0: -43, z1: -25, x0: -99, mu: 0.95 },
    { id: 'sm', nome: 'Sala macchine', z0: -57, z1: -43, x0: -99, mu: 0.85 },
    { id: 'cl', nome: 'Cisterna laterale di dritta', z0: -7, z1: 7, x0: 5, mu: 0.95 }
  ];
  // permeabilità standard: SOLAS cap. II-1, reg. 7-3 (slide 4)
  var PERM = [
    { t: 'Locali per provviste (stores)', v: 0.60 }, { t: 'Alloggi (accommodation)', v: 0.95 },
    { t: 'Macchine (machinery)', v: 0.85 }, { t: 'Locali vuoti (void spaces)', v: 0.95 },
    { t: 'Destinati a liquidi, pieni', v: 0 }, { t: 'Destinati a liquidi, vuoti', v: 0.95 }
  ];

  // taglio di un poligono con il semipiano x ≥ x0 (Sutherland–Hodgman)
  function tagliaX(poly, x0) {
    var out = [], n = poly.length;
    for (var i = 0; i < n; i++) {
      var a = poly[i], b = poly[(i + 1) % n], ia = a[0] >= x0, ib = b[0] >= x0;
      if (ia) out.push(a);
      if (ia !== ib) { var t = (x0 - a[0]) / (b[0] - a[0]); out.push([x0, a[1] + t * (b[1] - a[1])]); }
    }
    return out;
  }
  function tagliaY(poly, y0) {
    var out = [], n = poly.length;
    for (var i = 0; i < n; i++) {
      var a = poly[i], b = poly[(i + 1) % n], ia = a[1] >= y0, ib = b[1] >= y0;
      if (ia) out.push(a);
      if (ia !== ib) { var t = (y0 - a[1]) / (b[1] - a[1]); out.push([a[0] + t * (b[0] - a[0]), y0]); }
    }
    return out;
  }
  function sezioneComp(c, z) {
    var p = NAVE.param(z / MEZZO), poly = F.contorno(p, F.quote(p, 14, 4));
    if (c.x0 > -50) poly = tagliaX(poly, c.x0);
    return tagliaY(poly, DF);
  }
  // tavola del compartimento: per ogni livello y (ogni 5 cm) volume, baricentro, superficie libera
  function preparaComp(c) {
    var dz = 0.5, nz = Math.round((c.z1 - c.z0) / dz), sez = [];
    for (var k = 0; k <= nz; k++) { var z = c.z0 + k * dz; sez.push({ z: z, poly: sezioneComp(c, z), w: (k === 0 || k === nz ? 0.5 : 1) * dz }); }
    c.sez = sez; c.zc = (c.z0 + c.z1) / 2; c.lung = c.z1 - c.z0;
    var tab = [], ymax = 0;
    sez.forEach(function (s) { s.poly.forEach(function (q) { ymax = Math.max(ymax, q[1]); }); });
    c.ymax = ymax;
    for (var y = 0; y <= ymax + 0.051; y += 0.05) {
      var V = 0, Mx = 0, My = 0, Mz = 0, a = 0, Sx = 0;
      var strisce = [];
      sez.forEach(function (s) {
        var r = F.sotto(s.poly, y);
        V += s.w * r.A; Mx += s.w * r.A * r.cx; My += s.w * r.A * r.cy; Mz += s.w * r.A * s.z;
        // superficie libera: striscia larga r.larg, centrata dove taglia il livello
        var xa = Infinity, xb = -Infinity;
        r.poly.forEach(function (q) { if (Math.abs(q[1] - y) < 1e-9) { xa = Math.min(xa, q[0]); xb = Math.max(xb, q[0]); } });
        var lg = xb > xa ? xb - xa : 0, xm = lg > 0 ? (xa + xb) / 2 : 0;
        a += s.w * lg; Sx += s.w * lg * xm; strisce.push([s.w, lg, xm]);
      });
      var xs = a > 0 ? Sx / a : 0, i = 0;
      strisce.forEach(function (q) { i += q[0] * (q[1] * q[1] * q[1] / 12 + q[1] * (q[2] - xs) * (q[2] - xs)); });
      tab.push({ y: y, V: V, xc: V > 0 ? Mx / V : 0, yc: V > 0 ? My / V : DF, zc: V > 0 ? Mz / V : c.zc, a: a, xs: xs, i: i });
    }
    c.tab = tab;
  }
  function riga(c, y) {      // interpolazione nella tavola del compartimento
    var t = c.tab, n = t.length - 1, u = clamp(y / 0.05, 0, n), k = Math.min(n - 1, Math.floor(u)), s = u - k, A = t[k], B = t[k + 1], o = {};
    for (var q in A) o[q] = A[q] + (B[q] - A[q]) * s;
    o.y = clamp(y, 0, t[n].y);
    return o;
  }
  function livelloDaVolume(c, V) {      // V: volume geometrico occupato dall'acqua / μ
    var t = c.tab, n = t.length - 1;
    if (V <= 0) return 0;
    if (V >= t[n].V) return t[n].y;
    var lo = 0, hi = n;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (t[m].V < V) lo = m; else hi = m; }
    return t[lo].y + (V - t[lo].V) / Math.max(1e-9, t[hi].V - t[lo].V) * 0.05;
  }

  /* ---------- la nave integra ---------- */
  var NAVE0 = { delta: 10000, KG: 6.5, XG: null };
  var DMAX = 0;            // dislocamento con la nave immersa fino al ponte: oltre non galleggia
  var stato = {
    comp: 1, mu: 0.95, S: 0.30, k: 0.66, yFalla: 2.5,
    multi: false,          // una falla alla volta (false) o più locali insieme (true)
    falle: [false, true, false, false, false, false],   // i compartimenti con la falla (più di uno: falla lunga, collisione)
    V: [0, 0, 0, 0, 0, 0], collegati: [false, false, false, false, false, false],
    aperta: false, tempo: 0, veloce: 10, Vacqua: 0, storia: [], trasparente: true, finita: false,
    naufragio: null        // { tipo: 'affonda' | 'capovolge', t, phi0, psi0, T0 }
  };
  var eq = null, ultimo = null;
  function somma(a) { return a.reduce(function (s, v) { return s + v; }, 0); }

  /* ---------- equilibrio con l'acqua imbarcata (metodo per imbarco, tutti i locali insieme) ---------- */
  function equilibrio(V, collegati) {
    var D = NAVE0.delta, MX = D * NAVE0.XG, MZ = D * NAVE0.KG, MY = 0, FS = 0, liv = [], w = 0;
    COMP.forEach(function (c, i) {
      var v = V[i] || 0, mu = c.muA;
      if (v <= 0 || mu <= 0) { liv.push({ y: 0, r: null, w: 0 }); return; }
      var y = livelloDaVolume(c, v / mu), r = riga(c, y), wi = RHO * v;
      D += wi; w += wi; MX += wi * (r.zc + MEZZO); MZ += wi * r.yc; MY += wi * r.xc;
      // specchio liquido libero: ρ·μ·i/Δ′. Se il locale comunica col mare, quando la nave sbanda
      // l'acqua entra ed esce: i va preso rispetto all'asse di simmetria della nave (i proprio + a·d²)
      var pieno = y >= c.ymax - 0.01, iEff = r.i + (collegati[i] ? r.a * r.xs * r.xs : 0);
      if (!pieno) FS += RHO * mu * iEff;
      liv.push({ y: y, r: r, w: wi });
    });
    var XG = MX / D, KGs = MZ / D, fs = FS / D, TCG = MY / D, KG = KGs + fs, esito = null;
    if (D >= DMAX) esito = 'affonda';
    var a = mod.assetto(Math.min(D, DMAX * 0.999), XG), h = mod.idrostatiche(clamp(a.Tc, 0.5, mod.D - 0.01));
    var GM = h.KM - KG;
    // sbandamento: formula a murate verticali GZ = sinφ (GM + ½·BM·tan²φ) uguale a TCG·cosφ
    var phi = 0;
    function g(p) { return F.murate(p, GM, h.BM) - TCG * Math.cos(p); }
    if (TCG > 1e-6 || GM < 0) {
      var lo = 1e-4, hi = 60 * D2R;
      if (g(lo) < 0 && g(hi) > 0) { for (var it = 0; it < 40; it++) { var m = (lo + hi) / 2; if (g(m) < 0) lo = m; else hi = m; } phi = (lo + hi) / 2; }
      else if (g(hi) <= 0) { phi = 60 * D2R; esito = esito || 'capovolge'; }      // nessun equilibrio: la nave si rovescia
    }
    // bordo libero minimo lungo la nave
    var blMin = Infinity, Xbl = 0;
    for (var X = 0; X <= LUN; X += 2) { var p = NAVE.param(X / MEZZO - 1), bl = p.D - a.T(X) - Math.tan(phi) * p.hTop; if (bl < blMin) { blMin = bl; Xbl = X; } }
    // ponte in acqua: se è lo sbandamento a portarlo sotto, la nave si rovescia; se è l'immersione, affonda
    // ponte principale sott'acqua (per l'immersione o per lo sbandamento): l'acqua entra dai boccaporti e dalle aperture
    // non stagne, allaga un locale dopo l'altro e la nave affonda (allagamento progressivo)
    if (!esito && blMin < 0) esito = 'affonda';
    var c0 = liv[stato.comp];
    return { liv: liv, y: c0.y, r: c0.r, w: w, delta: D, XG: XG, KG: KG, KGs: KGs, fs: fs, GM: GM, TCG: TCG, a: a, h: h, phi: phi * R2D, blMin: blMin, Xbl: Xbl, esito: esito };
  }
  // dove sta l'acqua di mare intorno alla falla del locale i: immersione locale, tenendo conto dello sbandamento
  function battente(i, e) {
    var c = COMP[i], Xh = c.zc + MEZZO, Tloc = e.a.T(Xh), p = NAVE.param(c.zc / MEZZO), xh = F.mezza(p, Math.min(stato.yFalla, p.D - 0.05));
    var yRuot = F.ruota(xh, stato.yFalla, e.phi * D2R)[1] - F.ruota(0, Tloc, e.phi * D2R)[1] + Tloc;   // quota della falla rispetto al pelo libero locale
    var fuori = Tloc - yRuot;                 // profondità della falla sotto il galleggiamento
    var dentro = e.liv[i].y - stato.yFalla;   // quanto il livello interno sta sopra la falla
    var h = dentro > 0 ? fuori - dentro : fuori;
    return { Tloc: Tloc, profondita: fuori, h: Math.max(0, h), xh: xh };
  }
  function portata(h) { return stato.k * stato.S * Math.sqrt(2 * G * h); }
  function portataTot(e) { var P = 0; COMP.forEach(function (c, i) { if (stato.falle[i]) { var b = battente(i, e); if (b.profondita > 0) P += portata(b.h); } }); return P; }

  // stato finale: in ogni locale con la falla l'acqua arriva al livello del mare (iterazione della slide 21, fino a convergenza)
  function equilibrioFinale() {
    var V = COMP.map(function () { return 0; }), col = stato.falle.slice(), e = equilibrio(V, col);
    for (var it = 0; it < 60 && !e.esito; it++) {
      var Vn = COMP.map(function (c, i) { return stato.falle[i] ? c.muA * riga(c, e.a.T(c.zc + MEZZO)).V : 0; });
      var diff = 0; Vn.forEach(function (v, i) { diff += Math.abs(v - V[i]); });
      V = Vn; e = equilibrio(V, col);
      if (diff < 0.05) break;
    }
    e.V = V;
    return e;
  }

  /* ---------- i due metodi delle slide, a nave dritta e senza assetto ---------- */
  function metodoImbarco(c) {
    var T0 = mod.immersione(NAVE0.delta), h0 = mod.idrostatiche(T0), TPC = h0.TPC, passi = [], T = T0;
    for (var k = 0; k <= 10; k++) {
      var v = riga(c, T).V, P = RHO * stato.mu * v;
      var Tn = T0 + P / (100 * TPC);
      passi.push({ k: k, T: T, v: v, P: P, dT: Tn - T });
      T = Tn;
    }
    return { T0: T0, TPC: TPC, passi: passi, Tfin: T };
  }
  function metodoSottrazione(c) {
    var T0 = mod.immersione(NAVE0.delta), h0 = mod.idrostatiche(T0), r0 = riga(c, T0), mu = stato.mu;
    var v = r0.V * mu, a = r0.a, dT = v / (h0.Aw - a * mu), T1 = T0 + dT;
    var h1 = mod.idrostatiche(T1), r1 = riga(c, T1), V0 = NAVE0.delta / RHO;
    var vp = r1.V * mu, d = r1.xc, BB = vp * d / V0;      // B'B'' = v·d/(∇ − v), con ∇ = V0 + v carena dopo l'allagamento
    // momento d'inerzia del galleggiamento integro rispetto al suo nuovo asse X'
    // il baricentro del galleggiamento integro si sposta dalla parte opposta al locale allagato
    var Aw = h1.Aw, Ix = h1.BM * h1.V, aw = r1.a * mu, e = -aw * r1.xs / (Aw - aw);
    var IX = Ix + Aw * e * e, iX = mu * (r1.i + r1.a * (r1.xs - e) * (r1.xs - e));
    var BMp = (IX - iX) / V0;
    var KBp = (h1.V * h1.KB - vp * r1.yc) / V0;
    var GMp = KBp + BMp - NAVE0.KG;
    // lo stesso stato con il metodo per imbarco: Δ′, KG′ e specchio liquido
    var w = RHO * vp, Dp = NAVE0.delta + w, KGp = (NAVE0.delta * NAVE0.KG + w * r1.yc) / Dp, fsp = RHO * mu * (r1.i + r1.a * r1.xs * r1.xs) / Dp;
    var GMimb = h1.KM - KGp - fsp;
    return { T0: T0, Aw0: h0.Aw, a: a, vGeo: r0.V, v: v, dT: dT, Dp: Dp, GMimb: GMimb, T1: T1, vp: vp, d: d, BB: BB, IX: IX, iX: iX, BMp: BMp, KBp: KBp, GMp: GMp, V0: V0,
      phi: GMp > 0 ? Math.atan(BB / GMp) * R2D : null };
  }

  /* ---------- 3D ---------- */
  var nave = L.nave, assetto = L.assetto, scafo = L.scafo;
  var paratie, etComp, matAcqua, chiaveParatie = '';
  var pezzi = [];          // per ogni locale: acqua dentro, foro, getto, etichetta della falla
  function creaSegni() {
    matAcqua = new THREE.MeshStandardMaterial({ color: 0x1f8fd0, transparent: true, opacity: 0.8, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false });
    paratie = new THREE.Group(); scafo.add(paratie);
    var mf = new THREE.MeshBasicMaterial({ color: 0x0a0a0a, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 });
    var mg = new THREE.MeshBasicMaterial({ color: 0xd8f1ff, transparent: true, opacity: 0.75, depthWrite: false });
    COMP.forEach(function () {
      var acqua = new THREE.Mesh(new THREE.BufferGeometry(), matAcqua); acqua.renderOrder = 3; scafo.add(acqua);
      var foro = new THREE.Mesh(new THREE.CircleGeometry(1, 28), mf); scafo.add(foro);
      var getto = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 16, 1, true).translate(0, -0.5, 0), mg); scafo.add(getto);
      pezzi.push({ acqua: acqua, foro: foro, getto: getto, et: L.etichetta('falla', '#f0605d', scafo, 0.032), liv: -1 });
    });
    etComp = L.etichetta('—', '#7cc4f0', scafo, 0.034);
    // durante il capovolgimento: peso in G (giù) e spinta in B (su), per vedere la coppia che rovescia la nave
    segni.G = L.punto(0xf0605d, 0.012, assetto); segni.B = L.punto(0x4aa8e0, 0.012, assetto);
    segni.fP = L.freccia(0xf0605d, assetto); segni.fS = L.freccia(0x4aa8e0, assetto);
    segni.gz = L.tratteggio(0xf4b63f, assetto);
    segni.et = L.etichetta('GZ', '#f4b63f', assetto, 0.04);
    segni.eG = L.etichetta('G · peso', '#f0605d', assetto, 0.036); segni.eB = L.etichetta('B · spinta', '#4aa8e0', assetto, 0.036);
    mostraSegni(false);
  }
  var segni = {};
  function mostraSegni(on) { ['G', 'B', 'fP', 'fS', 'gz', 'et', 'eG', 'eB'].forEach(function (k) { if (segni[k]) segni[k].visible = on; }); }
  // braccio di stabilità della nave allagata a qualunque angolo: GZ = KN − KG′·sinθ − TCG·cosθ (KN della nave integra)
  function gzNaufragio(nf, th) { var dg = clamp(th * R2D, 0, 180); return mod.gz(dg, nf.KG) - nf.TCG * Math.cos(th); }
  // scafo e sovrastrutture semitrasparenti, per vedere l'acqua dentro (solo i materiali opachi dello scafo)
  function trasparenza(on) {
    var visti = [];
    [L.poppa, L.prua].forEach(function (g) {
      g.traverse(function (o) {
        if (!o.isMesh || !o.material || visti.indexOf(o.material) >= 0) return;
        var m = o.material;
        visti.push(m);
        if (m.userData.orig === undefined) { if (m.transparent) return; m.userData.orig = { op: m.opacity, dw: m.depthWrite }; }
        m.transparent = on; m.opacity = on ? 0.3 : m.userData.orig.op; m.depthWrite = on ? false : m.userData.orig.dw; m.needsUpdate = true;
      });
    });
  }
  function costruisciParatie() {
    while (paratie.children.length) { var o = paratie.children.pop(); o.geometry.dispose(); }
    COMP.forEach(function (c, i) { if (stato.falle[i] || i === stato.comp) paratieDi(c, i === stato.comp ? 0xf4b63f : 0xf08a5d); });
  }
  function paratieDi(c, colore) {
    var mat = new THREE.LineBasicMaterial({ color: colore, transparent: true, opacity: 0.95, depthTest: false });
    [c.z0, c.z1].forEach(function (z) {
      var poly = sezioneComp(c, z);
      var l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(poly.map(function (q) { return new THREE.Vector3(q[0] * S, q[1] * S, z * S); })), mat);
      l.renderOrder = 8; paratie.add(l);
    });
    // spigoli lungo la nave (fondo del doppio fondo e ponte)
    var pa = sezioneComp(c, c.z0), pb = sezioneComp(c, c.z1);
    function estremi(poly) {
      var xs = poly.map(function (q) { return q[0]; }), ys = poly.map(function (q) { return q[1]; });
      return { xa: Math.min.apply(null, xs), xb: Math.max.apply(null, xs), y: Math.max.apply(null, ys) };
    }
    var ea = estremi(pa), eb = estremi(pb), pts = [];
    [[ea.xa, DF, eb.xa, DF], [ea.xb, DF, eb.xb, DF], [ea.xa, ea.y, eb.xa, eb.y], [ea.xb, ea.y, eb.xb, eb.y]].forEach(function (q) {
      pts.push(new THREE.Vector3(q[0] * S, q[1] * S, c.z0 * S), new THREE.Vector3(q[2] * S, q[3] * S, c.z1 * S));
    });
    var seg = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), mat); seg.renderOrder = 8; paratie.add(seg);
  }
  // acqua nel compartimento: la sezione più stretta, tagliata al livello, estrusa per tutta la lunghezza
  function costruisciAcqua(c, acqua, y) {
    acqua.geometry.dispose();
    if (y <= DF + 0.01) { acqua.geometry = new THREE.BufferGeometry(); return; }
    var best = null;
    c.sez.forEach(function (s) { var r = F.sotto(s.poly, y); if (!best || r.A < best.A) best = r; });
    var poly = best.poly;
    if (!poly || poly.length < 3) { acqua.geometry = new THREE.BufferGeometry(); return; }
    var sh = new THREE.Shape(poly.map(function (q) { return new THREE.Vector2(q[0] * 0.985 * S, (q[1] + 0.02) * S); }));
    var g = new THREE.ExtrudeGeometry(sh, { depth: (c.lung - 0.3) * S, bevelEnabled: false });
    g.translate(0, 0, (c.z0 + 0.15) * S);
    acqua.geometry = g;
  }
  function liscia(u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }
  function aggiornaScena() {
    var c = COMP[stato.comp], e = eq, nf = stato.naufragio;
    var chiave = stato.comp + ':' + stato.falle.join(',');
    if (chiave !== chiaveParatie) { costruisciParatie(); chiaveParatie = chiave; }
    // immersione e assetto (intorno al pelo libero a centro nave), poi sbandamento intorno al galleggiamento
    var psi = Math.atan(e.a.t / LUN), T = e.a.Tc, ph = e.phi * D2R, giu = 0;
    if (nf) {
      if (nf.tipo === 'capovolge') {
        // l'angolo viene dall'equazione del rollio con la curva GZ (vedi passo); la nave gira intorno al galleggiamento
        // e, rovesciata, galleggia con la stessa immersione T dalla parte del ponte (chiglia a D − T sopra l'acqua)
        ph = nf.th; T = nf.T0;
        giu = (1 - Math.cos(ph)) / 2 * (2 * T - mod.D);
        // ferma, l'aria esce dalle aperture e l'acqua riempie lo scafo: la nave scende piano verso il fondo
        if (nf.fermo) giu += liscia(nf.tAff / 25) * Math.max(0, PROF_VASCA - giu - 0.5);
      } else {
        // affonda appoppata o appruata verso i locali allagati, fino al fondo della vasca
        var v = liscia(nf.t / 14);
        psi = nf.psi0 + nf.verso * 0.10 * v;
        giu = v * Math.max(0, PROF_VASCA - nf.T0 - LUN / 2 * Math.abs(Math.sin(psi)) - 0.5);
        T = nf.T0;
        // se è già sbandata, l'acqua che entra dalla parte bassa la fa sbandare ancora mentre affonda
        ph = nf.phi0 + (nf.phi0 > 3 * D2R ? 0.35 * v : 0);
      }
    }
    assetto.position.set(0, -(T + giu) * S, 0); assetto.rotation.set(psi, 0, 0);
    var vediSegni = !!(nf && nf.tipo === 'capovolge');
    mostraSegni(vediSegni);
    if (vediSegni) {
      // G ruota con lo scafo; B sta sulla verticale distante GZ da G, dalla parte bassa se GZ > 0 (raddrizza), alta se GZ < 0 (rovescia)
      var sp = Math.sin(ph), cp = Math.cos(ph), gx = nf.TCG * cp + nf.KG * sp - T * sp, gy = -nf.TCG * sp + nf.KG * cp + T - T * cp;
      var GZ = gzNaufragio(nf, ph), bx = gx + GZ, by = T + giu - 0.45 * T;
      segni.G.position.set(gx * S, gy * S, 0); segni.B.position.set(bx * S, by * S, 0);
      segni.fP.position.set(gx * S, gy * S, 0); segni.fP.rotation.set(0, 0, Math.PI); L.lunghezzaFreccia(segni.fP, 10 * S);
      segni.fS.position.set(bx * S, by * S, 0); segni.fS.rotation.set(0, 0, 0); L.lunghezzaFreccia(segni.fS, 10 * S);
      L.segmento(segni.gz, new THREE.Vector3(gx * S, by * S, 0), new THREE.Vector3(bx * S, by * S, 0)); segni.gz.computeLineDistances();
      segni.et.cambia('GZ ' + fs(GZ, 2) + ' m · ' + (GZ < 0 ? 'rovescia' : 'raddrizza')); segni.et.position.set((gx + bx) / 2 * S, (by - 2.2) * S, 0);
      segni.eG.position.set((gx - 3) * S, (gy - 6) * S, 0); segni.eB.position.set((bx + 3) * S, (by + 6) * S, 0);
    }
    scafo.rotation.set(0, 0, -ph);
    scafo.position.set(-T * Math.sin(ph) * S, (T - T * Math.cos(ph)) * S, 0);
    // acqua, falla e getto per ogni locale
    var rag = Math.sqrt(stato.S / Math.PI);
    COMP.forEach(function (ci, i) {
      var pz = pezzi[i], y = e.liv[i].y;
      if (Math.abs(y - pz.liv) > 0.02) { costruisciAcqua(ci, pz.acqua, y); pz.liv = y; }
      var on = stato.falle[i], p = NAVE.param(ci.zc / MEZZO), yf = Math.min(stato.yFalla, p.D - 0.3), xh = F.mezza(p, yf);
      pz.foro.visible = pz.et.visible = on;
      var b = on ? battente(i, e) : null, P = on && stato.aperta && b.profondita > 0 ? portata(b.h) : 0;
      pz.getto.visible = P > 0.001 && !nf;
      if (!on) return;
      pz.foro.position.set((xh + 0.05) * S, yf * S, ci.zc * S); pz.foro.rotation.set(0, Math.PI / 2, 0); pz.foro.scale.setScalar(Math.min(rag * 1.4, ci.lung / 2.2, p.D / 2.2) * S);
      if (pz.getto.visible) {
        var lg = clamp(0.8 + P * 1.2, 1, 7) * S, rg = Math.min(rag * 1.6, ci.lung / 2) * S;
        pz.getto.position.set((xh - 0.1) * S, yf * S, ci.zc * S);
        pz.getto.rotation.set(0, 0, -Math.PI / 2);
        pz.getto.scale.set(rg, lg, rg);
      }
      pz.et.position.set((xh + 2.5) * S, (yf + 1.4) * S, ci.zc * S);
    });
    var p0 = NAVE.param(c.zc / MEZZO);
    etComp.cambia(c.nome); etComp.position.set(0, (p0.D + 4) * S, c.zc * S);
  }

  /* ---------- passo nel tempo ---------- */
  function naufraga(e) {
    if (stato.naufragio) return;
    var verso = 0, mx = 0;
    COMP.forEach(function (c, i) { mx += e.liv[i].w * c.zc; });
    verso = mx > 0 ? 1 : -1;     // affonda dalla parte dei locali allagati (prua positiva)
    stato.naufragio = { tipo: e.esito, t: 0, phi0: e.phi * D2R, psi0: Math.atan(e.a.t / LUN), T0: e.a.Tc, verso: verso,
      th: Math.max(e.phi * D2R, 0.01), om: 0, KG: e.KG, TCG: Math.max(0, e.TCG), fermo: false };
    stato.aperta = false; stato.finita = true;
    if (e.esito === 'capovolge') L.vista('prua');
    stato.storia.push({ t: stato.tempo, w: e.w, P: 0 });
  }
  function passo(dt) {
    if (stato.naufragio) {
      var nf = stato.naufragio;
      if (nf.tipo === 'capovolge' && !nf.fermo) {
        // θ'' = −(g/k²)·GZ(θ) − smorzamento: la nave gira finché GZ resta negativo
        var w2 = 9.81 / (mod.k * mod.k), hh = 0.01, nn = Math.ceil(Math.min(dt, 0.1) / hh);
        for (var q = 0; q < nn; q++) {
          var acc = -w2 * gzNaufragio(nf, nf.th) - 0.3 * nf.om;
          nf.om += acc * hh; nf.th += nf.om * hh;
          if (nf.th >= Math.PI) { nf.th = Math.PI; nf.om = 0; }
        }
        nf.t += dt;
        if (nf.t > 4 && Math.abs(nf.om) < 0.003) { nf.fermo = true; nf.tAff = 0; }
        L.sporca();
      } else if (nf.tipo === 'capovolge') { if (nf.tAff < 26) { nf.tAff += dt; L.sporca(); } }
      else if (nf.t < 16) { nf.t += dt; L.sporca(); }
      return;
    }
    if (!stato.aperta || stato.finita) return;
    var t = dt * stato.veloce, n = clamp(Math.ceil(t / 2), 1, 8), h = t / n;     // al massimo 8 ricalcoli dell'equilibrio per fotogramma
    for (var k = 0; k < n; k++) {
      var entra = false;
      COMP.forEach(function (c, i) {
        if (!stato.falle[i]) return;
        var b = battente(i, eq);
        if (b.profondita <= 0) return;              // la falla è sopra il pelo libero
        var P = portata(b.h);
        if (P <= 1e-6) return;
        // non oltre il livello del mare fuori dalla falla
        var Vmax = c.muA * riga(c, b.Tloc).V;
        stato.V[i] = Math.min(stato.V[i] + P * h, Math.max(stato.V[i], Vmax));
        entra = true;
      });
      if (!entra) break;
      stato.tempo += h;
      stato.Vacqua = somma(stato.V);
      eq = equilibrio(stato.V, stato.collegati);
      if (eq.esito) break;
    }
    var P = portataTot(eq);
    if (!stato.storia.length || stato.storia[stato.storia.length - 1].t < stato.tempo - 5) stato.storia.push({ t: stato.tempo, w: eq.w, P: P });
    if (eq.esito) naufraga(eq);
    else if (P < 0.002) { stato.finita = true; stato.aperta = false; stato.storia.push({ t: stato.tempo, w: eq.w, P: 0 }); }
    L.sporca();
  }

  /* ---------- comandi ---------- */
  function vuoto() { return COMP.map(function () { return 0; }); }
  function ricomincia() {
    stato.aperta = false; stato.tempo = 0; stato.Vacqua = 0; stato.storia = []; stato.finita = false; stato.naufragio = null;
    stato.V = vuoto(); stato.collegati = COMP.map(function () { return false; });
    ultimo = equilibrioFinale();
    eq = equilibrio(stato.V, stato.collegati);
    if (eq.esito) naufraga(eq);          // con un KG esagerato la nave è instabile già integra
    L.VISTE.falla = vistaFalla(); L.sporca();
  }
  // un clic su un locale: lo sceglie (per i due metodi delle slide) e gli apre o chiude la falla
  function setMulti(on) {
    stato.multi = on;
    if (!on) stato.falle = COMP.map(function (c, j) { return j === stato.comp; });
    ricomincia(); aggiornaMetodi();
  }
  function setDelta(v) {
    NAVE0.delta = Math.round(clamp(v, 4000, Math.min(20500, DMAX * 0.97)) / 50) * 50;
    NAVE0.XG = mod.tavolaRiga(mod.immersione(NAVE0.delta)).XB;
    ricomincia(); aggiornaMetodi();
  }
  function scegli(i) { stato.comp = (i + COMP.length) % COMP.length; stato.mu = COMP[stato.comp].muA; if (!stato.multi) stato.falle = COMP.map(function (c, j) { return j === stato.comp; }); ricomincia(); if (L.vistaAttuale() === 'falla') L.vista('falla'); }
  function falla(i) {
    if (!stato.multi) {
      // una falla alla volta: il clic sposta la falla nel locale scelto
      stato.comp = i; stato.mu = COMP[i].muA;
      stato.falle = COMP.map(function (c, j) { return j === i; });
      ricomincia(); aggiornaMetodi();
      if (L.vistaAttuale() === 'falla') L.vista('falla');
      return;
    }
    if (stato.comp !== i) { stato.comp = i; stato.mu = COMP[i].muA; if (!stato.falle[i]) stato.falle[i] = true; }
    else stato.falle[i] = !stato.falle[i];
    if (!stato.falle.some(Boolean)) stato.falle[i] = true;        // almeno un locale con la falla
    ricomincia(); aggiornaMetodi();
    if (L.vistaAttuale() === 'falla') L.vista('falla');
  }
  function apri() {
    if (stato.finita) ricomincia();
    stato.aperta = !stato.aperta;
    // tamponata: l'acqua resta dentro, i locali non comunicano più col mare
    stato.collegati = COMP.map(function (c, i) { return stato.aperta && stato.falle[i]; });
    eq = equilibrio(stato.V, stato.collegati);
    if (stato.aperta && !stato.storia.length) stato.storia.push({ t: 0, w: 0, P: portataTot(eq) });
    L.sporca();
  }
  function allagaSubito() {
    ricomincia();
    stato.finita = true; stato.collegati = stato.falle.slice(); stato.V = ultimo.V.slice(); stato.Vacqua = somma(stato.V); eq = ultimo;
    if (eq.esito) naufraga(eq);
    stato.storia = []; L.sporca();
  }
  // valori fuori misura ammessi: servono a vedere che cosa succede esagerando
  function setS(v) { stato.S = Math.round(clamp(v, 0.01, 50) * 100) / 100; L.sporca(); }
  function setYF(v) { stato.yFalla = Math.round(clamp(v, DF + 0.3, 11) * 10) / 10; if (!stato.aperta) { ricomincia(); } L.sporca(); }
  function setK(v) { stato.k = Math.round(clamp(v, 0.6, 1) * 100) / 100; L.sporca(); }
  function setKG(v) { NAVE0.KG = Math.round(clamp(v, 3, 14) * 100) / 100; ricomincia(); aggiornaMetodi(); }
  function setMu(v) { COMP[stato.comp].muA = v; stato.mu = v; ricomincia(); }
  function vistaFalla() {
    var c = COMP[stato.comp];
    return { z: L.Z_INT, yaw: Math.PI / 2 - 0.45, pitch: 0.22, r: 5.2, t: new THREE.Vector3(0.2, L.ACQUA_Y + 0.15, L.Z_INT + c.zc * S) };
  }

  /* ---------- parole ---------- */
  function nomiFalle() { return COMP.filter(function (c, i) { return stato.falle[i]; }).map(function (c) { return c.nome.replace(/ \(.*\)/, ''); }).join(', '); }
  function descrivi() {
    var e = eq, nf = stato.naufragio, n = stato.falle.filter(Boolean).length, Ptot = portataTot(e);
    var sotto = COMP.some(function (c, i) { return stato.falle[i] && battente(i, e).profondita > 0; });
    if (nf && nf.tipo === 'capovolge' && e.w < 1) return { t: 'LA NAVE SI CAPOVOLGE (ANCHE INTEGRA)', c: '#f0605d', frase: 'Con KG ' + f(NAVE0.KG, 2) + ' m il baricentro è troppo alto: GM ' + fs(e.GM, 2) + ' m e GZ è negativo (ora ' + fs(gzNaufragio(nf, nf.th), 2) + ' m a ' + f(nf.th * R2D, 0) + '°): la spinta B sta dalla parte alta e la coppia gira la nave. Abbassa KG e ricomincia.' };
    if (nf && nf.tipo === 'capovolge') return { t: nf.fermo ? (nf.th > 170 * D2R ? 'LA NAVE È CAPOVOLTA' : 'LA NAVE È SUL FIANCO A ' + f(nf.th * R2D, 0) + '°') : 'LA NAVE SI CAPOVOLGE', c: '#f0605d', frase: 'Con ' + mig(e.w) + ' t d\'acqua (' + nomiFalle() + ') ' + (e.GM < 0 ? 'GM′ è negativa (' + fs(e.GM, 2) + ' m): lo specchio liquido toglie più stabilità di quanta ne resti' : 'il momento dell\'acqua da una parte supera quello raddrizzante a ogni angolo') + '. Guarda le frecce: il peso scende da G, la spinta sale da B. Finché B sta dalla parte alta (GZ negativo, ora ' + fs(gzNaufragio(nf, nf.th), 2) + ' m a ' + f(nf.th * R2D, 0) + '°) le due forze fanno una coppia che gira la nave ancora di più; si ferma solo dove GZ torna a zero' + (nf.fermo && nf.th > 170 * D2R ? ', cioè a chiglia in su.' : '.') };
    if (nf) return { t: 'LA NAVE AFFONDA', c: '#f0605d', frase: e.delta >= DMAX ? 'L\'acqua imbarcata (' + mig(e.w) + ' t) supera la riserva di spinta: anche con lo scafo immerso fino al ponte la nave non può sostenere ' + mig(e.delta) + ' t (al massimo ' + mig(DMAX) + ' t).' : 'Il ponte principale va sott\'acqua ' + (e.phi > 3 ? 'dalla parte sbandata (sbandamento ' + f(e.phi, 1) + '°)' : 'per l\'immersione: bordo libero minimo ' + fs(e.blMin, 2) + ' m') + '. L\'acqua entra dai boccaporti e dalle aperture non stagne negli altri locali (allagamento progressivo): la nave perde la riserva di spinta e va a fondo.' };
    if (!sotto && stato.Vacqua === 0) return { t: 'FALLA SOPRA IL GALLEGGIAMENTO', c: '#34c77b', frase: 'La falla è sopra il pelo libero: l\'acqua non entra (finché la nave non si inclina o non si immerge).' };
    if (!stato.aperta && !stato.finita && stato.Vacqua === 0) return { t: 'NAVE INTEGRA', c: '#93a7ba', frase: (n > 1 ? 'Falla in ' + n + ' locali: ' + nomiFalle() + '. ' : 'Scegli uno o più locali con la falla, ') + 'la superficie della falla e la sua quota, poi apri la falla.' };
    if (stato.finita) return { t: 'NUOVO EQUILIBRIO IN FALLA', c: '#f4b63f', frase: 'Nei locali allagati l\'acqua è arrivata al livello del mare: ' + mig(e.w) + ' t imbarcate, nave ' + (e.a.t > 0.02 ? 'appruata' : e.a.t < -0.02 ? 'appoppata' : 'quasi pari') + ' di ' + f(Math.abs(e.a.t), 2) + ' m' + (e.phi > 0.2 ? ', sbandata di ' + f(e.phi, 1) + '° a dritta' : '') + '. Bordo libero minimo ' + f(e.blMin, 2) + ' m.' };
    if (!stato.aperta) return { t: 'FALLA TAMPONATA', c: '#7cc4f0', frase: 'L\'acqua non entra più. Imbarcate ' + mig(e.w) + ' t.' };
    return { t: 'ALLAGAMENTO IN CORSO', c: '#f08a5d', frase: 'Entrano ' + f(Ptot, 2) + ' m³ al secondo (' + mig(Ptot * 3600 * RHO) + ' t all\'ora)' + (n > 1 ? ' da ' + n + ' falle' : '') + '. Il battente h si riduce man mano che i locali si riempiono e la portata cala.' };
  }
  function ore(t) { var s = Math.round(t), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ' h ' : '') + (h || m ? m + ' min ' : '') + (h ? '' : ss + ' s'); }

  /* ---------- grafici ---------- */
  function preparaTela(id) {
    var tela = $(id), dpr = Math.min(window.devicePixelRatio || 1, 2), W = tela.clientWidth, H = tela.clientHeight;
    if (!W) return null;
    if (tela.width !== Math.round(W * dpr)) { tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr); }
    var x = tela.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    return { x: x, W: W, H: H };
  }
  function assi(x, W, H, k, xmax, ymax, etX, etY, ml) {
    ml = ml || 52 * k;
    var mr = 12 * k, mt = 20 * k, mb = 34 * k, w = W - ml - mr, h = H - mt - mb;
    x.fillStyle = '#0a1520'; L.rr(x, 0, 0, W, H, 10 * k); x.fill();
    x.font = (11.5 * k) + 'px Atkinson, sans-serif'; x.strokeStyle = 'rgba(255,255,255,0.07)'; x.lineWidth = k; x.fillStyle = '#93a7ba';
    function passo(v) { var p = Math.pow(10, Math.floor(Math.log10(v / 4))), m = v / 4 / p; return (m < 2 ? 1 : m < 5 ? 2 : 5) * p; }
    var px = passo(xmax), py = passo(ymax);
    x.textAlign = 'center'; x.textBaseline = 'top';
    for (var v = 0; v <= xmax + 1e-9; v += px) { var X = ml + v / xmax * w; x.beginPath(); x.moveTo(X, mt); x.lineTo(X, mt + h); x.stroke(); x.fillText(etX.f(v), X, mt + h + 5 * k); }
    x.fillText(etX.t, ml + w / 2, mt + h + 19 * k);
    x.textAlign = 'right'; x.textBaseline = 'middle';
    for (v = 0; v <= ymax + 1e-9; v += py) { var Y = mt + h - v / ymax * h; x.beginPath(); x.moveTo(ml, Y); x.lineTo(ml + w, Y); x.stroke(); x.fillText(mig(v), ml - 5 * k, Y); }
    x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText(etY, 6 * k, 4 * k);
    return { X: function (v) { return ml + v / xmax * w; }, Y: function (v) { return mt + h - v / ymax * h; }, mt: mt, h: h, ml: ml, w: w };
  }
  function disegnaTempo(x, W, H, k) {
    var st = stato.storia, wf = ultimo.w;
    var tmax = Math.max(600, st.length ? st[st.length - 1].t * 1.08 : 600), ymax = Math.max(wf * 1.1, eq.w * 1.1, 100);
    var A = assi(x, W, H, k, tmax, ymax, { t: 'tempo dalla falla', f: function (v) { return v >= 3600 ? f(v / 3600, 1) + ' h' : Math.round(v / 60) + ' min'; } }, 'acqua imbarcata (t)');
    x.setLineDash([6 * k, 4 * k]); x.strokeStyle = '#f4b63f'; x.lineWidth = 1.5 * k;
    x.beginPath(); x.moveTo(A.X(0), A.Y(wf)); x.lineTo(A.X(tmax), A.Y(wf)); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#f4b63f'; x.textAlign = 'right'; x.textBaseline = 'bottom'; x.fillText(ultimo.esito ? 'nessun equilibrio: la nave ' + (ultimo.esito === 'affonda' ? 'affonda' : 'si capovolge') : 'equilibrio finale ' + mig(wf) + ' t', A.X(tmax) - 4 * k, A.Y(wf) - 3 * k);
    if (st.length > 1) {
      x.strokeStyle = '#38a8e0'; x.lineWidth = 3 * k; x.beginPath();
      st.forEach(function (q, i) { if (i) x.lineTo(A.X(q.t), A.Y(q.w)); else x.moveTo(A.X(q.t), A.Y(q.w)); });
      x.stroke();
    } else {
      x.fillStyle = '#93a7ba'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(stato.finita ? 'allagato subito: nessuna storia nel tempo' : 'apri la falla per vedere l\'acqua che entra', A.X(tmax / 2), A.Y(ymax / 2));
    }
  }
  function disegnaIter(x, W, H, k, im) {
    var ps = im.passi, ymax = Math.max(1, ps[ps.length - 1].P) * 1.15;
    var A = assi(x, W, H, k, 10, ymax, { t: 'reiterazione', f: function (v) { return String(Math.round(v)); } }, 'peso imbarcato P (t)');
    x.strokeStyle = '#b98cf5'; x.lineWidth = 2.5 * k; x.beginPath();
    ps.forEach(function (q, i) { if (i) x.lineTo(A.X(q.k), A.Y(q.P)); else x.moveTo(A.X(q.k), A.Y(q.P)); });
    x.stroke();
    x.fillStyle = '#b98cf5'; ps.forEach(function (q) { x.beginPath(); x.arc(A.X(q.k), A.Y(q.P), 3.5 * k, 0, 7); x.fill(); });
  }

  /* ---------- pannello ---------- */
  var im = null, so = null;
  function aggiornaDOM() {
    var c = COMP[stato.comp], e = eq, d = descrivi(), b = battente(stato.comp, e), P = stato.aperta && !stato.finita ? portataTot(e) : 0;
    var st = $('stato'); st.textContent = d.t; st.style.color = d.c; $('frase').textContent = d.frase;
    $('v-tempo').textContent = ore(stato.tempo);
    $('v-p').textContent = f(P, 2) + ' m³/s'; $('v-h').textContent = f(b.h, 2) + ' m';
    $('v-w').textContent = mig(e.w) + ' t'; $('v-liv').textContent = f(e.y, 2) + ' m';
    document.querySelectorAll('[data-comp]').forEach(function (bt) {
      var i = +bt.dataset.comp; bt.classList.toggle('attivo', stato.falle[i]); bt.classList.toggle('scelto', i === stato.comp);
      bt.title = stato.falle[i] ? 'Falla aperta in questo locale: clic per toglierla' : 'Clic per fare una falla anche qui';
    });
    $('o-kg').textContent = f(NAVE0.KG, 2) + ' m';
    if (document.activeElement !== $('c-kg')) $('c-kg').value = NAVE0.KG;
    $('o-delta').textContent = mig(NAVE0.delta) + ' t · T ' + f(mod.immersione(NAVE0.delta), 2) + ' m';
    if (document.activeElement !== $('c-delta')) $('c-delta').value = NAVE0.delta;
    document.querySelectorAll('[data-multi]').forEach(function (b) { b.classList.toggle('attivo', (b.dataset.multi === '1') === !!stato.multi); });
    $('nota-locali').textContent = stato.multi ? 'Clic su un locale: lo scegli e gli fai una falla; un secondo clic la toglie. Come in una collisione che apre due stive.' : 'Clic su un locale: la falla si sposta lì. Per allagarne più di uno insieme scegli «Più falle insieme».';
    $('nome-scelto').textContent = c.nome;
    $('v-ta').textContent = f(e.a.TA, 2) + ' m'; $('v-tf').textContent = f(e.a.TF, 2) + ' m';
    $('v-phi').textContent = f(e.phi, 1) + '°';
    var gm = $('v-gm'); gm.textContent = fs(e.GM, 2) + ' m'; gm.style.color = e.GM >= 0.15 ? '#34c77b' : e.GM > 0 ? '#f4b63f' : '#f0605d';
    var bl = $('v-bl'); bl.textContent = f(e.blMin, 2) + ' m'; bl.style.color = e.blMin > 1 ? '' : e.blMin > 0 ? '#f4b63f' : '#f0605d';
    $('o-s').textContent = f(stato.S, 2) + ' m²'; $('o-yf').textContent = f(stato.yFalla, 1) + ' m dalla chiglia';
    $('o-k').textContent = f(stato.k, 2);
    [['c-s', stato.S], ['c-yf', stato.yFalla], ['c-k', stato.k]].forEach(function (q) { if (document.activeElement !== $(q[0])) $(q[0]).value = q[1]; });
    $('b-apri').textContent = stato.aperta ? 'Tampona la falla' : stato.finita ? 'Ricomincia e apri' : 'Apri la falla';
    $('b-apri').classList.toggle('attivo', stato.aperta);
    document.querySelectorAll('[data-vel]').forEach(function (bt) { bt.classList.toggle('attivo', +bt.dataset.vel === stato.veloce); });
    document.querySelectorAll('[data-vista]').forEach(function (bt) { bt.classList.toggle('attivo', bt.dataset.vista === L.vistaAttuale()); });
    $('b-trasp').classList.toggle('attivo', stato.trasparente);
    $('portata').innerHTML = (stato.finita ? '<span class="nota">Livello interno uguale a quello del mare: h = 0, non entra più acqua.</span><br>' : '') + 'P = k · S · √(2·g·h) = ' + f(stato.k, 2) + ' × ' + f(stato.S, 2) + ' × √(2 × 9,81 × ' + f(b.h, 2) + ') = <strong>' + f(portata(b.h), 3) + ' m³/s</strong>' +
      '<br><span class="nota">h = distanza fra il centro della falla e il galleggiamento' + (e.y > stato.yFalla ? ', meno l\'acqua già dentro sopra la falla' : '') + '</span>';
    // imbarco: peso, baricentro e specchio liquido
    var righeAcqua = COMP.map(function (ci, i) { return stato.V[i] > 0 ? ci.nome + ': livello ' + f(e.liv[i].y, 2) + ' m · ' + mig(stato.V[i]) + ' m³ (μ = ' + f(ci.muA, 2) + ') · ' + mig(e.liv[i].w) + ' t' : null; }).filter(Boolean);
    $('imbarco').innerHTML = (righeAcqua.length ? righeAcqua.join('<br>') : 'Nessuna acqua a bordo') + '<br>Acqua in tutto: <strong>' + mig(e.w) + ' t</strong><br>' +
      'Δ′ = ' + mig(e.delta) + ' t · KG′ = ' + f(e.KGs, 2) + ' m · correzione per lo specchio liquido ' + f(e.fs, 2) + ' m · GM′ = <strong>' + fs(e.GM, 2) + ' m</strong>';
    var celle = im.passi.slice(0, 7).map(function (q) { return '<tr><td>' + q.k + '</td><td>' + f(q.T, 3) + '</td><td>' + mig(q.P) + '</td><td>' + f(q.dT * 100, 1) + '</td></tr>'; }).join('');
    $('iter').innerHTML = '<table><thead><tr><th>passo</th><th>T<small>m</small></th><th>P<small>t</small></th><th>δT<small>cm</small></th></tr></thead><tbody>' + celle + '</tbody></table>';
    $('iter-ris').innerHTML = 'T₀ = ' + f(im.T0, 2) + ' m, TPC = ' + f(im.TPC, 2) + ' t/cm. Dopo 10 passi: T = <strong>' + f(im.Tfin, 3) + ' m</strong>, sovraimmersione ' + f((im.Tfin - im.T0) * 100, 1) + ' cm.';
    $('sottr').innerHTML =
      'v = ' + mig(so.vGeo) + ' m³ (volume del locale sotto T₀ = ' + f(so.T0, 2) + ' m) · a = ' + f(so.a, 1) + ' m² · A<sub>W</sub> = ' + f(so.Aw0, 1) + ' m²<br>' +
      'δT<sub>M</sub> = v·μ / (A<sub>W</sub> − a·μ) = ' + mig(so.vGeo) + ' × ' + f(stato.mu, 2) + ' / (' + f(so.Aw0, 1) + ' − ' + f(so.a, 1) + ' × ' + f(stato.mu, 2) + ') = <strong>' + f(so.dT * 100, 1) + ' cm</strong>' +
      ' <span class="nota">(con le reiterazioni: ' + f((im.Tfin - im.T0) * 100, 1) + ' cm)</span><br>' +
      (Math.abs(so.d) > 0.05 ? 'B′B″ = v·d/(∇ − v) = ' + mig(so.vp) + ' × ' + f(so.d, 2) + ' / (' + mig(so.V0 + so.vp) + ' − ' + mig(so.vp) + ') = <strong>' + f(so.BB, 3) + ' m</strong><br>' : 'Compartimento simmetrico: d = 0, B non si sposta di lato.<br>') +
      'BM′ = I<sub>X′</sub>/∇ − i<sub>X′</sub>/∇ = (' + mig(so.IX) + ' − ' + mig(so.iX) + ') / ' + mig(so.V0) + ' = <strong>' + f(so.BMp, 2) + ' m</strong> · KB′ = ' + f(so.KBp, 2) + ' m<br>' +
      'GM′ = KB′ + BM′ − KG = <strong>' + fs(so.GMp, 2) + ' m</strong> (G non si muove)' + (so.phi !== null && Math.abs(so.d) > 0.05 ? ' · sbandamento ≈ arctg(B′B″/GM′) = <strong>' + f(so.phi, 1) + '°</strong>' : '') +
      '<br><span class="nota">I due metodi danno GM diversi ma la stessa stabilità: con la sottrazione Δ·GM′ = ' + mig(NAVE0.delta) + ' × ' + fs(so.GMp, 2) + ' = ' + mig(NAVE0.delta * so.GMp) +
      ' t·m; con l\'imbarco Δ′·GM′ = ' + mig(so.Dp) + ' × ' + fs(so.GMimb, 2) + ' = ' + mig(so.Dp * so.GMimb) + ' t·m.</span>';
    var t1 = preparaTela('g-tempo'); if (t1) disegnaTempo(t1.x, t1.W, t1.H, 1);
    var t2 = preparaTela('g-iter'); if (t2) disegnaIter(t2.x, t2.W, t2.H, 1, im);
  }
  function aggiornaMetodi() { var c = COMP[stato.comp]; im = metodoImbarco(c); so = metodoSottrazione(c); }

  /* ---------- esempio delle slide 22–23 ---------- */
  function esempio() {
    var Lc = parseFloat($('e-l').value), lc = parseFloat($('e-b').value), hc = parseFloat($('e-h').value), T = parseFloat($('e-t').value), TPC = parseFloat($('e-tpc').value);
    if (!(Lc > 0 && lc > 0 && hc > 0 && T > 0 && TPC > 0)) { $('esempio').textContent = 'Scrivi tutti i dati.'; return; }
    var righe = [], v = Lc * lc * Math.min(hc, T), tot = 0, dT = v / TPC / 100;
    righe.push('Volume del locale ' + mig(Lc * lc * hc) + ' m³, ma entrano subito solo ' + mig(v) + ' m³ (fino all\'immersione) → δT = ' + mig(v) + ' / ' + mig(TPC) + ' = ' + f(dT * 100, 1) + ' cm');
    tot += dT;
    for (var i = 0; i < 6 && dT * 100 >= 0.05; i++) {
      var vn = Lc * lc * dT; dT = vn / TPC / 100; tot += dT;
      righe.push('entrano altri ' + f(vn, 1) + ' m³ (' + mig(Lc) + ' × ' + mig(lc) + ' × ' + f(dT * 100 * TPC / (Lc * lc), 3) + ') → δT = ' + f(dT * 100, 1) + ' cm');
    }
    $('esempio').innerHTML = '<ol class="passi">' + righe.map(function (r) { return '<li>' + r + '</li>'; }).join('') + '</ol><p>Sovraimmersione totale ≈ <strong>' + f(tot * 100, 0) + ' cm</strong> (acqua dolce, come nella slide).</p>';
  }

  /* ---------- visore ---------- */
  var BOT = L.righeBottoni([
    [['c-', '◀ Locale', function () { scegli(stato.comp - 1); aggiornaMetodi(); }], ['fq', function () { return !stato.multi ? 'Più falle insieme' : stato.falle[stato.comp] ? 'Togli la falla qui' : 'Falla anche qui'; }, function () { if (!stato.multi) setMulti(true); else falla(stato.comp); }], ['c+', 'Locale ▶', function () { scegli(stato.comp + 1); aggiornaMetodi(); }]],
    [['ap', function () { return stato.aperta ? 'Tampona' : 'Apri la falla'; }, apri, function () { return stato.aperta ? '#7a4a1d' : null; }], ['eq', 'Allaga subito', allagaSubito], ['ri', 'Ricomincia', ricomincia]],
    [['s-', 'Falla −', function () { setS(stato.S - 0.1); }], ['s+', 'Falla +', function () { setS(stato.S + 0.1); }], ['ve', function () { return 'Tempo ×' + stato.veloce; }, function () { stato.veloce = stato.veloce === 1 ? 10 : stato.veloce === 10 ? 60 : 1; L.sporca(); }]],
    [['y-', 'Falla più in basso', function () { setYF(stato.yFalla - 0.5); }], ['y+', 'Falla più in alto', function () { setYF(stato.yFalla + 0.5); }]],
    [['vista', function () { return L.vistaAttuale() === 'falla' ? 'Nave intera' : 'Vicino alla falla'; }, function () { L.vista(L.vistaAttuale() === 'falla' ? 'intera' : 'falla'); }], ['esci', 'Esci dal visore', function () { L.esci(); }, '#7a2330']]
  ], 640);
  function disegnaComandi(p) {
    var x = p.x, e = eq, d = descrivi(), c = COMP[stato.comp];
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 46px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Falla · ' + (stato.falle.filter(Boolean).length > 1 ? stato.falle.filter(Boolean).length + ' locali' : c.nome), 40, 72);
    x.strokeStyle = d.c; x.lineWidth = 4; L.rr(x, 40, 96, 920, 62, 14); x.stroke();
    x.fillStyle = d.c; x.font = '700 30px Atkinson, sans-serif'; x.textBaseline = 'middle'; x.fillText(d.t, 60, 128);
    x.fillStyle = '#b8c7d4'; x.font = '26px Atkinson, sans-serif';
    L.righeTesto(x, d.frase, 920).slice(0, 3).forEach(function (r, i) { x.fillText(r, 40, 190 + i * 31); });
    var v = [['Tempo', ore(stato.tempo)], ['Portata', f(stato.aperta ? portataTot(e) : 0, 2) + ' m³/s'], ['Acqua', mig(e.w) + ' t'], ['Falla S', f(stato.S, 2) + ' m²'],
      ['TA / TF', f(e.a.TA, 2) + ' / ' + f(e.a.TF, 2)], ['φ', f(e.phi, 1) + '°'], ['GM′', fs(e.GM, 2) + ' m'], ['Bordo lib.', f(e.blMin, 2) + ' m']];
    v.forEach(function (q, i) {
      var cx = 40 + (i % 2) * 470, cy = 312 + Math.floor(i / 2) * 44;
      x.font = '27px Atkinson, sans-serif'; x.fillStyle = '#93a7ba'; x.fillText(q[0], cx, cy);
      x.font = '700 30px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; x.fillText(q[1], cx + 170, cy);
    });
    x.font = '25px Atkinson, sans-serif'; x.fillStyle = '#93a7ba';
    x.fillText('Locale scelto: ' + c.nome + ' · falla a ' + f(stato.yFalla, 1) + ' m · μ ' + f(stato.mu, 2) + ' · KG ' + f(NAVE0.KG, 2) + ' m', 40, 500);
    L.disegnaBottoni(p);
    p.tex.needsUpdate = true;
  }
  function disegnaGrafico(p) {
    var x = p.x, W = p.canvas.width, H = p.canvas.height;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 40px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Acqua imbarcata nel tempo', 34, 62);
    x.font = '25px Atkinson, sans-serif'; x.fillStyle = '#93a7ba';
    x.fillText('linea gialla: equilibrio finale, quando dentro l\'acqua arriva al livello del mare', 34, 100);
    x.save(); x.translate(24, 120); disegnaTempo(x, W - 48, H - 144, 2.55); x.restore();
    p.tex.needsUpdate = true;
  }

  var HTML = [
    '<div class="stato" id="stato">—</div>',
    '<p class="frase" id="frase"></p>',
    '<dl class="valori">',
    '<div><dt>Tempo</dt><dd id="v-tempo"></dd></div><div><dt>Portata P</dt><dd id="v-p" style="color:var(--acqua)"></dd></div><div><dt>Battente h</dt><dd id="v-h"></dd></div>',
    '<div><dt>Acqua imbarcata</dt><dd id="v-w"></dd></div><div><dt>Livello dentro</dt><dd id="v-liv"></dd></div><div><dt>Sbandamento</dt><dd id="v-phi"></dd></div>',
    '<div><dt>TA poppa</dt><dd id="v-ta"></dd></div><div><dt>TF prua</dt><dd id="v-tf"></dd></div><div><dt>GM′</dt><dd id="v-gm"></dd></div>',
    '<div><dt>Bordo libero min.</dt><dd id="v-bl"></dd></div>',
    '</dl>',
    '<h2>I compartimenti con la falla</h2>',
    '<div class="riga-btn"><button data-multi="0">Una falla alla volta</button><button data-multi="1">Più falle insieme</button></div>',
    '<p class="nota" id="nota-locali"></p>',
    '<div class="griglia-btn" id="locali"></div>',
    '<p class="nota">Locale scelto: <strong id="nome-scelto"></strong> (per la permeabilità qui sotto e per i due metodi delle slide)</p>',
    '<div class="cursore"><label for="permeabilita">Permeabilità μ del locale scelto (SOLAS II-1, reg. 7-3)</label><select id="permeabilita" class="campo"></select><small>la parte del volume che l\'acqua può occupare, tolto quello che c\'è dentro</small></div>',
    '<h2>La falla</h2>',
    '<div class="cursore"><label for="c-s">Superficie S <output id="o-s"></output></label><input id="c-s" type="range" min="0.01" max="2" step="0.01" value="0.3"><small>puoi scrivere anche valori enormi (fino a 50 m²) per vedere l\'effetto</small></div>',
    '<div class="cursore"><label for="c-yf">Centro della falla <output id="o-yf"></output></label><input id="c-yf" type="range" min="1.8" max="11" step="0.1" value="2.5"></div>',
    '<div class="cursore"><label for="c-k">Coefficiente k <output id="o-k"></output></label><input id="c-k" type="range" min="0.6" max="0.8" step="0.01" value="0.66"><small>attrito con i bordi del foro: fra 0,60 e 0,80, di solito 0,66</small></div>',
    '<h2>La nave integra</h2>',
    '<div class="cursore"><label for="c-delta">Dislocamento della nave integra Δ <output id="o-delta"></output></label><input id="c-delta" type="range" min="6000" max="18000" step="50" value="10000"><small>più è carica, meno bordo libero le resta: basta una stiva allagata per mandare il ponte sott\'acqua</small></div>',
    '<div class="cursore"><label for="c-kg">Baricentro KG della nave <output id="o-kg"></output></label><input id="c-kg" type="range" min="4" max="9" step="0.05" value="6.5"><small>alzalo per vedere quando l\'allagamento fa capovolgere la nave</small></div>',
    '<div class="riga-btn"><button class="primario" id="b-apri">Apri la falla</button><button id="b-subito">Allaga subito</button><button id="b-ri">Ricomincia</button></div>',
    '<div class="riga-btn"><button data-vel="1">Tempo reale</button><button data-vel="10">×10</button><button data-vel="60">×60</button><button data-vel="600">×600</button></div>',
    '<div class="riquadro" id="portata"></div>',
    '<canvas id="g-tempo" class="grafico-falla"></canvas>',
    '<div class="riga-btn"><button data-vista="intera">Nave intera</button><button data-vista="falla">Vicino alla falla</button><button data-vista="prua">Da prua</button><button id="b-trasp">Scafo trasparente</button></div>',
    '<h2>Metodo per imbarco di un carico liquido</h2>',
    '<div class="riquadro" id="imbarco"></div>',
    '<p class="nota">A nave dritta e pari, come nelle slide 16–21: l\'acqua entra fino al galleggiamento, la nave si immerge (con il TPC), entra altra acqua… Ogni passo aggiunge meno del precedente.</p>',
    '<div class="tavola" id="iter"></div>',
    '<p class="nota" id="iter-ris"></p>',
    '<canvas id="g-iter" class="grafico-falla basso"></canvas>',
    '<h2>Metodo per sottrazione di carena</h2>',
    '<div class="riquadro" id="sottr"></div>',
    '<p class="nota">Il peso della nave non cambia: il locale allagato non fa più parte della carena. La nave recupera il volume perso immergendosi (slide 24–29).</p>',
    '<h2>Esempio delle slide 22–23</h2>',
    '<div class="letture cinque"><label for="e-l">L</label><input id="e-l" value="30" inputmode="decimal"><label for="e-b">l</label><input id="e-b" value="10" inputmode="decimal">',
    '<label for="e-h">h</label><input id="e-h" value="20" inputmode="decimal"><label for="e-t">T</label><input id="e-t" value="10" inputmode="decimal">',
    '<label for="e-tpc">TPC</label><input id="e-tpc" value="50" inputmode="decimal"></div>',
    '<div id="esempio"></div>',
    '<details><summary>Come si calcola</summary><ul>',
    '<li>Portata della falla: <span class="formula">P = k·S·√(2·g·h)</span> in m³/s. Quando dentro l\'acqua supera la falla, h è la differenza fra il livello del mare e quello interno.</li>',
    '<li>Imbarco: il peso è <span class="formula">ρ·μ·v</span> con baricentro nel centro del volume allagato; Δ, XG e KG nuovi con Varignon; assetto e immersione dalle carene inclinate longitudinalmente della nave; lo specchio liquido alza G di <span class="formula">ρ·μ·i/Δ′</span>. Finché il locale comunica col mare, i è preso rispetto all\'asse di simmetria della nave (i proprio + a·d²): sbandando, l\'acqua entra ed esce dalla falla. Con la falla tamponata, i è quello proprio dello specchio.</li>',
    '<li>Sbandamento (cisterna laterale): formula a murate verticali <span class="formula">GZ = sin φ (GM + ½·BM·tg²φ)</span> uguale al braccio dell\'acqua imbarcata.</li>',
    '<li>Sottrazione: <span class="formula">δT<sub>M</sub> = v·μ / (A<sub>W</sub> − a·μ)</span>, <span class="formula">B′B″ = v·d / (∇ − v)</span>, <span class="formula">BM′ = I<sub>X′</sub>/∇ − i<sub>X′</sub>/∇</span>.</li>',
    '</ul><p>Semplificazioni: i locali vanno dal doppio fondo (1,5 m) al ponte e la falla ha la stessa superficie e quota in tutti; quando il ponte va sott\'acqua o non c\'è più equilibrio, la nave affonda o si capovolge: il capovolgimento segue l\'equazione del rollio con GZ = KN − KG′·sinθ − TCG·cosθ (KN della nave integra, raggio d\'inerzia e smorzamento scelti da noi, non dalle slide), l\'affondamento è solo un\'animazione; i due metodi nel pannello sono a nave dritta e senza assetto, come nelle slide, mentre la nave nella vasca ha anche l\'assetto.</p></details>'
  ].join('\n');

  var LEGENDA = [
    '<span style="--c:#f4b63f">paratie del locale</span>', '<span style="--c:#1f8fd0">acqua entrata</span>', '<span style="--c:#f0605d">falla</span>'
  ].join('');
  var GUIDA = [
    '<li><strong>Scegli i locali con la falla</strong> (anche più di uno) e la permeabilità: le stive vuote sono «void spaces» (0,95), la sala macchine 0,85.</li>',
    '<li><strong>Esagera:</strong> scrivi nella casella accanto al cursore una falla enorme, allaga tre stive o alza KG: la nave può affondare o capovolgersi.</li>',
    '<li><strong>La falla:</strong> superficie e quota del centro. Se è sopra il galleggiamento l\'acqua non entra.</li>',
    '<li><strong>Apri la falla</strong> e accelera il tempo: guarda la portata calare man mano che il locale si riempie, e la nave immergersi e appopparsi o appruarsi. La cisterna laterale fa anche sbandare.</li>',
    '<li><strong>I due metodi:</strong> sotto trovi le reiterazioni del metodo per imbarco e la formula della sottrazione di carena con i numeri di questa nave. Danno la stessa sovraimmersione.</li>',
    '<li><strong>Nel visore:</strong> pulsanti sul pannello di sinistra; levetta sinistra ←→ per la superficie della falla, levetta destra avanti/indietro per la sua quota.</li>'
  ].join('');
  var AR = '<div class="ar-stato" id="ar-stato">—</div><div class="ar-tasti"><button id="ar-apri">Falla</button><button id="ar-loc">Locale ▶</button><button id="ar-esci">Esci</button></div>';

  L.registra({
    id: 'falla', lezione: '3', menu: 'Lezione 3 · Falla',
    titolo: 'Falla', sottotitolo: 'portata, allagamento, metodo per imbarco e per sottrazione di carena',
    html: HTML, legenda: LEGENDA, guida: GUIDA, arHtml: AR, largo: true,
    bottoni: BOT, vrComandi: disegnaComandi, vrGrafico: disegnaGrafico, tocchi: 'tocca lo scafo per aprire la falla lì', vistaIniziale: 'falla', oltre: { 'c-s': 50, 'c-kg': 14, 'c-delta': 20500 },
    viste: { falla: { z: L.Z_INT, yaw: Math.PI / 2 - 0.35, pitch: 0.12, r: 3.4, t: new THREE.Vector3(0.3, L.ACQUA_Y + 0.1, L.Z_INT) },
      // da prua, per vedere la nave che si rovescia con peso e spinta
      prua: { z: L.Z_INT, yaw: 0.1, pitch: 0.1, r: 9.5, t: new THREE.Vector3(0, L.ACQUA_Y + 0.25, L.Z_INT) } },
    avvia: function () {
      COMP.forEach(function (c) { preparaComp(c); c.muA = c.mu; });
      NAVE0.XG = mod.tavolaRiga(mod.immersione(NAVE0.delta)).XB;      // nave integra pari
      DMAX = mod.idrostatiche(mod.D).delta;
      creaSegni();
      // un tocco sullo scafo apre la falla nel locale toccato, all'altezza del punto toccato
      L.afferrabile([scafo], {
        attivo: function () { return !stato.naufragio; },
        inizio: function (h) {
          var p = scafo.worldToLocal(h.point.clone()), z = p.z / S, y = p.y / S, i = -1;
          COMP.forEach(function (c, j) { if (z >= c.z0 && z <= c.z1 && (c.x0 < -50 || p.x / S >= c.x0 - 1)) i = j; });
          if (i < 0) return;
          setYF(y);
          if (!stato.falle[i] || !stato.multi) falla(i); else scegli(i);
        }
      });
      L.info(segni.G, 'G · peso della nave con l\'acqua imbarcata');
      L.info(segni.B, 'B · spinta: dalla parte alta la coppia rovescia la nave');
      L.orbita.rMin = 0.3;
      $('locali').innerHTML = COMP.map(function (c, i) { return '<button data-comp="' + i + '">' + c.nome + '</button>'; }).join('');
      $('permeabilita').innerHTML = PERM.map(function (q, i) { return '<option value="' + i + '">' + q.t + ' · ' + f(q.v, 2) + '</option>'; }).join('');
      function selPerm() { var i = 3; PERM.forEach(function (q, j) { if (Math.abs(q.v - stato.mu) < 1e-6 && (stato.comp === 4 ? j === 2 : j === 3)) i = j; }); $('permeabilita').value = i; }
      document.querySelectorAll('[data-comp]').forEach(function (b) { b.addEventListener('click', function () { falla(+b.dataset.comp); selPerm(); }); });
      $('c-kg').addEventListener('input', function () { setKG(parseFloat($('c-kg').value)); });
      $('c-delta').addEventListener('input', function () { setDelta(parseFloat($('c-delta').value)); });
      document.querySelectorAll('[data-multi]').forEach(function (b) { b.addEventListener('click', function () { setMulti(b.dataset.multi === '1'); }); });
      $('permeabilita').addEventListener('change', function () { setMu(PERM[+$('permeabilita').value].v); aggiornaMetodi(); });
      $('c-s').addEventListener('input', function () { setS(parseFloat($('c-s').value)); });
      $('c-yf').addEventListener('input', function () { setYF(parseFloat($('c-yf').value)); });
      $('c-k').addEventListener('input', function () { setK(parseFloat($('c-k').value)); });
      $('b-apri').addEventListener('click', apri);
      $('b-subito').addEventListener('click', allagaSubito);
      $('b-ri').addEventListener('click', ricomincia);
      document.querySelectorAll('[data-vel]').forEach(function (b) { b.addEventListener('click', function () { stato.veloce = +b.dataset.vel; L.sporca(); }); });
      document.querySelectorAll('[data-vista]').forEach(function (b) { b.addEventListener('click', function () { if (b.dataset.vista === 'falla') L.VISTE.falla = vistaFalla(); L.vista(b.dataset.vista); }); });
      $('b-trasp').addEventListener('click', function () { stato.trasparente = !stato.trasparente; trasparenza(stato.trasparente); L.sporca(); });
      ['e-l', 'e-b', 'e-h', 'e-t', 'e-tpc'].forEach(function (id) { $(id).addEventListener('input', esempio); });
      $('ar-apri').addEventListener('click', apri);
      $('ar-loc').addEventListener('click', function () { var i = (stato.comp + 1) % COMP.length; stato.falle = COMP.map(function (c, j) { return j === i; }); falla(i); });
      var c0 = parseInt(L.parametri.get('c'), 10);
      stato.comp = c0 >= 0 && c0 < COMP.length ? c0 : 1; stato.mu = COMP[stato.comp].mu;
      stato.falle = COMP.map(function (c, i) { return i === stato.comp; });
      selPerm();
      trasparenza(true);
      ricomincia(); aggiornaMetodi(); esempio();
    },
    scena: aggiornaScena, dom: aggiornaDOM, passo: passo,
    ar: function () { var d = descrivi(); $('ar-stato').textContent = d.t + ' · ' + mig(eq.w) + ' t'; $('ar-stato').style.color = d.c; },
    levette: function (mano, ax, ay, dt) {
      if (mano === 'left' && ax) setS(stato.S + ax * 0.4 * dt);
      if (mano === 'right' && ay) setYF(stato.yFalla - ay * 2 * dt);
    },
    verifica: {
      equilibrio: function (s) { return s.stato.finita && s.stato.Vacqua > 0 && !s.stato.naufragio; },
      laterale: function (s) { return s.stato.finita && s.stato.V[5] > 0; },
      tampona: function (s) { return !s.stato.aperta && !s.stato.finita && s.stato.Vacqua > 0; }
    },
    stato: function () { return { stato: stato, eq: eq, finale: ultimo, imbarco: im, sottrazione: so, COMP: COMP }; }
  });
})();
