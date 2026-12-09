create table public.users (
  id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  accepted_terms_at timestamptz,
  push_token text unique
);
create function public.bootstrap_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin insert into public.users(id) values(new.id) on conflict do nothing; return new; end $$;
create trigger bootstrap_wishlock_user after insert on auth.users for each row execute function public.bootstrap_user();
insert into public.users(id) select id from auth.users on conflict do nothing;

create table public.landmarks (code text primary key, name text not null, country text not null);
insert into public.landmarks values
 ('KR','Namsan Seoul Tower','South Korea'),('JP','Kiyomizu-dera','Japan'),
 ('US','Brooklyn Bridge','United States'),('VN','Hội An Lantern Bridge','Vietnam'),
 ('TH','Wat Arun','Thailand'),('TW','Shifen Railway','Taiwan'),('FR','Pont des Arts','France'),
 ('IT','Trevi Fountain','Italy'),('AU','Sydney Harbour Bridge','Australia'),('CA','Lake Louise','Canada');

create function public.clean_text(value text) returns boolean language sql immutable set search_path = '' as $$
 select translate(normalize(value, NFKC), U&'\200B\200C\200D\FEFF', '') !~* '(씨[[:space:]]*발|개[[:space:]]*새끼|병[[:space:]]*신|くたばれ|去死吧|\m(fuck|shit|puta|merde|vaffanculo)\M)'
$$;
create table public.wishes (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references public.users on delete cascade,
 code text not null references public.landmarks,
 charm boolean not null default true,
 title text not null check (char_length(btrim(title)) between 1 and 40 and public.clean_text(title)),
 memo text not null default '' check (char_length(memo) <= 300 and public.clean_text(memo)),
 category text not null check (category in ('health','success','love','peace','travel')),
 visibility text not null default 'private' check (visibility in ('private','unlisted','public')),
 language text not null check (language in ('ko','en','ja','vi','th','zh-TW','fr','it')),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now() + interval '1 year'),
 achieved_at timestamptz,
 moderated_at timestamptz
);
create table public.wish_notes (
 id uuid primary key default gen_random_uuid(),
 wish_id uuid not null references public.wishes on delete cascade,
 body text not null check (char_length(btrim(body)) between 1 and 300),
 created_at timestamptz not null default now()
);
create table public.wish_cheers (
 id uuid primary key default gen_random_uuid(),
 wish_id uuid not null references public.wishes on delete cascade,
 owner_id uuid not null default auth.uid() references public.users on delete cascade,
 stamp text check (stamp in ('pouch','clover','star')),
 body text not null default '' check (char_length(body)<=120 and public.clean_text(body)),
 created_at timestamptz not null default now(),
 moderated_at timestamptz,
 check (stamp is not null or body='')
);
create unique index wish_one_luck_per_user on public.wish_cheers(wish_id, owner_id) where stamp is null;
create index wishes_channel on public.wishes(code,created_at desc) where visibility='public' and moderated_at is null;
create index wishes_owner on public.wishes(owner_id,created_at desc);
create index wish_notes_wish on public.wish_notes(wish_id);
create index wish_cheers_wish on public.wish_cheers(wish_id,created_at desc);
create index wish_cheers_owner on public.wish_cheers(owner_id);
create table public.user_blocks (
 blocker_id uuid not null default auth.uid() references public.users on delete cascade,
 blocked_id uuid not null references public.users on delete cascade,
 primary key(blocker_id,blocked_id),
 check (blocker_id<>blocked_id)
);
create index user_blocks_reverse on public.user_blocks(blocked_id,blocker_id);
create table public.reports (
 id uuid primary key default gen_random_uuid(),
 reporter_id uuid not null references public.users on delete cascade,
 wish_id uuid references public.wishes on delete cascade,
 cheer_id uuid references public.wish_cheers on delete cascade,
 reason text not null check (reason in ('abuse','spam','hate','other')),
 status text not null default 'pending' check (status in ('pending','reviewed','actioned')),
 created_at timestamptz not null default now(),
 check (num_nonnulls(wish_id,cheer_id)=1)
);
create unique index reports_wish_unique on public.reports(reporter_id,wish_id) where wish_id is not null;
create unique index reports_cheer_unique on public.reports(reporter_id,cheer_id) where cheer_id is not null;
create index reports_queue on public.reports(status,created_at);

alter table public.users enable row level security;
alter table public.landmarks enable row level security;
alter table public.wishes enable row level security;
alter table public.wish_notes enable row level security;
alter table public.wish_cheers enable row level security;
alter table public.user_blocks enable row level security;
alter table public.reports enable row level security;

create function public.is_blocked(target uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.user_blocks where
 (blocker_id=auth.uid() and blocked_id=target) or (blocked_id=auth.uid() and blocker_id=target))
