begin;
-- Messages are addressed to exactly one friend or one Circle. Re-check
-- membership, invitation state and both sides of a block on every call.
create table fw.thread_messages(
 id uuid primary key, author uuid not null references fw.profiles on delete cascade,
 peer uuid references fw.profiles on delete cascade,
 circle uuid references fw.plans on delete cascade,
 body text not null check(length(body) between 1 and 1200),
 sent timestamptz not null default clock_timestamp(), edited boolean not null default false,
 check((circle is null)<>(peer is null))
);
create index thread_by_circle on fw.thread_messages(circle,sent desc);
create index thread_by_pair on fw.thread_messages(author,peer,sent desc);
create index thread_limit on fw.thread_messages(author,sent desc);
alter table fw.thread_messages enable row level security;
create table fw.wheels(
 id uuid primary key default gen_random_uuid(), host uuid not null references fw.profiles on delete cascade,
 people uuid[] not null, deck text[] not null, turn int not null default 0, winner int, starts bigint,
 created timestamptz not null default now()
);
create index wheel_recent on fw.wheels(created desc);
create index wheel_host on fw.wheels(host);
alter table fw.wheels enable row level security;
revoke all on fw.thread_messages,fw.wheels from public,anon,authenticated;
alter table fw.notifications add column destination text, add column actor uuid references fw.profiles on delete cascade;
create index notify_actor on fw.notifications(actor);
create index notify_plan on fw.notifications(plan);
create unique index one_notice on fw.notifications(person,destination,kind);

