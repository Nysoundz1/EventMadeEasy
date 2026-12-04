-- EventMadeEasy Seed Data
-- Run after 001_initial_schema.sql to populate 3 sample events, participants, SMS logs, and booking inquiries.
--
-- ============================================================================
-- ADMIN BOOTSTRAP INSTRUCTIONS:
-- 1. Create a user via Supabase Auth (Authentication -> Users -> Add User)
-- 2. Promote that user to 'admin' by running:
--    UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin@example.com';
-- ============================================================================

-- 1. Sample Events (1 Live, 2 Upcoming)
INSERT INTO public.events (
  id,
  slug,
  title,
  category,
  description,
  venue,
  start_date,
  end_date,
  banner_url,
  capacity,
  is_published,
  status,
  kiosk_pin,
  registration_sms_template,
  welcome_sms_template,
  thank_you_sms_template
)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'ghana-fintech-enterprise-summit-2026',
    'Ghana FinTech & Enterprise Summit 2026',
    'Conference',
    'West Africa''s premier gathering for payment innovators, banking executives, compliance leaders, and enterprise founders. Featuring keynote fireside chats, regulatory panels, and high-throughput digital check-in powered by EventMadeEasy.',
    'Kempinski Hotel Gold Coast City, Accra',
    date_trunc('day', now()) + interval '8 hours',
    date_trunc('day', now()) + interval '18 hours',
    NULL,
    450,
    true,
    'live',
    '2026',
    'Hi {name}, your seat for {event_name} is confirmed! Ticket: {ticket_code}. Present this code at the Kempinski check-in desk. - EventMadeEasy',
    'Welcome {name}! You are checked in for {event_name}. Enjoy the summit sessions! - EventMadeEasy',
    'Thank you {name} for attending {event_name}! Slides and highlights will be emailed shortly. - EventMadeEasy'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'grace-glory-annual-convocation-2026',
    'Grace & Glory Annual Convocation 2026',
    'Congregational',
    'Three days of worship, leadership impartation, and community fellowship bringing together pastors, ministry workers, and congregation members from across Greater Accra and Kumasi.',
    'National Theatre Auditorium, Accra',
    date_trunc('day', now()) + interval '6 days 9 hours',
    date_trunc('day', now()) + interval '6 days 17 hours',
    NULL,
    1200,
    true,
    'upcoming',
    '4321',
    'Blessings {name}! You are registered for {event_name}. Your pass code is {ticket_code}. See you at the Auditorium! - EventMadeEasy',
    'Welcome {name}! You are checked in for {event_name}. May you have a blessed time! - EventMadeEasy',
    'Thank you {name} for fellowshipping with us at {event_name}! Grace and peace to you. - EventMadeEasy'
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'apex-corporate-leadership-forum-2026',
    'Apex Corporate Leadership & HR Forum',
    'Corporate',
    'An executive afternoon workshop and networking reception focused on modern workforce analytics, hybrid team culture, and operational excellence for C-suite and People Ops leaders.',
    'Labadi Beach Hotel, La, Accra',
    date_trunc('day', now()) + interval '14 days 10 hours',
    date_trunc('day', now()) + interval '14 days 16 hours',
    NULL,
    180,
    true,
    'upcoming',
    '8899',
    'Hello {name}, you are registered for {event_name}. Ticket Code: {ticket_code}. Valet & registration open at 9:30 AM. - EventMadeEasy',
    'Welcome {name}! You are checked in for {event_name}. Enjoy the forum! - EventMadeEasy',
    'Thank you {name} for joining {event_name}! We look forward to connecting again soon. - EventMadeEasy'
  )
ON CONFLICT (slug) DO NOTHING;

