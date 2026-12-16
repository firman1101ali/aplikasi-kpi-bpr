-- Aplikasi KPI BPR: struktur database Supabase
-- Jalankan sekali di Supabase: SQL Editor -> New query -> tempel semua -> Run.

create table if not exists public.docs (
  col  text not null,
  id   text not null,
  data jsonb not null default '{}'::jsonb,
  at   text generated always as (data->>'at') stored,
  updated_at timestamptz not null default now(),
  primary key (col, id)
);
create index if not exists docs_col_at on public.docs (col, at desc);
alter table public.docs replica identity full;
grant select, insert, update, delete on public.docs to authenticated;

-- Anggota = akun yang sudah ditautkan ke data karyawan.
-- Selama belum ada satu pun akun yang ditautkan (database baru), akun pertama dianggap anggota
-- agar bisa mengunggah data awal dan menjadi Super Admin.
create or replace function public.kpi_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from docs where col = 'employees' and data->>'uid' = auth.uid()::text)
      or not exists (select 1 from docs where col = 'employees' and coalesce(data->>'uid','') <> '');
$$;

alter table public.docs enable row level security;

drop policy if exists docs_read on public.docs;
create policy docs_read on public.docs for select to authenticated using (
  public.kpi_member()
  or col in ('config','employees','branches','depts','positions')
  or (col in ('linkreq','accounts') and id = auth.uid()::text)
);

drop policy if exists docs_insert on public.docs;
create policy docs_insert on public.docs for insert to authenticated with check (
  public.kpi_member()
  or (col in ('linkreq','accounts') and id = auth.uid()::text)
  or col = 'notif'
);

drop policy if exists docs_update on public.docs;
create policy docs_update on public.docs for update to authenticated using (
  public.kpi_member() or (col in ('linkreq','accounts') and id = auth.uid()::text)
) with check (
  public.kpi_member() or (col in ('linkreq','accounts') and id = auth.uid()::text)
);

drop policy if exists docs_delete on public.docs;
create policy docs_delete on public.docs for delete to authenticated using (public.kpi_member());

-- Perubahan data tampil langsung di semua layar yang terbuka
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;

-- Penyimpanan file bukti pencapaian (privat)
insert into storage.buckets (id, name, public) values ('bukti', 'bukti', false)
  on conflict (id) do nothing;

drop policy if exists bukti_read on storage.objects;
create policy bukti_read on storage.objects for select to authenticated
  using (bucket_id = 'bukti' and public.kpi_member());
drop policy if exists bukti_write on storage.objects;
create policy bukti_write on storage.objects for insert to authenticated
  with check (bucket_id = 'bukti' and public.kpi_member());
