-- =============================================================
--  UCCR website — starting content
--  Run this AFTER schema.sql. It loads everything currently on
--  the site into the database so the editor opens with real
--  content instead of blank forms.
--
--  Image paths that begin with "images/" point at files already
--  in the repo. Anything you upload later is stored in Supabase
--  and saved here as a plain filename.
--
--  Safe to re-run: it clears these tables first.
-- =============================================================

truncate table public.news, public.bots, public.timeline,
               public.resources, public.sponsors, public.gallery;

-- ---------------------------------------------- homepage news
insert into public.news (badge, title, body, image_path, link_url, link_label, sort_order) values
('Latest news',
 'A new home for UCCR',
 'Welcome to the all-new UCCR website — the hub for everything University of Cincinnati Combat Robotics. A few corners are still under construction while we move things in. Welcome to the future of UCCR.',
 'images/workshop-1600.jpg',
 'pits.html', 'The Pit',
 0);

-- ---------------------------------------------- the pit: bots
insert into public.bots (slug, name, tag, summary, description, image_path, specs, gallery, sort_order) values
('robocat', 'Robocat', '12 lb · Vertical spinner',
 'Fast, reliable, and built for competition — the club''s flagship machine.',
 'Robocat is one of the club''s standout builds — known for its speed, reliability, and strong competition performances across the season.',
 'images/robocat-1600.jpg',
 '[{"key":"Weight class","value":"12 lb"},
   {"key":"Configuration","value":"Vertical spinner"},
   {"key":"Chassis","value":"Carbon fibre & billet"},
   {"key":"Status","value":"Active"}]'::jsonb,
 '[{"path":"images/worlds-crew-800.jpg","alt":"The crew with Robocat at NHRL Worlds"},
   {"path":"images/winning-800.jpg","alt":"The team accepting a Pro Tour prize"}]'::jsonb,
 0),
('secator', 'Secator', 'Control · Toughness',
 'A study in control, durability, and smart design choices under weight.',
 'Secator highlights the club''s focus on control, toughness, and smart design choices — a machine built to keep driving long after the first hit.',
 'images/secator-1600.jpg',
 '[{"key":"Focus","value":"Control & durability"},
   {"key":"Chassis","value":"Printed & machined"},
   {"key":"Drive","value":"2WD"},
   {"key":"Status","value":"Active"}]'::jsonb,
 '[{"path":"images/action-800.jpg","alt":"A UCCR driver at the arena"},
   {"path":"images/workshop-800.jpg","alt":"Bench work in the UCCR shop"}]'::jsonb,
 1);

-- ---------------------------------------------- the pit: timeline
insert into public.timeline (date_label, title, body, sort_order) values
('Spring Pro Tour', '12 lb podium finish',
 'The team took home a $3,500 purse in the 12 lb class — the club''s strongest showing on the Pro Tour so far.', 0),
('NHRL Worlds 2025', 'Cincinnati on the world stage',
 'A full crew made the trip to Worlds with machines built entirely in the UC shop.', 1),
('Ongoing', 'New builds in progress',
 'More bots, build logs, and match write-ups are on the way as we fill out this archive.', 2);

-- ---------------------------------------------- resources
insert into public.resources (title, description, icon, sort_order) values
('Build guides', 'CAD standards, assembly checklists, and design review templates.', 'fa-solid fa-screwdriver-wrench', 0),
('Competition prep', 'Safety checklists, pit flow, and match readiness steps.', 'fa-solid fa-flag-checkered', 1),
('Training library', 'Onboarding docs, skills training, and workshop resources.', 'fa-solid fa-graduation-cap', 2);

-- ---------------------------------------------- sponsors
insert into public.sponsors (name, logo_path, sort_order) values
('EXAIR',                 'images/sponsors/exair.png',    0),
('CADENAS PARTsolutions', 'images/sponsors/cadenas.png',  1),
('3Dfindit',              'images/sponsors/3dfindit.png', 2),
('Sensory Robotics',      'images/sponsors/sensory.png',  3);

-- ---------------------------------------------- photos
insert into public.gallery (slot, title, caption, image_path, alt, sort_order) values
('hero',   null, 'Robocat — 12 lb competitor', 'images/robocat-1600.jpg',     'Robocat, a UCCR competition robot', 0),
('hero',   null, 'NHRL Worlds 2025 crew',      'images/worlds-crew-1600.jpg', 'The UCCR crew at NHRL Worlds 2025', 1),
('hero',   null, 'Match day, box side',        'images/action-1600.jpg',      'A UCCR driver at the arena during a match', 2),
('pillar', 'Teamwork',    'Teach, learn, and work toward a common goal — nobody builds a winning bot alone.',        'images/team-800.jpg',    'The UCCR team together with their robots', 0),
('pillar', 'Education',   'Hands-on design, machining, and electronics for anyone willing to learn, regardless of background.', 'images/ben-800.jpg', 'A member fabricating robot parts in the shop', 1),
('pillar', 'Competition', 'Compete at the highest levels of combat robotics and show what Cincinnati engineering can do.', 'images/winning-800.jpg', 'UCCR members accepting a competition prize', 2);
