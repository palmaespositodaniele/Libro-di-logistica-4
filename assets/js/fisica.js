/* Fisica della stabilità trasversale statica, per uno scafo qualsiasi.
   Lo scafo è descritto da sezioni trasversali (stazioni) lungo la lunghezza. Per ogni sbandamento
   si cerca il galleggiamento che lascia immerso lo stesso volume (dislocamento costante, assetto
   costante) e si calcola il centro di carena B1 come baricentro del volume immerso.
   Le sovrastrutture non danno spinta (scafo stagno fino al ponte di coperta).
   Script classico (niente moduli): espone l'oggetto globale Fisica. */
var Fisica = (function () {
  'use strict';

  var RHO = 1.025;   // densità acqua di mare (t/m³)
  var G = 9.81;      // accelerazione di gravità (m/s²)

  function rad(d) { return d * Math.PI / 180; }
  function deg(r) { return r * 180 / Math.PI; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- forme di carena ----------
     Per ogni ascissa xi (−1 = poppa, 0 = sezione maestra, +1 = prua) la forma dà i parametri
     della sezione: hTop mezza larghezza in alto, c parte piatta del fondo, Hb altezza della curva
     di sentina, n esponente della curva (2 = arco, 1 = V), D quota del ponte. */
  function mezza(p, y) {
    if (p.Hb <= 0 || y >= p.Hb) return p.hTop;
    var t = 1 - y / p.Hb, q = Math.pow(Math.max(0, 1 - Math.pow(t, p.n)), 1 / p.n);
    return p.hTop * (p.c + (1 - p.c) * q);
  }

  // Chiatta a sezione rettangolare (serve ai test: per lei i conti si fanno anche a mano)
  function chiatta(B, D, L) {
    return {
      nome: 'chiatta', B: B, D: D, L: L,
      param: function () { return { c: 1, Hb: 0, n: 2, hTop: B / 2, D: D }; }
    };
  }

  // Nave da carico: corpo cilindrico al centro, sentina arrotondata (raggio R),
  // prua affinata a V, poppa con specchio, cavallino verso prua e verso poppa.
  function nave(o) {
    var b = o.B / 2, cMid = 1 - o.R / b;
    return {
      nome: 'nave', B: o.B, D: o.D, L: o.L,
      param: function (xi) {
        var tb = clamp((xi - 0.2) / 0.8, 0, 1), ts = clamp((-xi - 0.35) / 0.65, 0, 1), p;
        if (tb > 0) p = { c: cMid * Math.pow(1 - tb, 1.5), Hb: o.R + (9 - o.R) * tb, n: 2 - 0.8 * tb, hTop: b * Math.max(0.015, 1 - Math.pow(tb, 2.4)) };
        else if (ts > 0) p = { c: cMid * Math.pow(1 - ts, 1.3), Hb: o.R + (10 - o.R) * Math.pow(ts, 1.2), n: 2 - 0.6 * ts, hTop: b * (1 - 0.28 * Math.pow(ts, 1.5)) };
        else p = { c: cMid, Hb: o.R, n: 2, hTop: b };
        var xp = Math.max(0, xi), xa = Math.max(0, -xi);
        p.D = o.D + o.cavallino * xp * xp + 0.4 * o.cavallino * xa * xa;
        return p;
      }
    };
  }

  // quote dei punti di una sezione: fitti sulla curva di sentina, radi sul fianco dritto
  function quote(p, nb, na) {
    var ys = [], H = Math.min(p.Hb, p.D);
    if (H > 0) for (var k = 0; k <= nb; k++) ys.push(H * (1 - Math.cos(Math.PI / 2 * k / nb)));
    else ys.push(0);
    for (var j = 1; j <= na; j++) ys.push(H + (p.D - H) * j / na);
    return ys;
  }
  // contorno chiuso della sezione: dritta dal basso in alto, poi sinistra dall'alto in basso
  function contorno(p, ys) {
    var dx = [], sx = [];
    for (var i = 0; i < ys.length; i++) { var h = mezza(p, ys[i]); dx.push([h, ys[i]]); sx.push([-h, ys[i]]); }
    return dx.concat(sx.reverse());
  }

  // Sbandamento θ positivo = a dritta (lato +x verso il basso). Origine nella chiglia K.
  function ruota(x, y, th) {
    var c = Math.cos(th), s = Math.sin(th);
    return [x * c + y * s, -x * s + y * c];
  }

  // Parte del poligono sotto la quota w: area, baricentro e larghezza al taglio
  function sotto(poly, w) {
    var out = [], n = poly.length, xa = Infinity, xb = -Infinity;
    for (var i = 0; i < n; i++) {
      var a = poly[i], b = poly[(i + 1) % n], ina = a[1] <= w, inb = b[1] <= w;
      if (ina) out.push(a);
      if (ina !== inb) {
        var t = (w - a[1]) / (b[1] - a[1]), x = a[0] + t * (b[0] - a[0]);
        out.push([x, w]);
        if (x < xa) xa = x;
        if (x > xb) xb = x;
      }
    }
    var A = 0, cx = 0, cy = 0;
    for (var j = 0; j < out.length; j++) {
      var p = out[j], q = out[(j + 1) % out.length], cr = p[0] * q[1] - q[0] * p[1];
      A += cr; cx += (p[0] + q[0]) * cr; cy += (p[1] + q[1]) * cr;
    }
    A /= 2;
    var r = { A: Math.abs(A), cx: 0, cy: 0, larg: xb > xa ? xb - xa : 0, poly: out };
    if (Math.abs(A) > 1e-12) { r.cx = cx / (6 * A); r.cy = cy / (6 * A); }
    return r;
  }

  /* ---------- il modello di una nave ---------- */
  function Modello(forma, opz) {
    opz = opz || {};
    var N = opz.stazioni || 41;                 // dispari: regola di Simpson
    var h = forma.L / (N - 1), st = [];
    for (var i = 0; i < N; i++) {
      var xi = -1 + 2 * i / (N - 1), p = forma.param(xi), ys = quote(p, opz.sentina || 14, 4);
      var peso = h / 3 * (i === 0 || i === N - 1 ? 1 : i % 2 ? 4 : 2);
      st.push({ xi: xi, p: p, poly: contorno(p, ys), peso: peso, iPonte: ys.length - 1 });
    }
    this.forma = forma;
    this.B = forma.B; this.D = forma.D; this.L = forma.L;
    this.k = 0.4 * forma.B;                     // raggio d'inerzia per il rollio ≈ 0,4·B
    this.st = st;
    this.iMid = (N - 1) / 2;
    this.delta = null;
  }

  Modello.prototype.ruotati = function (th) {
    var c = Math.cos(th), s = Math.sin(th);
    return this.st.map(function (z) { return z.poly.map(function (q) { return [q[0] * c + q[1] * s, -q[0] * s + q[1] * c]; }); });
  };

  // volume e larghezza del galleggiamento (integrati lungo la nave) con il pelo libero a quota w
  Modello.prototype.volume = function (rot, w) {
    var V = 0, Aw = 0, Mx = 0, My = 0;
    for (var i = 0; i < rot.length; i++) {
      var r = sotto(rot[i], w), pe = this.st[i].peso;
      V += pe * r.A; Aw += pe * r.larg; Mx += pe * r.A * r.cx; My += pe * r.A * r.cy;
    }
    return { V: V, Aw: Aw, Mx: Mx, My: My };
  };

  // galleggiamento w che dà il volume V (Newton con salvagente di bisezione)
  Modello.prototype.galleggiamento = function (rot, V, w0) {
    var lo = Infinity, hi = -Infinity;
    rot.forEach(function (p) { p.forEach(function (q) { if (q[1] < lo) lo = q[1]; if (q[1] > hi) hi = q[1]; }); });
    var w = (w0 !== undefined && w0 > lo && w0 < hi) ? w0 : (lo + hi) / 2;
    for (var it = 0; it < 80; it++) {
      var r = this.volume(rot, w), e = r.V - V;
      if (Math.abs(e) <= 1e-10 * V) break;
      if (e < 0) lo = w; else hi = w;
      var wn = r.Aw > 1e-9 ? w - e / r.Aw : NaN;
      w = (wn > lo && wn < hi) ? wn : (lo + hi) / 2;
      if (hi - lo < 1e-12) break;
    }
    return w;
  };

  // carena a uno sbandamento qualunque (gradi), calcolo diretto
  Modello.prototype.carena = function (dg, V, w0) {
    var rot = this.ruotati(rad(dg)), w = this.galleggiamento(rot, V, w0), r = this.volume(rot, w);
    return { w: w, KN: r.Mx / r.V, By: r.My / r.V, rot: rot };
  };

  // carene dritte all'immersione T
  Modello.prototype.idrostatiche = function (T) {
    var V = 0, My = 0, Aw = 0, I = 0;
    for (var i = 0; i < this.st.length; i++) {
      var r = sotto(this.st[i].poly, T), pe = this.st[i].peso;
      V += pe * r.A; My += pe * r.A * r.cy; Aw += pe * r.larg; I += pe * r.larg * r.larg * r.larg / 12;
    }
    var KB = My / V, BM = I / V;
    return { T: T, V: V, delta: RHO * V, KB: KB, BM: BM, KM: KB + BM, Aw: Aw, TPC: RHO * Aw / 100 };
  };

  Modello.prototype.immersione = function (delta) {
    var lo = 0.001, hi = this.D;
    for (var i = 0; i < 60; i++) { var m = (lo + hi) / 2; if (this.idrostatiche(m).delta < delta) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };

  // Prepara le tabelle per un dislocamento: per ogni grado da 0° a 180° KN, galleggiamento e B1
  Modello.prototype.imposta = function (delta) {
    if (this.delta === delta) return;
    var T = this.immersione(delta), h = this.idrostatiche(T), V = delta / RHO;
    var KN = [], W = [], BY = [], w = T, ponte = null, mid = this.st[this.iMid];
    for (var d = 0; d <= 180; d++) {
      var c = this.carena(d, V, w);
      w = c.w;
      KN.push(c.KN); W.push(w); BY.push(c.By);
      if (ponte === null && d > 0 && c.rot[this.iMid][mid.iPonte][1] < w) ponte = d;
    }
    // angolo esatto in cui il ponte (alla sezione maestra) tocca l'acqua
    if (ponte !== null) {
      var a = ponte - 1, b = ponte;
      for (var k = 0; k < 30; k++) {
        var m = (a + b) / 2, cm = this.carena(m, V, W[ponte]);
        if (cm.rot[this.iMid][mid.iPonte][1] < cm.w) b = m; else a = m;
      }
      ponte = (a + b) / 2;
    }
    this.delta = delta; this.V = V; this.T = T; this.h = h;
    this.tab = { KN: KN, W: W, BY: BY, ponte: ponte };
  };

  // valori a un angolo qualunque (gradi, da −180 a 180), interpolati dalle tabelle
  Modello.prototype.interp = function (dg) {
    var s = dg < 0 ? -1 : 1, a = Math.min(180, Math.abs(dg)), i = Math.min(179, Math.floor(a)), f = a - i, t = this.tab;
    return {
      KN: s * (t.KN[i] + (t.KN[i + 1] - t.KN[i]) * f),
      w: t.W[i] + (t.W[i + 1] - t.W[i]) * f,
      By: t.BY[i] + (t.BY[i + 1] - t.BY[i]) * f
    };
  };

  // Braccio GZ = KN − KG·sinθ (positivo con θ positivo = raddrizzante)
  Modello.prototype.gz = function (dg, KG) { return this.interp(dg).KN - KG * Math.sin(rad(dg)); };

  // Prometacentro: dove la retta d'azione della spinta taglia l'asse di simmetria. KMθ = KN/sinθ
  Modello.prototype.KMtheta = function (dg) {
    var a = Math.abs(dg);
    if (a < 0.5) return this.h.KM;
    if (a > 170) return null;          // quasi capovolta: la spinta è quasi parallela all'asse
    return this.interp(dg).KN / Math.sin(rad(dg));
  };

  // Sezione maestra ruotata e sua parte immersa (per disegnarla)
  Modello.prototype.sezione = function (dg, w) {
    var th = rad(dg), poly = this.st[this.iMid].poly.map(function (q) { return ruota(q[0], q[1], th); });
    var mid = this.st[this.iMid], iP = mid.iPonte, n = poly.length;
    return {
      poly: poly, sub: sotto(poly, w).poly,
      ponteInAcqua: poly[iP][1] < w || poly[n - 1 - iP][1] < w,
      sentinaFuori: poly[0][1] > w || poly[n - 1][1] > w
    };
  };

  // Formula a murate verticali: GZ = sinθ·(GM + ½·BM·tan²θ)
  function murate(th, GM, BM) { var t = Math.tan(th); return Math.sin(th) * (GM + 0.5 * BM * t * t); }

  // Periodo naturale di rollio: T = 2π·k/√(g·GM)
  Modello.prototype.periodo = function (GM) { return GM > 0.005 ? 2 * Math.PI * this.k / Math.sqrt(G * GM) : null; };

  // Curva GZ(θ) da 0° a 180° e i suoi punti notevoli
  Modello.prototype.curva = function (KG) {
    var GM = this.h.KM - KG, BM = this.h.BM, self = this, t = this.tab;
    var punti = [];
    for (var d = 0; d <= 180; d++) punti.push({ deg: d, gz: t.KN[d] - KG * Math.sin(rad(d)), murate: d < 89 ? murate(rad(d), GM, BM) : null });
    var f = function (x) { return self.gz(x, KG); };
    function zero(a, b) {
      var fa = f(a);
      for (var i = 0; i < 50; i++) { var m = (a + b) / 2, fm = f(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; }
      return (a + b) / 2;
    }
    var ingavonamento = null, scomparsa = null, max = null, inizio = 1;
    if (GM < -0.005) {
      for (var i = 1; i < punti.length; i++) {
        if (punti[i].gz > 0 && punti[i - 1].gz <= 0) { ingavonamento = zero(Math.max(0.01, punti[i - 1].deg), punti[i].deg); inizio = i; break; }
      }
    }
    if (GM >= -0.005 || ingavonamento !== null) {
      for (var j = inizio; j < punti.length; j++) {
        if (!max || punti[j].gz > max.gz) max = punti[j];
        if (j > inizio && punti[j].gz <= 0 && punti[j - 1].gz > 0) { scomparsa = zero(punti[j - 1].deg, punti[j].deg); break; }
      }
    }
    return {
      punti: punti, GM: GM, BM: BM, KM: this.h.KM,
      angoloPonte: t.ponte, validita: t.ponte === null ? 60 : Math.min(60, t.ponte),
      ingavonamento: ingavonamento, scomparsa: scomparsa,
      max: max && max.gz > 0 ? max : null,
      siCapovolge: GM < -0.005 && ingavonamento === null
    };
  };

  /* ---------- idrostatica longitudinale (laboratorio) ----------
     Ascisse X misurate dalla perpendicolare addietro AP (X = 0 a poppa, X = L a prua), come nelle tavole.
     Le carene dritte usano galleggiamento parallelo alla chiglia; con l'assetto ogni stazione ha la sua
     immersione T(X) = Tc + (X − L/2)/L · t, dove Tc è l'immersione al centro e t = TF − TA (positivo appruato). */
  Modello.prototype.Xst = function (i) { return (this.st[i].xi + 1) * this.L / 2; };

  // elementi delle carene dritte all'immersione T (tutte le colonne della tavola)
  Modello.prototype.tavolaRiga = function (T) {
    var V = 0, My = 0, Mx = 0, Aw = 0, Sx = 0, I = 0, i, r;
    for (i = 0; i < this.st.length; i++) {
      r = sotto(this.st[i].poly, T);
      var pe = this.st[i].peso, X = this.Xst(i);
      V += pe * r.A; My += pe * r.A * r.cy; Mx += pe * r.A * X;
      Aw += pe * r.larg; Sx += pe * r.larg * X; I += pe * r.larg * r.larg * r.larg / 12;
    }
    var XF = Sx / Aw, IL = 0;
    for (i = 0; i < this.st.length; i++) {
      r = sotto(this.st[i].poly, T);
      var d = this.Xst(i) - XF;
      IL += this.st[i].peso * r.larg * d * d;
    }
    var delta = RHO * V, KB = My / V, BM = I / V, BML = IL / V;
    return {
      T: T, V: V, delta: delta, TPC: RHO * Aw / 100, MCTC: delta * BML / (100 * this.L),
      XB: Mx / V, XF: XF, KB: KB, BM: BM, KM: KB + BM, BML: BML, KML: KB + BML, Aw: Aw
    };
  };

  // tavola delle carene dritte da T0 a T1 con passo dT (m)
  Modello.prototype.tavola = function (T0, T1, dT) {
    var righe = [], n = Math.round((T1 - T0) / dT);
    for (var k = 0; k <= n; k++) righe.push(this.tavolaRiga(Math.round((T0 + k * dT) * 1000) / 1000));
    return righe;
  };

  // volume immerso e suo baricentro con immersione Tc al centro e assetto t
  Modello.prototype.carenaAssetto = function (Tc, t) {
    var V = 0, Mx = 0, Mz = 0, L = this.L;
    for (var i = 0; i < this.st.length; i++) {
      var X = this.Xst(i), r = sotto(this.st[i].poly, Tc + (X - L / 2) / L * t), pe = this.st[i].peso;
      V += pe * r.A; Mx += pe * r.A * X; Mz += pe * r.A * r.cy;
    }
    return { V: V, XB: V > 0 ? Mx / V : L / 2, KB: V > 0 ? Mz / V : 0 };
  };

  // equilibrio longitudinale: per Δ e XG trova Tc e t con B sulla verticale di G
  Modello.prototype.assetto = function (delta, XG) {
    var V = delta / RHO, Tc = this.immersione(delta), t = 0, L = this.L;
    for (var it = 0; it < 30; it++) {
      var c = this.carenaAssetto(Tc, t), e1 = c.V - V, e2 = c.XB - XG;
      if (Math.abs(e1) < 1e-7 * V && Math.abs(e2) < 1e-6) break;
      var a = this.carenaAssetto(Tc + 1e-3, t), b = this.carenaAssetto(Tc, t + 1e-3);
      var j11 = (a.V - c.V) / 1e-3, j12 = (b.V - c.V) / 1e-3, j21 = (a.XB - c.XB) / 1e-3, j22 = (b.XB - c.XB) / 1e-3;
      var det = j11 * j22 - j12 * j21;
      if (Math.abs(det) < 1e-12) break;
      Tc -= clamp((e1 * j22 - e2 * j12) / det, -1, 1);
      t -= clamp((j11 * e2 - j21 * e1) / det, -2, 2);
    }
    var fin = this.carenaAssetto(Tc, t);
    return {
      Tc: Tc, t: t, TA: Tc - t / 2, TF: Tc + t / 2, XB: fin.XB, KB: fin.KB, V: fin.V,
      T: function (X) { return Tc + (X - L / 2) / L * t; }
    };
  };

  return {
    RHO: RHO, G: G, rad: rad, deg: deg, clamp: clamp, ruota: ruota, mezza: mezza, sotto: sotto,
    chiatta: chiatta, nave: nave, quote: quote, contorno: contorno, murate: murate, Modello: Modello
  };
})();