$$;
create function public.terms_accepted() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.users where id=auth.uid() and accepted_terms_at is not null)
$$;
create policy own_profile on public.users for select to authenticated using (id=auth.uid());
create policy update_profile on public.users for update to authenticated using (id=auth.uid()) with check (id=auth.uid());
create policy landmarks_read on public.landmarks for select using (true);
create policy visible_wishes on public.wishes for select using (
 owner_id=auth.uid() or (visibility='public' and expires_at>now() and moderated_at is null and not public.is_blocked(owner_id))
);
create policy insert_wish on public.wishes for insert to authenticated with check (owner_id=auth.uid() and public.terms_accepted());
create policy update_wish on public.wishes for update to authenticated using (owner_id=auth.uid() and expires_at>now() and moderated_at is null)
 with check (owner_id=auth.uid() and public.terms_accepted());
create policy delete_wish on public.wishes for delete to authenticated using (owner_id=auth.uid());
create policy notes_read on public.wish_notes for select to authenticated using (exists(select 1 from public.wishes w where w.id=wish_id and w.owner_id=auth.uid()));
create policy notes_insert on public.wish_notes for insert to authenticated with check (exists(select 1 from public.wishes w where w.id=wish_id and w.owner_id=auth.uid() and w.expires_at>now()));
create policy blocks_read on public.user_blocks for select to authenticated using (blocker_id=auth.uid());
create policy blocks_insert on public.user_blocks for insert to authenticated with check (blocker_id=auth.uid());
create policy reports_read on public.reports for select to authenticated using (reporter_id=auth.uid());

revoke all on public.users, public.landmarks, public.wishes, public.wish_notes, public.wish_cheers, public.user_blocks, public.reports from anon, authenticated;
grant select on public.landmarks,public.wishes to anon,authenticated;
grant select on public.users, public.wish_notes, public.user_blocks, public.reports to authenticated;
grant update(push_token) on public.users to authenticated;
grant insert(id,code,charm,title,memo,category,visibility,language) on public.wishes to authenticated;
grant update(code,charm,title,memo,category,visibility,language) on public.wishes to authenticated;
grant delete on public.wishes to authenticated;
grant insert(wish_id,body) on public.wish_notes to authenticated;
grant insert(blocked_id) on public.user_blocks to authenticated;

create function public.accept_terms() returns void language sql security definer set search_path='' as $$
 update public.users set accepted_terms_at=coalesce(accepted_terms_at,now()) where id=auth.uid()
$$;
create function public.can_read_wish(w public.wishes) returns boolean language sql stable set search_path='' as $$
 select coalesce(w.owner_id=auth.uid(),false) or (w.visibility in ('public','unlisted') and w.expires_at>now() and w.moderated_at is null and not public.is_blocked(w.owner_id))
$$;
create function public.landmark_counts() returns table(code text,total bigint) language sql stable security invoker set search_path='' as $$
 select w.code,count(*) from public.wishes w where w.visibility='public' and w.expires_at>now() and w.moderated_at is null and not public.is_blocked(w.owner_id) group by w.code
$$;
create function public.wish_payload(w public.wishes) returns jsonb language sql stable security invoker set search_path='' as $$
 select to_jsonb(w)-'moderated_at' || jsonb_build_object(
  'luck',(select count(*) from public.wish_cheers c where c.wish_id=w.id and c.stamp is null and not public.is_blocked(c.owner_id)),
  'liked',exists(select 1 from public.wish_cheers c where c.wish_id=w.id and c.stamp is null and c.owner_id=auth.uid()),
  'notes',case when w.owner_id=auth.uid() then coalesce((select jsonb_agg(n order by n.created_at) from public.wish_notes n where n.wish_id=w.id),'[]') else '[]' end
 )
