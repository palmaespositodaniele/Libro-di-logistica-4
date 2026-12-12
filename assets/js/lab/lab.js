/* Nave-laboratorio: la vasca navale del laboratorio di stabilità (da una bozza di Cristiano Barra)
   con una sola nave da carico, a cui ogni lezione aggiunge un modulo.
   Questo file è il nucleo: renderer, vasca, nave, camera, pannelli e controller del visore,
   realtà aumentata sul telefono. I moduli si registrano con Lab.registra({...}).
   Script classico: usa THREE (assets/vendor/three.min.js) e Fisica (assets/js/fisica.js). */
var Lab = (function () {
  'use strict';

  var F = Fisica;
  var NAVE = F.nave({ L: 120, B: 18, D: 12, R: 2, cavallino: 2 });
  var mod = new F.Modello(NAVE);

  var S = 1 / 12;                 // scala del plastico: 1 m di nave = 1/12 m
  var ACQUA_Y = 1.0;              // pelo libero della vasca (m dal pavimento)
  var Z_SEZ = -1.35;              // sezione maestra davanti a chi guarda
  var Z_INT = Z_SEZ - NAVE.L / 2 * S - 0.35;   // nave intera: la prua resta dietro il vetro
  var TX = 2.2, TZ0 = -0.85, TZ1 = -13.2, TB = -0.6;   // vasca: mezza larghezza, vetro, fondo
  var COL = { k: 0x9fb0c0, b0: 0x4f86e8, b1: 0x38a8e0, g: 0xf4b63f, m: 0x3fd3e8, mt: 0xf472b6, z: 0xb98cf5, peso: 0xf0605d, spinta: 0x34c77b };

  var ua = navigator.userAgent;
  var TELEFONO = /Android|iPhone|iPad|iPod/i.test(ua) && !/Pico|OculusBrowser|Quest/i.test(ua);

  /* ---------- numeri all'italiana ---------- */
  function f(n, d) { if (Math.abs(n) < 0.5 * Math.pow(10, -d)) n = 0; return n.toFixed(d).replace('.', ','); }
  function fs(n, d) { return (n > 0.5 * Math.pow(10, -d) ? '+' : '') + f(n, d); }
  function mig(n) { return Math.round(n).toLocaleString('it-IT'); }
  var clamp = F.clamp;
  function avvolgi(d) { while (d > 180) d -= 360; while (d <= -180) d += 360; return d; }
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- renderer, scena, camera ---------- */
  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  $('scena').appendChild(renderer.domElement);

  var SFONDO = new THREE.Color(0xdfe5ea);       // sala vasche chiara, intonata alle pagine del libro
  var scene = new THREE.Scene();
  scene.background = SFONDO;
  var camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.01, 80);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8f9aa6, 1.7));
  var sole = new THREE.DirectionalLight(0xffffff, 2.6);
  sole.position.set(3, 6, 5);
  scene.add(sole);
  var controluce = new THREE.DirectionalLight(0x9cc8ff, 0.8);
  controluce.position.set(-4, 3, -8);
  scene.add(controluce);

  var mondo = new THREE.Group();          // tutto il laboratorio (si rimpicciolisce in realtà aumentata)
  scene.add(mondo);

  /* ---------- pavimento con la vasca incassata ---------- */
  var pavimento = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var x = c.getContext('2d');
    x.fillStyle = '#c7ced5'; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = '#aeb7c0'; x.lineWidth = 3; x.strokeRect(0, 0, 128, 128);
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    var forma = new THREE.Shape();
    forma.moveTo(-14, -10); forma.lineTo(14, -10); forma.lineTo(14, 22); forma.lineTo(-14, 22); forma.closePath();
    var buco = new THREE.Path();
    buco.moveTo(-TX - 0.06, -TZ0 - 0.06); buco.lineTo(-TX - 0.06, -TZ1 + 0.06); buco.lineTo(TX + 0.06, -TZ1 + 0.06); buco.lineTo(TX + 0.06, -TZ0 - 0.06); buco.closePath();
    forma.holes.push(buco);
    var m = new THREE.Mesh(new THREE.ShapeGeometry(forma).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
    mondo.add(m);
    return m;
  })();

  /* ---------- vasca navale ---------- */
  var vasca = new THREE.Group();
  mondo.add(vasca);
  var acqua, pelo;
  (function () {
    var lz = TZ0 - TZ1, cz = (TZ0 + TZ1) / 2, alto = ACQUA_Y + 0.08;
    acqua = new THREE.Mesh(new THREE.BoxGeometry(2 * TX, ACQUA_Y - TB, lz),
      new THREE.MeshStandardMaterial({ color: 0x1f86c4, transparent: true, opacity: 0.2, roughness: 0.15, depthWrite: false }));
    acqua.position.set(0, (ACQUA_Y + TB) / 2, cz);
    acqua.renderOrder = 2;
    vasca.add(acqua);
    pelo = new THREE.Mesh(new THREE.PlaneGeometry(2 * TX, lz).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x3fa6dc, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.2, depthWrite: false }));
    pelo.position.set(0, ACQUA_Y, cz);
    pelo.renderOrder = 3;
    vasca.add(pelo);
    var bordoAcqua = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(2 * TX, lz).rotateX(-Math.PI / 2)),
      new THREE.LineBasicMaterial({ color: 0x7fd3ff }));
    bordoAcqua.position.set(0, ACQUA_Y + 0.002, cz);
    vasca.add(bordoAcqua);
    // vetri e telaio
    var vetro = new THREE.MeshStandardMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.06, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
    var lastre = new THREE.Mesh(new THREE.BoxGeometry(2 * TX, alto - TB, lz), vetro);
    lastre.position.set(0, (alto + TB) / 2, cz);
    vasca.add(lastre);
    var metallo = new THREE.MeshStandardMaterial({ color: 0x8ea3b6, roughness: 0.4, metalness: 0.6 });
    function trave(w, h, d, x, y, z) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), metallo); b.position.set(x, y, z); vasca.add(b); }
    // davanti niente traverse: il vetro non deve tagliare la vista della sezione
    trave(2 * TX + 0.08, 0.05, 0.05, 0, alto, TZ1);
    trave(0.05, 0.05, lz, -TX, alto, cz); trave(0.05, 0.05, lz, TX, alto, cz);
    for (var z = TZ0; z >= TZ1 - 0.01; z -= lz / 6) { trave(0.05, alto, 0.05, -TX, alto / 2, z); trave(0.05, alto, 0.05, TX, alto / 2, z); }
    var fondo = new THREE.Mesh(new THREE.BoxGeometry(2 * TX, 0.04, lz), new THREE.MeshStandardMaterial({ color: 0x2f6c8f, roughness: 0.9 }));
    fondo.position.set(0, TB - 0.02, cz);
    vasca.add(fondo);
  })();

  /* ---------- la nave ----------
     nave: origine sul pelo libero, sul piano della sezione maestra (asse z verso prua, x verso dritta)
     assetto: immersione e assetto longitudinale (rotazione intorno a x)
     scafo: origine nella chiglia K, ruota con lo sbandamento */
  var nave = new THREE.Group();
  nave.position.set(0, ACQUA_Y, Z_SEZ);
  mondo.add(nave);
  var assetto = new THREE.Group();
  nave.add(assetto);
  var scafo = new THREE.Group();
  assetto.add(scafo);

  // vernice dello scafo: antivegetativa rossa, linea bianca, fiancata blu (secondo la quota)
  function colore(hex) { var c = new THREE.Color(hex); return 'vec3(' + c.r.toFixed(4) + ',' + c.g.toFixed(4) + ',' + c.b.toFixed(4) + ')'; }
  var matScafo = new THREE.MeshStandardMaterial({ color: 0x1c3557, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide });
  matScafo.onBeforeCompile = function (sh) {
    sh.vertexShader = 'varying float vQuota;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vQuota = position.y;');
    sh.fragmentShader = 'varying float vQuota;\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );',
      'vec3 tinta = vQuota < ' + (6.3 * S).toFixed(5) + ' ? ' + colore(0xa3262a) + ' : (vQuota < ' + (6.6 * S).toFixed(5) + ' ? ' + colore(0xeeeeee) + ' : diffuse);\n' +
      '  vec4 diffuseColor = vec4( tinta, opacity );');
  };
  var matPonte = new THREE.MeshStandardMaterial({ color: 0x5f7568, roughness: 0.85, side: THREE.DoubleSide });
  var matSezione = new THREE.MeshStandardMaterial({ color: 0x223140, roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 });
  var matBianco = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.6 });
  var matVetri = new THREE.MeshStandardMaterial({ color: 0x14212e, roughness: 0.2, metalness: 0.5 });
  var matGiallo = new THREE.MeshStandardMaterial({ color: 0xf2b134, roughness: 0.5 });
  var matNero = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.7 });
  var matRuggine = new THREE.MeshStandardMaterial({ color: 0xa44a2c, roughness: 0.7 });
  var matArancio = new THREE.MeshStandardMaterial({ color: 0xf26b1d, roughness: 0.5 });
  var matGru = new THREE.MeshStandardMaterial({ color: 0xc7b07a, roughness: 0.6 });

  function contornoVisivo(xi) {
    var p = NAVE.param(xi), ys = F.quote(p, 14, 6), loop = [], k;
    for (k = ys.length - 1; k >= 0; k--) loop.push([-F.mezza(p, ys[k]), ys[k]]);
    for (k = 0; k < ys.length; k++) loop.push([F.mezza(p, ys[k]), ys[k]]);
    return { p: p, loop: loop };
  }
  function tappo(loop, z, mat) {
    var sh = new THREE.Shape(loop.map(function (q) { return new THREE.Vector2(q[0] * S, q[1] * S); }));
    var m = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat);
    m.position.z = z * S;
    return m;
  }
  // mezzo scafo tra xi0 e xi1: fasciame, ponte, battagliola
  function mezzoScafo(xi0, xi1, n) {
    var g = new THREE.Group(), pos = [], idx = [], ponte = [], pIdx = [], M = 0, ringhieraDx = [], ringhieraSx = [];
    for (var i = 0; i < n; i++) {
      var t = i / (n - 1), xi = xi0 + (xi1 - xi0) * t, c = contornoVisivo(xi), z = xi * NAVE.L / 2;
      M = c.loop.length;
      c.loop.forEach(function (q) { pos.push(q[0] * S, q[1] * S, z * S); });
      ponte.push(-c.p.hTop * S, c.p.D * S, z * S, c.p.hTop * S, c.p.D * S, z * S);
      ringhieraDx.push(new THREE.Vector3(c.p.hTop * S, (c.p.D + 1.1) * S, z * S));
      ringhieraSx.push(new THREE.Vector3(-c.p.hTop * S, (c.p.D + 1.1) * S, z * S));
    }
    for (i = 0; i < n - 1; i++) {
      for (var k = 0; k < M - 1; k++) { var a = i * M + k, b = (i + 1) * M + k; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      var p0 = i * 2; pIdx.push(p0, p0 + 2, p0 + 1, p0 + 2, p0 + 3, p0 + 1);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, matScafo));
    var gp = new THREE.BufferGeometry();
    gp.setAttribute('position', new THREE.Float32BufferAttribute(ponte, 3));
    gp.setIndex(pIdx); gp.computeVertexNormals();
    g.add(new THREE.Mesh(gp, matPonte));
    var matR = new THREE.LineBasicMaterial({ color: 0xd8dee4 });
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringhieraDx), matR));
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringhieraSx), matR));
    return g;
  }
  function quotaPonte(z) { return NAVE.param(z / (NAVE.L / 2)).D; }
  function blocco(g, w, h, d, x, y, z, mat) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), mat);
    m.position.set(x * S, (y + h / 2) * S, z * S);
    g.add(m);
    return m;
  }
  function cilindro(g, r, h, x, y, z, mat) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(r * S, r * S, h * S, 16), mat);
    m.position.set(x * S, (y + h / 2) * S, z * S);
    g.add(m);
    return m;
  }
  function boccaporte(g, zc) {
    var y = quotaPonte(zc);
    blocco(g, 13.4, 1.2, 13.4, 0, y, zc, matPonte);
    blocco(g, 13, 0.7, 13, 0, y + 1.2, zc, matRuggine);
    for (var j = -2; j <= 2; j++) blocco(g, 13.05, 0.12, 0.25, 0, y + 1.85, zc + j * 2.6, matNero);
  }
  function gru(g, zc, verso) {
    var y = quotaPonte(zc);
    cilindro(g, 1.2, 7, 0, y, zc, matGru);
    blocco(g, 2.6, 2.2, 3, 0, y + 7, zc, matGru);
    var braccio = new THREE.Mesh(new THREE.BoxGeometry(0.7 * S, 0.7 * S, 22 * S), matGru);
    braccio.position.set(0, (y + 9.5) * S, (zc + verso * 9.5) * S);
    braccio.rotation.x = verso * 0.32;
    g.add(braccio);
    return braccio;
  }

  var poppa = mezzoScafo(-1, 0, 44), prua = mezzoScafo(0, 1, 44);
  scafo.add(poppa); scafo.add(prua);
  var mezzeria = contornoVisivo(0);
  var tappoSezione = tappo(mezzeria.loop, 0.02, matSezione);
  poppa.add(tappoSezione);
  poppa.add(tappo(contornoVisivo(-1).loop, -NAVE.L / 2 + 0.01, matScafo));
  var contornoSezione = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(mezzeria.loop.map(function (q) { return new THREE.Vector3(q[0] * S, q[1] * S, 0.004); })),
    new THREE.LineBasicMaterial({ color: 0xdfe7ee }));
  poppa.add(contornoSezione);

  // sovrastrutture a poppa
  (function () {
    var g = poppa, y0 = quotaPonte(-51);
    blocco(g, 14, 2.8, 10, 0, y0, -51, matBianco);
    blocco(g, 13, 2.8, 9, 0, y0 + 2.8, -51.5, matBianco);
    blocco(g, 12, 2.8, 8, 0, y0 + 5.6, -52, matBianco);
    blocco(g, 13, 2.6, 6, 0, y0 + 8.4, -49.5, matBianco);
    blocco(g, 19, 2.6, 2.5, 0, y0 + 8.4, -47.75, matBianco);
    blocco(g, 12.5, 0.9, 0.2, 0, y0 + 1.1, -46, matVetri);
    blocco(g, 11.5, 0.9, 0.2, 0, y0 + 3.9, -47, matVetri);
    blocco(g, 10.5, 0.9, 0.2, 0, y0 + 6.7, -48, matVetri);
    blocco(g, 18.2, 1.1, 0.2, 0, y0 + 9.4, -46.45, matVetri);
    blocco(g, 4, 7, 5, 0, y0 + 8.4, -54.5, matGiallo);
    blocco(g, 4.05, 1.3, 5.05, 0, y0 + 14.2, -54.5, matNero);
    cilindro(g, 0.25, 6, 0, y0 + 11, -50, matBianco);
    blocco(g, 4, 0.25, 0.25, 0, y0 + 15.5, -50, matBianco);
    blocco(g, 2.2, 2.2, 7, 7.6, y0 + 3.4, -51, matArancio);
    blocco(g, 2.2, 2.2, 7, -7.6, y0 + 3.4, -51, matArancio);
    boccaporte(g, -34); boccaporte(g, -16);
    gru(g, -25, 1);
  })();
  // a prua
  (function () {
    var g = prua;
    boccaporte(g, 16); boccaporte(g, 34);
    gru(g, 25, -1);
    cilindro(g, 0.35, 10, 0, quotaPonte(50), 50, matBianco);
    blocco(g, 6, 1.4, 6, 0, quotaPonte(56), 54.5, matPonte);
  })();

  /* ---------- segni sopra la scena: punti, etichette, frecce ---------- */
  function rr(x, a, b, w, h, r) {
    x.beginPath();
    x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
  }
  function sopra(m, ordine) { m.renderOrder = ordine; return m; }
  function matSopra(colore, extra) {
    var o = { color: colore, depthTest: false, transparent: true };
    for (var k in extra) o[k] = extra[k];
    return new THREE.MeshBasicMaterial(o);
  }
  // segni (punti, frecce, etichette): restano leggibili anche da lontano, crescono con la distanza dalla telecamera
  var segni = [], vSegno = new THREE.Vector3(), vCam = new THREE.Vector3(), prefLab = preferenze();
  function preferenze() { try { return JSON.parse(localStorage.getItem('libroNave4.lab')) || {}; } catch (e) { return {}; } }
  function salvaPreferenze() { try { localStorage.setItem('libroNave4.lab', JSON.stringify(prefLab)); } catch (e) { /* facoltativo */ } }
  function scalaSegni() {
    var cam = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera, ms = mondo.scale.x || 1, extra = prefLab.segni || 1;
    cam.getWorldPosition(vCam);
    for (var i = 0; i < segni.length; i++) {
      var o = segni[i];
      if (!o.visible || !o.parent) continue;
      o.getWorldPosition(vSegno);
      var k = Math.min(5, Math.max(1, vSegno.distanceTo(vCam) / ms / 3)) * extra;
      if (o.isSprite) o.scale.set(o.userData.bx * k, o.userData.by * k, 1);
      else if (o.userData.asta) { o.userData.asta.scale.x = o.userData.asta.scale.z = k; o.userData.punta.scale.x = o.userData.punta.scale.z = k; }
      else o.scale.setScalar(k);
    }
  }
  function punto(colore, r, padre) { var m = sopra(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), matSopra(colore)), 14); (padre || nave).add(m); segni.push(m); return m; }
  function disegnaEtichetta(s, testo, colore) {
    var c = s.userData.canvas, x = c.getContext('2d'), font = '700 60px Atkinson, sans-serif';
    x.font = font;
    var w = Math.ceil(x.measureText(testo).width) + 44;
    c.width = w; c.height = 92;
    x.font = font;
    x.fillStyle = 'rgba(11,37,69,0.92)'; rr(x, 3, 3, w - 6, 86, 22); x.fill();
    x.lineWidth = 5; x.strokeStyle = colore; x.stroke();
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(testo, w / 2, 49);
    if (s.material.map) s.material.map.dispose();
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    s.material.map = t; s.material.needsUpdate = true;
    var k = s.userData.dim || 0.034;
    s.userData.bx = k * w / 92; s.userData.by = k;
    s.scale.set(k * w / 92, k, 1);
    s.userData.testo = testo;
  }
  function etichetta(testo, colore, padre, dim) {
    var s = sopra(new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })), 20);
    s.userData = { canvas: document.createElement('canvas'), colore: colore, dim: dim };
    disegnaEtichetta(s, testo, colore);
    s.cambia = function (t) { if (t !== s.userData.testo) disegnaEtichetta(s, t, s.userData.colore); };
    (padre || nave).add(s); segni.push(s);
    return s;
  }
  function freccia(colore, padre) {
    var g = new THREE.Group(), mat = matSopra(colore);
    var asta = sopra(new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 1, 10).translate(0, 0.5, 0), mat), 12);
    var punta = sopra(new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 16), mat), 12);
    g.add(asta); g.add(punta);
    g.userData = { asta: asta, punta: punta };
    (padre || nave).add(g); segni.push(g);
    return g;
  }
  function lunghezzaFreccia(g, L) { g.userData.asta.scale.y = Math.max(0.001, L - 0.045); g.userData.punta.position.y = L - 0.0225; }
  function tratteggio(colore, padre) {
    var l = sopra(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]),
      new THREE.LineDashedMaterial({ color: colore, dashSize: 0.018, gapSize: 0.012, depthTest: false, transparent: true })), 10);
    (padre || nave).add(l);
    return l;
  }
  function segmento(l, a, b) {
    var p = l.geometry.attributes.position;
    p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z); p.needsUpdate = true;
    l.geometry.computeBoundingSphere();
    l.computeLineDistances();
  }

  /* ---------- moduli ---------- */
  var moduli = {}, ordine = [], M = null;
  var sporco = true, pannelliSporchi = true;
  function registra(m) { moduli[m.id] = m; ordine.push(m.id); }

  /* ---------- viste e camera ---------- */
  var VISTE = {
    sezione: { z: Z_SEZ, yaw: 0.22, pitch: 0.12, r: 1.9, t: new THREE.Vector3(0, ACQUA_Y + 0.08, Z_SEZ), sezione: true },
    intera: { z: Z_INT, yaw: 0.75, pitch: 0.3, r: 9.5, t: new THREE.Vector3(0, ACQUA_Y + 0.4, Z_INT) }
  };
  var orbita = { yaw: VISTE.sezione.yaw, pitch: VISTE.sezione.pitch, r: VISTE.sezione.r, bersaglio: VISTE.sezione.t.clone(), rMin: 0.6 };
  var volo = null;            // passaggio animato fra le viste
  var vistaAttuale = 'sezione';
  function vista(v) {
    vistaAttuale = v;
    var V2 = VISTE[v], sez = !!V2.sezione;
    prua.visible = !sez;
    tappoSezione.visible = contornoSezione.visible = sez;
    volo = { t: 0, da: { z: nave.position.z, yaw: orbita.yaw, pitch: orbita.pitch, r: orbita.r, b: orbita.bersaglio.clone() }, a: V2 };
    if (M && M.vista) M.vista(v);
    sporco = true;
  }
  function avanzaVolo(dt) {
    if (!volo) return;
    volo.t = Math.min(1, volo.t + dt / 1.2);
    var s = volo.t * volo.t * (3 - 2 * volo.t), d = volo.da, a = volo.a;
    nave.position.z = d.z + (a.z - d.z) * s;
    if (!renderer.xr.isPresenting) {
      orbita.yaw = d.yaw + (a.yaw - d.yaw) * s; orbita.pitch = d.pitch + (a.pitch - d.pitch) * s; orbita.r = d.r + (a.r - d.r) * s;
      orbita.bersaglio.lerpVectors(d.b, a.t, s);
      applicaOrbita();
    }
    if (volo.t >= 1) volo = null;
  }
  function applicaOrbita() {
    var o = orbita, b = o.bersaglio, asp = camera.aspect, r = o.r * (asp < 1 ? 1 / (asp * 0.85) : 1);   // schermo verticale: più lontano
    camera.position.set(b.x + r * Math.sin(o.yaw) * Math.cos(o.pitch), b.y + r * Math.sin(o.pitch), b.z + r * Math.cos(o.yaw) * Math.cos(o.pitch));
    camera.lookAt(b);
  }
  /* ---------- toccare la nave: oggetti da afferrare e punti da interrogare (mouse, dito, controller) ----------
     afferrabile(oggetti, { inizio(colpo, raggio), muovi(raggio), fine(), attivo() }): il modulo riceve raggi nel mondo.
     info(oggetto, testo): un tocco vicino al punto mostra un'etichetta con la spiegazione. */
  var prese = [], infos = [], rayT = new THREE.Raycaster(), ndc = new THREE.Vector2(), vInfo = new THREE.Vector3();
  var presaSchermo = null, infoEt = null, infoTempo = 0, infoQ = null;
  rayT.camera = camera; rayT.params.Line.threshold = 0.005;
  function afferrabile(oggetti, az) { prese.push({ ogg: [].concat(oggetti), az: az }); }
  function info(oggetto, testo, az) { infos.push({ o: oggetto, testo: testo, az: az || null }); }
  function visibileDavvero(o) { for (var x = o; x; x = x.parent) if (!x.visible) return false; return true; }
  function colpoPresa(ray) {
    rayT.ray.copy(ray); var meglio = null;
    prese.forEach(function (p) {
      if (p.az.attivo && !p.az.attivo()) return;
      var vis = p.ogg.filter(visibileDavvero);
      if (!vis.length) return;
      // solo superfici vere: niente etichette, linee o segni disegnati sopra
      var h = rayT.intersectObjects(vis, true).filter(function (q) { return q.object.isMesh && q.object.material && q.object.material.depthTest !== false && q.object.visible; })[0];
      // gli oggetti con priorità (un peso, un carico) vincono sullo scafo che li contiene, anche se sono dietro
      var pr = p.az.priorita || 0;
      if (h && (!meglio || pr > meglio.pr || (pr === meglio.pr && h.distance < meglio.h.distance))) meglio = { p: p, h: h, pr: pr };
    });
    return meglio;
  }
  // il punto più vicino al raggio, entro un cono stretto (i punti sono piccoli: non serve centrarli)
  function colpoInfo(ray) {
    var meglio = null, md = Infinity;
    infos.forEach(function (q) {
      if (!visibileDavvero(q.o)) return;
      q.o.getWorldPosition(vInfo);
      var lungo = vInfo.clone().sub(ray.origin).dot(ray.direction);
      if (lungo <= 0) return;
      var d = ray.distanceToPoint(vInfo) / lungo;
      if (d < 0.03 && d < md) { md = d; meglio = q; }
    });
    return meglio;
  }
  function mostraInfo(q) {
    var testo = typeof q.testo === 'function' ? q.testo() : q.testo;
    if (!testo) return;
    if (!infoEt) infoEt = etichetta(' ', '#C9A227', mondo, 0.045);
    infoEt.cambia(testo);
    q.o.getWorldPosition(vInfo); mondo.worldToLocal(vInfo);
    infoEt.position.copy(vInfo).add(new THREE.Vector3(0, 0.16, 0));
    infoEt.visible = true; infoTempo = 6; infoQ = q; sporco = true;
  }
  function raggioSchermo(e) {
    var r = tela3d.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rayT.setFromCamera(ndc, camera);
    return rayT.ray.clone();
  }
  // tocco o clic: prima i punti da interrogare, poi gli oggetti da afferrare; altrimenti si gira intorno
  function toccaInizio(ray) {
    var q = colpoInfo(ray);
    if (q) {
      mostraInfo(q);
      if (q.az && (!q.az.attivo || q.az.attivo())) { if (q.az.inizio) q.az.inizio(null, ray); sporco = true; return { p: { az: q.az } }; }
      return { info: true };
    }
    var c = colpoPresa(ray);
    if (!c) return null;
    if (c.p.az.inizio) c.p.az.inizio(c.h, ray);
    sporco = true;
    return { p: c.p };
  }
  // inclinare la nave a mano: si afferra lo scafo e lo si gira intorno a un perno (G) nel piano della sezione.
  // Se si guarda la nave di fianco, il piano della sezione è di taglio: allora conta lo spostamento in su o in giù.
  function inclinaAMano(o) {
    var presa = null, asse = new THREE.Vector3();
    function misura(ray) {
      asse.set(0, 0, 1).transformDirection(nave.matrixWorld);
      if (Math.abs(asse.dot(ray.direction)) > 0.35) {
        var p = puntoSuPiano(ray, asse, presa.g);
        if (!p) return null;
        var l = nave.worldToLocal(p), gl = nave.worldToLocal(presa.g.clone());
        return { a: Math.atan2(l.y - gl.y, l.x - gl.x) };
      }
      var q = puntoSuPiano(ray, ray.direction.clone().negate(), presa.g);
      return q ? { y: nave.worldToLocal(q).y } : null;
    }
    return {
      attivo: o.attivo,
      inizio: function (h, ray) { presa = { g: o.perno(), t0: o.theta() }; presa.m0 = misura(ray); if (o.inizio) o.inizio(); },
      muovi: function (ray) {
        if (!presa || !presa.m0) return;
        var m = misura(ray); if (!m) return;
        var d;
        if (m.a !== undefined && presa.m0.a !== undefined) { d = m.a - presa.m0.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; d = -d * 180 / Math.PI; }
        else if (m.y !== undefined && presa.m0.y !== undefined) d = -(m.y - presa.m0.y) / S * 4;      // 1 m di nave = 4°
        else { presa.m0 = m; return; }
        o.imposta(presa.t0 + d);
      },
      fine: function () { presa = null; if (o.lascia) o.lascia(); }
    };
  }
  // trascinare qualcosa: si muove su un piano che passa per il perno; muovi riceve lo spostamento in metri di nave
  // (x di lato, y in altezza, z lungo la nave). piano: 'camera' (di fronte a chi guarda), 'orizzontale', 'sezione', 'fianco'
  function trascina(o) {
    var presa = null, n = new THREE.Vector3();
    function normale(ray) {
      var tipo = o.piano || 'camera';
      if (tipo === 'orizzontale') n.set(0, 1, 0).transformDirection(nave.matrixWorld);
      else if (tipo === 'sezione') n.set(0, 0, 1).transformDirection(nave.matrixWorld);
      else if (tipo === 'fianco') n.set(1, 0, 0).transformDirection(nave.matrixWorld);
      else n.copy(ray.direction).negate();
      // piano di taglio rispetto allo sguardo: si usa quello di fronte a chi guarda
      if (Math.abs(n.dot(ray.direction)) < 0.25) n.copy(ray.direction).negate();
      return n.clone();
    }
    return {
      attivo: o.attivo, priorita: o.priorita,
      inizio: function (h, ray) {
        var g = o.perno(), nn = normale(ray), p = puntoSuPiano(ray, nn, g);
        presa = p ? { g: g, n: nn, p0: p.clone(), l0: nave.worldToLocal(p.clone()), camera: (o.piano || 'camera') === 'camera' } : null;
        if (presa && presa.camera) {
          // di fronte a chi guarda: su e giù = altezza, destra e sinistra = in orizzontale nella direzione dello schermo
          var su = new THREE.Vector3(0, 1, 0).transformDirection(nave.matrixWorld);
          var dx = new THREE.Vector3().crossVectors(nn, su).normalize();          // destra dello schermo, orizzontale
          presa.su = su; presa.dx = dx;
        }
        if (o.inizio) o.inizio();
      },
      muovi: function (ray) {
        if (!presa) return;
        var p = puntoSuPiano(ray, presa.n, presa.g); if (!p) return;
        if (presa.camera) {
          var d = p.clone().sub(presa.p0), sc = nave.matrixWorld.getMaxScaleOnAxis() * S;
          var alto = d.dot(presa.su) / sc, oriz = d.dot(presa.dx) / sc;
          var dirL = presa.dx.clone().transformDirection(new THREE.Matrix4().copy(nave.matrixWorld).invert());
          o.muovi(new THREE.Vector3(dirL.x * oriz, alto, dirL.z * oriz));
          return;
        }
        var l = nave.worldToLocal(p);
        o.muovi(new THREE.Vector3((l.x - presa.l0.x) / S, (l.y - presa.l0.y) / S, (l.z - presa.l0.z) / S));
      },
      fine: function () { presa = null; if (o.fine) o.fine(); }
    };
  }
  function puntoSuPiano(ray, normale, punto) {
    var piano = new THREE.Plane().setFromNormalAndCoplanarPoint(normale, punto), v = new THREE.Vector3();
    return ray.intersectPlane(piano, v) ? v : null;
  }

  function catturaPuntatore(id) { try { tela3d.setPointerCapture(id); } catch (err) { /* puntatore già rilasciato */ } }
  var dita = {}, pizzico = null;
  var tela3d = renderer.domElement;
  tela3d.addEventListener('pointerdown', function (e) {
    if (!renderer.xr.isPresenting && !Object.keys(dita).length) {
      var tocco = toccaInizio(raggioSchermo(e));
      if (tocco && tocco.p) { presaSchermo = { id: e.pointerId, p: tocco.p }; catturaPuntatore(e.pointerId); tela3d.style.cursor = 'grabbing'; return; }
      if (tocco && tocco.info) return;
    }
    dita[e.pointerId] = { x: e.clientX, y: e.clientY };
    catturaPuntatore(e.pointerId);
    pizzico = null;
  });
  tela3d.addEventListener('pointermove', function (e) {
    if (presaSchermo && presaSchermo.id === e.pointerId) { if (presaSchermo.p.az.muovi) presaSchermo.p.az.muovi(raggioSchermo(e)); sporco = true; return; }
    if (!Object.keys(dita).length && e.pointerType === 'mouse' && !renderer.xr.isPresenting) {
      // il puntatore cambia sopra ciò che si può toccare
      var ray = raggioSchermo(e);
      tela3d.style.cursor = colpoInfo(ray) ? 'help' : colpoPresa(ray) ? 'grab' : '';
    }
    var d = dita[e.pointerId];
    if (!d || renderer.xr.isPresenting) return;
    var ids = Object.keys(dita);
    if (ids.length === 2) {
      d.x = e.clientX; d.y = e.clientY;
      var a = dita[ids[0]], b = dita[ids[1]], dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pizzico) orbita.r = clamp(orbita.r * pizzico / dist, orbita.rMin, 16);
      pizzico = dist;
      applicaOrbita();
      return;
    }
    orbita.yaw -= (e.clientX - d.x) * 0.005;
    orbita.pitch = clamp(orbita.pitch + (e.clientY - d.y) * 0.004, -0.2, 1.35);
    d.x = e.clientX; d.y = e.clientY;
    volo = null;
    applicaOrbita();
  });
  function lascia(e) {
    if (presaSchermo && presaSchermo.id === e.pointerId) { if (presaSchermo.p.az.fine) presaSchermo.p.az.fine(); presaSchermo = null; tela3d.style.cursor = ''; sporco = true; }
    delete dita[e.pointerId]; pizzico = null;
  }
  tela3d.addEventListener('pointerup', lascia);
  tela3d.addEventListener('pointercancel', lascia);
  tela3d.addEventListener('wheel', function (e) {
    e.preventDefault();
    orbita.r = clamp(orbita.r * (1 + Math.sign(e.deltaY) * 0.08), orbita.rMin, 16);
    applicaOrbita();
  }, { passive: false });

  var pannello = $('pannello');
  function ridimensiona() {
    var W = window.innerWidth, H = window.innerHeight, largo = pannello.classList.contains('via') ? 0 : pannello.classList.contains('largo') ? 460 : 380;
    camera.aspect = W / H;
    if (W > 820) camera.setViewOffset(W + largo, H, largo, 0, W, H);       // pannello a destra
    else {
      var ph = pannello.getBoundingClientRect().height || 0;           // pannello in basso
      camera.setViewOffset(W, H + ph, 0, ph, W, H);
    }
    camera.updateProjectionMatrix();
    renderer.setSize(W, H);
    if (!renderer.xr.isPresenting) applicaOrbita();
    sporco = true;
  }
  window.addEventListener('resize', ridimensiona);

  /* ---------- pannelli nel visore ---------- */
  var pannelli = [];
  function creaPannello(wm, hm, cw, ch, pos, rotY, disegna, bottoni) {
    var c = document.createElement('canvas'); c.width = cw; c.height = ch;
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    var mesh = new THREE.Mesh(new THREE.PlaneGeometry(wm, hm), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
    mesh.position.copy(pos); mesh.rotation.y = rotY; mesh.visible = false;
    scene.add(mesh);
    var p = { mesh: mesh, canvas: c, x: c.getContext('2d'), tex: t, disegna: disegna, bottoni: bottoni || [], hover: {} };
    mesh.userData.pannello = p;
    pannelli.push(p);
    return p;
  }
  function bottoneSotto(p, uv) {
    var px = uv.x * p.canvas.width, py = (1 - uv.y) * p.canvas.height;
    for (var i = 0; i < p.bottoni.length; i++) {
      var b = p.bottoni[i];
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b;
    }
    return null;
  }
  // bottoni del pannello comandi, a righe: ogni voce [id, testo, azione, colore]
  function righeBottoni(righe, y0) {
    var BOT = [], passoY = 84, hB = 72;
    righe.forEach(function (voci, r) {
      var n = voci.length, gap = 16, w = (920 - gap * (n - 1)) / n;
      voci.forEach(function (v, i) { BOT.push({ id: v[0], testo: v[1], azione: v[2], x: 40 + i * (w + gap), y: y0 + r * passoY, w: w, h: hB, col: v[3] }); });
    });
    return BOT;
  }
  function disegnaBottoni(p) {
    var x = p.x;
    p.bottoni.forEach(function (b) {
      var su = !!p.hover[b.id], fondoB = typeof b.col === 'function' ? b.col() : b.col;
      x.fillStyle = su ? '#C9A227' : (fondoB || '#1d4272');
      rr(x, b.x, b.y, b.w, b.h, 10); x.fill();
      x.lineWidth = 3; x.strokeStyle = 'rgba(201,162,39,0.6)'; x.stroke();
      x.fillStyle = su ? '#0B2545' : '#FBFAF4';
      x.font = '700 30px Atkinson, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(typeof b.testo === 'function' ? b.testo() : b.testo, b.x + b.w / 2, b.y + b.h / 2 + 2);
      x.textAlign = 'left';
    });
  }
  function fondoPannello(p) {
    var x = p.x, W = p.canvas.width, H = p.canvas.height;
    x.clearRect(0, 0, W, H);
    x.fillStyle = '#0B2545'; rr(x, 4, 4, W - 8, H - 8, 18); x.fill();       // blu della copertina, bordo ocra
    x.lineWidth = 5; x.strokeStyle = 'rgba(201,162,39,0.85)'; x.stroke();
  }
  function righeTesto(x, testo, larg) {
    var riga = '', righe = [];
    testo.split(' ').forEach(function (w) { var prova = riga ? riga + ' ' + w : w; if (x.measureText(prova).width > larg) { righe.push(riga); riga = w; } else riga = prova; });
    righe.push(riga);
    return righe;
  }
  var pComandi = null, pGrafico = null;

  /* ---------- controller ---------- */
  var raycaster = new THREE.Raycaster(), matR = new THREE.Matrix4(), controller = [];
  for (var i = 0; i < 2; i++) (function (i) {
    var c = renderer.xr.getController(i);
    var raggio = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]),
      new THREE.LineBasicMaterial({ color: 0x7fd3ff, transparent: true, opacity: 0.8 }));
    raggio.scale.z = 3;
    c.add(raggio);
    var mirino = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    mirino.visible = false;
    scene.add(mirino);
    c.userData = { raggio: raggio, mirino: mirino, src: null };
    c.addEventListener('connected', function (e) { c.userData.src = e.data; raggio.visible = e.data.targetRayMode === 'tracked-pointer'; });
    c.addEventListener('disconnected', function () { c.userData.src = null; mirino.visible = false; });
    c.addEventListener('selectstart', function () { premi(c); });
    c.addEventListener('selectend', function () { var pr = c.userData.presa; if (pr) { if (pr.az.fine) pr.az.fine(); c.userData.presa = null; sporco = true; } });
    // tasto laterale (grip): la vasca diventa un plastico sul tavolo, o torna a grandezza reale
    c.addEventListener('squeezestart', function () { if (sessione && !conSchermo) { tavolo = !tavolo; plastico(tavolo, 'tavolo'); } });
    scene.add(c);
    var grip = renderer.xr.getControllerGrip(i);
    var impugnatura = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.11), new THREE.MeshStandardMaterial({ color: 0x2a3644, roughness: 0.6 }));
    impugnatura.position.z = 0.02;
    grip.add(impugnatura);
    grip.addEventListener('connected', function (e) { impugnatura.visible = !e.data.hand && e.data.targetRayMode === 'tracked-pointer'; });
    scene.add(grip);
    controller.push(c);
  })(i);

  function colpo(c) {
    var visibili = pannelli.filter(function (p) { return p.mesh.visible; }).map(function (p) { return p.mesh; });
    if (!visibili.length) return null;
    matR.identity().extractRotation(c.matrixWorld);
    raycaster.ray.origin.setFromMatrixPosition(c.matrixWorld);
    raycaster.ray.direction.set(0, 0, -1).applyMatrix4(matR);
    var h = raycaster.intersectObjects(visibili, false)[0];
    return h ? { p: h.object.userData.pannello, uv: h.uv, punto: h.point, dist: h.distance } : null;
  }
  function raggioController(c) {
    matR.identity().extractRotation(c.matrixWorld);
    var r = new THREE.Ray(); r.origin.setFromMatrixPosition(c.matrixWorld); r.direction.set(0, 0, -1).applyMatrix4(matR);
    return r;
  }
  function premi(c) {
    var h = colpo(c);
    if (!h) {
      // nessun pannello sotto il raggio: si tocca la nave
      var tocco = toccaInizio(raggioController(c));
      if (tocco && tocco.p) c.userData.presa = tocco.p.az;
      return;
    }
    var b = bottoneSotto(h.p, h.uv);
    if (!b) return;
    b.azione();
    pannelliSporchi = true;
    var gp = c.userData.src && c.userData.src.gamepad;
    if (gp && gp.hapticActuators && gp.hapticActuators[0]) { try { gp.hapticActuators[0].pulse(0.35, 30); } catch (e) { /* facoltativo */ } }
  }
  function aggiornaPuntatori() {
    var nuovo = {};
    controller.forEach(function (c) {
      var u = c.userData;
      if (!u.src || u.src.targetRayMode !== 'tracked-pointer') { u.mirino.visible = false; return; }
      var h = colpo(c);
      u.raggio.scale.z = h ? h.dist : 3;
      u.mirino.visible = !!h;
      if (h) { u.mirino.position.copy(h.punto); var b = bottoneSotto(h.p, h.uv); if (b) nuovo[b.id] = true; }
    });
    var vecchio = pComandi.hover, cambiato = Object.keys(nuovo).length !== Object.keys(vecchio).length;
    Object.keys(nuovo).forEach(function (k) { if (!vecchio[k]) cambiato = true; });
    if (cambiato) { pComandi.hover = nuovo; pComandi.disegna(pComandi); }
  }
  // levette: il modulo decide cosa fanno (sinistra e destra, assi x e y)
  function levette(dt) {
    var s = renderer.xr.getSession();
    if (!s || !M.levette) return;
    for (var j = 0; j < s.inputSources.length; j++) {
      var src = s.inputSources[j], gp = src.gamepad;
      if (!gp || src.targetRayMode !== 'tracked-pointer' || gp.axes.length < 2) continue;
      var ax = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0], ay = gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1];
      if (Math.abs(ax) < 0.2) ax = 0;
      if (Math.abs(ay) < 0.2) ay = 0;
      if (ax || ay) M.levette(src.handedness, ax, ay, dt);
    }
  }

  /* ---------- entrare: visore (VR, realtà mista) o telefono (realtà aumentata) ---------- */
  var btnVR = $('btn-vr'), btnMR = $('btn-mr'), sessione = null, conSchermo = false, arUI = $('ar-ui');
  async function controllaXR() {
    if (!window.isSecureContext && !TELEFONO) $('avviso').hidden = false;
    if (!navigator.xr) { btnVR.textContent = TELEFONO ? 'Solo 3D su questo telefono' : 'VR non disponibile qui'; return; }
    var vr = false, ar = false;
    try { vr = await navigator.xr.isSessionSupported('immersive-vr'); } catch (e) { /* no */ }
    try { ar = await navigator.xr.isSessionSupported('immersive-ar'); } catch (e) { /* no */ }
    if (TELEFONO) {
      // sul telefono niente controller: niente VR, ma la realtà aumentata sì
      btnVR.hidden = true;
      btnMR.hidden = !ar;
      btnMR.textContent = 'Vedi nella stanza';
      btnMR.classList.add('primario');
      return;
    }
    if (vr) { btnVR.disabled = false; btnVR.textContent = 'Entra in VR'; } else btnVR.textContent = 'Nessun visore collegato';
    btnMR.hidden = !ar;
  }
  var tavolo = false;
  function plastico(attivo, spazio) {
    if (!attivo) { mondo.scale.setScalar(1); mondo.position.set(0, 0, 0); return; }
    if (spazio === 'tavolo') {
      // nel visore: vasca lunga circa 2,5 m, acqua all'altezza di un tavolo, a un passo da chi guarda
      var st = 0.2;
      mondo.scale.setScalar(st);
      mondo.position.set(0, 0.8 - ACQUA_Y * st, -0.6 - Z_SEZ * st);
      return;
    }
    var sc = 0.22;
    mondo.scale.setScalar(sc);
    // nave a circa 75 cm davanti al telefono, acqua all'altezza di un tavolo (o 60 cm sotto gli occhi)
    mondo.position.set(0, (spazio === 'local-floor' ? 0.75 : -0.6) - ACQUA_Y * sc, -0.75 - nave.position.z * sc);
  }
  async function entra(modo) {
    if (sessione) return;
    try {
      var opz = { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] };
      if (TELEFONO) { opz.optionalFeatures = ['local-floor', 'dom-overlay']; opz.domOverlay = { root: arUI }; arUI.hidden = false; }
      var s = await navigator.xr.requestSession(modo, opz);
      var spazio = 'local-floor';
      try { await s.requestReferenceSpace('local-floor'); } catch (e) { spazio = 'local'; }
      renderer.xr.setReferenceSpaceType(spazio);
      await renderer.xr.setSession(s);
      sessione = s;
      conSchermo = !!s.domOverlayState;
      var camere = modo === 'immersive-ar';
      scene.background = camere ? null : SFONDO;
      renderer.setClearAlpha(camere ? 0 : 1);
      pavimento.visible = !camere;
      camera.clearViewOffset();
      if (conSchermo) { plastico(true, spazio); if (M.ar) M.ar(); }
      else {
        arUI.hidden = true; pannelli.forEach(function (p) { p.mesh.visible = true; }); missSporche = true;
        // realtà mista nel visore: si parte dal plastico sul tavolo, perché la vasca vera (12 m) non sta in un'aula
        tavolo = camere; plastico(tavolo, 'tavolo');
      }
      document.body.classList.add('immersivo');
      pannelliSporchi = true;
      try { if (s.supportedFrameRates && s.updateTargetFrameRate && Array.from(s.supportedFrameRates).indexOf(72) >= 0) s.updateTargetFrameRate(72); } catch (e) { /* facoltativo */ }
      s.addEventListener('end', function () {
        sessione = null; conSchermo = false;
        scene.background = SFONDO; renderer.setClearAlpha(1); pavimento.visible = true;
        tavolo = false; plastico(false); arUI.hidden = true;
        pannelli.forEach(function (p) { p.mesh.visible = false; });
        controller.forEach(function (c) { c.userData.mirino.visible = false; });
        document.body.classList.remove('immersivo');
        renderer.xr.setReferenceSpaceType('local-floor');
        ridimensiona();
      });
    } catch (e) {
      arUI.hidden = true;
      console.warn('Sessione WebXR non avviata:', e);
      alert('Non riesco ad avviare la sessione: ' + (e && e.message ? e.message : e));
    }
  }
  function esci() { if (sessione) sessione.end(); }
  btnVR.addEventListener('click', function () { entra('immersive-vr'); });
  btnMR.addEventListener('click', function () { entra('immersive-ar'); });

  /* ---------- interfaccia comune ---------- */
  var guida = $('guida');
  $('btn-guida').addEventListener('click', function () { guida.showModal(); });
  $('apri-chiudi').addEventListener('click', function () {
    var chiuso = pannello.classList.toggle('chiuso');
    $('apri-chiudi').textContent = chiuso ? '▴ Comandi' : '▾ Comandi';
    $('apri-chiudi').setAttribute('aria-expanded', String(!chiuso));
    ridimensiona();
  });
  // comandi comuni: segni più grandi, pannello essenziale (solo comandi e valori), pannello nascosto
  function comandiComuni() {
    pannello.insertAdjacentHTML('afterbegin', '<div class="comuni"><button id="b-segni" title="Punti, frecce ed etichette più grandi nella scena"></button><button id="b-essenziale" title="Nasconde spiegazioni e note: restano comandi e valori"></button><button id="b-via" title="Nasconde il pannello per vedere tutta la scena">Nascondi ▸</button></div>');
    document.body.insertAdjacentHTML('beforeend', '<button id="b-torna" class="btn primario ui" hidden>◂ Comandi</button>');
    function aggiorna() {
      $('b-segni').textContent = 'Segni ×' + String(prefLab.segni || 1).replace('.', ',');
      $('b-segni').classList.toggle('attivo', (prefLab.segni || 1) > 1);
      $('b-essenziale').textContent = prefLab.essenziale ? 'Pannello completo' : 'Pannello essenziale';
      $('b-essenziale').classList.toggle('attivo', !!prefLab.essenziale);
      pannello.classList.toggle('essenziale', !!prefLab.essenziale);
    }
    $('b-segni').addEventListener('click', function () { var s = prefLab.segni || 1; prefLab.segni = s === 1 ? 1.5 : s === 1.5 ? 2 : 1; salvaPreferenze(); aggiorna(); sporco = true; });
    $('b-essenziale').addEventListener('click', function () { prefLab.essenziale = !prefLab.essenziale; salvaPreferenze(); aggiorna(); var d = $('missioni'); if (d) d.open = !prefLab.essenziale; });
    function via(on) { pannello.classList.toggle('via', on); $('b-torna').hidden = !on; document.body.classList.toggle('senza-pannello', on); ridimensiona(); }
    $('b-via').addEventListener('click', function () { via(true); });
    $('b-torna').addEventListener('click', function () { via(false); });
    aggiorna();
  }
  window.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    if (M && M.tasto && M.tasto(e.key)) e.preventDefault();
  });

  // parametri dell'indirizzo: ?m=modulo&da=sezione del libro
  var parametri = new URLSearchParams(location.search);
  function prepara() {
    var id = parametri.get('m');
    M = moduli[id] || moduli[ordine[0]];
    document.title = M.titolo + ' · Nave-laboratorio';
    document.body.dataset.modulo = M.id;
    $('titolo').textContent = M.titolo;
    $('sottotitolo').textContent = M.sottotitolo;
    var da = parametri.get('da') || M.lezione;
    $('btn-libro').href = 'index.html' + (da ? '#' + da : '');
    // elenco dei moduli
    var sel = $('moduli');
    ordine.forEach(function (k) {
      var o = document.createElement('option');
      o.value = k; o.textContent = moduli[k].menu || moduli[k].titolo;
      if (k === M.id) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () { location.search = '?m=' + sel.value; });
    pannello.insertAdjacentHTML('beforeend', M.html);
    preparaMissioni();
    comandiComuni();
    if (M.largo) { pannello.classList.add('largo'); document.body.classList.add('largo'); }
    $('legenda').innerHTML = M.legenda || '';
    $('legenda').hidden = !M.legenda;
    $('suggerimento').textContent = (M.suggerimento || 'Trascina per girare intorno · rotella o due dita per avvicinarti') + (M.tocchi ? ' · ' + M.tocchi : '');
    $('guida-testo').innerHTML = M.guida + (M.tocchi ? '<li><strong>Tocca la nave:</strong> ' + M.tocchi + '. Con il mouse, con il dito o, nel visore, puntando il controller e premendo il grilletto. Tocca G, B, M e gli altri punti per leggere che cosa sono.</li>' : '') + '<li><strong>Nel visore:</strong> il grilletto preme i pulsanti dei pannelli; il tasto laterale (grip) passa dalla vasca a grandezza reale al plastico sul tavolo e viceversa. In realtà mista si parte dal plastico, che sta in un\'aula.</li>';
    arUI.innerHTML = M.arHtml || '<div class="ar-stato" id="ar-stato">—</div><div class="ar-tasti"><button id="ar-esci">Esci</button></div>';
    arUI.addEventListener('beforexrselect', function (e) { e.preventDefault(); });
    var bEsci = $('ar-esci'); if (bEsci) bEsci.addEventListener('click', function () { esci(); });
    pComandi = creaPannello(0.88, 1.04, 1000, 1180, new THREE.Vector3(-1.5, 1.3, -0.45), 0.85, M.vrComandi, M.bottoni || []);
    pGrafico = creaPannello(1.12, 0.74, 1150, 763, new THREE.Vector3(1.55, 1.36, -0.35), -0.85, M.vrGrafico);
    if (missioni.length) { pMissioni = creaPannello(0.88, 0.42, 1000, 477, new THREE.Vector3(-1.5, 2.06, -0.45), 0.85, disegnaMissioniVR); pMissioni.mesh.rotation.order = 'YXZ'; pMissioni.mesh.rotation.x = -0.22; }
  }

  /* ---------- missioni: si spuntano da sole e il libro le ritrova (libroNave4.v1, lezioni[n].lab) ---------- */
  var CHIAVE = 'libroNave4.v1', missSporche = true, missioni = [], fatteM = {}, memM = {}, tMiss = 0, lampo = 0, pMissioni = null, audio = null;
  function memoriaLibro() {
    try { return JSON.parse(localStorage.getItem(CHIAVE)) || { lezioni: {} }; } catch (e) { return { lezioni: {} }; }
  }
  function preparaMissioni() {
    var def = window.MISSIONI_LAB && MISSIONI_LAB[M.id];
    if (!def || !M.verifica) return;
    missioni = def.lista.filter(function (q) { return M.verifica[q.id]; });
    var l = (memoriaLibro().lezioni || {})[def.lezione];
    ((l && l.lab) || []).forEach(function (id) { fatteM[id] = true; });
    pannello.insertAdjacentHTML('afterbegin', '<details class="missioni" id="missioni" open><summary></summary><ol></ol></details>');
    document.body.insertAdjacentHTML('beforeend', '<div class="avviso-missione" id="avviso-missione" role="status" aria-live="polite"></div>');
    disegnaMissioniDOM();
  }
  function salvaMissioni() {
    try {
      var m = memoriaLibro(), n = MISSIONI_LAB[M.id].lezione;
      m.lezioni = m.lezioni || {};
      var l = m.lezioni[n] || (m.lezioni[n] = {});
      l.lab = Object.keys(fatteM);
      localStorage.setItem(CHIAVE, JSON.stringify(m));
    } catch (e) { /* il browser non salva: le missioni restano spuntate solo qui */ }
  }
  function quanteFatte() { return missioni.filter(function (q) { return fatteM[q.id]; }).length; }
  function disegnaMissioniDOM() {
    var box = $('missioni'); if (!box) return;
    var n = quanteFatte();
    box.querySelector('summary').textContent = 'Missioni: ' + n + ' su ' + missioni.length + (n === missioni.length ? ' · tutte compiute' : '');
    box.querySelector('ol').innerHTML = missioni.map(function (q) { return '<li' + (fatteM[q.id] ? ' class="fatta"' : '') + '>' + q.testo + '</li>'; }).join('');
  }
  function suono() {     // due note brevi: si sente anche nel visore
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      [660, 990].forEach(function (fr, i) {
        var o = audio.createOscillator(), g = audio.createGain(), t0 = audio.currentTime + i * 0.12;
        o.frequency.value = fr; o.type = 'sine';
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
        o.connect(g); g.connect(audio.destination); o.start(t0); o.stop(t0 + 0.32);
      });
    } catch (e) { /* niente audio */ }
  }
  var tAvviso = null;
  function avvisa(testo) {
    var a = $('avviso-missione'); if (!a) return;
    // sul telefono in realtà aumentata si vede solo lo strato dei tasti (dom-overlay): l'avviso va lì
    var dove = renderer.xr.isPresenting && arUI && !arUI.hidden ? arUI : document.body;
    if (a.parentNode !== dove) dove.appendChild(a);
    a.textContent = testo; a.classList.add('su');
    // nel visore: un colpetto nei controller
    controller.forEach(function (c) {
      var g = c.userData.src && c.userData.src.gamepad, h = g && g.hapticActuators && g.hapticActuators[0];
      try { if (h && h.pulse) h.pulse(0.5, 120); } catch (e) { /* niente vibrazione */ }
    });
    clearTimeout(tAvviso); tAvviso = setTimeout(function () { a.classList.remove('su'); }, 3500);
  }
  function controllaMissioni(dt) {
    if (!missioni.length) return;
    if (lampo > 0) { lampo = Math.max(0, lampo - dt); missSporche = true; }
    tMiss += dt; if (tMiss < 0.3) return; tMiss = 0;
    var st = M.stato ? M.stato() : {}, nuova = null;
    missioni.forEach(function (q) {
      if (fatteM[q.id]) return;
      var mem = memM[q.id] || (memM[q.id] = {});
      try { if (M.verifica[q.id](st, mem)) { fatteM[q.id] = true; nuova = q; } } catch (e) { /* stato non ancora pronto */ }
    });
    if (!nuova) return;
    salvaMissioni(); disegnaMissioniDOM(); suono(); lampo = 2.5; missSporche = true;
    avvisa((quanteFatte() === missioni.length ? 'Tutte le missioni compiute! Ultima: ' : 'Missione compiuta: ') + nuova.testo);
  }
  function disegnaMissioniVR(p) {
    fondoPannello(p);
    var x = p.x, W = p.canvas.width, H = p.canvas.height, n = quanteFatte(), y = 64;
    if (lampo > 0) { x.lineWidth = 12; x.strokeStyle = 'rgba(244,197,66,' + Math.min(1, lampo).toFixed(2) + ')'; rr(x, 8, 8, W - 16, H - 16, 26); x.stroke(); }
    x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    x.fillStyle = '#f4c542'; x.font = '700 40px Bitter, serif';
    x.fillText('Missioni · ' + n + ' su ' + missioni.length, 40, y); y += 22;
    // con molte missioni il testo si rimpicciolisce, così l'ultima non esce dal pannello
    var k = 1;
    for (; k > 0.6; k -= 0.05) {
      x.font = '400 ' + Math.round(32 * k) + 'px Atkinson, sans-serif';
      var alto = y;
      missioni.forEach(function (q) { alto += 44 * k + (righeTesto(x, q.testo, W - 150).length - 1) * 38 * k; });
      if (alto < H - 24) break;
    }
    missioni.forEach(function (q) {
      x.font = '400 ' + Math.round(32 * k) + 'px Atkinson, sans-serif';
      var ok = !!fatteM[q.id], righe = righeTesto(x, q.testo, W - 150);
      y += 44 * k;
      x.fillStyle = ok ? '#5fe0a0' : '#93a7ba'; x.font = '700 ' + Math.round(36 * k) + 'px Atkinson, sans-serif';
      x.fillText(ok ? '✓' : '○', 44, y);
      x.font = '400 ' + Math.round(32 * k) + 'px Atkinson, sans-serif'; x.fillStyle = ok ? '#bfe9d2' : '#e6edf3';
      righe.forEach(function (r, i) { x.fillText(r, 96, y + i * 38 * k); });
      y += (righe.length - 1) * 38 * k;
    });
    p.tex.needsUpdate = true;
  }

  /* ---------- cursori: si può scrivere un valore oltre il fondo scala ----------
     Il modulo dichiara oltre: { idCursore: limite } (o una funzione id → limite). Accanto al cursore compare
     una casella: scrivendo un numero più alto del massimo, il cursore si allunga fino a quel valore. */
  var caselle = [];
  function preparaOltre() {
    var lim = M.oltre;
    if (!lim) return;
    pannello.querySelectorAll('input[type=range]').forEach(function (r) {
      var max = typeof lim === 'function' ? lim(r.id) : lim[r.id];
      if (!max) return;
      var fila = document.createElement('div'); fila.className = 'fila';
      r.parentNode.insertBefore(fila, r); fila.appendChild(r);
      var n = document.createElement('input');
      n.type = 'number'; n.className = 'oltre'; n.min = r.min; n.max = max; n.step = r.step || 'any';
      n.title = 'Scrivi un valore: puoi andare oltre la fine del cursore, fino a ' + max;
      n.setAttribute('aria-label', 'Valore, anche oltre il cursore (fino a ' + max + ')');
      fila.appendChild(n);
      var nota = document.createElement('span'); nota.className = 'avviso-oltre'; nota.hidden = true;
      nota.textContent = 'Oltre il campo normale del cursore (fino a ' + r.max + '): valore scritto a mano';
      fila.parentNode.appendChild(nota);
      var c = { r: r, n: n, nota: nota, max0: parseFloat(r.max) };
      n.addEventListener('change', function () {
        var v = parseFloat(String(n.value).replace(',', '.'));
        if (!isFinite(v)) { n.value = r.value; return; }
        v = clamp(v, parseFloat(r.min), max);
        r.max = String(Math.max(c.max0, v));
        r.value = String(v);
        r.dispatchEvent(new Event('input', { bubbles: true }));
        r.dispatchEvent(new Event('change', { bubbles: true }));
        allinea(c);
      });
      n.addEventListener('keydown', function (e) { if (e.key === 'Enter') n.blur(); });
      // tornando con il cursore nel campo normale, la scala torna quella di prima
      r.addEventListener('input', function () { if (parseFloat(r.value) <= c.max0 && parseFloat(r.max) > c.max0 && document.activeElement === r) r.max = String(c.max0); allinea(c); });
      caselle.push(c);
      allinea(c);
    });
  }
  function allinea(c) {
    if (document.activeElement !== c.n) c.n.value = c.r.value;
    var fuori = parseFloat(c.r.value) > c.max0 + 1e-9;
    c.n.classList.toggle('fuori', fuori); c.nota.hidden = !fuori;
  }

  /* ---------- avvio ---------- */
  var orologio = new THREE.Clock(), attesa = 0;
  function avvia() {
    prepara();
    if (M.viste) Object.keys(M.viste).forEach(function (k) { VISTE[k] = M.viste[k]; });
    M.avvia();
    preparaOltre();
    vista(M.vistaIniziale || 'sezione'); volo = null; nave.position.z = VISTE[vistaAttuale].z;
    orbita.yaw = VISTE[vistaAttuale].yaw; orbita.pitch = VISTE[vistaAttuale].pitch; orbita.r = VISTE[vistaAttuale].r; orbita.bersaglio.copy(VISTE[vistaAttuale].t);
    ridimensiona();
    controllaXR();
    if (location.hash === '#pannelli') {      // per controllare i pannelli del visore senza PICO
      pannelli.forEach(function (p) { p.mesh.visible = true; });
      window.pannelliVR = pannelli;
      orbita.r = 3.6; orbita.pitch = 0.05; orbita.yaw = 0; orbita.bersaglio.set(0, 1.25, -1.0);
      setInterval(function () { pComandi.disegna(pComandi); pGrafico.disegna(pGrafico); if (pMissioni) pMissioni.disegna(pMissioni); }, 250);
    }
    renderer.setAnimationLoop(function () {
      var dt = Math.min(orologio.getDelta(), 0.1), vr = renderer.xr.isPresenting;
      if (vr && !conSchermo) levette(dt);
      if (M.passo) M.passo(dt);
      controllaMissioni(dt);
      avanzaVolo(dt);
      if (sporco) {
        M.scena();
        if (!vr) { M.dom(); caselle.forEach(allinea); } else if (conSchermo && M.ar) M.ar();
        sporco = false; pannelliSporchi = true;
      }
      if (vr && !conSchermo) {
        aggiornaPuntatori();
        controller.forEach(function (c) { var pr = c.userData.presa; if (pr && pr.muovi) { pr.muovi(raggioController(c)); sporco = true; } });
        attesa += dt;
        if (pannelliSporchi && attesa > 0.1) { pComandi.disegna(pComandi); pGrafico.disegna(pGrafico); pannelliSporchi = false; attesa = 0; }
        if (pMissioni && missSporche) { pMissioni.disegna(pMissioni); missSporche = false; }
      }
      if (infoEt && infoEt.visible) {
        infoTempo -= dt;
        if (infoTempo <= 0 || !visibileDavvero(infoQ.o)) infoEt.visible = false;
        else {
          // l'etichetta segue il punto e i suoi valori (per esempio mentre lo trascini)
          if (typeof infoQ.testo === 'function') infoEt.cambia(infoQ.testo());
          infoQ.o.getWorldPosition(vInfo); mondo.worldToLocal(vInfo); infoEt.position.copy(vInfo).add(new THREE.Vector3(0, 0.16, 0));
        }
      }
      scalaSegni();
      renderer.render(scene, camera);
    });
  }
  function parti() {
    var caratteri = document.fonts ? Promise.all([
      document.fonts.load('700 40px Atkinson'), document.fonts.load('400 40px Atkinson'), document.fonts.load('700 40px Bitter')
    ]) : Promise.resolve();
    Promise.race([caratteri, new Promise(function (r) { setTimeout(r, 1500); })]).then(avvia, avvia);
  }

  return {
    F: F, NAVE: NAVE, mod: mod, S: S, ACQUA_Y: ACQUA_Y, Z_SEZ: Z_SEZ, Z_INT: Z_INT, COL: COL, TELEFONO: TELEFONO,
    scene: scene, mondo: mondo, nave: nave, assetto: assetto, scafo: scafo, poppa: poppa, prua: prua,
    acqua: acqua, pelo: pelo, renderer: renderer, camera: camera,
    f: f, fs: fs, mig: mig, clamp: clamp, avvolgi: avvolgi, $: $, rr: rr,
    sopra: sopra, matSopra: matSopra, punto: punto, etichetta: etichetta, freccia: freccia,
    lunghezzaFreccia: lunghezzaFreccia, tratteggio: tratteggio, segmento: segmento,
    contornoVisivo: contornoVisivo, quotaPonte: quotaPonte, blocco: blocco, cilindro: cilindro,
    VISTE: VISTE, orbita: orbita, vista: vista, applicaOrbita: applicaOrbita, scalaSegni: scalaSegni,
    afferrabile: afferrabile, info: info, puntoSuPiano: puntoSuPiano, toccaInizio: toccaInizio, inclinaAMano: inclinaAMano, trascina: trascina,
    vistaAttuale: function () { return vistaAttuale; },
    righeBottoni: righeBottoni, disegnaBottoni: disegnaBottoni, fondoPannello: fondoPannello, righeTesto: righeTesto,
    comandi: function () { return pComandi; },
    sporca: function () { sporco = true; }, pannelliDaRidisegnare: function () { pannelliSporchi = true; },
    inVR: function () { return renderer.xr.isPresenting && !conSchermo; },
    ridimensiona: ridimensiona, esci: esci,
    registra: registra, parti: parti, parametri: parametri,
    modulo: function () { return M; }
  };
})();
