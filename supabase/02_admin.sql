-- Buat pengguna di Authentication > Users dahulu. Salin User UID miliknya.
-- Ganti teks DI DALAM tanda petik berikut di SQL Editor, lalu tekan Run.
-- Jangan kirim file yang telah diisi ke repositori.
insert into paraf_private.admins(user_id)
values ('GANTI_DENGAN_UID'::uuid)
on conflict (user_id) do nothing;

select count(*) as jumlah_admin from paraf_private.admins;