create function fw.notice(recipient uuid, source uuid, label text, path text, pid uuid default null)
returns void language plpgsql set search_path='' as $$
begin
 if recipient=source or fw.blocked(recipient,source) or not exists(
   select from fw.profiles where id=recipient and data#>'{privacy,notifications}'='true') then return; end if;
 insert into fw.notifications(person,actor,kind,destination,plan) values(recipient,source,label,path,pid)
 on conflict(person,destination,kind) do update set opened=false,created_at=now(),actor=source;
 delete from fw.notifications where id in (select id from fw.notifications where person=recipient order by created_at desc offset 80);
end $$;
create function fw.ping(persons uuid[]) returns void language sql set search_path='' as $$
 insert into public.fw_sync(person) select distinct unnest(persons)
 on conflict(person) do update set revision=public.fw_sync.revision+1
$$;
create function fw.vibe_notice() returns trigger language plpgsql set search_path='' as $$
declare p uuid; creator uuid; complete boolean;
begin
 select owner into creator from fw.vibe_sessions where id=new.session_id;
 if tg_table_name='vibe_people' then
  perform fw.notice(new.person,creator,'Vibe Match invitation','/app/vibe-match?round='||new.session_id);
  perform fw.ping(array[new.person]);
 else
  complete:=not exists(select from fw.vibe_people vp where session_id=new.session_id and not exists(
    select from fw.vibe_votes vv where vv.session_id=vp.session_id and vv.person=vp.person));
  for p in select person from fw.vibe_people where session_id=new.session_id loop
   if complete then perform fw.notice(p,new.person,'Vibe Match results','/app/vibe-match?round='||new.session_id); end if;
   perform fw.ping(array[p]);
  end loop;
 end if;
 return new;
end $$;
create trigger notify_round after insert on fw.vibe_people for each row execute function fw.vibe_notice();
create trigger notify_vote after insert on fw.vibe_votes for each row execute function fw.vibe_notice();

create function fw.social(op text, args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); who uuid; target uuid:=args->>'target'; grp boolean:=coalesce((args->>'circle')::boolean,false);
 content_text text:=btrim(args->>'body'); mid uuid:=args->>'id'; members uuid[]; deck text[]; spin fw.wheels;
 ms bigint:=floor(extract(epoch from clock_timestamp())*1000); result jsonb;
begin
 perform fw.require(u is not null and length(args::text)<=8192 and exists(select from fw.profiles where id=u));
 if op='delete-account' then
  perform fw.require(args->>'confirm'='DELETE' and target=u and exists(
    select from auth.sessions where user_id=u and id=(current_setting('request.jwt.claims',true)::jsonb->>'session_id')::uuid
    and created_at>now()-interval '10 minutes'));
  delete from auth.users where id=u;
  return '{}';
 end if;
 if op='read' then
  update fw.notifications set opened=true where person=u and (mid=id or args->'all'='true');
  perform fw.ping(array[u]); return '{}';
 end if;
 if op in ('wheel','spin') then
  perform pg_advisory_xact_lock(18735271);
  if op='wheel' then
   members:=array(select jsonb_array_elements_text(args->'people')::uuid);
   deck:=array(select jsonb_array_elements_text(args->'deck'));
   perform fw.require(cardinality(members) between 2 and 12 and u=any(members)
    and cardinality(members)=(select count(distinct x) from unnest(members) x)
    and cardinality(deck) between 2 and 8 and cardinality(deck)=(select count(*) from fw.vibe_catalog where id=any(deck))
    and (select count(*) from fw.wheels where host=u and created>now()-interval '1 hour')<12);
   insert into fw.wheels(host,people,deck) values(u,members,deck) returning * into spin;
  else
   select * into spin from fw.wheels where host=u and id=mid and created>now()-interval '24 hours' for update;
   perform fw.require(spin.turn=(args->>'turn')::int and coalesce(spin.starts,0)+3500<ms);
   update fw.wheels set turn=turn+1,starts=ms+1600,winner=floor(random()*cardinality(fw.wheels.deck))::int
    where id=mid returning * into spin;
  end if;
  perform fw.require(not exists(select from unnest(spin.people) a,unnest(spin.people) b
   where (a<>u and not fw.friends(a,u)) or fw.blocked(a,b)));
  foreach who in array spin.people loop
   perform fw.notice(who,u,'Shared roulette','/app/roulette?wheel='||spin.id);
  end loop;
  perform fw.ping(spin.people);
  return to_jsonb(spin.id);
 end if;
 if grp then
  select array_agg(m.person) into members from fw.plans p join fw.memberships m on p.id=m.plan
   where p.kind='circles' and p.id=target and not m.invited and not fw.blocked(u,p.owner) and not fw.blocked(u,m.person);
  perform fw.require(u=any(members));
 else
  perform fw.require(fw.friends(u,target));
  members:=array[u,target];
 end if;
 if op='history' then
  select coalesce(jsonb_agg(row_to_json(q) order by q.sent),'[]') into result from (
   select id,author,body,sent,edited from fw.thread_messages where
    ((grp and circle=target) or (not grp and (author,peer) in ((u,target),(target,u))))
    and not fw.blocked(u,author) and sent<coalesce((args->>'before')::timestamptz,'infinity'::timestamptz)
    order by sent desc limit 40) q;
  return result;
 end if;
 perform pg_advisory_xact_lock(hashtext(u::text));
 if op='send' then
  perform fw.require(length(content_text) between 1 and 1200 and (select count(*) from fw.thread_messages where author=u and sent>now()-interval '1 minute')<30);
  insert into fw.thread_messages(id,author,peer,circle,body) values(mid,u,case when not grp then target end,case when grp then target end,content_text);
  foreach who in array members loop
   perform fw.notice(who,u,case when grp then 'Circle message' else 'Direct message' end,
    '/app/inbox?'||case when grp then 'circle='||target else 'friend='||u end,case when grp then target end);
  end loop;
 elsif op in ('edit','remove') then
  perform fw.require(exists(select from fw.thread_messages where id=mid and author=u and ((grp and circle=target) or (not grp and peer=target))));
  if op='edit' then update fw.thread_messages set body=content_text,edited=true where id=mid;
  else delete from fw.thread_messages where id=mid; end if;
 else perform fw.require(false); end if;
 perform fw.ping(members);
 return '{}';
end $$;
create function public.fw_social(op text, args jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$
 select fw.social(op,args)
$$;
revoke all on function fw.notice(uuid,uuid,text,text,uuid),fw.ping(uuid[]),fw.vibe_notice(),fw.social(text,jsonb),public.fw_social(text,jsonb) from public,anon,authenticated;
grant execute on function fw.social(text,jsonb),public.fw_social(text,jsonb) to authenticated;

create or replace function fw.read(room uuid,ticket text) returns jsonb language plpgsql security definer set search_path='' as $$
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
 return result || jsonb_build_object(
  'revision',(select revision from public.fw_sync where person=u),
  'alerts',coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'kind',kind,'path',destination,'opened',opened,'at',created_at) order by created_at desc)
   from fw.notifications n where person=u and not fw.blocked(u,n.actor)
   and (plan is null or exists(select from fw.plans p where p.id=n.plan and fw.allowed(p,u,null,null)))
   and (kind<>'Secret Plan match' or n.actor=any(fw.matches(u)))
   and (kind<>'Direct message' or fw.friends(u,n.actor))
   and (kind<>'Free Now' or exists(select from fw.profiles p where id=n.actor and fw.shares(data,'now',u) and (data#>>'{free,until}')::bigint>extract(epoch from now())*1000))),'[]'),
  'wheels',coalesce((select jsonb_agg(to_jsonb(w) order by created desc) from (
   select * from fw.wheels s where created>now()-interval '24 hours' and u=any(people)
   and not exists(select from unnest(s.people) a,unnest(s.people) b where (a<>s.host and not fw.friends(a,s.host)) or fw.blocked(a,b))
   order by created desc limit 20) w),'[]'));
end $$;
create or replace function fw.apply(changes jsonb,room uuid,ticket text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); snap jsonb; change jsonb; prev jsonb; d jsonb; k text; row_id uuid; row_key text; seen text[]:='{}';
 who uuid; audience uuid[]:=array[u]; expected jsonb;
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
     if d?'free' and d->'free' is distinct from prev->'free' then
      foreach who in array audience loop
       if fw.shares(d,'now',who) then perform fw.notice(who,u,'Free Now','/app/friends?user='||(d->>'username')); end if;
      end loop;
     end if;
    when 'links' then
     perform fw.save_link(prev,d,u);
     if d is not null then
      perform fw.notice(case when u=row_id then (d->>'to')::uuid else row_id end,u,
        case when d->'accepted'='true' then 'Friend request accepted' else 'Friend request' end,
        '/app/friends?user='||(select username from fw.profiles where id=u));
     end if;
     audience:=audience||row_id||((coalesce(prev,d)->>'to')::uuid);
    when 'interests' then
     audience:=audience||fw.matches(u);
     perform fw.save_interest(prev,d,u);
     if (d->>'to')::uuid=any(fw.matches(u)) then
       perform fw.notice(u,(d->>'to')::uuid,'Secret Plan match','/app/secret-plans');
       perform fw.notice((d->>'to')::uuid,u,'Secret Plan match','/app/secret-plans');
     end if;
     audience:=audience||fw.matches(u);
    else
     audience:=audience||fw.audience(row_id);
     perform fw.save_plan(k,prev,d,u);
     if d is not null and k in ('events','circles','drops') then
      foreach who in array fw.audience(row_id) loop
       if k='events' and prev-'seen' is distinct from d-'seen' then
        perform fw.notice(who,u,case when prev is null then 'Event invitation'
         when prev->'messages' is distinct from d->'messages' then 'Event conversation'
         when prev->'polls' is distinct from d->'polls' then 'Poll updated'
         when prev->'expenses' is distinct from d->'expenses' or prev->'savings' is distinct from d->'savings' then 'Shared expenses updated'
         else 'Event updated' end, '/event/'||row_id,row_id);
       elsif k in ('drops','circles') and d->'invited'?who::text and not coalesce(prev->'invited'?who::text,false) then
        perform fw.notice(who,u,case k when 'drops' then 'Drop-In invitation' else 'Circle invitation' end,
          case k when 'drops' then '/app/drop-in' else '/app/circles' end,row_id);
       end if;
      end loop;
     end if;
     audience:=audience||fw.audience(row_id);
   end case;
 end loop;
 insert into public.fw_sync(person) select distinct unnest(audience)
 on conflict(person) do update set revision=public.fw_sync.revision+1;
 return fw.read(room,ticket);
end $$;
commit;
