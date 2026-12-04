-- Update default SMS templates on public.events to EventWithNexGenDS
ALTER TABLE public.events
  ALTER COLUMN registration_sms_template SET DEFAULT 'Hi {name}, you are registered for {event_name}! Ticket: {ticket_code}. Show this at check-in. - EventWithNexGenDS',
  ALTER COLUMN welcome_sms_template SET DEFAULT 'Welcome {name}! You are checked in for {event_name}. Enjoy the event! - EventWithNexGenDS',
  ALTER COLUMN thank_you_sms_template SET DEFAULT 'Thank you {name} for attending {event_name}! We appreciate your presence. - EventWithNexGenDS';

UPDATE public.events
SET
  registration_sms_template = replace(registration_sms_template, '- EventMadeEasy', '- EventWithNexGenDS'),
  welcome_sms_template = replace(welcome_sms_template, '- EventMadeEasy', '- EventWithNexGenDS'),
  thank_you_sms_template = replace(thank_you_sms_template, '- EventMadeEasy', '- EventWithNexGenDS')
WHERE
  registration_sms_template LIKE '%- EventMadeEasy'
  OR welcome_sms_template LIKE '%- EventMadeEasy'
  OR thank_you_sms_template LIKE '%- EventMadeEasy';
