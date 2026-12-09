alter table public.users add column points integer not null default 0 check(points>=0);
create table public.wish_unlocks (
 reader uuid references public.users on delete cascade,
 wish uuid references public.wishes on delete cascade,
 primary key(reader,wish)
);
alter table public.wish_unlocks enable row level security;
revoke all on public.wish_unlocks from anon,authenticated;

update public.users u set points=5+5*(select count(*) from public.wishes w where w.owner_id=u.id)
 where accepted_terms_at is not null;
create or replace function public.accept_terms() returns void language sql security definer set search_path='' as $$
 update public.users set accepted_terms_at=now(),points=points+5 where id=auth.uid() and accepted_terms_at is null
$$;
create function public.reward_wish() returns trigger language plpgsql security definer set search_path='' as $$
begin update public.users set points=points+5 where id=new.owner_id; return new; end $$;
revoke execute on function public.reward_wish() from public,anon,authenticated;
create trigger reward_world_wish after insert on public.wishes for each row execute function public.reward_wish();

drop policy visible_wishes on public.wishes;
create policy own_wishes on public.wishes for select using(owner_id=auth.uid());
create or replace function public.landmark_counts() returns table(code text,total bigint)
 language sql stable security definer set search_path='' as $$
 select w.code,count(*) from public.wishes w where w.visibility='public' and w.expires_at>now()
 and w.moderated_at is null and not public.is_blocked(w.owner_id) group by w.code
$$;
create function public.has_wish_access(w public.wishes) returns boolean language sql stable security definer set search_path='' as $$
 select public.can_read_wish(w) and (w.owner_id=auth.uid() or exists(
 select 1 from public.wish_unlocks u where u.reader=auth.uid() and u.wish=w.id))
$$;
create function public.world_wish_payload(w public.wishes) returns jsonb language sql stable set search_path='' as $$
 select case when public.has_wish_access(w) then public.wish_payload(w)||'{"locked":false}'::jsonb
 else (public.wish_payload(w)-'title'-'memo'-'language'-'category'-'notes')||
 jsonb_build_object('title','','memo','','language','','category','peace','notes','[]'::jsonb,'locked',true)
 end
