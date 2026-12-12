-- Remove seeded menu ratings and known sample activity from an existing database.
-- Real rows in public.feedbacks are intentionally preserved.
BEGIN;

UPDATE public.menus AS menu
SET meals = (
  SELECT COALESCE(
    jsonb_object_agg(
      meal.key,
      CASE
        WHEN jsonb_typeof(meal.value -> 'items') = 'array' THEN
          jsonb_set(
            meal.value,
            '{items}',
            COALESCE(
              (
                SELECT jsonb_agg(item.value - 'rating')
                FROM jsonb_array_elements(meal.value -> 'items') AS item(value)
              ),
              '[]'::jsonb
            ),
            true
          )
        ELSE meal.value
      END
    ),
    '{}'::jsonb
  )
  FROM jsonb_each(menu.meals) AS meal(key, value)
)
WHERE jsonb_typeof(menu.meals) = 'object';

DELETE FROM public.suggestions
WHERE id IN ('sug-1', 'sug-2');

DELETE FROM public.complaints
WHERE id IN ('cmp-101', 'cmp-102');

COMMIT;