$$;
create function public.get_wish(wish uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select public.wish_payload(w) from public.wishes w where w.id=wish and public.can_read_wish(w)
$$;
create function public.list_wishes(landmark text default null, own boolean default false, skip integer default 0) returns setof jsonb language sql stable security definer set search_path='' as $$
 select public.wish_payload(w) from public.wishes w where
 (own and w.owner_id=auth.uid()) or (not own and w.code=landmark and w.visibility='public' and w.expires_at>now() and w.moderated_at is null and not public.is_blocked(w.owner_id))
 order by w.created_at desc,w.id limit 30 offset greatest(skip,0)
$$;
create function public.list_cheers(wish uuid) returns setof public.wish_cheers language sql stable security definer set search_path='' as $$
 select c.* from public.wish_cheers c join public.wishes w on w.id=c.wish_id
 where w.id=wish and public.can_read_wish(w) and c.stamp is not null and c.moderated_at is null and not public.is_blocked(c.owner_id)
 order by c.created_at desc limit 100
$$;
create function public.send_cheer(wish uuid, token text, message text) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if auth.uid() is null or not public.terms_accepted() or not exists (
 select 1 from public.wishes w where w.id=wish and w.owner_id<>auth.uid() and public.can_read_wish(w)
 ) then raise exception 'Unavailable'; end if;
 insert into public.wish_cheers(wish_id,owner_id,stamp,body)
 values(wish,auth.uid(),token,coalesce(message,'')) on conflict(wish_id,owner_id) where stamp is null do nothing
 returning id into result;
 return result;
end $$;
create function public.remove_luck(wish uuid) returns void language sql security definer set search_path='' as $$
 delete from public.wish_cheers where wish_id=wish and owner_id=auth.uid() and stamp is null
$$;
create function public.fulfill_wish(wish uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 update public.wishes set achieved_at=coalesce(achieved_at,now()) where id=wish and owner_id=auth.uid() and expires_at>now();
 if not found then raise exception 'Unavailable'; end if;
end $$;
create function public.report_content(wish uuid, cheer uuid, why text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or num_nonnulls(wish,cheer)<>1 then raise exception 'Unauthorized'; end if;
 if wish is not null and not exists(select 1 from public.wishes w where w.id=wish and public.can_read_wish(w) and w.owner_id<>auth.uid()) then raise exception 'Unavailable'; end if;
 if cheer is not null and not exists(select 1 from public.wish_cheers c join public.wishes w on w.id=c.wish_id where c.id=cheer and c.stamp is not null and c.moderated_at is null and c.owner_id<>auth.uid() and not public.is_blocked(c.owner_id) and public.can_read_wish(w)) then raise exception 'Unavailable'; end if;
 insert into public.reports(reporter_id,wish_id,cheer_id,reason) values(auth.uid(),wish,cheer,why) on conflict do nothing;
end $$;
revoke execute on function public.bootstrap_user(),public.is_blocked(uuid),public.get_wish(uuid),
 public.list_wishes(text,boolean,integer),public.list_cheers(uuid),public.landmark_counts(),
 public.clean_text(text),public.terms_accepted(),public.accept_terms(),public.can_read_wish(public.wishes),
 public.wish_payload(public.wishes),public.send_cheer(uuid,text,text),public.remove_luck(uuid),
 public.fulfill_wish(uuid),public.report_content(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.is_blocked(uuid),public.get_wish(uuid),public.list_wishes(text,boolean,integer),public.list_cheers(uuid),public.landmark_counts() to anon,authenticated;
grant execute on function public.clean_text(text),public.terms_accepted(),public.accept_terms(),public.send_cheer(uuid,text,text),public.remove_luck(uuid),public.fulfill_wish(uuid),public.report_content(uuid,uuid,text) to authenticated;

create function public.diary_summary() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
   'codes',coalesce(jsonb_agg(distinct w.code),'[]'),
   'total',count(*),
   'fulfilled',count(*) filter(where w.achieved_at is not null),
   'luck',(select count(*) from public.wish_cheers c join public.wishes x on x.id=c.wish_id
    where x.owner_id=auth.uid() and c.stamp is null and not public.is_blocked(c.owner_id))
 )
 from public.wishes w where w.owner_id=auth.uid()
$$;
revoke execute on function public.diary_summary() from public,anon;
grant execute on function public.diary_summary() to authenticated;

create table public.push_deliveries (
 cheer_id uuid primary key references public.wish_cheers on delete cascade,
 created_at timestamptz not null default now()
);
alter table public.push_deliveries enable row level security;
revoke all on public.push_deliveries from anon, authenticated;

create function public.can_subscribe_wish(topic text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.wishes w where topic='wish:'||w.id::text and public.can_read_wish(w))
$$;
revoke execute on function public.can_subscribe_wish(text) from public,anon;
grant execute on function public.can_subscribe_wish(text) to authenticated;
create policy wish_broadcast_read on realtime.messages for select to authenticated
 using (extension='broadcast' and public.can_subscribe_wish(realtime.topic()));
create function public.broadcast_wish_update() returns trigger language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 target:=coalesce(new.wish_id,old.wish_id);
 perform realtime.send('{}'::jsonb,'changed','wish:'||target::text,true);
 return null;
end $$;
revoke execute on function public.broadcast_wish_update() from public,anon,authenticated;
create trigger broadcast_wish_cheer after insert or delete or update on public.wish_cheers
 for each row execute function public.broadcast_wish_update();

create table public.apple_tokens (
 user_id uuid primary key references public.users on delete cascade,
 refresh_token text not null
);
alter table public.apple_tokens enable row level security;
revoke all on public.apple_tokens from anon,authenticated;
grant select,update on public.users to service_role;
grant select on public.wishes,public.wish_cheers,public.user_blocks to service_role;
grant select,insert on public.push_deliveries to service_role;
grant select,insert,update on public.apple_tokens to service_role;
