// Logika karambol: fisika, aturan, dan otak komputer. Tanpa tampilan, bisa dites lewat node uji.js.
// Satuan: milimeter dan detik, mengikuti ukuran papan karambol asli (74 cm).
(function (root) {
  const K = {
    L: 740, R: 15.9, RG: 20.65, RL: 25, LUB: 24,   // papan, biji, gacok, lubang, jarak pusat lubang
    MG: 2.7,                                       // berat gacok dibanding biji
    GESEK: 1050, PANTUL: 0.92, DINDING: 0.72,      // rem lantai, pantulan antarbiji, pantulan dinding
    VMAX: 3500, VMIN: 220, DT: 1 / 600,
    XMIN: 150, XMAX: 590, GARIS: 115.5,
    // Jurus: masing-masing sekali per permainan
    JURUS: ['api', 'petir', 'magnet', 'hantu'],
    API: { cepat: 1.45, berat: 2 }, PETIR: { jarak: 230, biji: 2 }, MAGNET: { jarak: 105, tarik: 2600, lama: 1.6 }, HEMAT: 110,
    LEVEL: {
      santai: { meleset: 0.032, coba: 14, acak: 6, cek: 0 },
      biasa: { meleset: 0.013, coba: 45, acak: 20, cek: 0 },
      jago: { meleset: 0.004, coba: 130, acak: 40, cek: 10 }
    }
  };
  const LUBANG = [[K.LUB, K.LUB], [K.L - K.LUB, K.LUB], [K.LUB, K.L - K.LUB], [K.L - K.LUB, K.L - K.LUB]];
  K.LUBANG = LUBANG;
  // jenis: 0 putih, 1 hitam, 2 ratu, 3 gacok
  const biji = (j, x, y) => ({ j, x, y, vx: 0, vy: 0, on: true });
  K.yGaris = p => p ? K.GARIS : K.L - K.GARIS;

  K.baru = function (mulai, jurus) {
    const c = K.L / 2, s = 2 * K.R + 0.3, d = [biji(2, c, c)];
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; d.push(biji(i % 2, c + s * Math.cos(a), c + s * Math.sin(a))); }
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6 + Math.PI / 6, r = i % 2 ? s * Math.sqrt(3) : s * 2;
      d.push(biji(i % 2, c + r * Math.cos(a), c + r * Math.sin(a)));
    }
    const g = biji(3, c, K.yGaris(mulai || 0)); g.on = false; d.push(g);
    const stok = () => Object.fromEntries(K.JURUS.map(j => [j, jurus ? 1 : 0]));
    return { d, giliran: mulai || 0, ratu: null, menang: null, stok: [stok(), stok()], jr: null };
  };
  K.salin = g => ({ d: g.d.map(b => ({ ...b })), giliran: g.giliran, ratu: g.ratu, menang: g.menang, stok: g.stok.map(s => ({ ...s })), jr: g.jr && { ...g.jr } });
  K.gacok = g => g.d[19];
  K.sisa = (g, p) => { let n = 0; for (const b of g.d) if (b.on && b.j === p) n++; return n; };
  K.tunggu = g => !g.d[0].on && g.ratu === null; // ratu sudah masuk tapi belum ditutup

  // Satu langkah waktu. bunyi(jenis, kekuatan) dan masuk(biji, lubang) boleh kosong.
  K.langkah = function (g, dt, bunyi, masuk) {
    let gerak = false;
    const d = g.d, jr = g.jr, jenis = jr && jr.n, MG = K.MG * (jenis === 'api' ? K.API.berat : 1);
    if (jenis === 'magnet' && (jr.t += dt) < K.MAGNET.lama) for (const b of d) if (b.on && b.j === g.giliran) for (const l of LUBANG) {
      const x = l[0] - b.x, y = l[1] - b.y, s = Math.hypot(x, y);
      if (s < K.MAGNET.jarak) { b.vx += x / s * K.MAGNET.tarik * dt; b.vy += y / s * K.MAGNET.tarik * dt; }
    }
    const n = d.length;
    for (const b of d) {
      if (!b.on || (!b.vx && !b.vy)) continue;
      const v = Math.hypot(b.vx, b.vy), v2 = v - K.GESEK * dt;
      if (v2 < 1) { b.vx = b.vy = 0; continue; }
      gerak = true;
      b.vx *= v2 / v; b.vy *= v2 / v; b.x += b.vx * dt; b.y += b.vy * dt;
    }
    if (!gerak) return false;
    for (const b of d) {
      if (!b.on) continue;
      for (let i = 0; i < 4; i++) {
        const l = LUBANG[i];
        if (Math.hypot(b.x - l[0], b.y - l[1]) < K.RL) { b.on = false; if (masuk) masuk(b, i); b.vx = b.vy = 0; break; }
      }
      if (!b.on) continue;
      const r = b.j === 3 ? K.RG : K.R, hi = K.L - r;
      let h = 0;
      if (b.x < r) { b.x = r; if (b.vx < 0) { h = -b.vx; b.vx *= -K.DINDING; } }
      else if (b.x > hi) { b.x = hi; if (b.vx > 0) { h = b.vx; b.vx *= -K.DINDING; } }
      if (b.y < r) { b.y = r; if (b.vy < 0) { h = Math.max(h, -b.vy); b.vy *= -K.DINDING; } }
      else if (b.y > hi) { b.y = hi; if (b.vy > 0) { h = Math.max(h, b.vy); b.vy *= -K.DINDING; } }
      if (h > 60 && bunyi) bunyi('dinding', h, b.x, b.y);
    }
    for (let i = 0; i < n; i++) {
      const a = d[i]; if (!a.on) continue;
      const am = a.vx || a.vy;
      for (let j = i + 1; j < n; j++) {
        const b = d[j]; if (!b.on || (!am && !b.vx && !b.vy)) continue;
        if (jenis === 'hantu' && (a.j === 3 || b.j === 3) && (a.j === 1 - g.giliran || b.j === 1 - g.giliran)) continue;
        const dx = b.x - a.x, dy = b.y - a.y, rr = (a.j === 3 ? K.RG : K.R) + (b.j === 3 ? K.RG : K.R);
        const q = dx * dx + dy * dy;
        if (q >= rr * rr) continue;
        const s = Math.sqrt(q) || 0.01, nx = dx / s, ny = dy / s;
        const ia = a.j === 3 ? 1 / MG : 1, ib = b.j === 3 ? 1 / MG : 1, t = ia + ib, o = rr - s;
        a.x -= nx * o * ia / t; a.y -= ny * o * ia / t; b.x += nx * o * ib / t; b.y += ny * o * ib / t;
        const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (vn <= 0) continue;
        const p = (1 + K.PANTUL) * vn / t;
        a.vx -= p * ia * nx; a.vy -= p * ia * ny; b.vx += p * ib * nx; b.vy += p * ib * ny;
        if (vn > 30 && bunyi) bunyi('biji', vn, a.x + nx * K.R, a.y + ny * K.R);
        if (jenis === 'petir' && !jr.kena && (a.j === 3 || b.j === 3)) { // setrum biji sendiri terdekat ke lubangnya
          jr.kena = true; const k = a.j === 3 ? b : a;
          const dekat = d.filter(o => o.on && o !== k && o.j === g.giliran).map(o => [Math.hypot(o.x - k.x, o.y - k.y), o]).filter(o => o[0] < K.PETIR.jarak).sort((p, q) => p[0] - q[0]).slice(0, K.PETIR.biji);
          for (const [, o] of dekat) {
            const l = LUBANG.reduce((p, q) => Math.hypot(q[0] - o.x, q[1] - o.y) < Math.hypot(p[0] - o.x, p[1] - o.y) ? q : p), x = l[0] - o.x, y = l[1] - o.y, s = Math.hypot(x, y), v = Math.sqrt(2 * K.GESEK * s) * 1.15;
            o.vx = x / s * v; o.vy = y / s * v; if (bunyi) bunyi('petir', 1500, k.x, k.y, o.x, o.y);
          }
        }
      }
    }
    return true;
  };

  K.tembak = function (g, x, sudut, tenaga, jurus) {
    g.jr = null;
    if (jurus && g.stok[g.giliran][jurus]) { g.stok[g.giliran][jurus]--; g.jr = { n: jurus, t: 0, kena: false }; }
    const b = K.gacok(g), v = (K.VMIN + (K.VMAX - K.VMIN) * tenaga) * (g.jr && jurus === 'api' ? K.API.cepat : 1);
    b.on = true; b.x = x; b.y = K.yGaris(g.giliran); b.vx = Math.cos(sudut) * v; b.vy = Math.sin(sudut) * v;
  };
  K.simulasi = function (g) {
    const m = [];
    for (let i = 0; i < 6000; i++) if (!K.langkah(g, K.DT, null, b => m.push(b))) break;
    return m;
  };

  // Posisi gacok terdekat di garis yang tidak menindih biji lain.
  K.bebas = function (g, x) {
    const y = K.yGaris(g.giliran), rr = K.R + K.RG + 0.5;
    const ok = x => g.d.every(b => !b.on || b.j === 3 || Math.hypot(b.x - x, b.y - y) >= rr);
    x = Math.min(K.XMAX, Math.max(K.XMIN, x));
    for (let s = 0; s < 450; s++) for (const t of [x - s, x + s]) if (t >= K.XMIN && t <= K.XMAX && ok(t)) return t;
    return x;
  };
  function kembalikan(g, b) {
    const c = K.L / 2;
    for (let r = 0; r < 340; r += 4) for (let i = 0, n = r ? 16 : 1; i < n; i++) {
      const x = c + r * Math.cos(i * Math.PI / 8), y = c + r * Math.sin(i * Math.PI / 8);
      if (g.d.every(o => o === b || !o.on || o.j === 3 || Math.hypot(o.x - x, o.y - y) >= 2 * K.R + 0.2)) {
        b.x = x; b.y = y; b.vx = b.vy = 0; b.on = true; return;
      }
    }
  }

  // Terapkan aturan sesudah semua berhenti. tungguAwal = ratu sedang menunggu ditutup sebelum tembakan ini.
  K.aturan = function (g, masuk, tungguAwal) {
    const p = g.giliran, l = 1 - p, ratu = g.d[0];
    const milik = masuk.filter(b => b.j === p), lawan = masuk.filter(b => b.j === l);
    const r = masuk.includes(ratu), foul = masuk.some(b => b.j === 3), balik = [];
    let lanjut = false, pesan = 'kosong';
    const pulang = b => { kembalikan(g, b); balik.push(b); };
    K.gacok(g).on = false; g.jr = null;
    if (foul) {
      milik.forEach(pulang);
      const denda = g.d.find(b => b.j === p && !b.on);
      if (denda) pulang(denda);
      if (r || tungguAwal) pulang(ratu);
      pesan = 'foul';
    } else {
      if (milik.length) { lanjut = true; pesan = 'masuk'; }
      else if (lawan.length) pesan = 'salah';
      if (r) {
        lanjut = true;
        if (milik.length) { g.ratu = p; pesan = 'tutup'; } else pesan = 'ratu';
      } else if (tungguAwal) {
        if (milik.length) { g.ratu = p; pesan = 'tutup'; } else { pulang(ratu); pesan = 'gagal'; }
      }
      if (!K.sisa(g, p)) {
        if (g.ratu !== null) g.menang = p;
        else { pulang(milik[0]); lanjut = false; pesan = 'ratudulu'; }
      }
    }
    if (g.menang === null && !K.sisa(g, l)) {
      if (g.ratu !== null) g.menang = l; else pulang(lawan[0]);
    }
    if (!lanjut && g.menang === null) g.giliran = l;
    return { lanjut, pesan, balik, jumlah: milik.length };
  };

  // ---------- Komputer ----------
  function nilai(g0, x, sudut, tenaga, jurus) {
    const g = K.salin(g0), p = g.giliran, w = K.tunggu(g);
    K.tembak(g, x, sudut, tenaga, jurus);
    const h = K.aturan(g, K.simulasi(g), w);
    if (g.menang !== null) return g.menang === p ? 1e4 : -1e4;
    let n = -100 * K.sisa(g, p) + 70 * K.sisa(g, 1 - p) + (h.lanjut ? 60 : 0);
    if (g.ratu !== null) n += g.ratu === p ? 160 : -160; else if (K.tunggu(g)) n += 70;
    for (const b of g.d) if (b.on && b.j < 2) {
      let q = 1e9; for (const l of LUBANG) q = Math.min(q, Math.hypot(b.x - l[0], b.y - l[1]));
      n += (b.j === p ? -1 : 0.5) * q * 0.03;
    }
    return n;
  }
  const jarakRuas = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  };
  // Generator: dipanggil sedikit-sedikit supaya layar tidak macet.
  K.pikir = function* (g, level, acak) {
    acak = acak || Math.random;
    const cfg = K.LEVEL[level], p = g.giliran, y = K.yGaris(p), maju = p ? 1 : -1, ide = [];
    const xs = []; for (let x = K.XMIN; x <= K.XMAX; x += 27.5) if (Math.abs(K.bebas(g, x) - x) < 0.01) xs.push(x);
    if (!xs.length) xs.push(K.bebas(g, 370));
    const target = g.d.filter(b => b.on && (b.j === p || (b.j === 2 && K.sisa(g, p) > 0)));
    for (const b of target) for (const l of LUBANG) {
      const lx = l[0] - b.x, ly = l[1] - b.y, jl = Math.hypot(lx, ly), hx = b.x - lx / jl * (K.R + K.RG), hy = b.y - ly / jl * (K.R + K.RG);
      if (g.d.some(o => o !== b && o.on && o.j !== 3 && jarakRuas(o.x, o.y, b.x, b.y, l[0], l[1]) < 2 * K.R)) continue;
      for (const x of xs) {
        const dx = hx - x, dy = hy - y, jd = Math.hypot(dx, dy);
        if (dy * maju < jd * 0.1) continue;
        const cos = (dx * lx + dy * ly) / (jd * jl);
        if (cos < 0.25) continue;
        if (g.d.some(o => o !== b && o.on && o.j !== 3 && jarakRuas(o.x, o.y, x, y, hx, hy) < K.R + K.RG)) continue;
        const perlu = Math.min(1, (Math.sqrt(2 * K.GESEK * (jl + 60)) / cos + Math.sqrt(2 * K.GESEK * jd) * 0.6 - K.VMIN) / (K.VMAX - K.VMIN));
        ide.push({ x, s: Math.atan2(dy, dx), t: Math.max(0.12, perlu), mudah: cos * 2 - (jl + jd) / 900 });
      }
    }
    ide.sort((a, b) => b.mudah - a.mudah);
    const coba = ide.slice(0, cfg.coba);
    for (let i = 0; i < cfg.acak; i++) {
      const x = xs[Math.floor(acak() * xs.length)], b = target[Math.floor(acak() * target.length)];
      let s = Math.atan2(b.y - y, b.x - x) + (acak() - 0.5) * 0.12;
      if (Math.sin(s) * maju < 0.1) s = maju * (0.15 + acak() * 2.84);
      coba.push({ x, s, t: 0.35 + acak() * 0.65 });
    }
    for (const c of coba) { c.n = nilai(g, c.x, c.s, c.t); yield; }
    coba.sort((a, b) => b.n - a.n);
    for (const c of coba.slice(0, cfg.cek)) { // pilih yang tetap aman walau sedikit meleset
      c.n = (c.n + nilai(g, c.x, c.s + cfg.meleset, c.t) + nilai(g, c.x, c.s - cfg.meleset, c.t)) / 3; yield;
    }
    if (cfg.cek) coba.splice(0, cfg.cek, ...coba.slice(0, cfg.cek).sort((a, b) => b.n - a.n));
    let c = coba[0], untung = c.n + K.HEMAT; // jurus hanya dipakai kalau untungnya jelas
    if (c.n < 5e3) for (const j of K.JURUS) if (g.stok[p][j]) for (const q of coba.slice(0, 8)) {
      const n = nilai(g, q.x, q.s, q.t, j); yield; if (n > untung) { untung = n; c = { ...q, jurus: j }; }
    }
    const z = Math.sqrt(-2 * Math.log(1 - acak())) * Math.cos(2 * Math.PI * acak());
    return { x: c.x, jurus: c.jurus || null, sudut: c.s + z * cfg.meleset, tenaga: Math.max(0.05, Math.min(1, c.t * (1 + (acak() - 0.5) * cfg.meleset * 5))) };
  };

  // Garis bantu: benda pertama yang kena gacok.
  K.bidik = function (g, x, sudut, jurus) {
    const y = K.yGaris(g.giliran), cx = Math.cos(sudut), cy = Math.sin(sudut), rr = K.R + K.RG;
    let t = 1e9, kena = null;
    if (cx > 0) t = Math.min(t, (K.L - K.RG - x) / cx); if (cx < 0) t = Math.min(t, (K.RG - x) / cx);
    if (cy > 0) t = Math.min(t, (K.L - K.RG - y) / cy); if (cy < 0) t = Math.min(t, (K.RG - y) / cy);
    for (const b of g.d) {
      if (!b.on || b.j === 3 || (jurus === 'hantu' && b.j === 1 - g.giliran)) continue;
      const dx = b.x - x, dy = b.y - y, pr = dx * cx + dy * cy; if (pr <= 0) continue;
      const q = dx * dx + dy * dy - pr * pr; if (q >= rr * rr) continue;
      const u = pr - Math.sqrt(rr * rr - q); if (u < t) { t = Math.max(0, u); kena = b; }
    }
    return { x: x + cx * t, y: y + cy * t, kena };
  };
  if (typeof module !== 'undefined') module.exports = K; else root.K = K;
})(this);
