const $ = i => document.getElementById(i), V = G.V;
const LAWAN = {
  ucok: { nama: 'Ucok', ket: 'Bocah, sering meleset', level: 'santai', bantu: 2 },
  joko: { nama: 'Mas Joko', ket: 'Jaga ronda tiap malam', level: 'biasa', bantu: 1 },
  pakrt: { nama: 'Pak RT', ket: 'Juara karambol kampung', level: 'jago', bantu: 0 }
};
const KATA = {
  kosong: ['Meleset!', 'Belum masuk'], masuk: ['Masuk!', 'Mantap!', 'Cakep!'], salah: ['Itu biji lawan!'],
  ratu: ['Ratu masuk! Tutup sekarang'], tutup: ['Ratu aman!'], gagal: ['Ratu kembali ke tengah'], foul: ['Foul! Striker ikut masuk'], ratudulu: ['Ratunya dulu, biji terakhir kembali']
};
const JURUS = { api: ['Api', 'Striker lebih kencang dan berat'], petir: ['Petir', 'Menyetrum dua bijimu ke arah lubang'], magnet: ['Magnet', 'Lubang menarik bijimu yang dekat'], hantu: ['Hantu', 'Striker menembus biji lawan'] };
const simpan = (() => { try { return JSON.parse(localStorage.karambol || '{}'); } catch { return {}; } })();
simpan.skor = simpan.skor || {};
const tulis = () => { try { localStorage.karambol = JSON.stringify(simpan); } catch {} };

let g = K.baru(0), fase = 'menu', mode = null, mulai = 0, xg = 370, tarik = null, jatuh = [], masuk = [], tunggu = false;
let otak = null, rencana = null, jeda = 0, sisaT = 0, putarKe = 0, muka = 'tenang', toastT, menang2 = [0, 0], jurus = null;
// Online: `saya` 0 untuk pembuat room (putih), 1 untuk tamu (hitam). Yang menembak menentukan hasil resminya.
let room = null, saya = 0, kotakMasuk = [], putus = false, akuLagi = false, diaLagi = false, bidikLawan = null, kilatT = 0, kilatIsi = '';
const online = () => mode === 'online';
const komputer = () => !!LAWAN[mode] && g.giliran === 1;
const balik = () => online() ? saya === 1 : mode === 'berdua' && g.giliran === 1;
const pemain = slot => online() && saya ? 1 - slot : slot; // slot 0 = panel bawah

// ---------- Suara ----------
let au;
function bunyi(jenis, v, px, py, qx, qy) {
  if (jenis === 'petir') G.E.petir(px, py, qx, qy); else if (v > 700 && px !== undefined) G.E.percik(px, py, v, g.jr ? g.jr.n : 'debu');
  if (simpan.bisu || !au) return;
  const t = au.currentTime, kuat = Math.min(1, v / 1500);
  if (kuat < .02) return;
  if (t - (bunyi[jenis] || 0) < .012) return; bunyi[jenis] = t;
  const [f, lama, vol] = { biji: [1500 + Math.random() * 500, .05, .5], dinding: [240, .09, .5], lubang: [130, .22, .6], petir: [900, .4, .5], api: [180, .6, .7] }[jenis];
  const o = au.createOscillator(), a = au.createGain(); o.type = jenis === 'petir' || jenis === 'api' ? 'sawtooth' : jenis === 'biji' ? 'triangle' : 'sine';
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .55, t + lama);
  a.gain.setValueAtTime(vol * Math.sqrt(kuat), t); a.gain.exponentialRampToValueAtTime(.001, t + lama); o.connect(a).connect(au.destination); o.start(t); o.stop(t + lama);
}
addEventListener('pointerdown', () => { try { au = au || new (window.AudioContext || webkitAudioContext)(); if (au.state === 'suspended') au.resume(); } catch {} }, true);

