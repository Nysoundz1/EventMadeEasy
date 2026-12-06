-- Portfolio & Past Events Showcase Schema, Storage Bucket, RLS Policies & Starter Placeholders

CREATE TABLE IF NOT EXISTS public.portfolio_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  entry_type text NOT NULL CHECK (entry_type IN ('event', 'portfolio')),
  title text NOT NULL,
  category text NOT NULL CHECK (char_length(trim(category)) BETWEEN 2 AND 60),
  client_name text NOT NULL DEFAULT '',
  venue text NOT NULL DEFAULT '',
  event_date date,
  summary text NOT NULL DEFAULT '',
  story text NOT NULL DEFAULT '',
  impact_highlights text[] NOT NULL DEFAULT '{}'::text[],
  services_delivered text[] NOT NULL DEFAULT '{}'::text[],
  cover_image_url text,
  gallery_urls text[] NOT NULL DEFAULT '{}'::text[],
  video_url text,
  is_featured boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT portfolio_gallery_max_six CHECK (coalesce(array_length(gallery_urls, 1), 0) <= 6)
);

CREATE INDEX IF NOT EXISTS portfolio_items_published_order_idx
  ON public.portfolio_items (is_published, is_featured DESC, display_order ASC, event_date DESC NULLS LAST, created_at DESC);

CREATE INDEX IF NOT EXISTS portfolio_items_entry_type_idx
  ON public.portfolio_items (entry_type);

CREATE INDEX IF NOT EXISTS portfolio_items_created_by_idx
  ON public.portfolio_items (created_by);

CREATE OR REPLACE FUNCTION private.set_portfolio_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_portfolio_items_updated_at ON public.portfolio_items;
CREATE TRIGGER set_portfolio_items_updated_at
  BEFORE UPDATE ON public.portfolio_items
  FOR EACH ROW
  EXECUTE FUNCTION private.set_portfolio_updated_at();

ALTER TABLE public.portfolio_items ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.portfolio_items FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.portfolio_items TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.portfolio_items TO authenticated;
GRANT ALL ON public.portfolio_items TO service_role;

DROP POLICY IF EXISTS "Public can view published portfolio items, admins view all" ON public.portfolio_items;
CREATE POLICY "Public can view published portfolio items, admins view all"
  ON public.portfolio_items
  FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    OR (SELECT private.get_my_role()) = 'admin'
  );

DROP POLICY IF EXISTS "Only admins can insert portfolio items" ON public.portfolio_items;
CREATE POLICY "Only admins can insert portfolio items"
  ON public.portfolio_items
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.get_my_role()) = 'admin');

DROP POLICY IF EXISTS "Only admins can update portfolio items" ON public.portfolio_items;
CREATE POLICY "Only admins can update portfolio items"
  ON public.portfolio_items
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.get_my_role()) = 'admin')
  WITH CHECK ((SELECT private.get_my_role()) = 'admin');

DROP POLICY IF EXISTS "Only admins can delete portfolio items" ON public.portfolio_items;
CREATE POLICY "Only admins can delete portfolio items"
  ON public.portfolio_items
  FOR DELETE
  TO authenticated
  USING ((SELECT private.get_my_role()) = 'admin');

-- Dedicated public read / admin-write storage bucket for portfolio cover & gallery images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'portfolio-media',
  'portfolio-media',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view portfolio media" ON storage.objects;
CREATE POLICY "Public can view portfolio media"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'portfolio-media');

DROP POLICY IF EXISTS "Only admins can upload portfolio media" ON storage.objects;
CREATE POLICY "Only admins can upload portfolio media"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'portfolio-media'
    AND (SELECT private.get_my_role()) = 'admin'
  );

DROP POLICY IF EXISTS "Only admins can update portfolio media" ON storage.objects;
CREATE POLICY "Only admins can update portfolio media"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'portfolio-media'
    AND (SELECT private.get_my_role()) = 'admin'
  )
  WITH CHECK (
    bucket_id = 'portfolio-media'
    AND (SELECT private.get_my_role()) = 'admin'
  );

DROP POLICY IF EXISTS "Only admins can delete portfolio media" ON storage.objects;
CREATE POLICY "Only admins can delete portfolio media"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'portfolio-media'
    AND (SELECT private.get_my_role()) = 'admin'
  );

