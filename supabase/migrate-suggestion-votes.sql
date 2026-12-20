BEGIN;

CREATE TABLE IF NOT EXISTS public.suggestion_votes (
    suggestion_id TEXT NOT NULL REFERENCES public.suggestions(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (suggestion_id, user_id)
);

ALTER TABLE public.suggestion_votes ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON TABLE public.suggestion_votes TO service_role;

INSERT INTO public.suggestion_votes (suggestion_id, user_id)
SELECT DISTINCT s.id, vote.user_id
FROM public.suggestions AS s
CROSS JOIN LATERAL unnest(COALESCE(s.upvotes, ARRAY[]::TEXT[])) AS vote(user_id)
JOIN public.users AS u ON u.id = vote.user_id
ON CONFLICT (suggestion_id, user_id) DO NOTHING;

UPDATE public.suggestions AS s
SET upvote_count = (
    SELECT COUNT(*)::INTEGER
    FROM public.suggestion_votes AS v
    WHERE v.suggestion_id = s.id
);

CREATE OR REPLACE FUNCTION public.update_suggestion_upvote_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.suggestions
        SET upvote_count = COALESCE(upvote_count, 0) + 1
        WHERE id = NEW.suggestion_id;
        RETURN NEW;
    END IF;

    UPDATE public.suggestions
    SET upvote_count = GREATEST(upvote_count - 1, 0)
    WHERE id = OLD.suggestion_id;
    RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS suggestion_votes_update_count ON public.suggestion_votes;
CREATE TRIGGER suggestion_votes_update_count
AFTER INSERT OR DELETE ON public.suggestion_votes
FOR EACH ROW EXECUTE FUNCTION public.update_suggestion_upvote_count();

NOTIFY pgrst, 'reload schema';

COMMIT;
