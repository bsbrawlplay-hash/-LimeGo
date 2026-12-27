-- No user-controlled schema on a privileged function's search path.
begin;
create schema fw;
revoke all on schema fw from public, anon, authenticated;
alter default privileges in schema fw revoke execute on functions from public;
create table fw.profiles (
 id uuid primary key references auth.users on delete cascade,
 username text not null unique check (username ~ '^[a-z0-9_]{3,22}$'),
 data jsonb not null check ((data->>'id')::uuid=id and length(data::text)<=131072)
);
create table fw.blocks (
 actor uuid references fw.profiles on delete cascade, target uuid references fw.profiles on delete cascade,
 primary key(actor,target), check(actor<>target)
);
create table fw.links (
 sender uuid not null references fw.profiles on delete cascade, recipient uuid not null references fw.profiles on delete cascade,
 accepted boolean not null default false, check(sender<>recipient), primary key(sender,recipient)
);
create unique index one_link on fw.links (least(sender,recipient),greatest(sender,recipient));
create index incoming on fw.links(recipient);
create table fw.secret_requests (
 id uuid primary key, sender uuid not null references fw.profiles on delete cascade,
 recipient uuid not null references fw.profiles on delete cascade, activity text not null check(length(activity) between 1 and 160),
 expires bigint not null, unique(sender,recipient), check(sender<>recipient)
);
create table fw.plans (
 id uuid primary key, owner uuid not null references fw.profiles on delete cascade,
 kind text not null check(kind in ('events','circles','rooms','buckets','drops')),
 data jsonb not null check ((data->>'id')::uuid=id and (data->>'owner')::uuid=owner and length(data::text)<=1048576),
 created_at timestamptz not null default now()
);
create index by_owner on fw.plans(owner);
create table fw.memberships (
 plan uuid references fw.plans on delete cascade, person uuid references fw.profiles on delete cascade,
 invited boolean not null, primary key(plan,person)
);
create index by_person on fw.memberships(person);
create table fw.achievements (person uuid references fw.profiles on delete cascade, code text, awarded timestamptz default now(), primary key(person,code));
create table fw.cosmetic_unlocks (person uuid references fw.profiles on delete cascade, code text, awarded timestamptz default now(), primary key(person,code));
create table fw.notifications (id uuid primary key default gen_random_uuid(), person uuid not null references fw.profiles on delete cascade, plan uuid references fw.plans on delete cascade, kind text not null, opened boolean default false, created_at timestamptz default now());
create index inbox on fw.notifications(person,created_at);
-- This invalidation counter is the only directly accessible table. Publish no payloads.
create table public.fw_sync (person uuid primary key references auth.users on delete cascade, revision bigint not null default 1);
alter table public.fw_sync enable row level security;
revoke all on public.fw_sync from public,anon,authenticated;
grant select on public.fw_sync to authenticated;
create policy own_invalidation on public.fw_sync for select to authenticated using(person=(select auth.uid()));
do $$ begin
 if exists(select from pg_publication where pubname='supabase_realtime') then
  alter publication supabase_realtime add table public.fw_sync;
 end if;
end $$;

