# Lapor Bencana BPBD

1. Buat proyek di supabase.com, buka SQL Editor, jalankan `schema.sql`.
2. Authentication > Users > Add user (email dan kata sandi petugas). Salin User UID.
3. Di SQL Editor: `insert into petugas values ('USER-UID');`
4. Isi `config.js` dengan Project URL dan kunci anon.
5. Unggah folder ini ke GitHub, lalu import di vercel.com (tanpa build command).

Catatan: belum ada anti-spam (CAPTCHA/pembatasan) dan notifikasi. Tambahkan sebelum dipakai publik.
