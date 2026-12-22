-- ====================================================================
-- MessMate - Complete Supabase PostgreSQL Database Schema & Seed Script
-- Description: Database setup script for MessMate Hostel Mess System
-- Instructions: Copy and paste this entire script into your Supabase SQL Editor and click 'Run'.
-- ====================================================================

-- Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- --------------------------------------------------------------------
-- 1. USERS TABLE
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
    id TEXT PRIMARY KEY DEFAULT ('usr_' || gen_random_uuid()::text),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'student' CHECK (role IN ('student', 'staff', 'admin')),
    staff_role VARCHAR(100) DEFAULT '',
    phone VARCHAR(30) DEFAULT '',
    is_active BOOLEAN NOT NULL DEFAULT true,
    hostel_id VARCHAR(100) DEFAULT 'Block-A',
    room_number VARCHAR(50) DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 2. MENUS TABLE (Weekly Mess Menu)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.menus (
    id TEXT PRIMARY KEY DEFAULT ('menu_' || gen_random_uuid()::text),
    day VARCHAR(20) UNIQUE NOT NULL CHECK (day IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')),
    date DATE,
    meals JSONB NOT NULL,
    is_published BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 3. FEEDBACKS TABLE (Daily Meal Ratings)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.feedbacks (
    id TEXT PRIMARY KEY DEFAULT ('fb_' || gen_random_uuid()::text),
    user_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
    user_name VARCHAR(255) DEFAULT 'Student',
    food_name VARCHAR(255) NOT NULL,
    meal_type VARCHAR(50) DEFAULT 'General',
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    comment TEXT DEFAULT '',
    date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 4. COMPLAINTS TABLE (Support & Issue Tickets)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.complaints (
    id TEXT PRIMARY KEY DEFAULT ('cmp_' || floor(extract(epoch from now()))::text),
    user_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
    student_name VARCHAR(255) NOT NULL,
    student_email VARCHAR(255) NOT NULL,
    room_number VARCHAR(50) DEFAULT 'N/A',
    category VARCHAR(100) NOT NULL,
    meal VARCHAR(50) DEFAULT 'General',
    priority VARCHAR(20) DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
    status VARCHAR(50) DEFAULT 'Pending' CHECK (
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
    ),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    admin_response TEXT DEFAULT '',
    is_anonymous BOOLEAN DEFAULT false,
    evidence JSONB NOT NULL DEFAULT '[]'::JSONB,
    assigned_staff_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
    assigned_staff_name VARCHAR(255) DEFAULT '',
    accepted_at TIMESTAMPTZ,
    progress_updates JSONB NOT NULL DEFAULT '[]'::JSONB,
    resolution_description TEXT DEFAULT '',
    resolution_media JSONB NOT NULL DEFAULT '[]'::JSONB,
    resolution_submitted_at TIMESTAMPTZ,
    approved_by TEXT REFERENCES public.users(id) ON DELETE SET NULL,
    approved_by_name VARCHAR(255) DEFAULT '',
    approved_at TIMESTAMPTZ,
    rejection_reason TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

-- --------------------------------------------------------------------
-- 5. SUGGESTIONS TABLE (Community Dish Suggestions & Upvotes)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.suggestions (
    id TEXT PRIMARY KEY DEFAULT ('sug_' || gen_random_uuid()::text),
    user_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
    submitted_by VARCHAR(255) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100) NOT NULL,
    dietary VARCHAR(50) DEFAULT 'Veg',
    status VARCHAR(50) DEFAULT 'Under Review' CHECK (status IN ('Under Review', 'Approved', 'Rejected', 'Implemented')),
    upvotes TEXT[] DEFAULT ARRAY[]::TEXT[],
    upvote_count INTEGER DEFAULT 0,
    admin_comment TEXT DEFAULT '',
    evidence JSONB NOT NULL DEFAULT '[]'::JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- A unique row per suggestion and student prevents duplicate upvotes.
CREATE TABLE IF NOT EXISTS public.suggestion_votes (
    suggestion_id TEXT NOT NULL REFERENCES public.suggestions(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (suggestion_id, user_id)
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

-- --------------------------------------------------------------------
-- 6. FOOD_ITEMS TABLE (Food Catalog)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.food_items (
    id TEXT PRIMARY KEY DEFAULT ('food_' || gen_random_uuid()::text),
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    dietary VARCHAR(50) DEFAULT 'Veg',
    default_calories INTEGER DEFAULT 0,
    default_protein INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- INDEXES FOR PERFORMANCE
-- --------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_feedbacks_date ON public.feedbacks(date);
CREATE INDEX IF NOT EXISTS idx_feedbacks_food_name ON public.feedbacks(food_name);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_assigned_staff ON public.complaints(assigned_staff_id, status);
CREATE INDEX IF NOT EXISTS idx_users_role_active ON public.users(role, is_active);
CREATE INDEX IF NOT EXISTS idx_suggestions_status ON public.suggestions(status);
CREATE INDEX IF NOT EXISTS idx_suggestions_upvotes ON public.suggestions(upvote_count DESC);

-- --------------------------------------------------------------------
-- 7. NOTIFICATIONS TABLE
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
    id TEXT PRIMARY KEY DEFAULT ('notif_' || gen_random_uuid()::text),
    recipient_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    recipient_role VARCHAR(30) NOT NULL CHECK (recipient_role IN ('student', 'staff', 'admin')),
    type VARCHAR(80) NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    complaint_id TEXT REFERENCES public.complaints(id) ON DELETE CASCADE,
    is_read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.notifications(recipient_id, is_read, created_at DESC);

-- --------------------------------------------------------------------
-- ROW LEVEL SECURITY
-- The backend uses a server-only Supabase secret/service-role key, which
-- bypasses RLS. Do not grant public access to these tables.
-- --------------------------------------------------------------------
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suggestion_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Permissive public policies for API backend access
DROP POLICY IF EXISTS "Public Read Access Menus" ON public.menus;
DROP POLICY IF EXISTS "Public All Access Menus" ON public.menus;
CREATE POLICY "Public Read Access Menus" ON public.menus FOR SELECT USING (true);
CREATE POLICY "Public All Access Menus" ON public.menus FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public Read Access Users" ON public.users;
DROP POLICY IF EXISTS "Public All Access Users" ON public.users;
CREATE POLICY "Public Read Access Users" ON public.users FOR SELECT USING (true);
CREATE POLICY "Public All Access Users" ON public.users FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public All Access Feedbacks" ON public.feedbacks;
CREATE POLICY "Public All Access Feedbacks" ON public.feedbacks FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public All Access Complaints" ON public.complaints;
CREATE POLICY "Public All Access Complaints" ON public.complaints FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public All Access Suggestions" ON public.suggestions;
CREATE POLICY "Public All Access Suggestions" ON public.suggestions FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public All Access Food Items" ON public.food_items;
CREATE POLICY "Public All Access Food Items" ON public.food_items FOR ALL USING (true) WITH CHECK (true);

-- --------------------------------------------------------------------
-- SEED DATA SETUP
-- --------------------------------------------------------------------

-- Seed Weekly Menu
INSERT INTO public.menus (day, date, meals, is_published)
VALUES
(
  'Monday', '2026-08-31',
  '{
    "breakfast": {"time": "7:30 AM - 9:30 AM", "items": [{"name": "Aloo Paratha with Curd", "dietary": "Veg", "calories": 340}, {"name": "Boiled Eggs / Omelette", "dietary": "Non-Veg", "calories": 180}, {"name": "Tea & Coffee", "dietary": "Veg", "calories": 80}]},
    "lunch": {"time": "12:30 PM - 2:30 PM", "items": [{"name": "Rajma Chawal", "dietary": "Veg", "calories": 450}, {"name": "Jeera Rice & Tandoori Roti", "dietary": "Veg", "calories": 280}, {"name": "Mixed Veg Salad & Boondi Raita", "dietary": "Veg", "calories": 120}]},
    "snacks": {"time": "5:00 PM - 6:00 PM", "items": [{"name": "Samosa with Mint Chutney", "dietary": "Veg", "calories": 250}, {"name": "Hot Masala Chai", "dietary": "Veg", "calories": 90}]},
    "dinner": {"time": "7:30 PM - 9:30 PM", "items": [{"name": "Paneer Butter Masala", "dietary": "Veg", "calories": 420}, {"name": "Chicken Curry (Optional)", "dietary": "Non-Veg", "calories": 480}, {"name": "Dal Tadka & Steamed Rice", "dietary": "Veg", "calories": 310}, {"name": "Gulab Jamun", "dietary": "Special", "calories": 220}]}
  }'::jsonb, true
),
(
  'Tuesday', '2026-09-01',
  '{
    "breakfast": {"time": "7:30 AM - 9:30 AM", "items": [{"name": "Idli Sambar & Coconut Chutney", "dietary": "Veg", "calories": 280}, {"name": "Vada", "dietary": "Veg", "calories": 210}]},
    "lunch": {"time": "12:30 PM - 2:30 PM", "items": [{"name": "Kadhi Pakoda", "dietary": "Veg", "calories": 380}, {"name": "Aloo Gobi & Plain Paratha", "dietary": "Veg", "calories": 320}]},
    "snacks": {"time": "5:00 PM - 6:00 PM", "items": [{"name": "Bread Pakoda", "dietary": "Veg", "calories": 290}, {"name": "Coffee", "dietary": "Veg", "calories": 85}]},
    "dinner": {"time": "7:30 PM - 9:30 PM", "items": [{"name": "Egg Curry / Malai Kofta", "dietary": "Non-Veg", "calories": 390}, {"name": "Jeera Rice & Chapati", "dietary": "Veg", "calories": 290}]}
  }'::jsonb, true
),
(
  'Wednesday', '2026-09-02',
  '{
    "breakfast": {"time": "7:30 AM - 9:30 AM", "items": [{"name": "Poha with Sev & Peanuts", "dietary": "Veg", "calories": 260}, {"name": "Boiled Eggs", "dietary": "Non-Veg", "calories": 150}]},
    "lunch": {"time": "12:30 PM - 2:30 PM", "items": [{"name": "Chole Bhature", "dietary": "Special", "calories": 550}, {"name": "Pulao & Onion Salad", "dietary": "Veg", "calories": 310}]},
    "snacks": {"time": "5:00 PM - 6:00 PM", "items": [{"name": "Pav Bhaji", "dietary": "Veg", "calories": 380}, {"name": "Tea", "dietary": "Veg", "calories": 80}]},
    "dinner": {"time": "7:30 PM - 9:30 PM", "items": [{"name": "Butter Chicken", "dietary": "Non-Veg", "calories": 510}, {"name": "Paneer Tikka Masala", "dietary": "Special", "calories": 430}, {"name": "Naan & Rice", "dietary": "Veg", "calories": 320}]}
  }'::jsonb, true
),
(
  'Thursday', '2026-09-03',
  '{
    "breakfast": {"time": "7:30 AM - 9:30 AM", "items": [{"name": "Masala Dosa with Sambhar", "dietary": "Veg", "calories": 320}]},
    "lunch": {"time": "12:30 PM - 2:30 PM", "items": [{"name": "Dal Makhani & Shahi Paneer", "dietary": "Veg", "calories": 460}]},
    "snacks": {"time": "5:00 PM - 6:00 PM", "items": [{"name": "Veg Cutlet & Tea", "dietary": "Veg", "calories": 230}]},
    "dinner": {"time": "7:30 PM - 9:30 PM", "items": [{"name": "Mix Veg Sabzi & Rice", "dietary": "Veg", "calories": 290}]}
  }'::jsonb, true
),
(
  'Friday', '2026-09-04',
  '{
    "breakfast": {"time": "7:30 AM - 9:30 AM", "items": [{"name": "Puri Bhaji", "dietary": "Veg", "calories": 410}]},
    "lunch": {"time": "12:30 PM - 2:30 PM", "items": [{"name": "Hyderabadi Veg Biryani", "dietary": "Veg", "calories": 440}]},
    "snacks": {"time": "5:00 PM - 6:00 PM", "items": [{"name": "French Fries & Coffee", "dietary": "Veg", "calories": 310}]},
    "dinner": {"time": "7:30 PM - 9:30 PM", "items": [{"name": "Fish Curry / Kadai Paneer", "dietary": "Non-Veg", "calories": 430}]}
  }'::jsonb, true
),
(
  'Saturday', '2026-09-05',
  '{
    "breakfast": {"time": "7:30 AM - 9:30 AM", "items": [{"name": "Uttapam with Chutney", "dietary": "Veg", "calories": 290}]},
    "lunch": {"time": "12:30 PM - 2:30 PM", "items": [{"name": "Bhindi Masala & Dal Fry", "dietary": "Veg", "calories": 310}]},
    "snacks": {"time": "5:00 PM - 6:00 PM", "items": [{"name": "Maggi Noodles & Tea", "dietary": "Veg", "calories": 340}]},
    "dinner": {"time": "7:30 PM - 9:30 PM", "items": [{"name": "Special Veg Thali", "dietary": "Special", "calories": 480}]}
  }'::jsonb, true
),
(
  'Sunday', '2026-09-06',
  '{
    "breakfast": {"time": "7:30 AM - 9:30 AM", "items": [{"name": "Chole Kulche", "dietary": "Special", "calories": 470}]},
    "lunch": {"time": "12:30 PM - 2:30 PM", "items": [{"name": "Chicken Biryani / Paneer Biryani", "dietary": "Special", "calories": 560}, {"name": "Raita & Ice Cream", "dietary": "Special", "calories": 190}]},
    "snacks": {"time": "5:00 PM - 6:00 PM", "items": [{"name": "Pastry & Cold Coffee", "dietary": "Special", "calories": 260}]},
    "dinner": {"time": "7:30 PM - 9:30 PM", "items": [{"name": "Light Khichdi & Papad", "dietary": "Veg", "calories": 230}]}
  }'::jsonb, true
)
ON CONFLICT (day) DO UPDATE SET meals = EXCLUDED.meals, date = EXCLUDED.date;

