alter table public.wishes add column placement_x real, add column placement_y real;
alter table public.wishes add constraint wish_placement_coordinates check (
  (placement_x is null and placement_y is null)
  or (placement_x is not null and placement_y is not null
    and placement_x between 0.045 and 0.955 and placement_y between 0.24 and 0.93
    and (placement_x-0.55)^2+(placement_y-0.39)^2 >= 0.045^2
    and ((placement_x-0.5)*45)^2+((placement_y-0.55)*58+11.1)^2 >= 4.5^2
    and (code<>'KR' or not (
      (abs((placement_x-0.5)*45-8.8)<2.23 and abs((placement_y-0.55)*58-2.7)<1.83)
      or (abs((placement_x-0.5)*45+8.3)<1.55 and abs((placement_y-0.55)*58)<1.34)
      or (abs((placement_x-0.5)*45+8.9)<1.36 and abs((placement_y-0.55)*58-7.9)<0.55)
      or (abs((placement_x-0.5)*45+7.6)<0.52 and abs((placement_y-0.55)*58+6.2)<0.52)
      or (abs((placement_x-0.5)*45-5)<0.8 and abs((placement_y-0.55)*58+7.3)<0.8)
    ))
  )
);
grant insert(placement_x,placement_y), update(placement_x,placement_y) on public.wishes to authenticated;