$$;
create or replace function public.get_wish(wish uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select public.world_wish_payload(w) from public.wishes w where w.id=wish and public.can_read_wish(w)
$$;
create or replace function public.list_wishes(landmark text default null,own boolean default false,skip integer default 0)
 returns setof jsonb language sql stable security definer set search_path='' as $$
 select public.world_wish_payload(w) from public.wishes w where
 (own and w.owner_id=auth.uid() and (landmark is null or w.code=landmark)) or (not own and w.code=landmark and w.visibility='public'
 and w.expires_at>now() and w.moderated_at is null and not public.is_blocked(w.owner_id))
 order by w.created_at desc,w.id limit 30 offset greatest(skip,0)
$$;
create function public.open_wish(wish uuid) returns text language plpgsql security definer set search_path='' as $$
declare w public.wishes; balance integer;
begin
 if auth.uid() is null then return 'signin'; end if;
 select * into w from public.wishes x where x.id=wish and public.can_read_wish(x) for share;
 if not found then return 'unavailable'; end if;
 if w.owner_id=auth.uid() then return 'opened'; end if;
 select points into balance from public.users where id=auth.uid() for update;
 if not found then return 'signin'; end if;
 -- Recheck after acquiring the account lock. Retries and simultaneous opens charge at most once.
 if exists(select 1 from public.wish_unlocks u where u.reader=auth.uid() and u.wish=w.id) then return 'opened'; end if;
 if balance<1 then return 'insufficient'; end if;
 insert into public.wish_unlocks values(auth.uid(),w.id);
 update public.users set points=points-1 where id=auth.uid();
 return 'opened';
end $$;
create or replace function public.send_cheer(wish uuid,token text,message text) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if token is not null or coalesce(message,'')<>'' or not public.terms_accepted() or not exists(
 select 1 from public.wishes w where w.id=wish and w.owner_id<>auth.uid() and public.has_wish_access(w)
 ) then raise exception 'Unavailable'; end if;
 insert into public.wish_cheers(wish_id,owner_id) values(wish,auth.uid())
 on conflict(wish_id,owner_id) where stamp is null do nothing returning id into result;
 return result;
end $$;
revoke execute on function public.list_cheers(uuid) from public,anon,authenticated;
revoke execute on function public.has_wish_access(public.wishes),public.world_wish_payload(public.wishes),public.open_wish(uuid)
 from public,anon,authenticated;
grant execute on function public.open_wish(uuid) to authenticated;

create table public.world_walkers (
 player uuid primary key references public.users on delete cascade,
 room text not null check(room in ('HALL','KR','JP','US','VN','TH','TW','FR','IT','AU','CA')),
 name text not null check(name ~ '^[[:alnum:]가-힣]{1,6}$' and public.clean_text(name)),
 animal text not null check(animal in ('fox','rabbit','cat')),
 accessory text not null check(accessory in ('leaf','ribbon','none')),
 charm boolean not null,
 x real not null check(x between 0 and 1), y real not null check(y between 0 and 1),
 seen timestamptz not null default now()
);
create index world_walkers_room_seen on public.world_walkers(room,seen desc);
alter table public.world_walkers enable row level security;
revoke all on public.world_walkers from anon,authenticated;
create function public.walk_world(p_room text,p_name text,p_animal text,p_accessory text,p_charm boolean,p_x real,p_y real)
 returns void language sql security definer set search_path='' as $$
 insert into public.world_walkers(player,room,name,animal,accessory,charm,x,y)
 select auth.uid(),p_room,p_name,p_animal,p_accessory,p_charm,p_x,p_y where public.terms_accepted()
 on conflict(player) do update set room=excluded.room,name=excluded.name,animal=excluded.animal,
 accessory=excluded.accessory,charm=excluded.charm,x=excluded.x,y=excluded.y,seen=now()
$$;
create function public.world_neighbors(p_room text) returns setof public.world_walkers language sql stable security definer set search_path='' as $$
 select w.* from public.world_walkers w where w.room=p_room and w.seen>now()-interval '8 seconds'
 and w.player is distinct from auth.uid() and not public.is_blocked(w.player) order by seen desc limit 30
$$;
revoke execute on function public.walk_world(text,text,text,text,boolean,real,real),public.world_neighbors(text) from public,anon,authenticated;
grant execute on function public.walk_world(text,text,text,text,boolean,real,real) to authenticated;
grant execute on function public.world_neighbors(text) to anon,authenticated;

create table public.wish_prayers (
 id uuid primary key default gen_random_uuid(),
 player uuid not null references public.users on delete cascade,
 wish uuid references public.wishes on delete set null,
 started timestamptz not null default clock_timestamp(),
 completed timestamptz,
 completed_day date,
 cancelled boolean not null default false
);
create index wish_prayers_daily on public.wish_prayers(player,completed_day) where completed_day is not null;
create unique index wish_prayers_active on public.wish_prayers(player) where not cancelled and completed is null;
alter table public.wish_prayers enable row level security;
revoke all on public.wish_prayers from anon,authenticated;
create function public.start_prayer(target uuid) returns text language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 perform 1 from public.users where id=auth.uid() and accepted_terms_at is not null for update;
 if not found or not exists(select 1 from public.wishes w where w.id=target and w.owner_id=auth.uid() and w.expires_at>now()) then return 'unavailable'; end if;
 if (select count(*) from public.wish_prayers where player=auth.uid() and completed_day=(clock_timestamp() at time zone 'Asia/Seoul')::date)>=3 then return 'limit'; end if;
 update public.wish_prayers set cancelled=true where player=auth.uid() and not cancelled and completed is null;
 insert into public.wish_prayers(player,wish) values(auth.uid(),target) returning id into result;
 return result::text;
end $$;
create function public.finish_prayer(attempt uuid) returns text language plpgsql security definer set search_path='' as $$
declare prayer public.wish_prayers; instant timestamptz; today date;
begin
 perform 1 from public.users where id=auth.uid() for update;
 select * into prayer from public.wish_prayers where id=attempt and player=auth.uid() for update;
 if not found or prayer.cancelled then return 'unavailable'; end if;
 if prayer.completed is not null then return 'completed'; end if;
 if not exists(select 1 from public.wishes w where w.id=prayer.wish and w.owner_id=auth.uid() and w.expires_at>now()) then return 'unavailable'; end if;
 instant:=clock_timestamp();
 if instant<prayer.started+interval '10 seconds' then return 'early'; end if;
 if instant>prayer.started+interval '45 seconds' then return 'unavailable'; end if;
 today:=(instant at time zone 'Asia/Seoul')::date;
 if (select count(*) from public.wish_prayers where player=auth.uid() and completed_day=today)>=3 then return 'limit'; end if;
 update public.wish_prayers set completed=instant,completed_day=today where id=attempt;
 update public.users set points=points+1 where id=auth.uid();
 return 'completed';
end $$;
create function public.cancel_prayer(attempt uuid) returns void language sql security definer set search_path='' as $$
 update public.wish_prayers set cancelled=true where id=attempt and player=auth.uid() and completed is null
$$;
revoke execute on function public.start_prayer(uuid),public.finish_prayer(uuid),public.cancel_prayer(uuid) from public,anon,authenticated;
grant execute on function public.start_prayer(uuid),public.finish_prayer(uuid),public.cancel_prayer(uuid) to authenticated;

create table public.world_reports (
 reporter uuid not null references public.users on delete cascade,
 reported uuid not null references public.users on delete cascade,
 reported_name text not null,
 reason text not null check(reason in ('abuse','spam','hate','other')),
 status text not null default 'pending' check(status in ('pending','reviewed','actioned')),
 created_at timestamptz not null default now(),
 primary key(reporter,reported)
);
alter table public.world_reports enable row level security;
revoke all on public.world_reports from anon,authenticated;
create function public.report_walker(target uuid,why text) returns void language sql security definer set search_path='' as $$
 insert into public.world_reports(reporter,reported,reported_name,reason)
 select auth.uid(),player,name,why from public.world_walkers
 where player=target and auth.uid() is not null and target<>auth.uid() and not public.is_blocked(target)
 on conflict do nothing
$$;
revoke execute on function public.report_walker(uuid,text) from public,anon,authenticated;
grant execute on function public.report_walker(uuid,text) to authenticated;
