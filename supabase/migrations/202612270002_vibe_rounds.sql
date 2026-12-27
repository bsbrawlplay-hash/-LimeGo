-- Group rounds are independent from room ballots and never part of fw_read.
begin;

create table fw.vibe_catalog (
  id text primary key
);
-- Public activity identifiers only. No users or simulated data.
insert into fw.vibe_catalog(id) values
  ('five-dollar-snack-challenge'),
  ('coffee-shop-adventure'),
  ('mystery-dessert-night'),
  ('market-color-quest'),
  ('tea-flight'),
  ('sunrise-breakfast'),
  ('sunset-picnic'),
  ('bike-bakery-loop'),
  ('park-orienteering'),
  ('ferry-day-out'),
  ('campground-supper'),
  ('kite-day'),
  ('homemade-escape-room'),
  ('thrift-store-challenge'),
  ('living-room-fort'),
  ('jigsaw-relay'),
  ('vinyl-listening-club'),
  ('mini-bowling-alley'),
  ('beach-volleyball'),
  ('three-on-three-basketball'),
  ('badminton-doubles'),
  ('table-tennis-around-the-world'),
  ('frisbee-golf'),
  ('indoor-climbing-taster'),
  ('board-game-tournament'),
  ('co-op-quest'),
  ('retro-arcade-circuit'),
  ('speed-chess-cafe'),
  ('one-shot-roleplay'),
  ('build-battle'),
  ('art-swap'),
  ('picnic-painting'),
  ('clay-charm-studio'),
  ('tiny-zine-workshop'),
  ('tote-printing-party'),
  ('sidewalk-mural'),
  ('movie-marathon'),
  ('backyard-cinema'),
  ('karaoke-night'),
  ('silent-film-dubbing'),
  ('neighborhood-matinee'),
  ('improv-cafe'),
  ('scenic-road-trip'),
  ('end-of-line-tour'),
  ('postcard-day-trip'),
  ('old-town-audio-tour'),
  ('train-window-sketches'),
  ('travel-planning-brunch'),
  ('silent-reading-club'),
  ('hammock-hour'),
  ('slow-coffee-ritual'),
  ('coloring-circle'),
  ('screen-free-reset'),
  ('puzzle-magazine-break'),
  ('gallery-crawl'),
  ('library-treasure-hunt'),
  ('public-art-safari'),
  ('volunteer-morning'),
  ('skyline-spotting'),
  ('city-sound-map'),
  ('paper-tower-challenge'),
  ('home-quiz-league'),
  ('blind-drawing-relay'),
  ('balloon-keep-up'),
  ('puzzle-box-exchange'),
  ('photo-finish-relay'),
  ('focus-sprint'),
  ('flashcard-face-off'),
  ('teach-it-in-five'),
  ('language-exchange'),
  ('mind-map-lab'),
  ('mock-interview-cafe'),
  ('outdoor-yoga'),
  ('group-fitness-challenge'),
  ('dance-break'),
  ('park-run-club'),
  ('jump-rope-jam'),
  ('indoor-swim-meetup'),
  ('nature-scavenger-hunt'),
  ('birdwatching-breakfast'),
  ('stargazing-night'),
  ('seedling-exchange'),
  ('cloud-sketchbook'),
  ('tide-pool-walk'),
  ('photography-walk'),
  ('neighborhood-photo-bingo'),
  ('portrait-studio'),
  ('tiny-worlds'),
  ('one-take-film'),
  ('photo-time-capsule'),
  ('home-pizza-competition'),
  ('homemade-mocktails'),
  ('mystery-ingredient-cooking'),
  ('dumpling-workshop'),
  ('cookie-decorating'),
  ('soup-club'),
  ('autumn-leaf-palette'),
  ('spring-blossom-tour'),
  ('winter-cocoa-bar'),
  ('summer-fruit-ice-pops'),
  ('lantern-walk'),
  ('holiday-card-exchange'),
  ('coin-toss-walk'),
  ('ice-cream-dash'),
  ('twenty-questions'),
  ('pocket-dance-party'),
  ('two-minute-portraits'),
  ('benchside-stories'),
  ('potluck-dinner'),
  ('powerpoint-party'),
  ('closet-swap'),
  ('game-show-night'),
  ('recipe-book-club'),
  ('long-table-lunch'),
  ('bookshop-blind-pick'),
  ('two-person-treasure-trail'),
  ('cookie-sketch-date'),
  ('lunch-break-catch-up'),
  ('postcards-to-the-future'),
  ('memory-lane-map');