// ---------- Tampilan ----------
function toast(s, lama = 1300) { const e = $('toast'); e.textContent = s; e.classList.add('ada'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('ada'), lama); }
function panel() {
  for (const slot of [0, 1]) {
    const p = pemain(slot), e = $('o' + slot), L = LAWAN[mode], nama = online() ? (slot ? 'Temanmu' : 'Kamu') : mode === 'berdua' ? 'Pemain ' + (p + 1) : p ? (L ? L.nama : 'Lawan') : 'Kamu';
    const masukN = 9 - K.sisa(g, p), im = p && L && G.img[mode + '_' + muka];
    e.innerHTML = (im ? `<img alt="" src="${im.src}">` : '') + `<div><b>${nama}</b><small>${p ? 'Biji hitam' : 'Biji putih'}, sisa ${9 - masukN}</small><div class="pip">` +
      Array.from({ length: 9 }, (_, i) => `<i class="${i < masukN ? 'ph'[p] : ''}"></i>`).join('') + (g.ratu === p || (K.tunggu(g) && g.giliran === p) ? '<i class="r"></i>' : '') + '</div></div>';
    e.classList.toggle('main', fase !== 'menu' && fase !== 'usai' && g.giliran === p); e.hidden = !mode;
  }
  $('jurus').hidden = !mode || !g.pakaiJurus;
  for (const e of $('jurus').children) {
    const j = e.dataset.j, p = balik() ? 1 : 0, habis = !g.stok[p][j];
    e.disabled = fase !== 'bidik' || habis; e.classList.toggle('habis', habis); e.classList.toggle('pilihan', jurus === j && fase === 'bidik'); e.setAttribute('aria-pressed', jurus === j);
  }
  $('geser').disabled = fase !== 'bidik'; $('petunjuk').hidden = !(fase === 'bidik' && !simpan.paham);
}
function tata() {
  G.ukur(); document.body.classList.toggle('lebar', V.lebar);
  const a = $('o1').style, b = $('o0').style, s = $('geser').style, kiri = V.cx - V.sisi / 2, atas = V.cy - V.sisi / 2, w = Math.min(V.sisi * .72, 460);
  a.cssText = b.cssText = '';
  if (V.lebar) { a.left = '10px'; a.top = Math.max(8, atas) + 'px'; a.width = b.width = Math.min(210, kiri - 20) + 'px'; b.right = '10px'; b.top = Math.max(170, V.cy) + 'px'; }
  else { a.left = '8px'; a.bottom = V.H - atas + 8 + 'px'; b.left = '8px'; b.top = atas + V.sisi + 8 + 'px'; }
  const j = $('jurus').style; j.cssText = '';
  if (V.lebar) { j.right = '10px'; j.width = a.width; j.top = '62px'; } else { j.left = j.right = '8px'; j.bottom = '60px'; }
  s.width = w + 'px'; s.left = V.cx - w / 2 + 'px'; s.top = (V.lebar ? V.H - 52 : V.H - 54) + 'px';
  $('toast').style.left = $('petunjuk').style.left = V.cx + 'px'; $('toast').style.top = Math.max(28, V.cy - V.sisi * .47) + 'px'; $('sambungan').style.left = V.cx + 'px'; $('sambungan').style.top = V.cy + 'px'; $('petunjuk').style.top = V.cy + V.sisi * .22 + 'px';
}
function menu() {
  $('daftar').innerHTML = Object.entries(LAWAN).map(([k, l]) => {
    const s = simpan.skor[k] || [0, 0], im = G.img[k + '_tenang'];
    return `<button class="pilih" data-m="${k}">${im ? `<img alt="" src="${im.src}">` : ''}<div><b>${l.nama}</b><span>${l.ket}</span></div>${s[0] + s[1] ? `<em>Menang ${s[0]}, kalah ${s[1]}</em>` : ''}</button>`;
  }).join('') + '<button class="pilih utama" data-m="online"><div><b>Lawan teman</b><span>Online, pakai kode</span></div></button><button class="pilih" data-m="berdua"><div><b>Berdua</b><span>Gantian di satu layar</span></div></button>';
  $('daftar').hidden = $('bJurus').hidden = !!room; $('bKeluar').hidden = !room;
  $('bJurus').firstChild.textContent = 'Jurus: ' + (simpan.tanpaJurus ? 'mati' : 'nyala');
  if (G.img.logo) { $('judul').hidden = true; $('logo').hidden = false; $('logo').src = G.img.logo.src; }
  $('bLanjut').hidden = !mode || g.menang !== null; $('usai').hidden = true; $('menu').hidden = false;
}

