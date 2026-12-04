import type { PublicEvent } from "@/types/database";

const now = new Date();
const startOfToday = new Date(
  now.getFullYear(),
  now.getMonth(),
  now.getDate(),
  8,
  0,
  0
);
const endOfToday = new Date(
  now.getFullYear(),
  now.getMonth(),
  now.getDate(),
  18,
  0,
  0
);

function addDays(base: Date, days: number, hour: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

export const SAMPLE_PUBLIC_EVENTS: PublicEvent[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    slug: "ghana-fintech-enterprise-summit-2026",
    title: "Ghana FinTech & Enterprise Summit 2026",
    category: "Conference",
    description:
      "West Africa's premier gathering for payment innovators, banking executives, compliance leaders, and enterprise founders. Featuring keynote fireside chats, regulatory panels, and high-throughput digital check-in powered by EventWithNexGenDS.",
    venue: "Kempinski Hotel Gold Coast City, Accra",
    start_date: startOfToday.toISOString(),
    end_date: endOfToday.toISOString(),
    banner_url: null,
    capacity: 450,
    is_published: true,
    status: "live",
    created_at: addDays(now, -14, 9),
    registered_count: 342,
    checked_in_count: 289,
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    slug: "grace-glory-annual-convocation-2026",
    title: "Grace & Glory Annual Convocation 2026",
    category: "Congregational",
    description:
      "Three days of worship, leadership impartation, and community fellowship bringing together pastors, ministry workers, and congregation members from across Greater Accra and Kumasi.",
    venue: "National Theatre Auditorium, Accra",
    start_date: addDays(now, 6, 9),
    end_date: addDays(now, 6, 17),
    banner_url: null,
    capacity: 1200,
    is_published: true,
    status: "upcoming",
    created_at: addDays(now, -10, 10),
    registered_count: 684,
    checked_in_count: 0,
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    slug: "apex-corporate-leadership-forum-2026",
    title: "Apex Corporate Leadership & HR Forum",
    category: "Corporate",
    description:
      "An executive afternoon workshop and networking reception focused on modern workforce analytics, hybrid team culture, and operational excellence for C-suite and People Ops leaders.",
    venue: "Labadi Beach Hotel, La, Accra",
    start_date: addDays(now, 14, 10),
    end_date: addDays(now, 14, 16),
    banner_url: null,
    capacity: 180,
    is_published: true,
    status: "upcoming",
    created_at: addDays(now, -7, 11),
    registered_count: 118,
    checked_in_count: 0,
  },
];

export const TRUSTED_PARTNERS = [
  "Accra Chamber of Commerce",
  "Gold Coast FinTech Forum",
  "Harvest Ministries Network",
  "Apex Corporate Africa",
  "Labadi Executive Suites",
  "West Africa HR Summit",
];