-- Stable relational projections for children edited atomically in a plan.
create view fw.friend_requests with (security_invoker=true) as select sender,recipient from fw.links where not accepted;
create view fw.friendships with (security_invoker=true) as select sender,recipient from fw.links where accepted;
create view fw.availability with (security_invoker=true) as select id,data->>'zone' as zone,data->'weekly' as weekly from fw.profiles;
create view fw.availability_exceptions with (security_invoker=true) as select id,key as day,value as slots from fw.profiles, lateral jsonb_each(data->'exceptions');
create view fw.free_now with (security_invoker=true) as select id,data->'free' as status from fw.profiles where (data#>>'{free,until}')::bigint>extract(epoch from now())*1000;
create view fw.secret_matches with (security_invoker=true) as
 select a.id request_id,b.id reciprocal_id,a.sender,a.recipient,
 case when a.activity='Anything' then b.activity else a.activity end activity
 from fw.secret_requests a join fw.secret_requests b on a.sender=b.recipient and a.recipient=b.sender
 join fw.profiles x on x.id=a.sender join fw.profiles y on y.id=a.recipient
 join fw.links l on l.accepted and (l.sender,l.recipient) in ((a.sender,a.recipient),(a.recipient,a.sender))
 where least(a.expires,b.expires)>extract(epoch from now())*1000
 and x.data#>'{privacy,secret}'='true' and y.data#>'{privacy,secret}'='true'
 and (a.activity=b.activity or 'Anything' in (a.activity,b.activity))
 and not exists(select from fw.blocks where (actor,target) in ((a.sender,a.recipient),(a.recipient,a.sender)));
do $$ declare k text; v text; begin
 foreach k in array array['events','rooms','buckets','circles','drops'] loop
   v:=case k when 'rooms' then 'planning_rooms' when 'buckets' then 'bucket_lists' when 'drops' then 'drop_ins' else k end;
   execute format('create view fw.%I with (security_invoker=true) as select id,owner,data from fw.plans where kind=%L',v,k);
   v:=case k when 'rooms' then 'room_participants' when 'buckets' then 'bucket_members' when 'drops' then 'drop_in_invitations' when 'circles' then 'circle_memberships' else 'event_participants' end;
   execute format('create view fw.%I with (security_invoker=true) as select m.* from fw.memberships m join fw.plans p on p.id=m.plan where p.kind=%L',v,k);
 end loop;
 foreach k in array array['messages','tasks','polls','expenses','settlements','items'] loop
   v:=case k when 'tasks' then 'checklist_items' when 'items' then 'bucket_list_items' else k end;
   execute format('create view fw.%I with (security_invoker=true) as select id plan_id, value as item from fw.%I,lateral jsonb_array_elements(data->%L)',v,case k when 'items' then 'bucket_lists' else 'events' end,k);
 end loop;
end $$;
create view fw.reactions with (security_invoker=true) as select plan_id,item->>'id' message,key reaction,person from fw.messages,lateral jsonb_each(item->'reactions'),lateral jsonb_array_elements_text(value) people(person);
create view fw.poll_votes with (security_invoker=true) as select plan_id,item->>'id' poll,key voter,value choices from fw.polls,lateral jsonb_each(item->'votes');
create view fw.expense_allocations with (security_invoker=true) as select plan_id,item->>'id' expense,key person,value amount from fw.expenses,lateral jsonb_each(item->'shares');
create view fw.memories with (security_invoker=true) as select id,data->>'caption' as caption from fw.events where data->>'status'='completed';
create view fw.activity_sessions with (security_invoker=true) as select id,data->'options' options from fw.planning_rooms;
create view fw.activity_votes with (security_invoker=true) as select id,value->>'id' voter,value->>'vote' vote from fw.planning_rooms,lateral jsonb_array_elements(data->'members') where value?'vote';

do $$ declare t text; begin
 for t in select tablename from pg_tables where schemaname='fw' loop execute format('alter table fw.%I enable row level security',t); end loop;
end $$;
-- Raw plan bodies intentionally have no SELECT policy, even for members.
create policy self_only on fw.profiles for select to authenticated using(id=(select auth.uid()));
create policy endpoints on fw.links for select to authenticated using((select auth.uid()) in(sender,recipient));
create policy blocker on fw.blocks for select to authenticated using(actor=(select auth.uid()));
create policy sender_only on fw.secret_requests for select to authenticated using(sender=(select auth.uid()));
create policy own_memberships on fw.memberships for select to authenticated using(person=(select auth.uid()));
create policy own_badges on fw.achievements for select to authenticated using(person=(select auth.uid()));
create policy own_items on fw.cosmetic_unlocks for select to authenticated using(person=(select auth.uid()));
create policy own_notifications on fw.notifications for select to authenticated using(person=(select auth.uid()));
revoke all on all tables in schema fw from public,anon,authenticated;

create function fw.require(ok boolean) returns void language plpgsql as $$
begin if ok is not true then raise exception 'Change not permitted' using errcode='42501'; end if; end $$;
create function fw.blocked(a uuid,b uuid) returns boolean language sql stable as $$
 select exists(select from fw.blocks where (actor,target) in ((a,b),(b,a)))
$$;
create function fw.friends(a uuid,b uuid) returns boolean language sql stable as $$
 select not fw.blocked(a,b) and exists(select from fw.links where accepted and (sender,recipient) in ((a,b),(b,a)))
$$;
create function fw.shares(p jsonb,k text,u uuid) returns boolean language sql stable as $$
 select fw.friends((p->>'id')::uuid,u) and (p->'privacy'->>k='Friends' or (p->'privacy'->>k='Selected' and p#>'{privacy,selected}' ? u::text))
$$;
create function fw.profile_for(p jsonb,u uuid) returns jsonb language sql stable as $$
 with perms as (select coalesce(fw.shares(p,'availability',u),false) sched,
 coalesce(fw.shares(p,'now',u),false) instant,fw.friends((p->>'id')::uuid,u) friend)
 select case when p->>'id'=u::text then p else
 jsonb_build_object('id',p->'id','name',p->'name','username',p->'username','avatar',p->'avatar',
 'zone',case when sched then p->>'zone' else 'UTC' end,'weekly',case when sched then p->'weekly' else '[]' end,
 'exceptions',case when sched then p->'exceptions' else '{}' end,
 'blocked','[]'::jsonb,'notes','{}'::jsonb,'saved','[]'::jsonb,'rejected','[]'::jsonb,'vibes',0,'budget',0,
 'preferences',case when friend then p->'preferences' else '[]' end,'accessory',p->'accessory',
 'privacy',jsonb_build_object('availability',case when sched then 'Friends' else 'Only me' end,
 'now',case when instant then 'Friends' else 'Only me' end,'selected','[]'::jsonb,
 'requests',p#>'{privacy,requests}','circles',friend and p#>'{privacy,circles}'='true',
 'secret',friend and p#>'{privacy,secret}'='true',
 'memories',p#>'{privacy,memories}'='true' and exists(select from fw.memberships m join fw.plans ev on m.plan=ev.id where ev.kind='events' and ev.owner=(p->>'id')::uuid and m.person=u)))
 || case when instant and (p#>>'{free,until}')::bigint>extract(epoch from now())*1000 then jsonb_build_object('free',p->'free') else '{}' end end
 from perms
$$;
create function fw.allowed(p fw.plans,u uuid,room uuid,ticket text) returns boolean language sql stable as $$
 select p.owner=u or (not fw.blocked(p.owner,u) and
 case p.kind when 'buckets' then
 (case when p.data->>'circle' is null then fw.friends(p.owner,u) and p.data->'friends'?u::text
 else exists(select from fw.memberships m join fw.plans c on c.id=m.plan where c.id=(p.data->>'circle')::uuid and c.kind='circles' and m.person=u and not m.invited and not fw.blocked(c.owner,u)) end)
 when 'rooms' then p.data->'closed'='false' and (p.data->>'expires')::bigint>extract(epoch from now())*1000
 and ((room=p.id and length(ticket)>=32 and p.data->>'token'=ticket) or exists(select from fw.memberships m where m.plan=p.id and m.person=u))
 else exists(select from fw.memberships m where m.plan=p.id and m.person=u) end)
$$;
create function fw.mask_poll(p jsonb,u text) returns jsonb language sql immutable as $$
 select case when p->'anonymous'='true' then jsonb_set(p,'{votes}',
 coalesce((select jsonb_object_agg(case when voter=u then u else 'hidden-'||n end,choices)
 from (select key voter,value choices,row_number() over(order by value) n from jsonb_each(p->'votes')) x),'{}')) else p end
$$;
create function fw.plan_for(p fw.plans,u uuid,room uuid,ticket text) returns jsonb language sql stable as $$
 select case
 when p.kind='rooms' and p.owner<>u and not exists(select from fw.memberships m where m.plan=p.id and m.person=u)
 then jsonb_set(p.data,'{members}','[]')
 when p.kind='rooms' and p.owner<>u and (room is distinct from p.id or ticket is distinct from p.data->>'token') then jsonb_set(p.data,'{token}','""')
 when p.kind='events' then jsonb_set(
 case when p.owner=u or exists(select from fw.profiles where id=p.owner and data#>'{privacy,memories}'='true')
 then p.data else p.data-'caption' end,'{polls}',coalesce((select jsonb_agg(fw.mask_poll(value,u::text)) from jsonb_array_elements(p.data->'polls')),'[]'))
 else p.data end
$$;
create function fw.read(room uuid,ticket text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); result jsonb;
begin
 perform fw.require(u is not null);
 select jsonb_build_object('version',2,
 'profiles',coalesce((select jsonb_agg(fw.profile_for(data,u) order by id) from fw.profiles where not exists(select from fw.blocks where actor=id and target=u)),'[]'),
 'links',coalesce((select jsonb_agg(jsonb_build_object('from',sender,'to',recipient,'accepted',accepted) order by sender,recipient)
 from fw.links where u in(sender,recipient)),'[]'),
 'interests',coalesce((select jsonb_agg(jsonb_build_object('id',id,'from',sender,'to',recipient,'activity',activity,'expires',expires) order by id)
 from fw.secret_requests r where sender=u or (recipient=u and exists(select from fw.secret_matches m where m.request_id=r.id))),'[]'),
 'events','[]'::jsonb,'circles','[]'::jsonb,'buckets','[]'::jsonb,'drops','[]'::jsonb,'rooms','[]'::jsonb)
 || coalesce((select jsonb_object_agg(kind,rows) from (select kind,jsonb_agg(fw.plan_for(p,u,room,ticket) order by created_at desc,id) rows
 from fw.plans p where fw.allowed(p,u,room,ticket) group by kind) grouped),'{}') into result;
 return result;
end $$;

create function fw.item(items jsonb,id text) returns jsonb language sql immutable as $$
 select value from jsonb_array_elements(items) where value->>'id'=id
$$;
create function fw.check_items(items jsonb) returns void language sql as $$
 select fw.require(jsonb_array_length(items)=(select count(distinct (value->>'id')::uuid) from jsonb_array_elements(items)))
$$;
create function fw.ids(items jsonb) returns jsonb language sql immutable as $$
 select coalesce(jsonb_agg(value->'id'),'[]') from jsonb_array_elements(items)
$$;
create function fw.delta(a jsonb,b jsonb) returns table(oldrow jsonb,newrow jsonb) language sql immutable as $$
 select x.value,y.value from jsonb_array_elements(a) x full join jsonb_array_elements(b) y
 on x.value->>'id'=y.value->>'id' where x.value is distinct from y.value
$$;
create function fw.eligible(a uuid,b uuid) returns boolean language sql stable as $$
 select not fw.blocked(a,b) and (fw.friends(a,b) or exists(
 select from fw.memberships ma join fw.memberships mb using(plan) join fw.plans p on p.id=ma.plan
 where p.kind in('circles','rooms','drops') and ma.person=a and mb.person=b and not ma.invited and not mb.invited
 and (p.kind='circles' or (p.owner=a and (p.data->>'expires')::bigint>extract(epoch from now())*1000 and coalesce(p.data->'closed'='false',true)))))
$$;
-- Verify a collaborative event patch against the caller's visible previous record.
-- Restore private ballots from storage. A browser never submits another person's raw ballot.
create function fw.check_event(prev jsonb,d jsonb,stored jsonb,me text,host boolean) returns jsonb language plpgsql as $$
declare a jsonb; b jsonb; x jsonb; ids jsonb:=fw.ids(d->'participants'); removed text[]; k text;
 votes jsonb; polls jsonb:='[]'; choice jsonb; start_ms bigint:=extract(epoch from now())*1000;
 collaborative text[]:=array['messages','tasks','polls','seen','rsvp','expenses','settlements'];
begin
 perform fw.require(host or prev-collaborative=d-collaborative);
 perform fw.require(d->>'status' in('upcoming','cancelled','completed') and d->>'currency'~'^[A-Z]{3}$'
   and (d->>'duration')::int>0 and jsonb_typeof(d->'title')='string' and (d->>'start')::bigint between 0 and 8640000000000000
   and jsonb_typeof(d->'description')='string' and jsonb_typeof(d->'location')='string'
   and d->>'cover' in ('Camp','Coast','Supper') and (d->>'budget')::bigint between 0 and 1000000000000
   and (not d?'caption' or jsonb_typeof(d->'caption')='string')
   and jsonb_typeof(d->'settlements')='array' and jsonb_typeof(d->'seen')='object' and jsonb_typeof(d->'rsvp')='object');
 if prev->>'status'='cancelled' then perform fw.require(prev-'seen'=d-'seen'); end if;
 foreach k in array array['participants','messages','polls','expenses','tasks'] loop perform fw.check_items(d->k); end loop;
 perform fw.require(ids ? (d->>'owner'));
 select array(select jsonb_array_elements_text(fw.ids(prev->'participants')) except select jsonb_array_elements_text(ids)) into removed;
 for a,b in select * from fw.delta(prev->'participants',d->'participants') loop
  perform fw.require(host and (a is null or b is null) and (prev is null or prev->>'status'='upcoming'));
  if b is not null then
   perform fw.require((b->>'id'=me or fw.eligible(me::uuid,(b->>'id')::uuid))
    and b-array['name','id','avatar']='{}' and exists(select from fw.profiles where id=(b->>'id')::uuid and data->'name'=b->'name' and data->'avatar'=b->'avatar'));
  end if;
 end loop;
 foreach k in array array['rsvp','seen'] loop
   perform fw.require(coalesce(prev->k,'{}')-me-removed=(d->k)-me);
 end loop;
 perform fw.require(not (d->'rsvp'?me) or d->'rsvp'->>me in ('going','maybe','declined'));
 perform fw.require(not (d->'seen'?me) or (d->'seen'->>me)::bigint between 0 and 8640000000000000);
 if prev is not null and prev->>'status'<>'upcoming' then
  perform fw.require(prev->'rsvp'=d->'rsvp' and prev->'tasks'=d->'tasks' and prev->'polls'=d->'polls');
 end if;
 if prev is not null and (jsonb_array_length(prev->'expenses')>0 or jsonb_array_length(prev->'settlements')>0) then
  perform fw.require(prev->'currency'=d->'currency');
 end if;
 for a,b in select * from fw.delta(prev->'messages',d->'messages') loop
  if b is null then perform fw.require(a->>'author'=me and not (a?|'{task,poll}'::text[])); continue; end if;
  perform fw.require(jsonb_typeof(b->'text')='string' and jsonb_typeof(b->'reactions')='object'
   and jsonb_typeof(b->'at')='number' and (b->>'at')::bigint between 0 and 8640000000000000
   and (not b?'sticker' or b->>'sticker' in ('Happy','Sleepy','Dance','Cool','Packed','Late','Celebrate','Lemonade')));
  if a is null then
    perform fw.require(b->>'author'=me and (host or (coalesce(b->'announcement','false')='false' and coalesce(b->'pinned','false')='false')));
  else
    perform fw.require(host or a->'pinned' is not distinct from b->'pinned');
    if a->>'author'=me and not (a?|'{task,poll}'::text[]) then
     perform fw.require(a-array['pinned','reactions','text','edited']=b-array['pinned','reactions','text','edited']);
    else perform fw.require(a-array['pinned','reactions']=b-array['pinned','reactions']); end if;
  end if;
  for k in select jsonb_object_keys(a->'reactions') union select jsonb_object_keys(b->'reactions') loop
   perform fw.require((coalesce(a->'reactions'->k,'[]')-me-removed)=(coalesce(b->'reactions'->k,'[]')-me)
    and jsonb_typeof(coalesce(b->'reactions'->k,'[]'))='array'
    and (select count(*)<=1 from jsonb_array_elements_text(b->'reactions'->k) where value=me));
  end loop;
 end loop;
 perform fw.require(not exists(select from fw.delta(prev->'polls',d->'polls') where newrow is null));
 for b in select value from jsonb_array_elements(d->'polls') loop
   a:=fw.item(prev->'polls',b->>'id');
   perform fw.require(jsonb_typeof(b->'votes')='object' and jsonb_array_length(b->'options') between 2 and 12
    and jsonb_typeof(b->'title')='string' and b->'multiple' in ('true','false')
    and (not b?'deadline' or (b->>'deadline')::bigint between 0 and 8640000000000000)
    and not exists(select from jsonb_array_elements(b->'options') where jsonb_typeof(value)<>'string'));
   if a is null then
    perform fw.require(b->>'author'=me and b->'votes'='{}' and b->'anonymous' in ('false','true') and b->'closed'='false');
   else
    perform fw.require(a-array['votes','closed']=b-array['votes','closed'] and
     (a->'closed'=b->'closed' or ((host or a->>'author'=me) and b->'closed'='true')));
    perform fw.require((a->'votes')-me-removed=(b->'votes')-me);
    if a->'votes'->me is distinct from b->'votes'->me then
      perform fw.require(a->'closed'='false' and coalesce((a->>'deadline')::bigint,start_ms+1)>start_ms and prev->>'status'='upcoming');
      choice:=coalesce(b->'votes'->me,'[]');
      perform fw.require((b->'multiple'='true' or jsonb_array_length(choice)<=1)
       and jsonb_array_length(choice)=(select count(distinct value) from jsonb_array_elements(choice)) and not exists(
       select from jsonb_array_elements(choice) where jsonb_typeof(value)<>'number' or value::numeric<>trunc(value::numeric) or value::int not between 0 and jsonb_array_length(b->'options')-1));
    end if;
    votes:=(fw.item(stored->'polls',b->>'id')->'votes')-me-removed;
    if b->'votes'?me then votes:=votes||jsonb_build_object(me,b->'votes'->me); end if;
    b:=jsonb_set(b,'{votes}',votes);
   end if;
   polls:=polls||jsonb_build_array(b);
 end loop;
 for a,b in select * from fw.delta(prev->'tasks',d->'tasks') loop
   if b is not null then
    perform fw.require(coalesce(a->>'creator',me)=b->>'creator' and jsonb_typeof(b->'title')='string'
     and b->'done' in ('false','true') and (not b?'due' or (b->>'due')::bigint between 0 and 8640000000000000));
   end if;
   if a is not null and not host and a->>'creator'<>me and coalesce(a->>'assignee','')<>me then
    perform fw.require(a-'done'=b-'done' or (not a?'assignee' and b->>'assignee'=me and a=b-'assignee'));
   end if;
   if b?'assignee' then perform fw.require(ids ? (b->>'assignee')); end if;
 end loop;
 for a,b in select * from fw.delta(prev->'expenses',d->'expenses') loop
  if a is null then perform fw.require(b->>'by'=me);
  else perform fw.require((host or me in(a->>'by',a->>'payer')) and (b is null or a->'by'=b->'by')); end if;
 end loop;
 for x in select value from jsonb_array_elements(d->'expenses') loop
   perform fw.require(ids ? (x->>'payer') and x->>'amount'~'^[0-9]+$' and (x->>'amount')::bigint between 1 and 1000000000000
    and jsonb_typeof(x->'amount')='number' and jsonb_typeof(x->'shares')='object'
    and jsonb_typeof(x->'title')='string' and x->'estimated' in ('true','false')
    and x->>'method' in ('equal','custom','percentage') and x->>'category' in ('Food','Travel','Tickets','Supplies','Stay','Other')
    and (select bool_and(ids?key and value::text~'^[0-9]+$') and sum(value::text::bigint)=(x->>'amount')::bigint from jsonb_each(x->'shares')));
 end loop;
 for x in (select value from jsonb_array_elements(d->'settlements') except all select value from jsonb_array_elements(prev->'settlements'))
  union all (select value from jsonb_array_elements(prev->'settlements') except all select value from jsonb_array_elements(d->'settlements')) loop
   perform fw.require(host or me in(x->>'from',x->>'to'));
 end loop;
 for x in select value from jsonb_array_elements(d->'settlements') loop
  perform fw.require(ids?(x->>'from') and ids?(x->>'to') and x->>'from'<>x->>'to' and (x->'amount')::text~'^[0-9]+$' and (x->>'amount')::bigint between 1 and 1000000000000);
 end loop;
 if not host and not (prev?'caption') and stored?'caption' then
   d:=jsonb_set(d,'{caption}',stored->'caption');
 end if;
 return jsonb_set(d,'{polls}',polls);
end $$;

create function fw.save_plan(k text,prev jsonb,d jsonb,u uuid) returns void language plpgsql as $$
declare me text:=u::text; owner_id uuid:=coalesce(prev,d)->>'owner'; pid uuid:=coalesce(prev,d)->>'id'; host boolean:=owner_id=u;
 old_data jsonb; members jsonb:='[]'; invitations jsonb:='[]'; a jsonb; b jsonb; who uuid;
 ms bigint:=extract(epoch from now())*1000;
begin
 select data into old_data from fw.plans where id=pid and kind=k;
 perform fw.require((prev is not null and old_data is not null) or (prev is null and host and old_data is null));
 if d is null then
  perform fw.require(host or (k='buckets' and exists(select from fw.plans where id=(prev->>'circle')::uuid and owner=u and kind='circles')));
  delete from fw.plans where id=pid;
  if k='circles' then delete from fw.plans where kind='buckets' and data->>'circle'=pid::text; end if;
  return;
 end if;
 perform fw.require(d->>'owner'=owner_id::text and d->>'id'=pid::text);
 if k='events' then
  d:=fw.check_event(prev,d,old_data,me,host);
  members:=fw.ids(d->'participants');
 elsif k='rooms' then
  if not host then
   perform fw.require(prev-'members'=d-'members');
   d:=jsonb_set(d,'{token}',old_data->'token');
  end if;
  perform fw.require(length(d->>'token')>=32 and d->'closed' in ('false','true') and
   (d->>'days')::int between 1 and 7 and (d->>'expires')::bigint>0 and jsonb_array_length(d->'options')<=6
   and jsonb_typeof(d->'name')='string' and jsonb_typeof(d->'description')='string'
   and (d->>'first')::date::text=d->>'first' and (d->>'duration')::int in(60,120,180,240,360)
   and exists(select from pg_timezone_names where name=d->>'zone')
   and not exists(select from jsonb_array_elements(d->'options') where jsonb_typeof(value)<>'string'));
  perform fw.check_items(d->'members');
  for a,b in select * from fw.delta(prev->'members',d->'members') loop
    if host and b is null then continue; end if;
    perform fw.require(coalesce(a,b)->>'id'=me and (d->>'expires')::bigint>ms and d->'closed'='false');
    if b is not null then
     perform fw.require(jsonb_array_length(b->'hours')<=168 and not exists(select from jsonb_array_elements(b->'hours') where value::text!~'^[0-9]+$' or value::bigint>8640000000000000)
      and (not b?'vote' or (d->'options'?(b->>'vote'))) and b - array['name','id','avatar','hours','vote']='{}'
      and exists(select from fw.profiles where id=u and data->'name'=b->'name' and data->'avatar'=b->'avatar'));
    end if;
  end loop;
  -- Token-only previews have no participant data. Append the joining person
  -- to the actual membership list inside the locked transaction.
  if not host and prev->'members'='[]' then
    perform fw.require(jsonb_array_length(d->'members')=1);
    d:=jsonb_set(d,'{members}',(old_data->'members')||(d->'members'));
  end if;
  members:=fw.ids(d->'members');
  perform fw.require(members?owner_id::text);
 elsif k='buckets' then
  perform fw.require(host or prev-'items'=d-'items');
  perform fw.require(jsonb_typeof(d->'title')='string');
  if d->>'circle' is not null then
    perform fw.require(exists(select from fw.memberships m join fw.plans p on p.id=m.plan where p.kind='circles' and p.id=(d->>'circle')::uuid and m.person=owner_id and not m.invited));
  end if;
  members:=d->'friends';
  perform fw.check_items(d->'items');
  for a,b in select * from fw.delta(prev->'items',d->'items') loop
    perform fw.require(host or b is not null);
    if b is not null then perform fw.require(coalesce(a->'votes','[]')-me=(b->'votes')-me and jsonb_typeof(b->'votes')='array'
      and jsonb_typeof(b->'title')='string' and jsonb_typeof(b->'notes')='string' and b->'done' in('true','false')
      and (select count(*)<=1 from jsonb_array_elements_text(b->'votes') where value=me)); end if;
  end loop;
  for who in select jsonb_array_elements_text(members)::uuid loop perform fw.require(fw.friends(owner_id,who)); end loop;
 elsif k in ('circles','drops') then
  invitations:=d->'invited';
  if k='circles' then
   members:=d->'members';
   perform fw.require(members?owner_id::text and jsonb_typeof(d->'name')='string'
    and d->>'color' in ('var(--blue)','var(--lemon)','var(--lime)','var(--peach)')
    and jsonb_typeof(d->'preferences')='array' and not exists(select from jsonb_array_elements(d->'preferences') where jsonb_typeof(value)<>'string'));
   if host then perform fw.require(coalesce(prev->'members','[]') @> (members-me));
   else
    perform fw.require(prev-array['members','invited']=d-array['members','invited'] and
     (prev->'members')-me=members-me and (prev->'invited')-me=invitations and
     (not (members?me) or (prev->'invited'?me and fw.friends(u,owner_id))));
   end if;
  else
   members:=d->'joined';
   perform fw.require(jsonb_array_length(members)<=(d->>'capacity')::int and invitations @> members
    and (d->>'start')::bigint between 1 and 8640000000000000 and (d->>'expires')::bigint>0
    and jsonb_typeof(d->'title')='string' and jsonb_typeof(d->'area')='string'
    and jsonb_typeof(d->'activity')='string' and jsonb_typeof(d->'budget')='number');
   if host then perform fw.require(coalesce(prev->'joined','[]') @> members);
   else
    perform fw.require(prev-array['joined','invited']=d-array['joined','invited'] and (prev->'joined')-me=members-me
     and (invitations=prev->'invited' or invitations=(prev->'invited')-me) and
     (not (members?me) or (fw.friends(u,owner_id) and (d->>'expires')::bigint>ms and (d->>'start')::bigint>ms)));
   end if;
   invitations:=coalesce((select jsonb_agg(value) from jsonb_array_elements_text(invitations) where not (members?value)),'[]');
  end if;
  for who in select jsonb_array_elements_text(d->'invited')::uuid loop
   if not coalesce(prev->'invited'?who::text,false) then
    perform fw.require(fw.friends(owner_id,who) and (k='drops' or exists(select from fw.profiles where id=who and data#>'{privacy,circles}'='true')));
   end if;
  end loop;
 else perform fw.require(false);
 end if;
 perform fw.require(jsonb_typeof(members)='array' and jsonb_typeof(invitations)='array');
 if prev is null then insert into fw.plans(id,owner,kind,data) values(pid,owner_id,k,d);
 else update fw.plans set data=d where id=pid; end if;
 delete from fw.memberships where plan=pid;
 insert into fw.memberships(plan,person,invited)
 select pid,value::uuid,false from jsonb_array_elements_text(members) union all
 select pid,value::uuid,true from jsonb_array_elements_text(invitations);
end $$;

create function fw.save_profile(d jsonb,u uuid) returns void language plpgsql as $$
begin
 perform fw.require(d->>'id'=u::text and length(trim(d->>'name')) between 1 and 35 and jsonb_typeof(d->'name')='string'
  and jsonb_typeof(d->'avatar')='number' and (d->>'avatar')::int between 0 and 7
  and jsonb_typeof(d->'blocked')='array' and jsonb_typeof(d->'preferences')='array'
  and not exists(select from jsonb_array_elements(d->'preferences') where jsonb_typeof(value)<>'string')
  and jsonb_typeof(d->'weekly')='array' and jsonb_typeof(d->'exceptions')='object'
  and jsonb_typeof(d#>'{privacy,selected}')='array'
  and d#>'{privacy,requests}' in ('false','true') and d#>'{privacy,circles}' in ('false','true')
  and d#>'{privacy,memories}' in ('false','true') and d#>'{privacy,secret}' in ('false','true')
  and d#>>'{privacy,availability}' in ('Only me','Selected','Friends') and d#>>'{privacy,now}' in ('Only me','Selected','Friends')
  and exists(select from pg_timezone_names where name=d->>'zone')
  and not exists(select from jsonb_array_elements(d->'weekly') where value::text!~'^[0-9]+$' or value::int not between 0 and 671)
  and not exists(select from jsonb_each(d->'exceptions') e where e.key!~'^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or jsonb_typeof(e.value)<>'array')
  and not exists(select from jsonb_each(d->'exceptions') e,lateral jsonb_array_elements(e.value) t where t.value::text!~'^[0-9]+$' or t.value::int not between 0 and 95));
 if d?'free' then perform fw.require((d#>>'{free,until}')::bigint>0 and jsonb_typeof(d#>'{free,activity}')='string'); end if;
 insert into fw.profiles(id,username,data) values(u,d->>'username',d)
 on conflict(id) do update set username=excluded.username,data=excluded.data;
 delete from fw.blocks where actor=u;
 insert into fw.blocks(actor,target) select u,value::uuid from jsonb_array_elements_text(d->'blocked');
 delete from fw.links where u in(sender,recipient) and fw.blocked(sender,recipient);
 delete from fw.secret_requests where u in(sender,recipient) and
   (fw.blocked(sender,recipient) or d#>'{privacy,secret}' is distinct from 'true'::jsonb);
end $$;

create function fw.save_link(prev jsonb,d jsonb,u uuid) returns void language plpgsql as $$
declare a uuid:=coalesce(prev,d)->>'from'; b uuid:=coalesce(prev,d)->>'to';
begin
 perform fw.require(u in (a,b));
 if d is null then
  delete from fw.links where sender=a and recipient=b;
  delete from fw.secret_requests where (sender,recipient) in ((a,b),(b,a));
 elsif prev is null then
  perform fw.require(u=a and not fw.blocked(a,b) and d->'accepted'='false' and exists(select from fw.profiles where id=b and data#>'{privacy,requests}'='true'));
  insert into fw.links(sender,recipient) values(a,b);
 else
  perform fw.require(u=b and not fw.blocked(a,b) and prev->'accepted'='false' and d->'accepted'='true' and prev-'accepted'=d-'accepted');
  update fw.links set accepted=true where sender=a and recipient=b;
 end if;
end $$;

create function fw.save_interest(prev jsonb,d jsonb,u uuid) returns void language plpgsql as $$
declare peer uuid:=coalesce(prev,d)->>'to'; ms bigint:=extract(epoch from now())*1000;
begin
 perform fw.require(coalesce(prev,d)->>'from'=u::text);
 if d is null then delete from fw.secret_requests where id=(prev->>'id')::uuid and sender=u; return; end if;
 perform fw.require(d->>'from'=u::text and d->>'to'=peer::text and fw.friends(u,peer) and
  (d->>'expires')::bigint between ms+1 and ms+604860000 and
  (select count(*) from fw.profiles where id in(u,peer) and data#>'{privacy,secret}'='true')=2);
 insert into fw.secret_requests(id,sender,recipient,activity,expires)
 values((d->>'id')::uuid,u,peer,d->>'activity',(d->>'expires')::bigint)
 on conflict(sender,recipient) do update set activity=excluded.activity,expires=excluded.expires;
end $$;

create function fw.audience(pid uuid) returns uuid[] language sql stable as $$
 select array(select person from fw.memberships where plan=pid or plan=(select (data->>'circle')::uuid from fw.plans where id=pid and kind='buckets')
 union select owner from fw.plans where id=pid)
$$;
create function fw.matches(u uuid) returns uuid[] language sql stable as $$
 select array(select recipient from fw.secret_matches where sender=u)
$$;
create function fw.apply(changes jsonb,room uuid,ticket text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); snap jsonb; change jsonb; prev jsonb; d jsonb; k text; row_id uuid; row_key text; seen text[]:='{}';
 audience uuid[]:=array[u]; expected jsonb;
begin
 perform fw.require(u is not null and jsonb_array_length(changes) between 1 and 128 and length(changes::text)<=4194304);
 -- Serialize the short compare-and-apply operation. Concurrent stale edits are rejected.
 perform pg_advisory_xact_lock(18735271);
 snap:=fw.read(room,ticket);
 for change in select value from jsonb_array_elements(changes) loop
   prev:=change->'before'; d:=change->'after'; k:=change->>'kind';
   perform fw.require(k in ('profiles','links','interests','events','buckets','rooms','drops','circles') and jsonb_typeof(coalesce(prev,d))='object');
   if k='links' then
     row_id:=coalesce(prev,d)->>'from';
     row_key:=k||row_id::text||':'||(coalesce(prev,d)->>'to');
     select value into expected from jsonb_array_elements(snap->k) where value->>'from'=row_id::text and value->>'to'=coalesce(prev,d)->>'to';
   else
     row_id:=coalesce(prev,d)->>'id';
     row_key:=k||row_id::text;
     expected:=fw.item(snap->k,row_id::text);
     perform fw.require(d is null or d->>'id'=row_id::text);
   end if;
   perform fw.require(row_key is not null and not row_key=any(seen));
   seen:=array_append(seen,row_key);
   if expected is distinct from prev then raise exception 'Workspace changed. Refresh and retry.' using errcode='40001'; end if;
   case k
    when 'profiles' then
     audience:=audience||array(select case when sender=u then recipient else sender end from fw.links where u in(sender,recipient));
     if prev#>'{privacy,memories}' is distinct from d#>'{privacy,memories}' then
       audience:=audience||array(select person from fw.memberships m join fw.plans p on m.plan=p.id where p.kind='events' and p.owner=u);
     end if;
     perform fw.save_profile(d,u);
    when 'links' then
     perform fw.save_link(prev,d,u);
     audience:=audience||row_id||((coalesce(prev,d)->>'to')::uuid);
    when 'interests' then
     audience:=audience||fw.matches(u);
     perform fw.save_interest(prev,d,u);
     audience:=audience||fw.matches(u);
    else
     audience:=audience||fw.audience(row_id);
     perform fw.save_plan(k,prev,d,u);
     audience:=audience||fw.audience(row_id);
   end case;
 end loop;
 insert into public.fw_sync(person) select distinct unnest(audience)
 on conflict(person) do update set revision=public.fw_sync.revision+1;
 return fw.read(room,ticket);
end $$;

-- Two invoker entry points. The private schema must stay outside the Data API.
create function public.fw_read(room uuid default null,ticket text default null) returns jsonb language sql security invoker set search_path='' as $$
 select fw.read(room,ticket)
$$;
create function public.fw_apply(changes jsonb,room uuid default null,ticket text default null) returns jsonb language sql security invoker set search_path='' as $$
 select fw.apply(changes,room,ticket)
$$;
revoke all on all functions in schema fw from public,anon,authenticated;
revoke all on function public.fw_read(uuid,text),public.fw_apply(jsonb,uuid,text) from public,anon,authenticated;
grant usage on schema fw to authenticated;
grant execute on function fw.read(uuid,text),fw.apply(jsonb,uuid,text),public.fw_read(uuid,text),public.fw_apply(jsonb,uuid,text) to authenticated;
commit;