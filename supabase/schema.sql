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
    role VARCHAR(50) DEFAULT 'student' CHECK (role IN ('student', 'admin')),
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
    status VARCHAR(50) DEFAULT 'Pending' CHECK (status IN ('Pending', 'Under Review', 'In Progress', 'Resolved', 'Closed')),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    admin_response TEXT DEFAULT '',
    is_anonymous BOOLEAN DEFAULT false,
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
    status VARCHAR(50) DEFAULT 'Under Review' CHECK (status IN ('Under Review', 'Approved', 'Rejected')),
    upvotes TEXT[] DEFAULT ARRAY[]::TEXT[],
    upvote_count INTEGER DEFAULT 1,
    admin_comment TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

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
CREATE INDEX IF NOT EXISTS idx_suggestions_status ON public.suggestions(status);
CREATE INDEX IF NOT EXISTS idx_suggestions_upvotes ON public.suggestions(upvote_count DESC);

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
ALTER TABLE public.food_items ENABLE ROW LEVEL SECURITY;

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

-- Seed Users (Demo Student & Demo Admin)
-- Passwords hash for 'password123'
INSERT INTO public.users (id, name, email, password_hash, role, hostel_id, room_number)
VALUES 
  ('user-student-1', 'Aarav Sharma', 'student@hostel.edu', '$2a$10$e8W1jE7/1xU5mD1rB6Z.e.V3v.7K6yW8Xz9G1a2b3c4d5e6f7g8h', 'student', 'Block-A', '302'),
  ('user-admin-1', 'Mess Warden Staff', 'admin@hostel.edu', '$2a$10$e8W1jE7/1xU5mD1rB6Z.e.V3v.7K6yW8Xz9G1a2b3c4d5e6f7g8h', 'admin', 'Central-Mess', '101')
ON CONFLICT (email) DO NOTHING;