-- Weekly menu based on the handwritten menu card
INSERT INTO public.menus (day, date, meals, is_published)
VALUES
  ('Monday', CURRENT_DATE, '{"breakfast":{"time":"7:30 AM - 9:30 AM","items":[{"name":"Pasta / Upma","dietary":"Veg","calories":300},{"name":"Banana","dietary":"Veg","calories":300},{"name":"Orange","dietary":"Veg","calories":300}]},"lunch":{"time":"12:30 PM - 2:30 PM","items":[{"name":"Roti, Rice & Curd","dietary":"Veg","calories":300},{"name":"Kadhi Pakoda","dietary":"Veg","calories":300},{"name":"Radish Salad","dietary":"Veg","calories":300}]},"snacks":{"time":"5:00 PM - 6:00 PM","items":[{"name":"Tea","dietary":"Veg","calories":300},{"name":"Biscuits","dietary":"Veg","calories":300},{"name":"Bhelpuri","dietary":"Veg","calories":300}]},"dinner":{"time":"7:30 PM - 9:30 PM","items":[{"name":"Aloo Chole","dietary":"Veg","calories":300},{"name":"Puri","dietary":"Veg","calories":300},{"name":"Achari Onion","dietary":"Veg","calories":300},{"name":"Fried Chilli","dietary":"Veg","calories":300},{"name":"Kheer","dietary":"Veg","calories":300}]}}'::jsonb, true),
  ('Tuesday', CURRENT_DATE, '{"breakfast":{"time":"7:30 AM - 9:30 AM","items":[{"name":"Samosa / Aloo Kachori","dietary":"Veg","calories":300},{"name":"Red & Green Chutney","dietary":"Veg","calories":300}]},"lunch":{"time":"12:30 PM - 2:30 PM","items":[{"name":"Aloo Methi","dietary":"Veg","calories":300},{"name":"Mixed Dal","dietary":"Veg","calories":300},{"name":"Rice","dietary":"Veg","calories":300}]},"snacks":{"time":"5:00 PM - 6:00 PM","items":[{"name":"Tea","dietary":"Veg","calories":300},{"name":"Biscuits","dietary":"Veg","calories":300},{"name":"Bhelpuri","dietary":"Veg","calories":300},{"name":"Moth Puri","dietary":"Veg","calories":300}]},"dinner":{"time":"7:30 PM - 9:30 PM","items":[{"name":"Malai Kofta","dietary":"Veg","calories":300},{"name":"Jeera Rice","dietary":"Veg","calories":300},{"name":"Moong-Masoor Dal","dietary":"Veg","calories":300}]}}'::jsonb, true),
  ('Wednesday', CURRENT_DATE, '{"breakfast":{"time":"7:30 AM - 9:30 AM","items":[{"name":"Paratha (Onion / Gobi)","dietary":"Veg","calories":300}]},"lunch":{"time":"12:30 PM - 2:30 PM","items":[{"name":"Aloo Palak","dietary":"Veg","calories":300},{"name":"Mixed Dal","dietary":"Veg","calories":300},{"name":"Veg Pulao","dietary":"Veg","calories":300},{"name":"Rice","dietary":"Veg","calories":300}]},"snacks":{"time":"5:00 PM - 6:00 PM","items":[{"name":"Tea","dietary":"Veg","calories":300},{"name":"Biscuits","dietary":"Veg","calories":300},{"name":"Bhelpuri","dietary":"Veg","calories":300}]},"dinner":{"time":"7:30 PM - 9:30 PM","items":[{"name":"Mixed Veg","dietary":"Veg","calories":300},{"name":"Dal Makhani","dietary":"Veg","calories":300},{"name":"Roti & Rice","dietary":"Veg","calories":300},{"name":"Gajar Halwa","dietary":"Veg","calories":300}]}}'::jsonb, true),
  ('Thursday', CURRENT_DATE, '{"breakfast":{"time":"7:30 AM - 9:30 AM","items":[{"name":"Aloo Puri","dietary":"Veg","calories":300},{"name":"Raita","dietary":"Veg","calories":300}]},"lunch":{"time":"12:30 PM - 2:30 PM","items":[{"name":"Rajma","dietary":"Veg","calories":300},{"name":"Cabbage Sabzi","dietary":"Veg","calories":300},{"name":"Rice","dietary":"Veg","calories":300}]},"snacks":{"time":"5:00 PM - 6:00 PM","items":[{"name":"Tea","dietary":"Veg","calories":300},{"name":"Biscuits","dietary":"Veg","calories":300},{"name":"Bhelpuri","dietary":"Veg","calories":300}]},"dinner":{"time":"7:30 PM - 9:30 PM","items":[{"name":"Matar Paneer","dietary":"Veg","calories":300},{"name":"Chole Dal","dietary":"Veg","calories":300},{"name":"Jeera Rice","dietary":"Veg","calories":300},{"name":"Roti","dietary":"Veg","calories":300},{"name":"Masoor Dal","dietary":"Veg","calories":300},{"name":"Makki Roti","dietary":"Veg","calories":300},{"name":"Gur","dietary":"Veg","calories":300}]}}'::jsonb, true),
  ('Friday', CURRENT_DATE, '{"breakfast":{"time":"7:30 AM - 9:30 AM","items":[{"name":"Fried Idli","dietary":"Veg","calories":300},{"name":"Coconut Chutney","dietary":"Veg","calories":300}]},"lunch":{"time":"12:30 PM - 2:30 PM","items":[{"name":"Chole Rice","dietary":"Veg","calories":300},{"name":"Dal","dietary":"Veg","calories":300},{"name":"Roti","dietary":"Veg","calories":300}]},"snacks":{"time":"5:00 PM - 6:00 PM","items":[{"name":"Tea","dietary":"Veg","calories":300},{"name":"Biscuits","dietary":"Veg","calories":300},{"name":"Bhelpuri","dietary":"Veg","calories":300}]},"dinner":{"time":"7:30 PM - 9:30 PM","items":[{"name":"Aloo Paratha","dietary":"Veg","calories":300},{"name":"Tomato-Onion Chutney","dietary":"Veg","calories":300},{"name":"Curd","dietary":"Veg","calories":300},{"name":"Green Chutney","dietary":"Veg","calories":300},{"name":"Fried Rice","dietary":"Veg","calories":300}]}}'::jsonb, true),
  ('Saturday', CURRENT_DATE, '{"breakfast":{"time":"7:30 AM - 9:30 AM","items":[{"name":"Cheela","dietary":"Veg","calories":300}]},"lunch":{"time":"12:30 PM - 2:30 PM","items":[{"name":"Methi Paratha","dietary":"Veg","calories":300},{"name":"Curd","dietary":"Veg","calories":300},{"name":"Matar Paneer","dietary":"Veg","calories":300},{"name":"Chutney","dietary":"Veg","calories":300},{"name":"Fried Rice","dietary":"Veg","calories":300}]},"snacks":{"time":"5:00 PM - 6:00 PM","items":[{"name":"Tea","dietary":"Veg","calories":300},{"name":"Biscuits","dietary":"Veg","calories":300},{"name":"Bhelpuri","dietary":"Veg","calories":300}]},"dinner":{"time":"7:30 PM - 9:30 PM","items":[{"name":"Kadai Paneer","dietary":"Veg","calories":300},{"name":"Toor Dal","dietary":"Veg","calories":300},{"name":"Veg Biryani","dietary":"Veg","calories":300}]}}'::jsonb, true),
  ('Sunday', CURRENT_DATE, '{"breakfast":{"time":"7:30 AM - 9:30 AM","items":[{"name":"Poha","dietary":"Veg","calories":300}]},"lunch":{"time":"12:30 PM - 2:30 PM","items":[{"name":"Pav Bhaji","dietary":"Veg","calories":300},{"name":"Idli & Dosa with Sambar","dietary":"Veg","calories":300},{"name":"Dal Baati Churma","dietary":"Veg","calories":300},{"name":"Chole Matar & Aloo Tikki","dietary":"Veg","calories":300},{"name":"Golgappe","dietary":"Veg","calories":300}]},"snacks":{"time":"5:00 PM - 6:00 PM","items":[{"name":"Tea","dietary":"Veg","calories":300},{"name":"Biscuits","dietary":"Veg","calories":300},{"name":"Bhelpuri","dietary":"Veg","calories":300}]},"dinner":{"time":"7:30 PM - 9:30 PM","items":[{"name":"Gajar Matar","dietary":"Veg","calories":300},{"name":"Mixed Rice","dietary":"Veg","calories":300},{"name":"Chana Dal","dietary":"Veg","calories":300},{"name":"Roti","dietary":"Veg","calories":300}]}}'::jsonb, true)
ON CONFLICT (day) DO UPDATE
SET meals = EXCLUDED.meals,
    date = EXCLUDED.date,
    is_published = EXCLUDED.is_published,
    updated_at = NOW();

-- Feedback and suggestions are intentionally not seeded. Only user-submitted data is shown.
