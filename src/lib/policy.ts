import { getPublicContactInfo, getSiteUrl } from "@/lib/env";

export type PolicyDocSlug = "policy" | "privacy" | "terms";

export interface PolicyHighlight {
  label: string;
  value: string;
  detail: string;
}

export interface PolicySection {
  id: string;
  title: string;
  summary: string;
  clauses: string[];
}

export interface PolicyDocument {
  slug: PolicyDocSlug;
  path: `/${PolicyDocSlug}`;
  navLabel: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  highlights: PolicyHighlight[];
  sections: PolicySection[];
}

export const POLICY_LAST_UPDATED = "December 14, 2026";

/**
 * Generates a WhatsApp/Email-ready summary message linking to the public Service Policy.
 */
export function buildClientPolicyShareText(
  siteUrl: string,
  contact: ReturnType<typeof getPublicContactInfo>
): string {
  const policyUrl = `${siteUrl.replace(/\/+$/, "")}/policy`;
  return [
    "Hello! Here is the official EventsMadeEasy (NextGen Digital Solutions) Service & Engagement Policy:",
    policyUrl,
    "",
    "Key Summary:",
    "• Payment: 50% booking deposit locks your event date, hardware & SMS allocation; 50% balance is due before or on event day prior to gate setup.",
    "• Rescheduling & Cancellation: Free one-time reschedule with 7+ days written notice; deposits are non-refundable within 7 days of the event.",
    "• Privacy & Security: Protected under Ghana Data Protection Act, 2012 (Act 843) with strict role-based organizer ownership.",
    "",
    `Questions? Reply here, email ${contact.email}, or call ${contact.phone}.`,
  ].join("\n");
}

/**
 * Returns structured content for all three EventsMadeEasy public policy documents.
 */