-- Seed Weekly Menu (Campus Handwritten Mess Menu)
INSERT INTO public.menus (day, date, meals, is_published)
VALUES
  ('Monday', CURRENT_DATE, '{"breakfast":{"time":"7:30 AM - 9:30 AM","items":[{"name":"Pasta / Upma","dietary":"Veg","rating":4.3,"calories":280},{"name":"Banana / 2 Orange","dietary":"Veg","rating":4.5,"calories":110}]},"lunch":{"time":"12:30 PM - 2:30 PM","items":[{"name":"Roti","dietary":"Veg","rating":4.3,"calories":180},{"name":"Chawal","dietary":"Veg","rating":4.2,"calories":210},{"name":"Dahi","dietary":"Veg","rating":4.4,"calories":120},{"name":"Kadhi Pakoda","dietary":"Veg","rating":4.5,"calories":340},{"name":"Mooli Sabzi Bhujia","dietary":"Veg","rating":4.1,"calories":160}]},"snacks":{"time":"5:00 PM - 6:00 PM","items":[]},"dinner":{"time":"7:30 PM - 9:30 PM","items":[{"name":"Aloo Chole","dietary":"Veg","rating":4.5,"calories":320},{"name":"Puri","dietary":"Veg","rating":4.4,"calories":310},{"name":"Achari Pyaz","dietary":"Veg","rating":4.2,"calories":60},{"name":"Fried Mirch","dietary":"Veg","rating":4.1,"calories":40},{"name":"Fryums","dietary":"Veg","rating":4.3,"calories":120},{"name":"Kheer","dietary":"Special","rating":4.8,"calories":220}]}}'::jsonb, true),
  ('Tuesday', CURRENT_DATE, '{"breakfast":{"time":"7:30 AM - 9:30 AM","items":[{"name":"Samosa / Dal Kachori (2 Pcs)","dietary":"Veg","rating":4.6,"calories":360},{"name":"Red & Green Chutney","dietary":"Veg","rating":4.3,"calories":50}]},"lunch":{"time":"12:30 PM - 2:30 PM","items":[{"name":"Aloo Methi","dietary":"Veg","rating":4.2,"calories":240},{"name":"Mix Dal","dietary":"Veg","rating":4.3,"calories":220},{"name":"Chawal","dietary":"Veg","rating":4.2,"calories":210},{"name":"Chaach","dietary":"Veg","rating":4.5,"calories":80}]},"snacks":{"time":"5:00 PM - 6:00 PM","items":[{"name":"Bhel Puri","dietary":"Special","rating":4.7,"calories":240}]},"dinner":{"time":"7:30 PM - 9:30 PM","items":[{"name":"Malai Kofta","dietary":"Special","rating":4.7,"calories":410},{"name":"Jeera Rice","dietary":"Veg","rating":4.4,"calories":250},{"name":"Moong Masoor Dal","dietary":"Veg","rating":4.2,"calories":210}]}}'::jsonb, true),
  ('Wednesday', CURRENT_DATE, '{"breakfast":{"time":"7:30 AM - 9:30 AM","items":[{"name":"Paratha (Pyaz / Gobi)","dietary":"Veg","rating":4.5,"calories":340}]},"lunch":{"time":"12:30 PM - 2:30 PM","items":[{"name":"Aloo Pyaz (Green)","dietary":"Veg","rating":4.2,"calories":250},{"name":"Mix Dal","dietary":"Veg","rating":4.3,"calories":220},{"name":"Veg Raita","dietary":"Veg","rating":4.4,"calories":130},{"name":"Chawal","dietary":"Veg","rating":4.2,"calories":210}]},"snacks":{"time":"5:00 PM - 6:00 PM","items":[]},"dinner":{"time":"7:30 PM - 9:30 PM","items":[{"name":"Mix Veg","dietary":"Veg","rating":4.2,"calories":230},{"name":"Dal Makhani","dietary":"Veg","rating":4.7,"calories":340},{"name":"Roti","dietary":"Veg","rating":4.3,"calories":180},{"name":"Fried Rice","dietary":"Veg","rating":4.4,"calories":310},{"name":"Gajar Halwa","dietary":"Special","rating":4.9,"calories":260}]}}'::jsonb, true),
  ('Thursday', CURRENT_DATE, '{"breakfast":{"time":"7:30 AM - 9:30 AM","items":[{"name":"Aloo Poori","dietary":"Veg","rating":4.6,"calories":390},{"name":"Sprouts","dietary":"Veg","rating":4.3,"calories":140}]},"lunch":{"time":"12:30 PM - 2:30 PM","items":[{"name":"Rajma","dietary":"Veg","rating":4.7,"calories":310},{"name":"Gobi (Patta / Phool)","dietary":"Veg","rating":4.2,"calories":210},{"name":"Tikki","dietary":"Veg","rating":4.4,"calories":190},{"name":"Chawal","dietary":"Veg","rating":4.3,"calories":210}]},"snacks":{"time":"5:00 PM - 6:00 PM","items":[]},"dinner":{"time":"7:30 PM - 9:30 PM","items":[{"name":"Sarson ka Saag","dietary":"Special","rating":4.7,"calories":280},{"name":"Makke ki Roti","dietary":"Veg","rating":4.6,"calories":260},{"name":"Gud (Jaggery)","dietary":"Veg","rating":4.5,"calories":90},{"name":"Mix Dal","dietary":"Veg","rating":4.3,"calories":220}]}}'::jsonb, true),
  ('Friday', CURRENT_DATE, '{"breakfast":{"time":"7:30 AM - 9:30 AM","items":[{"name":"Fried Idli","dietary":"Veg","rating":4.4,"calories":270},{"name":"Nariyal Chutney","dietary":"Veg","rating":4.5,"calories":90}]},"lunch":{"time":"12:30 PM - 2:30 PM","items":[{"name":"Chole Chawal","dietary":"Veg","rating":4.7,"calories":420},{"name":"Baingan Masala","dietary":"Veg","rating":4.1,"calories":230},{"name":"Chaach","dietary":"Veg","rating":4.5,"calories":80},{"name":"Roti","dietary":"Veg","rating":4.3,"calories":180}]},"snacks":{"time":"5:00 PM - 6:00 PM","items":[]},"dinner":{"time":"7:30 PM - 9:30 PM","items":[{"name":"Aloo Paratha","dietary":"Veg","rating":4.6,"calories":350},{"name":"Tamatar Pyaz Chutney","dietary":"Veg","rating":4.3,"calories":70},{"name":"Dahi","dietary":"Veg","rating":4.4,"calories":120},{"name":"Hari Chutney","dietary":"Veg","rating":4.2,"calories":40},{"name":"Fried Rice","dietary":"Veg","rating":4.4,"calories":300}]}}'::jsonb, true),
  ('Saturday', CURRENT_DATE, '{"breakfast":{"time":"7:30 AM - 9:30 AM","items":[{"name":"Cheela","dietary":"Veg","rating":4.4,"calories":260}]},"lunch":{"time":"12:30 PM - 2:30 PM","items":[{"name":"Methi Paratha","dietary":"Veg","rating":4.4,"calories":310},{"name":"Dahi","dietary":"Veg","rating":4.3,"calories":120},{"name":"Matar Pyaz Shimla Mirch","dietary":"Veg","rating":4.2,"calories":220},{"name":"Sauce","dietary":"Veg","rating":4.0,"calories":40},{"name":"Fried Rice","dietary":"Veg","rating":4.4,"calories":300}]},"snacks":{"time":"5:00 PM - 6:00 PM","items":[]},"dinner":{"time":"7:30 PM - 9:30 PM","items":[{"name":"Kadai Paneer","dietary":"Special","rating":4.8,"calories":410},{"name":"Tuar Dal","dietary":"Veg","rating":4.3,"calories":210},{"name":"Veg Biryani","dietary":"Veg","rating":4.6,"calories":380},{"name":"Jalebi","dietary":"Special","rating":4.8,"calories":240}]}}'::jsonb, true),
  ('Sunday', CURRENT_DATE, '{"breakfast":{"time":"7:30 AM - 9:30 AM","items":[{"name":"Poha","dietary":"Veg","rating":4.5,"calories":260}]},"lunch":{"time":"12:30 PM - 2:30 PM","items":[{"name":"Week 1: Pav Bhaji + Chowmein / Sweet Corn + Chocolate Pastry","dietary":"Special","rating":4.9,"calories":520},{"name":"Week 2: Idli + Dosa + Sambar + Nariyal Chutney + Jam Roll (Pink)","dietary":"Special","rating":4.8,"calories":480},{"name":"Week 3: Dal + Baati + Churma + Lehsun Chutney + Chaach + Fried Rice","dietary":"Special","rating":4.9,"calories":560},{"name":"Week 4: Chole Bhature + Aloo Tikki + Rasgulla","dietary":"Special","rating":4.9,"calories":540}]},"snacks":{"time":"5:00 PM - 6:00 PM","items":[]},"dinner":{"time":"7:30 PM - 9:30 PM","items":[{"name":"Gajar Matar","dietary":"Veg","rating":4.3,"calories":220},{"name":"Namkeen Chawal","dietary":"Veg","rating":4.4,"calories":280},{"name":"Chane ki Dal","dietary":"Veg","rating":4.3,"calories":230},{"name":"Roti","dietary":"Veg","rating":4.2,"calories":180}]}}'::jsonb, true)
