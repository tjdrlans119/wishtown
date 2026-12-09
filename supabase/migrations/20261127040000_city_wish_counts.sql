create function public.landmark_progress_counts()
returns table(code text,total bigint,completed bigint)
language sql stable security definer set search_path='' as $$
 select w.code,count(*),count(*) filter(where w.ritual_stage=7)
 from public.wishes w
 where w.visibility='public' and w.expires_at>now() and w.moderated_at is null
 and not public.is_blocked(w.owner_id)
 group by w.code
$$;
revoke execute on function public.landmark_progress_counts() from public;
grant execute on function public.landmark_progress_counts() to anon,authenticated;