-- 2. Sample Participants for the Live Event (staggered check-in times for realistic analytics)
INSERT INTO public.participants (
  id,
  event_id,
  full_name,
  phone,
  email,
  organization,
  ticket_code,
  registration_source,
  checked_in,
  checked_in_at,
  welcome_sms_sent,
  thank_you_sms_sent,
  created_at
)
VALUES
  ('22222222-2222-4222-8222-222222222101', '11111111-1111-4111-8111-111111111101', 'Kwame Mensah', '+233244101001', 'kwame.mensah@paystack-gh.example', 'Zeepay Ghana', 'EME-1001', 'online', true, date_trunc('day', now()) + interval '8 hours 10 minutes', true, false, now() - interval '5 days'),
  ('22222222-2222-4222-8222-222222222102', '11111111-1111-4111-8111-111111111101', 'Abena Osei-Bonsu', '+233208101002', 'abena@ecobank-gh.example', 'Ecobank Ghana', 'EME-1002', 'online', true, date_trunc('day', now()) + interval '8 hours 25 minutes', true, false, now() - interval '4 days'),
  ('22222222-2222-4222-8222-222222222103', '11111111-1111-4111-8111-111111111101', 'Kofi Boateng', '+233554101003', 'kboateng@hubtel-partner.example', 'Accra Digital Ventures', 'EME-1003', 'onsite_kiosk', true, date_trunc('day', now()) + interval '8 hours 45 minutes', true, false, date_trunc('day', now()) + interval '8 hours 45 minutes'),
  ('22222222-2222-4222-8222-222222222104', '11111111-1111-4111-8111-111111111101', 'Akosua Darko', '+233277101004', 'akosua.darko@mtn.example', 'MTN MoMo', 'EME-1004', 'online', true, date_trunc('day', now()) + interval '9 hours 05 minutes', true, false, now() - interval '4 days'),
  ('22222222-2222-4222-8222-222222222105', '11111111-1111-4111-8111-111111111101', 'Yaw Adjei', '+233249101005', 'yaw.adjei@fbn.example', 'FirstBank Ghana', 'EME-1005', 'online', true, date_trunc('day', now()) + interval '9 hours 18 minutes', true, false, now() - interval '3 days'),
  ('22222222-2222-4222-8222-222222222106', '11111111-1111-4111-8111-111111111101', 'Esi Hammond', '+233501101006', 'esi@kpmg-gh.example', 'KPMG Ghana', 'EME-1006', 'onsite_kiosk', true, date_trunc('day', now()) + interval '9 hours 35 minutes', true, false, date_trunc('day', now()) + interval '9 hours 35 minutes'),
  ('22222222-2222-4222-8222-222222222107', '11111111-1111-4111-8111-111111111101', 'Nana Ama Serwaa', '+233241101007', 'nana.ama@stanbic.example', 'Stanbic Bank', 'EME-1007', 'admin_import', true, date_trunc('day', now()) + interval '9 hours 50 minutes', true, false, now() - interval '2 days'),
  ('22222222-2222-4222-8222-222222222108', '11111111-1111-4111-8111-111111111101', 'Samuel Tetteh', '+233262101008', 'stetteh@fidelity.example', 'Fidelity Bank', 'EME-1008', 'online', true, date_trunc('day', now()) + interval '10 hours 12 minutes', true, false, now() - interval '3 days'),
  ('22222222-2222-4222-8222-222222222109', '11111111-1111-4111-8111-111111111101', 'Efua Quartey', '+233202101009', 'efua@kpmg-gh.example', 'KPMG Ghana', 'EME-1009', 'onsite_kiosk', true, date_trunc('day', now()) + interval '10 hours 30 minutes', true, false, date_trunc('day', now()) + interval '10 hours 30 minutes'),
  ('22222222-2222-4222-8222-222222222110', '11111111-1111-4111-8111-111111111101', 'Daniel Owusu', '+233543101010', 'dowusu@expresspay.example', 'ExpressPay Ghana', 'EME-1010', 'online', true, date_trunc('day', now()) + interval '10 hours 45 minutes', true, false, now() - interval '2 days'),
  ('22222222-2222-4222-8222-222222222111', '11111111-1111-4111-8111-111111111101', 'Maame Efua Sackey', '+233245101011', 'maame@mtn.example', 'MTN MoMo', 'EME-1011', 'online', true, date_trunc('day', now()) + interval '11 hours 15 minutes', true, false, now() - interval '1 day'),
  ('22222222-2222-4222-8222-222222222112', '11111111-1111-4111-8111-111111111101', 'Emmanuel Nkrumah', '+233591101012', 'enkrumah@ghipss.example', 'GhIPSS', 'EME-1012', 'admin_import', true, date_trunc('day', now()) + interval '11 hours 40 minutes', true, false, now() - interval '1 day'),
  ('22222222-2222-4222-8222-222222222113', '11111111-1111-4111-8111-111111111101', 'Priscilla Appiah', '+233209101013', 'priscilla@calbank.example', 'CalBank', 'EME-1013', 'online', false, NULL, false, false, now() - interval '2 days'),
  ('22222222-2222-4222-8222-222222222114', '11111111-1111-4111-8111-111111111101', 'Michael Agyemang', '+233248101014', 'magyemang@absa.example', 'Absa Bank Ghana', 'EME-1014', 'online', false, NULL, false, false, now() - interval '1 day'),
  ('22222222-2222-4222-8222-222222222115', '11111111-1111-4111-8111-111111111101', 'Beatrice Lamptey', '+233557101015', 'blamptey@pwc-gh.example', 'PwC Ghana', 'EME-1015', 'online', false, NULL, false, false, now() - interval '12 hours'),
  -- Upcoming Event 2 (Congregational)
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111102', 'Pastor Isaac Amoako', '+233244202001', 'isaac@graceassembly.example', 'Grace Assembly Tema', 'EME-2001', 'online', false, NULL, false, false, now() - interval '3 days'),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111102', 'Deaconess Comfort Asante', '+233207202002', 'comfort@graceassembly.example', 'Grace Assembly Accra', 'EME-2002', 'online', false, NULL, false, false, now() - interval '2 days'),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111102', 'Josephine Kyei', '+233551202003', 'jkyei@kumasi-chapel.example', 'Kumasi Central Chapel', 'EME-2003', 'admin_import', false, NULL, false, false, now() - interval '1 day'),
  -- Upcoming Event 3 (Corporate)
  ('22222222-2222-4222-8222-222222222301', '11111111-1111-4111-8111-111111111103', 'Nii Lante Vanderpuye', '+233243303001', 'niilante@goldfields.example', 'GoldFields HR', 'EME-3001', 'online', false, NULL, false, false, now() - interval '2 days'),
  ('22222222-2222-4222-8222-222222222302', '11111111-1111-4111-8111-111111111103', 'Sandra Boadi', '+233261303002', 'sandra@tullow-gh.example', 'Tullow People Ops', 'EME-3002', 'online', false, NULL, false, false, now() - interval '1 day')
