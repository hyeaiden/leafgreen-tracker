-- Safe to apply after the initial SQL Editor setup or through GitHub deployment.
begin;
create table if not exists public.leafgreen_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  progress jsonb not null,
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now(),
  constraint progress_object check (
    jsonb_typeof(progress) = 'object' and progress->>'version' is not null and progress->>'version' = '2'
    and octet_length(progress::text) <= 2000000
  )
);
alter table public.leafgreen_saves enable row level security;
revoke all on public.leafgreen_saves from anon, authenticated;
grant select, insert, update on public.leafgreen_saves to authenticated;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'leafgreen_saves' and policyname = 'Read own journal') then
    create policy "Read own journal" on public.leafgreen_saves
  for select to authenticated using ((select auth.uid()) = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'leafgreen_saves' and policyname = 'Create own journal') then
    create policy "Create own journal" on public.leafgreen_saves
  for insert to authenticated with check ((select auth.uid()) = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'leafgreen_saves' and policyname = 'Update own journal') then
    create policy "Update own journal" on public.leafgreen_saves
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
  end if;
end;
$$;

-- Compare revisions atomically: another device's newer save is never silently replaced.
create or replace function public.save_leafgreen_progress(p_progress jsonb, p_expected_revision bigint)
returns setof public.leafgreen_saves
language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if p_expected_revision = 0 then
    return query insert into public.leafgreen_saves(user_id, progress)
      values (auth.uid(), p_progress) on conflict (user_id) do nothing returning *;
  else
    return query update public.leafgreen_saves
      set progress = p_progress, revision = revision + 1, updated_at = now()
      where user_id = auth.uid() and revision = p_expected_revision returning *;
  end if;
  if not found then raise exception 'A newer cloud save exists' using errcode = '40001'; end if;
end;
$$;
revoke all on function public.save_leafgreen_progress(jsonb, bigint) from public, anon;
grant execute on function public.save_leafgreen_progress(jsonb, bigint) to authenticated;

commit;
