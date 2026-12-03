-- DRAFT / STAGING ONLY. Do NOT execute against production.
-- Requires reviewed PLANTS-MEMBERS-DRAFT.sql in a disposable database.
-- Historical input: 116 recorded wins, four events, 45 ranked Plants.
-- Three registration-only robots are included without invented match records.
-- This one-shot transaction intentionally aborts on duplicates or collisions.
-- Nothing is published; all matches remain unreviewed pending forfeit review.
begin;

create temporary table stage_plant_bots (
 slug text primary key, name text not null unique
) on commit drop;
insert into stage_plant_bots (slug,name) values
 ('plants-mini-riot','Mini Riot'),
 ('plants-8900n113','8900N113'),
 ('plants-rourke','Rourke'),
 ('plants-beebo','beebo'),
 ('plants-minimike','MiniMike'),
 ('plants-bert','Bert'),
 ('plants-uvent','UVENT'),
 ('plants-rosebud','RoseBud'),
 ('plants-just-trouble','Just Trouble'),
 ('plants-catsrator','CATSRATOR'),
 ('plants-balboni','Balboni'),
 ('plants-tremor','Tremor'),
 ('plants-drumroll','DrumRoll'),
 ('plants-noconstraints','NoConstraints'),
 ('plants-dan','Dan'),
 ('plants-hornady','Hornady'),
 ('plants-treb','Treb'),
 ('plants-junkyard-puppy','Junkyard Puppy'),
 ('plants-midnight-sun','Midnight Sun'),
 ('plants-momentum','Momentum'),
 ('plants-itachi','Itachi'),
 ('plants-toast','Toast'),
 ('plants-icebreaker','Icebreaker'),
 ('plants-jr-mint','JR Mint'),
 ('plants-shuffles','Shuffles'),
 ('plants-the-unpaid-intern','The Unpaid Intern'),
 ('plants-wabbit-jr','Wabbit Jr.'),
 ('plants-goomba','Goomba'),
 ('plants-kebob','Kebob'),
 ('plants-reign-drop','Reign Drop'),
 ('plants-beluga','Beluga'),
 ('plants-whirligig','Whirligig'),
 ('plants-zach','Zach'),
 ('plants-mors-stella','Mors Stella'),
 ('plants-sandman','Sandman'),
 ('plants-phantom','Phantom'),
 ('plants-ultraviolet','Ultraviolet'),
 ('plants-pipebot','PipeBOT'),
 ('plants-crazy-x','Crazy X'),
 ('plants-nachito','Nachito'),
 ('plants-orthrus','orthrus'),
 ('plants-peplet','Peplet'),
 ('plants-maru','MARU'),
 ('plants-apathy','Apathy'),
 ('plants-exodus','Exodus'),
 ('plants-grounded','grounded'),
 ('plants-governor','Governor'),
 ('plants-tommytoughknuckles','TommyToughKnuckles');

create temporary table stage_plant_events (
 slug text primary key, name text not null unique,
 rating_order integer not null unique, event_date date, date_precision text not null
) on commit drop;
insert into stage_plant_events values
 ('plants-history-1','UCCR PLANT BOT BASH',1,'2025-11-01','month'),
 ('plants-history-2','Spring 26 Plant Bash',2,'2026-04-01','month'),
 ('plants-history-3','UCCR AUG 15',3,'2026-08-15','day'),
 ('plants-history-4','PLANTNOV26-B',4,'2026-11-01','month');

