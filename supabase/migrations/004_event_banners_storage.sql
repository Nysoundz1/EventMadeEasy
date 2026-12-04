-- Create public 'event-banners' storage bucket for event cover images & flyers
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'event-banners',
  'event-banners',
  true,
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage RLS policies (SELECT + INSERT + UPDATE + DELETE)
DROP POLICY IF EXISTS "Public can view event banners" ON storage.objects;
CREATE POLICY "Public can view event banners"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'event-banners');

DROP POLICY IF EXISTS "Admin and staff can upload event banners" ON storage.objects;
CREATE POLICY "Admin and staff can upload event banners"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'event-banners'
    AND private.get_my_role() IN ('admin', 'staff')
  );

DROP POLICY IF EXISTS "Admin and staff can update event banners" ON storage.objects;
CREATE POLICY "Admin and staff can update event banners"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'event-banners'
    AND private.get_my_role() IN ('admin', 'staff')
  )
  WITH CHECK (
    bucket_id = 'event-banners'
    AND private.get_my_role() IN ('admin', 'staff')
  );

DROP POLICY IF EXISTS "Admin and staff can delete event banners" ON storage.objects;
CREATE POLICY "Admin and staff can delete event banners"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'event-banners'
    AND private.get_my_role() IN ('admin', 'staff')
  );
