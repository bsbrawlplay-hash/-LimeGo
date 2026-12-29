begin;
-- Explicit, live Circle grants. Leaving a Circle ends sharing immediately.
create or replace function fw.shares(p jsonb,k text,u uuid) returns boolean language sql stable set search_path='' as $$
 select not fw.blocked((p->>'id')::uuid,u) and (
  (fw.friends((p->>'id')::uuid,u) and (p->'privacy'->>k='Friends' or (p->'privacy'->>k='Selected' and p#>'{privacy,selected}' ? u::text)))
  or (p->'privacy'->>k='Circles' and exists(
   select from fw.plans c join fw.memberships a on a.plan=c.id join fw.memberships b on b.plan=c.id
   where c.kind='circles' and p#>'{privacy,circleIds}' ? c.id::text and a.person=(p->>'id')::uuid and b.person=u
    and not a.invited and not b.invited and not fw.blocked(c.owner,u) and not fw.blocked(c.owner,a.person))))
$$;

alter function fw.save_profile(jsonb,uuid) rename to save_profile_base;
create function fw.save_profile(d jsonb,u uuid) returns void language plpgsql set search_path='' as $$
declare prior jsonb; audience uuid[]; original jsonb; ms bigint:=extract(epoch from now())*1000;
begin
 select data into prior from fw.profiles where id=u;
 perform fw.require((not d?'bio' or (jsonb_typeof(d->'bio')='string' and length(d->>'bio')<=150))
  and (d#>'{privacy,circleIds}' is null or jsonb_typeof(d#>'{privacy,circleIds}')='array'));
 if d?'free' and d->'free' is distinct from prior->'free' then
   if d#>>'{free,minutes}' is not null then
    perform fw.require((d#>>'{free,minutes}')::int between 1 and 1440);
    d:=jsonb_set(d,'{free,until}',to_jsonb(ms+60000*(d#>>'{free,minutes}')::int));
   end if;
   perform fw.require((d#>>'{free,until}')::bigint between ms and ms+86400000 and length(d#>>'{free,activity}') between 1 and 140);
 end if;
 original:=d;
 if d#>>'{privacy,availability}'='Circles' then d:=jsonb_set(d,'{privacy,availability}','"Only me"'); end if;
 if d#>>'{privacy,now}'='Circles' then d:=jsonb_set(d,'{privacy,now}','"Only me"'); end if;
 perform fw.save_profile_base(d,u);
 if d is distinct from original then update fw.profiles set data=original where id=u; end if;
 if original#>>'{privacy,availability}'='Circles' or original#>>'{privacy,now}'='Circles' or
 prior#>>'{privacy,availability}'='Circles' or prior#>>'{privacy,now}'='Circles' then
  select array(select distinct b.person from fw.memberships a join fw.memberships b on b.plan=a.plan
   join fw.plans c on c.id=a.plan where c.kind='circles' and a.person=u and not a.invited and not b.invited
   and (prior#>'{privacy,circleIds}'?c.id::text or original#>'{privacy,circleIds}'?c.id::text)) into audience;
  perform fw.ping(audience);
 end if;
end $$;

-- Admins can manage the Circle's description and shared preferences.
-- Membership changes and role assignments remain with the owner.
alter function fw.save_plan(text,jsonb,jsonb,uuid) rename to save_plan_base;
create function fw.save_plan(k text,prev jsonb,d jsonb,u uuid) returns void language plpgsql set search_path='' as $$
declare admin boolean; pid uuid:=coalesce(prev,d)->>'id';
begin
 if k='circles' and d is not null then
  admin:=coalesce(prev->'members'?u::text and prev->'admins'?u::text,false);
  if admin and prev->'members'=d->'members' then
   perform fw.require(prev-array['name','color','preferences']=d-array['name','color','preferences']
     and length(trim(d->>'name')) between 1 and 42 and jsonb_typeof(d->'name')='string'
     and d->>'color' in ('var(--blue)','var(--lemon)','var(--lime)','var(--peach)')
     and jsonb_typeof(d->'preferences')='array' and not exists(select from jsonb_array_elements(d->'preferences') where jsonb_typeof(value)<>'string'));
   update fw.plans set data=d where id=pid and kind=k;
   return;
  end if;
  if d?'admins' and d->>'owner'=u::text then
   perform fw.require(jsonb_typeof(d->'admins')='array' and d->'members' @> (d->'admins') and not d->'admins'?u::text);
  end if;
 end if;
 perform fw.save_plan_base(k,prev,d,u);
 if k='circles' and d?'admins' and not d->'members'?u::text then
  update fw.plans set data=jsonb_set(data,'{admins}',(data->'admins')-u::text) where id=pid;
 end if;
end $$;
revoke all on function fw.save_plan(text,jsonb,jsonb,uuid),fw.save_profile(jsonb,uuid) from public,anon,authenticated;

-- Enforce short per-account write budgets for invites and event chat.
create table fw.write_counts(person uuid primary key references fw.profiles on delete cascade, minute timestamptz, total int);
alter table fw.write_counts enable row level security;
revoke all on fw.write_counts from public,anon,authenticated;
create function fw.limit_writes() returns trigger language plpgsql set search_path='' as $$
declare cost int:=1; n int; u uuid:=auth.uid();
begin
 if u is null then return new; end if;
 if tg_table_name='plans' then
  if new.kind='events' then
   perform fw.require(not exists(select from jsonb_array_elements(new.data->'messages') where length(value->>'text')>1200));
   cost:=greatest(1,jsonb_array_length(new.data->'messages')-coalesce(jsonb_array_length(old.data->'messages'),0));
  end if;
 end if;
 insert into fw.write_counts values(u,date_trunc('minute',now()),cost) on conflict(person) do update
 set minute=excluded.minute,total=case when fw.write_counts.minute=excluded.minute then fw.write_counts.total+cost else cost end
 returning total into n;
 perform fw.require(n<=90);
 return new;
end $$;
revoke all on function fw.limit_writes() from public,anon,authenticated;
create trigger limit_links before insert on fw.links for each row execute function fw.limit_writes();
create trigger limit_plans before insert or update on fw.plans for each row execute function fw.limit_writes();
create or replace function fw.profile_for(p jsonb,u uuid) returns jsonb language sql stable set search_path='' as $$
 with perms as (select coalesce(fw.shares(p,'availability',u),false) sched,
 coalesce(fw.shares(p,'now',u),false) instant,fw.friends((p->>'id')::uuid,u) friend)
 select case when p->>'id'=u::text then p else
 jsonb_build_object('id',p->'id','name',p->'name','username',p->'username','avatar',p->'avatar','bio',coalesce(p->>'bio',''),
 'zone',case when sched then p->>'zone' else 'UTC' end,'weekly',case when sched then p->'weekly' else '[]' end,
 'exceptions',case when sched then p->'exceptions' else '{}' end,
 'blocked','[]'::jsonb,'notes','{}'::jsonb,'saved','[]'::jsonb,'rejected','[]'::jsonb,'vibes',0,'budget',0,
 'preferences',case when friend then p->'preferences' else '[]' end,'accessory',p->'accessory',
 'privacy',jsonb_build_object('availability',case when sched then case when friend then 'Friends' else 'Circles' end else 'Only me' end,
 'now',case when instant then case when friend then 'Friends' else 'Circles' end else 'Only me' end,'selected','[]'::jsonb,
 'requests',p#>'{privacy,requests}','circles',friend and p#>'{privacy,circles}'='true',
 'secret',friend and p#>'{privacy,secret}'='true',
 'memories',p#>'{privacy,memories}'='true' and exists(select from fw.memberships m join fw.plans ev on m.plan=ev.id where ev.kind='events' and ev.owner=(p->>'id')::uuid and m.person=u)))
 || case when instant and (p#>>'{free,until}')::bigint>extract(epoch from now())*1000 then jsonb_build_object('free',p->'free') else '{}' end end
 from perms
$$;
commit;
