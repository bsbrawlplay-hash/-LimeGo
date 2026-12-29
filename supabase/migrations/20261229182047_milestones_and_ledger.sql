begin;
-- Amounts stay in minor units. This is a record of changes, not a payment rail.
create table fw.finance_changes(
 seq bigint generated always as identity primary key,
 plan uuid not null references fw.plans on delete cascade,
 actor uuid references fw.profiles on delete set null,
 happened timestamptz not null default clock_timestamp(),
 kind text not null, label text not null, currency text not null,
 previous bigint, amount bigint, subject uuid, recipient uuid
);
create index history_by_plan on fw.finance_changes(plan,seq desc);
create index changes_by_actor on fw.finance_changes(actor);
alter table fw.finance_changes enable row level security;
revoke all on fw.finance_changes from public,anon,authenticated;
create function fw.finance_log(event_id uuid, prior bigint) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); result jsonb;
begin
 perform fw.require(u is not null and exists(select from fw.plans p where p.id=event_id
   and p.kind='events' and fw.allowed(p,u,null,null)));
 select coalesce(jsonb_agg(to_jsonb(r) order by r.seq desc),'[]') into result from (
  select seq,actor,happened,kind,label,currency,previous,amount,subject,recipient
  from fw.finance_changes where plan=event_id and (prior is null or seq<prior)
  order by seq desc limit 25
 ) r;
 return result;
end $$;
create function public.fw_finance_log(event_id uuid, prior bigint default null) returns jsonb
language sql security invoker set search_path='' as $$ select fw.finance_log(event_id,prior) $$;
revoke all on function fw.finance_log(uuid,bigint),public.fw_finance_log(uuid,bigint) from public,anon,authenticated;
grant execute on function fw.finance_log(uuid,bigint),public.fw_finance_log(uuid,bigint) to authenticated;