create temporary table stage_plant_matches (
 event_slug text not null references stage_plant_events(slug),
 stage text not null, match_number text not null, display_order integer not null,
 winner_slug text not null references stage_plant_bots(slug),
 loser_slug text not null references stage_plant_bots(slug),
 primary key(event_slug,stage,match_number),
 unique(event_slug,display_order), check(winner_slug <> loser_slug)
) on commit drop;
insert into stage_plant_matches values
 ('plants-history-1','Group 1','1',1,'plants-bert','plants-icebreaker'),
 ('plants-history-1','Group 1','2',2,'plants-reign-drop','plants-goomba'),
 ('plants-history-1','Group 1','3',3,'plants-icebreaker','plants-goomba'),
 ('plants-history-1','Group 1','4',4,'plants-bert','plants-reign-drop'),
 ('plants-history-1','Group 1','5',5,'plants-icebreaker','plants-reign-drop'),
 ('plants-history-1','Group 1','6',6,'plants-bert','plants-icebreaker'),
 ('plants-history-1','Group 2','1',7,'plants-kebob','plants-peplet'),
 ('plants-history-1','Group 2','2',8,'plants-mini-riot','plants-jr-mint'),
 ('plants-history-1','Group 2','3',9,'plants-jr-mint','plants-peplet'),
 ('plants-history-1','Group 2','4',10,'plants-mini-riot','plants-kebob'),
 ('plants-history-1','Group 2','5',11,'plants-jr-mint','plants-kebob'),
 ('plants-history-1','Group 2','6',12,'plants-mini-riot','plants-jr-mint'),
 ('plants-history-1','Group 3','1',13,'plants-drumroll','plants-sandman'),
 ('plants-history-1','Group 3','2',14,'plants-just-trouble','plants-nachito'),
 ('plants-history-1','Group 3','3',15,'plants-sandman','plants-nachito'),
 ('plants-history-1','Group 3','4',16,'plants-just-trouble','plants-drumroll'),
 ('plants-history-1','Group 3','5',17,'plants-drumroll','plants-sandman'),
 ('plants-history-1','Group 3','6',18,'plants-just-trouble','plants-drumroll'),
 ('plants-history-1','Group 4','1',19,'plants-mors-stella','plants-orthrus'),
 ('plants-history-1','Group 4','2',20,'plants-junkyard-puppy','plants-shuffles'),
 ('plants-history-1','Group 4','3',21,'plants-shuffles','plants-orthrus'),
 ('plants-history-1','Group 4','4',22,'plants-junkyard-puppy','plants-mors-stella'),
 ('plants-history-1','Group 4','5',23,'plants-shuffles','plants-mors-stella'),
 ('plants-history-1','Group 4','6',24,'plants-junkyard-puppy','plants-shuffles'),
 ('plants-history-1','Playoffs','1',25,'plants-bert','plants-junkyard-puppy'),
 ('plants-history-1','Playoffs','2',26,'plants-mini-riot','plants-just-trouble'),
 ('plants-history-1','Playoffs','3',27,'plants-mini-riot','plants-bert'),
 ('plants-history-1','Playoffs','4',28,'plants-just-trouble','plants-junkyard-puppy'),
 ('plants-history-2','Swiss R1','1',1,'plants-mini-riot','plants-beluga'),
 ('plants-history-2','Swiss R1','2',2,'plants-rourke','plants-goomba'),
 ('plants-history-2','Swiss R1','3',3,'plants-catsrator','plants-pipebot'),
 ('plants-history-2','Swiss R1','4',4,'plants-minimike','plants-toast'),
 ('plants-history-2','Swiss R1','5',5,'plants-tremor','plants-whirligig'),
 ('plants-history-2','Swiss R1','6',6,'plants-reign-drop','plants-junkyard-puppy'),
 ('plants-history-2','Swiss R1','7',7,'plants-itachi','plants-phantom'),
 ('plants-history-2','Swiss R1','8',8,'plants-drumroll','plants-the-unpaid-intern'),
 ('plants-history-2','Swiss R2','1',9,'plants-mini-riot','plants-tremor'),
 ('plants-history-2','Swiss R2','2',10,'plants-itachi','plants-rourke'),
 ('plants-history-2','Swiss R2','3',11,'plants-catsrator','plants-reign-drop'),
 ('plants-history-2','Swiss R2','4',12,'plants-minimike','plants-drumroll'),
 ('plants-history-2','Swiss R2','5',13,'plants-junkyard-puppy','plants-pipebot'),
 ('plants-history-2','Swiss R2','6',14,'plants-toast','plants-the-unpaid-intern'),
 ('plants-history-2','Swiss R2','7',15,'plants-beluga','plants-whirligig'),
 ('plants-history-2','Swiss R2','8',16,'plants-goomba','plants-phantom'),
 ('plants-history-2','Swiss R3','1',17,'plants-mini-riot','plants-minimike'),
 ('plants-history-2','Swiss R3','2',18,'plants-catsrator','plants-itachi'),
 ('plants-history-2','Swiss R3','3',19,'plants-phantom','plants-pipebot'),
 ('plants-history-2','Swiss R3','4',20,'plants-the-unpaid-intern','plants-whirligig'),
 ('plants-history-2','Swiss R3','5',21,'plants-rourke','plants-beluga'),
 ('plants-history-2','Swiss R3','6',22,'plants-reign-drop','plants-goomba'),
 ('plants-history-2','Swiss R3','7',23,'plants-toast','plants-tremor'),
 ('plants-history-2','Swiss R3','8',24,'plants-drumroll','plants-junkyard-puppy'),
 ('plants-history-2','Swiss R4','1',25,'plants-whirligig','plants-pipebot'),
 ('plants-history-2','Swiss R4','2',26,'plants-goomba','plants-junkyard-puppy'),
 ('plants-history-2','Swiss R4','3',27,'plants-the-unpaid-intern','plants-phantom'),
 ('plants-history-2','Playoffs','1',28,'plants-mini-riot','plants-drumroll'),
 ('plants-history-2','Playoffs','2',29,'plants-minimike','plants-itachi'),
 ('plants-history-2','Playoffs','3',30,'plants-catsrator','plants-toast'),
 ('plants-history-2','Playoffs','4',31,'plants-rourke','plants-reign-drop'),
 ('plants-history-2','Playoffs','5',32,'plants-minimike','plants-mini-riot'),
 ('plants-history-2','Playoffs','6',33,'plants-rourke','plants-catsrator'),
 ('plants-history-2','Playoffs','7',34,'plants-minimike','plants-rourke'),
 ('plants-history-3','Group 1','1',1,'plants-rourke','plants-tremor'),
 ('plants-history-3','Group 1','2',2,'plants-minimike','plants-ultraviolet'),
 ('plants-history-3','Group 1','3',3,'plants-minimike','plants-rourke'),
 ('plants-history-3','Group 1','4',4,'plants-tremor','plants-ultraviolet'),
 ('plants-history-3','Group 1','5',5,'plants-rourke','plants-ultraviolet'),
 ('plants-history-3','Group 1','6',6,'plants-tremor','plants-minimike'),
 ('plants-history-3','Group 2','1',7,'plants-uvent','plants-hornady'),
 ('plants-history-3','Group 2','2',8,'plants-kebob','plants-reign-drop'),
 ('plants-history-3','Group 2','3',9,'plants-hornady','plants-kebob'),
 ('plants-history-3','Group 2','4',10,'plants-uvent','plants-reign-drop'),
 ('plants-history-3','Group 2','5',11,'plants-hornady','plants-reign-drop'),
 ('plants-history-3','Group 2','6',12,'plants-uvent','plants-kebob'),
 ('plants-history-3','Group 3','1',13,'plants-momentum','plants-maru'),
 ('plants-history-3','Group 3','2',14,'plants-rosebud','plants-dan'),
 ('plants-history-3','Group 3','3',15,'plants-rosebud','plants-momentum'),
 ('plants-history-3','Group 3','4',16,'plants-dan','plants-maru'),
 ('plants-history-3','Group 3','5',17,'plants-momentum','plants-dan'),
 ('plants-history-3','Group 3','6',18,'plants-rosebud','plants-maru'),
 ('plants-history-3','Playoffs','1',19,'plants-rourke','plants-hornady'),
 ('plants-history-3','Playoffs','2',20,'plants-rosebud','plants-momentum'),
 ('plants-history-3','Playoffs','3',21,'plants-rourke','plants-minimike'),
 ('plants-history-3','Playoffs','4',22,'plants-uvent','plants-rosebud'),
 ('plants-history-3','Playoffs','5',23,'plants-rourke','plants-uvent'),
 ('plants-history-4','Group 1','1',1,'plants-beebo','plants-bert'),
 ('plants-history-4','Group 1','2',2,'plants-treb','plants-minimike'),
 ('plants-history-4','Group 1','3',3,'plants-minimike','plants-bert'),
 ('plants-history-4','Group 1','4',4,'plants-beebo','plants-treb'),
 ('plants-history-4','Group 1','5',5,'plants-bert','plants-treb'),
 ('plants-history-4','Group 1','6',6,'plants-beebo','plants-minimike'),
 ('plants-history-4','Group 2','1',7,'plants-noconstraints','plants-wabbit-jr'),
 ('plants-history-4','Group 2','2',8,'plants-whirligig','plants-exodus'),
 ('plants-history-4','Group 2','3',9,'plants-wabbit-jr','plants-exodus'),
 ('plants-history-4','Group 2','4',10,'plants-noconstraints','plants-whirligig'),
 ('plants-history-4','Group 2','5',11,'plants-wabbit-jr','plants-whirligig'),
 ('plants-history-4','Group 2','6',12,'plants-noconstraints','plants-exodus'),
 ('plants-history-4','Group 3','1',13,'plants-8900n113','plants-goomba'),
 ('plants-history-4','Group 3','2',14,'plants-dan','plants-apathy'),
 ('plants-history-4','Group 3','3',15,'plants-8900n113','plants-apathy'),
 ('plants-history-4','Group 3','4',16,'plants-dan','plants-goomba'),
 ('plants-history-4','Group 3','5',17,'plants-8900n113','plants-dan'),
 ('plants-history-4','Group 3','6',18,'plants-goomba','plants-apathy'),
 ('plants-history-4','Group 4','1',19,'plants-balboni','plants-crazy-x'),
 ('plants-history-4','Group 4','2',20,'plants-midnight-sun','plants-zach'),
 ('plants-history-4','Group 4','3',21,'plants-balboni','plants-zach'),
 ('plants-history-4','Group 4','4',22,'plants-midnight-sun','plants-crazy-x'),
 ('plants-history-4','Group 4','5',23,'plants-balboni','plants-midnight-sun'),
 ('plants-history-4','Group 4','6',24,'plants-zach','plants-crazy-x'),
 ('plants-history-4','Playoffs','1',25,'plants-beebo','plants-midnight-sun'),
 ('plants-history-4','Playoffs','2',26,'plants-8900n113','plants-wabbit-jr'),
 ('plants-history-4','Playoffs','3',27,'plants-dan','plants-noconstraints'),
 ('plants-history-4','Playoffs','4',28,'plants-bert','plants-balboni'),
 ('plants-history-4','Playoffs','5',29,'plants-8900n113','plants-beebo'),
 ('plants-history-4','Playoffs','6',30,'plants-bert','plants-dan'),
 ('plants-history-4','Playoffs','7',31,'plants-8900n113','plants-bert');

