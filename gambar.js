// Semua gambar di kanvas. Kalau aset Gemini ada dipakai, kalau belum ada digambar lewat kode.
const G = (() => {
  const cv = document.getElementById('c'), x = cv.getContext('2d'), B = 46, TOTAL = K.L + 2 * B;
  const img = {}, V = { W: 0, H: 0, S: 1, cx: 0, cy: 0, sisi: 0, putar: 0, lebar: false };
  let latar, papan, biji, bayang, dpr = 1;
  const kanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const acak = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

  function buatLatar() {
    const c = latar = kanvas(V.W * dpr, V.H * dpr), g = c.getContext('2d'); g.scale(dpr, dpr);
    if (img.latar) {
      const i = img.latar, s = Math.max(V.W / i.width, V.H / i.height);
      g.drawImage(i, (V.W - i.width * s) / 2, (V.H - i.height * s) / 2, i.width * s, i.height * s);
    } else {
      const p = kanvas(28, 28), q = p.getContext('2d'); // anyaman tikar
      q.fillStyle = '#9c7440'; q.fillRect(0, 0, 28, 28);
      for (const [a, b, h] of [[0, 0, 1], [14, 14, 1], [14, 0, 0], [0, 14, 0]]) {
        const m = h ? q.createLinearGradient(0, b, 0, b + 14) : q.createLinearGradient(a, 0, a + 14, 0);
        m.addColorStop(0, '#7d5a2e'); m.addColorStop(.5, h ? '#c19a5c' : '#b08a4e'); m.addColorStop(1, '#7a562a');
        q.fillStyle = m; q.fillRect(a + .5, b + .5, 13, 13);
      }
      g.fillStyle = g.createPattern(p, 'repeat'); g.fillRect(0, 0, V.W, V.H);
      g.globalCompositeOperation = 'multiply';
      for (let i = -1; i * 168 < V.W; i++) {
        g.fillStyle = '#a8443c'; g.fillRect(i * 168 + 28, 0, 56, V.H); g.fillStyle = '#5d8060'; g.fillRect(i * 168 + 98, 0, 28, V.H);
      }
      g.globalCompositeOperation = 'source-over';
      const l = g.createRadialGradient(V.cx, V.cy, V.sisi * .3, V.cx, V.cy, Math.max(V.W, V.H) * .72);
      l.addColorStop(0, 'rgba(20,8,4,.15)'); l.addColorStop(1, 'rgba(14,5,3,.86)'); g.fillStyle = l; g.fillRect(0, 0, V.W, V.H);
    }
  }
  function buatPapan() {
    const n = V.sisi * dpr, s = n / TOTAL; papan = kanvas(n, n); const g = papan.getContext('2d'); g.scale(s, s);
    if (img.papan) g.drawImage(img.papan, 0, 0, TOTAL, TOTAL);
    else {
      const r = acak(11), f = g.createLinearGradient(0, 0, TOTAL, TOTAL);
      f.addColorStop(0, '#7b4526'); f.addColorStop(.5, '#552c17'); f.addColorStop(1, '#3d1d0f');
      g.fillStyle = f; g.beginPath(); g.roundRect(0, 0, TOTAL, TOTAL, 20); g.fill();
      g.strokeStyle = 'rgba(255,205,150,.35)'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(3, 3, TOTAL - 6, TOTAL - 6, 18); g.stroke();
      const k = g.createRadialGradient(TOTAL * .45, TOTAL * .4, 60, TOTAL / 2, TOTAL / 2, 560);
      k.addColorStop(0, '#f2d49c'); k.addColorStop(1, '#d9ab68'); g.fillStyle = k; g.fillRect(B, B, K.L, K.L);
      g.save(); g.beginPath(); g.rect(B, B, K.L, K.L); g.clip();
      for (let i = 0; i < 150; i++) {
        const y = B + r() * K.L, a = r() * 7, w = 6 + r() * 14;
        g.strokeStyle = `rgba(130,78,30,${.03 + r() * .08})`; g.lineWidth = .6 + r() * 2.2; g.beginPath();
        for (let t = 0; t <= K.L; t += 37) g.lineTo(B + t, y + Math.sin(t / 130 + a) * w); g.stroke();
      }
      g.restore();
    }
    g.translate(B, B);
    // bayangan bingkai ke permukaan
    for (let i = 0; i < 4; i++) {
      g.save(); g.translate(K.L / 2, K.L / 2); g.rotate(i * Math.PI / 2); g.translate(-K.L / 2, -K.L / 2);
      const t = i === 0 || i === 3 ? 20 : 9, a = g.createLinearGradient(0, 0, 0, t); a.addColorStop(0, 'rgba(50,22,8,.55)'); a.addColorStop(1, 'rgba(50,22,8,0)');
      g.fillStyle = a; g.fillRect(0, 0, K.L, t); g.restore();
    }
    const M = '#a3271f', H = '#2b1a12', c = K.L / 2, bul = (a, b, r, isi, garis, w = 2) => { g.beginPath(); g.arc(a, b, r, 0, 7); if (isi) { g.fillStyle = isi; g.fill(); } if (garis) { g.strokeStyle = garis; g.lineWidth = w; g.stroke(); } };
    for (let i = 0; i < 4; i++) { // garis tembak dan panah sudut di empat sisi
      g.save(); g.translate(c, c); g.rotate(i * Math.PI / 2); g.translate(-c, -c);
      const y = K.L - K.GARIS;
      g.strokeStyle = H; g.lineWidth = 3.5; g.beginPath(); g.moveTo(150, y + 16); g.lineTo(590, y + 16); g.stroke();
      g.lineWidth = 1.5; g.beginPath(); g.moveTo(150, y - 16); g.lineTo(590, y - 16); g.stroke();
      for (const a of [150, 590]) { bul(a, y, 16, '#e9c88d', H, 2); bul(a, y, 11.5, M); }
      g.strokeStyle = H; g.fillStyle = H; g.lineWidth = 1.8; g.beginPath(); g.moveTo(62, 62); g.lineTo(232, 232); g.stroke();
      g.beginPath(); g.moveTo(52, 52); g.lineTo(74, 60); g.lineTo(60, 74); g.fill();
      g.beginPath(); g.arc(232 + 17, 232 + 17, 24, Math.PI * .5, Math.PI * 2); g.stroke();
      g.restore();
    }
    bul(c, c, 85, null, H, 3); bul(c, c, 79, null, H, 1.2);
    for (let i = 0; i < 8; i++) { // bunga tengah
      g.save(); g.translate(c, c); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(17, -48, 0, -75); g.quadraticCurveTo(-17, -48, 0, -20);
      g.fillStyle = i % 2 ? H : M; g.fill(); g.restore();
    }
    bul(c, c, 17, '#e9c88d', M, 3);
    for (const [a, b] of K.LUBANG) {
      const h = g.createRadialGradient(a, b + 5, 4, a, b, K.RL + 2); h.addColorStop(0, '#0b0403'); h.addColorStop(.8, '#170a06'); h.addColorStop(1, '#3a1c0e');
      bul(a, b, K.RL + 1, h, '#5b3016', 2.5);
    }
  }
  function buatBiji() {
    const warna = [['#fffaf0', '#ead9b4', '#a88c5b'], ['#575050', '#1f1a1a', '#000'], ['#ff7263', '#cc241d', '#720d0b'], ['#ffffff', '#efe6d2', '#8b7d63']];
    biji = ['putih', 'hitam', 'ratu', 'gacok'].map((nama, j) => {
      const r = (j === 3 ? K.RG : K.R), p = Math.ceil(r * 2 * V.S * dpr) + 4, c = kanvas(p, p), g = c.getContext('2d');
      if (img[nama]) { g.imageSmoothingQuality = 'high'; g.drawImage(img[nama], 2, 2, p - 4, p - 4); return c; }
      g.translate(p / 2, p / 2); const R = p / 2 - 2; g.scale(R, R);
      const w = warna[j], isi = g.createRadialGradient(-.35, -.45, .05, 0, 0, 1);
      isi.addColorStop(0, w[0]); isi.addColorStop(.7, w[1]); isi.addColorStop(1, w[2]);
      g.fillStyle = isi; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill();
      for (const q of [.74, .42]) {
        g.lineWidth = .06; g.strokeStyle = j === 1 ? '#000' : w[2]; g.globalAlpha = .7; g.beginPath(); g.arc(0, 0, q, 0, 7); g.stroke();
        g.strokeStyle = '#fff'; g.globalAlpha = j === 1 ? .16 : .5; g.beginPath(); g.arc(.02, .04, q, 0, 7); g.stroke();
      }
      g.globalAlpha = 1;
      if (j === 3) {
        g.strokeStyle = '#2b56a8'; g.lineWidth = .13; g.beginPath(); g.arc(0, 0, .74, 0, 7); g.stroke(); g.fillStyle = '#2b56a8';
        for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.ellipse(0, -.27, .09, .2, 0, 0, 7); g.fill(); }
      }
      return c;
    });
    const p = Math.ceil(K.RG * 3 * V.S * dpr); bayang = kanvas(p, p); const g = bayang.getContext('2d'), m = g.createRadialGradient(p / 2, p / 2, p * .2, p / 2, p / 2, p / 2);
    m.addColorStop(0, 'rgba(40,16,5,.6)'); m.addColorStop(.45, 'rgba(40,16,5,.42)'); m.addColorStop(1, 'rgba(40,16,5,0)'); g.fillStyle = m; g.fillRect(0, 0, p, p);
  }
  function ukur() {
    dpr = Math.min(2.5, devicePixelRatio || 1); V.W = innerWidth; V.H = innerHeight; cv.width = V.W * dpr; cv.height = V.H * dpr;
    V.lebar = V.W > V.H * 1.1;
    if (V.lebar) { V.sisi = Math.min(V.H - 68, V.W - 2 * 176); V.cx = V.W / 2; V.cy = (V.H - 56) / 2; }
    else { V.sisi = Math.min(V.W - 10, V.H - 322); V.cx = V.W / 2; V.cy = 132 + Math.max(V.sisi, V.H - 322) / 2; }
    V.sisi = Math.max(180, V.sisi); V.S = V.sisi / TOTAL; buatLatar(); buatPapan(); buatBiji();
  }
  const keLayar = (a, b) => { const c = Math.cos(V.putar), s = Math.sin(V.putar), u = (a - K.L / 2) * V.S, v = (b - K.L / 2) * V.S; return [V.cx + u * c - v * s, V.cy + u * s + v * c]; };
  // Vektor layar menjadi vektor papan
  const kePapan = (u, v) => { const c = Math.cos(V.putar), s = Math.sin(V.putar); return [(u * c + v * s) / V.S, (-u * s + v * c) / V.S]; };

  function satu(j, a, b, sk = 1, alfa = 1) {
    const [u, v] = keLayar(a, b), r = (j === 3 ? K.RG : K.R) * V.S * sk; x.globalAlpha = alfa;
    if (sk === 1) { const q = r * 1.5; x.drawImage(bayang, u - q + r * .16, v - q + r * .26, q * 2, q * 2); }
    x.drawImage(biji[j], u - r, v - r, r * 2, r * 2); x.globalAlpha = 1;
  }
  // ---------- Efek: api, percikan, petir, getar ----------
  const tenang = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const WARNA = { api: ['255,240,170', '255,125,10', '215,35,5'], petir: ['255,255,255', '120,200,255', '50,100,255'], magnet: ['255,220,255', '200,110,255', '110,40,220'], hantu: ['230,255,250', '110,230,210', '40,130,130'], debu: ['255,255,240', '255,190,60', '200,80,20'] };
  const bola = {};
  for (const n in WARNA) bola[n] = WARNA[n].map(w => { const c = kanvas(64, 64), g = c.getContext('2d'), m = g.createRadialGradient(32, 32, 0, 32, 32, 32); m.addColorStop(0, `rgba(${w},1)`); m.addColorStop(.4, `rgba(${w},.5)`); m.addColorStop(1, `rgba(${w},0)`); g.fillStyle = m; g.fillRect(0, 0, 64, 64); return c; });
  let zarah = [], kilat = [], getar = 0;
  const tambah = (n, a, b, vx, vy, r, umur) => { if (zarah.length < 700) zarah.push({ n, x: a, y: b, vx, vy, r, umur, t: 0 }); };
  const E = {
    ekor(b, n, dt) { // semburan di belakang benda yang melaju
      const v = Math.hypot(b.vx, b.vy), k = Math.min(1, v / 2600), R = b.j === 3 ? K.RG : K.R, jml = Math.max(1, Math.round(v * dt / 7));
      for (let i = 0; i < jml; i++) {
        const u = i / jml * dt, s = (Math.random() - .5) * R * 1.3;
        tambah(n, b.x - b.vx * u - b.vy / v * s, b.y - b.vy * u + b.vx / v * s, b.vx * .12 + (Math.random() - .5) * 130, b.vy * .12 + (Math.random() - .5) * 130, R * (.7 + Math.random() * .6) * (.55 + k * .8), .16 + Math.random() * .3 * k + .08);
      }
    },
    percik(a, b, v, n = 'debu') {
      const k = Math.min(1, v / 2600), jml = Math.round(5 + k * 22);
      for (let i = 0; i < jml; i++) { const s = Math.random() * 7, w = (.2 + Math.random()) * v * .28; tambah(n, a, b, Math.cos(s) * w, Math.sin(s) * w, 3 + Math.random() * 6 * (.5 + k), .15 + Math.random() * .3); }
      if (v > 1500) getar = Math.max(getar, k);
    },
    petir(a, b, c, d) { kilat.push({ a, b, c, d, t: 0 }); getar = 1; },
    pusar(dt) { for (const [a, b] of K.LUBANG) if (Math.random() < dt * 90) { const s = Math.random() * 7, r = 60 + Math.random() * 45; tambah('magnet', a + Math.cos(s) * r, b + Math.sin(s) * r, -Math.cos(s) * 190 - Math.sin(s) * 160, -Math.sin(s) * 190 + Math.cos(s) * 160, 7 + Math.random() * 7, .4); } },
    maju(dt) {
      for (const z of zarah) { z.t += dt / z.umur; z.x += z.vx * dt; z.y += z.vy * dt; z.vx *= 1 - dt * 3; z.vy *= 1 - dt * 3; }
      zarah = zarah.filter(z => z.t < 1); for (const q of kilat) q.t += dt / .5; kilat = kilat.filter(q => q.t < 1); getar = Math.max(0, getar - dt * 3.5);
    },
    hapus() { zarah = []; kilat = []; getar = 0; }
  };
  function efek() {
    x.save();
    for (const z of zarah) {
      const [u, v] = keLayar(z.x, z.y), r = z.r * V.S * (1 - z.t * .55) * 1.6; x.globalAlpha = (1 - z.t) * .85;
      x.drawImage(bola[z.n][z.t < .12 ? 0 : z.t < .5 ? 1 : 2], u - r, v - r, r * 2, r * 2);
    }
    x.lineCap = x.lineJoin = 'round';
    for (const q of kilat) {
      const p = keLayar(q.a, q.b), o = keLayar(q.c, q.d), n = 9, dx = o[0] - p[0], dy = o[1] - p[1];
      const jalur = Array.from({ length: n + 1 }, (_, i) => { const s = i % n ? (Math.random() - .5) * .28 : 0; return [p[0] + dx * i / n - dy * s, p[1] + dy * i / n + dx * s]; });
      for (const [w, c] of [[16, 'rgba(50,110,255,.4)'], [7, 'rgba(120,200,255,.8)'], [2.5, '#fff']]) { x.globalAlpha = 1 - q.t; x.lineWidth = w * V.S; x.strokeStyle = c; x.beginPath(); for (const t of jalur) x.lineTo(...t); x.stroke(); }
    }
    x.restore();
  }

  function gambar(s) {
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(latar, 0, 0);
    const gt = tenang ? 0 : getar * getar * 9 * V.S; x.setTransform(dpr, 0, 0, dpr, (Math.random() - .5) * gt * 2 * dpr, (Math.random() - .5) * gt * 2 * dpr);
    x.save(); x.shadowColor = 'rgba(0,0,0,.65)'; x.shadowBlur = 26 * dpr; x.shadowOffsetY = 10 * dpr;
    x.translate(V.cx, V.cy); x.rotate(V.putar); x.drawImage(papan, -V.sisi / 2, -V.sisi / 2, V.sisi, V.sisi); x.restore();
    for (const j of s.jatuh) satu(j.j, j.x, j.y, 1 - j.t * .55, 1 - j.t);
    if (s.bidik) {
      const a = s.bidik, y = K.yGaris(s.g.giliran), h = K.bidik(s.g, a.x, a.sudut, a.jurus), p = keLayar(a.x, y);
      let q = [h.x, h.y]; const d = Math.hypot(h.x - a.x, h.y - y), pendek = a.bantu === 0 && d > 210;
      if (pendek) q = [a.x + (h.x - a.x) * 210 / d, y + (h.y - y) * 210 / d];
      q = keLayar(...q);
      x.lineCap = 'round'; x.strokeStyle = 'rgba(30,60,130,.9)'; x.lineWidth = Math.max(1.5, 3.5 * V.S); x.setLineDash([9 * V.S, 9 * V.S]);
      x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.stroke(); x.setLineDash([]);
      if (!pendek) { x.beginPath(); x.arc(q[0], q[1], K.RG * V.S, 0, 7); x.stroke(); }
      if (h.kena && a.bantu > 0) {
        const n = Math.atan2(h.kena.y - h.y, h.kena.x - h.x), l = a.bantu === 2 ? 170 : 75;
        x.strokeStyle = 'rgba(170,30,25,.95)'; x.beginPath(); x.moveTo(...keLayar(h.kena.x, h.kena.y)); x.lineTo(...keLayar(h.kena.x + Math.cos(n) * l, h.kena.y + Math.sin(n) * l)); x.stroke();
      }
      // cincin tenaga di sekeliling striker
      x.lineWidth = 7 * V.S; x.strokeStyle = 'rgba(40,16,5,.35)'; x.beginPath(); x.arc(p[0], p[1], 33 * V.S, 0, 7); x.stroke();
      x.strokeStyle = `hsl(${115 - a.tenaga * 115} 75% 38%)`; x.beginPath(); x.arc(p[0], p[1], 33 * V.S, -Math.PI / 2, -Math.PI / 2 + a.tenaga * Math.PI * 2); x.stroke();
    }
    for (const b of s.g.d) if (b.on && b.j !== 3) satu(b.j, b.x, b.y);
    efek();
    if (s.gacok) {
      const [u, v] = keLayar(s.gacok.x, s.gacok.y);
      if (s.jurus) { const r = K.RG * V.S * (2.1 + Math.sin(performance.now() / 110) * .18); x.save(); x.drawImage(bola[s.jurus][1], u - r, v - r, r * 2, r * 2); x.restore(); }
      satu(3, s.gacok.x, s.gacok.y, 1, s.jurus === 'hantu' ? .55 : 1);
    }
  }
  const muat = Promise.all(Object.entries(window.ASET || {}).map(([n, u]) => new Promise(ok => { const i = new Image(); i.onload = () => { img[n] = i; ok(); }; i.onerror = ok; i.src = u; })));
  return { V, E, img, ukur, gambar, kePapan, keLayar, muat };
})();
