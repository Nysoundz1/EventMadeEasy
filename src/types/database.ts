export type UserRole = "admin" | "staff" | "organizer";

export type EventCategory =
  | "Corporate"
  | "Social"
  | "Congregational"
  | "Workshop"
  | "Conference";

export type EventStatus = "upcoming" | "live" | "completed";

export type RegistrationSource = "online" | "onsite_kiosk" | "admin_import";

export type SmsMessageType = "registration" | "welcome" | "thank_you" | "custom";

export type SmsStatus = "sent" | "failed" | "mocked";

export type BookingStatus =
  | "new"
  | "contacted"
  | "confirmed"
  | "completed"
  | "cancelled";

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  role: UserRole;
  created_at: string;
}

export interface EventRecord {
  id: string;
  slug: string;
  title: string;
  category: EventCategory;
  description: string;
  venue: string;
  start_date: string;
  end_date: string;
  banner_url: string | null;
  capacity: number;
  is_published: boolean;
  status: EventStatus;
  kiosk_pin: string;
  registration_sms_template: string;
  welcome_sms_template: string;
  thank_you_sms_template: string;
  created_by: string | null;
  created_at: string;
}

export type PublicEvent = Omit<
  EventRecord,
  "kiosk_pin" | "registration_sms_template" | "welcome_sms_template" | "thank_you_sms_template" | "created_by"
> & {
  registered_count?: number;
  checked_in_count?: number;
};

export interface Participant {
  id: string;
  event_id: string;
  full_name: string;
  phone: string;
  email: string | null;
  organization: string | null;
  ticket_code: string;
  registration_source: RegistrationSource;
  checked_in: boolean;
  checked_in_at: string | null;
  welcome_sms_sent: boolean;
  thank_you_sms_sent: boolean;
  created_at: string;
}

export interface SmsLog {
  id: string;
  event_id: string | null;
  participant_id: string | null;
  recipient_phone: string;
  message_type: SmsMessageType;
  message_body: string;
  provider: string;
  status: SmsStatus;
  provider_response: Record<string, unknown> | null;
  sent_at: string;
}

export interface BookingInquiry {
  id: string;
  reference_code: string;
  client_name: string;
  organization: string | null;
  email: string;
  phone: string;
  event_type: string;
  event_date: string;
  expected_guests: number;
  tablets_needed: number;
  notes: string | null;
  status: BookingStatus;
  created_at: string;
}

export interface EventWithStats extends EventRecord {
  registered_count: number;
  checked_in_count: number;
  sms_sent_count: number;
}

export type PortfolioEntryType = "event" | "portfolio";

export interface PortfolioItem {
  id: string;
  slug: string;
  entry_type: PortfolioEntryType;
  title: string;
  category: string;
  client_name: string;
  venue: string;
  event_date: string | null;
  summary: string;
  story: string;
  impact_highlights: string[];
  services_delivered: string[];
  cover_image_url: string | null;
  gallery_urls: string[];
  video_url: string | null;
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export type PublicPortfolioItem = Omit<
  PortfolioItem,
  "created_by" | "updated_at"
>;
