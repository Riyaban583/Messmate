-- Normalize legacy complaint statuses to the supported four-step workflow.
BEGIN;

ALTER TABLE public.complaints
DROP CONSTRAINT IF EXISTS complaints_status_check;

UPDATE public.complaints
SET status = 'Pending'
WHERE status IS NULL OR status IN ('Submitted', 'Rejected');

UPDATE public.complaints
SET status = 'Under Review'
WHERE status = 'Review';

UPDATE public.complaints
SET status = 'Resolved'
WHERE status = 'Closed';

UPDATE public.complaints
SET status = 'Pending'
WHERE status NOT IN ('Pending', 'Under Review', 'In Progress', 'Resolved');

ALTER TABLE public.complaints
ALTER COLUMN status SET DEFAULT 'Pending';

ALTER TABLE public.complaints
ADD CONSTRAINT complaints_status_check
CHECK (status IN ('Pending', 'Under Review', 'In Progress', 'Resolved'));

COMMIT;
