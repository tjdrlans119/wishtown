alter table public.landmarks add column city text;
insert into public.landmarks(code,name,country,city) values
 ('KR','남산 서울타워','대한민국','서울'),
 ('BUSAN','광안대교','대한민국','부산'),
 ('DAEGU','83타워','대한민국','대구'),
 ('INCHEON','송도 센트럴파크','대한민국','인천'),
 ('GWANGJU','국립아시아문화전당','대한민국','광주'),
 ('DAEJEON','엑스포다리','대한민국','대전'),
 ('ULSAN','대왕암공원','대한민국','울산'),
 ('SEJONG','국립세종수목원','대한민국','세종'),
 ('SUWON','수원화성','대한민국','수원'),
 ('SEONGNAM','남한산성 유원지','대한민국','성남'),
 ('UIJEONGBU','의정부 부대찌개거리','대한민국','의정부'),
 ('ANYANG','안양예술공원','대한민국','안양'),
 ('BUCHEON','한국만화박물관','대한민국','부천'),
 ('GWANGMYEONG','광명동굴','대한민국','광명'),
 ('PYEONGTAEK','평택호 관광단지','대한민국','평택'),
 ('DONGDUCHEON','소요산','대한민국','동두천'),
 ('ANSAN','대부도 방아머리해변','대한민국','안산'),
 ('GOYANG','일산호수공원','대한민국','고양'),
 ('GWACHEON','국립현대미술관 과천','대한민국','과천'),
 ('GURI','동구릉','대한민국','구리'),
 ('NAMYANGJU','정약용유적지','대한민국','남양주'),
 ('OSAN','독산성','대한민국','오산'),
 ('SIHEUNG','갯골생태공원','대한민국','시흥'),
 ('GUNPO','철쭉동산','대한민국','군포'),
 ('UIWANG','왕송호수','대한민국','의왕'),
 ('HANAM','미사경정공원','대한민국','하남'),
 ('YONGIN','한국민속촌','대한민국','용인'),
 ('PAJU','임진각 평화누리','대한민국','파주'),
 ('ICHEON','이천도자예술마을','대한민국','이천'),
 ('ANSEONG','안성팜랜드','대한민국','안성'),
 ('GIMPO','김포아라뱃길','대한민국','김포'),
 ('HWASEONG','제부도','대한민국','화성'),
 ('GG_GWANGJU','남한산성','대한민국','광주(경기)'),
 ('YANGJU','양주시립장욱진미술관','대한민국','양주'),
 ('POCHEON','포천아트밸리','대한민국','포천'),
 ('YEOJU','신륵사','대한민국','여주'),
 ('CHUNCHEON','소양강 스카이워크','대한민국','춘천'),
 ('WONJU','소금산 출렁다리','대한민국','원주'),
 ('GANGNEUNG','경포대','대한민국','강릉'),
 ('DONGHAE','추암 촛대바위','대한민국','동해'),
 ('TAEBAEK','태백산','대한민국','태백'),
 ('SOKCHO','설악산 권금성','대한민국','속초'),
 ('SAMCHEOK','해신당공원','대한민국','삼척'),
 ('CHEONGJU','청남대','대한민국','청주'),
 ('CHUNGJU','탄금대','대한민국','충주'),
 ('JECHEON','청풍호','대한민국','제천'),
 ('CHEONAN','독립기념관','대한민국','천안'),
 ('GONGJU','공산성','대한민국','공주'),
 ('BOREONG','대천해수욕장','대한민국','보령'),
 ('ASAN','현충사','대한민국','아산'),
 ('SEOSAN','해미읍성','대한민국','서산'),
 ('NONSAN','탑정호 출렁다리','대한민국','논산'),
 ('GYERYONG','계룡 사계고택','대한민국','계룡'),
 ('DANGJIN','삽교호 관광지','대한민국','당진'),
 ('JEONJU','전주 한옥마을','대한민국','전주'),
 ('GUNSAN','군산 근대역사박물관','대한민국','군산'),
 ('IKSAN','미륵사지','대한민국','익산'),
 ('JEONGEUP','내장산','대한민국','정읍'),
 ('NAMWON','광한루원','대한민국','남원'),
 ('GIMJE','벽골제','대한민국','김제'),
 ('MOKPO','목포 해상케이블카','대한민국','목포'),
 ('YEOSU','오동도','대한민국','여수'),
 ('SUNCHEON','순천만국가정원','대한민국','순천'),
 ('NAJU','나주 금성관','대한민국','나주'),
 ('GWANGYANG','광양매화마을','대한민국','광양'),
 ('POHANG','호미곶 상생의 손','대한민국','포항'),
 ('GYEONGJU','첨성대','대한민국','경주'),
 ('GIMCHEON','직지사','대한민국','김천'),
 ('ANDONG','안동 하회마을','대한민국','안동'),
 ('GUMI','금오산','대한민국','구미'),
 ('YEONGJU','부석사','대한민국','영주'),
 ('YEONGCHEON','보현산 천문대','대한민국','영천'),
 ('SANGJU','경천섬','대한민국','상주'),
 ('MUNGYEONG','문경새재','대한민국','문경'),
 ('GYEONGSAN','팔공산 갓바위','대한민국','경산'),
 ('CHANGWON','주남저수지','대한민국','창원'),
 ('JINJU','진주성','대한민국','진주'),
 ('TONGYEONG','동피랑 벽화마을','대한민국','통영'),
 ('SACHEON','사천바다케이블카','대한민국','사천'),
 ('GIMHAE','수로왕릉','대한민국','김해'),
 ('MIRYANG','영남루','대한민국','밀양'),
 ('GEOJE','바람의 언덕','대한민국','거제'),
 ('YANGSAN','통도사','대한민국','양산'),
 ('JEJU','용두암','대한민국','제주'),
 ('SEOGWIPO','성산일출봉','대한민국','서귀포')
