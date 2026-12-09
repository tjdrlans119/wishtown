create function public.operator_queue() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at),'[]'::jsonb) from (
   select * from (
     select 'content' as kind,r.id::text as id,r.reason,r.created_at,
       coalesce(w.title || ' ' || w.memo,c.body,'') as content
     from public.reports r left join public.wishes w on w.id=r.wish_id
     left join public.wish_cheers c on c.id=r.cheer_id where r.status='pending'
     union all
     select 'character', reporter::text || '/' || reported::text,reason,created_at,reported_name
     from public.world_reports where status='pending'
   ) pending order by created_at limit 100
 ) q
$$;
create function public.operator_review(kind text, report_key text, hide_content boolean) returns void
language plpgsql security definer set search_path='' as $$
declare item public.reports;
begin
 if kind='content' then
   select * into strict item from public.reports where id=report_key::uuid and status='pending' for update;
   if hide_content then
     update public.wishes set moderated_at=now() where id=item.wish_id;
     update public.wish_cheers set moderated_at=now() where id=item.cheer_id;
   end if;
   update public.reports set status=case when hide_content then 'actioned' else 'reviewed' end where id=item.id;
 elsif kind='character' and not hide_content then
   update public.world_reports set status='reviewed' where reporter=split_part(report_key,'/',1)::uuid
     and reported=split_part(report_key,'/',2)::uuid and status='pending';
   if not found then raise exception 'report unavailable'; end if;
 else raise exception 'invalid review';
 end if;
end $$;
revoke all on function public.operator_queue(),public.operator_review(text,text,boolean) from public,anon,authenticated;
grant execute on function public.operator_queue(),public.operator_review(text,text,boolean) to service_role;