-- Seed 4 starter placeholder entries (2 Events We've Been Part Of + 2 Portfolio Projects)
INSERT INTO public.portfolio_items (
  slug,
  entry_type,
  title,
  category,
  client_name,
  venue,
  event_date,
  summary,
  story,
  impact_highlights,
  services_delivered,
  cover_image_url,
  gallery_urls,
  video_url,
  is_featured,
  is_published,
  display_order
)
VALUES
  (
    'accra-executive-leadership-summit',
    'event',
    'Accra Executive Leadership Summit',
    'Conference',
    'West Africa Leadership Forum',
    'Kempinski Hotel Gold Coast City, Accra',
    '2026-10-18',
    'Full onsite digital registration, mounted tablet check-in stands, and instant welcome SMS alerts for 850+ executives.',
    'Edit this placeholder from your Admin Portfolio console with your real event recap, upload up to 6 event photos, and add a highlight video link. Our onsite engineering and ushering setup eliminated paper registration bottlenecks across all VIP and general admission entrances.',
    ARRAY['850+ Guests Checked In', '6 Mounted Kiosk Stands', '99.4% SMS Delivery'],
    ARRAY['Online Registration', 'Tablet Check-In Kiosks', 'Automated Welcome SMS', 'Executive Report'],
    NULL,
    ARRAY[]::text[],
    NULL,
    true,
    true,
    1
  ),
  (
    'annual-kingdom-convocation',
    'event',
    'Annual Kingdom Convocation & Revival',
    'Congregational',
    'Grace Covenant Assembly',
    'National Theatre, Accra',
    '2026-09-12',
    'High-throughput multi-gate attendee verification and walk-in registration powered by synced tablets and instant SMS.',
    'Replace this sample story with highlights from a congregational gathering or convention you powered. Pre-registered delegates checked in within seconds by name or phone number while first-time guests were registered cleanly at walk-in stands.',
    ARRAY['1,400+ Delegates Verified', '8 Fast-Track Entry Gates', 'Zero Paper Queues'],
    ARRAY['Bulk CSV Guest Import', 'Onsite Walk-In Capture', 'Welcome & Thank-You SMS'],
    NULL,
    ARRAY[]::text[],
    NULL,
    true,
    true,
    2
  ),
  (
    'corporate-agm-checkin-deployment',
    'portfolio',
    'Corporate AGM & Shareholder Check-In Suite',
    'Corporate',
    'Meridian Financial Group',
    'Movenpick Ambassador Hotel, Accra',
    '2026-08-24',
    'Turnkey PIN-locked kiosk hardware deployment, live quorum tracking, and printable executive attendance audit.',
    'Showcase a flagship deployment or client project here. Upload setup photos showing your tablet stands, custom registration flow, and real-time analytics snapshot delivered to board stakeholders immediately after closing.',
    ARRAY['Under 8s Avg Check-In', '4 PIN-Locked Tablet Stands', 'Live Quorum Reporting'],
    ARRAY['Hardware Rental & Stands', 'PIN-Locked Kiosk Mode', 'Live Turnout Analytics'],
    NULL,
    ARRAY[]::text[],
    NULL,
    true,
    true,
    3
  ),
  (
    'tech-founders-ecosystem-mixer',
    'portfolio',
    'Tech Founders & Creators Summit Portal',
    'Workshop',
    'NextGen Ecosystem Partners',
    'Osu Innovation Hub, Accra',
    '2026-07-15',
    'Custom branded registration workflow, automated QR credential dispatch, and post-event SMS follow-up campaign.',
    'Use this portfolio project slot to highlight bespoke digital event workflows, registration portals, or production engagements. Update the client name, venue, impact metrics, gallery photos, and video reel link directly inside Admin.',
    ARRAY['320+ Builders Registered', 'Instant Digital QR Passes', 'Automated Post-Event Blast'],
    ARRAY['Branded Registration Portal', 'Digital QR Passes', 'Thank-You SMS Campaign'],
    NULL,
    ARRAY[]::text[],
    NULL,
    true,
    true,
    4
  )
ON CONFLICT (slug) DO NOTHING;