create table fw.vibe_sessions (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references fw.profiles on delete cascade,
  deck text[] not null check(cardinality(deck) between 1 and 5),
  starts bigint,
  ends bigint,
  created bigint not null default floor(extract(epoch from clock_timestamp()) * 1000),
  check((starts is null and ends is null) or
        (starts is not null and ends is not null and starts>=0 and ends>starts and ends<=8640000000000000))
);
create table fw.vibe_people (
  session_id uuid references fw.vibe_sessions on delete cascade,
  person uuid references fw.profiles on delete cascade,
  position smallint not null check(position between 1 and 12),
  primary key(session_id,person),
  unique(session_id,position)
);
create index vibe_by_member on fw.vibe_people(person);
create table fw.vibe_votes (
  session_id uuid,
  person uuid,
  ballot smallint[] not null check(cardinality(ballot) between 1 and 5 and ballot <@ array[0,1,2]::smallint[]),
  primary key(session_id,person),
  foreign key(session_id,person) references fw.vibe_people on delete cascade
);
alter table fw.vibe_catalog enable row level security;
alter table fw.vibe_sessions enable row level security;
alter table fw.vibe_people enable row level security;
alter table fw.vibe_votes enable row level security;
revoke all on fw.vibe_catalog,fw.vibe_sessions,fw.vibe_people,fw.vibe_votes from public,anon,authenticated;

-- A change in membership invalidates the whole round. Never recalculate scores
-- for a smaller group, which would also leak the missing participant's ballot.
create function fw.retire_rounds() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='profiles' then
  delete from fw.vibe_sessions where id in (select session_id from fw.vibe_people where person=old.id);
  return old;
 elsif tg_table_name='links' then
  if old.accepted then
   delete from fw.vibe_sessions s using fw.vibe_people p where s.id=p.session_id
    and (s.owner,p.person) in ((old.sender,old.recipient),(old.recipient,old.sender));
  end if;
  return old;
 else
  delete from fw.vibe_sessions s using fw.vibe_people a,fw.vibe_people b
   where s.id=a.session_id and s.id=b.session_id and a.person=new.actor and b.person=new.target;
  return new;
 end if;
end $$;
create trigger retire_member before delete on fw.profiles for each row execute function fw.retire_rounds();
create trigger retire_link after delete on fw.links for each row execute function fw.retire_rounds();
create trigger retire_block after insert on fw.blocks for each row execute function fw.retire_rounds();

create function fw.vibe_open(people uuid[],cards text[],start_ms bigint,end_ms bigint) returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); sid uuid;
begin
 perform fw.require(u is not null and u=any(people)
  and array_ndims(people)=1 and array_lower(people,1)=1 and cardinality(people) between 2 and 12
  and array_ndims(cards)=1 and array_lower(cards,1)=1 and cardinality(cards) between 1 and 5
  and (select count(distinct p) from unnest(people) p)=cardinality(people)
  and (select count(*) from fw.vibe_catalog where id=any(cards))=cardinality(cards));
 perform pg_advisory_xact_lock(18735271);
 perform fw.require(not exists(select from unnest(people) p where p<>u and not fw.friends(u,p))
  and not exists(select from fw.blocks where actor=any(people) and target=any(people)));
 insert into fw.vibe_sessions(owner,deck,starts,ends) values(u,cards,start_ms,end_ms) returning id into sid;
 insert into fw.vibe_people(session_id,person,position)
   select sid,p,n from unnest(people) with ordinality t(p,n);
 return sid;