-- Abort rather than overwrite any existing robot or guess an identity match.
-- Run in a disposable copy with no concurrent imports/writes.
do $$
begin
 if exists (
  select 1 from public.bots b join stage_plant_bots s
   on b.slug=s.slug or regexp_replace(lower(b.name),'[^a-z0-9]','','g')
                         =regexp_replace(lower(s.name),'[^a-z0-9]','','g')
 ) then raise exception 'Existing robot matches a staged name or slug; reconcile IDs manually before importing'; end if;
 if exists(select 1 from public.uccr_plant_events)
    or exists(select 1 from public.uccr_plant_matches)
 then raise exception 'Competition tables are not empty; review before importing'; end if;
 if (select count(*) from stage_plant_bots)<>48
    or (select count(*) from stage_plant_events)<>4
    or (select count(*) from stage_plant_matches)<>116
 then raise exception 'Unexpected staged data counts'; end if;
end $$;

-- Existing robot rows are not updated or deleted, including their photos and specs.
insert into public.bots (slug,name,tag,competition_class,roster_status,is_published)
 select slug,name,'1 lb plastic antweight','plants','unconfirmed',false
 from stage_plant_bots;

insert into public.uccr_plant_events
 (slug,name,rating_order,event_date,date_precision,source,is_published)
 select slug,name,rating_order,event_date,date_precision,'historical-bracket-export',false
 from stage_plant_events;

insert into public.uccr_plant_matches
 (event_id,stage,stage_match_number,display_order,winner_bot_id,loser_bot_id,result_status)
 select e.id,m.stage,m.match_number,m.display_order,w.id,l.id,'unreviewed'
 from stage_plant_matches m
 join public.uccr_plant_events e on e.slug=m.event_slug
 join public.bots w on w.slug=m.winner_slug
 join public.bots l on l.slug=m.loser_slug;

do $$
begin
 if (select count(*) from public.uccr_plant_matches)<>116
 or (select count(*) from public.uccr_plant_events)<>4
 or (select count(*) from public.bots b join stage_plant_bots s on b.slug=s.slug where b.competition_class='plants' and not b.is_published)<>48
 then raise exception 'Import count validation failed'; end if;
end $$;
commit;

-- After staging, audit counts by event and reconcile the preliminary brackets.
-- No publication SQL is included. No member names or private data are seeded.
