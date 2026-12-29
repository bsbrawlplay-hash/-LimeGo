-- No client role can select the room keys or enumerate guest sessions.
begin;
create table fw.room_keys(
 person uuid primary key default gen_random_uuid(),
 plan uuid not null references fw.plans(id) on delete cascade,
 digest bytea not null unique,
 touched timestamptz not null default now()
);
create index guest_plan on fw.room_keys(plan);
alter table fw.room_keys enable row level security;
revoke all on fw.room_keys from public,anon,authenticated;

-- A guest is a ballot inside one room. Never create a profile or account
-- membership for it. Removing a participant also revokes the guest's key.
create or replace function fw.save_plan(k text,prev jsonb,d jsonb,u uuid) returns void language plpgsql as $$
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
  delete from fw.room_keys where plan=pid and fw.item(d->'members',person::text) is null;
  select jsonb_agg(value->'id') into members from jsonb_array_elements(d->'members')
    where not exists (select from fw.room_keys where plan=pid and person::text=value->>'id');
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

create function fw.guest(rid uuid, ticket text, credential text, ballot jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 d jsonb; actor uuid; secret text; m jsonb; idx integer; v text;
 ms bigint:=extract(epoch from now())*1000;
begin
 if ballot is not null then perform pg_advisory_xact_lock(18735271); end if;
 select data into d from fw.plans where id=rid and kind='rooms';
 perform fw.require(d is not null and (d->>'expires')::bigint>ms);
 if credential is null then
  perform fw.require(d->'closed'='false' and length(ticket)>=32 and d->>'token'=ticket
   and length(ballot::text)<512 and length(btrim(ballot->>'name')) between 1 and 35
   and ballot->>'avatar' ~ '^[0-7]$' and jsonb_array_length(d->'members')<32);
  secret:=gen_random_uuid()::text||gen_random_uuid()::text;
  insert into fw.room_keys(plan,digest) values(rid,sha256(convert_to(secret,'utf8'))) returning person into actor;
  m:=jsonb_build_object('id',actor,'name',btrim(ballot->>'name'),'avatar',(ballot->>'avatar')::int,'hours','[]'::jsonb);
  d:=jsonb_set(d,'{members}',(d->'members')||jsonb_build_array(m));
 else
  select person into actor from fw.room_keys where plan=rid and digest=sha256(convert_to(credential,'utf8'));
  perform fw.require(actor is not null);
  select value,ord-1 into m,idx from jsonb_array_elements(d->'members') with ordinality t(value,ord) where value->>'id'=actor::text;
  perform fw.require(m is not null);
  if d->'closed'='true' then
   perform fw.require(d?'eventId' and ballot is null);
   return jsonb_build_object('confirmed',true,'name',d->>'name');
  end if;
  if ballot is not null then
   if ballot->'leave'='true' then
    delete from fw.room_keys where person=actor;
    d:=d#-array['members',idx::text];
   else
    v:=ballot->>'vote';
    perform fw.require(length(ballot::text)<5000 and jsonb_array_length(ballot->'hours')<=168
     and not exists(select from jsonb_array_elements(ballot->'hours') t(h) where h::text !~ '^[0-9]{1,15}$')
     and (v is null or d->'options'?v));
    update fw.room_keys set touched=now() where person=actor and touched<now()-interval '100 milliseconds';
    perform fw.require(found);
    m:=(m-'vote')||jsonb_strip_nulls(jsonb_build_object('hours',ballot->'hours','vote',v));
    d:=jsonb_set(d,array['members',idx::text],m);
   end if;
  end if;
 end if;
 if ballot is not null then
  update fw.plans set data=d where id=rid;
  insert into public.fw_sync(person) select person from fw.memberships where plan=rid
   on conflict(person) do update set revision=public.fw_sync.revision+1;
 end if;
 if ballot->'leave'='true' and credential is not null then return '{}'::jsonb; end if;
 -- Only project the room fields used by the guest grid.
 return jsonb_build_object('actor',actor,'credential',secret,'room',
  (select jsonb_object_agg(key,value) from jsonb_each(d) where key in
  ('id','owner','name','description','options','zone','first','days','duration','low','high','expires','closed','members')));
end $$;
create function public.fw_guest(rid uuid, ticket text default null, credential text default null, ballot jsonb default null)
returns jsonb language sql security invoker set search_path='' as $$
 select fw.guest(rid,ticket,credential,ballot)
$$;
revoke all on function fw.guest(uuid,text,text,jsonb),public.fw_guest(uuid,text,text,jsonb) from public,anon,authenticated;
grant usage on schema fw to anon;
grant execute on function fw.guest(uuid,text,text,jsonb),public.fw_guest(uuid,text,text,jsonb) to anon,authenticated;

-- Harden the earlier private invoker helpers as well.
do $$ declare fn regprocedure;
begin
 for fn in select oid::regprocedure from pg_proc where pronamespace='fw'::regnamespace and proconfig is null loop
  execute format('alter function %s set search_path = %L',fn,'');
 end loop;
end $$;
commit;
