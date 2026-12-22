-- ====================================================================
-- MessMate - Staff Section & Complaint Resolution Migration
-- Run this script once in your Supabase SQL Editor on existing databases
-- ====================================================================

-- 1. Extend public.users for STAFF role & profile management
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS staff_role VARCHAR(100) DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS phone VARCHAR(30) DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE public.users
  ADD CONSTRAINT users_role_check CHECK (role IN ('student', 'staff', 'admin'));

CREATE INDEX IF NOT EXISTS idx_users_role_active ON public.users(role, is_active);

-- 2. Extend public.complaints for Staff assignment, progress & proof approval workflow
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS assigned_staff_id TEXT REFERENCES public.users(id) ON DELETE SET NULL;
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS assigned_staff_name VARCHAR(255) DEFAULT '';
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ;
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS progress_updates JSONB NOT NULL DEFAULT '[]'::JSONB;
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS resolution_description TEXT DEFAULT '';
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS resolution_media JSONB NOT NULL DEFAULT '[]'::JSONB;
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS resolution_submitted_at TIMESTAMPTZ;
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS approved_by TEXT REFERENCES public.users(id) ON DELETE SET NULL;
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS approved_by_name VARCHAR(255) DEFAULT '';
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS rejection_reason TEXT DEFAULT '';

ALTER TABLE public.complaints DROP CONSTRAINT IF EXISTS complaints_status_check;
ALTER TABLE public.complaints
  ADD CONSTRAINT complaints_status_check CHECK (
    status IN (
      'Pending',
      'Accepted',
      'Under Review',
      'In Progress',
      'RESOLVED_PENDING_APPROVAL',
      'Resolved',
      'Reopened',
      'Rejected',
      'Closed'
    )
  );

CREATE INDEX IF NOT EXISTS idx_complaints_assigned_staff ON public.complaints(assigned_staff_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status_created ON public.complaints(status, created_at DESC);

-- 3. Create public.notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
    id TEXT PRIMARY KEY DEFAULT ('notif_' || gen_random_uuid()::text),
    recipient_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    recipient_role VARCHAR(20) NOT NULL CHECK (recipient_role IN ('student', 'staff', 'admin')),
    type VARCHAR(60) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    complaint_id TEXT REFERENCES public.complaints(id) ON DELETE CASCADE,
    is_read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.notifications(recipient_id, is_read, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
