-- Split anon vs authenticated policies on events and participants so anon never calls private.get_my_role()

DROP POLICY IF EXISTS "Events select published, staff, or owning organizer" ON public.events;

CREATE POLICY "Anon can view published events"
  ON public.events
  FOR SELECT
  TO anon
  USING (is_published = true);

CREATE POLICY "Authenticated can view published, staff, or owning organizer events"
  ON public.events
  FOR SELECT
  TO authenticated
  USING (
    is_published = true
    OR private.get_my_role() IN ('admin', 'staff')
    OR (private.get_my_role() = 'organizer' AND created_by = (SELECT auth.uid()))
  );

DROP POLICY IF EXISTS "Participants insert public online or staff" ON public.participants;

CREATE POLICY "Anon can register online for published active events"
  ON public.participants
  FOR INSERT
  TO anon
  WITH CHECK (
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
  );

CREATE POLICY "Authenticated can register online or staff insert participants"
  ON public.participants
  FOR INSERT
  TO authenticated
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