on conflict(code) do update set name=excluded.name,country=excluded.country,city=excluded.city;
-- Preserve existing wishes, assigning the retired international channels to the default room.
update public.wishes set code='KR' where code in (select code from public.landmarks where city is null);
delete from public.world_walkers;
delete from public.landmarks where city is null;
alter table public.landmarks alter column city set not null;
alter table public.world_walkers drop constraint world_walkers_room_check;
alter table public.world_walkers add constraint world_walker_city foreign key(room) references public.landmarks(code);
alter table public.wishes alter column language set default 'ko';
alter table public.wishes drop constraint wishes_language_check;
alter table public.wishes add constraint wishes_language_check check(language='ko') not valid;
-- Historic text is preserved, with its retired language metadata normalized.
update public.wishes set language='ko' where language<>'ko';
alter table public.wishes validate constraint wishes_language_check;

create table public.support_rituals (
 id uuid primary key default gen_random_uuid(),
 player uuid not null references public.users on delete cascade,
 wish uuid not null references public.wishes on delete cascade,
 started timestamptz not null default clock_timestamp(),
 completed timestamptz,
 cancelled boolean not null default false
);
alter table public.support_rituals enable row level security;
revoke all on public.support_rituals from anon,authenticated;
create unique index one_active_support on public.support_rituals(player) where not cancelled and completed is null;
create function public.start_support(target uuid) returns text language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 perform 1 from public.users where id=auth.uid() and accepted_terms_at is not null for update;
 if not found or not exists(select 1 from public.wishes w where w.id=target and w.owner_id<>auth.uid() and public.has_wish_access(w)) then
  return 'unavailable';
 end if;
 if exists(select 1 from public.wish_cheers c where c.wish_id=target and c.owner_id=auth.uid() and c.stamp is null) then
  return 'already';
 end if;
 update public.support_rituals set cancelled=true where player=auth.uid() and not cancelled and completed is null;
 insert into public.support_rituals(player,wish) values(auth.uid(),target) returning id into result;
 return result::text;
end $$;

create function public.finish_support(attempt uuid) returns jsonb language plpgsql security definer set search_path='' as $$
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
 if instant<ritual.started+interval '10 seconds' then return '{"status":"early"}'; end if;
 if instant>ritual.started+interval '45 seconds' then return '{"status":"unavailable"}'; end if;
 update public.support_rituals set completed=instant where id=attempt;
 insert into public.wish_cheers(wish_id,owner_id) values(ritual.wish,auth.uid())
 on conflict(wish_id,owner_id) where stamp is null do nothing returning id into result;
 return jsonb_build_object('status','completed','cheer',result);
end $$;
create function public.cancel_support(attempt uuid) returns void language sql security definer set search_path='' as $$
 update public.support_rituals set cancelled=true where id=attempt and player=auth.uid() and completed is null
$$;
revoke execute on function public.send_cheer(uuid,text,text),public.start_support(uuid),public.finish_support(uuid),public.cancel_support(uuid)
 from public,anon,authenticated;
grant execute on function public.start_support(uuid),public.finish_support(uuid),public.cancel_support(uuid) to authenticated;