// ---------- Alur ----------
let jurusRoom = true;
const online2 = m => m === 'online';
function baru(m) {
  if (m !== mode) { mulai = 0; menang2 = [0, 0]; }
  const pakai = online2(m) ? jurusRoom : !simpan.tanpaJurus;
  mode = m; g = K.baru(mulai, pakai); g.pakaiJurus = pakai; bidikLawan = null; akuLagi = diaLagi = false; if (m !== 'online') kotakMasuk = []; G.E.hapus(); jatuh = []; muka = 'tenang'; tarik = null; $('menu').hidden = $('usai').hidden = true; giliran();
}
function giliran() {
  xg = K.bebas(g, 370); tarik = null; rencana = null; jurus = null; putarKe = balik() ? Math.PI : 0; $('geser').value = 370;
  if (komputer()) { fase = 'pikir'; otak = K.pikir(g, LAWAN[mode].level); jeda = .7; } else if (online() && g.giliran !== saya) fase = 'lawan'; else fase = 'bidik';
  bidikLawan = null; kilatIsi = '';
  panel();
}
function tembak(x, sudut, tenaga, j) {
  if (online() && fase === 'bidik') room.kirim({ t: 'tembak', x, s: sudut, p: tenaga, j: j || null });
  if (j) { toast(`${komputer() ? LAWAN[mode].nama + ' pakai jurus' : online() && g.giliran !== saya ? 'Temanmu pakai jurus' : 'Jurus'} ${JURUS[j][0]}!`, 1100); if (j === 'api' || j === 'petir') bunyi(j, 1500); }
  tunggu = K.tunggu(g); masuk = []; sisaT = 0; tarik = rencana = null; K.tembak(g, x, sudut, tenaga, j); bunyi('biji', 300 + tenaga * 900); fase = 'jalan'; panel();
}
function berhenti() {
  if (online() && g.giliran !== saya) { fase = 'sinkron'; return; } // tunggu hasil resmi dari teman
  const p = g.giliran, h = K.aturan(g, masuk, tunggu);
  if (online()) room.kirim({ t: 'hasil', g: O2.kemas(g), h: { pesan: h.pesan, lanjut: h.lanjut, jumlah: h.jumlah } });
  hasil(p, h);
}
function hasil(p, h) {
  const k = KATA[h.pesan];
  muka = h.pesan === 'kosong' ? 'tenang' : (p === 1) === h.lanjut ? 'senang' : 'kesal';
  toast(h.jumlah > 1 && h.pesan === 'masuk' ? `Masuk ${h.jumlah} sekaligus!` : k[Math.floor(Math.random() * k.length)], h.pesan === 'kosong' ? 700 : 1400);
  if (g.menang !== null) return usai();
  giliran();
}
function usai() {
  const m = g.menang, L = LAWAN[mode], beda = K.sisa(g, 1 - m); fase = 'usai'; mulai = 1 - m; muka = m ? 'senang' : 'kesal';
  if (L) { const s = simpan.skor[mode] = simpan.skor[mode] || [0, 0]; s[m]++; tulis(); $('uJudul').textContent = m ? `${L.nama} menang` : 'Kamu menang!'; $('uIsi').textContent = (m ? `Bijimu masih ${beda} di papan.` : `Biji ${L.nama} masih ${beda} di papan.`) + ` Skor kalian ${s[0]} lawan ${s[1]}.`; }
  else if (online()) { menang2[m]++; const aku = m === saya; $('uJudul').textContent = aku ? 'Kamu menang!' : 'Temanmu menang'; $('uIsi').textContent = `${aku ? 'Biji temanmu' : 'Bijimu'} masih ${beda} di papan. Skor kamu ${menang2[saya]}, temanmu ${menang2[1 - saya]}.`; $('bLagi').firstChild.textContent = 'Main lagi'; }
  else { menang2[m]++; $('uJudul').textContent = `Pemain ${m + 1} menang!`; $('uIsi').textContent = `Biji lawan masih ${beda} di papan. Skor ${menang2[0]} lawan ${menang2[1]}.`; }
  panel(); setTimeout(() => { if (fase === 'usai') $('usai').hidden = false; }, 900);
}