ON CONFLICT (event_id, phone) DO NOTHING;

-- 3. Sample SMS Logs
INSERT INTO public.sms_logs (
  id,
  event_id,
  participant_id,
  recipient_phone,
  message_type,
  message_body,
  provider,
  status,
  provider_response,
  sent_at
)
VALUES
  (
    '33333333-3333-4333-8333-333333333101',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222101',
    '+233244101001',
    'welcome',
    'Welcome Kwame Mensah! You are checked in for Ghana FinTech & Enterprise Summit 2026. Enjoy the summit sessions! - EventMadeEasy',
    'mock',
    'mocked',
    '{"mode": "seed", "note": "Initial seeded check-in SMS"}'::jsonb,
    date_trunc('day', now()) + interval '8 hours 10 minutes'
  ),
  (
    '33333333-3333-4333-8333-333333333102',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222102',
    '+233208101002',
    'welcome',
    'Welcome Abena Osei-Bonsu! You are checked in for Ghana FinTech & Enterprise Summit 2026. Enjoy the summit sessions! - EventMadeEasy',
    'mock',
    'mocked',
    '{"mode": "seed", "note": "Initial seeded check-in SMS"}'::jsonb,
    date_trunc('day', now()) + interval '8 hours 25 minutes'
  ),
  (
    '33333333-3333-4333-8333-333333333103',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222103',
    '+233554101003',
    'welcome',
    'Welcome Kofi Boateng! You are checked in for Ghana FinTech & Enterprise Summit 2026. Enjoy the summit sessions! - EventMadeEasy',
    'mock',
    'mocked',
    '{"mode": "seed", "note": "Initial seeded walk-in SMS"}'::jsonb,
    date_trunc('day', now()) + interval '8 hours 45 minutes'
  ),
  (
    '33333333-3333-4333-8333-333333333104',
    '11111111-1111-4111-8111-111111111102',
    '22222222-2222-4222-8222-222222222201',
    '+233244202001',
    'registration',
    'Blessings Pastor Isaac Amoako! You are registered for Grace & Glory Annual Convocation 2026. Your pass code is EME-2001. See you at the Auditorium! - EventMadeEasy',
    'mock',
    'mocked',
    '{"mode": "seed", "note": "Initial seeded online registration confirmation"}'::jsonb,
    now() - interval '3 days'
  )
ON CONFLICT (id) DO NOTHING;

-- 4. Sample "Book Us" Inquiries
INSERT INTO public.booking_inquiries (
  id,
  reference_code,
  client_name,
  organization,
  email,
  phone,
  event_type,
  event_date,
  expected_guests,
  tablets_needed,
  notes,
  status,
  created_at
)
VALUES
  (
    '44444444-4444-4444-8444-444444444101',
    'BK-7841',
    'Rev. Jonathan Quarshie',
    'Harvest Chapel International',
    'jquarshie@harvestchapel.example',
    '+233244889900',
    'Congregational',
    (current_date + interval '21 days')::date,
    900,
    6,
    'Need 6 tablet stands split across 3 main sanctuary gates plus post-event SMS blast.',
    'new',
    now() - interval '4 hours'
  ),
  (
    '44444444-4444-4444-8444-444444444102',
    'BK-7825',
    'Patricia Osei-Mensah',
    'Ghana Chamber of Commerce',
    'patricia@gncci.example',
    '+233209776655',
    'Corporate',
    (current_date + interval '35 days')::date,
    400,
    3,
    'Annual AGM requiring VIP pre-registration import and instant PDF report within 2 hours of closing.',
    'contacted',
    now() - interval '2 days'
  ),
  (
    '44444444-4444-4444-8444-444444444103',
    'BK-7790',
    'Kojo & Ama Boateng',
    'Private Celebration',
    'kojoboateng@private.example',
    '+233558443322',
    'Social',
    (current_date + interval '48 days')::date,
    300,
    2,
    'Wedding reception guest verification and welcome SMS at East Legon marquee.',
    'confirmed',
    now() - interval '5 days'
  )
ON CONFLICT (reference_code) DO NOTHING;
