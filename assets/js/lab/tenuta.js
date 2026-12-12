/* Modulo «Tenuta al mare» (lezione 6).
   I sei moti della nave (slide 3–6); il periodo di rollio T = 2π·√(I/(Δ·GM)) con I = Σ m·r² (slide 8);
   la nave che rolla nell'onda al traverso: nave cedevole, nave dura, rollio sincrono (slide 7–10);
   alette antirollio, pinne stabilizzatrici, casse antirollio flume e a U (slide 11–16);
   il moto ondoso: λ ≈ 1,56·T², c = λ/T, pendio H/λ, altezza significativa, scale Douglas e Beaufort (slide 20–35). */
(function () {
  'use strict';
  var L = Lab, F = L.F, NAVE = L.NAVE, mod = L.mod, S = L.S, COL = L.COL;
  var f = L.f, fs = L.fs, mig = L.mig, clamp = L.clamp, $ = L.$;
  var G = F.G, D2R = Math.PI / 180, R2D = 180 / Math.PI, DUEPI = 2 * Math.PI;
  var DELTA = 10000, K0 = 0.4 * NAVE.B;          // raggio d'inerzia del resto della nave (≈ 0,4·B)
  var TX = 2.2, TZ0 = -0.85, TZ1 = -13.2;         // vasca (come in lab.js)

  var DOUGLAS = [
    ['Calmo', 'calm - glassy', 0, 0, 0], ['Quasi calmo', 'calm - rippled', 0, 0.1, 0.1], ['Poco mosso', 'smooth', 0.1, 0.5, 0.3],
    ['Mosso', 'slight', 0.5, 1.25, 0.9], ['Molto mosso', 'moderate', 1.25, 2.5, 1.9], ['Agitato', 'rough', 2.5, 4, 3.25],
    ['Molto agitato', 'very rough', 4, 6, 5], ['Grosso', 'high', 6, 9, 7.5], ['Molto grosso', 'very high', 9, 14, 11.5], ['Tempestoso', 'phenomenal', 14, null, 15]
  ];
  var BEAUFORT = [['Calma', '0 - 1', '0 - 1'], ['Bava di vento', '1 - 3', '1 - 5'], ['Brezza leggera', '4 - 6', '6 - 11'], ['Brezza', '7 - 10', '12 - 19'],
    ['Brezza vivace', '11 - 16', '20 - 28'], ['Brezza tesa', '17 - 21', '29 - 38'], ['Vento fresco', '22 - 27', '39 - 49'], ['Vento forte', '28 - 33', '50 - 61'],
    ['Burrasca moderata', '34 - 40', '62 - 74'], ['Burrasca forte', '41 - 47', '75 - 88'], ['Tempesta', '48 - 55', '89 - 102'], ['Fortunale', '56 - 63', '103 - 117'], ['Uragano', '> 64', '> 118']];
  var MOTI = {
    surge: { asse: 'x', nome: 'Abbrivio o avanzo', en: 'surging', tipo: 'traslazione', testo: 'variazioni del moto di avanzamento e di retromarcia lungo l\'asse longitudinale (slide 4).' },
    roll: { asse: 'x', nome: 'Rollio', en: 'rolling', tipo: 'rotazione', testo: 'rotazione intorno all\'asse longitudinale: è il moto che si cerca di controllare (slide 4, 17).' },
    sway: { asse: 'y', nome: 'Deriva', en: 'swaying', tipo: 'traslazione', testo: 'movimento laterale: per il vento si parla di scarroccio (leeway), per la corrente di deriva (drift) (slide 5).' },
    pitch: { asse: 'y', nome: 'Beccheggio', en: 'pitching', tipo: 'rotazione', testo: 'rotazione intorno all\'asse trasversale; con il sussulto può portare allo slamming e all\'acqua in coperta (green water) (slide 5, 17).' },
    heave: { asse: 'z', nome: 'Sussulto', en: 'heaving', tipo: 'traslazione', testo: 'la nave «sale» e «scende» sulle onde, lungo l\'asse verticale (slide 6).' },
    yaw: { asse: 'z', nome: 'Imbardata', en: 'yawing', tipo: 'rotazione', testo: 'rotazione intorno all\'asse verticale; se è voluta si chiama accostata (turning/heading) (slide 6).' }
  };

  var stato = {
    modo: 'rollio', moto: 'roll', tMoto: 0,
    KG: 5.8, m: 300, r: 4, douglas: 4, Tw: 7,
    alette: false, pinne: false, v: 15, fase: 0, cassa: 'nessuna', livello: 1.2, valvola: 0.3,
    t: 0, th: 0, om: 0, psi: 0, psid: 0, capovolta: false, veloce: 1,
    storia: [], hs: null,
    zeri: []          // istanti in cui il rollio passa per lo zero salendo: fra due c'è un periodo
  };
  var INCLINA = 10;   // rollio libero: inclinazione iniziale (°)
  var calc = null, bufOm = new Float64Array(8000), iBuf = 0, H_INT = 0.005;

  /* ---------- nave, mare, dispositivi ---------- */
  function ricalcola() {
    mod.imposta(DELTA);
    var KM = mod.h.KM, GM = KM - stato.KG;
    var I = (DELTA - 2 * stato.m) * K0 * K0 + 2 * stato.m * stato.r * stato.r, k = Math.sqrt(I / DELTA);
    var T0 = GM > 0.005 ? DUEPI * Math.sqrt(I / (DELTA * G * GM)) : null, w0 = T0 ? DUEPI / T0 : 0;
    var d = DOUGLAS[stato.douglas], H = d[4], lam = 1.56 * stato.Tw * stato.Tw, c = lam / stato.Tw;
    var ripido = H / lam > 1 / 7, Hs = Math.min(H, lam / 7), alfa = Math.PI * Hs / lam;
    var zBase = 0.04, zAl = stato.alette ? 0.06 : 0;
    var zF = stato.pinne ? 0.25 * Math.min(1, Math.pow(stato.v / 15, 2)) : 0, tau = T0 ? stato.fase / 360 * T0 : 0;
    var tank = null;
    if (stato.cassa === 'flume') { var Tt = 2 * 16 / Math.sqrt(G * stato.livello); tank = { mu: 0.04, Tt: Tt, z: 0.2 }; }
    if (stato.cassa === 'u') tank = { mu: 0.04, Tt: 9 * (1 + 0.9 * stato.valvola), z: 0.12 + 0.25 * stato.valvola };
    if (tank) tank.w = DUEPI / tank.Tt;
    // angolo di stabilità nulla (per il capovolgimento)
    // (con GM negativa conta l'angolo di ingavonamento: se non c'è, la nave si capovolge)
    var cv = mod.curva(stato.KG), phiV = cv.siCapovolge ? 0 : (cv.scomparsa || 90);
    calc = { KM: KM, GM: GM, I: I, k: k, T0: T0, w0: w0, H: H, Hs: Hs, ripido: ripido, lam: lam, c: c, alfa: alfa, zeta: zBase + zAl, zBase: zBase, zF: zF, tau: tau, tank: tank, phiV: phiV, loll: cv.ingavonamento };
    // pinne sfasate di mezzo periodo: spingono nel verso del rollio (smorzamento negativo)
    calc.instabile = zF > 0 && calc.zeta + zF * Math.cos(stato.fase * D2R) <= 0;
    calc.risposta = curvaRisposta();
    calc.amp = calc.T0 ? (calc.instabile ? Infinity : risposta(DUEPI / stato.Tw, true) * alfa) : null;
    L.sporca();
  }
  // risposta lineare |Θ/A| alla pulsazione W (A = pendio massimo dell'onda)
  function cm(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
  function cd(a, b) { var q = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q]; }
  function risposta(W, conDispositivi) {
    var c = calc, w0 = c.w0;
    if (!w0) return 0;
    var s = [0, W], s2 = [-W * W, 0], zeta = conDispositivi ? c.zeta : c.zBase;
    var Ds = [w0 * w0 - W * W, 2 * zeta * w0 * W];
    if (conDispositivi && c.zF) { var e = [Math.cos(W * c.tau), -Math.sin(W * c.tau)], fin = cm([0, 2 * c.zF * w0 * W], e); Ds = [Ds[0] + fin[0], Ds[1] + fin[1]]; }
    if (conDispositivi && c.tank) {
      var t = c.tank, Dt = [t.w * t.w - W * W, 2 * t.z * t.w * W];
      var num = cm([t.mu * t.w * t.w, t.mu * 2 * t.z * t.w * W], s2), q = cd(num, Dt);
      Ds = [Ds[0] + q[0], Ds[1] + q[1]];
    }
    var r = cd([w0 * w0, 0], Ds);
    return Math.hypot(r[0], r[1]);
  }
  function fineScala() { return Math.max(24, Math.min(44, Math.ceil(Math.max(stato.Tw, calc && calc.T0 || 0) / 4) * 4 + 4)); }
  function curvaRisposta() {
    var a = [], b = [], fine = fineScala();
    for (var T = 4; T <= fine + 0.001; T += 0.1) { a.push([T, risposta(DUEPI / T, false)]); b.push([T, risposta(DUEPI / T, true)]); }
    return { scafo: a, disp: b, fine: fine };
  }

  /* ---------- simulazione nel tempo ---------- */
  function gz(th) { var d = Math.abs(th) * R2D; return (d > 90 ? -1 : 1) * Math.sign(th) * mod.gz(Math.min(d, 90), stato.KG); }
  // nel rollio libero l'acqua è calma: nessun pendio
  function pendio(t) { return stato.modo === 'libero' ? 0 : -Math.atan(calc.alfa * Math.cos(DUEPI / stato.Tw * t)); }
  function riparti() {
    stato.t = 0; stato.th = 0; stato.om = 0; stato.psi = 0; stato.psid = 0; stato.capovolta = false; stato.storia = []; stato.zeri = []; bufOm.fill(0); iBuf = 0;
    if (stato.modo === 'libero') stato.th = INCLINA * D2R;          // inclinata e lasciata andare
    else if (calc && calc.GM <= 0) stato.th = 0.5 * D2R;           // con GM negativa basta un soffio
    L.sporca();
  }
  // periodo misurato: media degli ultimi intervalli fra due passaggi per lo zero salendo
  function periodoMisurato() {
    var z = stato.zeri, n = z.length;
    if (n < 2) return null;
    var k = Math.min(3, n - 1);
    return (z[n - 1] - z[n - 1 - k]) / k;
  }
  function passo(dt) {
    if (stato.modo === 'moti') { stato.tMoto += dt; L.sporca(); return; }
    if (stato.presa) { L.sporca(); return; }          // la nave è tenuta a mano: si ferma dove la metti
    if (stato.capovolta) {
      // si rovescia fino a restare a chiglia in su
      var fin = (stato.th >= 0 ? 1 : -1) * Math.PI;
      if (Math.abs(fin - stato.th) > 0.002) { stato.th += (fin - stato.th) * Math.min(1, dt * 0.9); L.sporca(); }
      return;
    }
    var c = calc, tempo = dt * stato.veloce, n = Math.ceil(tempo / H_INT), h = tempo / n, k2 = c.k * c.k;
    var w0 = c.w0 || Math.sqrt(G * Math.max(Math.abs(c.GM), 0.05)) / c.k;      // con GM ≤ 0: solo per lo smorzamento
    var ritardo = Math.min(bufOm.length - 1, Math.round(c.tau / h));
    for (var i = 0; i < n; i++) {
      var thE = pendio(stato.t), prima = stato.th;
      var acc = -G / k2 * (gz(stato.th) - c.GM * thE) - 2 * c.zeta * w0 * stato.om;
      if (c.zF) acc -= 2 * c.zF * w0 * bufOm[(iBuf - ritardo + bufOm.length) % bufOm.length];
      if (c.tank) { var t = c.tank; acc += t.mu * (t.w * t.w * stato.psi + 2 * t.z * t.w * stato.psid); }
      if (c.tank) { var t2 = c.tank, accP = -acc - 2 * t2.z * t2.w * stato.psid - t2.w * t2.w * stato.psi; stato.psid += accP * h; stato.psi += stato.psid * h; }
      stato.om += acc * h; stato.th += stato.om * h; stato.t += h;
      if (prima < 0 && stato.th >= 0) { stato.zeri.push(stato.t - h * stato.th / (stato.th - prima)); if (stato.zeri.length > 40) stato.zeri.shift(); }
      iBuf = (iBuf + 1) % bufOm.length; bufOm[iBuf] = stato.om;
      if (Math.abs(stato.th) * R2D > Math.min(c.phiV + 8, 88)) { stato.capovolta = true; break; }
    }
    var st = stato.storia, ult = st.length ? st[st.length - 1][0] : -1;
    if (stato.t - ult >= 0.1) { st.push([stato.t, stato.th * R2D, pendio(stato.t) * R2D, stato.psi]); while (st.length && st[0][0] < stato.t - 60) st.shift(); }
    L.sporca();
  }
  function massimoRecente() {
    var st = stato.storia, m = 0, da = stato.t - Math.max(20, 2 * stato.Tw);
    for (var i = 0; i < st.length; i++) if (st[i][0] >= da) m = Math.max(m, Math.abs(st[i][1]));
    return m;
  }

  /* ---------- 3D ---------- */
  var onda, alette = [], pinne = [], frecceAssi = {}, etAssi = {}, etMoto, nave = L.nave, scafo = L.scafo;
  function creaSegni() {
    var g = new THREE.PlaneGeometry(2 * TX, 1, 140, 1); g.rotateX(-Math.PI / 2); g.translate(0, 0, -0.5);
    onda = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2f93cf, transparent: true, opacity: 0.55, roughness: 0.2, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
    onda.renderOrder = 3; L.mondo.add(onda);
    var mat = new THREE.MeshStandardMaterial({ color: 0x6b7785, roughness: 0.6 });
    // alette antirollio: al ginocchio, lunghe 40 m (metà a poppa, metà a prua per la vista in sezione)
    var gx = NAVE.B / 2 - NAVE.R + NAVE.R * Math.cos(Math.PI / 4), gy = NAVE.R - NAVE.R * Math.sin(Math.PI / 4);
    [[L.poppa, -10], [L.prua, 10]].forEach(function (q) {
      [-1, 1].forEach(function (lato) {
        var b = new THREE.Mesh(new THREE.BoxGeometry(0.9 * S, 0.12 * S, 20 * S), mat);
        b.position.set(lato * (gx + 0.3) * S, (gy - 0.3) * S, q[1] * S); b.rotation.z = lato * Math.PI / 4;
        b.visible = false; q[0].add(b); alette.push(b);
      });
    });
    // pinne stabilizzatrici: retrattili, al ginocchio, a poppa della sezione maestra
    [-1, 1].forEach(function (lato) {
      var p = new THREE.Group(), ala = new THREE.Mesh(new THREE.BoxGeometry(3.2 * S, 0.35 * S, 2.4 * S), new THREE.MeshStandardMaterial({ color: 0xf4b63f, roughness: 0.5 }));
      ala.position.x = lato * 1.6 * S; p.add(ala);
      p.position.set(lato * (NAVE.B / 2 - 0.2) * S, 1.3 * S, -6 * S); p.userData.lato = lato; p.visible = false;
      L.poppa.add(p); pinne.push(p);
    });
    // assi della nave per i moti (slide 3–6)
    var assi = { x: [new THREE.Vector3(0, 0, 1), '#f08a5d', 'asse x · longitudinale'], y: [new THREE.Vector3(1, 0, 0), '#5fe0a0', 'asse y · trasversale'], z: [new THREE.Vector3(0, 1, 0), '#7cc4f0', 'asse z · verticale'] };
    Object.keys(assi).forEach(function (a) {
      var fr = L.freccia(parseInt(assi[a][1].slice(1), 16), L.assetto);
      fr.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), assi[a][0]);
      fr.position.set(0, 7 * S, 0);
      fr.userData.len = (a === 'x' ? 3.4 :a === 'y' ? 1.6 : 1.1) / 3; fr.userData.dir = assi[a][0];
      L.lunghezzaFreccia(fr, fr.userData.len);
      frecceAssi[a] = fr;
      etAssi[a] = L.etichetta(assi[a][2], assi[a][1], L.assetto, 0.24);
    });
    etMoto = L.etichetta('Rollio', '#ffffff', L.nave, 0.4);
    etPeriodo = L.etichetta('T rollio', '#f4b63f', L.mondo, 0.07);
  }
  var etPeriodo;
  function eta(xm, t) { if (stato.modo === 'libero') return 0; var k = DUEPI / calc.lam; return calc.Hs / 2 * Math.sin(k * xm - DUEPI / stato.Tw * t); }
  function testoPeriodo() {
    var c = calc, Tm = periodoMisurato(), n = Math.max(0, stato.zeri.length - 1);
    if (!c.T0) return 'GM ' + fs(c.GM, 2) + ' m · nessun periodo di rollio';
    if (stato.modo === 'libero') return 'T rollio misurato ' + (Tm ? f(Tm, 1) + ' s' : '…') + ' · ' + n + ' oscillazioni';
    return 'T rollio ' + f(c.T0, 1) + ' s · T onda ' + f(stato.Tw, 1) + ' s';
  }
  function aggiornaScena() {
    var c = calc, moti = stato.modo === 'moti', sez = L.VISTE[L.vistaAttuale()].sezione;
    Object.keys(frecceAssi).forEach(function (a) { var on = moti && MOTI[stato.moto].asse === a; frecceAssi[a].visible = etAssi[a].visible = moti; var sc = on ? 3.6 : 2.6, fr = frecceAssi[a]; fr.scale.setScalar(sc);
      var p = fr.userData.dir.clone().multiplyScalar(fr.userData.len * sc + 0.25); etAssi[a].position.set(p.x, 7 * S + p.y, p.z); });
    etMoto.visible = moti;
    etPeriodo.visible = !moti;
    if (!moti) { etPeriodo.cambia(testoPeriodo()); etPeriodo.position.set(nave.position.x, L.ACQUA_Y + 0.02, nave.position.z + 0.9); }
    L.assetto.position.set(0, 0, 0); L.assetto.rotation.set(0, 0, 0); scafo.rotation.set(0, 0, 0);
    mod.imposta(DELTA);
    if (moti) {
      onda.visible = false; L.pelo.visible = true;
      // animazione dimostrativa: il rollio usa il periodo proprio della nave, gli altri moti un periodo di 6 s
      var m = stato.moto, Tdem = m === 'roll' && calc.T0 ? calc.T0 : 6;
      var t = stato.tMoto, s = Math.sin(DUEPI * t / Tdem), w0 = mod.interp(0).w;
      scafo.position.set(0, -w0 * S, 0);
      if (m === 'surge') L.assetto.position.z = 6 * S * s;
      if (m === 'sway') L.assetto.position.x = 5 * S * s;
      if (m === 'heave') L.assetto.position.y = 2 * S * s;
      if (m === 'roll') { var th = 12 * D2R * s, it = mod.interp(Math.abs(th) * R2D); scafo.rotation.z = -th; scafo.position.set(-stato.KG * Math.sin(th) * S, -it.w * S, 0); }
      if (m === 'pitch') L.assetto.rotation.x = 3 * D2R * s;
      if (m === 'yaw') L.assetto.rotation.y = 8 * D2R * s;
      var M = MOTI[m]; etMoto.cambia(M.nome + ' (' + M.en + ')'); etMoto.position.set(0, 26 * S, sez ? 0 : 0);
    } else {
      onda.visible = true; L.pelo.visible = false;
      onda.visible = stato.modo !== 'libero'; L.pelo.visible = stato.modo === 'libero';
      var th2 = stato.th, it2 = mod.interp(Math.min(180, Math.abs(th2) * R2D));
      scafo.rotation.z = -th2; scafo.position.set(-stato.KG * Math.sin(th2) * S, -it2.w * S, 0);
      L.assetto.position.y = eta(0, stato.t) * S;
      // superficie dell'onda (al traverso, da sinistra verso dritta)
      var zmax = sez ? nave.position.z : TZ0;
      onda.position.set(0, L.ACQUA_Y, zmax); onda.scale.z = zmax - TZ1;
      var p = onda.geometry.attributes.position;
      for (var i = 0; i < p.count; i++) p.setY(i, eta(p.getX(i) / S, stato.t) * S);
      p.needsUpdate = true; onda.geometry.computeVertexNormals();
    }
    alette.forEach(function (b) { b.visible = stato.alette; });
    var cmd = stato.modo === 'rollio' && c.zF ? clamp(-bufOm[(iBuf - Math.round(c.tau / H_INT) + bufOm.length) % bufOm.length] * 6, -1, 1) : 0;
    pinne.forEach(function (p) { p.visible = stato.pinne; p.rotation.x = p.userData.lato * cmd * 20 * D2R; });
  }

  /* ---------- parole ---------- */
  function descrivi() {
    var c = calc;
    if (stato.modo === 'moti') { var M = MOTI[stato.moto]; return { t: M.nome.toUpperCase() + ' (' + M.en + ')', c: '#e6edf3', frase: 'Moto di ' + M.tipo + (M.tipo === 'traslazione' ? ' lungo l\'asse ' : ' intorno all\'asse ') + M.asse + ': ' + M.testo }; }
    if (stato.capovolta && !c.T0) return { t: 'GM NEGATIVA: LA NAVE SI CAPOVOLGE', c: '#f0605d', frase: 'Con G sopra M (GM ' + fs(c.GM, 2) + ' m) la coppia allontana la nave dalla posizione dritta e non c\'è un angolo in cui si fermi. Abbassa KG e premi «Riparti».' };
    if (stato.capovolta) return { t: 'LA NAVE SI È CAPOVOLTA', c: '#f0605d', frase: 'Le inclinazioni hanno superato l\'angolo di stabilità nulla (' + f(c.phiV, 0) + '°). Con il rollio sincrono «la nave subirebbe inclinazioni estremamente elevate e potrebbe addirittura capovolgersi» (slide 10). Premi «Riparti».' };
    if (!c.T0) return { t: 'GM NEGATIVA: LA NAVE SI INCLINA DA SOLA', c: '#f0605d', frase: 'Con G sopra M la nave non resta dritta: si piega fino all\'angolo di ingavonamento (' + (c.loll ? f(c.loll, 0) + '°' : '—') + ') e oscilla lì intorno. Non ha un periodo di rollio vero: abbassa KG.' };
    var Tm = periodoMisurato();
    if (stato.modo === 'libero') {
      if (!Tm) return { t: 'ROLLIO LIBERO · CONTA LE OSCILLAZIONI', c: '#f4b63f', frase: 'In acqua calma la nave è stata inclinata di ' + INCLINA + '° e lasciata andare: oscilla con il suo periodo proprio. Aspetta due passaggi per lo zero sul grafico.' };
      return { t: 'ROLLIO LIBERO · T MISURATO ' + f(Tm, 1) + ' s', c: '#5fe0a0', frase: 'Dal grafico: una oscillazione completa ogni ' + f(Tm, 1) + ' s. Con la formula della slide 8, T = 2π·√(I/(Δ·GM)) = ' + f(c.T0, 1) + ' s. Se le onde arrivassero con questo periodo, ogni onda spingerebbe la nave al momento giusto: rollio sincrono (slide 10). Prova «Porta in sincronismo».' };
    }
    var rp = stato.Tw / c.T0, amp = c.amp * R2D, a = c.alfa * R2D, r;
    if (c.H === 0) return { t: 'MARE CALMO', c: '#e6edf3', frase: 'Senza onde la nave resta dritta. Scegli uno stato del mare dalla scala Douglas. Il periodo proprio di rollio è ' + f(c.T0, 1) + ' s.' };
    if (c.instabile) return { t: 'PINNE FUORI FASE: IL ROLLIO CRESCE', c: '#f0605d', frase: 'Le pinne si orientano con mezzo periodo di ritardo: spingono nel verso del rollio invece di opporsi. Funzionano solo se il loro periodo corrisponde a quello di rollio, grazie a sensori e software (slide 13).' };
    if (rp > 0.8 && rp < 1.25) r = { t: 'ROLLIO SINCRONO (RISONANZA)', c: '#f08a3d' };
    else if (amp < a) r = { t: 'ROLLA MENO DEL PENDIO DELL\'ONDA', c: '#5fe0a0' };
    else r = { t: 'ROLLA PIÙ DEL PENDIO DELL\'ONDA', c: '#f4b63f' };
    r.frase = 'Periodo di rollio ' + f(c.T0, 1) + ' s, periodo dell\'onda ' + f(stato.Tw, 1) + ' s (rapporto ' + f(rp, 2) + '). Pendio dell\'onda ±' + f(a, 1) + '°, rollio a regime ±' + f(Math.min(amp, 99), 1) + '°' + (amp > 60 ? ' (oltre ogni limite)' : '') + '. ' +
      (c.T0 > stato.Tw * 1.25 ? 'Nave cedevole: il rollio è più lento delle onde (slide 9).' : c.T0 < stato.Tw * 0.8 ? 'Nave dura: rollio rapido, segue le onde con movimenti bruschi (slide 7).' : 'Il periodo di rollio è vicino a quello dell\'onda.');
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
  function testo(x, k, s, px, py, col, al, bl, peso) { x.fillStyle = col; x.font = (peso || '') + ' ' + (11 * k) + 'px Atkinson, sans-serif'; x.textAlign = al || 'left'; x.textBaseline = bl || 'middle'; x.fillText(s, px, py); }
  function disegnaTempo(x, X0, Y0, W, H, k) {
    var st = stato.storia, ml = 34 * k, mr = 8 * k, mt = 18 * k, mb = 18 * k, w = W - ml - mr, h = H - mt - mb;
    x.save(); x.translate(X0, Y0);
    x.fillStyle = '#0a1520'; L.rr(x, 0, 0, W, H, 10 * k); x.fill();
    var mx = 10; st.forEach(function (p) { mx = Math.max(mx, Math.abs(p[1]), Math.abs(p[2])); }); mx = Math.min(90, Math.ceil(mx / 10) * 10);
    var t1 = Math.max(60, stato.t), t0 = t1 - 60;
    function X(t) { return ml + (t - t0) / 60 * w; } function Y(v) { return mt + h / 2 - v / mx * h / 2; }
    x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = k;
    [-mx, -mx / 2, 0, mx / 2, mx].forEach(function (v) { x.beginPath(); x.moveTo(ml, Y(v)); x.lineTo(ml + w, Y(v)); x.stroke(); testo(x, k, fs(v, 0) + '°', ml - 4 * k, Y(v), '#93a7ba', 'right'); });
    function linea(j, col, tr) {
      x.strokeStyle = col; x.lineWidth = 2 * k; x.setLineDash(tr ? [5 * k, 4 * k] : []); x.beginPath();
      st.forEach(function (p, i) { if (i === 0) x.moveTo(X(p[0]), Y(p[j])); else x.lineTo(X(p[0]), Y(p[j])); });
      x.stroke(); x.setLineDash([]);
    }
    // un tratto arancio a ogni passaggio per lo zero salendo; fra due tratti c'è un periodo, scritto in alto
    var z = stato.zeri.filter(function (q) { return q >= t0; });
    x.strokeStyle = 'rgba(240,138,61,0.7)'; x.lineWidth = 1.2 * k;
    z.forEach(function (q, i) {
      x.beginPath(); x.moveTo(X(q), mt); x.lineTo(X(q), mt + h); x.stroke();
      if (i && X(q) - X(z[i - 1]) > 26 * k) testo(x, k, f(q - z[i - 1], 1) + ' s', (X(q) + X(z[i - 1])) / 2, mt + 6 * k, '#f08a3d', 'center', 'middle', '700');
    });
    if (stato.modo !== 'libero') linea(2, '#38a8e0', true);
    linea(1, '#b98cf5');
    testo(x, k, 'rollio', ml + 4 * k, 9 * k, '#b98cf5', 'left', 'middle', '700');
    testo(x, k, stato.modo === 'libero' ? '| un periodo fra due tratti arancio' : '- - pendio dell\'onda', ml + 50 * k, 9 * k, stato.modo === 'libero' ? '#f08a3d' : '#38a8e0');
    testo(x, k, 'ultimi 60 s', ml + w, 9 * k, '#93a7ba', 'right');
    testo(x, k, 'dritta in basso: +', ml + w, H - 9 * k, '#93a7ba', 'right');
    x.restore();
  }
  function disegnaRisposta(x, X0, Y0, W, H, k) {
    var c = calc, ml = 34 * k, mr = 10 * k, mt = 20 * k, mb = 26 * k, w = W - ml - mr, h = H - mt - mb;
    x.save(); x.translate(X0, Y0);
    x.fillStyle = '#0a1520'; L.rr(x, 0, 0, W, H, 10 * k); x.fill();
    var mx = 4; c.risposta.scafo.forEach(function (p) { mx = Math.max(mx, Math.min(p[1], 14)); }); mx = Math.ceil(mx / 2) * 2;
    var fine = c.risposta.fine;
    function X(T) { return ml + (T - 4) / (fine - 4) * w; } function Y(v) { return mt + h - Math.min(v, mx) / mx * h; }
    x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = k;
    for (var v = 0; v <= mx; v += mx > 8 ? 4 : 2) { x.beginPath(); x.moveTo(ml, Y(v)); x.lineTo(ml + w, Y(v)); x.stroke(); testo(x, k, v, ml - 4 * k, Y(v), '#93a7ba', 'right'); }
    for (var Tt = 4; Tt <= fine; Tt += 4) testo(x, k, Tt, X(Tt), mt + h + 8 * k, '#93a7ba', 'center');
    testo(x, k, 'periodo dell\'onda (s)', ml + w / 2, H - 7 * k, '#93a7ba', 'center');
    x.strokeStyle = 'rgba(56,168,224,0.6)'; x.setLineDash([4 * k, 3 * k]); x.beginPath(); x.moveTo(ml, Y(1)); x.lineTo(ml + w, Y(1)); x.stroke(); x.setLineDash([]);
    testo(x, k, 'rollio = pendio', ml + w - 2 * k, Y(1) - 7 * k, '#38a8e0', 'right');
    function curva(pt, col, lw) { x.strokeStyle = col; x.lineWidth = lw * k; x.beginPath(); pt.forEach(function (p, i) { if (i === 0) x.moveTo(X(p[0]), Y(p[1])); else x.lineTo(X(p[0]), Y(p[1])); }); x.stroke(); }
    var conD = c.zeta > c.zBase || c.zF || c.tank;
    curva(c.risposta.scafo, conD ? 'rgba(200,210,220,0.45)' : '#b98cf5', 2);
    if (conD && !c.instabile) curva(c.risposta.disp, '#5fe0a0', 2.4);
    if (c.instabile) testo(x, k, 'con le pinne fuori fase il rollio cresce a ogni periodo', ml + w / 2, mt + h / 2, '#f0605d', 'center', 'middle', '700');
    if (c.T0 && c.T0 <= fine) { x.strokeStyle = '#f08a3d'; x.lineWidth = 1.5 * k; x.beginPath(); x.moveTo(X(c.T0), mt); x.lineTo(X(c.T0), mt + h); x.stroke(); testo(x, k, 'T rollio ' + f(c.T0, 1) + ' s', X(c.T0) + 4 * k, mt + 6 * k, '#f08a3d', 'left', 'middle', '700'); }
    var rv = risposta(DUEPI / stato.Tw, !c.instabile);
    x.fillStyle = '#fff'; x.beginPath(); x.arc(X(stato.Tw), Y(rv), 4.5 * k, 0, 7); x.fill();
    testo(x, k, 'rollio / pendio dell\'onda', ml + 2 * k, 9 * k, '#cfe0ef', 'left', 'middle', '700');
    if (conD) testo(x, k, 'grigio: solo scafo · verde: con i dispositivi', ml + w, 9 * k, '#93a7ba', 'right');
    x.restore();
  }
  function disegnaHs() {
    var t = tela('altezze'); if (!t || !stato.hs) return;
    var x = t.x, W = t.W, H = t.H, hs = stato.hs, n = hs.length, mx = Math.max.apply(null, hs) * 1.1 || 1;
    var ord = hs.slice().sort(function (a, b) { return b - a; }), terzo = ord.slice(0, Math.round(n / 3)), soglia = terzo[terzo.length - 1];
    var m13 = terzo.reduce(function (a, b) { return a + b; }, 0) / terzo.length, med = hs.reduce(function (a, b) { return a + b; }, 0) / n;
    x.fillStyle = '#0a1520'; L.rr(x, 0, 0, W, H, 10); x.fill();
    var ml = 30, bw = (W - ml - 10) / n, base = H - 18, alto = H - 40;
    function Y(v) { return base - v / mx * alto; }
    hs.forEach(function (v, i) { x.fillStyle = v >= soglia ? '#f08a3d' : '#3c6f99'; x.fillRect(ml + i * bw + 1, Y(v), bw - 2, base - Y(v)); });
    [[m13, '#f4b63f', 'H1/3 = ' + f(m13, 2) + ' m'], [med, '#93a7ba', 'media di tutte = ' + f(med, 2) + ' m']].forEach(function (q) {
      x.strokeStyle = q[1]; x.lineWidth = 1.5; x.setLineDash([5, 3]); x.beginPath(); x.moveTo(ml, Y(q[0])); x.lineTo(W - 10, Y(q[0])); x.stroke(); x.setLineDash([]);
      testo(x, 1, q[2], W - 12, Y(q[0]) - 7, q[1], 'right', 'middle', '700');
    });
    testo(x, 1, 'altezza di ' + n + ' onde consecutive (m) · in arancio il terzo più alto', ml, 10, '#cfe0ef');
    testo(x, 1, '0', ml - 4, base, '#93a7ba', 'right'); testo(x, 1, f(mx, 1), ml - 4, Y(mx), '#93a7ba', 'right');
  }
  function nuovaRegistrazione() {
    var Hs = Math.max(0.05, calc.H), a = [];
    for (var i = 0; i < 30; i++) a.push(Hs * Math.sqrt(-Math.log(1 - Math.random()) / 2));
    stato.hs = a; L.sporca();
  }

  /* ---------- pannello ---------- */
  function mareLungo() {
    var c = calc, al = c.H < 2 ? 'bassa' : c.H <= 4 ? 'moderata' : 'alta', lu = c.lam < 100 ? 'corta' : c.lam <= 200 ? 'media' : 'lunga';
    return 'altezza ' + al + ', lunghezza ' + lu;
  }
  function aggiornaDOM() {
    var c = calc, d = descrivi(), st = $('stato');
    st.textContent = d.t; st.style.color = d.c; $('frase').textContent = d.frase;
    $('v-gm').textContent = f(c.GM, 2) + ' m'; $('v-k').textContent = f(c.k, 2) + ' m'; $('v-t0').textContent = c.T0 ? f(c.T0, 1) + ' s' : '—';
    $('v-tw').textContent = stato.modo === 'libero' ? 'acqua calma' : f(stato.Tw, 1) + ' s'; $('v-th').textContent = fs(stato.th * R2D, 1) + '°'; $('v-max').textContent = f(massimoRecente(), 1) + '°';
    $('o-kg').textContent = f(stato.KG, 2) + ' m'; $('o-m').textContent = mig(stato.m) + ' t'; $('o-r').textContent = f(stato.r, 1) + ' m';
    $('o-tw').textContent = f(stato.Tw, 1) + ' s'; $('o-v').textContent = f(stato.v, 0) + ' kn'; $('o-liv').textContent = f(stato.livello, 2) + ' m'; $('o-val').textContent = mig(stato.valvola * 100) + '%';
    $('calcolo-t').innerHTML = 'I = (Δ − 2m)·k₀² + 2·m·r² = ' + mig(DELTA - 2 * stato.m) + '·' + f(K0, 1) + '² + 2·' + mig(stato.m) + '·' + f(stato.r, 1) + '² = <strong>' + mig(c.I) + ' t·m²</strong><br>' +
      'GM = KM − KG = ' + f(c.KM, 2) + ' − ' + f(stato.KG, 2) + ' = <strong>' + f(c.GM, 2) + ' m</strong><br>' +
      (c.T0 ? 'T = 2π·√(I / (Δ·GM)) = 2π·√(' + mig(c.I) + ' / (' + mig(DELTA) + '·9,81·' + f(c.GM, 2) + ')) = <strong>' + f(c.T0, 1) + ' s</strong>' : 'GM ≤ 0: nessun periodo');
    $('calcolo-onda').innerHTML = 'Mare: <strong>' + stato.douglas + ' · ' + DOUGLAS[stato.douglas][0] + '</strong> (' + DOUGLAS[stato.douglas][1] + '), H = ' + f(c.H, 2) + ' m<br>' +
      'λ ≈ 1,56·T² = 1,56·' + f(stato.Tw, 1) + '² = <strong>' + f(c.lam, 0) + ' m</strong> · c = λ/T = ' + f(c.c, 1) + ' m/s = <strong>' + f(c.c * 3600 / 1852, 1) + ' kn</strong> (≈ 3·T = ' + f(3 * stato.Tw, 0) + ' kn)<br>' +
      'pendio H/λ = ' + f(c.H / c.lam, 3) + (c.ripido ? ' <span class="no">oltre 1/7: l\'onda frangerebbe, nella prova H è ridotta a ' + f(c.Hs, 2) + ' m</span>' : '') + ' · inclinazione massima della superficie π·H/λ = <strong>' + f(c.alfa * R2D, 1) + '°</strong><br>' +
      'Se fosse mare lungo (slide 35): ' + mareLungo();
    var tk = c.tank;
    $('cassa-info').innerHTML = !tk ? 'Nessuna cassa antirollio.' :
      'Periodo dell\'acqua nella cassa <strong>' + f(tk.Tt, 1) + ' s</strong> (rollio ' + (c.T0 ? f(c.T0, 1) : '—') + ' s): ' +
      (c.T0 && Math.abs(tk.Tt / c.T0 - 1) < 0.12 ? '<span class="ok">accordata sul rollio</span>' : '<span class="no">non accordata</span>');
    $('riga-flume').style.display = stato.cassa === 'flume' ? '' : 'none'; $('riga-u').style.display = stato.cassa === 'u' ? '' : 'none'; $('riga-pinne').style.display = stato.pinne ? '' : 'none';
    $('b-alette').classList.toggle('attivo', stato.alette); $('b-pinne').classList.toggle('attivo', stato.pinne);
    $('b-veloce').classList.toggle('attivo', stato.veloce > 1);
    document.querySelectorAll('[data-moto]').forEach(function (b) { b.classList.toggle('attivo', stato.modo === 'moti' && b.dataset.moto === stato.moto); });
    document.querySelectorAll('[data-modo]').forEach(function (b) { b.classList.toggle('attivo', b.dataset.modo === stato.modo); });
    document.querySelectorAll('[data-modi]').forEach(function (e) { e.hidden = e.dataset.modi.split(' ').indexOf(stato.modo) < 0; });
    $('b-sinc').hidden = stato.modo !== 'rollio' || !c.T0;
    $('b-riparti').textContent = stato.modo === 'libero' ? 'Inclina di ' + INCLINA + '° e lascia' : 'Riparti';
    var Tm = periodoMisurato(), nOsc = Math.max(0, stato.zeri.length - 1);
    $('periodo').innerHTML = !c.T0 ? 'GM ≤ 0: la nave non ha un periodo di rollio.' :
      'Periodo proprio calcolato (slide 8): <strong>' + f(c.T0, 1) + ' s</strong><br>' +
      'Periodo misurato sul grafico: <strong>' + (Tm ? f(Tm, 1) + ' s' : '— (servono due passaggi per lo zero)') + '</strong> · oscillazioni contate: ' + nOsc +
      (stato.modo === 'rollio' ? '<br>Periodo dell\'onda: <strong>' + f(stato.Tw, 1) + ' s</strong>, rapporto onda/rollio ' + f(stato.Tw / c.T0, 2) + (Tm ? '. Passato il primo tratto la nave rolla con il periodo dell\'onda, non con il suo: per vedere il suo usa «Rollio libero».' : '') : '<br>In acqua calma la nave oscilla con il suo periodo; ogni oscillazione è un po\' più piccola per lo smorzamento.');
    var a = tela('rollio-tempo'); if (a) disegnaTempo(a.x, 0, 0, a.W, a.H, 1);
    var b = tela('rollio-risposta'); if (b) disegnaRisposta(b.x, 0, 0, b.W, b.H, 1);
    disegnaHs();
  }

  /* ---------- comandi ---------- */
  function setKG(v) { stato.KG = clamp(Math.round(v * 100) / 100, 4, 12); $('c-kg').value = stato.KG; ricalcola(); }
  function setTw(v) { stato.Tw = clamp(Math.round(v * 10) / 10, 2, 40); $('c-tw').value = stato.Tw; ricalcola(); }
  function setDouglas(v) { stato.douglas = clamp(v, 0, 9); $('c-douglas').value = stato.douglas; ricalcola(); nuovaRegistrazione(); }
  function setCassa(v) { stato.cassa = v; $('c-cassa').value = v; ricalcola(); }
  function modo(m, moto) {
    var prima = stato.modo; stato.modo = m; if (moto) stato.moto = moto; stato.tMoto = 0;
    if (m !== prima && (m === 'moti' || prima === 'moti')) L.vista(m === 'moti' ? 'intera' : 'onda');
    if (m !== 'moti') riparti();
    L.sporca();
  }
  // il periodo dell'onda uguale a quello di rollio, e si riparte da nave dritta: il rollio cresce onda dopo onda
  function sincronismo() {
    if (!calc.T0) return;
    if (stato.douglas < 3) setDouglas(4);
    setTw(Math.round(calc.T0 * 10) / 10); modo('rollio');
  }
  var MODI = ['rollio', 'libero', 'moti'], NOMI_MODI = { rollio: 'Rollio in onda', libero: 'Rollio libero', moti: 'I sei moti' };
  var CASSE = ['nessuna', 'flume', 'u'], NOMI_CASSE = { nessuna: 'Nessuna cassa', flume: 'Cassa flume', u: 'Cassa a U' };
  var BOT = L.righeBottoni([
    [['tw-', 'Onda T −1 s', function () { setTw(stato.Tw - 1); }], ['tw+', 'Onda T +1 s', function () { setTw(stato.Tw + 1); }], ['d-', 'Mare −', function () { setDouglas(stato.douglas - 1); }], ['d+', 'Mare +', function () { setDouglas(stato.douglas + 1); }]],
    [['al', function () { return stato.alette ? 'Togli alette' : 'Alette'; }, function () { stato.alette = !stato.alette; ricalcola(); }],
      ['pi', function () { return stato.pinne ? 'Ritira pinne' : 'Pinne attive'; }, function () { stato.pinne = !stato.pinne; ricalcola(); }],
      ['ca', function () { return NOMI_CASSE[stato.cassa]; }, function () { setCassa(CASSE[(CASSE.indexOf(stato.cassa) + 1) % 3]); }]],
    [['ri', function () { return stato.modo === 'libero' ? 'Inclina e lascia' : stato.modo === 'moti' ? 'Moto seguente' : 'Riparti'; }, function () { if (stato.modo === 'moti') { var k = Object.keys(MOTI); modo('moti', k[(k.indexOf(stato.moto) + 1) % 6]); } else riparti(); }],
      ['sc', 'Sincronismo', sincronismo], ['ve', function () { return stato.veloce > 1 ? 'Velocità ×1' : 'Velocità ×4'; }, function () { stato.veloce = stato.veloce > 1 ? 1 : 4; }]],
    [['mo', function () { return NOMI_MODI[MODI[(MODI.indexOf(stato.modo) + 1) % 3]] + ' ▶'; }, function () { modo(MODI[(MODI.indexOf(stato.modo) + 1) % 3]); }], ['esci', 'Esci dal visore', function () { L.esci(); }, '#7a2330']]
  ], 650);
  function disegnaComandi(p) {
    var x = p.x, c = calc, d = descrivi();
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 46px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Tenuta al mare · ' + NOMI_MODI[stato.modo], 40, 72);
    x.strokeStyle = d.c; x.lineWidth = 4; L.rr(x, 40, 96, 920, 62, 14); x.stroke();
    x.fillStyle = d.c; x.font = '700 28px Atkinson, sans-serif'; x.textBaseline = 'middle'; x.fillText(d.t, 60, 128);
    x.fillStyle = '#b8c7d4'; x.font = '24px Atkinson, sans-serif';
    L.righeTesto(x, d.frase, 920).slice(0, 4).forEach(function (r, i) { x.fillText(r, 40, 188 + i * 30); });
    var Tm = periodoMisurato();
    var v = [['GM', f(c.GM, 2) + ' m'], ['T rollio', c.T0 ? f(c.T0, 1) + ' s' + (Tm ? ' (mis. ' + f(Tm, 1) + ')' : '') : '—'], ['Mare', stato.douglas + ' · ' + DOUGLAS[stato.douglas][0]], ['T onda', stato.modo === 'libero' ? 'acqua calma' : f(stato.Tw, 1) + ' s'],
      ['Rollio', fs(stato.th * R2D, 1) + '°'], ['Pendio', '±' + f(c.alfa * R2D, 1) + '°']];
    v.forEach(function (q, i) {
      var cx = 40 + (i % 2) * 470, cy = 340 + Math.floor(i / 2) * 44;
      x.font = '27px Atkinson, sans-serif'; x.fillStyle = '#93a7ba'; x.fillText(q[0], cx, cy);
      x.font = '700 29px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; x.fillText(q[1], cx + 150, cy);
    });
    x.font = '24px Atkinson, sans-serif'; x.fillStyle = '#93a7ba';
    x.fillText('Levetta sinistra: periodo dell\'onda · destra: KG (' + f(stato.KG, 2) + ' m)', 40, 600);
    L.disegnaBottoni(p);
    p.tex.needsUpdate = true;
  }
  function disegnaGrafico(p) {
    var x = p.x, W = p.canvas.width, H = p.canvas.height;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 40px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Rollio nell\'onda e risonanza', 34, 62);
    var h = (H - 120) / 2;
    disegnaTempo(x, 24, 84, W - 48, h, 2.2);
    disegnaRisposta(x, 24, 100 + h, W - 48, h, 2.2);
    p.tex.needsUpdate = true;
  }

  var HTML = [
    '<div class="stato" id="stato">—</div>',
    '<p class="frase" id="frase"></p>',
    '<dl class="valori">',
    '<div><dt>GM</dt><dd id="v-gm"></dd></div><div><dt>k (raggio d\'inerzia)</dt><dd id="v-k"></dd></div><div><dt>T rollio</dt><dd id="v-t0" style="color:#f08a3d"></dd></div>',
    '<div><dt>T onda</dt><dd id="v-tw" style="color:#38a8e0"></dd></div><div><dt>Rollio ora</dt><dd id="v-th" style="color:#b98cf5"></dd></div><div><dt>Rollio massimo</dt><dd id="v-max"></dd></div>',
    '</dl>',
    '<div class="linguette"><button data-modo="rollio">Rollio in onda</button><button data-modo="libero">Rollio libero</button><button data-modo="moti">I sei moti</button></div>',
    '<div data-modi="rollio libero">',
    '<div class="riga-btn"><button id="b-sinc" class="primario">Porta in sincronismo</button><button id="b-riparti">Riparti</button><button id="b-veloce">Velocità ×4</button></div>',
    '<div class="riquadro" id="periodo"></div>',
    '<canvas class="grafico-tenuta" id="rollio-tempo"></canvas>',
    '</div>',
    '<div data-modi="rollio">',
    '<canvas class="grafico-tenuta" id="rollio-risposta"></canvas>',
    '<p class="nota">Il pallino bianco è il mare di adesso. Quando il periodo dell\'onda si avvicina al periodo di rollio la curva sale: è il rollio sincrono (slide 10). «Porta in sincronismo» dà all\'onda lo stesso periodo della nave: guarda il rollio crescere a ogni onda.</p>',
    '</div>',
    '<div data-modi="rollio libero">',
    '<h2>La nave: stabilità e masse</h2>',
    '<div class="cursore"><label for="c-kg">KG (Δ = ' + mig(DELTA) + ' t) <output id="o-kg"></output></label><input id="c-kg" type="range" min="4" max="7.6" step="0.05" value="5.8"><small>KG basso: nave dura, rollio rapido; KG alto: nave cedevole, rollio lento (slide 7 e 9)</small></div>',
    '<div class="cursore"><label for="c-m">Due carichi, uno per lato: massa di ciascuno <output id="o-m"></output></label><input id="c-m" type="range" min="0" max="1000" step="50" value="300"></div>',
    '<div class="cursore"><label for="c-r">Distanza dei carichi dall\'asse longitudinale <output id="o-r"></output></label><input id="c-r" type="range" min="0" max="8.5" step="0.5" value="4"><small>masse verso i fianchi: I più grande, periodo più lungo (slide 8). Lo spostamento è orizzontale e simmetrico: KG non cambia</small></div>',
    '<div class="riquadro" id="calcolo-t"></div>',
    '</div>',
    '<div data-modi="rollio">',
    '<h2>Il mare</h2>',
    '<div class="cursore"><label for="c-douglas">Stato del mare (scala Douglas)</label><select class="campo" id="c-douglas">' + DOUGLAS.map(function (d, i) { return '<option value="' + i + '">' + i + ' · ' + d[0] + ' (' + d[1] + ') · ' + (d[3] === null ? '> ' + f(d[2], 0) : (d[2] ? f(d[2], 2) + ' - ' : '< ') + f(d[3], 2)) + ' m</option>'; }).join('') + '</select></div>',
    '<div class="cursore"><label for="c-tw">Periodo dell\'onda <output id="o-tw"></output></label><input id="c-tw" type="range" min="4" max="20" step="0.5" value="7"></div>',
    '<div class="riquadro" id="calcolo-onda"></div>',
    '<canvas class="grafico-tenuta basso" id="altezze"></canvas>',
    '<div class="riga-btn"><button id="b-hs">Nuova registrazione delle onde</button></div>',
    '<p class="nota">Altezza significativa: la media del terzo più alto delle onde registrate (slide 33). La scala Douglas si legge con questa altezza.</p>',
    '</div>',
    '<div data-modi="rollio libero">',
    '<h2>Smorzare il rollio</h2>',
    '<div class="riga-btn"><button id="b-alette">Alette antirollio</button><button id="b-pinne">Pinne stabilizzatrici</button></div>',
    '<div id="riga-pinne"><div class="cursore"><label for="c-v">Velocità della nave <output id="o-v"></output></label><input id="c-v" type="range" min="0" max="20" step="1" value="15"><small>la portanza delle pinne nasce dal moto della nave nell\'acqua</small></div>',
    '<div class="cursore"><label for="c-fase">Orientamento delle pinne</label><select class="campo" id="c-fase"><option value="0">sincronizzate con il rollio (sensori e software)</option><option value="90">in ritardo di un quarto di periodo</option><option value="180">in ritardo di mezzo periodo</option></select></div></div>',
    '<div class="cursore"><label for="c-cassa">Cassa antirollio</label><select class="campo" id="c-cassa"><option value="nessuna">nessuna</option><option value="flume">flume tank (livello libero e strozzature)</option><option value="u">U-tube tank (nel doppio scafo)</option></select></div>',
    '<div class="cursore" id="riga-flume"><label for="c-liv">Livello dell\'acqua nella cassa flume <output id="o-liv"></output></label><input id="c-liv" type="range" min="0.4" max="3" step="0.05" value="1.2"><small>cambiando il livello si accorda il periodo dell\'acqua sul periodo di rollio (slide 15)</small></div>',
    '<div class="cursore" id="riga-u"><label for="c-val">Strozzatura del flusso d\'aria fra le due casse laterali <output id="o-val"></output></label><input id="c-val" type="range" min="0" max="1" step="0.05" value="0.3"><small>il periodo proprio è fisso, progettato sul rollio più breve atteso; riducendo il flusso d\'aria l\'acqua rallenta (slide 16)</small></div>',
    '<div class="riquadro" id="cassa-info"></div>',
    '</div>',
    '<div data-modi="moti">',
    '<h2>I sei moti della nave</h2>',
    '<div class="griglia-btn"><button data-moto="surge">Abbrivio (surging)</button><button data-moto="sway">Deriva (swaying)</button><button data-moto="heave">Sussulto (heaving)</button></div>',
    '<div class="griglia-btn" style="margin-top:6px"><button data-moto="roll">Rollio (rolling)</button><button data-moto="pitch">Beccheggio (pitching)</button><button data-moto="yaw">Imbardata (yawing)</button></div>',
    '<p class="nota">Per ogni asse della nave un moto di traslazione e uno di rotazione (slide 3–6). È un\'animazione dimostrativa: il rollio usa il periodo proprio della nave, gli altri moti un periodo e un\'ampiezza scelti solo per vederli.</p>',
    '</div>',
    '<details><summary>Scala Douglas (mare vivo) e scala Beaufort</summary>',
    '<table class="criteri"><tr><th>Grado</th><th>Mare</th><th>Altezza</th></tr>' + DOUGLAS.map(function (d, i) { return '<tr><td>' + i + '</td><td>' + d[0] + ' <em>(' + d[1] + ')</em></td><td>' + (d[3] === null ? '&gt; ' + f(d[2], 0) : i === 0 ? '0' : (d[2] ? f(d[2], 2) + ' - ' : '&lt; ') + f(d[3], 2)) + ' m</td></tr>'; }).join('') + '</table>',
    '<table class="criteri"><tr><th>Grado</th><th>Vento</th><th>nodi</th><th>km/h</th></tr>' + BEAUFORT.map(function (b, i) { return '<tr><td>' + i + '</td><td>' + b[0] + '</td><td>' + b[1] + '</td><td>' + b[2] + '</td></tr>'; }).join('') + '</table></details>',
    '<details><summary>Come si calcola</summary><ul>',
    '<li>Periodo di rollio (slide 8): <span class="formula">T = 2π·√(I / (Δ·GM))</span>, con I in t·m² e Δ espresso come peso (Δ·g). Per il resto della nave k₀ = 0,4·B = ' + f(K0, 1) + ' m (stima).</li>',
    '<li>Onde (slide 21–22): <span class="formula">λ ≈ 1,56·T²</span>, <span class="formula">c = λ/T</span>, pendio H/λ. L\'inclinazione massima della superficie, π·H/λ, e il limite di frangimento 1/7 non sono nelle slide.</li>',
    '<li>Periodo misurato: il tempo fra due passaggi per lo zero salendo (tratti arancio nel grafico), media degli ultimi tre. Nel rollio libero la nave parte inclinata di ' + INCLINA + '° in acqua calma.</li>',
    '<li>Rollio nel tempo: la superficie dell\'onda inclina il galleggiamento; la nave è richiamata dal suo GZ (curva vera, fino al capovolgimento) e smorzata dall\'acqua. Onda al traverso, regolare, da sinistra.</li>',
    '<li>Smorzamenti scelti da me: scafo 4% del critico, alette +6%, pinne fino a +25% a 15 kn. Le casse sono un oscillatore accordato (acqua ≈ 4% dell\'inerzia); la cassa flume ha il periodo dell\'onda nella cassa, 2b/√(g·h), con b = 16 m.</li>',
    '<li>Altezze delle onde registrate: estratte a caso con la distribuzione di Rayleigh (non nelle slide), con altezza significativa uguale alla H del mare scelto.</li>',
    '</ul></details>'
  ].join('\n');
  var LEGENDA = ['<span style="--c:#b98cf5">rollio</span>', '<span style="--c:#38a8e0">onda</span>', '<span style="--c:#f4b63f">pinne</span>', '<span style="--c:#6b7785">alette</span>'].join('');
  var GUIDA = [
    '<li><strong>Guarda la nave che rolla</strong> nell\'onda al traverso: il grafico mostra il rollio e il pendio dell\'onda.</li>',
    '<li><strong>Rollio libero:</strong> in acqua calma la nave, inclinata e lasciata, oscilla con il suo periodo: lo misuri sul grafico, fra due tratti arancio.</li>',
    '<li><strong>Cerca la risonanza:</strong> «Porta in sincronismo» dà all\'onda il periodo di rollio, oppure porta il periodo dell\'onda vicino al periodo di rollio. Poi rendi la nave più cedevole (KG più alto, masse verso i fianchi) e confronta.</li>',
    '<li><strong>Smorza il rollio</strong> con alette, pinne o casse; le pinne e le casse funzionano solo se sono accordate sul rollio.</li>',
    '<li><strong>I sei moti:</strong> traslazione e rotazione per ogni asse, con i nomi italiani e inglesi.</li>',
    '<li><strong>Nel visore:</strong> pulsanti sul pannello di sinistra, levetta sinistra per il periodo dell\'onda, destra per KG.</li>'
  ].join('');

  L.registra({
    id: 'tenuta', lezione: '6', menu: 'Lezione 6 · Tenuta al mare',
    titolo: 'Tenuta al mare', sottotitolo: 'moti della nave, periodo di rollio, onde e dispositivi antirollio',
    html: HTML, legenda: LEGENDA, guida: GUIDA, largo: true,
    bottoni: BOT, vrComandi: disegnaComandi, vrGrafico: disegnaGrafico, tocchi: 'afferra lo scafo per inclinarlo e lascialo; un tocco è una spinta', vistaIniziale: 'onda', oltre: { 'c-m': 2500, 'c-kg': 12, 'c-tw': 40 },
    viste: { onda: { z: L.Z_SEZ, yaw: 0.3, pitch: 0.2, r: 3.6, t: new THREE.Vector3(0, L.ACQUA_Y + 0.05, L.Z_SEZ - 0.3), sezione: true } },
    avvia: function () {
      creaSegni();
      // a mano: inclina la nave e lasciala (in acqua calma parte il rollio libero e si misura il periodo);
      // un tocco senza trascinare è una spinta che la fa oscillare
      var mossa = false;
      L.afferrabile([scafo], L.inclinaAMano({
        attivo: function () { return stato.modo !== 'moti' && !stato.capovolta; },
        perno: function () { return scafo.localToWorld(new THREE.Vector3(0, stato.KG * S, 0)); },
        theta: function () { return stato.th * R2D; },
        inizio: function () { stato.presa = true; mossa = false; },
        imposta: function (v) { mossa = true; stato.th = clamp(v, -60, 60) * D2R; stato.om = 0; L.sporca(); },
        lascia: function () {
          stato.presa = false;
          if (!mossa) stato.om += (stato.th >= 0 ? 1 : -1) * 0.12;          // spinta
          if (stato.modo === 'libero') { stato.t = 0; stato.storia = []; stato.zeri = []; if (mossa) stato.om = 0; }
          L.sporca();
        }
      }));
      function cur(id, fn) { $(id).addEventListener('input', function () { fn(parseFloat($(id).value)); }); }
      cur('c-kg', setKG); cur('c-tw', setTw);
      cur('c-m', function (v) { stato.m = v; ricalcola(); }); cur('c-r', function (v) { stato.r = v; ricalcola(); });
      cur('c-v', function (v) { stato.v = v; ricalcola(); }); cur('c-liv', function (v) { stato.livello = v; ricalcola(); }); cur('c-val', function (v) { stato.valvola = v; ricalcola(); });
      $('c-douglas').addEventListener('change', function () { setDouglas(parseInt($('c-douglas').value, 10)); });
      $('c-fase').addEventListener('change', function () { stato.fase = parseFloat($('c-fase').value); ricalcola(); });
      $('c-cassa').addEventListener('change', function () { setCassa($('c-cassa').value); });
      $('b-alette').addEventListener('click', function () { stato.alette = !stato.alette; ricalcola(); });
      $('b-pinne').addEventListener('click', function () { stato.pinne = !stato.pinne; ricalcola(); });
      document.querySelectorAll('[data-modo]').forEach(function (b) { b.addEventListener('click', function () { modo(b.dataset.modo, b.dataset.modo === 'moti' ? stato.moto : null); }); });
      $('b-riparti').addEventListener('click', function () { riparti(); });
      $('b-sinc').addEventListener('click', sincronismo);
      $('b-veloce').addEventListener('click', function () { stato.veloce = stato.veloce > 1 ? 1 : 4; L.sporca(); });
      $('b-hs').addEventListener('click', nuovaRegistrazione);
      document.querySelectorAll('[data-moto]').forEach(function (b) { b.addEventListener('click', function () { modo('moti', b.dataset.moto); }); });
      $('c-douglas').value = stato.douglas;
      ricalcola(); nuovaRegistrazione();
    },
    scena: aggiornaScena, dom: aggiornaDOM, passo: passo,
    ar: function () { var d = descrivi(), e = $('ar-stato'); if (e) { e.textContent = d.t; e.style.color = d.c; } },
    levette: function (mano, ax, ay, dt) {
      if (mano === 'left' && ax) setTw(stato.Tw + ax * 2 * dt);
      if (mano === 'right' && ay) setKG(stato.KG - ay * 0.5 * dt);
    },
    verifica: {
      moti: function (s, m) { m.v = m.v || {}; if (s.stato.modo === 'moti') m.v[s.stato.moto] = 1; return Object.keys(m.v).length >= 6; },
      libero: function (s) { return s.stato.modo === 'libero' && s.stato.zeri.length >= 3; },
      risonanza: function (s) { return s.stato.modo === 'rollio' && s.calc.H > 0 && Math.abs(s.stato.Tw - s.calc.T0) < 1; },
      pinne: function (s) { return s.stato.modo === 'rollio' && s.calc.H > 0 && s.stato.pinne; },
      casse: function (s) { return s.stato.cassa !== 'nessuna'; }
    },
    stato: function () { return { stato: stato, calc: calc, risposta: risposta }; }
  });
})();
