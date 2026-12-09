create or replace function public.accept_terms() returns void
language sql security definer set search_path='' as $$
  update public.users
  set accepted_terms_at = now(), points = points + 10
  where id = auth.uid() and accepted_terms_at is null
$$;

update public.users u
set points = 10
where u.accepted_terms_at is not null and u.points < 10
  and not exists (select 1 from public.wishes w where w.owner_id = u.id);

create or replace function public.reward_wish() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  update public.users set points = points - 10
  where id = new.owner_id and points >= 10;
  if not found then
    raise exception 'wish_points_required';
  end if;
  return new;
end
$$;

revoke insert(visibility), update(visibility) on public.wishes from authenticated;
