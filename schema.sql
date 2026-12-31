create table petugas (user_id uuid primary key references auth.users on delete cascade);
alter table petugas enable row level security;
create policy "cek diri" on petugas for select to authenticated using (user_id = auth.uid());

create table laporan (
  id bigint generated always as identity primary key,
  dibuat timestamptz not null default now(),
  jenis text not null check (jenis in ('Banjir','Gempa','Longsor','Kebakaran','Angin kencang','Lainnya')),
  nama text not null check (length(nama) between 1 and 80),
  hp text not null check (length(hp) between 8 and 20),
  alamat text not null check (length(alamat) <= 300),
  koordinat text check (koordinat ~ '^-?[0-9.]+,-?[0-9.]+$'),
  ket text not null check (length(ket) between 1 and 1000),
  foto text check (length(foto) < 400000 and foto ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$'),
  status text not null default 'Menunggu' check (status in ('Menunggu','Diverifikasi','Ditangani','Selesai','Ditolak'))
);
alter table laporan enable row level security;
revoke update on laporan from anon, authenticated;
grant update (status) on laporan to authenticated;

create policy "kirim" on laporan for insert to anon, authenticated with check (status = 'Menunggu');
create policy "petugas baca" on laporan for select to authenticated
  using (exists (select 1 from petugas where user_id = auth.uid()));
create policy "petugas ubah" on laporan for update to authenticated
  using (exists (select 1 from petugas where user_id = auth.uid()));

-- Data publik: hanya yang sudah diverifikasi, tanpa nama dan nomor HP
create view laporan_publik as
  select id, dibuat, jenis, alamat, koordinat, ket, foto, status from laporan
  where status in ('Diverifikasi','Ditangani','Selesai');
revoke all on laporan_publik from anon, authenticated;
grant select on laporan_publik to anon, authenticated;
