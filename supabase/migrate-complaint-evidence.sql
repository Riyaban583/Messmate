-- Run in the Supabase SQL editor using a database owner account.
BEGIN;

ALTER TABLE public.complaints
    ADD COLUMN IF NOT EXISTS evidence JSONB NOT NULL DEFAULT '[]'::JSONB;

ALTER TABLE public.suggestions
    ADD COLUMN IF NOT EXISTS evidence JSONB NOT NULL DEFAULT '[]'::JSONB;

ALTER TABLE public.complaints DROP CONSTRAINT IF EXISTS complaints_status_check;
ALTER TABLE public.suggestions DROP CONSTRAINT IF EXISTS suggestions_status_check;

UPDATE public.complaints
SET status = 'Pending'
WHERE status IS NULL OR status = 'Submitted';

UPDATE public.complaints
SET status = 'Under Review'
WHERE status IN ('Review', 'In Progress');

UPDATE public.complaints
SET status = 'Resolved'
WHERE status = 'Closed';

UPDATE public.complaints
SET status = 'Pending'
WHERE status NOT IN ('Pending', 'Under Review', 'Resolved', 'Rejected');

ALTER TABLE public.complaints ALTER COLUMN status SET DEFAULT 'Pending';
ALTER TABLE public.complaints
    ADD CONSTRAINT complaints_status_check
    CHECK (status IN ('Pending', 'Under Review', 'Resolved', 'Rejected'));

UPDATE public.suggestions
SET status = 'Implemented'
WHERE status = 'Planned';

UPDATE public.suggestions
SET status = 'Under Review'
WHERE status IS NULL
   OR status NOT IN ('Under Review', 'Approved', 'Rejected', 'Implemented');

ALTER TABLE public.suggestions ALTER COLUMN status SET DEFAULT 'Under Review';
ALTER TABLE public.suggestions
    ADD CONSTRAINT suggestions_status_check
    CHECK (status IN ('Under Review', 'Approved', 'Rejected', 'Implemented'));

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'messmate-evidence',
    'messmate-evidence',
    false,
    15728640,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
)
ON CONFLICT (id) DO UPDATE SET
    public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

COMMIT;
