-- ============================================================================
-- Mindspace — Card Backgrounds & Continue Preview Pin Spot migration
-- (Idempotent — safe to run repeatedly in the Supabase SQL Editor)
-- ============================================================================

-- 1. Ensure `canvases` has `theme_color` (stores Home card tint + scene, e.g. 'coral::amour'),
--    `hero_pin` (stores pinned Continue preview center + zoom: {"x": ..., "y": ..., "zoom": ...}),
--    and `background` (per-board canvas theme).
alter table public.canvases add column if not exists theme_color text;
alter table public.canvases add column if not exists hero_pin    jsonb;
alter table public.canvases add column if not exists background  jsonb;

-- 2. Ensure `canvas_objects` has `style` jsonb (stores in-canvas per-card `cardTint` and `cardPattern`).
alter table public.canvas_objects add column if not exists style jsonb default '{}'::jsonb;
