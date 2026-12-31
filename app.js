const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const JENIS = ['Banjir','Gempa','Longsor','Kebakaran','Angin kencang','Lainnya'];
const STATUS = ['Menunggu','Diverifikasi','Ditangani','Selesai','Ditolak'];
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let tab = 'Beranda', koor = null, foto = null;

const kartu = (r, admin) => `<div class="box"><h3>${esc(r.jenis)} (${esc(r.status)})</h3>
<div>${esc(r.alamat)}</div><small>${new Date(r.dibuat).toLocaleString('id-ID')}</small><p>${esc(r.ket)}</p>
${r.koordinat ? `<a target="_blank" rel="noopener" href="https://maps.google.com/?q=${esc(r.koordinat)}">Buka di peta</a><br>` : ''}
${r.foto ? `<img src="${esc(r.foto)}" alt="Foto kejadian">` : ''}
${admin ? `<p>Pelapor: ${esc(r.nama)}, <a href="tel:${esc(r.hp)}">${esc(r.hp)}</a></p><select aria-label="Status" onchange="ubah(${Number(r.id)},this.value)">${STATUS.map(s => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select>` : ''}</div>`;

const daftar = (tabel, admin) => db.from(tabel).select('*').order('dibuat', { ascending: false }).limit(50)
  .then(({ data, error }) => error ? '<p>Gagal memuat data. Periksa koneksi dan config.js.</p>'
    : data.map(r => kartu(r, admin)).join('') || '<p>Belum ada laporan.</p>');

const view = {
  async Beranda() { return '<h2>Kejadian terverifikasi</h2>' + await daftar('laporan_publik'); },
  async Lapor() { return `<h2>Buat laporan</h2><form onsubmit="kirim(event)">
<label>Jenis<select name="jenis">${JENIS.map(j => `<option>${j}</option>`).join('')}</select></label>
<label>Nama<input name="nama" required maxlength="80"></label>
<label>Nomor HP<input name="hp" type="tel" required minlength="8" maxlength="20"></label>
<label>Alamat kejadian<input name="alamat" required maxlength="300"></label>
<button type="button" onclick="gps()">Ambil lokasi GPS</button> <small id="k"></small><br><br>
<label>Keterangan<textarea name="ket" required maxlength="1000"></textarea></label>
<label>Foto<input type="file" accept="image/*" onchange="muat(this)"></label>
<button class="pri">Kirim laporan</button><p id="pesan" role="status"></p></form>`; },
  async Petugas() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return `<h2>Masuk petugas</h2><form onsubmit="masuk(event)"><input name="email" type="email" placeholder="Email" required><input name="password" type="password" placeholder="Kata sandi" required><button class="pri">Masuk</button><p id="pesan" role="alert"></p></form>`;
    return `<h2>Panel petugas</h2><button onclick="keluar()">Keluar</button><br><br>` + await daftar('laporan', true);
  },
  async Darurat() { return '<h2>Kontak darurat</h2><div class="box"><h3><a href="tel:112">112</a></h3>Panggilan darurat</div>'; }
};

async function buka(t) {
  tab = t; koor = foto = null;
  $('n').innerHTML = Object.keys(view).map(k => `<button class="${k === t ? 'on' : ''}" onclick="buka('${k}')">${k}</button>`).join('');
  $('m').innerHTML = '<p>Memuat…</p>';
  const html = await view[t]();
  if (tab === t) $('m').innerHTML = html;
}
function gps() {
  const gagal = () => $('k').textContent = 'GPS tidak tersedia';
  if (!navigator.geolocation) return gagal();
  navigator.geolocation.getCurrentPosition(p => {
    koor = p.coords.latitude.toFixed(5) + ',' + p.coords.longitude.toFixed(5);
    $('k').textContent = koor;
  }, gagal, { timeout: 8000 });
}
function muat(i) {
  const f = i.files[0];
  if (!f) return foto = null;
  const im = new Image();
  im.onload = () => {
    const c = document.createElement('canvas'), s = Math.min(1, 640 / Math.max(im.width, im.height));
    c.width = im.width * s; c.height = im.height * s;
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    foto = c.toDataURL('image/jpeg', .6);
  };
  im.src = URL.createObjectURL(f);
}
async function kirim(e) {
  e.preventDefault();
  const form = e.target, btn = form.querySelector('.pri');
  btn.disabled = true;
  const { error } = await db.from('laporan').insert({ ...Object.fromEntries(new FormData(form)), koordinat: koor, foto });
  btn.disabled = false;
  if (!error) { form.reset(); koor = foto = null; $('k').textContent = ''; }
  $('pesan').textContent = error ? 'Gagal terkirim. Coba lagi atau hubungi 112.' : 'Laporan terkirim, menunggu verifikasi petugas.';
}
async function masuk(e) {
  e.preventDefault();
  const { error } = await db.auth.signInWithPassword(Object.fromEntries(new FormData(e.target)));
  if (error) $('pesan').textContent = 'Email atau kata sandi salah.'; else buka('Petugas');
}
async function keluar() { await db.auth.signOut(); buka('Petugas'); }
async function ubah(id, status) {
  const { error } = await db.from('laporan').update({ status }).eq('id', id);
  if (error) alert('Status gagal disimpan.');
  buka('Petugas');
}
buka('Beranda');
