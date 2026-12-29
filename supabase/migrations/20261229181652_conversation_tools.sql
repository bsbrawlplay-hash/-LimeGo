begin;
alter table fw.thread_messages
 add column reply_to uuid references fw.thread_messages(id) on delete set null,
 add column sticker text check (sticker in ('Happy','Sleepy','Dance','Cool','Packed','Late','Celebrate','Lemonade')),
 add column pinned boolean not null default false;
create index replies_by_note on fw.thread_messages(reply_to) where reply_to is not null;
create index incoming_chat on fw.thread_messages(peer,sent desc) where peer is not null;

create table fw.thread_reactions(
 note uuid references fw.thread_messages on delete cascade,
 person uuid references fw.profiles on delete cascade,
 emoji text not null check(emoji in ('❤️','👍','😂','👏','🌴')),
 primary key(note,person)
);
create index reactions_by_person on fw.thread_reactions(person);
create table fw.thread_seen(
 person uuid references fw.profiles on delete cascade,
 target uuid not null, is_circle boolean not null,
 through_time timestamptz not null, through_id uuid not null,
 primary key(person,target,is_circle)
);
alter table fw.thread_seen enable row level security;
alter table fw.thread_reactions enable row level security;
revoke all on fw.thread_seen,fw.thread_reactions from public,anon,authenticated;

-- No arbitrary channel identifiers. A direct thread requires a current
-- friendship. A Circle invite alone never confers history access.
create function fw.can_chat(u uuid, other_id uuid, group_chat boolean)
returns boolean language sql stable set search_path='' as $$
 select case when group_chat then exists(
  select from fw.memberships m join fw.plans p on p.id=m.plan
  where m.person=u and not m.invited and p.kind='circles' and p.id=other_id and not fw.blocked(u,p.owner)
 ) else fw.friends(u,other_id) end
$$;
create function fw.in_thread(m fw.thread_messages,u uuid,t uuid,g boolean)
returns boolean language sql stable set search_path='' as $$
 select (case when g then m.circle=t else (m.author,m.peer) in ((u,t),(t,u)) end)
  and not fw.blocked(u,m.author)
$$;

-- Summaries contain no message bodies. Hide revoked contacts on every read.
create function fw.thread_inbox(u uuid) returns jsonb language sql stable set search_path='' as $$
 with targets as (
  select case when sender=u then recipient else sender end t,false g from fw.links
    where accepted and u in (sender,recipient)
  union all
  select plan,true from fw.memberships where person=u and not invited
 )
 select coalesce(jsonb_agg(jsonb_build_object('target',t,'circle',g,'last',stats.latest,'unread',stats.unread)
    order by stats.latest desc),'[]')
 from targets
 left join fw.thread_seen s on s.person=u and s.target=t and s.is_circle=g
 cross join lateral (
  select max(m.sent) latest,count(*) filter(where m.author<>u and (s.through_time is null or (m.sent,m.id)>(s.through_time,s.through_id))) unread
  from fw.thread_messages m where
   ((g and m.circle=t) or (not g and (m.author,m.peer) in ((u,t),(t,u)))) and not fw.blocked(u,m.author)
 ) stats where fw.can_chat(u,t,g) and stats.latest is not null
