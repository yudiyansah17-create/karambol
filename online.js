// Room online pakai kode 4 huruf. Pesan lewat dua perantara MQTT publik sekaligus: kalau satu mati, yang lain jalan.
// Perantara ini umum dan bisa dibaca siapa saja, jadi JANGAN kirim nama atau data pribadi. Isinya cuma tembakan dan posisi biji.
(function (root) {
  const SERVER = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const AWALAN = 'krmbl7q2x/v1/', HURUF = 'ABCDEFGHJKMNPQRSTUVWXYZ', enc = new TextEncoder(), dec = new TextDecoder();
  const acakTeks = (n, h) => Array.from(crypto.getRandomValues(new Uint32Array(n)), v => h[v % h.length]).join('');
  const teks = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  function paket(jenis, isi) { const p = []; let n = isi.length; do { let b = n % 128; n = n >> 7; p.push(n ? b | 128 : b); } while (n); return new Uint8Array([jenis, ...p, ...isi]); }

  // Satu sambungan MQTT 3.1.1 yang menyambung ulang sendiri.
  function Sambung(url, topik, terima, siap) {
    let ws, tutup = false, jadi = false, sisa = new Uint8Array(0), detak, ulang, jeda = 1000;
    function mulai() {
      clearTimeout(ulang); clearInterval(detak); jadi = false; sisa = new Uint8Array(0);
      const w = ws = new WebSocket(url, 'mqtt'); w.binaryType = 'arraybuffer';
      const batas = setTimeout(() => { if (!jadi) w.close(); }, 9000);
      w.onopen = () => w.send(paket(0x10, [...teks('MQTT'), 4, 2, 0, 40, ...teks('k' + acakTeks(16, HURUF))]));
      w.onmessage = e => {
        if (w !== ws) return;
        const b = new Uint8Array(sisa.length + e.data.byteLength); b.set(sisa); b.set(new Uint8Array(e.data), sisa.length); sisa = b;
        for (;;) {
          let n = 0, i = 1, k = 1, c; if (sisa.length < 2) return;
          do { if (i >= sisa.length) return; c = sisa[i++]; n += (c & 127) * k; k *= 128; } while (c & 128 && i < 5);
          if (n > 20000) { w.close(); return; }
          if (sisa.length < i + n) return;
          const j = sisa[0] >> 4, isi = sisa.subarray(i, i + n); sisa = sisa.slice(i + n);
          if (j === 2) { if (isi[1]) { w.close(); return; } w.send(paket(0x82, [0, 1, ...teks(topik), 0])); }
          else if (j === 9) { jadi = true; jeda = 1000; clearTimeout(batas); detak = setInterval(() => { if (w.readyState === 1) w.send(paket(0xC0, [])); }, 25000); siap(); }
          else if (j === 3) { let m; try { m = JSON.parse(dec.decode(isi.subarray(2 + (isi[0] << 8 | isi[1])))); } catch { continue; } if (m && typeof m === 'object') terima(m); }
        }
      };
      w.onclose = () => { clearTimeout(batas); if (w !== ws) return; clearInterval(detak); jadi = false; if (!tutup) { ulang = setTimeout(mulai, jeda); jeda = Math.min(8000, jeda * 1.6); } };
      w.onerror = () => {};
    }
    mulai();
    return { kirim(t, s) { if (jadi && ws.readyState === 1) ws.send(paket(0x30, [...teks(t), ...enc.encode(s)])); }, siap: () => jadi, segar() { if (!jadi || ws.readyState !== 1) { const l = ws; ws = null; try { l.close(); } catch {} mulai(); } }, tutup() { tutup = true; clearTimeout(ulang); clearInterval(detak); try { ws.close(); } catch {} } };
  }

  // peran 0 = pembuat room, 1 = tamu. on: masuk(), pesan(m), kilat(m), status('nyambung'|'putus'|'penuh'|'server')
  function Ruang(peran, kode, on) {
    kode = kode || acakTeks(4, HURUF);
    const id = acakTeks(10, HURUF), T = p => AWALAN + kode + '/' + p;
    let teman = null, no = 0, sudah = 0, antre = [], simpan = new Map(), dengar = 0, status = '', selesai = false;
    const lapor = s => { if (s !== status) { status = s; on.status(s); } };
    const kirimMentah = m => { const s = JSON.stringify({ ...m, d: id, u: teman }); for (const c of jalur) c.kirim(T(1 - peran), s); };
    function pasang(d) { teman = d; dengar = Date.now(); lapor('nyambung'); on.masuk(); }
    function terima(m) {
      if (selesai || typeof m.d !== 'string' || m.d === id || m.d.length !== 10) return;
      if (!teman) {
        if (peran === 0 && m.k === 'halo') pasang(m.d);
        else if (peran === 1 && m.k === 'ayo' && m.u === id) pasang(m.d);
        else if (peran === 1 && m.k === 'penuh' && m.u === id) { lapor('penuh'); return; }
        else return;
      }
      if (m.d !== teman) { if (peran === 0 && m.k === 'halo') { const s = JSON.stringify({ k: 'penuh', d: id, u: m.d }); for (const c of jalur) c.kirim(T(1), s); } return; }
      if (m.k !== 'halo' && m.u !== id) return;
      dengar = Date.now(); lapor('nyambung');
      if (m.k === 'halo') kirimMentah({ k: 'ayo' });
      else if (m.k === 'ok') antre = antre.filter(a => a.n > m.n);
      else if (m.k === 'cepat') on.kilat(m.i);
      else if (m.k === 'isi' && Number.isInteger(m.n)) { // urut dan tidak dobel
        if (m.n > sudah && m.n < sudah + 50) simpan.set(m.n, m.i);
        while (simpan.has(sudah + 1)) { const i = simpan.get(++sudah); simpan.delete(sudah); if (i && typeof i === 'object') on.pesan(i); }
        kirimMentah({ k: 'ok', n: sudah });
      }
    }
    const jalur = SERVER.map(u => Sambung(u, T(peran), terima, () => { if (peran === 1 && !teman) kirimMentah({ k: 'halo' }); else if (teman) { kirimMentah({ k: 'hidup' }); for (const a of antre) kirimMentah(a); } if (!teman && status !== 'penuh') lapor('menunggu'); }));
    const mulai = Date.now();
    const jam = setInterval(() => {
      if (!teman) {
        if (status === 'penuh') return;
        if (jalur.some(c => c.siap())) { lapor('menunggu'); if (peran === 1) kirimMentah({ k: 'halo' }); } else if (Date.now() - mulai > 10000) lapor('server');
        return;
      }
      kirimMentah({ k: 'hidup' }); for (const a of antre) kirimMentah(a);
      if (Date.now() - dengar > 11000) lapor('putus');
    }, 2500);
    const segar = () => { if (typeof document !== 'undefined' && document.hidden) return; for (const c of jalur) c.segar(); };
    if (typeof document !== 'undefined') { document.addEventListener('visibilitychange', segar); addEventListener('online', segar); }
    return {
      kode, peran, id,
      kirim(i) { const a = { k: "isi", n: ++no, i: JSON.parse(JSON.stringify(i)) }; antre.push(a); if (teman) kirimMentah(a); },
      kilat(i) { if (teman) kirimMentah({ k: 'cepat', i }); },
      keluar() { if (selesai) return; if (teman) kirimMentah({ k: 'cepat', i: { t: 'keluar' } }); selesai = true; clearInterval(jam); if (typeof document !== 'undefined') { document.removeEventListener('visibilitychange', segar); removeEventListener('online', segar); } setTimeout(() => jalur.forEach(c => c.tutup()), 400); },
      _jalur: jalur
    };
  }
  const O = { Ruang, HURUF };
  if (typeof module !== 'undefined') module.exports = O; else root.O = O;
})(this);
