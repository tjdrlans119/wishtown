create table public.world_kicks (
  player uuid primary key references public.users on delete cascade,
  expires_at timestamptz not null
);
alter table public.world_kicks enable row level security;
revoke all on public.world_kicks from public,anon,authenticated;

create or replace function public.prevent_banned_world_entry() returns trigger language plpgsql
security definer set search_path='' as $$
begin
  if exists(select 1 from public.world_bans where player=new.player) then
    raise sqlstate 'PT403' using message='world_banned';
  end if;
  if exists(select 1 from public.world_kicks where player=new.player and expires_at>now()) then
    raise sqlstate 'PT403' using message='world_kicked';
  end if;
  return new;
end $$;

create function public.operator_kick(target uuid) returns void language plpgsql
security definer set search_path='' as $$
begin
  insert into public.world_kicks(player,expires_at)
  values (target,now()+interval '10 seconds')
  on conflict (player) do update set expires_at=excluded.expires_at;
  delete from public.world_walkers where player=target;
end $$;
revoke all on function public.operator_kick(uuid) from public,anon,authenticated;
grant execute on function public.operator_kick(uuid) to service_role;