export function getPolicyDocuments(): Record<PolicyDocSlug, PolicyDocument> {
  const contact = getPublicContactInfo();
  const siteUrl = getSiteUrl();

  const policy: PolicyDocument = {
    slug: "policy",
    path: "/policy",
    navLabel: "Service Policy",
    eyebrow: "Client Engagement & Operations",
    title: "Service & Booking Policy",
    subtitle:
      "Clear commercial, operational, hardware, SMS, and data protection standards governing EventsMadeEasy onsite event deployments and platform packages.",
    lastUpdated: POLICY_LAST_UPDATED,
    highlights: [
      {
        label: "Booking Deposit",
        value: "50% Upfront",
        detail: "Locks event date, tablet hardware, and SMS allocation.",
      },
      {
        label: "Balance Due",
        value: "Before / Event Day",
        detail: "Remaining 50% settled prior to gate commissioning.",
      },
      {
        label: "Rescheduling",
        value: "7+ Days Notice",
        detail: "Free date move once; deposit non-refundable under 7 days.",
      },
      {
        label: "Data Standard",
        value: "Ghana Act 843",
        detail: "Strict organizer ownership with role-based access control.",
      },
    ],
    sections: [
      {
        id: "scope-of-service",
        title: "1. Scope of Service & Deliverables",
        summary:
          "Defines what EventsMadeEasy provides across software registration, hardware kiosks, SMS alerts, and reporting.",
        clauses: [
          "EventsMadeEasy (operated by NextGen Digital Solutions) delivers smart event registration, QR pass generation, mounted tablet kiosk check-in hardware, onsite technical coordination, automated SMS notifications, and post-event executive reporting.",
          "Hardware sizing defaults to 1 mounted tablet kiosk per 150 expected attendees unless a higher throughput ratio or multi-gate configuration is agreed in the client quotation.",
          "Online pre-registration pages, organizer participant tables, live arrival counters, and printable executive attendance reports are provisioned per approved engagement.",
        ],
      },
      {
        id: "quotations-and-payment",
        title: "2. Quotations, Deposits & Payment Schedule",
        summary:
          "How bookings are confirmed and settled between the client and EventsMadeEasy.",
        clauses: [
          "Submitting an inquiry on eventsmeasy.com/book issues a reference code and triggers a formal written quotation tailored to attendee volume, tablet count, onsite staffing, and SMS bundle size.",
          "A 50% non-trivial booking deposit is required upon quotation acceptance to reserve event dates, mounted hardware inventory, custom SMS allocations, and onsite coordinators.",
          "The remaining 50% balance must be paid in full before or on the event day prior to kiosk commissioning and gate opening, unless a formal institutional credit term is signed in writing.",
          "Same-day scope additions (such as extra tablet stands, last-minute walk-in SMS top-ups, or extended operational hours) are billed additionally upon client approval.",
        ],
      },
      {
        id: "cancellation-and-rescheduling",
        title: "3. Cancellation & Rescheduling Terms",
        summary:
          "Notice windows for moving event dates or cancelling a confirmed engagement.",
        clauses: [
          "Written reschedule requests received at least 7 calendar days before the scheduled event date qualify for one free date transfer within 90 days of the original date, subject to hardware and team availability.",
          "Cancellations or postponements made within 7 calendar days of the scheduled event date forfeit the 50% booking deposit, as hardware inventory, courier logistics, pre-purchased SMS credits, and staff schedules are already locked.",
          "If EventsMadeEasy is unable to deploy due to an extraordinary event outside reasonable control (force majeure), we will offer an immediate rescheduled deployment or a full refund of unconsumed deposits.",
        ],
      },
      {
        id: "venue-readiness-and-hardware",
        title: "4. Venue Readiness & Hardware Custody",
        summary:
          "Client venue responsibilities and care standards for rented tablets, stands, and accessories.",
        clauses: [
          "Clients agree to grant setup access at least 90 minutes before doors open, alongside covered check-in tables, reasonable protection from rain or direct heat, and standard AC power access where available.",
          "All tablet kiosks, floor/desk stands, chargers, QR scanners, and networking accessories remain the property of EventsMadeEasy (NextGen Digital Solutions) throughout the event.",
          "While our onsite staff actively supervises check-in desks, the client assumes financial responsibility for repair or replacement if equipment suffers intentional damage, liquid spills, or theft caused by guests or unauthorized venue personnel during deployment.",
        ],
      },
      {
        id: "sms-and-custom-sender",
        title: "5. SMS Alerts, Custom Sender IDs & Credits",
        summary:
          "Rules covering welcome tickets, check-in alerts, thank-you blasts, and carrier rules.",
        clauses: [
          "Transactional SMS messages (registration confirmations, welcome check-in alerts, and post-event thank-you broadcasts) are dispatched through licensed telecommunications aggregators up to the package credit quota.",
          "Custom alphanumeric SMS Sender IDs (up to 11 characters, such as EventsMEasy) must be requested during booking so carrier whitelisting can complete ahead of the event; default platform Sender IDs apply where whitelisting windows are too short.",
          "Delivery timestamps depend on recipient handset availability, DND preferences, and mobile network carrier routing; failed numbers are logged clearly in the event report.",
        ],
      },
      {
        id: "data-ownership-and-confidentiality",
        title: "6. Participant Data Ownership & Confidentiality",
        summary:
          "How attendee guest lists and organizational records are protected.",
        clauses: [
          "The client organization retains full ownership of all attendee registration lists, VIP spreadsheets, attendance timestamps, and exported reports collected for its event.",
          "EventsMadeEasy processes attendee information strictly to execute event registration, gate validation, requested SMS alerts, and client reporting in compliance with the Ghana Data Protection Act, 2012 (Act 843).",
          "We never sell, rent, or market an organizer's participant database to third parties. At the client's written request after post-event reporting closes, participant records can be exported and securely purged from active systems.",
        ],
      },
      {
        id: "governing-law-and-contact",
        title: "7. Governing Law & Client Support",
        summary:
          "Dispute resolution jurisdiction and official support contacts.",
        clauses: [
          "All engagements are governed by the laws of the Republic of Ghana, with good-faith mediation between representatives before formal legal proceedings.",
          `For booking amendments, quotations, or service escalations, contact ${contact.email}, call ${contact.phone}, or reach our deployment desk in ${contact.location} (${siteUrl}/book).`,
        ],
      },
    ],
  };

  const privacy: PolicyDocument = {
    slug: "privacy",
    path: "/privacy",
    navLabel: "Privacy Policy",
    eyebrow: "Data Protection & Security",
    title: "Privacy Policy",
    subtitle:
      "How EventsMadeEasy collects, protects, processes, and deletes attendee, organizer, and visitor information across eventsmeasy.com and onsite kiosks.",
    lastUpdated: POLICY_LAST_UPDATED,
    highlights: [
      {
        label: "Legal Alignment",
        value: "Ghana Act 843",
        detail: "Processed lawfully for event registration and delivery.",
      },
      {
        label: "Zero Data Sale",
        value: "Organizer-Owned",
        detail: "Guest lists are never sold, rented, or shared externally.",
      },
      {
        label: "Access Isolation",
        value: "Role-Locked",
        detail: "Supabase RLS, admin auth, and signed HTTP-only kiosk tokens.",
      },
      {
        label: "Deletion Rights",
        value: "On Request",
        detail: "Attendees & clients can request corrections or erasure.",
      },
    ],
    sections: [
      {
        id: "information-collected",
        title: "1. Information We Collect",
        summary:
          "Categories of personal and operational data processed by the platform.",
        clauses: [
          "Event Attendees: Full name, mobile phone number (for QR pass delivery and SMS notifications), optional email address, optional organization/affiliation, unique ticket code, and check-in timestamps.",
          "Service Clients & Organizers: Contact name, organization name, email address, phone number, event dates, expected guest counts, and hardware requirements submitted via /book.",
          "System & Security Telemetry: Strictly necessary authentication cookies (for admin/staff sessions), HMAC-signed HTTP-only kiosk authorization cookies (for verified gate tablets), and temporary request rate-limit metadata to block abuse.",
        ],
      },
      {
        id: "how-data-is-used",
        title: "2. How We Use Your Information",
        summary:
          "Specified, explicit purposes aligned with running each event smoothly.",
        clauses: [
          "To register participants, guard against duplicate phone entries, generate scannable QR ticket passes, and track real-time attendance at entry gates.",
          "To deliver transactional SMS confirmation tickets, instant check-in welcome SMS alerts, and organizer-authorized post-event thank-you broadcasts.",
          "To generate accurate attendance summaries, downloadable participant exports, and hardware deployment quotes requested by event organizers.",
        ],
      },
      {
        id: "sharing-and-processors",
        title: "3. Data Sharing & Infrastructure Providers",
        summary:
          "Limited, strictly necessary sub-processors that power hosting, database storage, and SMS.",
        clauses: [
          "Event participant records are visible only to authorized administrators, assigned event organizers, and authenticated gate staff working on that specific event.",
          "We rely on enterprise infrastructure providers solely as technical processors, specifically cloud web hosting (Vercel), managed Postgres authentication and storage (Supabase), and licensed SMS delivery gateways (such as Arkesel).",
          "We do not sell, broker, or disclose attendee or client lists for third-party advertising.",
        ],
      },
      {
        id: "security-measures",
        title: "4. Technical & Organizational Security",
        summary:
          "Safeguards protecting event data against unauthorized access.",
        clauses: [
          "All web and API traffic is encrypted over HTTPS with strict security headers and server-side role checks enforcing least privilege.",
          "Kiosk tablets operate using time-limited, cryptographically signed HTTP-only sessions that expire automatically rather than exposing database credentials on venue hardware.",
          "Private storage buckets, parameterized queries, and server-side validation prevent cross-event leaks and malformed inputs.",
        ],
      },
      {
        id: "retention-and-rights",
        title: "5. Data Retention & Your Rights",
        summary:
          "Attendee and organizer rights under the Ghana Data Protection Act, 2012 (Act 843).",
        clauses: [
          "Participant records are retained for as long as required to administer the active event, deliver post-event reporting, and fulfill host organization instructions.",
          `Under Ghana Data Protection Act, 2012 (Act 843), individuals may request access to, correction of, or deletion of their registration data by contacting the event organizer or emailing ${contact.email}.`,
        ],
      },
    ],
  };

  const terms: PolicyDocument = {
    slug: "terms",
    path: "/terms",
    navLabel: "Terms of Service",
    eyebrow: "Platform & Usage Rules",
    title: "Terms of Service",
    subtitle:
      "Rules governing use of the EventsMadeEasy web platform, public event registration portals, kiosk applications, and portfolio showcase.",
    lastUpdated: POLICY_LAST_UPDATED,
    highlights: [
      {
        label: "Public Access",
        value: "Accurate Info",
        detail: "Registrants must submit valid details for legitimate attendance.",
      },
      {
        label: "SMS Compliance",
        value: "Anti-Spam",
        detail: "Organizers must hold permission for imported guest contacts.",
      },
      {
        label: "Platform Security",
        value: "Zero Abuse",
        detail: "Automated scraping, brute-forcing, and tampering are prohibited.",
      },
      {
        label: "Jurisdiction",
        value: "Ghana Law",
        detail: "Operated by NextGen Digital Solutions in Ghana.",
      },
    ],
    sections: [
      {
        id: "acceptance-of-terms",
        title: "1. Acceptance of Terms",
        summary:
          "Agreement formed by browsing eventsmeasy.com, registering for an event, or booking services.",
        clauses: [
          "By accessing eventsmeasy.com, registering as an event attendee, requesting a hardware deployment, or logging in as an organizer or check-in staff member, you agree to these Terms of Service alongside our Privacy Policy and Service & Booking Policy.",
        ],
      },
      {
        id: "attendee-and-booking-use",
        title: "2. Public Registration & Booking Conduct",
        summary:
          "Expectations for guests registering for events and clients submitting inquiries.",
        clauses: [
          "Attendees must provide accurate name and phone details when registering so unique QR passes and arrival alerts function reliably; duplicate or fraudulent registrations may be removed by organizers.",
          "Automated bot submissions, denial-of-service attempts, rate-limit circumvention, ticket code spoofing, or probing of non-public routes (/admin, /kiosk, /api) are strictly prohibited.",
        ],
      },
      {
        id: "organizer-and-staff-obligations",
        title: "3. Organizer & Authorized Staff Obligations",
        summary:
          "Lawful contact imports, messaging compliance, and credential security.",
        clauses: [
          "Organizers importing CSV participant lists or dispatching post-event SMS blasts warrant that recipients registered legitimately or provided prior consent to be contacted regarding that event.",
          "Administrators and check-in personnel must safeguard login credentials and device access codes, and immediately revoke compromised staff accounts or kiosk sessions.",
        ],
      },
      {
        id: "ip-and-portfolio",
        title: "4. Intellectual Property & Portfolio Showcase",
        summary:
          "Ownership of platform software and public event showcase rights.",
        clauses: [
          "The EventsMadeEasy platform, codebase, UI design, reporting templates, and brand assets belong to NextGen Digital Solutions.",
          "Unless a client requests confidentiality in writing prior to event day, EventsMadeEasy may display high-level event titles, anonymized attendance metrics, and approved non-sensitive photos in our public Portfolio showcase.",
        ],
      },
      {
        id: "disclaimers-and-liability",
        title: "5. Service Availability & Limitation of Liability",
        summary:
          "Reasonable commercial safeguards and liability caps.",
        clauses: [
          "While EventsMadeEasy maintains resilient cloud hosting and fast bulk SMS dispatch, third-party telecom congestion or venue internet outages can affect external delivery timing.",
          "To the fullest extent permitted by Ghanaian law, EventsMadeEasy and NextGen Digital Solutions shall not be liable for indirect or consequential losses, and aggregate liability under any paid service engagement shall not exceed the service fees paid for that specific event.",
          `Questions regarding these Terms may be directed to ${contact.email} or ${contact.phone}.`,
        ],
      },
    ],
  };

  return { policy, privacy, terms };
}