$$;
alter function fw.read(uuid,text) rename to read_before_threads;
revoke all on function fw.read_before_threads(uuid,text) from public,anon,authenticated;
create function fw.read(room uuid,ticket text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 perform fw.require(u is not null);
 return fw.read_before_threads(room,ticket) || jsonb_build_object('threads',fw.thread_inbox(u));
end $$;

-- Preserve the existing Vibe, notification and account commands.
alter function fw.social(text,jsonb) rename to social_base;
revoke all on function fw.social_base(text,jsonb) from public,anon,authenticated;
create function fw.social(op text,args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); t uuid:=args->>'target'; g boolean:=coalesce((args->>'circle')::boolean,false);
 mid uuid:=args->>'id'; parent uuid:=args->>'reply'; pose text:=args->>'sticker';
 content_text text:=btrim(args->>'body'); n fw.thread_messages; recipients uuid[]; result jsonb;
 boundary timestamptz:=coalesce((args->>'before')::timestamptz,'infinity'::timestamptz);
 cursor_id uuid:=coalesce((args->>'beforeId')::uuid,'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid);
begin
 perform fw.require(u is not null and length(args::text)<=8192);
 if op not in ('send','history','page','seen','edit','remove','pin','react') then
  return fw.social_base(op,args);
 end if;
 perform fw.require(fw.can_chat(u,t,g));
 if op in ('history','page') then
  with selected as (
    select m.* from fw.thread_messages m
    where ((g and m.circle=t) or (not g and (m.author,m.peer) in ((u,t),(t,u))))
      and not fw.blocked(u,m.author) and (m.sent,m.id)<(boundary,cursor_id)
    order by m.sent desc,m.id desc limit 40
  ), decorated as (
    select m.id,m.author,m.sent,m.body,m.edited,m.sticker,m.pinned,
      case when p.id is not null then jsonb_build_object('author',p.author,'body',left(p.body,120),'sticker',p.sticker) end reply,
      coalesce((select jsonb_agg(jsonb_build_object('emoji',r.emoji,'mine',r.person=u)) from fw.thread_reactions r
        where r.note=m.id and not fw.blocked(u,r.person)),'[]') reactions
    from selected m left join fw.thread_messages p on p.id=m.reply_to and fw.in_thread(p,u,t,g)
  )
  select coalesce(jsonb_agg(to_jsonb(d) order by sent,id),'[]') into result from decorated d;
  if op='history' then return result; end if;
  return jsonb_build_object('items',result,'pins',coalesce((
   select jsonb_agg(to_jsonb(q)) from (
     select m.id,m.author,m.body,m.sticker from fw.thread_messages m
     where m.pinned and fw.in_thread(m,u,t,g) order by m.sent desc,m.id desc limit 10
   ) q),'[]'));
 end if;
 if op='seen' then
  select * into n from fw.thread_messages m where m.id=mid and fw.in_thread(m,u,t,g);
  perform fw.require(found);
  insert into fw.thread_seen values(u,t,g,n.sent,mid)
    on conflict(person,target,is_circle) do update set through_time=excluded.through_time,through_id=excluded.through_id
    where (fw.thread_seen.through_time,fw.thread_seen.through_id)<(excluded.through_time,excluded.through_id);
  if found then
   update fw.notifications set opened=true where person=u and destination='/app/inbox?'||
     case when g then 'circle=' else 'friend=' end||t and created_at<=n.sent;
   perform fw.ping(array[u]);
  end if;
  return '{}';
 end if;
 perform pg_advisory_xact_lock(hashtext(u::text));
 if op='send' then
  perform fw.require(mid is not null and (pose is null or pose in ('Happy','Sleepy','Dance','Cool','Packed','Late','Celebrate','Lemonade')));
  if parent is not null then
   perform fw.require(exists(select from fw.thread_messages m where m.id=parent and fw.in_thread(m,u,t,g)));
  end if;
  select * into n from fw.thread_messages m where m.id=mid and m.author=u and fw.in_thread(m,u,t,g);
  if found and n.body=content_text and n.sticker is not distinct from pose and n.reply_to is not distinct from parent then return '{}'; end if;
  perform fw.social_base(op,args);
  update fw.thread_messages set reply_to=parent,sticker=pose where id=mid;
  return '{}';
 end if;
 select * into n from fw.thread_messages m where m.id=mid and fw.in_thread(m,u,t,g) for update;
 perform fw.require(found);
 if op in ('edit','remove') then
  perform fw.require(n.author=u and (op='remove' or (n.sticker is null and length(content_text) between 1 and 1200)));
  return fw.social_base(op,args);
 elsif op='pin' then
  perform fw.require((n.author=u or (g and exists(select from fw.plans where id=t and
    (owner=u or data->'admins'?u::text)))) and jsonb_typeof(args->'pinned')='boolean');
  update fw.thread_messages set pinned=(args->>'pinned')::boolean where id=mid;
 elsif op='react' then
  if args->'emoji'='null' then delete from fw.thread_reactions where note=mid and person=u;
  else
   perform fw.require(args->>'emoji' in ('❤️','👍','😂','👏','🌴'));
   insert into fw.thread_reactions values(mid,u,args->>'emoji')
    on conflict(note,person) do update set emoji=excluded.emoji;
  end if;
 end if;
 if g then
  select array_agg(person) into recipients from fw.memberships where plan=t and not invited
   and not fw.blocked(u,person) and not fw.blocked(n.author,person);
 else recipients:=array[u,t]; end if;
 perform fw.ping(recipients);
 return '{}';
end $$;
revoke all on function fw.can_chat(uuid,uuid,boolean),fw.in_thread(fw.thread_messages,uuid,uuid,boolean),
 fw.thread_inbox(uuid),fw.read(uuid,text),fw.social(text,jsonb) from public,anon,authenticated;
grant execute on function fw.read(uuid,text),fw.social(text,jsonb) to authenticated;
commit;