create function fw.log_finances() returns trigger language plpgsql set search_path='' as $$
declare u uuid:=auth.uid(); prev jsonb:=old.data; d jsonb:=new.data; cur text:=new.data->>'currency'; rec record;
begin
 if new.kind<>'events' then return new; end if;
 if prev->'budget' is distinct from d->'budget' and (prev is not null or (d->>'budget')::bigint>0) then
  insert into fw.finance_changes(plan,actor,kind,label,currency,previous,amount)
   values(new.id,u,'Budget','Event budget',cur,(prev->>'budget')::bigint,(d->>'budget')::bigint);
 end if;
 if prev->'expenses' is distinct from d->'expenses' then
  insert into fw.finance_changes(plan,actor,kind,label,currency,previous,amount,subject)
   select new.id,u,case when coalesce(b,a)->'estimated'='true' then 'Estimate' else 'Expense' end,
    left(coalesce(b->>'title',a->>'title','Expense'),120),cur,(a->>'amount')::bigint,(b->>'amount')::bigint,(coalesce(b,a)->>'payer')::uuid
   from fw.delta(prev->'expenses',d->'expenses') as delta(a,b);
 end if;
 if prev->'settlements' is distinct from d->'settlements' then
  for rec in (select value,true adding from jsonb_array_elements(d->'settlements') except all
    select value,true from jsonb_array_elements(prev->'settlements')) union all
   (select value,false from jsonb_array_elements(prev->'settlements') except all
    select value,false from jsonb_array_elements(d->'settlements')) loop
    insert into fw.finance_changes(plan,actor,kind,label,currency,previous,amount,subject,recipient)
     values(new.id,u,'Settlement','Transfer',cur,case when not rec.adding then (rec.value->>'amount')::bigint end,
     case when rec.adding then (rec.value->>'amount')::bigint end,(rec.value->>'from')::uuid,(rec.value->>'to')::uuid);
  end loop;
 end if;
 if prev->'savings' is distinct from d->'savings' then
  if prev#>'{savings,target}' is distinct from d#>'{savings,target}' or prev#>'{savings,title}' is distinct from d#>'{savings,title}' then
   insert into fw.finance_changes(plan,actor,kind,label,currency,previous,amount)
    values(new.id,u,'Savings goal',left(coalesce(d#>>'{savings,title}',prev#>>'{savings,title}'),120),cur,
     (prev#>>'{savings,target}')::bigint,(d#>>'{savings,target}')::bigint);
  end if;
  insert into fw.finance_changes(plan,actor,kind,label,currency,previous,amount,subject)
   select new.id,u,'Contribution',left(coalesce(d#>>'{savings,title}',prev#>>'{savings,title}'),120),
    cur,(a->>'amount')::bigint,(b->>'amount')::bigint,(coalesce(b,a)->>'member')::uuid
   from fw.delta(prev#>'{savings,entries}',d#>'{savings,entries}') as delta(a,b);
 end if;
 return new;
end $$;
create trigger record_finance after insert or update of data on fw.plans for each row execute function fw.log_finances();

-- Only server-validated event transitions, list completions and shared votes
-- can award permanent collectibles. The uniqueness constraint is per person.
create function fw.award(p uuid, badge text, accessory text) returns void
language plpgsql set search_path='' as $$
begin
 insert into fw.achievements(person,code) values(p,badge) on conflict do nothing;
 if not found then return; end if;
 insert into fw.cosmetic_unlocks(person,code) values(p,accessory) on conflict do nothing;
 if exists(select from fw.profiles where id=p and data#>'{privacy,notifications}'='true') then
  insert into fw.notifications(person,actor,kind,destination) values(p,p,'Unlocked · '||badge,'/app/achievements')
   on conflict(person,destination,kind) do nothing;
 end if;
end $$;

create function fw.plan_rewards() returns trigger language plpgsql set search_path='' as $$
declare p uuid; n int; zone_name text; d jsonb:=new.data;
begin
 if new.kind='buckets' and exists(
   select from fw.delta(old.data->'items',d->'items') where newrow->'done'='true'
   and oldrow->'done' is distinct from 'true'::jsonb
 ) then
  perform fw.award(auth.uid(),'Bucket List Beginner','Beach umbrella');
 elsif new.kind='events' and d->>'status'='completed' and old.data->>'status' is distinct from 'completed' then
  select count(*) into n from jsonb_array_elements(d->'participants') m where d->'rsvp'->>(m->>'id')='going';
  for p,zone_name in select pr.id,pr.data->>'zone' from fw.profiles pr
    join jsonb_array_elements(d->'participants') m on pr.id=(m->>'id')::uuid
    where d->'rsvp'->>(m->>'id')='going' and not fw.blocked(new.owner,pr.id) loop
   perform fw.award(p,'First Adventure','Camera');
   if n>1 then perform fw.award(p,'First Group Plan','Twin cherries'); end if;
   if extract(isodow from to_timestamp((d->>'start')::double precision/1000) at time zone zone_name) in (6,7) then
    perform fw.award(p,'Weekend Explorer','Bucket hat');
   end if;
   if d->>'activityId' in ('scenic-road-trip','end-of-line-tour','postcard-day-trip','old-town-audio-tour',
    'train-window-sketches','travel-planning-brunch','coastal-road-trip','small-town-drive','farm-stand-tour',
    'scenic-overlook-drive','roadside-diner-run','childhood-neighborhood-tour','mountain-road-trip','drive-in-movie',
    'covered-bridge-tour','orchard-outing') then perform fw.award(p,'Travel Companion','Plane pin'); end if;
   if (select count(*) from fw.memberships m join fw.plans ev on ev.id=m.plan
     where m.person=p and ev.kind='events' and ev.data->>'status'='completed' and ev.data->'rsvp'->>p::text='going'
     and fw.allowed(ev,p,null,null))>=5 then perform fw.award(p,'Five Adventures','Crown'); end if;
  end loop;
 end if;
 return new;
end $$;
create trigger plan_rewards after insert or update of data on fw.plans for each row execute function fw.plan_rewards();

create function fw.vote_rewards() returns trigger language plpgsql set search_path='' as $$
declare p uuid;
begin
 if exists(select from fw.vibe_people vp where vp.session_id=new.session_id and
   not exists(select from fw.vibe_votes v where v.session_id=vp.session_id and v.person=vp.person)) then return new; end if;
 if exists(select from generate_subscripts(new.ballot,1) i where not exists(
   select from fw.vibe_votes v where v.session_id=new.session_id and v.ballot[i]=0)) then
  for p in select person from fw.vibe_people where session_id=new.session_id loop
   perform fw.award(p,'First Vibe Match','Heart pin');
  end loop;
 end if;
 return new;
end $$;
create trigger vote_rewards after insert on fw.vibe_votes for each row execute function fw.vote_rewards();

create function fw.validate_accessory() returns trigger language plpgsql set search_path='' as $$
begin
 if new.data->>'accessory' is distinct from old.data->>'accessory' and new.data->>'accessory'<>'Classic' then
  perform fw.require(exists(select from fw.cosmetic_unlocks where person=new.id and code=new.data->>'accessory'));
 end if;
 return new;
end $$;
create trigger check_accessory before insert or update of data on fw.profiles for each row execute function fw.validate_accessory();
revoke all on function fw.log_finances(),fw.award(uuid,text,text),fw.plan_rewards(),fw.vote_rewards(),fw.validate_accessory()
 from public,anon,authenticated;
create or replace function fw.read(room uuid,ticket text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 perform fw.require(u is not null and exists(select from auth.users where id=u));
 return fw.read_before_threads(room,ticket) || jsonb_build_object('threads',fw.thread_inbox(u),
 'rewards',coalesce((select jsonb_agg(code order by code) from fw.achievements where person=u),'[]'));
end $$;
commit;
