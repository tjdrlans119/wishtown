alter table public.wishes add column ritual_stage smallint not null default 0 check(ritual_stage between 0 and 7);
alter table public.wish_prayers add column required_seconds smallint not null default 8 check(required_seconds between 8 and 56 and required_seconds%8=0);
alter table public.support_rituals add column required_seconds smallint not null default 8 check(required_seconds between 8 and 56 and required_seconds%8=0);
update public.wish_prayers set cancelled=true where completed is null and not cancelled;
update public.support_rituals set cancelled=true where completed is null and not cancelled;

create or replace function public.start_prayer(target uuid) returns text language plpgsql security definer set search_path='' as $$
declare result uuid; stage integer; seconds integer;
begin
 perform 1 from public.users where id=auth.uid() and accepted_terms_at is not null for update;
 if not found then return 'unavailable'; end if;
 select ritual_stage into stage from public.wishes
 where id=target and owner_id=auth.uid() and expires_at>clock_timestamp();
 if not found then return 'unavailable'; end if;
 if stage>=7 then return 'max'; end if;
 if (select count(*) from public.wish_prayers where player=auth.uid() and completed_day=(clock_timestamp() at time zone 'Asia/Seoul')::date)>=3 then return 'limit'; end if;
 update public.wish_prayers set cancelled=true where player=auth.uid() and not cancelled and completed is null;
 seconds:=(stage+1)*8;
 insert into public.wish_prayers(player,wish,required_seconds) values(auth.uid(),target,seconds) returning id into result;
 return result::text||':'||seconds::text;
end $$;

create or replace function public.finish_prayer(attempt uuid) returns text language plpgsql security definer set search_path='' as $$
declare prayer public.wish_prayers; instant timestamptz; today date;
begin
 perform 1 from public.users where id=auth.uid() for update;
 select * into prayer from public.wish_prayers where id=attempt and player=auth.uid() for update;
 if not found or prayer.cancelled then return 'unavailable'; end if;
 if prayer.completed is not null then return 'completed'; end if;
 instant:=clock_timestamp();
 if instant<prayer.started+make_interval(secs=>prayer.required_seconds) then return 'early'; end if;
 if instant>prayer.started+make_interval(secs=>prayer.required_seconds+45) then return 'unavailable'; end if;
 today:=(instant at time zone 'Asia/Seoul')::date;
 if (select count(*) from public.wish_prayers where player=auth.uid() and completed_day=today)>=3 then return 'limit'; end if;
 update public.wishes set ritual_stage=ritual_stage+1
 where id=prayer.wish and owner_id=auth.uid() and ritual_stage=prayer.required_seconds/8-1 and expires_at>instant;
 if not found then return 'unavailable'; end if;
 update public.wish_prayers set completed=instant,completed_day=today where id=attempt;
 update public.users set points=points+1 where id=auth.uid();
 return 'completed';
end $$;

create or replace function public.start_support(target uuid) returns text language plpgsql security definer set search_path='' as $$
declare result uuid; seconds integer;
begin
 perform 1 from public.users where id=auth.uid() and accepted_terms_at is not null for update;
 if not found then return 'unavailable'; end if;
 select least(7,w.ritual_stage+1)*8 into seconds from public.wishes w
 where w.id=target and w.owner_id<>auth.uid() and public.has_wish_access(w);
 if not found then return 'unavailable'; end if;
 if exists(select 1 from public.wish_cheers c where c.wish_id=target and c.owner_id=auth.uid() and c.stamp is null) then return 'already'; end if;
 update public.support_rituals set cancelled=true where player=auth.uid() and not cancelled and completed is null;
 insert into public.support_rituals(player,wish,required_seconds) values(auth.uid(),target,seconds) returning id into result;
 return result::text||':'||seconds::text;
end $$;

create or replace function public.finish_support(attempt uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare ritual public.support_rituals; result uuid; instant timestamptz;
begin
 perform 1 from public.users where id=auth.uid() for update;
 select * into ritual from public.support_rituals where id=attempt and player=auth.uid() for update;
 if not found or ritual.cancelled then return '{"status":"unavailable"}'; end if;
 if ritual.completed is not null then return '{"status":"completed"}'; end if;
 if not exists(select 1 from public.wishes w where w.id=ritual.wish and w.owner_id<>auth.uid() and public.has_wish_access(w)) then
  return '{"status":"unavailable"}';
 end if;
 instant:=clock_timestamp();
 if instant<ritual.started+make_interval(secs=>ritual.required_seconds) then return '{"status":"early"}'; end if;
 if instant>ritual.started+make_interval(secs=>ritual.required_seconds+45) then return '{"status":"unavailable"}'; end if;
 update public.support_rituals set completed=instant where id=attempt;
 insert into public.wish_cheers(wish_id,owner_id) values(ritual.wish,auth.uid())
 on conflict(wish_id,owner_id) where stamp is null do nothing returning id into result;
 return jsonb_build_object('status','completed','cheer',result);
end $$;
