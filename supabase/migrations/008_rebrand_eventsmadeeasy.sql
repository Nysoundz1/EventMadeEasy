-- Update default SMS templates on public.events to EventsMadeEasy
ALTER TABLE public.events
  ALTER COLUMN registration_sms_template SET DEFAULT 'Hi {name}, you are registered for {event_name}! Ticket: {ticket_code}. Show this at check-in. - EventsMadeEasy',
  ALTER COLUMN welcome_sms_template SET DEFAULT 'Welcome {name}! You are checked in for {event_name}. Enjoy the event! - EventsMadeEasy',
  ALTER COLUMN thank_you_sms_template SET DEFAULT 'Thank you {name} for attending {event_name}! We appreciate your presence. - EventsMadeEasy';

UPDATE public.events
SET
  registration_sms_template = regexp_replace(registration_sms_template, '- EventWithNexGenDS$|- EventMadeEasy$', '- EventsMadeEasy'),
  welcome_sms_template = regexp_replace(welcome_sms_template, '- EventWithNexGenDS$|- EventMadeEasy$', '- EventsMadeEasy'),
  thank_you_sms_template = regexp_replace(thank_you_sms_template, '- EventWithNexGenDS$|- EventMadeEasy$', '- EventsMadeEasy')
WHERE
  registration_sms_template LIKE '%- EventWithNexGenDS'
  OR welcome_sms_template LIKE '%- EventWithNexGenDS'
  OR thank_you_sms_template LIKE '%- EventWithNexGenDS'
  OR registration_sms_template LIKE '%- EventMadeEasy'
  OR welcome_sms_template LIKE '%- EventMadeEasy'
  OR thank_you_sms_template LIKE '%- EventMadeEasy';