// ---------- Kontrol ----------
$('geser').addEventListener('input', e => { if (fase === 'bidik') { const v = +e.target.value; xg = K.bebas(g, balik() ? K.L - v : v); } });
const kanvas = $('c');
kanvas.addEventListener('pointerdown', e => {
  if (fase !== 'bidik' || Math.abs(V.putar - putarKe) > .01) return;
  tarik = { id: e.pointerId, x: e.clientX, y: e.clientY, tenaga: 0, sudut: 0 }; kanvas.setPointerCapture(e.pointerId);
});
kanvas.addEventListener('pointermove', e => {
  if (!tarik || e.pointerId !== tarik.id) return;
  const [a, b] = G.kePapan(tarik.x - e.clientX, tarik.y - e.clientY), maju = g.giliran ? 1 : -1, j = Math.hypot(a, b);
  tarik.tenaga = j < 18 ? 0 : Math.min(1, (j - 18) / 230);
  let m = b * maju; if (m < j * .06) m = j * .06; // tidak boleh menembak ke belakang
  tarik.sudut = Math.atan2(m * maju, a);
});
kanvas.addEventListener('pointerup', e => {
  if (!tarik || e.pointerId !== tarik.id) return; const t = tarik; tarik = null;
  if (t.tenaga <= 0 || fase !== 'bidik') return;
  if (!simpan.paham) { simpan.paham = 1; tulis(); }
  tembak(xg, t.sudut, t.tenaga, jurus);
});
kanvas.addEventListener('pointercancel', () => { tarik = null; });
$('daftar').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; if (b.dataset.m === 'online') bukaOnline(); else baru(b.dataset.m); });
$('bMenu').onclick = () => { tarik = null; menu(); };
$('bLanjut').onclick = () => { $('menu').hidden = true; };
$('bAturan').onclick = () => { $('aturan').hidden = false; }; $('bTutup').onclick = () => { $('aturan').hidden = true; };
$('bLagi').onclick = () => { if (!online()) return baru(mode); if (akuLagi) return; akuLagi = true; room.kirim({ t: 'lagi' }); $('bLagi').firstChild.textContent = 'Menunggu temanmu...'; cobaLagi(); };
$('bPilih').onclick = () => { if (room) keluarRoom(); menu(); };
$('jurus').addEventListener('click', e => {
  const j = e.target.dataset.j; if (!j || fase !== 'bidik') return;
  jurus = jurus === j ? null : j; if (jurus) toast(`${JURUS[j][0]}: ${JURUS[j][1]}`, 1600); panel();
});
$('bJurus').onclick = () => { simpan.tanpaJurus = simpan.tanpaJurus ? 0 : 1; tulis(); menu(); if (mode) toast('Berlaku di permainan berikutnya', 1500); };
const labelSuara = () => { $('bSuara').textContent = 'Suara: ' + (simpan.bisu ? 'mati' : 'nyala'); };
$('bSuara').onclick = () => { simpan.bisu = simpan.bisu ? 0 : 1; tulis(); labelSuara(); };

