-- Align complaints.status with the current UI while accepting legacy status values.
BEGIN;

ALTER TABLE public.complaints
DROP CONSTRAINT IF EXISTS complaints_status_check;

UPDATE public.complaints
SET status = 'Submitted'
WHERE status IS NULL OR status = 'Pending';

UPDATE public.complaints
SET status = 'Under Review'
WHERE status = 'Review';

UPDATE public.complaints
SET status = 'Resolved'
WHERE status = 'Closed';

ALTER TABLE public.complaints
ALTER COLUMN status SET DEFAULT 'Submitted';

ALTER TABLE public.complaints
ADD CONSTRAINT complaints_status_check
CHECK (status IN ('Pending', 'Submitted', 'Under Review', 'In Progress', 'Resolved', 'Closed', 'Rejected'));

COMMIT;
