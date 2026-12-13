-- Only for isolated development project wbxlizkygiyckmlrjkjh. Production requires separate owner-approved review.
-- Apply only after the corresponding images/plants assets are in the served checkout.
-- Idempotent: preserve any newer photos already assigned to a robot.
BEGIN;
UPDATE public.bots b SET image_path=v.path
FROM (VALUES
  ('plants-8900n113','images/plants/8900n113.webp'),
  ('plants-beebo','images/plants/beebo.webp'),
  ('plants-bert','images/plants/bert.webp'),
  ('plants-dan','images/plants/dan.webp'),
  ('plants-goomba','images/plants/goomba.webp'),
  ('plants-minimike','images/plants/minimike.webp'),
  ('plants-noconstraints','images/plants/noconstraints.webp'),
  ('plants-treb','images/plants/treb.webp'),
  ('plants-wabbit-jr','images/plants/wabbit-jr.webp'),
  ('plants-whirligig','images/plants/whirligig.webp'),
  ('plants-zach','images/plants/zach.webp'),
  ('plants-balboni','images/plants/balboni.webp'),
  ('plants-crazy-x','images/plants/crazy-x.webp'),
  ('plants-exodus','images/plants/exodus.webp'),
  ('plants-midnight-sun','images/plants/midnight-sun.webp')
) AS v(slug,path)
WHERE b.slug=v.slug AND b.competition_class='plants' AND (b.image_path IS NULL OR b.image_path='')
RETURNING b.name,b.slug,b.image_path;
COMMIT;
