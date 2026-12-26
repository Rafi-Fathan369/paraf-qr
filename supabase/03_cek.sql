-- Pemeriksaan opsional. Tidak mengubah data. Harapkan versi 4, minimal 1 admin,
-- publik_bisa_periksa = true serta kedua kolom publik_bisa_baca dan publik_bisa_buat = false.
select public.paraf_status()->>'version' as versi,
  (select count(*) from paraf_private.admins) as jumlah_admin,
  has_function_privilege('anon','public.paraf_verify(uuid)','EXECUTE') as publik_bisa_periksa,
  has_table_privilege('anon','paraf_private.records','SELECT') as publik_bisa_baca,
  has_function_privilege('anon','public.paraf_create(text,text,text,text,uuid)','EXECUTE') as publik_bisa_buat;
