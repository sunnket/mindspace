-- ============================================================================
-- Mindspace — Card Backgrounds, Preview Pin Spot & Preview Wallpaper migration
-- (Idempotent — safe to run repeatedly in the Supabase SQL Editor)
-- ============================================================================

-- 1. Ensure `canvases` has `theme_color` (Home card tint + scene),
--    `hero_pin` (pinned Continue preview center + zoom),
--    `hero_wallpaper` (custom uploaded wallpaper for the Continue preview box),
--    and `background` (per-board canvas theme).
alter table public.canvases add column if not exists theme_color    text;
alter table public.canvases add column if not exists hero_pin       jsonb;
alter table public.canvases add column if not exists hero_wallpaper jsonb;
alter table public.canvases add column if not exists background     jsonb;

-- 2. Ensure `canvas_objects` has `style` jsonb (in-canvas per-card `cardTint` and `cardPattern`).
alter table public.canvas_objects add column if not exists style jsonb default '{}'::jsonb;
