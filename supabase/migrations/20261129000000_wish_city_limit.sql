create function public.enforce_wish_city_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.owner_id = old.owner_id and new.code = old.code then
    return new;
  end if;
  if tg_op = 'INSERT' and exists (select 1 from public.wishes where id=new.id and owner_id=new.owner_id) then return new; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.owner_id::text || '/' || new.code, 0));
  if (select count(*) from public.wishes where owner_id = new.owner_id and code = new.code and id <> new.id) >= 3 then
    raise exception 'city_wish_limit';
  end if;
  return new;
end;
$$;
revoke all on function public.enforce_wish_city_limit() from public;
create trigger wish_city_limit before insert or update of owner_id, code on public.wishes
for each row execute function public.enforce_wish_city_limit();

create policy world_moments_read on realtime.messages for select to authenticated
using (extension = 'broadcast' and realtime.topic() like 'world-moments:%');

create table public.world_heart_cooldowns (
  player uuid primary key references public.users on delete cascade,
  sent_at timestamptz not null
);
alter table public.world_heart_cooldowns enable row level security;
revoke all on public.world_heart_cooldowns from anon, authenticated;

create function public.send_world_heart(event_id uuid, phrase integer) returns void
language plpgsql security definer set search_path = '' as $$
declare actor public.world_walkers;
begin
  if event_id is null or phrase is null or phrase not between 0 and 99 then return; end if;
  select * into actor from public.world_walkers where player=auth.uid() and seen > now() - interval '8 seconds';
  if not found then return; end if;
  insert into public.world_heart_cooldowns values(actor.player, now())
    on conflict(player) do update set sent_at=excluded.sent_at
    where public.world_heart_cooldowns.sent_at <= now() - interval '3 seconds';
  if not found then return; end if;
  perform realtime.send(jsonb_build_object('player', actor.player, 'name', actor.name,
      'event', jsonb_build_object('id',event_id,'kind','heart','phrase',phrase)),
      'moment','world-moments:'||actor.room,true);
end;
$$;
revoke all on function public.send_world_heart(uuid, integer) from public;
grant execute on function public.send_world_heart(uuid, integer) to authenticated;

create function public.send_world_wish_completion() returns trigger
language plpgsql security definer set search_path = '' as $$
declare actor public.world_walkers;
begin
  select * into actor from public.world_walkers where player=new.owner_id and room=new.code and seen > now() - interval '8 seconds';
  if found then
    perform realtime.send(jsonb_build_object('player',actor.player,'name',actor.name,
      'event',jsonb_build_object('id',new.id,'kind','wish','phrase',0)),
      'moment','world-moments:'||actor.room,true);
  end if;
  return new;
end;
$$;
revoke all on function public.send_world_wish_completion() from public;
create trigger broadcast_world_wish_completion after update of ritual_stage on public.wishes
for each row when (old.ritual_stage < 3 and new.ritual_stage = 3)
execute function public.send_world_wish_completion();
