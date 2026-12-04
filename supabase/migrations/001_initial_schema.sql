-- EventMadeEasy Initial Database Schema, Indexes, Functions, Triggers & RLS Policies
-- Compatible with Supabase PostgreSQL

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE SCHEMA IF NOT EXISTS private;

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  email text,
  role text NOT NULL DEFAULT 'organizer' CHECK (role IN ('admin', 'staff', 'organizer')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Private SECURITY DEFINER helper to look up the authenticated user's role without RLS recursion
-- Stored in non-exposed 'private' schema and guarded by auth.uid()
CREATE OR REPLACE FUNCTION private.get_my_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN NULL
    ELSE (SELECT role FROM public.profiles WHERE id = auth.uid() LIMIT 1)
  END;
$$;

REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;
REVOKE ALL ON FUNCTION private.get_my_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.get_my_role() TO authenticated, service_role;

-- Automatically create a profile row whenever a new Supabase Auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data->>'full_name',
      NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), '')
    ),
    NEW.email,
    'organizer'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 2. EVENTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  category text NOT NULL CHECK (category IN ('Corporate', 'Social', 'Congregational', 'Workshop', 'Conference')),
  description text NOT NULL DEFAULT '',
  venue text NOT NULL,
  start_date timestamptz NOT NULL,
  end_date timestamptz NOT NULL,
  banner_url text,
  capacity integer NOT NULL DEFAULT 250 CHECK (capacity > 0),
  is_published boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'live', 'completed')),
  kiosk_pin text NOT NULL CHECK (char_length(kiosk_pin) BETWEEN 4 AND 6 AND kiosk_pin ~ '^[0-9]{4,6}$'),
  registration_sms_template text NOT NULL DEFAULT 'Hi {name}, you are registered for {event_name}! Ticket: {ticket_code}. Show this at check-in. - EventMadeEasy',
  welcome_sms_template text NOT NULL DEFAULT 'Welcome {name}! You are checked in for {event_name}. Enjoy the event! - EventMadeEasy',
  thank_you_sms_template text NOT NULL DEFAULT 'Thank you {name} for attending {event_name}! We appreciate your presence. - EventMadeEasy',
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT events_valid_dates CHECK (end_date >= start_date)
);

-- ============================================================================
-- 3. PARTICIPANTS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.generate_ticket_code()
RETURNS text
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
  i integer;
BEGIN
  LOOP
    code := 'EME-';
    FOR i IN 1..6 LOOP
      code := code || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.participants WHERE ticket_code = code);
  END LOOP;
  RETURN code;
END;
$$;

CREATE TABLE IF NOT EXISTS public.participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text NOT NULL,
  email text,
  organization text,
  ticket_code text NOT NULL UNIQUE DEFAULT public.generate_ticket_code(),
  registration_source text NOT NULL DEFAULT 'online' CHECK (registration_source IN ('online', 'onsite_kiosk', 'admin_import')),
  checked_in boolean NOT NULL DEFAULT false,
  checked_in_at timestamptz,
  welcome_sms_sent boolean NOT NULL DEFAULT false,
  thank_you_sms_sent boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT participants_event_phone_unique UNIQUE (event_id, phone)
);

-- ============================================================================
-- 4. SMS LOGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.sms_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE,
  participant_id uuid REFERENCES public.participants(id) ON DELETE SET NULL,
  recipient_phone text NOT NULL,
  message_type text NOT NULL CHECK (message_type IN ('registration', 'welcome', 'thank_you', 'custom')),
  message_body text NOT NULL,
  provider text NOT NULL,
  status text NOT NULL CHECK (status IN ('sent', 'failed', 'mocked')),
  provider_response jsonb,
  sent_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 5. BOOKING INQUIRIES ("Book Us" Leads)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.booking_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code text NOT NULL UNIQUE,
  client_name text NOT NULL,
  organization text,
  email text NOT NULL,
  phone text NOT NULL,
  event_type text NOT NULL,
  event_date date NOT NULL,
  expected_guests integer NOT NULL CHECK (expected_guests > 0),
  tablets_needed integer NOT NULL DEFAULT 2 CHECK (tablets_needed >= 1),
  notes text,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_events_slug ON public.events (slug);
CREATE INDEX IF NOT EXISTS idx_events_status_published ON public.events (status, is_published);
CREATE INDEX IF NOT EXISTS idx_events_start_date ON public.events (start_date);
CREATE INDEX IF NOT EXISTS idx_events_created_by ON public.events (created_by);

