/* Modulo «Prova di stabilità» (lezione 7).
   Una pesata e una prova di stabilità complete sulla nave della vasca, scarica:
   1) preparazione (slide 16–17, 24–25): ormeggi in bando, niente vento, cisterne piene o vuote, carichi bloccati, persone sbarcate;
   2) pescaggi e dislocamento (slide 5, 8–10): letture a dritta e a sinistra, immersione media (tre formule), densimetro, Δ = Δ1,025·γ/1,025;
   3) gli otto spostamenti dei pesi con arresti a 1/3 del momento massimo, letti con i pendoli al comando «mark» (slide 18–22, 28);
   4) risultati: retta momento–tanα, GM = p·y/(Δ·tanα), KG, correzioni, nave vacante, costante nave (slide 3–6, 14–15, 26–30). */
(function () {
  'use strict';
  var L = Lab, F = L.F, NAVE = L.NAVE, mod = L.mod, S = L.S;
  var f = L.f, fs = L.fs, mig = L.mig, clamp = L.clamp, $ = L.$;
  var G = F.G, D2R = Math.PI / 180, R2D = 180 / Math.PI;
  var CANTIERE = { delta: 3600, KG: 8.4 };            // light ship del cantiere (dal fascicolo di stabilità)
  var BX = 7.8, BZ = [-2.5, -4.5, -6.5], DIST = 2 * BX;  // pesi sulle rotaie: da −7,8 m a +7,8 m
  var PEND = [{ nome: 'pendolo 1 (al centro)', l: 6 }, { nome: 'pendolo 2 (a prua)', l: 8 }, { nome: 'pendolo 3 (a poppa)', l: 5 }];
  var CISTERNA = { p: 30, z: 1.0, i: 10 * 9 * 9 * 9 / 12, rho: 1.0 };   // acqua dolce nel doppio fondo, 10 × 9 m
  var PERSONE = { p: 2, z: 14 };
  var SOSPESO = { p: 12, l: 15 };                     // imbarcazione appesa alla gru, cavo 15 m

  /* ---------- la nave «vera» della prova (nascosta allo studente fino ai risultati) ---------- */
  var seme = 7;
  function caso() { seme = (seme * 16807) % 2147483647; return (seme - 1) / 2147483646; }
  var vero = null;
  function nuovaNave(primo) {
    if (primo) vero = { delta0: 3680, KG0: 8.62, gamma: 1.015, hog: 0.04, list: 0.15, trim: 0.12 };
    else vero = {
      delta0: Math.round(3600 + 160 * caso() - 20), KG0: Math.round((8.25 + 0.6 * caso()) * 100) / 100,
      gamma: Math.round((1.002 + 0.023 * caso()) * 1000) / 1000, hog: Math.round((0.01 + 0.05 * caso()) * 100) / 100,
      list: Math.round((caso() - 0.5) * 0.6 * 100) / 100, trim: Math.round((caso() * 0.4 - 0.1) * 100) / 100
    };
    riparti();
  }

  var stato = {
    prep: { ormeggi: true, vento: true, cisterna: true, sospeso: true, persone: true },
    p: 8, nPend: 2, formula: 8, veloce: 1,
    mossa: 0, pesi: [-1, -1, -1, 1, 1, 1], partenza: null, tMossa: 0, t: 0, th: 0, om: 0,
    letture: [], storia: []
  };
  // gli otto spostamenti: posizione (−1 sinistra, +1 dritta) dei sei pesi dopo ogni movimento
  var SEQ = [
    [-1, -1, -1, 1, 1, 1], [1, -1, -1, 1, 1, 1], [1, 1, -1, 1, 1, 1], [1, 1, 1, 1, 1, 1], [-1, -1, -1, 1, 1, 1],
    [-1, -1, -1, -1, 1, 1], [-1, -1, -1, -1, -1, 1], [-1, -1, -1, -1, -1, -1], [-1, -1, -1, 1, 1, 1]
  ];
  var NOMI_MOSSE = ['lettura iniziale', '1 · un peso a dritta (1/3)', '2 · due pesi a dritta (2/3)', '3 · tre pesi a dritta (massimo)', '4 · tutti al loro posto',
    '5 · un peso a sinistra (1/3)', '6 · due pesi a sinistra (2/3)', '7 · tre pesi a sinistra (massimo)', '8 · tutti al loro posto'];

  /* ---------- condizione alla prova ---------- */
  function condizione() {
    var v = vero, pr = stato.prep, pesi = 6 * stato.p;
    var lista = [{ nome: 'nave vacante (vera)', p: v.delta0, z: v.KG0 }, { nome: 'pesi della prova (6 × ' + f(stato.p, 1) + ' t)', p: pesi, z: NAVE.D + 0.7 },
      { nome: 'personale della prova', p: PERSONE.p, z: PERSONE.z }, { nome: 'acqua dolce nella cisterna', p: CISTERNA.p, z: CISTERNA.z }];
    if (!pr.persone) lista.push({ nome: 'persone non necessarie rimaste a bordo', p: 4, z: 14 });
    var D = 0, M = 0; lista.forEach(function (q) { D += q.p; M += q.p * q.z; });
    var KG = M / D, D1025 = D * 1.025 / v.gamma, T = mod.immersione(D1025), riga = mod.tavolaRiga(T);
    var GM = riga.KM - KG, FSC = pr.cisterna ? 0 : CISTERNA.i * CISTERNA.rho / D, sosp = pr.sospeso ? 0 : SOSPESO.p * SOSPESO.l / D;
    return { lista: lista, D: D, KG: KG, D1025: D1025, T: T, KM: riga.KM, GMvero: GM, GMeff: GM - FSC - sosp, FSC: FSC, sosp: sosp };
  }
  var cond = null, letture = null;
  function preparaLetture() {
    cond = condizione();
    var v = vero, T = cond.T, t = v.trim, d = v.hog, sb = NAVE.B / 2 * Math.tan(v.list * D2R);
    // inarcamento: estremità più immerse di 3/4 δ, centro meno immerso di 1/4 δ (stesso volume)
    var AD = T + t / 2 + 0.75 * d, AV = T - t / 2 + 0.75 * d, AM = T - 0.25 * d;
    function lett(x) { return Math.round((x + (caso() - 0.5) * 0.008) * 100) / 100; }
    letture = {
      AV: [lett(AV - sb), lett(AV + sb)], AM: [lett(AM - sb), lett(AM + sb)], AD: [lett(AD - sb), lett(AD + sb)],
      dens: [Math.round((v.gamma - 0.001 + 0.002 * caso()) * 1000) / 1000, Math.round((v.gamma - 0.001 + 0.002 * caso()) * 1000) / 1000, Math.round((v.gamma - 0.001 + 0.002 * caso()) * 1000) / 1000]
    };
  }

  /* ---------- pescaggi e dislocamento (lo studente) ---------- */
  var ds = null;
  function draftSurvey() {
    var l = letture, m = function (a) { return (a[0] + a[1]) / 2; };
    var AV = m(l.AV), AM = m(l.AM), AD = m(l.AD);
    var Im = stato.formula === 2 ? (AV + AD) / 2 : stato.formula === 6 ? (AV + 4 * AM + AD) / 6 : (AV + 6 * AM + AD) / 8;
    var riga = mod.tavolaRiga(Im), gamma = (l.dens[0] + l.dens[1] + l.dens[2]) / 3, D = riga.delta * gamma / 1.025;
    ds = { AV: AV, AM: AM, AD: AD, Im: Im, D1025: riga.delta, gamma: gamma, D: D, KB: riga.KB, BM: riga.BM, KM: riga.KM };
  }

  /* ---------- dinamica e momenti ---------- */
  function momentoPesi() {           // t·m, positivo verso dritta
    var M = 0, s = stato;
    for (var i = 0; i < 6; i++) M += s.p * BX * posizione(i);
    return M;
  }
  function posizione(i) {             // posizione del peso i (da −1 a +1) durante lo spostamento
    var s = stato, a = s.partenza ? s.partenza[i] : s.pesi[i], b = s.pesi[i];
    if (a === b || !s.partenza) return b;
    var u = clamp(s.tMossa / 8, 0, 1); u = u * u * (3 - 2 * u);
    return a + (b - a) * u;
  }
  function momentiDisturbo(t) {
    var pr = stato.prep, M = 0;
    if (!pr.vento) M += 30 + 14 * Math.sin(2 * Math.PI * t / 23) + 9 * Math.sin(2 * Math.PI * t / 7.3 + 1);
    if (!pr.sospeso) M += 6 * Math.sin(2 * Math.PI * t / 7.8);
    if (!pr.persone) M += 4 * 6 * Math.sin(2 * Math.PI * t / 41) * Math.sin(2 * Math.PI * t / 17);
    return M;
  }
  function momentoOrmeggi(th) {       // cavi tesati: trattengono la nave, più da un lato
    if (stato.prep.ormeggi) return 0;
    var K = 0.8 * cond.D * Math.max(0.3, cond.GMeff), tt = Math.tan(th);
    return -K * tt / (1 + Math.abs(tt) / 0.025) - (tt > 0 ? 0.4 * K * tt : 0);
  }
  function passo(dt) {
    var s = stato, c = cond, k = mod.k, tempo = dt * s.veloce, n = Math.ceil(tempo / 0.01), h = tempo / n;
    var w0 = Math.sqrt(G * Math.max(0.2, c.GMeff)) / k;
    for (var i = 0; i < n; i++) {
      var Mt = momentoPesi() * Math.cos(s.th) + momentiDisturbo(s.t) + momentoOrmeggi(s.th) - c.D * c.GMeff * Math.sin(s.th);
      var acc = G * Mt / (c.D * k * k) - 2 * 0.15 * w0 * s.om;
      s.om += acc * h; s.th += s.om * h; s.t += h;
      if (s.partenza) { s.tMossa += h; if (s.tMossa > 8) s.partenza = null; }
    }
    var st = s.storia, ult = st.length ? st[st.length - 1][0] : -1;
    if (s.t - ult >= 0.1) { st.push([s.t, Math.tan(s.th)]); while (st[0][0] < s.t - 90) st.shift(); }
    L.sporca();
  }
  function riparti() {
    var s = stato;
    preparaLetture(); draftSurvey();
    s.mossa = 0; s.pesi = SEQ[0].slice(); s.partenza = null; s.tMossa = 0; s.letture = []; s.storia = [];
    // la nave parte con il suo piccolo sbandamento iniziale (la lista)
    s.th = vero.list * D2R * 0; s.om = 0; s.t = 0;
    L.sporca();
  }
  function mossaSeguente() {
    var s = stato;
    if (s.mossa >= 8) return;
    s.mossa++; s.partenza = s.pesi.slice(); s.pesi = SEQ[s.mossa].slice(); s.tMossa = 0;
    L.sporca();
  }
  function mark() {
    var s = stato, tt = Math.tan(s.th), u = [];
    for (var i = 0; i < s.nPend; i++) u.push(Math.round((PEND[i].l * tt + (caso() - 0.5) * 0.001) * 1000));   // mm
    var M = 0; for (var j = 0; j < 6; j++) M += s.p * BX * SEQ[s.mossa][j];
    s.letture[s.mossa] = { M: M, u: u, tan: u.reduce(function (a, v, i) { return a + v / 1000 / PEND[i].l; }, 0) / u.length, inMoto: !!s.partenza, osc: oscillazione() };
    L.sporca();
  }
  function oscillazione() {           // ampiezza delle oscillazioni negli ultimi 10 s (in tanα)
    var st = stato.storia, mn = 1, mx = -1;
    for (var i = st.length - 1; i >= 0 && st[i][0] > stato.t - 10; i--) { mn = Math.min(mn, st[i][1]); mx = Math.max(mx, st[i][1]); }
    return mx > mn ? (mx - mn) / 2 : 0;
  }

  /* ---------- risultati ---------- */
  function risultati() {
    var pts = []; stato.letture.forEach(function (r, i) { if (r) pts.push([r.tan, r.M, i]); });
    var R = { pts: pts, ok: pts.length >= 3 };
    if (!R.ok) return R;
    var n = pts.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
    pts.forEach(function (p) { sx += p[0]; sy += p[1]; sxx += p[0] * p[0]; sxy += p[0] * p[1]; });
    var den = n * sxx - sx * sx;
    if (Math.abs(den) < 1e-12) { R.ok = false; return R; }
    var b = (n * sxy - sx * sy) / den, a = (sy - b * sx) / n, scarto = 0;
    pts.forEach(function (p) { scarto = Math.max(scarto, Math.abs(p[1] - (a + b * p[0]))); });
    var Mmax = 3 * stato.p * DIST;
    R.pend = b; R.int = a; R.scarto = scarto; R.retta = scarto < 0.05 * Mmax && Math.abs(a) < 0.04 * Mmax;
    R.D = ds.D; R.GM = b / ds.D; R.KM = ds.KM; R.KGprova = ds.KM - R.GM;
    R.FSC = stato.prep.cisterna ? 0 : CISTERNA.i * CISTERNA.rho / ds.D;
    R.KGsolido = R.KGprova - R.FSC;
    var tolti = [{ nome: 'pesi della prova', p: 6 * stato.p, z: NAVE.D + 0.7 }, { nome: 'personale della prova', p: PERSONE.p, z: PERSONE.z }, { nome: 'acqua dolce (non fa parte della nave vacante)', p: CISTERNA.p, z: CISTERNA.z }];
    var Dv = R.D, Mv = R.D * R.KGsolido; tolti.forEach(function (q) { Dv -= q.p; Mv -= q.p * q.z; });
    R.tolti = tolti; R.Dvac = Dv; R.KGvac = Mv / Dv; R.costante = Dv - CANTIERE.delta; R.scostamento = R.costante / CANTIERE.delta * 100;
    // GM di ciascuna mossa (non per le letture a momento nullo)
    R.perMossa = pts.map(function (p) { return { i: p[2], GM: Math.abs(p[1]) > 1 && Math.abs(p[0]) > 1e-6 ? p[1] / (ds.D * p[0]) : null }; });
    return R;
  }

  /* ---------- 3D ---------- */
  var blocchi = [], pend = {}, cavi = [], barca, nave = L.nave, scafo = L.scafo;
  function creaSegni() {
    var cemento = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.9 });
    for (var i = 0; i < 6; i++) {
      var b = new THREE.Mesh(new THREE.BoxGeometry(1.4 * S, 1.4 * S, 1.4 * S), cemento);
      L.poppa.add(b); blocchi.push(b);
      var e = L.etichetta(String.fromCharCode(65 + i), i < 3 ? '#f08a5d' : '#5fe0a0', L.poppa, 0.028); b.userData.et = e;
    }
    var rot = new THREE.MeshStandardMaterial({ color: 0x5c6670, roughness: 0.5, metalness: 0.5 });
    BZ.forEach(function (z) {
      [-0.5, 0.5].forEach(function (dz) {
        var r = new THREE.Mesh(new THREE.BoxGeometry(2 * (BX + 0.7) * S, 0.12 * S, 0.12 * S), rot);
        r.position.set(0, (L.quotaPonte(z) + 0.06) * S, (z + dz) * S); L.poppa.add(r);
      });
    });
    // pendolo con portale, vaschetta d'acqua e riga graduata (slide 20, 28)
    var l = PEND[0].l, zp = -0.6, base = L.quotaPonte(zp);
    pend.l = l; pend.sosp = new THREE.Vector3(0, (base + l + 0.9) * S, zp * S);
    var acc = new THREE.MeshStandardMaterial({ color: 0xc7d2dc, roughness: 0.5, metalness: 0.4 });
    [-1.6, 1.6].forEach(function (x) { var m = new THREE.Mesh(new THREE.BoxGeometry(0.15 * S, (l + 1) * S, 0.15 * S), acc); m.position.set(x * S, (base + (l + 1) / 2) * S, zp * S); scafo.add(m); });
    var trav = new THREE.Mesh(new THREE.BoxGeometry(3.4 * S, 0.15 * S, 0.15 * S), acc); trav.position.copy(pend.sosp).add(new THREE.Vector3(0, 0.08 * S, 0)); scafo.add(trav);
    var vasch = new THREE.Mesh(new THREE.BoxGeometry(2.6 * S, 0.5 * S, 0.6 * S), new THREE.MeshStandardMaterial({ color: 0x3fa6dc, transparent: true, opacity: 0.5 }));
    vasch.position.set(0, (base + 0.35) * S, zp * S); scafo.add(vasch);
    var riga = new THREE.Mesh(new THREE.BoxGeometry(2.6 * S, 0.06 * S, 0.12 * S), new THREE.MeshStandardMaterial({ color: 0xf4f0e0 }));
    riga.position.set(0, (base + 0.63) * S, (zp + 0.36) * S); scafo.add(riga);
    for (var t = -12; t <= 12; t++) {
      var tick = new THREE.Mesh(new THREE.BoxGeometry(0.02 * S, (t % 5 ? 0.12 : 0.25) * S, 0.02 * S), new THREE.MeshBasicMaterial({ color: 0x223344 }));
      tick.position.set(t * 0.1 * S, (base + 0.7) * S, (zp + 0.43) * S); scafo.add(tick);
    }
    pend.filo = L.tratteggio(0xffffff, scafo); pend.filo.material.dashSize = 1; pend.filo.material.gapSize = 0;
    pend.massa = new THREE.Mesh(new THREE.SphereGeometry(0.22 * S, 16, 12), new THREE.MeshStandardMaterial({ color: 0xf4b63f, metalness: 0.6, roughness: 0.3 }));
    scafo.add(pend.massa);
    pend.et = L.etichetta('pendolo', '#f4b63f', scafo, 0.03); pend.et.position.set(2.2 * S, (base + l + 1.3) * S, zp * S);
    // imbarcazione appesa alla gru (carico sospeso non bloccato)
    barca = new THREE.Group();
    var scafoB = new THREE.Mesh(new THREE.BoxGeometry(2.4 * S, 1.6 * S, 7 * S), new THREE.MeshStandardMaterial({ color: 0xf08a3d, roughness: 0.6 }));
    barca.add(scafoB); barca.userData.cavo = L.tratteggio(0xdddddd, scafo); barca.visible = false; scafo.add(barca);
    // cavi d'ormeggio verso la banchina (bordo della vasca)
    for (var c = 0; c < 2; c++) { var cv = L.tratteggio(0xffffff, L.mondo); cavi.push(cv); }
  }
  function aggiornaScena() {
    var s = stato, th = s.th;
    mod.imposta(cond.D1025);
    var it = mod.interp(th * R2D);
    L.assetto.position.set(0, 0, 0); L.assetto.rotation.set(0, 0, 0);
    scafo.rotation.set(0, 0, -th); scafo.position.set(-cond.KG * Math.sin(th) * S, -it.w * S, 0);
    blocchi.forEach(function (b, i) {
      var z = BZ[i % 3], x = posizione(i) * BX, sollevato = s.partenza && s.partenza[i] !== s.pesi[i] ? Math.sin(Math.PI * clamp(s.tMossa / 8, 0, 1)) * 1.2 : 0;
      b.position.set(x * S, (L.quotaPonte(z) + 0.82 + sollevato) * S, z * S);
      b.userData.et.position.set(x * S, (L.quotaPonte(z) + 2.2 + sollevato) * S, z * S);
    });
    // il pendolo resta verticale nel mondo: nel riferimento della nave devia di θ
    var l = pend.l, sp = pend.sosp, mx = sp.x + l * Math.sin(th) * S, my = sp.y - l * Math.cos(th) * S;
    pend.massa.position.set(mx, my, sp.z);
    L.segmento(pend.filo, sp, new THREE.Vector3(mx, my, sp.z));
    // carico sospeso
    barca.visible = !s.prep.sospeso;
    if (barca.visible) {
      var ag = new THREE.Vector3(-6 * S, (NAVE.D + 20) * S, 14 * S), sw = th + 0.12 * Math.sin(2 * Math.PI * s.t / 7.8);
      barca.position.set(ag.x + SOSPESO.l * Math.sin(sw) * S, ag.y - SOSPESO.l * Math.cos(sw) * S, ag.z);
      L.segmento(barca.userData.cavo, ag, barca.position.clone().add(new THREE.Vector3(0, 0.8 * S, 0)));
    }
    // ormeggi: tesati (rossi, dritti) o in bando
    cavi.forEach(function (cv, i) {
      var zw = nave.position.z + (i ? -2.5 : -0.3), dx = -NAVE.B / 2 * S - 0.02;
      var a = new THREE.Vector3(dx + scafo.position.x, L.ACQUA_Y + (NAVE.D - it.w - 1) * S, zw), b = new THREE.Vector3(-2.2, L.ACQUA_Y + 0.12, zw);
      L.segmento(cv, a, b);
      cv.material.color.set(s.prep.ormeggi ? 0x7cc4f0 : 0xf0605d);
      cv.material.dashSize = s.prep.ormeggi ? 0.02 : 1; cv.material.gapSize = s.prep.ormeggi ? 0.015 : 0;
    });
  }

  /* ---------- parole ---------- */
  function descrivi() {
    var s = stato, tt = Math.tan(s.th), osc = oscillazione();
    if (s.partenza) return { t: 'PESI IN MOVIMENTO · ' + NOMI_MOSSE[s.mossa], c: '#f4b63f', frase: 'La gru porta i pesi da un lato all\'altro sulle rotaie. Aspetta che la nave sia ferma prima del «mark».' };
    var u = PEND[0].l * tt * 1000, fermo = osc * PEND[0].l * 1000 < 3;
    var r = { t: NOMI_MOSSE[s.mossa].toUpperCase() + (fermo ? ' · NAVE FERMA' : ' · LA NAVE OSCILLA'), c: fermo ? '#5fe0a0' : '#f08a3d' };
    r.frase = 'Pendolo 1 (' + PEND[0].l + ' m): deflessione ' + fs(u, 0) + ' mm, oscillazione ±' + f(osc * PEND[0].l * 1000, 1) + ' mm. ' +
      (fermo ? 'Stazione di controllo: «standby»… «mark»!' : 'Aspetta: se leggi adesso la lettura è sbagliata.') +
      (s.letture[s.mossa] ? ' Lettura registrata.' : '');
    return r;
  }

  /* ---------- grafici ---------- */
  function tela(id) {
    var t = $(id), dpr = Math.min(window.devicePixelRatio || 1, 2), W = t.clientWidth, H = t.clientHeight;
    if (!W) return null;
    if (t.width !== Math.round(W * dpr)) { t.width = Math.round(W * dpr); t.height = Math.round(H * dpr); }
    var x = t.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    return { x: x, W: W, H: H };
  }
  function scrivi(x, k, s, px, py, col, al, peso) { x.fillStyle = col; x.font = (peso || '') + ' ' + (11 * k) + 'px Atkinson, sans-serif'; x.textAlign = al || 'left'; x.textBaseline = 'middle'; x.fillText(s, px, py); }
  function disegnaPendolo(x, X0, Y0, W, H, k) {
    var s = stato, l = PEND[0].l, st = s.storia;
    x.save(); x.translate(X0, Y0);
    x.fillStyle = '#0a1520'; L.rr(x, 0, 0, W, H, 10 * k); x.fill();
    // a sinistra la riga graduata con la massa
    var rw = W * 0.36, cx = rw / 2, top = 20 * k, base = H - 30 * k, len = base - top - 10 * k, sc = rw * 0.42 / 0.3;   // ±300 mm sulla riga
    var u = l * Math.tan(s.th), mxp = cx + clamp(u, -0.32, 0.32) * sc;
    x.strokeStyle = '#c7d2dc'; x.lineWidth = 1.5 * k; x.beginPath(); x.moveTo(cx, top); x.lineTo(mxp, base - 8 * k); x.stroke();
    x.fillStyle = 'rgba(63,166,220,0.35)'; x.fillRect(cx - rw * 0.45, base - 16 * k, rw * 0.9, 18 * k);
    x.fillStyle = '#f4f0e0'; x.fillRect(cx - rw * 0.45, base + 3 * k, rw * 0.9, 9 * k);
    x.fillStyle = '#223344';
    for (var m = -300; m <= 300; m += 50) { var px = cx + m / 1000 * sc; x.fillRect(px - 0.5 * k, base + 3 * k, k, m % 100 ? 4 * k : 8 * k); }
    x.fillStyle = '#f4b63f'; x.beginPath(); x.arc(mxp, base - 8 * k, 6 * k, 0, 7); x.fill();
    scrivi(x, k, 'u = ' + fs(u * 1000, 0) + ' mm', cx, H - 9 * k, '#f4b63f', 'center', '700');
    scrivi(x, k, 'l = ' + l + ' m', cx + 6 * k, top + 6 * k, '#93a7ba');
    // a destra la deflessione nel tempo
    var gx = rw + 34 * k, gw = W - gx - 10 * k, gt = 18 * k, gh = H - gt - 22 * k;
    var vals = st.map(function (p) { return p[1] * l * 1000; }), mx = 20;
    vals.forEach(function (v) { mx = Math.max(mx, Math.abs(v)); }); mx = Math.ceil(mx / 50) * 50;
    var t1 = Math.max(90, s.t), t0 = t1 - 90;
    function X(t) { return gx + (t - t0) / 90 * gw; } function Y(v) { return gt + gh / 2 - v / mx * gh / 2; }
    x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = k;
    [-mx, 0, mx].forEach(function (v) { x.beginPath(); x.moveTo(gx, Y(v)); x.lineTo(gx + gw, Y(v)); x.stroke(); scrivi(x, k, fs(v, 0), gx - 4 * k, Y(v), '#93a7ba', 'right'); });
    x.strokeStyle = '#f4b63f'; x.lineWidth = 2 * k; x.beginPath();
    st.forEach(function (p, i) { var y = Y(p[1] * l * 1000); if (i === 0) x.moveTo(X(p[0]), y); else x.lineTo(X(p[0]), y); }); x.stroke();
    scrivi(x, k, 'deflessione del pendolo 1 (mm), ultimi 90 s', gx, 9 * k, '#cfe0ef', 'left', '700');
    x.restore();
  }
  function disegnaRetta(x, X0, Y0, W, H, k) {
    var R = risultati(), Mmax = 3 * stato.p * DIST * 1.15, tmax = 0.001;
    R.pts.forEach(function (p) { tmax = Math.max(tmax, Math.abs(p[0])); }); tmax *= 1.2; tmax = Math.max(tmax, Mmax / (cond.D * Math.max(0.3, cond.GMeff)) * 1.1);
    x.save(); x.translate(X0, Y0);
    x.fillStyle = '#0a1520'; L.rr(x, 0, 0, W, H, 10 * k); x.fill();
    var ml = 46 * k, mr = 12 * k, mt = 22 * k, mb = 26 * k, w = W - ml - mr, h = H - mt - mb;
    function X(t) { return ml + (t + tmax) / (2 * tmax) * w; } function Y(M) { return mt + h / 2 - M / Mmax * h / 2; }
    x.strokeStyle = 'rgba(255,255,255,0.3)'; x.lineWidth = k;
    x.beginPath(); x.moveTo(ml, Y(0)); x.lineTo(ml + w, Y(0)); x.moveTo(X(0), mt); x.lineTo(X(0), mt + h); x.stroke();
    scrivi(x, k, mig(Mmax / 1.15) + ' t·m', ml - 4 * k, Y(Mmax / 1.15), '#93a7ba', 'right'); scrivi(x, k, mig(-Mmax / 1.15), ml - 4 * k, Y(-Mmax / 1.15), '#93a7ba', 'right');
    scrivi(x, k, f(-tmax / 1.2, 3), X(-tmax / 1.2), mt + h + 9 * k, '#93a7ba', 'center'); scrivi(x, k, f(tmax / 1.2, 3), X(tmax / 1.2), mt + h + 9 * k, '#93a7ba', 'center');
    scrivi(x, k, 'tan α = u / l', ml + w / 2, H - 7 * k, '#93a7ba', 'center');
    scrivi(x, k, 'momento sbandante p·y (t·m)', ml + 2 * k, 10 * k, '#cfe0ef', 'left', '700');
    if (R.ok) {
      x.strokeStyle = R.retta ? '#5fe0a0' : '#f08a3d'; x.lineWidth = 2 * k; x.beginPath();
      x.moveTo(X(-tmax), Y(R.int - R.pend * tmax)); x.lineTo(X(tmax), Y(R.int + R.pend * tmax)); x.stroke();
      scrivi(x, k, 'pendenza = Δ·GM = ' + mig(R.pend) + ' t·m', ml + w - 2 * k, 10 * k, R.retta ? '#5fe0a0' : '#f08a3d', 'right', '700');
    }
    R.pts.forEach(function (p) {
      x.fillStyle = stato.letture[p[2]].inMoto || stato.letture[p[2]].osc * PEND[0].l * 1000 >= 3 ? '#f0605d' : '#ffffff';
      x.beginPath(); x.arc(X(p[0]), Y(p[1]), 4.5 * k, 0, 7); x.fill();
      scrivi(x, k * 0.9, String(p[2]), X(p[0]) + 6 * k, Y(p[1]) - 7 * k, '#cfe0ef');
    });
    x.restore();
  }

  /* ---------- pannello ---------- */
  function riga(a) { return '<tr>' + a.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }
  function aggiornaDOM() {
    var s = stato, d = descrivi(), st = $('stato');
    st.textContent = d.t; st.style.color = d.c; $('frase').textContent = d.frase;
    $('v-mossa').textContent = s.mossa + ' / 8'; $('v-m').textContent = fs(momentoPesi(), 0) + ' t·m';
    $('v-a').textContent = fs(s.th * R2D, 2) + '°'; $('v-u').textContent = fs(PEND[0].l * Math.tan(s.th) * 1000, 0) + ' mm';
    // preparazione
    Object.keys(s.prep).forEach(function (k) { $('p-' + k).checked = s.prep[k]; });
    var Mmax = 3 * s.p * DIST, amax = Math.atan(Mmax / (cond.D * Math.max(0.05, cond.GMvero))) * R2D;
    $('o-p').textContent = f(s.p, 1) + ' t';
    $('info-pesi').innerHTML = 'Pesi: 6 × ' + f(s.p, 1) + ' t = ' + f(6 * s.p, 0) + ' t (' + f(6 * s.p / cond.D * 100, 2) + '% di Δ). Corsa sulle rotaie y = ' + f(DIST, 1) + ' m, momento massimo 3·p·y = ' + mig(Mmax) + ' t·m. ' +
      'Sbandamento atteso al massimo ≈ ' + f(amax, 1) + '° ' + (amax >= 1 && amax <= 4 ? '<span class="ok">tra 1° e 4°</span>' : '<span class="no">fuori da 1°–4° (slide 18)</span>') +
      '. Deflessione del pendolo più corto: ' + mig(Math.min.apply(null, PEND.slice(0, s.nPend).map(function (p) { return p.l; })) * Math.tan(amax * D2R) * 1000) + ' mm ' +
      (Math.min.apply(null, PEND.slice(0, s.nPend).map(function (p) { return p.l; })) * Math.tan(amax * D2R) >= 0.15 ? '<span class="ok">≥ 15 cm</span>' : '<span class="no">meno di 15 cm (slide 20)</span>');
    // draft survey
    var l = letture;
    $('pescaggi').innerHTML = '<tr><th></th><th>sinistra</th><th>dritta</th><th>media</th></tr>' +
      riga(['AV (prua)', f(l.AV[0], 2), f(l.AV[1], 2), '<strong>' + f(ds.AV, 3) + '</strong>']) + riga(['AM (centro)', f(l.AM[0], 2), f(l.AM[1], 2), '<strong>' + f(ds.AM, 3) + '</strong>']) + riga(['AD (poppa)', f(l.AD[0], 2), f(l.AD[1], 2), '<strong>' + f(ds.AD, 3) + '</strong>']);
    var fm = s.formula === 2 ? '(AV + AD) / 2' : s.formula === 6 ? '(AV + 4·AM + AD) / 6' : '(AV + 6·AM + AD) / 8';
    $('calc-ds').innerHTML = 'I<sub>M</sub> = ' + fm + ' = <strong>' + f(ds.Im, 3) + ' m</strong> · inarcamento o insellamento: AM − (AV + AD)/2 = ' + fs((ds.AM - (ds.AV + ds.AD) / 2) * 100, 1) + ' cm<br>' +
      'Densimetro a prora, al centro, a poppa: ' + l.dens.map(function (v) { return f(v, 3); }).join(' · ') + ' → γ = <strong>' + f(ds.gamma, 4) + ' t/m³</strong><br>' +
      'Dalla tavola delle carene dritte a ' + f(ds.Im, 3) + ' m: Δ<sub>1,025</sub> = ' + mig(ds.D1025) + ' t, KB = ' + f(ds.KB, 2) + ' m, BM = ' + f(ds.BM, 2) + ' m, KM = ' + f(ds.KM, 2) + ' m<br>' +
      'Δ = Δ<sub>1,025</sub>·γ / 1,025 = ' + mig(ds.D1025) + '·' + f(ds.gamma, 4) + ' / 1,025 = <strong>' + mig(ds.D) + ' t</strong>';
    document.querySelectorAll('[data-formula]').forEach(function (b) { b.classList.toggle('attivo', +b.dataset.formula === s.formula); });
    document.querySelectorAll('[data-npend]').forEach(function (b) { b.classList.toggle('attivo', +b.dataset.npend === s.nPend); });
    $('b-veloce').classList.toggle('attivo', s.veloce > 1);
    $('b-mossa').disabled = s.mossa >= 8;
    $('b-mossa').textContent = s.mossa >= 8 ? 'Prova finita' : 'Movimento ' + (s.mossa + 1) + ': ' + NOMI_MOSSE[s.mossa + 1].replace(/^\d · /, '');
    // tabella delle letture
    var h = '<tr><th>#</th><th>p·y (t·m)</th>' + PEND.slice(0, s.nPend).map(function (p, i) { return '<th>u' + (i + 1) + ' (mm)</th>'; }).join('') + '<th>tan α</th><th>GM</th></tr>';
    for (var i = 0; i <= 8; i++) {
      var r = s.letture[i];
      h += '<tr' + (i === s.mossa ? ' class="corrente"' : '') + '><td>' + i + '</td>' + (r ? '<td>' + fs(r.M, 0) + '</td>' + r.u.map(function (v) { return '<td>' + fs(v, 0) + '</td>'; }).join('') + '<td>' + f(r.tan, 4) + '</td><td>' + (Math.abs(r.M) > 1 && Math.abs(r.tan) > 1e-5 ? f(r.M / (ds.D * r.tan), 3) : '—') + '</td>' :
        '<td colspan="' + (s.nPend + 3) + '" style="color:#6d8193">' + NOMI_MOSSE[i] + '</td>') + '</tr>';
    }
    $('letture').innerHTML = h;
    var R = risultati();
    $('risultati').innerHTML = !R.ok ? 'Servono almeno tre letture, con momenti diversi, per tracciare la retta.' :
      (R.retta ? '<span class="ok">I punti stanno su una retta: la prova è valida (slide 22).</span>' : '<span class="no">I punti non stanno su una retta che passa per l\'origine (scarto massimo ' + mig(R.scarto) + ' t·m): qualcosa disturba la prova. Controlla la preparazione o le letture fatte a nave non ferma.</span>') + '<br>' +
      'GM = p·y / (Δ·tan α) = pendenza / Δ = ' + mig(R.pend) + ' / ' + mig(R.D) + ' = <strong>' + f(R.GM, 3) + ' m</strong><br>' +
      'KG alla prova = KM − GM = ' + f(R.KM, 3) + ' − ' + f(R.GM, 3) + ' = <strong>' + f(R.KGprova, 3) + ' m</strong><br>' +
      (R.FSC ? 'Correzione per la superficie libera della cisterna lasca: i·ρ/Δ = ' + f(R.FSC, 3) + ' m → KG = ' + f(R.KGsolido, 3) + ' m<br>' : '') +
      'Sbarco dei pesi non della nave vacante: ' + R.tolti.map(function (q) { return q.nome + ' ' + f(q.p, 0) + ' t a ' + f(q.z, 1) + ' m'; }).join('; ') + '<br>' +
      '<strong>Nave vacante: Δ = ' + mig(R.Dvac) + ' t, KG = ' + f(R.KGvac, 2) + ' m</strong><br>' +
      'Light ship del cantiere: ' + mig(CANTIERE.delta) + ' t, KG ' + f(CANTIERE.KG, 2) + ' m → costante nave ' + fs(R.costante, 0) + ' t (' + fs(R.scostamento, 1) + '%) ' +
      (Math.abs(R.scostamento) > 2 ? '<span class="no">oltre il 2%: per una nave passeggeri bisognerebbe rifare la prova (slide 6)</span>' : '<span class="ok">entro il 2%</span>');
    $('verita').innerHTML = 'Nella simulazione la nave vacante vera è di ' + mig(vero.delta0) + ' t con KG ' + f(vero.KG0, 2) + ' m. ' + (R.ok ? 'Il tuo risultato: ' + fs(R.Dvac - vero.delta0, 0) + ' t e ' + fs((R.KGvac - vero.KG0) * 100, 1) + ' cm di errore su KG.' : '');
    var a = tela('pendolo'); if (a) disegnaPendolo(a.x, 0, 0, a.W, a.H, 1);
    var b = tela('retta'); if (b) disegnaRetta(b.x, 0, 0, b.W, b.H, 1);
  }

  /* ---------- comandi ---------- */
  var BOT = L.righeBottoni([
    [['mo', function () { return stato.mossa >= 8 ? 'Prova finita' : 'Movimento ' + (stato.mossa + 1); }, mossaSeguente], ['mk', 'Mark!', mark, '#2e7d4f']],
    [['ve', function () { return stato.veloce > 1 ? 'Velocità ×1' : 'Velocità ×5'; }, function () { stato.veloce = stato.veloce > 1 ? 1 : 5; }], ['ri', 'Ricomincia la prova', riparti]],
    [['or', function () { return stato.prep.ormeggi ? 'Ormeggi: in bando' : 'Ormeggi: tesati'; }, function () { stato.prep.ormeggi = !stato.prep.ormeggi; riparti(); }],
      ['vn', function () { return stato.prep.vento ? 'Vento: assente' : 'Vento: c\'è'; }, function () { stato.prep.vento = !stato.prep.vento; riparti(); }]],
    [['esci', 'Esci dal visore', function () { L.esci(); }, '#7a2330']]
  ], 640);
  function disegnaComandi(p) {
    var x = p.x, d = descrivi(), s = stato;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 46px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Prova di stabilità', 40, 72);
    x.strokeStyle = d.c; x.lineWidth = 4; L.rr(x, 40, 96, 920, 62, 14); x.stroke();
    x.fillStyle = d.c; x.font = '700 25px Atkinson, sans-serif'; x.textBaseline = 'middle'; x.fillText(d.t, 60, 128);
    x.fillStyle = '#b8c7d4'; x.font = '24px Atkinson, sans-serif';
    L.righeTesto(x, d.frase, 920).slice(0, 4).forEach(function (r, i) { x.fillText(r, 40, 188 + i * 30); });
    var R = risultati(), v = [['Movimento', s.mossa + ' / 8'], ['p·y', fs(momentoPesi(), 0) + ' t·m'], ['α', fs(s.th * R2D, 2) + '°'], ['u pendolo', fs(PEND[0].l * Math.tan(s.th) * 1000, 0) + ' mm'],
      ['GM', R.ok ? f(R.GM, 3) + ' m' : '—'], ['KG vacante', R.ok ? f(R.KGvac, 2) + ' m' : '—']];
    v.forEach(function (q, i) {
      var cx = 40 + (i % 2) * 470, cy = 340 + Math.floor(i / 2) * 44;
      x.font = '27px Atkinson, sans-serif'; x.fillStyle = '#93a7ba'; x.fillText(q[0], cx, cy);
      x.font = '700 29px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; x.fillText(q[1], cx + 190, cy);
    });
    L.disegnaBottoni(p);
    p.tex.needsUpdate = true;
  }
  function disegnaGrafico(p) {
    var x = p.x, W = p.canvas.width, H = p.canvas.height;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 40px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Pendolo e retta della prova', 34, 62);
    var h = (H - 120) / 2;
    disegnaPendolo(x, 24, 84, W - 48, h, 2.2);
    disegnaRetta(x, 24, 100 + h, W - 48, h, 2.2);
    p.tex.needsUpdate = true;
  }

  var PREP = [
    ['ormeggi', 'Ormeggi in bando, collegamenti a terra tolti (slide 17, 24)'],
    ['vento', 'Assenza di vento, acqua calma (slide 12, 24)'],
    ['cisterna', 'Cisterne piene o vuote: nessuna superficie libera (slide 16)'],
    ['sospeso', 'Carichi sospesi e rotolanti bloccati (slide 25, 27)'],
    ['persone', 'Persone non necessarie sbarcate (slide 16, 25)']
  ];
  var HTML = [
    '<div class="stato" id="stato">—</div>',
    '<p class="frase" id="frase"></p>',
    '<dl class="valori">',
    '<div><dt>Movimento</dt><dd id="v-mossa"></dd></div><div><dt>Momento p·y</dt><dd id="v-m"></dd></div><div><dt>Sbandamento α</dt><dd id="v-a"></dd></div><div><dt>Pendolo 1</dt><dd id="v-u" style="color:#f4b63f"></dd></div>',
    '</dl>',
    '<canvas class="grafico-prova" id="pendolo"></canvas>',
    '<div class="riga-btn"><button id="b-mossa">Movimento 1</button><button id="b-mark" class="primario">Mark!</button><button id="b-veloce">Velocità ×5</button></div>',
    '<h2>1 · Preparazione</h2>',
    '<p class="nota">Togli una spunta per vedere che cosa succede alla prova se quella regola non è rispettata. La prova ricomincia.</p>',
    PREP.map(function (q) { return '<label class="spunta"><input type="checkbox" id="p-' + q[0] + '" checked> ' + q[1] + '</label>'; }).join(''),
    '<div class="cursore"><label for="c-p">Massa di ciascun peso (pani di cemento) <output id="o-p"></output></label><input id="c-p" type="range" min="2" max="16" step="0.5" value="8"></div>',
    '<div class="cursore"><label>Pendoli</label><div class="riga-btn"><button data-npend="1">1</button><button data-npend="2">2 (obbligatori)</button><button data-npend="3">3 (raccomandati)</button></div><small>lunghezze 6, 8 e 5 m. Con un solo pendolo servono altri strumenti (tubi a U, inclinometri)</small></div>',
    '<div class="riquadro" id="info-pesi"></div>',
    '<h2>2 · Pescaggi e dislocamento</h2>',
    '<table class="criteri" id="pescaggi"></table>',
    '<div class="riga-btn"><button data-formula="2">(AV + AD)/2</button><button data-formula="6">(AV + 4AM + AD)/6</button><button data-formula="8">(AV + 6AM + AD)/8</button></div>',
    '<div class="riquadro" id="calc-ds"></div>',
    '<p class="nota">La media tra dritta e sinistra toglie lo sbandamento; le formule con AM tengono conto dell\'inarcamento o dell\'insellamento (slide 5, 9).</p>',
    '<h2>3 · Gli otto movimenti dei pesi</h2>',
    '<p class="nota">Sei pesi su rotaie, tre per lato. Per ogni movimento: aspetta che la nave sia ferma (guarda la traccia del pendolo: circa un minuto, pochi secondi con ×5), poi «mark». Arresti ogni 1/3 del momento massimo su ciascun lato (slide 21).</p>',
    '<table class="criteri letture" id="letture"></table>',
    '<canvas class="grafico-prova" id="retta"></canvas>',
    '<p class="nota">Punti bianchi: letture a nave ferma. Rossi: letture fatte mentre la nave si muoveva.</p>',
    '<h2>4 · Risultati</h2>',
    '<div class="riquadro" id="risultati"></div>',
    '<div class="riga-btn"><button id="b-ricomincia">Ricomincia la prova</button><button id="b-nuova">Un\'altra nave</button></div>',
    '<details><summary>Svela la nave vera</summary><p id="verita"></p></details>',
    '<details><summary>Come si calcola</summary><ul>',
    '<li>Equilibrio fra momento sbandante e momento di stabilità (slide 13–15): <span class="formula">Δ·GM·sin α = p·y·cos α</span> → <span class="formula">GM = p·y / (Δ·tan α)</span>, con <span class="formula">tan α = u / l</span> (slide 28).</li>',
    '<li>La pendenza della retta momento–tan α è Δ·GM: usarla al posto di una sola lettura media gli errori.</li>',
    '<li>Δ dalla tavola delle carene dritte all\'immersione media, corretto per la densità (slide 10); KM = KB + BM dalla stessa tavola (slide 26).</li>',
    '<li>Nave vacante: si tolgono i pesi della prova, il personale e i liquidi che non ne fanno parte, con il teorema dei momenti (slide 27, 30).</li>',
    '<li>Non nelle slide, scelti da me: i dati della nave vera (light ship del cantiere 3600 t e KG 8,40 m; nave vera più pesante, KG più alto), la correzione per la superficie libera i·ρ/Δ, l\'effetto di ormeggi, vento e carico sospeso, l\'assetto trascurato nell\'entrare nella tavola.</li>',
    '</ul></details>'
  ].join('\n');
  var LEGENDA = ['<span style="--c:#f08a5d">pesi A, B, C</span>', '<span style="--c:#5fe0a0">pesi D, E, F</span>', '<span style="--c:#f4b63f">pendolo</span>'].join('');
  var GUIDA = [
    '<li><strong>Preparazione:</strong> la nave è pronta per la prova; puoi togliere una regola alla volta per vederne l\'effetto.</li>',
    '<li><strong>Pescaggi:</strong> leggi le scale, scegli la formula dell\'immersione media e ricava Δ con la densità misurata.</li>',
    '<li><strong>Movimenti:</strong> «Movimento» fa spostare i pesi, «Mark!» registra i pendoli. Aspetta che la nave sia ferma.</li>',
    '<li><strong>Risultati:</strong> la retta dà GM; poi KG, le correzioni, la nave vacante e la costante nave.</li>',
    '<li><strong>Nel visore:</strong> pulsanti sul pannello di sinistra, pendolo e retta su quello di destra.</li>'
  ].join('');

  L.registra({
    id: 'prova', lezione: '7', menu: 'Lezione 7 · Prova di stabilità',
    titolo: 'Prova di stabilità', sottotitolo: 'pesata, draft survey e inclining test',
    html: HTML, legenda: LEGENDA, guida: GUIDA, largo: true,
    bottoni: BOT, vrComandi: disegnaComandi, vrGrafico: disegnaGrafico, tocchi: 'tocca un peso per la mossa seguente, il pendolo per leggerlo', vistaIniziale: 'prova', oltre: { 'c-p': 100 },
    viste: { prova: { z: L.Z_SEZ, yaw: 0.32, pitch: 0.28, r: 3.4, t: new THREE.Vector3(0, L.ACQUA_Y + 0.55, L.Z_SEZ - 0.3), sezione: true } },
    avvia: function () {
      creaSegni();
      // un tocco su un peso fa la mossa seguente della prova; un tocco sul pendolo legge la deflessione
      L.afferrabile(blocchi, { priorita: 1, inizio: function () { mossaSeguente(); } });
      L.afferrabile([pend.massa], { priorita: 1, inizio: function () { mark(); } });
      blocchi.forEach(function (b, i) { L.info(b.userData.et, function () { return 'peso ' + String.fromCharCode(65 + i) + ' · ' + f(stato.p, 1) + ' t · tocca un peso per la mossa seguente'; }); });
      L.info(pend.et, 'pendolo: toccalo per leggere la deflessione');
      nuovaNave(true);
      PREP.forEach(function (q) { $('p-' + q[0]).addEventListener('change', function () { stato.prep[q[0]] = $('p-' + q[0]).checked; riparti(); }); });
      $('c-p').addEventListener('input', function () { stato.p = parseFloat($('c-p').value); riparti(); });
      document.querySelectorAll('[data-npend]').forEach(function (b) { b.addEventListener('click', function () { stato.nPend = +b.dataset.npend; stato.letture = []; L.sporca(); }); });
      document.querySelectorAll('[data-formula]').forEach(function (b) { b.addEventListener('click', function () { stato.formula = +b.dataset.formula; draftSurvey(); L.sporca(); }); });
      $('b-mossa').addEventListener('click', mossaSeguente);
      $('b-mark').addEventListener('click', mark);
      $('b-veloce').addEventListener('click', function () { stato.veloce = stato.veloce > 1 ? 1 : 5; L.sporca(); });
      $('b-ricomincia').addEventListener('click', riparti);
      $('b-nuova').addEventListener('click', function () { nuovaNave(false); });
    },
    scena: aggiornaScena, dom: aggiornaDOM, passo: passo,
    ar: function () { var d = descrivi(), e = $('ar-stato'); if (e) { e.textContent = d.t; e.style.color = d.c; } },
    verifica: {
      pronta: function (s) { var p = s.stato.prep; return Object.keys(p).every(function (k) { return !p[k]; }); },
      otto: function (s) { return s.stato.mossa >= 8; },
      retta: function (s) { if (s.stato.mossa < 8) return false; var r = s.risultati(); return r && r.ok && r.retta; }
    },
    stato: function () { return { stato: stato, cond: cond, ds: ds, vero: vero, risultati: risultati, mark: mark, mossa: mossaSeguente }; }
  });
})();