// ---------- Online ----------
const angka = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
const O2 = {
  kemas: g => ({ d: g.d.map(b => [b.x, b.y, b.on ? 1 : 0]), g: g.giliran, r: g.ratu, m: g.menang, s: g.stok }),
  // Pesan datang dari luar, jadi semua isinya diperiksa dulu.
  sah(m) {
    const q = v => v === null || v === 0 || v === 1;
    return !!m && Array.isArray(m.d) && m.d.length === 20 && m.d.every(b => Array.isArray(b) && angka(b[0], -5, K.L + 5) && angka(b[1], -5, K.L + 5) && (b[2] === 0 || b[2] === 1)) &&
      (m.g === 0 || m.g === 1) && q(m.r) && q(m.m) && Array.isArray(m.s) && m.s.length === 2 && m.s.every(s => s && K.JURUS.every(j => s[j] === 0 || s[j] === 1));
  },
  pasang(m) {
    m.d.forEach((b, i) => Object.assign(g.d[i], { x: b[0], y: b[1], on: !!b[2], vx: 0, vy: 0 }));
    g.giliran = m.g; g.ratu = m.r; g.menang = m.m; g.jr = null; g.stok = m.s.map(s => Object.fromEntries(K.JURUS.map(j => [j, s[j]])));
  }
};
const tembakanSah = m => angka(m.x, K.XMIN - 1, K.XMAX + 1) && angka(m.s, -7, 7) && angka(m.p, 0, 1) && (m.j === null || K.JURUS.includes(m.j));
function majuOnline(dt) {
  const m = kotakMasuk[0];
  if (fase === 'lawan' && m && m.t === 'tembak') { kotakMasuk.shift(); if (tembakanSah(m)) { bidikLawan = null; xg = m.x; tembak(m.x, m.s, m.p, m.j); } }
  else if (fase === 'lawan' && m && m.t === 'hasil') fase = 'sinkron';
  else if (fase === 'sinkron' && m && m.t === 'hasil') {
    kotakMasuk.shift();
    if (O2.sah(m.g) && m.h && Object.hasOwn(KATA, m.h.pesan)) { const p = g.giliran; O2.pasang(m.g); hasil(p, { pesan: m.h.pesan, lanjut: !!m.h.lanjut, jumlah: Number(m.h.jumlah) || 0 }); }
  }
  if (fase === 'bidik' && (kilatT -= dt) <= 0) { // teman bisa melihat kita membidik
    const i = { t: 'bidik', x: Math.round(xg), s: tarik ? +tarik.sudut.toFixed(3) : 0, p: tarik ? +tarik.tenaga.toFixed(2) : 0, j: jurus }, s = JSON.stringify(i);
    if (s !== kilatIsi) { kilatIsi = s; kilatT = .2; room.kilat(i); }
  }
}
function cobaLagi() { if (akuLagi && diaLagi) baru('online'); }
function sambung(peran, kode) {
  if (room) room.keluar();
  let r; saya = peran; kotakMasuk = []; putus = false; let sudahMulai = false;
  $('oPilih').hidden = true; $('oTunggu').hidden = false; $('bKirim').hidden = peran === 1;
  $('oJudul').textContent = peran ? 'Masuk ke room' : 'Kode room kamu'; $('oStatus').textContent = 'Menyambung...';
  const tamuT = setTimeout(() => { if (room === r && !sudahMulai && peran === 1) $('oStatus').textContent = 'Belum ada jawaban. Cek lagi kodenya, dan pastikan temanmu masih membuka game-nya.'; }, 12000);
  const mulaiMain = () => { sudahMulai = true; clearTimeout(tamuT); $('online').hidden = $('aturan').hidden = true; mode = null; mulai = 0; baru('online'); toast(saya ? 'Kamu biji hitam. Temanmu mulai duluan' : 'Temanmu masuk! Kamu mulai duluan', 2200); };
  r = room = O.Ruang(peran, kode, {
    masuk() { if (room !== r) return; if (peran === 0) { jurusRoom = !simpan.tanpaJurus; r.kirim({ t: 'mulai', jurus: jurusRoom }); mulaiMain(); } },
    pesan(m) {
      if (room !== r) return;
      if (m.t === 'mulai' && peran === 1 && !sudahMulai) { jurusRoom = m.jurus !== false; mulaiMain(); }
      else if (m.t === 'lagi') { diaLagi = true; if (fase === 'usai' && !akuLagi) toast('Temanmu mengajak main lagi', 2500); cobaLagi(); }
      else if (kotakMasuk.length < 20) kotakMasuk.push(m);
    },
    kilat(m) {
      if (room !== r || !m) return;
      if (m.t === 'keluar') { keluarRoom(); $('usai').hidden = true; menu(); toast('Temanmu keluar dari room', 3000); }
      else if (m.t === 'bidik' && fase === 'lawan' && tembakanSah(m)) bidikLawan = m;
    },
    status(s) {
      if (room !== r) return;
      putus = s === 'putus'; $('sambungan').hidden = !(putus && online());
      if (!sudahMulai) $('oStatus').textContent = { menunggu: peran ? 'Mencari room temanmu...' : 'Menunggu temanmu masuk. Biarkan halaman ini terbuka.', nyambung: 'Tersambung!', penuh: 'Room ini sudah penuh.', server: 'Tidak bisa tersambung. Cek internetmu.' }[s] || '';
    }
  });
  $('kode').textContent = r.kode;
}
function keluarRoom() {
  if (room) { const r = room; room = null; r.keluar(); }
  $('sambungan').hidden = true; if (online()) { mode = null; fase = 'menu'; g = K.baru(0); putarKe = 0; tarik = null; xg = 370; saya = 0; panel(); }
}
function bukaOnline() { $('menu').hidden = true; $('online').hidden = false; $('oPilih').hidden = false; $('oTunggu').hidden = true; }
$('bRoom').onclick = () => sambung(0);
$('isiKode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });
$('fKode').onsubmit = e => { e.preventDefault(); const k = $('isiKode').value; if (k.length === 4) { $('isiKode').blur(); sambung(1, k); } else $('isiKode').focus(); };
$('bBatal').onclick = () => { if (room) keluarRoom(); if (!$('oTunggu').hidden) return bukaOnline(); $('online').hidden = true; menu(); };
$('bKeluar').onclick = () => { keluarRoom(); menu(); };
$('bKirim').onclick = async () => {
  const url = `${location.origin}${location.pathname}?kode=${room.kode}`, text = `Ayo main karambol! Kode room: ${room.kode}`;
  try { if (navigator.share) await navigator.share({ title: 'Karambol', text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); toast('Tersalin, tinggal tempel ke chat', 2000); } }
  catch (e) { if (e.name !== 'AbortError') toast('Kirim kode ini ke temanmu: ' + room.kode, 3000); }
};
function dariTautan() {
  const k = (new URLSearchParams(location.search).get('kode') || '').toUpperCase(); if (!/^[A-Z]{4}$/.test(k)) return;
  history.replaceState(null, '', location.pathname); bukaOnline(); $('isiKode').value = k; sambung(1, k);
}

// ---------- Putaran utama ----------
let lalu = 0;
const halus = t => t * t * (3 - 2 * t);
function bingkai(t) {
  const dt = Math.min(.05, (t - lalu) / 1000 || 0); lalu = t;
  if ($('menu').hidden && $('aturan').hidden) maju(dt);
  lukis(); requestAnimationFrame(bingkai);
}
function maju(dt) {
  const s = putarKe - V.putar; V.putar = Math.abs(s) < .004 ? putarKe : V.putar + s * Math.min(1, dt * 7);
  for (const j of jatuh) j.t += dt / .22; jatuh = jatuh.filter(j => j.t < 1);
  G.E.maju(dt);
  if (online()) majuOnline(dt);
  if (fase === 'pikir') {
    jeda -= dt;
    if (!rencana) { const a = performance.now(); let r; do r = otak.next(); while (!r.done && performance.now() - a < 7); if (r.done) rencana = { ...r.value, dari: xg, t: 0 }; }
    else if (jeda <= 0) {
      rencana.t += dt; xg = rencana.dari + (rencana.x - rencana.dari) * halus(Math.min(1, rencana.t / .5));
      if (rencana.t > 1.35) tembak(rencana.x, rencana.sudut, rencana.tenaga, rencana.jurus);
    }
  } else if (fase === 'jalan') {
    sisaT += dt; let jalan = true;
    while (sisaT >= K.DT && jalan) { sisaT -= K.DT; jalan = K.langkah(g, K.DT, bunyi, (b, i) => { masuk.push(b); jatuh.push({ j: b.j, x: K.LUBANG[i][0], y: K.LUBANG[i][1], t: 0 }); bunyi('lubang', 900); }); }
    for (const b of g.d) { // yang kencang keluar api, warnanya ikut jurus
      if (!b.on) continue; const v = Math.hypot(b.vx, b.vy), n = b.j === 3 && g.jr ? g.jr.n : 'api';
      if (v > (b.j === 3 && g.jr ? 250 : 1150)) G.E.ekor(b, n, dt);
    }
    if (g.jr && g.jr.n === 'magnet') G.E.pusar(dt);
    if (!jalan) berhenti();
  }
}
function lukis() {
  const gc = K.gacok(g); let bidik = null;
  if (tarik && tarik.tenaga > 0) bidik = { x: xg, sudut: tarik.sudut, tenaga: tarik.tenaga, bantu: LAWAN[mode] ? LAWAN[mode].bantu : 1 };
  else if (rencana && rencana.t > .5) bidik = { x: xg, sudut: rencana.sudut, tenaga: rencana.tenaga * halus(Math.min(1, (rencana.t - .5) / .6)), bantu: 1 };
  else if (fase === 'lawan' && bidikLawan) { xg += (bidikLawan.x - xg) * .25; if (bidikLawan.p > 0) bidik = { x: xg, sudut: bidikLawan.s, tenaga: bidikLawan.p, bantu: 1 }; }
  const pos = fase === 'sinkron' ? null : fase === 'jalan' ? (gc.on ? gc : null) : fase === 'usai' ? null : { x: xg, y: K.yGaris(g.giliran) };
  const js = fase === 'jalan' ? g.jr && g.jr.n : fase === 'bidik' ? jurus : fase === 'lawan' ? bidikLawan && bidikLawan.j : rencana && rencana.t > .5 ? rencana.jurus : null;
  if (bidik) bidik.jurus = js;
  G.gambar({ g, jatuh, bidik, gacok: pos, jurus: js });
}
addEventListener('resize', tata);
G.muat.then(() => { if (G.img.gacok) { $('geser').classList.add('foto'); $('geser').style.setProperty('--gacok', `url("${G.img.gacok.src}")`); } tata(); labelSuara(); panel(); menu(); requestAnimationFrame(bingkai); dariTautan(); });
