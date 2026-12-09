update public.wishes set achieved_at=coalesce(achieved_at,now()),ritual_stage=3
where achieved_at is not null or ritual_stage>=3;
alter table public.wishes drop constraint wishes_ritual_stage_check,
  add check(ritual_stage between 0 and 3);
update public.wish_prayers set cancelled=true where completed is null and required_seconds>24;
update public.support_rituals set cancelled=true where completed is null and required_seconds>24;
drop function public.fulfill_wish(uuid);
create or replace function public.start_prayer(target uuid) returns text language plpgsql security definer set search_path='' as $$
declare result uuid; stage integer; seconds integer;
begin
 perform 1 from public.users where id=auth.uid() and accepted_terms_at is not null for update;
 if not found then return 'unavailable'; end if;
 select ritual_stage into stage from public.wishes
 where id=target and owner_id=auth.uid() and expires_at>clock_timestamp();
 if not found then return 'unavailable'; end if;
 if stage>=3 then return 'max'; end if;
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
 update public.wishes set ritual_stage=ritual_stage+1, achieved_at=case when ritual_stage=2 then instant else achieved_at end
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
 select least(3,w.ritual_stage+1)*8 into seconds from public.wishes w
 where w.id=target and w.owner_id<>auth.uid() and public.has_wish_access(w);
 if not found then return 'unavailable'; end if;
 if exists(select 1 from public.wish_cheers c where c.wish_id=target and c.owner_id=auth.uid() and c.stamp is null) then return 'already'; end if;
 update public.support_rituals set cancelled=true where player=auth.uid() and not cancelled and completed is null;
 insert into public.support_rituals(player,wish,required_seconds) values(auth.uid(),target,seconds) returning id into result;
 return result::text||':'||seconds::text;
end $$;

create or replace function public.landmark_progress_counts()
returns table(code text,total bigint,completed bigint)
language sql stable security definer set search_path='' as $$
 select w.code,count(*),count(*) filter(where w.ritual_stage=3)
 from public.wishes w
 where w.visibility='public' and w.expires_at>now() and w.moderated_at is null
 and not public.is_blocked(w.owner_id)
 group by w.code
$$;
revoke execute on function public.landmark_progress_counts() from public;
grant execute on function public.landmark_progress_counts() to anon,authenticated;
