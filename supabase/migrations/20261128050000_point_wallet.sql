create table public.point_history (
  id bigint generated always as identity primary key,
  owner uuid not null references public.users(id) on delete cascade,
  reason text not null,
  delta integer not null,
  balance integer not null check(balance>=0),
  round_id uuid unique,
  created_at timestamptz not null default clock_timestamp()
);
create index point_history_owner_id on public.point_history(owner,id desc);
alter table public.point_history enable row level security;
revoke all on public.point_history from public,anon,authenticated;
grant select on public.point_history to authenticated;
create policy read_own_points on public.point_history for select to authenticated using(owner=auth.uid());
insert into public.point_history(owner,reason,delta,balance)
select id,'opening',points,points from public.users where points<>0;

create function public.log_point_change() returns trigger
language plpgsql security definer set search_path='' as $$
declare amount integer:=new.points-old.points;
  game text:=nullif(current_setting('wishlock.reward_kind',true),'');
begin
  insert into public.point_history(owner,reason,delta,balance,round_id)
  values(new.id,coalesce(game,case
    when old.accepted_terms_at is null and new.accepted_terms_at is not null then 'welcome'
    when amount=-10 then 'create' when amount=-1 then 'read'
    when amount=1 then 'prayer' else 'adjustment' end),amount,new.points,
    nullif(current_setting('wishlock.reward_round',true),'')::uuid);
  return new;
end $$;
revoke all on function public.log_point_change() from public,anon,authenticated;
create trigger record_points after update of points on public.users for each row
when(old.points<>new.points) execute function public.log_point_change();

create table public.point_game_rounds (
  owner uuid primary key references public.users(id) on delete cascade,
  id uuid unique not null,
  game text not null check(game in ('exercise','maple','math','fish')),
  city text not null references public.landmarks(code),
  started timestamptz not null default clock_timestamp()
);
alter table public.point_game_rounds enable row level security;
revoke all on public.point_game_rounds from public,anon,authenticated;
create function public.begin_point_game(round_key uuid,game_kind text,city_code text) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform 1 from public.users where id=auth.uid() and accepted_terms_at is not null for update;
  if not found then raise exception 'login_required'; end if;
  if exists(select from public.point_history where round_id=round_key) then raise exception 'round_finished'; end if;
  insert into public.point_game_rounds(owner,id,game,city) values(auth.uid(),round_key,game_kind,city_code)
  on conflict(owner) do update set id=excluded.id, game=excluded.game, city=excluded.city, started=clock_timestamp()
  where point_game_rounds.id<>excluded.id;
end $$;
revoke all on function public.begin_point_game(uuid,text,text) from public,anon;
grant execute on function public.begin_point_game(uuid,text,text) to authenticated;

create function public.settle_point_game(account uuid,round_key uuid,game_kind text,city_code text,score integer)
returns void language plpgsql security definer set search_path='' as $$
declare started_at timestamptz;
begin
  perform 1 from public.users where id=account for update;
  if not found then raise exception 'login_required'; end if;
  if exists(select from public.point_history where owner=account and round_id=round_key and reason=game_kind and delta=score) then return; end if;
  select started into started_at from public.point_game_rounds
    where owner=account and id=round_key and game=game_kind and city=city_code;
  if not found or score is null or score<=0 or
    (game_kind='exercise' and (score>240 or clock_timestamp()<started_at+interval '12 seconds')) or
    (game_kind='maple' and (score>30 or clock_timestamp()<started_at+interval '8 seconds')) or
    (game_kind='fish' and (score<>1 or clock_timestamp()<started_at+interval '1 second'))
    then raise exception 'invalid_round'; end if;
  perform set_config('wishlock.reward_kind',game_kind,true),set_config('wishlock.reward_round',round_key::text,true);
  update public.users set points=points+score where id=account;
  perform set_config('wishlock.reward_kind','',true),set_config('wishlock.reward_round','',true);
  delete from public.point_game_rounds where owner=account and id=round_key;
end $$;
revoke all on function public.settle_point_game(uuid,uuid,text,text,integer) from public,anon,authenticated;
grant execute on function public.settle_point_game(uuid,uuid,text,text,integer) to service_role;