end $$;

create function fw.vibe_cast(sid uuid,choices jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); n integer;
begin
 perform fw.require(u is not null and jsonb_typeof(choices)='array' and jsonb_array_length(choices) between 1 and 5);
 select cardinality(s.deck) into n from fw.vibe_sessions s
  where s.id=sid and exists(select from fw.vibe_people p where p.session_id=sid and p.person=u)
  for update;
 perform fw.require(n=jsonb_array_length(choices)
  and not exists(select from jsonb_array_elements(choices) where value not in ('0','1','2'))
  and not exists(select from fw.vibe_votes where session_id=sid and person=u));
 insert into fw.vibe_votes(session_id,person,ballot)
  values(sid,u,array(select value::smallint from jsonb_array_elements_text(choices) with ordinality x(value,i) order by i));
end $$;

create function fw.vibe_close(sid uuid) returns void
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 perform fw.require(u is not null);
 perform from fw.vibe_sessions s where s.id=sid and
  exists(select from fw.vibe_people where session_id=sid and person=u) for update;
 perform fw.require(found and exists(select from fw.vibe_people p
  where p.session_id=sid and not exists(select from fw.vibe_votes v where v.session_id=sid and v.person=p.person)));
 delete from fw.vibe_sessions where id=sid;
end $$;

create function fw.vibe_list() returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); result jsonb;
begin
 perform fw.require(u is not null);
 with mine as (
  select s.*,
   array(select person from fw.vibe_people where session_id=s.id order by position) members,
   array(select p.person from fw.vibe_people p join fw.vibe_votes v using(session_id,person)
    where p.session_id=s.id order by p.position) voted
  from fw.vibe_sessions s join fw.vibe_people me on me.session_id=s.id and me.person=u
 )
 select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
   'id',m.id,'owner',m.owner,'members',m.members,'voted',m.voted,'deck',m.deck,
   'start',m.starts,'end',m.ends,'created',m.created,
   'totals',case when cardinality(m.members)=cardinality(m.voted) then (
      select jsonb_agg(jsonb_build_object('interested',t.interested,'points',t.points) order by t.i)
      from (
       select i,count(*) filter(where ballot[i]>0) interested,sum(ballot[i]) points
       from fw.vibe_votes v cross join generate_subscripts(m.deck,1) i
       where v.session_id=m.id group by i
      ) t
   ) end)) order by m.created desc,m.id),'[]') into result from mine m;
 return result;
end $$;

create function public.fw_vibe_list() returns jsonb language sql security invoker set search_path='' as $$
 select fw.vibe_list()
$$;
create function public.fw_vibe_open(people uuid[],cards text[],start_ms bigint default null,end_ms bigint default null)
returns uuid language sql security invoker set search_path='' as $$
 select fw.vibe_open(people,cards,start_ms,end_ms)
$$;
create function public.fw_vibe_cast(sid uuid,choices jsonb) returns void language sql security invoker set search_path='' as $$
 select fw.vibe_cast(sid,choices)
$$;
create function public.fw_vibe_close(sid uuid) returns void language sql security invoker set search_path='' as $$
 select fw.vibe_close(sid)
$$;
revoke all on function fw.retire_rounds(),fw.vibe_list(),fw.vibe_open(uuid[],text[],bigint,bigint),
 fw.vibe_cast(uuid,jsonb),fw.vibe_close(uuid),public.fw_vibe_list(),public.fw_vibe_open(uuid[],text[],bigint,bigint),
 public.fw_vibe_cast(uuid,jsonb),public.fw_vibe_close(uuid) from public,anon,authenticated;
grant execute on function fw.vibe_list(),fw.vibe_open(uuid[],text[],bigint,bigint),
 fw.vibe_cast(uuid,jsonb),fw.vibe_close(uuid),public.fw_vibe_list(),public.fw_vibe_open(uuid[],text[],bigint,bigint),
 public.fw_vibe_cast(uuid,jsonb),public.fw_vibe_close(uuid) to authenticated;
commit;
