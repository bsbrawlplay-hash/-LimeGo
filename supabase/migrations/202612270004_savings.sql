-- Savings are part of each private event, separate from paid costs and reimbursements.
begin;
alter function fw.check_event(jsonb,jsonb,jsonb,text,boolean) rename to check_event_without_savings;

create function fw.check_event(prev jsonb,d jsonb,stored jsonb,me text,host boolean)
returns jsonb language plpgsql set search_path='' as $$
declare
  prior jsonb := prev->'savings';
  goal jsonb := d->'savings';
  checked jsonb;
  old_item jsonb;
  item jsonb;
  people jsonb := fw.ids(d->'participants');
  total numeric;
begin
  -- Keep all previous checks, including author rights, memberships and anonymous vote merging.
  checked := fw.check_event_without_savings(prev-'savings',d-'savings',stored-'savings',me,host);
  perform fw.require(not d?'budgetSet' or
    (jsonb_typeof(d->'budgetSet')='boolean' and (d->'budgetSet'='true' or d->'budget'='0')));
  if prior is not null or goal is not null then
    perform fw.require(prev is null or d->'currency'=prev->'currency');
    if prev->>'status'='cancelled' then perform fw.require(prior=goal); end if;
  end if;
  if goal is null then
    if prior is not null then perform fw.require(host and jsonb_array_length(prior->'entries')=0); end if;
    return checked;
  end if;
  perform fw.require(jsonb_typeof(goal)='object'
    and goal-array['title','target','entries','reached']='{}'
    and jsonb_typeof(goal->'title')='string' and length(btrim(goal->>'title')) between 1 and 60
    and jsonb_typeof(goal->'target')='number' and (goal->>'target')~'^[0-9]+$'
    and (goal->>'target')::numeric between 1 and 1000000000000
    and jsonb_typeof(goal->'entries')='array' and jsonb_typeof(goal->'reached')='boolean');
  perform fw.require(host or (prior is not null and prior-array['entries','reached']=goal-array['entries','reached']));
  perform fw.check_items(goal->'entries');
  -- Contributors may add and change their own records. Organizers may record on
  -- behalf of a contributor. Attribution and timestamps stay immutable on edits.
  for old_item,item in select * from fw.delta(prior->'entries',goal->'entries') loop
    if old_item is null then
      perform fw.require(item->>'by'=me and (host or item->>'member'=me));
    else
      perform fw.require((host or old_item->>'member'=me)
        and (item is null or old_item-'amount'=item-'amount'));
    end if;
  end loop;
  for item in select value from jsonb_array_elements(goal->'entries') loop
    perform fw.require(jsonb_typeof(item)='object'
      and item-array['id','by','member','amount','at']='{}'
      and people?(item->>'member') and people?(item->>'by')
      and jsonb_typeof(item->'amount')='number' and (item->>'amount')~'^[0-9]+$'
      and (item->>'amount')::numeric between 1 and 1000000000000
      and jsonb_typeof(item->'at')='number' and (item->>'at')~'^[0-9]+$'
      and (item->>'at')::numeric between 0 and 8640000000000000);
  end loop;
  select coalesce(sum((value->>'amount')::numeric),0) into total from jsonb_array_elements(goal->'entries');
  perform fw.require(total<=1000000000000 and
    (goal->>'reached')::boolean=(coalesce((prior->>'reached')::boolean,false) or total >= (goal->>'target')::numeric));
  return jsonb_set(checked,'{savings}',goal);
end $$;
revoke all on function fw.check_event(jsonb,jsonb,jsonb,text,boolean),
  fw.check_event_without_savings(jsonb,jsonb,jsonb,text,boolean) from public,anon,authenticated;
commit;