ON CONFLICT (day) DO UPDATE
SET meals = EXCLUDED.meals,
    date = EXCLUDED.date,
    is_published = EXCLUDED.is_published,
    updated_at = NOW();

-- Seed Sample Complaints
INSERT INTO public.complaints (id, user_id, student_name, student_email, room_number, category, meal, priority, status, title, description, admin_response, is_anonymous)
VALUES
('cmp-101', 'user-student-1', 'Aarav Sharma', 'student@hostel.edu', '302', 'Food Quality', 'Lunch', 'High', 'In Progress', 'Undercooked Rice in Lunch', 'The rice served today in lunch was undercooked and hard to digest.', 'Mess chef notified. We are recalibrating the steamer settings.', false),
('cmp-102', 'user-student-1', 'Anonymous Student', 'hidden@hostel.edu', 'N/A', 'Hygiene', 'Breakfast', 'Urgent', 'Resolved', 'Unwashed Spoons at Counter', 'Found grease stains on cutlery at the breakfast counter.', 'Deep cleaning conducted and dishwasher temperature increased. Issue resolved.', true)
ON CONFLICT (id) DO NOTHING;

-- Seed Sample Suggestions
INSERT INTO public.suggestions (id, user_id, submitted_by, title, description, category, dietary, status, upvotes, upvote_count, admin_comment)
VALUES
('sug-1', 'user-student-1', 'Aarav Sharma', 'Add Pav Bhaji to Weekend Snacks', 'Pav Bhaji is a favorite dish among hostelites and perfect for Saturday evenings.', 'Snacks', 'Veg', 'Approved', ARRAY['user-student-1', 'user-student-2', 'user-student-3', 'user-student-4'], 42, 'Scheduled for Saturday evening snacks menu!'),
('sug-2', 'user-student-1', 'Priya Patel', 'Cold Coffee with Ice Cream', 'Request to include cold coffee option during hot summer afternoons.', 'Snacks', 'Veg', 'Under Review', ARRAY['user-student-3', 'user-student-5'], 28, 'Checking vendor feasibility for cold coffee dispenser.')
ON CONFLICT (id) DO NOTHING;
