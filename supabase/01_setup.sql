-- Paraf QR V4 | Jalankan sebagai pemilik proyek di SQL Editor Supabase.
-- Dapat dijalankan ulang. Hanya menyentuh objek milik Paraf.
begin;
create schema if not exists paraf_private;
revoke all on schema paraf_private from public, anon, authenticated;
grant usage on schema paraf_private to anon, authenticated;
grant usage on schema public to anon, authenticated;

create table if not exists paraf_private.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default clock_timestamp()
);
create table if not exists paraf_private.records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  request_id uuid not null,
  signer text not null check (char_length(signer) between 1 and 80),
  document_name text not null default '' check (char_length(document_name) <= 120),
  zone text not null check (zone in ('WIB','WITA','WIT')),
  style text not null check (style in ('paraf','plain','klasik','surat','stempel','lpka')),
  issued_at timestamptz not null default clock_timestamp(),
  revoked_at timestamptz,
  unique(owner_id,request_id)
);
create index if not exists paraf_history_idx
  on paraf_private.records (owner_id, issued_at desc, id desc);
alter table paraf_private.admins enable row level security;
alter table paraf_private.records enable row level security;
-- Tidak ada kebijakan akses langsung untuk peran web.
revoke all on table paraf_private.admins, paraf_private.records from public, anon, authenticated;

create or replace function paraf_private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from paraf_private.admins where user_id = auth.uid());
$$;
create or replace function paraf_private.present(r paraf_private.records) returns jsonb
language sql immutable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'id',replace(r.id::text,'-',''), 'name',r.signer, 'doc',r.document_name,
    'zone',r.zone, 'style',r.style,
    'at',floor(extract(epoch from r.issued_at)*1000)::bigint,
    'revoked',floor(extract(epoch from r.revoked_at)*1000)::bigint);
$$;

create or replace function paraf_private.issue(
  p_name text, p_doc text, p_zone text, p_style text, p_request uuid
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  rec paraf_private.records;
  n text := btrim(regexp_replace(p_name, '[[:space:]]+', ' ', 'g'));
  d text := btrim(regexp_replace(coalesce(p_doc,''), '[[:space:]]+', ' ', 'g'));
begin
  if not paraf_private.is_admin() then
    raise exception 'admin_required' using errcode='42501';
  end if;
  if p_request is null or n is null or char_length(n) not between 1 and 80 or char_length(d)>120
    or p_zone is null or p_zone not in ('WIB','WITA','WIT')
    or p_style is null or p_style not in ('paraf','plain','klasik','surat','stempel','lpka')
    or (n||d) ~ U&'[[:cntrl:]\200B\200E\200F\202A-\202E\2066-\2069\FEFF]' then
    raise exception 'invalid_input' using errcode='22023';
  end if;
  insert into paraf_private.records(owner_id,request_id,signer,document_name,zone,style)
    values(uid,p_request,n,d,p_zone,p_style)
    on conflict(owner_id,request_id) do nothing returning * into rec;
  if not found then
    select * into strict rec from paraf_private.records where owner_id=uid and request_id=p_request;
    if (rec.signer,rec.document_name,rec.zone,rec.style) is distinct from (n,d,p_zone,p_style) then
      raise exception 'request_conflict' using errcode='22023';
    end if;
  end if;
  if rec.revoked_at is not null then raise exception 'already_revoked' using errcode='22023'; end if;
  return paraf_private.present(rec);
end;
$$;

create or replace function paraf_private.history(p_offset integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare items jsonb;
begin
  if not paraf_private.is_admin() then raise exception 'admin_required' using errcode='42501'; end if;
  select coalesce(jsonb_agg(q.item order by q.issued_at desc,q.id desc),'[]'::jsonb)
    into items from (
      select paraf_private.present(r) as item, r.issued_at,r.id
        from paraf_private.records r where owner_id=auth.uid()
        order by r.issued_at desc,r.id desc limit 21 offset greatest(0,p_offset)
    ) q;
  return jsonb_build_object('rows',items - 20,'more',jsonb_array_length(items)>20);
end;
$$;

create or replace function paraf_private.cancel(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not paraf_private.is_admin() then raise exception 'admin_required' using errcode='42501'; end if;
  update paraf_private.records set revoked_at=coalesce(revoked_at,clock_timestamp())
    where id=p_id and owner_id=auth.uid();
  return found;
end;
$$;

-- Pemeriksaan satu ID. Data publik tidak memuat email atau ID admin.
create or replace function paraf_private.lookup(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare rec paraf_private.records;
begin
  select * into rec from paraf_private.records where id=p_id;
  if not found then return jsonb_build_object('status','missing'); end if;
  if rec.revoked_at is not null then
    return jsonb_build_object('status','revoked','zone',rec.zone,
      'revoked',floor(extract(epoch from rec.revoked_at)*1000)::bigint);
  end if;
  return paraf_private.present(rec) || jsonb_build_object('status','active');
end;
$$;

-- RPC pada skema public meneruskan peran pemanggil. Hak khusus ada di skema privat.
create or replace function public.paraf_status() returns jsonb
language sql security invoker set search_path = '' as $$
  select jsonb_build_object('version',4,'now',floor(extract(epoch from clock_timestamp())*1000)::bigint);
$$;
create or replace function public.paraf_verify(p_id uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select paraf_private.lookup(p_id);
$$;
create or replace function public.paraf_is_admin() returns boolean
language sql stable security invoker set search_path = '' as $$
  select paraf_private.is_admin();
$$;
create or replace function public.paraf_create(p_name text, p_doc text, p_zone text, p_style text, p_request uuid)
returns jsonb language sql security invoker set search_path = '' as $$
  select paraf_private.issue(p_name,p_doc,p_zone,p_style,p_request);
$$;
create or replace function public.paraf_history(p_offset integer default 0) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select paraf_private.history(p_offset);
$$;
create or replace function public.paraf_revoke(p_id uuid) returns boolean
language sql security invoker set search_path = '' as $$
  select paraf_private.cancel(p_id);
$$;

revoke execute on function paraf_private.is_admin(), paraf_private.present(paraf_private.records),
  paraf_private.issue(text,text,text,text,uuid), paraf_private.history(integer),
  paraf_private.cancel(uuid), paraf_private.lookup(uuid), public.paraf_status(),
  public.paraf_verify(uuid), public.paraf_is_admin(), public.paraf_create(text,text,text,text,uuid),
  public.paraf_history(integer),public.paraf_revoke(uuid) from public, anon, authenticated;
grant execute on function paraf_private.lookup(uuid),public.paraf_verify(uuid),public.paraf_status()
  to anon, authenticated;
grant execute on function paraf_private.is_admin(), paraf_private.issue(text,text,text,text,uuid),
  paraf_private.history(integer), paraf_private.cancel(uuid), public.paraf_is_admin(),
  public.paraf_create(text,text,text,text,uuid),public.paraf_history(integer),public.paraf_revoke(uuid)
  to authenticated;
notify pgrst, 'reload schema';
commit;
