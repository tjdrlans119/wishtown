create table public.world_bans (
  player uuid primary key references public.users on delete cascade,
  banned_at timestamptz not null default now()
);
alter table public.world_bans enable row level security;
revoke all on public.world_bans from public,anon,authenticated;

create function public.prevent_banned_world_entry() returns trigger language plpgsql
security definer set search_path='' as $$
begin
  if exists(select 1 from public.world_bans where player=new.player) then
    raise sqlstate 'PT403' using message='world_banned';
  end if;
  return new;
end $$;
create trigger prevent_banned_world_entry before insert or update on public.world_walkers
for each row execute function public.prevent_banned_world_entry();

create function public.operator_players() returns jsonb language sql stable
security definer set search_path='' as $$
  select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb)
  from (select w.player, w.name, w.room from public.world_walkers w
  where w.seen > now()-interval '8 seconds' and not exists(select 1 from public.world_bans b where b.player=w.player)) p
$$;

create function public.operator_ban(target uuid) returns void language plpgsql
security definer set search_path='' as $$
begin
  insert into public.world_bans(player) values(target) on conflict do nothing;
  delete from public.world_walkers where player=target;
end $$;
revoke all on function public.operator_players(),public.operator_ban(uuid),public.prevent_banned_world_entry() from public,anon,authenticated;
grant execute on function public.operator_players(),public.operator_ban(uuid) to service_role;