CREATE INDEX IF NOT EXISTS idx_participants_event_id ON public.participants (event_id);
CREATE INDEX IF NOT EXISTS idx_participants_event_checked_in ON public.participants (event_id, checked_in);
CREATE INDEX IF NOT EXISTS idx_participants_ticket_code ON public.participants (ticket_code);
CREATE INDEX IF NOT EXISTS idx_participants_event_source ON public.participants (event_id, registration_source);

CREATE INDEX IF NOT EXISTS idx_sms_logs_event_sent ON public.sms_logs (event_id, sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_sms_logs_participant_id ON public.sms_logs (participant_id);

CREATE INDEX IF NOT EXISTS idx_booking_inquiries_status_created ON public.booking_inquiries (status, created_at DESC);

-- ============================================================================
-- ROW-LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sms_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_inquiries ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
CREATE POLICY "Profiles select own or admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = (SELECT auth.uid()) OR private.get_my_role() = 'admin');

CREATE POLICY "Admins can update user profiles"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (private.get_my_role() = 'admin')
  WITH CHECK (private.get_my_role() = 'admin');

-- EVENTS POLICIES
CREATE POLICY "Events select published, staff, or owning organizer"
  ON public.events
  FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    OR private.get_my_role() IN ('admin', 'staff')
    OR (private.get_my_role() = 'organizer' AND created_by = (SELECT auth.uid()))
  );

CREATE POLICY "Admin and staff can insert events"
  ON public.events
  FOR INSERT
  TO authenticated
  WITH CHECK (private.get_my_role() IN ('admin', 'staff'));

CREATE POLICY "Admin and staff can update events"
  ON public.events
  FOR UPDATE
  TO authenticated
  USING (private.get_my_role() IN ('admin', 'staff'))
  WITH CHECK (private.get_my_role() IN ('admin', 'staff'));

CREATE POLICY "Admin and staff can delete events"
  ON public.events
  FOR DELETE
  TO authenticated
  USING (private.get_my_role() IN ('admin', 'staff'));

-- PARTICIPANTS POLICIES
CREATE POLICY "Participants select for staff or owning organizer"
  ON public.participants
  FOR SELECT
  TO authenticated
  USING (
    private.get_my_role() IN ('admin', 'staff')
    OR (
      private.get_my_role() = 'organizer'
      AND EXISTS (
        SELECT 1
        FROM public.events e
        WHERE e.id = event_id
          AND e.created_by = (SELECT auth.uid())
      )
    )
  );

CREATE POLICY "Participants insert public online or staff"
  ON public.participants
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    (
      registration_source = 'online'
      AND checked_in = false
      AND welcome_sms_sent = false
      AND thank_you_sms_sent = false
      AND EXISTS (
        SELECT 1
        FROM public.events e
        WHERE e.id = event_id
          AND e.is_published = true
          AND e.status IN ('upcoming', 'live')
      )
    )
    OR private.get_my_role() IN ('admin', 'staff')
  );

CREATE POLICY "Admin and staff can update participants"
  ON public.participants
  FOR UPDATE
  TO authenticated
  USING (private.get_my_role() IN ('admin', 'staff'))
  WITH CHECK (private.get_my_role() IN ('admin', 'staff'));

CREATE POLICY "Admin and staff can delete participants"
  ON public.participants
  FOR DELETE
  TO authenticated
  USING (private.get_my_role() IN ('admin', 'staff'));

-- SMS_LOGS POLICIES (Strictly admin / staff only)
CREATE POLICY "Admin and staff can view sms logs"
  ON public.sms_logs
  FOR SELECT
  TO authenticated
  USING (private.get_my_role() IN ('admin', 'staff'));

CREATE POLICY "Admin and staff can insert sms logs"
  ON public.sms_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (private.get_my_role() IN ('admin', 'staff'));

-- BOOKING_INQUIRIES POLICIES
CREATE POLICY "Public can submit new booking inquiries"
  ON public.booking_inquiries
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'new');

CREATE POLICY "Admins can view booking inquiries"
  ON public.booking_inquiries
  FOR SELECT
  TO authenticated
  USING (private.get_my_role() = 'admin');

CREATE POLICY "Admins can update booking inquiries"
  ON public.booking_inquiries
  FOR UPDATE
  TO authenticated
  USING (private.get_my_role() = 'admin')
  WITH CHECK (private.get_my_role() = 'admin');

CREATE POLICY "Admins can delete booking inquiries"
  ON public.booking_inquiries
  FOR DELETE
  TO authenticated
  USING (private.get_my_role() = 'admin');
