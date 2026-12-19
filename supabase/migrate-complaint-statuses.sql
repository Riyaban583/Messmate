-- Normalize legacy complaint statuses to the supported review workflow.
BEGIN;

ALTER TABLE public.complaints
DROP CONSTRAINT IF EXISTS complaints_status_check;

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

ALTER TABLE public.complaints
ALTER COLUMN status SET DEFAULT 'Pending';

ALTER TABLE public.complaints
ADD CONSTRAINT complaints_status_check
CHECK (status IN ('Pending', 'Under Review', 'Resolved', 'Rejected'));

COMMIT;
