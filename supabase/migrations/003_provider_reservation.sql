-- A row lock serializes quota decisions across Vercel instances and chat requests.
create or replace function public.reserve_openai_request(
  request_key text, daily_limit integer, monthly_limit integer, batch boolean
) returns text language plpgsql security invoker set search_path = '' as $$
declare
  day_key text := to_char(clock_timestamp() at time zone 'Asia/Kuala_Lumpur','YYYY-MM-DD');
  month_key text := left(day_key,7);
  row_key text := 'provider-limits-' || month_key;
  stamp bigint := floor(extract(epoch from clock_timestamp())*1000);
  state jsonb;
  d integer;
  m integer;
begin
  if request_key is null or length(request_key) not between 1 and 128
     or daily_limit is null or monthly_limit is null or batch is null then
    raise exception 'invalid request';
  end if;
  insert into public.app_sessions(id,body,revision)
    values(row_key,'{"daily":{},"monthly":{},"last":{}}'::jsonb,1)
    on conflict(id) do nothing;
  select body into strict state from public.app_sessions where id=row_key for update;
  d:=coalesce((state->'daily'->>day_key)::integer,0);
  m:=coalesce((state->'monthly'->>month_key)::integer,0);
  if d>=daily_limit then return 'daily'; end if;
  if m>=monthly_limit then return 'monthly'; end if;
  if batch and (state->'last') ? request_key then return 'duplicate'; end if;
  if not batch and stamp-coalesce((state->'last'->>request_key)::bigint,0)<5000 then return 'throttle'; end if;
  state:=jsonb_set(state,array['daily',day_key],to_jsonb(d+1));
  state:=jsonb_set(state,array['monthly',month_key],to_jsonb(m+1));
  state:=jsonb_set(state,array['last',request_key],to_jsonb(stamp));
  update public.app_sessions set body=state,revision=revision+1 where id=row_key;
  return 'ok';
end
$$;
revoke execute on function public.reserve_openai_request(text,integer,integer,boolean) from public,anon,authenticated;
grant execute on function public.reserve_openai_request(text,integer,integer,boolean) to service_role;
